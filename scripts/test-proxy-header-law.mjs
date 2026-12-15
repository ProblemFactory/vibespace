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
  const got = [];
  const site = http.createServer((req, res) => {
    got.push({ url: req.url, method: req.method, cookie: req.headers.cookie || null, referer: req.headers.referer || null, origin: req.headers.origin || null, headers: { ...req.headers } });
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
  const atTip = MUP.load('src/server/proxy-pass.js', anchored(SRCM1, "  const covers = (r, method, n) => !!r && (SAFE_METHODS.has(method) || r.methods === '*' || r.methods.has(method)) && (r.asked.has(n) || r.names === '*' || r.names.has(n));\n", "  const covers = (r, method, n) => !!r && r.methods !== '*' && [...r.methods][0] === method && r.asked.has(n);\n", 'the memory an address'), 'law-tipmem');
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
  // r12535 A3: THE LEARNED NAMES age out unless seen again where no page can set one (the ageing leg below).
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
  const eightAReq = MUP.load('src/server/proxy-pass.js', anchored(SRCF1, '      const teach = carried;\n', '      const teach = carried.filter((n) => learned(n)).concat(carried.filter((n) => !learned(n)).slice(0, 8));\n', 'every name learned'), 'law-eight');
  const f20Red = await front20Of(eightAReq.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('RED CONTROL (this commit\'s first form, in a copy: eight names a request): after the first navigation twelve of the front\'s names stand unlearned, and the page\'s preflight names one: the front\'s value reaches the site', f20Red.learnedAfterNav === 8 && f20Red.carried19, JSON.stringify(f20Red));
  // r12542 F2: AN ADDRESS THE HUB CANNOT READ HAS NO MEMORY — the key helper's empty word records nothing and covers nothing; and the
  // package's inner reader the key stands on is FOUND (an update that moves it is red here, never a silent widening)
  let innerFound = true; try { require.resolve('unblocker/lib/get-real-url.js', { paths: [REPO] }); } catch { innerFound = false; }
  const PASSX = 'K'.repeat(24);
  ok('B-9d93 law follow (r12542 F2): the package\'s inner reader (unblocker/lib/get-real-url.js) is found, and the key of a sealed address is the package\'s own address of it', innerFound && PPM.lawKey(`/sealed/${PASSX}/http://site.test/x?y=1`, `/sealed/${PASSX}/`) === 'http://site.test/x?y=1', JSON.stringify({ innerFound, key: PPM.lawKey(`/sealed/${PASSX}/http://site.test/x?y=1`, `/sealed/${PASSX}/`) }));
  { const { s, ask } = await lawRoad(PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock, keyOf: () => '' })); got.length = 0;
    await ask('/nokey', { method: 'OPTIONS', headers: { ...XHR, 'access-control-request-method': 'GET', 'access-control-request-headers': 'x-page-own' } });
    await ask('/nokey-elsewhere', { headers: { ...XHR, 'x-page-own': 'n' } });
    const nk = got.find((x) => x.url === '/nokey-elsewhere');
    ok('B-9d93 law follow (r12542 F2): where the address cannot be read (its key the empty word) nothing is remembered and nothing covered — a preflight at one address never covers a fetch at another', !!nk && !has(nk, 'x-page-own'), JSON.stringify(nk && Object.keys(nk.headers)));
    await closedIn(s); }
  { let steady = 5000000; const Pm = PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock, mono: () => steady }); const { s, ask } = await lawRoad(Pm); got.length = 0;
    await ask('/age', { headers: { ...NAV, 'x-other-own': 'front?', 'x-made-in-front': 'front' } });   // both learned
    steady += PPM.LEARNED_MS / 2; await ask('/age2', { headers: { ...NAV, 'x-made-in-front': 'front' } });   // the front's name seen again: it stays
    steady += PPM.LEARNED_MS / 2 + 1;   // x-other-own not seen since: aged out
    await ask('/wide?age', { method: 'OPTIONS', headers: { ...XHR, 'access-control-request-method': 'GET', 'access-control-request-headers': 'x-other-own, x-made-in-front' } });
    await ask('/wide?age', { headers: { ...XHR, 'x-other-own': 'own', 'x-made-in-front': 'asked' } });
    const ag = got.find((x) => x.url === '/wide?age' && x.method === 'GET');
    ok(`B-9d93 law follow (r12535 A3): a learned name not seen again where no page sets one for ${PPM.LEARNED_MS / 60000} min ages out (the page may then name it); a front's name seen again stays the fence`, has(ag, 'x-other-own') && !!ag && !has(ag, 'x-made-in-front'), JSON.stringify(ag && Object.keys(ag.headers)));
    await closedIn(s); }
  // r12535 M2: the sub-resource instance's request step drops Alt-Used too (beside the cookie and the authorizations)
  { const hs = { 'alt-used': 'hub.example', cookie: 'c=1', accept: '*/*' }; PPM.subresourceRequest({ headers: hs, url: 'http://site.test/s.js' }); const hs2 = { 'alt-used': 'hub.example', accept: '*/*' }; PPM.sealedRequest({ headers: hs2, url: 'http://site.test/' });
    ok('B-9d93 law follow (r12535 M2): Alt-Used is deleted by the sealed road\'s request step and the sub-resource instance\'s, beside the cookie', hs['alt-used'] === undefined && hs2['alt-used'] === undefined && hs.accept === '*/*', JSON.stringify({ hs, hs2 })); }
  const SRCLAW = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8');
  const tenLines = MUP.load('src/server/proxy-pass.js', anchored(SRCLAW, "      for (const n of teach) { learnedNames.delete(n); learnedNames.set(n, mono()); }   // seen again refreshes (r12535 A3: the ageing)\n", '', 'the learned set'), 'law-ten');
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
