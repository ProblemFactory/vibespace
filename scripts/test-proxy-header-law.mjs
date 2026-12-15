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
const closedIn = (s, ms = 3000) => { try { s.closeAllConnections?.(); } catch { } return Promise.race([new Promise((r) => s.close(r)), new Promise((r) => setTimeout(r, ms).unref())]); };   // a server's close under a bound: a leftover socket never holds the suite

{
  const PPM = require(path.join(REPO, 'src/server/proxy-pass.js'));
  const PUB = '93.184.215.14', PRIV = '192.168.7.7';
  const got = [];
  const site = http.createServer((req, res) => {
    got.push({ url: req.url, method: req.method, cookie: req.headers.cookie || null, referer: req.headers.referer || null, origin: req.headers.origin || null, headers: { ...req.headers } });
    if (req.method === 'OPTIONS') { res.writeHead(204, { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'x-page-own, x-made-in-front', 'access-control-allow-methods': 'GET, PUT', 'access-control-max-age': '600' }); return res.end(); }   // r12263: the site's preflight answer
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
    await ask('/hints', { headers: { ...NAV, dpr: '2', 'viewport-width': '800', 'device-memory': '8', 'last-event-id': '7', 'alt-used': 'site.test' } });
    const hn = got.find((x) => x.url === '/hints');
    ok('B-9d93 (r12151 step two, r12269): the browser\'s own names a site may opt into (dpr, viewport-width, device-memory, last-event-id, alt-used) pass on a load and are never learned', !!hn && ['dpr', 'viewport-width', 'device-memory', 'last-event-id', 'alt-used'].every((n) => has(hn, n)) && !['dpr', 'last-event-id', 'alt-used'].some((n) => PLAW.learned().includes(n)), JSON.stringify({ hn: hn && Object.keys(hn.headers), learned: PLAW.learned() }));
    await closedIn(s); }
  // the minute's edge: a preflight older than the hub's memory names nothing
  let wclock = 9000000;
  const PWm = PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => wclock });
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
  const SRCLAW = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8');
  const tenLines = MUP.load('src/server/proxy-pass.js', anchored(SRCLAW, "      if (kind === 'load' || kind === 'preflight' || kind === 'socket') { learnedNames.delete(n); learnedNames.set(n, now()); if (learnedNames.size > LEARNED_MAX) learnedNames.delete(learnedNames.keys().next().value); }   // added in front: learned\n", '', 'the learned set'), 'law-ten');
  const lwRed = await hostile(tenLines.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('RED CONTROL (the ten lines as written, in a copy: nothing learned): the hostile page names the front\'s header in its preflight and the person\'s value reaches the site', has(lwRed.api, 'x-made-in-front'), JSON.stringify({ api: lwRed.api && Object.keys(lwRed.api.headers) }));
  const noMemory = MUP.load('src/server/proxy-pass.js', anchored(SRCLAW, "      const pass = kind === 'fetch' && !learnedNames.has(n) && !!asked && now() - asked.at <= PREFLIGHT_MS && asked.names.has(n);   // the page's own, named by its preflight\n", "      const pass = false;\n", 'the preflight memory'), 'law-nomem');
  const lwRed2 = await hostile(noMemory.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('RED CONTROL (the law without the preflight memory, in a copy): the page\'s own header is lost on its fetch', !!lwRed2.api && !has(lwRed2.api, 'x-page-own'), JSON.stringify({ api: lwRed2.api && Object.keys(lwRed2.api.headers) }));
  const atP1Law = MUP.load('src/server/proxy-pass.js', anchored(SRCLAW, "    headerLaw(req, e, full.slice(`${PREFIX}${m[1]}/`.length), requestKind(req));   // r12151 step two: the header law, before the package reads\n", '', 'the law at the door'), 'law-p1tip');
  const lwRed3 = await hostile(atP1Law.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('RED CONTROL (P1\'s tip, in a copy: no law at the door): the made-up header reaches the site on a navigation and on the page\'s fetch', has(lwRed3.nav, 'x-made-in-front') && has(lwRed3.api, 'x-made-in-front'), JSON.stringify({ nav: lwRed3.nav && Object.keys(lwRed3.nav.headers) }));
  await new Promise((r) => site.close(r));
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
