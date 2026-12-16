#!/usr/bin/env node
// B-9d93 half one, THE HEADER LAW's MEMORY AND WHAT TEACHES IT (主开发 r12886): the law round's legs moved WORD FOR WORD out of
// test-proxy-header-law (it read 12 s quiet alone at 3c0358341, past FAST_MAX_MS) — r12839 M's fragment load and its shoulds,
// r12842's never-again leg and its scene, r12880 M2's scenes (only the pass's first request teaches where no fetch mark stands), r12882
// s1's journal line — each with its red where ruled. The stand-ins of test-proxy-header-law (a loopback site posing as a PUBLIC one; no
// real site is ever asked) are set up again here word for word; its own mutant copies. The cap should in two legs (r12886): the law
// through the whole road on a copy with the cap at 8, and the real constant in process through the module's own door.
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
  const MUP = mutantCopies('proxy-header-law-pass', REPO);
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
  const has = (x, n) => !!x && !!x.headers && x.headers[n] !== undefined;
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
  const mkSock = (M) => M.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock, socketAnswerMs: 300 });   // r12886: the socket's plain answer ended at 300 ms (as test-proxy-follows-socket), so its server closes at once
  const sc2 = await secondOf(mkSock(PPM)), sc2Red = await secondOf(mkSock(tipTeach));
  ok('B-9d93 law follow (r12880 M2): over plain http the pass\'s first request teaches a front\'s name; its SECOND text/html request, carrying a new name, teaches nothing; a preflight and a socket after that still teach the names each carries', sc2.one && !sc2.two && sc2.pf && sc2.ws, JSON.stringify(sc2));
  ok('B-9d93 law follow (r12880, a should): a preflight\'s ASKED names (inside Access-Control-Request-Headers) are never taught', !sc2.askedOnly, JSON.stringify(sc2));
  ok('RED CONTROL (this tip\'s teaching line, in a copy): the second text/html request teaches its new name', sc2Red.two, JSON.stringify(sc2Red));
  // r12880 shoulds: a front that adds a fresh name a request fills the cap, and the name in hand at every request (its identity) survives;
  // a name the page set first and a front's request (a navigation) carries later never passes again
  // r12886: THE CAP SHOULD IN TWO LEGS — (a) the eviction law through the whole road, on a copy with the cap constant set to 8 (ONE
  // textual replacement, asserted to be exactly one; 18 navigations); (b) THE REAL CONSTANT, in process: the module's own door fed the
  // cap plus ten navigations of fresh names (a request object, and an answer already sent, so the package asks no site), then read.
  // (a) proves the law on the road, (b) the size that ships, read in one place.
  const capOf = async (Pm, cap) => {
    const { s, ask } = await lawRoad(Pm); got.length = 0;
    for (let i = 0; i < cap + 10; i++) await ask(`/cap${i}`, { headers: { ...NAV, 'x-person-id': 'the person', [`x-fresh-${i}`]: 'f' } });
    const L3 = Pm.learned(); await closedIn(s);
    return { id: L3.includes('x-person-id'), size: L3.length, oldest: L3.includes('x-fresh-0'), newest: L3.includes(`x-fresh-${cap + 9}`) };
  };
  const SRCCAP = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8');
  ok('CONTROL (r12886 (a)): the cap constant stands ONCE in the module — the copy below replaces exactly that one text', SRCCAP.split('const LEARNED_MAX = 256;\n').length === 2);
  const cap8 = MUP.load('src/server/proxy-pass.js', anchored(SRCCAP, 'const LEARNED_MAX = 256;\n', 'const LEARNED_MAX = 8;\n', 'the cap set to 8'), 'law-cap8');
  const cp = await capOf(mk2(cap8), 8);
  ok('B-9d93 law follow (r12880, a should; r12886 (a)): through the whole road, a copy with the cap set to 8 — a front adding a fresh name at each of 18 navigations fills it: the oldest fresh name goes, the identity name in hand at every request survives', cp.id && cp.size === 8 && !cp.oldest && cp.newest, JSON.stringify(cp));
  { const Pin = mk2(PPM), pin = Pin.mint('view-cap', '127.0.0.1');
    const sent = { headersSent: true, statusCode: 200, setHeader() {}, getHeader() {}, removeHeader() {}, writeHead() {}, write() {}, end() {}, on() {}, once() {}, emit() {} };
    let most = 0, lostInHand = 0, refused = 0;
    for (let i = 0; i < PPM.LEARNED_MAX + 10; i++) {
      const url = `/sealed/${pin}/http://site.test:${SP}/capin${i}`;
      const req = { method: 'GET', url, originalUrl: url, headers: { ...NAV, 'x-person-id': 'the person', [`x-fresh-${i}`]: 'f' }, socket: { remoteAddress: '127.0.0.1' }, pipe() {}, on() {}, once() {}, resume() {} };
      try { Pin.door(req, sent, () => {}); } catch { refused++; }   // the package's own steps after the law; only the law's set is read here
      const L4 = Pin.learned(); most = Math.max(most, L4.length); if (!L4.includes('x-person-id') || !L4.includes(`x-fresh-${i}`)) lostInHand++;
    }
    const L5 = Pin.learned();
    ok(`B-9d93 law follow (r12886 (b)): THE REAL CONSTANT, in process — the module's own door fed ${PPM.LEARNED_MAX + 10} navigations, each carrying the identity name and a fresh one: the set never above ${PPM.LEARNED_MAX}, the oldest fresh name gone, none in hand lost`, most === PPM.LEARNED_MAX && L5.length === PPM.LEARNED_MAX && !L5.includes('x-fresh-0') && L5.includes(`x-fresh-${PPM.LEARNED_MAX + 9}`) && lostInHand === 0, JSON.stringify({ most, size: L5.length, lostInHand, refused })); }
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
  // r12912 (the readers' shoulds): the one journal line is said only where the page ASKED for the dropped name or the site LISTED it by
  // name — under a bare star a front's own name, dropped rightly, would spend the run's one line and a healthy site's own drop would go
  // unsaid. RED: the tip's line (said wherever covers held), in a copy.
  const SRCT = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8');
  const starSaid = async (M) => {
    const said = []; const sink = { warn: (m) => said.push(String(m)), log: (m) => said.push(String(m)), error: (m) => said.push(String(m)), info: () => {} };
    const Pq = M.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock, log: sink }); const { s, ask } = await lawRoad(Pq); got.length = 0;
    await ask('/t-doc', { headers: { ...NAV, 'x-front-star': 'the person', 'x-made-in-front': 'the person' } });   // both learned where no page can set one
    await ask('/star-t', { method: 'OPTIONS', headers: { ...XHR, 'access-control-request-method': 'GET', 'access-control-request-headers': 'x-page-own' } });   // a bare star; nobody asks x-front-star
    await ask('/star-t', { headers: { ...XHR, 'x-front-star': 'the person' } });   // a front's own name under the star, dropped rightly
    const afterStar = said.filter((l) => l.includes('sealed-learned-drop')).length;
    await ask('/wide-t', { method: 'OPTIONS', headers: { ...XHR, 'access-control-request-method': 'GET', 'access-control-request-headers': 'x-made-in-front' } });
    await ask('/wide-t', { headers: { ...XHR, 'x-made-in-front': 'asked' } });   // the page asked for it and the site listed it: the drop is said
    const afterAsked = said.filter((l) => l.includes('sealed-learned-drop')).length;
    await closedIn(s); return { afterStar, afterAsked };
  };
  const st = await starSaid(PPM);
  ok('B-9d93 law follow (r12912): under a bare star, the drop of a learned name nobody asked and the site did not list by name says nothing; the drop of a learned name the page asked for is then said, once', st.afterStar === 0 && st.afterAsked === 1, JSON.stringify(st));
  const tipSaid = MUP.load('src/server/proxy-pass.js', anchored(SRCT, "      if (!pass && !saidLearnedDrop && page && learned(n) && covers(r, method, n) && (freshIn(r.asked, n) || freshIn(r.names, n))) { saidLearnedDrop = true; try { (log.warn || log.log).call(log, LEARNED_DROP_LINE); } catch { /* none */ } }   // r12882 s1: said once, by its code; r12912: only where the page ASKED for the name or the site LISTED it by name (under a bare star a front's own name, dropped rightly, would spend the run's one line)\n", "      if (!pass && !saidLearnedDrop && page && learned(n) && covers(r, method, n)) { saidLearnedDrop = true; try { (log.warn || log.log).call(log, LEARNED_DROP_LINE); } catch { /* none */ } }   // r12882 s1: said once, by its code\n", 'the journal line wherever covers held'), 'law-tipsaid');
  const stRed = await starSaid(tipSaid);
  ok('RED CONTROL (the tip\'s line, in a copy: said wherever covers held): the front\'s own name under the star spends the run\'s one line, and the healthy drop after it goes unsaid', stRed.afterStar === 1 && stRed.afterAsked === 1, JSON.stringify(stRed));
  // r12912: what holds only by construction, read — two passes in one hub (the second pass's first request teaches again, a later
  // request on the first does not); a request under a pass the hub does not know (gone, or never minted) is answered gone before the
  // law: it teaches nothing and the site is not asked; the view minted again gets a new pass whose first request teaches
  { let nowc = clock; const Pm = PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => nowc }); const { s, ask, pp } = await lawRoad(Pm); got.length = 0;
    const port = s.address().port;
    const raw = (pass, u, headers) => timed(fetch(`http://127.0.0.1:${port}/sealed/${pass}/http://site.test:${SP}${u}`, { redirect: 'manual', headers }), 6000).then(async (r) => { await r.text().catch(() => ''); return r.status; }).catch(() => 0);
    const doc = (name) => ({ accept: 'text/html', [name]: 'the person' });
    await ask('/a1', { headers: doc('x-a1') });   // pass A's first request
    await ask('/a2', { headers: doc('x-a2') });   // pass A's second
    const pB = Pm.mint('view-two', '127.0.0.1');
    await raw(pB, '/b1', doc('x-b1'));   // pass B's first request
    await ask('/a3', { headers: doc('x-a3') });   // a later request on A
    const L6 = Pm.learned();
    nowc += PPM.DIES_AFTER_MS + 1;   // no pass kept: gone
    const goneStatus = await raw(pp, '/g1', doc('x-g1'));
    const unknownStatus = await raw('Z'.repeat(24), '/u1', doc('x-u1'));
    const pC = Pm.mint('view-law', '127.0.0.1');   // the view's page mints again
    await raw(pC, '/c1', doc('x-c1'));
    const L7 = Pm.learned();
    await closedIn(s);
    const out = { a1: L6.includes('x-a1'), a2: L6.includes('x-a2'), b1: L6.includes('x-b1'), a3: L6.includes('x-a3'), goneStatus, unknownStatus, g1: L7.includes('x-g1'), u1: L7.includes('x-u1'), siteAsked: got.some((x) => x.url === '/g1' || x.url === '/u1'), newPass: !!pC && pC !== pp, c1: L7.includes('x-c1') };
    ok('B-9d93 law follow (r12912): two passes in one hub — the second pass\'s first request teaches again; a later request on the first teaches nothing', out.a1 && !out.a2 && out.b1 && !out.a3, JSON.stringify(out));
    ok('B-9d93 law follow (r12912): a request under a pass gone, or never minted, is answered gone (410) before the law — it teaches nothing and the site is not asked; the view minted again gets a new pass whose first request teaches', out.goneStatus === 410 && out.unknownStatus === 410 && !out.g1 && !out.u1 && !out.siteAsked && out.newPass && out.c1, JSON.stringify(out)); }
  await new Promise((r) => site.close(r));
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
