#!/usr/bin/env node
// Proxied POST bodies must reach the target (2.363.2, inc-mt2bpw2f, userW:
// "用 Proxy 打开这个网页，里面的交互按钮点不动"). Root cause, reproduced with
// headless chrome against an isolated harness: express.json() was mounted
// BEFORE unblocker, so every proxied JSON POST had its body stream consumed
// by the parser — unblocker forwarded a body-less request and the target
// waited on Content-Length until the client aborted. GETs were untouched, so
// proxied pages RENDERED but every interactive action (the pulse-console
// posts api/events for each click) hung silently. Fix: the json parser skips
// /proxy/ paths (unblocker stays mounted late so auth keeps covering the
// proxy — never an open proxy). This suite runs the REAL unblocker module in
// the same [auth-position → skip-json → unblocker] chain shape and asserts
// the round trip; a wiring pin holds server.js to the pattern.
import { anchored, deadPort } from './scratch.mjs';
import http from 'http';
import fs from 'fs';
import net from 'net';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
import { verdictOf, gateOf } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const express = require(path.join(REPO, 'node_modules/express'));
const Unblocker = require(path.join(REPO, 'node_modules/unblocker'));

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (typeof cond !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof cond}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (cond) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.error(`  ✗ ${name}${extra ? ' — ' + extra : ''}`); } };

// FREE ports (2026-09-07 round 2): a fixed pair is a claim on a name the whole
// BOX shares, and the fast tier that runs this suite is fail-fast with no
// retry — one squatter from any of this machine's ~160 checkouts of this repo
// turns an unrelated push red. Nothing outside this process needs the numbers.
const freePort = () => new Promise((res, rej) => { const s = net.createServer(); s.once('error', rej); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const TARGET_PORT = await freePort();
const PROXY_PORT = await freePort();

// target: GET ping + POST echo (reports how many body bytes actually arrived)
const target = http.createServer((req, res) => {
  if (req.method === 'POST') {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ got: body.length, echo: body.slice(0, 50) })); });
    return;
  }
  res.setHeader('content-type', 'application/json');
  res.end('{"pong":true}');
});
await new Promise((r) => target.listen(TARGET_PORT, r));

// proxy app: server.js chain shape — json parser SKIPS /proxy/, unblocker after
const app = express();
const jsonBody = express.json({ limit: '50mb' });
app.use((req, res, next) => (req.path.startsWith('/proxy/') ? next() : jsonBody(req, res, next)));
app.post('/api/local', (req, res) => res.json({ parsed: req.body }));
app.use(new Unblocker({ prefix: '/proxy/', responseMiddleware: [function stripFrameHeaders(data) { delete data.headers['x-frame-options']; }] }));
const proxySrv = app.listen(PROXY_PORT);
await new Promise((r) => proxySrv.on('listening', r));

const base = `http://127.0.0.1:${PROXY_PORT}`;
const tgt = `http://127.0.0.1:${TARGET_PORT}`;
const timed = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('TIMEOUT ' + ms + 'ms')), ms))]);
const closedIn = (s, ms = 3000) => { try { s.closeAllConnections?.(); } catch { } return Promise.race([new Promise((r) => s.close(r)), new Promise((r) => setTimeout(r, ms).unref())]); };   // a server's close under a bound: a leftover socket never holds the suite

// 1. proxied GET works (was never broken — the "page renders" half)
const g = await timed(fetch(`${base}/proxy/${tgt}/`).then((r) => r.json()), 4000).catch((e) => ({ err: e.message }));
ok('proxied GET reaches the target', g.pong === true, JSON.stringify(g));

// 2. THE bug: proxied JSON POST must round-trip with its body intact
const p1 = await timed(fetch(`${base}/proxy/${tgt}/api/events`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ hello: 'world' }) }).then((r) => r.json()), 4000).catch((e) => ({ err: e.message }));
ok('proxied JSON POST delivers its body (the inc-mt2bpw2f hang)', p1.got === 17, JSON.stringify(p1));

// 3. non-JSON proxied POST too (belt)
const p2 = await timed(fetch(`${base}/proxy/${tgt}/api/events`, { method: 'POST', body: 'raw-bytes' }).then((r) => r.json()), 4000).catch((e) => ({ err: e.message }));
ok('proxied non-JSON POST delivers its body', p2.got === 9, JSON.stringify(p2));

// 4. the skip must not break normal routes: local JSON bodies still parse
const l = await timed(fetch(`${base}/api/local`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"a":1}' }).then((r) => r.json()), 4000).catch((e) => ({ err: e.message }));
ok('non-proxy routes still get parsed JSON bodies', gateOf(l.parsed) && l.parsed.a === 1, JSON.stringify(l));

// 4b. B-9d93 (主开发 r11764 F3): A /proxy/ ADDRESS IS NEVER ANSWERED AS A TOP-LEVEL DOCUMENT OF THE HUB's ORIGIN — a link from
// elsewhere, a typed address or a proxied page's own pop-up gets the hub's page in words, its one press the site at its OWN address;
// the Web view's frame and every sub-request are served as before (the browser's own marks, Sec-Fetch-Dest / Sec-Fetch-Site)
{
  const WO = require(path.join(REPO, 'src/write-origin.js'));
  const LL = require(path.join(REPO, 'src/landing-lang.js'));
  const seen = [];
  const hubOf = async (door) => { const a = express(); if (door) a.use('/proxy/', door); a.use((req, res) => { seen.push(req.originalUrl); res.end('served'); }); const s = http.createServer(a); await new Promise((r) => s.listen(0, '127.0.0.1', r)); return s; };
  const ask = async (s, p, h) => { const r = await fetch(`http://127.0.0.1:${s.address().port}${p}`, { headers: h, redirect: 'manual' }); return { status: r.status, text: await r.text(), csp: r.headers.get('content-security-policy'), store: r.headers.get('cache-control') }; };
  const S = await hubOf(WO.proxyArrivalDoor(LL.landingLang));
  const top = await ask(S, '/proxy/https://example.test/a?b=1', { 'sec-fetch-dest': 'document', 'sec-fetch-site': 'none' });
  const topZh = await ask(S, '/proxy/https://example.test/', { 'sec-fetch-dest': 'document', 'sec-fetch-site': 'same-origin', 'accept-language': 'zh-CN' });
  const frame = await ask(S, '/proxy/https://example.test/a', { 'sec-fetch-dest': 'iframe', 'sec-fetch-site': 'same-origin' });
  const sub = await ask(S, '/proxy/https://example.test/x.js', { 'sec-fetch-dest': 'script', 'sec-fetch-site': 'same-origin' });
  const unmarked = await ask(S, '/proxy/https://example.test/u', {});
  const bad = await ask(S, '/proxy/javascript:alert(1)', { 'sec-fetch-dest': 'document', 'sec-fetch-site': 'cross-site' });
  ok('B-9d93 F3: a /proxy/ address arriving as a TOP-LEVEL document gets the hub\'s page in words (403, no-store, a policy of its own that loads nothing and is framed by nobody else), its ONE press the site at its own address — the proxied page is never answered', top.status === 403 && /opens inside VibeSpace/.test(top.text) && top.text.includes('href="https://example.test/a?b=1"') && /frame-ancestors 'self'/.test(top.csp || '') && /default-src 'none'/.test(top.csp || '') && /no-store/.test(top.store || '') && !seen.includes('/proxy/https://example.test/a?b=1'), JSON.stringify(top).slice(0, 300));
  ok('B-9d93 F3: … in the person\'s language (Accept-Language zh)', topZh.status === 403 && topZh.text.includes('只在 VibeSpace 的网页视图里打开'), topZh.text.slice(0, 200));
  ok('B-9d93 F3: the Web view\'s frame, a sub-request of the page and a browser that sends no mark are served as before', frame.text === 'served' && sub.text === 'served' && unmarked.text === 'served', JSON.stringify([frame.status, sub.status, unmarked.status]));
  ok('B-9d93 F3: an address that is not http(s) gets the words with NO press (nothing to open)', bad.status === 403 && !/<a /.test(bad.text), bad.text.slice(0, 200));
  // r11956 (the doors' follow): M1 a LOOPBACK target's press only where the request reached the hub at a loopback address; W3 a frame
  // FROM ELSEWHERE refused; W4 a service worker refused; M2 the press carries the page's fragment by ONE script its hash admits
  const raw = (s, p, h) => new Promise((resolve) => { const q = http.request({ host: '127.0.0.1', port: s.address().port, path: p, headers: h }, (r) => { let d = ''; r.setEncoding('utf8'); r.on('data', (x) => { d += x; }); r.on('end', () => resolve({ status: r.statusCode, text: d, csp: r.headers['content-security-policy'] || '' })); }); q.on('error', () => resolve({ status: 0, text: '', csp: '' })); q.end(); });
  const TOP = { 'sec-fetch-dest': 'document', 'sec-fetch-site': 'none' };
  const loops = async (door) => {
    const s = await hubOf(door);
    const viaLoop = await raw(s, '/proxy/http://127.0.0.1/app', { ...TOP, host: `127.0.0.1:${s.address().port}` });
    const viaName = await raw(s, '/proxy/http://127.0.0.1/app', { ...TOP, host: 'hub.example' });
    const viaNameLocalhost = await raw(s, '/proxy/http://localhost/', { ...TOP, host: 'hub.example' });
    const viaNameV6 = await raw(s, '/proxy/http://[::1]/', { ...TOP, host: 'hub.example' });
    const viaNameZero = await raw(s, '/proxy/http://0.0.0.0/', { ...TOP, host: 'hub.example' });   // r11961: the all-zero v4 address, the person's own device too
    const publicFromName = await raw(s, '/proxy/https://example.test/a', { ...TOP, host: 'hub.example' });
    const spellings = {};   // r12059: one trailing dot, the hex v4-mapped form (the parser's own spelling of [::ffff:127.0.0.1]), the all-zero v6 address
    for (const [k, p] of Object.entries({ dot: '/proxy/http://localhost./', subDot: '/proxy/http://app.localhost./', mapped: '/proxy/http://[::ffff:127.0.0.1]/', zero6: '/proxy/http://[::]/' })) spellings[k] = await raw(s, p, { ...TOP, host: 'hub.example' });
    const forwarded = {};   // r12059: a request a proxy on the hub's machine passed on, its Host the hub's own loopback address
    for (const [k, h] of Object.entries({ xff: { 'x-forwarded-for': '203.0.113.7' }, xfh: { 'x-forwarded-host': 'hub.example' }, fwd: { forwarded: 'for=203.0.113.7' } })) forwarded[k] = await raw(s, '/proxy/http://127.0.0.1/app', { ...TOP, host: `127.0.0.1:${s.address().port}`, ...h });
    const localZh = await raw(s, '/proxy/http://127.0.0.1/app', { ...TOP, host: 'hub.example', 'accept-language': 'zh-CN' });
    const localJa = await raw(s, '/proxy/http://127.0.0.1/app', { ...TOP, host: 'hub.example', 'accept-language': 'ja' });
    await new Promise((r) => s.close(r));
    return { viaLoop, viaName, viaNameLocalhost, viaNameV6, viaNameZero, publicFromName, spellings, forwarded, localZh, localJa };
  };
  const lp = await loops(WO.proxyArrivalDoor(LL.landingLang));
  const hasPress = (x) => /<a id="vs-press"/.test(x.text);
  ok('r11956 M1: a LOOPBACK target (127.0.0.1, localhost, [::1], 0.0.0.0) reached from a name that is not this machine gets the words with NO press — they say it is a service on the machine VibeSpace runs on, it opens in the Web view, publishing its port gives it an address of its own; reached at a loopback address its press stands; a public target keeps its press',
    lp.viaName.status === 403 && !hasPress(lp.viaName) && /machine VibeSpace runs on/.test(lp.viaName.text) && /Ports panel/.test(lp.viaName.text) && !hasPress(lp.viaNameLocalhost) && !hasPress(lp.viaNameV6) && !hasPress(lp.viaNameZero) && hasPress(lp.viaLoop) && hasPress(lp.publicFromName), JSON.stringify({ loop: hasPress(lp.viaLoop), name: hasPress(lp.viaName), lh: hasPress(lp.viaNameLocalhost), v6: hasPress(lp.viaNameV6), pub: hasPress(lp.publicFromName) }));
  const WOSRC = fs.readFileSync(path.join(REPO, 'src/write-origin.js'), 'utf8');
  const MUTD = mutantCopies('doors-follow', REPO);
  const WOnoLoop = MUTD.load('src/write-origin.js', anchored(WOSRC, "    if (host && loopbackHost(hostname) && !reachedAtLoopback(req)) return sendArrival(res, arrivalPage({ lang, kind: 'local', target }));\n", '', 'the loopback press'), 'm1-loop');
  const lpRed = await loops(WOnoLoop.proxyArrivalDoor(LL.landingLang));
  ok('RED CONTROL (the doors unit\'s door, in a copy): the loopback target reached from another name gets a press to http://127.0.0.1/ — the person\'s OWN device', hasPress(lpRed.viaName), lpRed.viaName.text.slice(0, 200));
  const presses = (o) => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, hasPress(x)]));
  ok('r12059: a loopback target in another spelling — one trailing dot (localhost., app.localhost.), the hex v4-mapped form ([::ffff:7f00:1]), the all-zero v6 address ([::]) — reached from a name gets NO press (whether a browser connects each to the person\'s own device is not measured: the test errs to no press); a request a proxy on the hub\'s machine passed on (X-Forwarded-For, X-Forwarded-Host, Forwarded) did not reach the hub at loopback: NO press',
    Object.values(lp.spellings).every((x) => x.status === 403 && !hasPress(x)) && Object.values(lp.forwarded).every((x) => x.status === 403 && !hasPress(x)) && hasPress(lp.viaLoop), JSON.stringify({ spellings: presses(lp.spellings), forwarded: presses(lp.forwarded), loop: hasPress(lp.viaLoop) }));
  ok('r12059: the «local» words say only what is true in every branch — a service on the machine VibeSpace runs on, opened in the Web view, an address of its own by publishing its port; never «not on this device» (en, zh, ja)',
    !/not on this device/.test(lp.viaName.text) && !lp.localZh.text.includes('不在这台设备上') && !lp.localJa.text.includes('このデバイス上のものではありません') && /machine VibeSpace runs on/.test(lp.viaName.text) && lp.localZh.text.includes('VibeSpace 所在机器上的服务') && lp.localJa.text.includes('VibeSpace が動いているマシン上のサービス'), lp.viaName.text.slice(0, 240));
  const WOspell = MUTD.load('src/write-origin.js', anchored(anchored(anchored(WOSRC, ".replace(/\\.$/, '')", '', 'the trailing dot'), " || x === '::'", '', 'the zero v6'), ' || /^::ffff:7f[0-9a-f]{2}:[0-9a-f]{1,4}$/.test(x)', '', 'the hex mapped form'), 'r12059-spell');
  const lpSpell = await loops(WOspell.proxyArrivalDoor(LL.landingLang));
  ok('RED CONTROL (the doors follow\'s loopback test, in a copy): each of the four spellings reached from a name keeps a press to the person\'s own device', Object.values(lpSpell.spellings).every((x) => hasPress(x)), JSON.stringify(presses(lpSpell.spellings)));
  const WOfwd = MUTD.load('src/write-origin.js', anchored(WOSRC, "  if (h['x-forwarded-for'] != null || h['x-forwarded-host'] != null || h.forwarded != null) return false;\n", '', 'the forwarded marks'), 'r12059-fwd');
  const lpFwd = await loops(WOfwd.proxyArrivalDoor(LL.landingLang));
  ok('RED CONTROL (the doors follow\'s reachedAtLoopback, in a copy): a request a proxy passed on with the hub\'s loopback Host gets the press', Object.values(lpFwd.forwarded).every((x) => hasPress(x)), JSON.stringify(presses(lpFwd.forwarded)));
  // W3 / W4
  const kinds = async (door) => {
    const s = await hubOf(door); seen.length = 0;
    const out = {};
    for (const [k, h] of Object.entries({ iframeSame: { 'sec-fetch-dest': 'iframe', 'sec-fetch-site': 'same-site' }, iframeCross: { 'sec-fetch-dest': 'iframe', 'sec-fetch-site': 'cross-site' }, embedCross: { 'sec-fetch-dest': 'embed', 'sec-fetch-site': 'cross-site' }, objectSame: { 'sec-fetch-dest': 'object', 'sec-fetch-site': 'same-site' }, frameCross: { 'sec-fetch-dest': 'frame', 'sec-fetch-site': 'cross-site' }, fencedCross: { 'sec-fetch-dest': 'fencedframe', 'sec-fetch-site': 'cross-site' }, iframeOwn: { 'sec-fetch-dest': 'iframe', 'sec-fetch-site': 'same-origin' }, worker: { 'sec-fetch-dest': 'serviceworker', 'sec-fetch-site': 'same-origin' }, script: { 'sec-fetch-dest': 'script', 'sec-fetch-site': 'same-origin' } })) out[k] = (await ask(s, '/proxy/https://example.test/w', h)).text;
    await new Promise((r) => s.close(r));
    return out;
  };
  const kk = await kinds(WO.proxyArrivalDoor(LL.landingLang));
  ok('r11956 W3: a FRAME from elsewhere (iframe, frame, embed, object, fencedframe; same-site or cross-site) at /proxy/ is refused, a plain 403 with no page; the Web view\'s own frame (same-origin) is served',
    ['iframeSame', 'iframeCross', 'embedCross', 'objectSame', 'frameCross', 'fencedCross'].every((k) => kk[k] === 'Forbidden') && kk.iframeOwn === 'served' && kk.script === 'served', JSON.stringify(kk));
  ok('r11956 W4: a SERVICE WORKER at /proxy/ is refused, a plain 403 — no proxied page installs a worker on the hub\'s origin', kk.worker === 'Forbidden', JSON.stringify(kk.worker));
  const WOnoW = MUTD.load('src/write-origin.js', anchored(anchored(WOSRC, "    if (a.dest === 'serviceworker') return sendPlain403(res);\n", '', 'the worker'), "    if (FRAME_DESTS.has(a.dest) && a.elsewhere) return sendPlain403(res);\n", '', 'the frames'), 'w3w4');
  const kkRed = await kinds(WOnoW.proxyArrivalDoor(LL.landingLang));
  ok('RED CONTROL (the doors unit\'s door, in a copy): the same-site frame and the service worker are served the proxied page', kkRed.iframeSame === 'served' && kkRed.worker === 'served', JSON.stringify(kkRed));
  // M2: the one script's bytes and the policy's hash agree (on both pages: the proxy's and the mount's)
  const scriptAgrees = (page, csp) => { const m = /<script>([\s\S]*?)<\/script>/.exec(page); const h = /script-src '(sha256-[A-Za-z0-9+/=]+)'/.exec(csp); return !!m && !!h && (page.match(/<script/g) || []).length === 1 && `sha256-${require('crypto').createHash('sha256').update(m[1]).digest('base64')}` === h[1] && /location\.hash/.test(m[1]) && /getElementById\('vs-press'\)/.test(m[1]); };
  const svcPage = WO.arrivalPage({ kind: 'svc', path: '/svc/app/', href: '/svc/app/x' });
  ok('r11956 M2: the press carries the page\'s own fragment — ONE inline script, admitted by ITS OWN HASH in the page\'s policy and nothing wider (no other script source), on the proxy\'s page and the mount\'s; a page with no press carries no script',
    scriptAgrees(top.text, top.csp || '') && scriptAgrees(svcPage, WO.ARRIVAL_CSP) && !/script-src [^;]*(?:'unsafe-inline'|\*|https?:)/.test(WO.ARRIVAL_CSP) && !/<script/.test(bad.text), WO.ARRIVAL_CSP);
  const WObyte = MUTD.load('src/write-origin.js', anchored(WOSRC, "<script>${PRESS_SCRIPT}</script>", "<script>${PRESS_SCRIPT} </script>", 'the script\'s bytes'), 'm2-byte');
  ok('RED CONTROL (a script whose bytes are not the hash\'s, in a copy): read as disagreeing', !scriptAgrees(WObyte.arrivalPage({ kind: 'svc', path: '/svc/app/', href: '/svc/app/x' }), WObyte.ARRIVAL_CSP));
  await new Promise((r) => S.close(r));
  const R = await hubOf(null);
  const rtop = await ask(R, '/proxy/https://example.test/a?b=1', { 'sec-fetch-dest': 'document', 'sec-fetch-site': 'none' });
  ok('RED CONTROL (the release: no door before the package): the same top-level arrival is answered as the proxied page', rtop.text === 'served', String(rtop.status));
  await new Promise((r) => R.close(r));
  const SVF = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
  const doorAt = SVF.indexOf("app.use('/proxy/', require('./src/write-origin.js').proxyArrivalDoor(require('./src/landing-lang.js').landingLang));"), pkgAt = SVF.indexOf("app.use(require('./src/server/tailnet-door.js').embedded(unblocker));");
  ok('B-9d93 F3 wiring: server.js mounts the arrival door at /proxy/ BEFORE the package\'s wrapper', doorAt > 0 && pkgAt > doorAt);
}

// 4c. B-9d93 HALF ONE, P1 (主开发 r11764 / r11771): A PUBLIC TARGET IS SERVED SEALED — only under a pass (/sealed/<pass>/), its every
// answer sealed, its pass kept only by the hub's own page, never reaching the person's own machines; the cookie road /proxy/
// serves OWN machines only. A loopback stand-in poses as a PUBLIC site: the suite's lookup answers a public-looking address for
// its name and `dial` maps that address to the stand-in (no real site is ever asked).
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
  // (1) THE JUDGE
  const J = (u, extra = {}) => PPM.judgeTarget(u, { lookup, hubAddrs: ['203.0.113.9'], isTailnetName: (h) => h === 'box.tail1234.ts.net', ...extra });
  const jv = await Promise.all(['http://127.0.0.1/', 'http://10.1.2.3/', 'http://100.101.1.2/', 'http://[fd7a:115c:a1e0::5]/', 'http://localhost/app', 'http://app.localhost/', 'http://box.tail1234.ts.net/', 'http://203.0.113.9/', 'http://site.test/', 'http://both.test/', 'http://evil.test/', 'http://nowhere.test/', 'javascript:alert(1)'].map((u) => J(u)));
  ok('B-9d93 P1 (S2): the judge of «own» — loopback, private, the tailnet\'s CGNAT and v6 range, localhost names, a tailnet name, this hub\'s own address are OWN; a public answer, a name answering a public AND a private address, and a name that does not resolve are PUBLIC; a non-http address is no target', jv.slice(0, 8).every((x) => x.ok && x.own) && jv.slice(8, 10).every((x) => x.ok && !x.own) && jv[10].ok && jv[10].own && jv[11].ok && !jv[11].own && !jv[12].ok, JSON.stringify(jv.map((x) => (x.ok ? (x.own ? 'own' : 'public') : 'no'))));
  // (2) THE PASS: one per view, kept only by keep(), never by use; gone DIES_AFTER_MS after its last keep
  const P = PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock });
  const p1 = P.mint('view-a', '127.0.0.1'), p1b = P.mint('view-a', '127.0.0.1'), p2 = P.mint('view-b', '127.0.0.1');
  clock += PPM.DIES_AFTER_MS - 1000; P.live(p1); P.live(p1);   // USE, not keep
  const keptB = P.keep([p2], '127.0.0.1');
  clock += 2000;
  ok('B-9d93 P1 (C2): a pass is one per Web view; USE never keeps it (gone a minute after its last keep, whatever used it); the hub\'s own page keeps it', p1 === p1b && p1 !== p2 && PPM.PASS_RE.test(p1) && P.live(p1) === null && keptB.includes(p2) && P.live(p2) !== null, JSON.stringify({ p1: !!P.live(p1), p2: !!P.live(p2) }));
  // (3) THE SEALED ROAD end to end (an express app: the door at /sealed/, as server.js mounts it)
  const app5 = express(); app5.use('/sealed/', P.door);
  const S5 = http.createServer(app5); await new Promise((r) => S5.listen(0, '127.0.0.1', r));
  const H = `http://127.0.0.1:${S5.address().port}`;
  const live = P.mint('view-c', '127.0.0.1');
  const ask5 = async (u, h = {}) => { const r = await timed(fetch(H + u, { headers: h, redirect: 'manual' }), 6000).catch((e) => ({ status: 0, e })); if (!r.headers) return { status: 0, text: String(r.e) }; return { status: r.status, text: await r.text(), csp: r.headers.get('content-security-policy'), acao: r.headers.get('access-control-allow-origin'), setCookie: r.headers.get('set-cookie'), xfo: r.headers.get('x-frame-options'), loc: r.headers.get('location') }; };
  got.length = 0;
  const page = await ask5(`/sealed/${live}/http://site.test:${SP}/page`, { cookie: 'vs_token=' + 'c'.repeat(64), referer: `${H}/sealed/${live}/http://site.test:${SP}/`, origin: 'null' });
  const sent = got.find((x) => x.url === '/page');
  ok('B-9d93 P1 (S1): a public page under its pass is answered SEALED — the sandbox without same-origin or top navigation, allow-origin «*», no Set-Cookie, no frame refusal — and its links stay under the same pass (C1: another public site, sealed too)', page.status === 200 && page.csp === PPM.SEAL && !/allow-same-origin|allow-top-navigation/.test(page.csp) && page.acao === '*' && page.setCookie === null && page.xfo === null && page.text.includes(`/sealed/${live}/http://other.test:${SP}/x`), JSON.stringify({ status: page.status, csp: page.csp, acao: page.acao, sc: page.setCookie }));
  ok('B-9d93 P1 (S4): what the target receives carries NOTHING of the hub — no cookie, a Referer without the pass, the Origin its own', !!sent && sent.cookie === null && !String(sent.referer || '').includes('/sealed/') && sent.origin === `http://site.test:${SP}`, JSON.stringify(sent));
  // r12146 (1) / (3): a Referer goes on ONLY under the request's own pass (as the site's own address); the hub's own page and another
  // pass's page never reach the site; what a proxy in front of the hub adds (the forwarded kinds), an authorization and the hub's Host never
  const W3 = { 'x-forwarded-for': '198.51.100.7', 'x-forwarded-host': 'hub.example', 'x-forwarded-proto': 'https', 'x-forwarded-port': '443', forwarded: 'for=198.51.100.7;host=hub.example;proto=https', 'x-real-ip': '198.51.100.7', via: '1.1 hub-ingress', 'true-client-ip': '198.51.100.7', 'cf-connecting-ip': '198.51.100.7', authorization: 'Bearer ' + 'x'.repeat(12), 'proxy-authorization': 'Bearer ' + 'y'.repeat(12) };
  const leftW = (x) => Object.keys(W3).filter((k) => !!x && !!x.headers && x.headers[k] !== undefined);
  const walkAsk = async (askFn, base, pass, other) => {
    got.length = 0;
    await askFn(`/sealed/${pass}/http://site.test:${SP}/w-hub`, { referer: `${base}/?desktop=2#chat`, ...W3 });
    await askFn(`/sealed/${pass}/http://site.test:${SP}/w-other`, { referer: `${base}/sealed/${other}/http://elsewhere.test/page` });
    await askFn(`/sealed/${pass}/http://site.test:${SP}/w-own`, { referer: `${base}/sealed/${pass}/http://site.test:${SP}/from` });
    return { hub: got.find((x) => x.url === '/w-hub'), other: got.find((x) => x.url === '/w-other'), own: got.find((x) => x.url === '/w-own') };
  };
  const wk = await walkAsk(ask5, H, live, P.mint('view-other', '127.0.0.1'));
  ok('B-9d93 P1 (r12146 (1)): a Referer goes on ONLY under the request\'s own pass, as the site\'s own address; the hub\'s own page and another pass\'s page never reach the site', !!wk.hub && wk.hub.referer === null && !!wk.other && wk.other.referer === null && !!wk.own && wk.own.referer === `http://site.test:${SP}/from`, JSON.stringify({ hub: wk.hub && wk.hub.referer, other: wk.other && wk.other.referer, own: wk.own && wk.own.referer }));
  ok('B-9d93 P1 (r12146 (3)): what a proxy in front of the hub adds (the forwarded kinds: the person\'s address, the hub\'s name and scheme), an authorization and the hub\'s Host never reach the site', !!wk.hub && leftW(wk.hub).length === 0 && wk.hub.headers.host === `site.test:${SP}`, JSON.stringify({ left: leftW(wk.hub), host: wk.hub && wk.hub.headers.host }));
  // r12151 step one: what a proxy in front says about WHO THE PERSON IS (the families by name and prefix) never reaches the site
  const ID3 = { 'tailscale-user-login': 'user-l@example.invalid', 'tailscale-user-name': 'userL', 'tailscale-user-profile-pic': 'https://example.invalid/p.png', 'cf-access-authenticated-user-email': 'user-l@example.invalid', 'cf-access-jwt-assertion': 'x'.repeat(16), 'cf-ipcountry': 'NZ', 'x-auth-request-user': 'userL', 'x-auth-request-email': 'user-l@example.invalid', 'remote-user': 'userL', 'x-remote-user': 'userL', 'x-webauth-user': 'userL' };
  const leftId = (x) => Object.keys(ID3).filter((k) => !!x && !!x.headers && x.headers[k] !== undefined);
  got.length = 0;
  await ask5(`/sealed/${live}/http://site.test:${SP}/w-id`, ID3);
  const wId = got.find((x) => x.url === '/w-id');
  ok('B-9d93 P1 (r12151, a first fence): what a proxy in front says about who the person is (Tailscale serve, Cloudflare and its Access, oauth2-proxy, a Remote-User) never reaches the site', !!wId && leftId(wId).length === 0, JSON.stringify({ left: leftId(wId) }));
  const red1 = await ask5(`/sealed/${live}/http://site.test:${SP}/go`);
  ok('B-9d93 P1 (S4): a redirect from the target is answered FOR THE BROWSER under the pass, sealed — never sent onward', red1.status === 302 && String(red1.loc).includes(`/sealed/${live}/http://site.test:${SP}/landed`) && red1.csp === PPM.SEAL, JSON.stringify(red1));
  got.length = 0;
  const ownIp = await ask5(`/sealed/${live}/http://127.0.0.1:${SP}/own`), rebind = await ask5(`/sealed/${live}/http://evil.test:${SP}/own`), both = await ask5(`/sealed/${live}/http://both.test:${SP}/mixed`);
  ok('B-9d93 P1 (S2): under a pass, an OWN address and a name that answers a private address are REFUSED at the connection — the stand-in never asked; a name answering public AND private reaches only the public answer', ownIp.status !== 200 && rebind.status !== 200 && !got.some((x) => x.url === '/own') && both.status === 200 && both.csp === PPM.SEAL, JSON.stringify({ own: ownIp.status, rebind: rebind.status, both: both.status, asked: got.map((x) => x.url) }));
  const dead = await ask5(`/sealed/${'Z'.repeat(24)}/http://site.test:${SP}/page`), shortP = await ask5(`/sealed/abc/http://site.test:${SP}/page`);
  ok('B-9d93 P1 (C2): a pass that is not live (never minted, ended, or not a pass) is refused in words (410), sealed — nothing fetched', dead.status === 410 && dead.csp === PPM.SEAL && shortP.status === 410, JSON.stringify([dead.status, shortP.status]));
  // REDs: the agents without the connection judge, and the response without the seal (copies of the module)
  const MUP = mutantCopies('proxy-pass-p1', REPO);
  const SRCPP = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8');
  const noJudge = MUP.load('src/server/proxy-pass.js', anchored(SRCPP, "  const agents = { httpAgent: publicOnlyAgent(false, seams), httpsAgent: publicOnlyAgent(true, seams) };", "  const agents = { httpAgent: new http.Agent(), httpsAgent: new https.Agent() };", 'the connection judge'), 'p1-nojudge');
  const PR = noJudge.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock });
  const appR = express(); appR.use('/sealed/', PR.door); const SR = http.createServer(appR); await new Promise((r) => SR.listen(0, '127.0.0.1', r));
  got.length = 0;
  const rp = PR.mint('view-r', '127.0.0.1');
  await timed(fetch(`http://127.0.0.1:${SR.address().port}/sealed/${rp}/http://127.0.0.1:${SP}/own`), 6000).catch(() => null);
  ok('RED CONTROL (the package\'s plain agents, in a copy): a public page\'s pass reaches the person\'s OWN address — the stand-in is asked', got.some((x) => x.url === '/own'), JSON.stringify(got.map((x) => x.url)));
  await new Promise((r) => SR.close(r));
  const noSeal = MUP.load('src/server/proxy-pass.js', anchored(SRCPP, "  h['content-security-policy'] = SEAL;\n", '', 'the seal on the answer'), 'p1-noseal');
  const hh = { 'content-security-policy': "frame-ancestors 'none'" }; noSeal.sealedResponse({ headers: hh });
  ok('RED CONTROL (the response step without its seal, in a copy): the site\'s answer keeps no seal of the hub\'s', hh['content-security-policy'] === undefined, JSON.stringify(hh));
  // r12146's red: f93fad4fc's door (no Referer allow-list, the forwarded kinds passed on), in a copy
  const atF93 = MUP.load('src/server/proxy-pass.js', anchored(anchored(anchored(SRCPP, "    headerLaw(req, e, full.slice(`${PREFIX}${m[1]}/`.length), requestKind(req));   // r12151 step two: the header law, before the package reads\n", '', 'the header law (step two)'), "    if (req.headers && req.headers.referer != null) { let own = false; try { own = new URL(String(req.headers.referer)).pathname.startsWith(\`\${PREFIX}\${m[1]}/\`); } catch { /* not an address */ } if (!own) delete req.headers.referer; }   // r12146 (1)\n", '', 'the Referer allow-list'), "  for (const k of Object.keys(h)) { const l = k.toLowerCase(); if (l.startsWith('x-forwarded-') || FORWARD_HEADERS.includes(l)) delete h[k]; }   // r12146 (3)\n", '', 'the forwarded kinds'), 'p1-noref');
  const PRF = atF93.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock });
  const appRF = express(); appRF.use('/sealed/', PRF.door); const SRF = http.createServer(appRF); await new Promise((r) => SRF.listen(0, '127.0.0.1', r));
  const HRF = `http://127.0.0.1:${SRF.address().port}`;
  const askRF = async (u, h = {}) => { const r = await timed(fetch(HRF + u, { headers: h, redirect: 'manual' }), 6000).catch(() => null); if (r) await r.text().catch(() => ''); };
  const wkRed = await walkAsk(askRF, HRF, PRF.mint('view-rf', '127.0.0.1'), PRF.mint('view-rf2', '127.0.0.1'));
  ok('RED CONTROL (f93fad4fc\'s door, in a copy): the hub page\'s full address reaches the site as its Referer, and the forwarded kinds go on', !!wkRed.hub && String(wkRed.hub.referer || '').startsWith(`${HRF}/`) && leftW(wkRed.hub).includes('x-forwarded-host'), JSON.stringify({ referer: wkRed.hub && wkRed.hub.referer, left: leftW(wkRed.hub) }));
  await new Promise((r) => SRF.close(r));
  // r12151's red: the request step without the identity fence (e39add3bb's), in a copy
  const noId = MUP.load('src/server/proxy-pass.js', anchored(anchored(SRCPP, "    headerLaw(req, e, full.slice(`${PREFIX}${m[1]}/`.length), requestKind(req));   // r12151 step two: the header law, before the package reads\n", '', 'the header law (step two)'), "  for (const k of Object.keys(h)) { const l = k.toLowerCase(); if (IDENTITY_PREFIXES.some((p) => l.startsWith(p)) || IDENTITY_HEADERS.includes(l)) delete h[k]; }   // r12151: a first fence\n", '', 'the identity fence'), 'p1-noid');
  const PNI = noId.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock });
  const appNI = express(); appNI.use('/sealed/', PNI.door); const SNI = http.createServer(appNI); await new Promise((r) => SNI.listen(0, '127.0.0.1', r));
  got.length = 0;
  await timed(fetch(`http://127.0.0.1:${SNI.address().port}/sealed/${PNI.mint('view-ni', '127.0.0.1')}/http://site.test:${SP}/w-id`, { headers: ID3 }), 6000).then((r) => r.text()).catch(() => null);
  const wIdRed = got.find((x) => x.url === '/w-id');
  ok('RED CONTROL (e39add3bb\'s request step, in a copy): the person\'s login and name from a proxy in front reach the site', !!wIdRed && leftId(wIdRed).includes('tailscale-user-login') && leftId(wIdRed).includes('x-auth-request-email'), JSON.stringify({ left: leftId(wIdRed) }));
  await new Promise((r) => SNI.close(r));
  // r12146 (2): the Web view's frame says no-referrer for every load the hub's page starts (both roads), as the mail frame does
  const BWS = fs.readFileSync(path.join(REPO, 'src/lib/browser-window.js'), 'utf8');
  const beltOn = (t) => /const iframe = document\.createElement\('iframe'\);\n\s*iframe\.setAttribute\('referrerpolicy', 'no-referrer'\);/.test(t);
  ok('B-9d93 P1 (r12146 (2)): the Web view\'s frame says no-referrer for every load the hub\'s page starts in it, on both roads', beltOn(BWS), '');
  ok('RED CONTROL (f93fad4fc\'s Web view, its text): the frame has no referrer policy', !beltOn(BWS.replace(/\n\s*iframe\.setAttribute\('referrerpolicy', 'no-referrer'\);[^\n]*/, '')), '');
  // (4) THE MINT AND THE KEEP (cookie doors of the hub's own page)
  const appM = express(); appM.use(express.json()); P.registerRoutes(appM);
  const SM = http.createServer(appM); await new Promise((r) => SM.listen(0, '127.0.0.1', r));
  const post = async (u, b) => { const r = await fetch(`http://127.0.0.1:${SM.address().port}${u}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); return { status: r.status, json: await r.json().catch(() => null) }; };
  const mp = await post('/api/proxy/pass', { url: `http://site.test:${SP}/a`, view: 'view-m' }), mo = await post('/api/proxy/pass', { url: `http://127.0.0.1:${SP}/a`, view: 'view-m' }), mx = await post('/api/proxy/pass', { url: 'javascript:alert(1)', view: 'view-m' });
  const kp = await post('/api/proxy/pass/keep', { passes: [mp.json && mp.json.pass, 'Q'.repeat(24)] });
  ok('B-9d93 P1 (C3): the mint answers a public address with its sealed address, the frame\'s sandbox and the keep\'s pace; an own address stays on the cookie road; a non-http address is refused; the keep answers the passes still alive', mp.status === 200 && mp.json.address === `/sealed/${mp.json.pass}/http://site.test:${SP}/a` && mp.json.sandbox === PPM.SEALED_SANDBOX && mp.json.keepEveryMs === PPM.KEEP_EVERY_MS && mo.json && mo.json.own === true && mx.status === 400 && JSON.stringify(kp.json.alive) === JSON.stringify([mp.json.pass]), JSON.stringify({ mp: mp.json, mo: mo.json, mx: mx.status, kp: kp.json }));
  await new Promise((r) => SM.close(r));
  // (5) THE COOKIE ROAD SERVES OWN MACHINES ONLY: its door (words for a public target) and its connection judge (tailnet-door)
  const appO = express(); appO.use('/proxy/', P.ownRoad(() => 'en')); appO.use((req, res) => res.end('own road'));
  const SO = http.createServer(appO); await new Promise((r) => SO.listen(0, '127.0.0.1', r));
  const oPub = await fetch(`http://127.0.0.1:${SO.address().port}/proxy/http://site.test:${SP}/a`, { headers: { referer: 'http://hub.test/?desktop=1', 'sec-fetch-site': 'same-origin' } }).then(async (r) => ({ status: r.status, text: await r.text() }));
  const oOwn = await fetch(`http://127.0.0.1:${SO.address().port}/proxy/http://127.0.0.1:${SP}/a`).then(async (r) => ({ status: r.status, text: await r.text() }));
  ok('B-9d93 P1: a PUBLIC target on the cookie road (an older page\'s frame: its Referer the hub\'s own page) gets words and one press that reloads VibeSpace; an own target goes on as today', oPub.status === 403 && /sealed now/.test(oPub.text) && /href="\/" target="_top"/.test(oPub.text) && oOwn.text === 'own road', JSON.stringify({ pub: oPub.status, own: oOwn.text }));
  await new Promise((r) => SO.close(r));
  const TDP = require(path.join(REPO, 'src/server/tailnet-door.js')).create({ log: { log() {}, info() {}, warn() {}, error() {} }, lookup, dial });
  const viaRoad = (host) => new Promise((resolve) => { const q = http.get({ host, port: SP, path: '/road', agent: TDP.agents().httpAgent }, (r) => { r.resume(); resolve('reached ' + r.statusCode); }); q.on('error', (e) => resolve(e.code || e.message)); });
  got.length = 0;
  const roadPub = await viaRoad('site.test'), roadOwn = await viaRoad('127.0.0.1');
  ok('B-9d93 P1: the cookie road\'s CONNECTION refuses a public answer (a name judged own that answers a public address later) and reaches an own one', roadPub === 'EPUBLICADDRESS' && roadOwn === 'reached 200', JSON.stringify({ roadPub, roadOwn }));
  // (6) THE DOOR CLASS: /sealed/<pass>/ is a door (the pass its credential, never the cookie or the same-origin rule) — any method
  const DC = require(path.join(REPO, 'src/door.js'));
  const dcl = (m, pth) => DC.doorClassOf({ method: m, path: pth, headers: { 'sec-fetch-site': 'cross-site', origin: 'null' } }).kind;
  ok('B-9d93 P1: /sealed/<a 24-character pass>/… is a DOOR for any method (a sealed page\'s own form); a short one is the owner\'s page road as before', dcl('GET', `/sealed/${'a'.repeat(24)}/http://x/`) === 'door' && dcl('POST', `/sealed/${'a'.repeat(24)}/http://x/f`) === 'door' && dcl('GET', '/sealed/abc/http://x/') !== 'door', JSON.stringify([dcl('GET', `/sealed/${'a'.repeat(24)}/x`), dcl('GET', '/sealed/abc/x')]));
  // (7) THE WIRING (server.js): the body parser leaves /sealed/ bodies to the package; the order of the /proxy/ doors; the socket
  const SVP = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
  const at = (n) => SVP.indexOf(n);
  ok('B-9d93 P1 wiring: the JSON parser leaves /sealed/ bodies to the package; /proxy/ is the arrival door, then the own road, then the package; /sealed/ mounts the door; a /sealed/ socket is held, then handed to the pass\'s door with no cookie asked', /OWN_BODY_RE = \/\^\\\/\(\?:proxy\\\/\|sealed\\\//.test(SVP) && at("app.use('/proxy/', require('./src/write-origin.js').proxyArrivalDoor(") < at("app.use('/proxy/', proxyPass.ownRoad());") && at("app.use('/proxy/', proxyPass.ownRoad());") < at("app.use(require('./src/server/tailnet-door.js').embedded(unblocker));") && at("app.use('/sealed/', proxyPass.door);") > 0 && /pathname\.startsWith\('\/sealed\/'\)\) \{[^\n]*\n\s*require\('\.\/src\/server\/live-socket\.js'\)\.holdRawSocket\(socket, 'a sealed page of another site'\); proxyPass\.upgrade\(req, socket, head\);/.test(SVP));
  // (8) M1 (主开发 r11830): THE SCHEME IS JUDGED BEFORE THE PACKAGE, on both roads, plain and socket — the package takes any path
  //     <prefix>http… as a target and dials every scheme that is not exactly http: or https: with NO agent (lib/proxy.js,
  //     lib/websockets.js): a recorder on http.request / https.request fails the leg if a request leaves by another agent
  const httpM = require('http'), httpsM = require('https');
  const judged = new Set([P.agents.httpAgent, P.agents.httpsAgent]);
  const outside = [];
  const wrap = (mod) => { const orig = mod.request; mod.request = function (...args) { const o = args.find((x) => x && typeof x === 'object' && !(x instanceof URL)) || {}; if (!judged.has(o.agent) && String(o.host || o.hostname || '').match(/site\.test|127\.0\.0\.1/) && Number(o.port) === SP) outside.push(`${o.protocol || ''}//${o.host || o.hostname}:${o.port}${o.path || ''}`); return orig.apply(this, args); }; return () => { mod.request = orig; }; };
  const unwrap = [wrap(httpM), wrap(httpsM)];
  const TDJ = require(path.join(REPO, 'src/server/tailnet-door.js')).create({ log: { log() {}, info() {}, warn() {}, error() {} }, lookup, dial });
  for (const a of [TDJ.agents().httpAgent, TDJ.agents().httpsAgent]) judged.add(a);
  const cookieRoad = (Pinst) => { const a = express(); a.use('/proxy/', Pinst.ownRoad(() => 'en')); a.use(new Unblocker({ prefix: '/proxy/', ...TDJ.agents() })); return a; };
  const listen = async (a) => { const s = http.createServer(a); await new Promise((r) => s.listen(0, '127.0.0.1', r)); return s; };
  const tricks = (pre) => [`${pre}httpx://site.test:${SP}/a`, `${pre}httpx://127.0.0.1:${SP}/a`, `${pre}HTTPX://site.test:${SP}/a`, `${pre}http%09x://site.test:${SP}/a`, `${pre}http+unix://site.test:${SP}/a`];
  const plainAll = async (base, list) => { const out = []; for (const u of list) { const r = await timed(fetch(base + u, { redirect: 'manual' }), 6000).catch(() => null); out.push(r ? r.status : 0); if (r) await timed(r.arrayBuffer(), 6000).catch(() => null); } return out; };   // the body under the head's bound: a copy whose dial hangs mid-answer never holds the leg
  const sockAsk = (port, u) => new Promise((resolve) => { let d = ''; const c = net.connect(port, '127.0.0.1', () => c.write(`GET ${u} HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n`)); c.on('data', (x) => { d += x; }); const t = setTimeout(() => { c.destroy(); resolve(d.split('\r\n')[0]); }, 3000); c.on('close', () => { clearTimeout(t); resolve(d.split('\r\n')[0]); }); c.on('error', () => {}); });
  const roads = async (PPmod, Pinst, tr = tricks) => {   // `tr`: the targets (the red's are loopback only: a copy that dials outside must reach no name past the loopback, B-9dd0)
    outside.length = 0; got.length = 0;
    const SS = http.createServer(); SS.on('request', (q, r) => { const ap = express(); ap.use('/sealed/', Pinst.door); ap(q, r); }); SS.on('upgrade', (q, so, h) => Pinst.upgrade(q, so, h)); await new Promise((r) => SS.listen(0, '127.0.0.1', r));
    const opened = new Set(); SS.on('connection', (c) => { opened.add(c); c.on('close', () => opened.delete(c)); });   // an UPGRADED socket is no HTTP connection: closeAllConnections leaves it and the close waits on it — ended by hand below
    const pp = Pinst.mint('view-m1', '127.0.0.1');
    const sealedPlain = await plainAll(`http://127.0.0.1:${SS.address().port}`, tr(`/sealed/${pp}/`));
    const sealedSock = await sockAsk(SS.address().port, `/sealed/${pp}/httpx://127.0.0.1:${SP}/ws`);
    const CR = await listen(cookieRoad(Pinst)); CR.on('connection', (c) => { opened.add(c); c.on('close', () => opened.delete(c)); });
    const cookiePlain = await plainAll(`http://127.0.0.1:${CR.address().port}`, tr('/proxy/'));
    SS.closeAllConnections(); CR.closeAllConnections();   // an answer a dial left hanging never holds the close
    for (const c of opened) c.destroy();   // nor a socket the red copy's dial left upgraded or half-read
    const closed = (s) => Promise.race([new Promise((r) => s.close(r)), new Promise((r) => setTimeout(r, 3000).unref())]);   // bounded: a copy's leftover never holds the suite
    await closed(SS); await closed(CR);
    return { sealedPlain, sealedSock, cookiePlain, outside: [...outside], asked: got.map((x) => x.url) };
  };
  const m1 = await roads(PPM, P);
  ok('B-9d93 P1 M1: on BOTH roads every first word that is not exactly http or https (httpx, a capital HTTPX, an encoded tab, http+unix) is refused or redirected BEFORE the package dials (a capital HTTPX is no target of the package: on the cookie road the own road\'s judge refuses its public host, 403) — no request leaves by another agent than the judged ones, the stand-in is never asked; the sealed socket the same', m1.outside.length === 0 && !m1.asked.length && m1.sealedPlain.every((x) => x === 400 || (x >= 300 && x < 400)) && m1.cookiePlain.every((x) => x === 400 || x === 403 || (x >= 300 && x < 400)) && /^HTTP\/1\.1 400/.test(m1.sealedSock), JSON.stringify(m1));
  const SRCM1 = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8');
  const noScheme = MUP.load('src/server/proxy-pass.js', anchored(SRCM1, 'const schemeRefused = (reqUrl, prefix) => { const s = packageScheme(reqUrl, prefix); return s !== null && s !== \'http:\' && s !== \'https:\'; };', 'const schemeRefused = () => false;', 'the scheme judge'), 'p1-noscheme');
  const PN = noScheme.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock });
  for (const a of [PN.agents.httpAgent, PN.agents.httpsAgent]) judged.add(a);
  const m1red = await roads(noScheme, PN, (pre) => tricks(pre).map((u) => u.replace('site.test', '127.0.0.1')));
  ok('RED CONTROL (the scheme judge out, in a copy): an httpx target leaves by Node\'s own agent — around every connection judge, on both roads', m1red.outside.length > 0, JSON.stringify(m1red.outside.slice(0, 4)));
  for (const u of unwrap) u();
  // (9) M2: UNDER A PASS ONLY NAMED RESPONSE HEADERS PASS — every header that acts on the origin or the host (and a made-up one)
  //     is dropped; the seal's own headers are the hub's; (M3) every sealed answer says no-referrer
  const ORIGIN_ACTING = { 'clear-site-data': '"*"', 'nel': '{"report_to":"x","max_age":1}', 'report-to': '{"group":"x","max_age":1,"endpoints":[{"url":"https://x"}]}', 'reporting-endpoints': 'x="https://x"', 'strict-transport-security': 'max-age=1', 'alt-svc': 'h3=":443"', 'accept-ch': 'Sec-CH-UA', 'service-worker-allowed': '/', 'set-login': 'logged-in', 'origin-agent-cluster': '?1', 'www-authenticate': 'Basic realm="x"', 'link': '</x>; rel=preload', 'x-made-up-header': '1' };
  const hsite = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/plain', ...ORIGIN_ACTING }); r.end('h'); });
  await new Promise((r) => hsite.listen(0, '127.0.0.1', r));
  const hdrs = async (Pinst) => { const ap = express(); ap.use('/sealed/', Pinst.door); const s = await listen(ap); const pp = Pinst.mint('view-m2', '127.0.0.1'); const r = await timed(fetch(`http://127.0.0.1:${s.address().port}/sealed/${pp}/http://site.test:${hsite.address().port}/h`), 6000).catch(() => null); if (r) await timed(r.text(), 6000).catch(() => null); await closedIn(s); return r ? Object.fromEntries([...r.headers.entries()]) : {}; };
  const hh2 = await hdrs(P);
  ok('B-9d93 P1 M2: none of the site\'s headers that act on the origin or the host reaches the browser (nor a made-up one); its type passes; the seal\'s own headers are the hub\'s, M3 no-referrer among them', Object.keys(ORIGIN_ACTING).every((k) => hh2[k] === undefined) && hh2['content-type'] === 'text/plain' && hh2['content-security-policy'] === PPM.SEAL && hh2['referrer-policy'] === 'no-referrer', JSON.stringify(hh2));
  const noList = MUP.load('src/server/proxy-pass.js', anchored(SRCM1, "  for (const k of Object.keys(h)) if (!Object.prototype.hasOwnProperty.call(PASSED_HEADERS, k.toLowerCase())) delete h[k];\n", '', 'the named list'), 'p1-nolist');
  const hhRed = await hdrs(noList.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('RED CONTROL (the named list out, in a copy): the site\'s Clear-Site-Data, Service-Worker-Allowed and the made-up header reach the browser from the hub\'s origin (its Strict-Transport-Security the package drops by itself: unblocker 2.3.1 lib/hsts.js)', hhRed['clear-site-data'] !== undefined && hhRed['service-worker-allowed'] !== undefined && hhRed['x-made-up-header'] !== undefined, JSON.stringify(Object.keys(hhRed)));
  await new Promise((r) => hsite.close(r));
  // (10) M4 (主开发 r11835): the SEALED SOCKET's handshake head reaches the browser with only what a handshake needs — the site's
  //      cookie and its origin-acting headers on that head are dropped; the bytes after it as they came
  const wsSite = http.createServer(); wsSite.on('upgrade', (q, so) => { so.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=\r\nSet-Cookie: sid=1; Path=/\r\nStrict-Transport-Security: max-age=1\r\nClear-Site-Data: "*"\r\nX-Made-Up: 1\r\n\r\nTAIL'); so.end(); });
  await new Promise((r) => wsSite.listen(0, '127.0.0.1', r));
  const wsHead = async (Pinst) => { const s = http.createServer(); s.on('upgrade', (q, so, h) => Pinst.upgrade(q, so, h)); await new Promise((r) => s.listen(0, '127.0.0.1', r)); const pp = Pinst.mint('view-m4', '127.0.0.1'); const got4 = await new Promise((resolve) => { let d = ''; const c = net.connect(s.address().port, '127.0.0.1', () => c.write(`GET /sealed/${pp}/http://site.test:${wsSite.address().port}/ws HTTP/1.1\r\nHost: 127.0.0.1\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n`)); c.on('data', (x) => { d += x; }); const t = setTimeout(() => { c.destroy(); resolve(d); }, 4000); c.on('close', () => { clearTimeout(t); resolve(d); }); c.on('error', () => {}); }); await closedIn(s); return got4; };
  const w4 = await wsHead(P);
  ok('B-9d93 P1 M4: under a pass the socket\'s handshake head carries only the status line, Upgrade, Connection and the accept value — the site\'s Set-Cookie, Strict-Transport-Security, Clear-Site-Data and a made-up header are dropped; the bytes after the head as they came', /^HTTP\/1\.1 101 /.test(w4) && /\r\nUpgrade: websocket\r\n/i.test(w4) && /Sec-WebSocket-Accept: /i.test(w4) && !/set-cookie|strict-transport|clear-site-data|x-made-up/i.test(w4) && w4.endsWith('TAIL'), JSON.stringify(w4));
  const noHs = MUP.load('src/server/proxy-pass.js', anchored(SRCM1, "    sealFirstWrite(socket);   // M4: the handshake head under the seal's own list\n", '', 'the handshake seal'), 'p1-nohs');
  const w4red = await wsHead(noHs.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('RED CONTROL (the pass door without the handshake seal, in a copy): the site\'s Set-Cookie and its origin-acting headers reach the browser on the socket\'s head, from the hub\'s host', /set-cookie: sid=1/i.test(w4red) && /strict-transport-security/i.test(w4red), JSON.stringify(w4red));
  await new Promise((r) => wsSite.close(r));
  // small S1: the view that asks names itself, bounded
  const appS1 = express(); appS1.use(express.json()); P.registerRoutes(appS1); const SS1 = await listen(appS1);
  const ms = async (view) => (await fetch(`http://127.0.0.1:${SS1.address().port}/api/proxy/pass`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(view === undefined ? { url: 'http://site.test/' } : { url: 'http://site.test/', view }) })).status;
  const s1 = [await ms(undefined), await ms(''), await ms('v'.repeat(129)), await ms('v'.repeat(128))];
  ok('B-9d93 P1 small S1: a mint with no view, an empty one or one over 128 characters is refused (400) — never one shared pass', JSON.stringify(s1) === JSON.stringify([400, 400, 400, 200]), JSON.stringify(s1));
  await new Promise((r) => SS1.close(r));
  // (11) 主开发 r12105: A REFUSAL OR A FAILURE OF THE PROXY IS THE HUB's OWN PLAIN REPLY — a status and a few words: never the
  //      framework's page (Express prints the error's STACK while no production mode is set: the tree's own paths), never the
  //      error's own message. Each kind a proxied request can raise, on BOTH roads: the address refused; a name that does not
  //      resolve; a site that refuses; a site that never answers (it takes the connection and drops it); an error raised inside
  //      the pass with no network code (its message and its stack name the tree); and, under a pass, a path that is no target.
  //      RED: this tip's roads, 5928d6309 (the door hands the package's failure on; no error step mounted).
  const leakOf = (t) => [/(?:\n|<br>)(?:\s|&nbsp;)*at /.test(t) && 'a stack line', t.includes(REPO) && 'the tree\'s path', /node_modules|\/src\/|\.m?js:\d+/.test(t) && 'a file of the tree', /<pre>|<title>Error<\/title>/i.test(t) && 'the framework\'s page'].filter(Boolean);
  const DEAD = await deadPort();
  const hang = net.createServer((so) => so.destroy()); await new Promise((r) => hang.listen(0, '127.0.0.1', r));
  const HP = hang.address().port;
  const INSIDE = `raised inside the pass, at ${path.join(REPO, 'src/server/proxy-pass.js')}`;
  const lookupF = (h, o, cb) => (h === 'inside.test' ? cb(new Error(INSIDE)) : lookup(h, o, cb));
  const askF = async (base, u) => { const r = await timed(fetch(base + u, { redirect: 'manual' }), 6000).catch((e) => ({ e })); if (!r.headers) return { status: 0, text: String(r.e) }; return { status: r.status, type: r.headers.get('content-type'), csp: r.headers.get('content-security-policy'), text: await r.text() }; };
  const sealedFails = async (Pm, step) => {
    const ap = express(); ap.use('/sealed/', Pm.door); if (step) ap.use(['/proxy/', '/sealed/'], Pm.failure);
    const s = await listen(ap), b = `http://127.0.0.1:${s.address().port}/sealed/${Pm.mint('view-fail', '127.0.0.1')}/`;
    const out = { refused: await askF(b, `http://127.0.0.1:${SP}/own`), unresolved: await askF(b, `http://nowhere.test:${SP}/`), refuses: await askF(b, `http://site.test:${DEAD}/`), unanswered: await askF(b, `http://site.test:${HP}/`), inside: await askF(b, `http://inside.test:${SP}/`), none: await askF(b, '') };   // the bare prefix: the package recovers no target (/<prefix>x is http://x to it)
    await closedIn(s); return out;
  };
  const TDF = require(path.join(REPO, 'src/server/tailnet-door.js')).create({ log: { log() {}, info() {}, warn() {}, error() {} }, lookup, dial });
  const cookieFails = async (step) => {
    const ap = express(); ap.use(TDF.embedded(new Unblocker({ prefix: '/proxy/', ...TDF.agents() }))); if (step) ap.use(['/proxy/', '/sealed/'], P.failure);
    const s = await listen(ap), b = `http://127.0.0.1:${s.address().port}/proxy/`;
    const out = { refused: await askF(b, `http://site.test:${SP}/a`), refuses: await askF(b, `http://127.0.0.1:${DEAD}/`), unanswered: await askF(b, `http://127.0.0.1:${HP}/`) };
    await closedIn(s); return out;
  };
  const WANT = { refused: 403, unresolved: 502, refuses: 502, unanswered: 502, inside: 500, none: 404 };
  const plain = (o) => Object.entries(o).every(([k, v]) => v.status === WANT[k] && /^text\/plain/.test(String(v.type)) && leakOf(v.text).length === 0 && v.text.length < 120);
  const PF = PPM.create({ Unblocker, lookup: lookupF, dial, hubAddrs: () => [], now: () => clock, envProxy: () => false });   // r12346 S6: no clause here
  const sf = await sealedFails(PF, true), cf = await cookieFails(true);
  ok('B-9d93 P1 (r12105): on the SEALED road every failure is the hub\'s own plain reply — the address refused 403, a name that does not resolve 502, a site that refuses or never answers 502, an error raised inside the pass 500, a path that is no target 404 — a status and a few words, the seal kept: no stack line, no path or file of the tree, no framework page', plain(sf) && Object.values(sf).every((v) => v.csp === PPM.SEAL), JSON.stringify(sf));
  ok('B-9d93 P1 (r12105): on the COOKIE road (the package behind its tailnet wrapper, then server.js\'s error step) the public answer refused 403, a site that refuses or never answers 502: the same plain reply', plain(cf), JSON.stringify(cf));
  const SRCF = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8');
  const atTip = MUP.load('src/server/proxy-pass.js', anchored(SRCF, "    const done = (err) => failureReply(res, err || null, lang, sayFailure, proxyNote(err, lang));   // r12105: every failure of this road is the hub's own plain reply (r12346 S6: its clause)\n    try { return instOf(m[1], e)(req, res, done); } catch (err) { return done(err); }\n", '    return instOf(m[1], e)(req, res, next);\n', 'the door\'s plain reply'), 'p1-nofail');
  const sfRed = await sealedFails(atTip.create({ Unblocker, lookup: lookupF, dial, hubAddrs: () => [], now: () => clock }), false), cfRed = await cookieFails(false);
  ok('RED CONTROL (this tip\'s roads, 5928d6309: the door hands a failure on, no error step mounted): the address refused and the error raised inside the pass answer the framework\'s page with the error\'s stack and the tree\'s path; the cookie road\'s refusal too', leakOf(sfRed.refused.text).includes('a stack line') && leakOf(sfRed.inside.text).includes('the tree\'s path') && leakOf(cfRed.refused.text).includes('a stack line'), JSON.stringify({ refused: leakOf(sfRed.refused.text), inside: leakOf(sfRed.inside.text), cookie: leakOf(cfRed.refused.text) }));
  ok('B-9d93 P1 wiring (r12105): server.js mounts the plain reply as the error step of /proxy/ and /sealed/, after the package and its tailnet wrapper', at("app.use(require('./src/server/tailnet-door.js').embedded(unblocker));") > 0 && at("app.use(['/proxy/', '/sealed/'], proxyPass.failure);") > at("app.use(require('./src/server/tailnet-door.js').embedded(unblocker));"));
  // (12) 主开发 r12108: A FAILURE WITH NO CODE leaves ONE journal line — its class name and its frames, NEVER its message — the same
  //      one again only after FAILURE_SAY_WINDOW_MS (a page that raises it at will cannot fill the journal); a failure WITH a code
  //      (refused, not resolving, not answering) leaves none. RED: 88d259619's reply (no line: no trace), in a copy.
  const sayLines = [];
  let sayClock = 5000000;
  const sayRoad = async (Pm) => { const ap = express(); ap.use('/sealed/', Pm.door); const s = await listen(ap); return { s, ask: (u) => askF(`http://127.0.0.1:${s.address().port}/sealed/${Pm.mint('view-say', '127.0.0.1')}/`, u) }; };
  const PS = PPM.create({ Unblocker, lookup: lookupF, dial, hubAddrs: () => [], now: () => sayClock, log: { warn: (l) => sayLines.push(String(l)) } });
  const R12 = await sayRoad(PS);
  await R12.ask(`http://inside.test:${SP}/`); await R12.ask(`http://inside.test:${SP}/`);
  const afterTwo = sayLines.length;
  for (const u of [`http://127.0.0.1:${SP}/own`, `http://nowhere.test:${SP}/`, `http://site.test:${DEAD}/`, `http://site.test:${HP}/`]) await R12.ask(u);
  const afterCodes = sayLines.length;
  sayClock += PPM.FAILURE_SAY_WINDOW_MS + 1;
  const third = await R12.ask(`http://inside.test:${SP}/`);
  const afterWindow = sayLines.length;
  await closedIn(R12.s);
  ok('B-9d93 P1 (r12108): a failure with NO code leaves ONE journal line — its class name and its frames, never its message — said again only after the window; failures with a code (the address refused, a name that does not resolve, a site that refuses or never answers) leave none', third.status === 500 && afterTwo === 1 && afterCodes === 1 && afterWindow === 2 && /answered 500: Error at /.test(sayLines[0]) && /test-proxy-post\.mjs:\d+/.test(sayLines[0]) && !sayLines.some((l) => l.includes('raised inside the pass') || l.includes(INSIDE)), JSON.stringify(sayLines));
  const forged = Object.assign(new Error('a message\n    at forged (/x/forged-place.js:1:1)'), {});
  const ff = PPM.framesOf(forged);
  ok('B-9d93 P1 (r12108): a message that spans lines never passes for a frame — the frames are read only after the stack\'s own head', Array.isArray(ff) && ff.length > 0 && !ff.some((f) => f.includes("forged")), JSON.stringify(ff));
  const SRCS = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8');
  const noSay = MUP.load('src/server/proxy-pass.js', anchored(SRCS, "  if (say) { try { say(err); } catch { /* the reply first */ } }\n", '', 'the failure\'s journal line'), 'p1-nosay');
  const redLines = [];
  const R12r = await sayRoad(noSay.create({ Unblocker, lookup: lookupF, dial, hubAddrs: () => [], now: () => sayClock, log: { warn: (l) => redLines.push(String(l)) } }));
  const redAsk = await R12r.ask(`http://inside.test:${SP}/`);
  await closedIn(R12r.s);
  ok('RED CONTROL (88d259619\'s reply, in a copy: the journal line out): a failure with no code is answered and leaves no trace', redAsk.status === 500 && redLines.length === 0, JSON.stringify({ status: redAsk.status, lines: redLines }));
  // (13) P1's FOLLOW (主开发 r12270 / r12272). M1: THE PAGE HOLDS ITS PASS (its own address), so a pass is BOUND at its mint to the
  //      address the mint came from — the socket's: the sign-in layer knows a client by nothing else — and the door and the socket answer
  //      any other address as a pass that is gone; the same address keeps working across the view's keep. RED: P1's tip, in a copy.
  const rawAsk = (port, u, headers = {}) => new Promise((resolve) => { const q = http.request({ host: '127.0.0.1', port, path: u, headers, agent: false }, (r) => { let b = ''; r.setEncoding('utf8'); r.on('data', (c) => { b += c; }); r.on('end', () => resolve({ status: r.statusCode, headers: r.headers, text: b })); }); q.on('error', (e) => resolve({ status: 0, headers: {}, text: String(e.code || e.message) })); q.setTimeout(6000, () => q.destroy(new Error('TIMEOUT'))); q.end(); });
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
  const roadAsk = async (Pm, u, headers = {}) => { const ap = express(); ap.use('/proxy/', Pm.ownRoad(langOfH)); ap.use((req, res) => res.end('own road')); const s = await listen(ap); const r = await rawAsk(s.address().port, u, headers); await closedIn(s); return r; };
  const OWN_REF = 'http://hub.test/proxy/http://box.lan/app', HUB_REF = 'http://hub.test/?desktop=1';
  const wordsOf = async (Pm) => {
    got.length = 0;
    const out = {};
    const SO1 = { 'sec-fetch-site': 'same-origin' };
    for (const [k, h] of Object.entries({ own: { ...SO1, referer: OWN_REF }, ownZh: { ...SO1, referer: OWN_REF, 'accept-language': 'zh-CN' }, ownJa: { ...SO1, referer: OWN_REF, 'accept-language': 'ja' }, plain: {}, older: { ...SO1, referer: HUB_REF }, elsewhere: { 'sec-fetch-site': 'cross-site', referer: 'http://other.example/page' }, elsewhereProxy: { 'sec-fetch-site': 'cross-site', referer: 'http://other.example/proxy/x' } })) out[k] = await roadAsk(Pm, `/proxy/http://site.test:${SP}/doc-${k}`, h);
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
  // after it is refused; a worker, a prefetch, a navigation, a cross-site or an unmarked ask is a document. RED: P1's tip refuses it.
  const SUB = { 'sec-fetch-site': 'same-origin', 'sec-fetch-dest': 'script', 'sec-fetch-mode': 'no-cors' };
  const subOf = async (Pm) => {
    got.length = 0;
    const sub = await roadAsk(Pm, `/proxy/http://site.test:${SP}/sub.js`, { ...SUB, cookie: 'vs_token=' + 'c'.repeat(64) + '; site=1', authorization: 'Bearer ' + 'z'.repeat(12), referer: OWN_REF, 'tailscale-user-login': 'user-l@example.invalid', 'x-forwarded-for': '198.51.100.7' });
    const sent = got.find((x) => x.url === '/sub.js');
    const doc = await roadAsk(Pm, `/proxy/http://site.test:${SP}/sub.js`, { 'sec-fetch-site': 'same-origin', 'sec-fetch-dest': 'document', 'sec-fetch-mode': 'navigate', referer: OWN_REF });
    const kinds = {};
    for (const [k, h] of Object.entries({ worker: { ...SUB, 'sec-fetch-dest': 'worker' }, sharedworker: { ...SUB, 'sec-fetch-dest': 'sharedworker' }, frame: { ...SUB, 'sec-fetch-dest': 'iframe' }, unmarked: {}, crossSite: { ...SUB, 'sec-fetch-site': 'cross-site' }, prefetch: { 'sec-fetch-site': 'same-origin', 'sec-fetch-dest': 'empty', 'sec-fetch-mode': 'no-cors', 'sec-purpose': 'prefetch' }, navigateEmpty: { 'sec-fetch-site': 'same-origin', 'sec-fetch-dest': 'empty', 'sec-fetch-mode': 'navigate' } })) kinds[k] = (await roadAsk(Pm, `/proxy/http://site.test:${SP}/k-${k}`, h)).status;
    return { sub: { status: sub.status, setCookie: sub.headers['set-cookie'] || null, nosniff: sub.headers['x-content-type-options'] || null, store: sub.headers['cache-control'] || null }, sent: sent ? { cookie: sent.cookie, referer: sent.referer, auth: sent.headers.authorization || null, id: sent.headers['tailscale-user-login'] || null, fwd: sent.headers['x-forwarded-for'] || null } : null, doc: doc.status, kinds, served: got.filter((x) => x.url === '/sub.js').length, askedKinds: got.filter((x) => x.url.startsWith('/k-')).map((x) => x.url) };
  };
  const s2 = await subOf(PB);
  ok('P1 follow M2 (2): a public SCRIPT of an own page is served on the sign-in road (200) — the site gets no cookie, no authorization, no Referer, nothing of who the person is, no forwarded mark; the answer sets no cookie, says nosniff and «no-store»', s2.sub.status === 200 && s2.sub.setCookie === null && s2.sub.nosniff === 'nosniff' && s2.sub.store === 'no-store' && !!s2.sent && s2.sent.cookie === null && s2.sent.referer === null && s2.sent.auth === null && s2.sent.id === null && s2.sent.fwd === null, JSON.stringify(s2));
  ok('P1 follow M2 (2): the SAME address asked as a DOCUMENT right after it is refused (403, the site asked once); a worker, a shared worker, a frame, an unmarked ask, a cross-site one, a prefetch and a navigation\'s mode are documents too — refused, the site never asked', s2.doc === 403 && s2.served === 1 && Object.values(s2.kinds).every((x) => x === 403) && s2.askedKinds.length === 0, JSON.stringify({ doc: s2.doc, served: s2.served, kinds: s2.kinds, asked: s2.askedKinds }));
  const SRCS2 = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8');
  const SUBLINE = SRCS2.split('\n').find((l) => l.startsWith('      if (ownPageSubresource(req)) { req.url = full; handNoCookie(req); return subresourceInst()(')) || '';
  const noSub = MUP.load('src/server/proxy-pass.js', anchored(SRCS2, SUBLINE + '\n', '', 'the second instance'), 'p1f-nosub');
  const s2Red = await subOf(noSub.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('RED CONTROL (P1\'s tip, in a copy): an own page\'s public script is refused on the sign-in road (its words in place of the script)', !!SUBLINE && s2Red.sub.status === 403 && s2Red.served === 0, JSON.stringify(s2Red.sub));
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
    try { TDm.upgrade(new Unblocker({ prefix: '/proxy/', ...TDm.agents() }))(sockReq(`/proxy/http://127.0.0.1:${SP}/ws${COPY}`), fs2, Buffer.alloc(0)); } catch (e) { t2 = e && e.constructor && e.constructor.name; }
    return { sealed: t1 || fs1.ended, cookie: t2 || fs2.ended };
  };
  const gLines = [], quiet = { log() {}, info() {}, warn() {}, error() {} };
  const PG = PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock, log: { warn: (l) => gLines.push(String(l)) } });
  const g = guardOf(PG, TDJ);
  const SG = await bindRoad(PG); const gReal = await sockAsk(SG.address().port, `/sealed/${PG.mint('view-guard2', '127.0.0.1')}/http://site.test:${SP}/ws${COPY}`); await closedIn(SG);
  ok('P1 follow (r12270 MUST): a socket ask with the package\'s cookie-copy word ends in a plain reply on the socket (the kind\'s status: a throw with no code, 500) — the sealed door (no sign-in) and the cookie road\'s — never a throw to the hub\'s uncaught road; one journal line by its class; a real socket the same, this process alive', /^HTTP\/1\.1 500 /.test(g.sealed) && /^HTTP\/1\.1 500 /.test(g.cookie) && /^HTTP\/1\.1 500/.test(gReal) && gLines.length === 1 && /answered 500: TypeError at /.test(gLines[0]), JSON.stringify({ g, gReal, gLines }));
  const SRCG = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8'), SRCTG = fs.readFileSync(path.join(REPO, 'src/server/tailnet-door.js'), 'utf8');
  const noGuard = MUP.load('src/server/proxy-pass.js', anchored(SRCG, '    try { instOf(m[1], e).onUpgrade(req, socket, head); } catch (err) { endSocketPlainly(socket, err, sayFailure); }\n', '    instOf(m[1], e).onUpgrade(req, socket, head);\n', 'the socket door\'s guard'), 'p1f-noguard');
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
  ok('P1 follow: the slow-request record names a sealed path «/sealed», never its pass; an /api/ path keeps its first three segments as before; server.js records through it', PPM.ledgerRouteOf(sealedPath) === '/sealed' && PPM.ledgerRouteOf('/api/file/serve/a/b.txt') === '/api/file/serve' && PPM.ledgerRouteOf('/') === '/' && SVP.includes("_httpWin.slow.push({ route: require('./src/server/proxy-pass.js').ledgerRouteOf(req.path), ms: Math.round(ms) });"), JSON.stringify([PPM.ledgerRouteOf(sealedPath), PPM.ledgerRouteOf('/api/file/serve/a/b.txt')]));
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
  await closedIn(hang);
  await new Promise((r) => S5.close(r)); await new Promise((r) => site.close(r));
}

// 5. wiring pins: server.js carries the exact pattern (unstaged-wiring class)
const sv = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
// lane webhook-l1-server: the skip is ONE pattern now (/proxy/ + the webhook door + its pairing route read their own bytes)
ok('server.js json parser skips /proxy/', gateOf(/OWN_BODY_RE = \/\^\\\/\(\?:proxy\\\//.test(sv)) && verdictOf(/OWN_BODY_RE\.test\(req\.path\)( \|\| \(persistenceRouter\.ownsBody && persistenceRouter\.ownsBody\(req\.path\)\))? \? next\(\) : jsonBody/.test(sv)));
// lane tailnet-names mounts it through the tailnet door (`app.use(require('./src/server/tailnet-door.js').embedded(unblocker))`):
// the mount is found either way — a vanished mount still reads -1 and fails
const unblockerAt = sv.search(/app\.use\((?:require\('\.\/src\/server\/tailnet-door\.js'\)\.embedded\()?unblocker\)/);
ok('unblocker still mounted AFTER auth (no open proxy)', unblockerAt >= 0 && sv.indexOf('auth.middleware()') < unblockerAt);

// 6. B-9d93 U1 (主开发 r11743): THE HUB's OWN SIGN-IN NEVER RIDES OUT through the proxy — the hub's wrapper (tailnet-door: the
// embedded middleware and its socket upgrade) cuts it AFTER the auth layer's read and BEFORE the package (unblocker 2.3.1 clones every
// request header to the other site, and its cookie-copy parameter copies every cookie it is sent); a site's own cookie travels
{
  const TD = require(path.join(REPO, 'src/server/tailnet-door.js'));
  const TOK = 'vs_token=' + 'b'.repeat(64);
  const seen = [];
  const site = http.createServer((req, res) => { seen.push({ url: req.url, cookie: req.headers.cookie || null }); res.writeHead(200, { 'content-type': 'text/plain' }); res.end('site'); });
  site.on('upgrade', (req, socket) => { seen.push({ url: req.url, cookie: req.headers.cookie || null, ws: true }); socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n\r\n'); socket.end(); });
  await new Promise((r) => site.listen(0, '127.0.0.1', r));
  const siteAt = `http://127.0.0.1:${site.address().port}`;
  const quiet = { log() {}, info() {}, warn() {}, error() {} };
  const world = async (TDM) => {
    const door = TDM.create({ log: quiet });
    const ub = new Unblocker({ prefix: '/proxy/' });
    let authSaw = '';
    const a = express();
    a.use((req, res, next) => { authSaw = String(req.headers.cookie || ''); next(); });   // the auth layer's place: it reads the cookie FIRST
    a.use(door.embedded(ub));
    const s = http.createServer(a); s.on('upgrade', (req, socket, head) => door.upgrade(ub)(req, socket, head));
    await new Promise((r) => s.listen(0, '127.0.0.1', r));
    const pt = s.address().port;
    seen.length = 0;
    const h = await timed(fetch(`http://127.0.0.1:${pt}/proxy/${siteAt}/page`, { headers: { cookie: `${TOK}; site=1` } }), 4000).catch(() => ({ status: 0 }));
    const cp = await timed(fetch(`http://127.0.0.1:${pt}/proxy/${siteAt}/x?__proxy_cookies_to=${encodeURIComponent('https://127.0.0.1:1/y')}`, { headers: { cookie: `${TOK}; site=1` }, redirect: 'manual' }), 4000).catch(() => null);
    const copied = cp ? cp.headers.getSetCookie() : null;
    await new Promise((resolve) => { const c = net.connect(pt, '127.0.0.1', () => c.write(`GET /proxy/${siteAt}/ws HTTP/1.1\r\nHost: 127.0.0.1:${pt}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\nCookie: ${TOK}; site=1\r\n\r\n`)); const t = setTimeout(() => { c.destroy(); resolve(); }, 3000); c.on('close', () => { clearTimeout(t); resolve(); }); c.on('error', () => { clearTimeout(t); resolve(); }); c.resume(); });
    await new Promise((r) => s.close(r));
    return { status: h.status, authSaw, http: seen.find((x) => !x.ws && x.url === '/page') || null, ws: seen.find((x) => x.ws) || null, copied };
  };
  const g = await world(TD);
  ok('B-9d93 U1: a proxied request reaches the site with the site\'s own cookie and NOT the hub\'s sign-in — the auth layer read it first', g.status === 200 && g.authSaw.includes(TOK) && !!g.http && g.http.cookie === 'site=1', JSON.stringify({ status: g.status, sent: g.http && g.http.cookie }));
  ok('B-9d93 U1: the proxy\'s SOCKET reaches the site with its own cookie and NOT the hub\'s sign-in', !!g.ws && g.ws.cookie === 'site=1', JSON.stringify({ sent: g.ws && g.ws.cookie }));
  ok('B-9d93 U1: the package\'s cookie-copy parameter finds no sign-in to copy — its answer sets the site\'s own cookie only', Array.isArray(g.copied) && g.copied.some((c) => /^site=1;/.test(c)) && !g.copied.some((c) => /^vs_token=/.test(c)), JSON.stringify(g.copied));
  const MUTU = mutantCopies('proxy-post-u1', REPO);
  const SRCT = fs.readFileSync(path.join(REPO, 'src/server/tailnet-door.js'), 'utf8');
  const red = await world(MUTU.load('src/server/tailnet-door.js', anchored(anchored(SRCT, "      require('../signin-table.js').dropSignIn(req.headers);\n", '', 'the HTTP cut'), "{ require('../signin-table.js').dropSignIn(req.headers); handshakeWithoutCookies(socket); return", '{ handshakeWithoutCookies(socket); return', 'the socket cut'), 'no-cut'));
  ok('RED CONTROL (the release\'s wrapper, in a copy): the hub\'s sign-in rides to the site on the request, its socket and the copy parameter\'s answer', !!red.http && !!red.ws && red.http.cookie.includes(TOK) && red.ws.cookie.includes(TOK) && Array.isArray(red.copied) && red.copied.some((c) => /^vs_token=/.test(c)), JSON.stringify({ http: red.http && red.http.cookie, ws: red.ws && red.ws.cookie, copied: red.copied }));
  const svU = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
  // at the train the train's own socket hold (B-2c22 U1: auth.holdSocket, kept before its judge) stands between the sign-in's judge and this hand-off
  ok('B-9d93 U1 wiring: the upgrade dispatcher hands a /proxy/ socket to the wrapper\'s cut (after the sign-in is judged and the train\'s socket hold, then P1 M1\'s scheme refused: r11830), never to the package directly', /pathname\.startsWith\('\/proxy\/'\)\) \{\s*if \(!auth\.requestAuthed\(req\)\) return deny\(\);\s*auth\.holdSocket\(req, socket\);\s*if \(proxyPass\.schemeRefused\(req\.url, '\/proxy\/'\)\) \{[^\n]*\n\s*require\('\.\/src\/server\/live-socket\.js'\)\.holdRawSocket\(socket, 'the embedded browser\\'s proxy'\); require\('\.\/src\/server\/tailnet-door\.js'\)\.upgrade\(unblocker\)\(req, socket, head\);/.test(svU) && !/unblocker\.onUpgrade\(req, socket, head\)/.test(svU));
  await new Promise((r) => site.close(r));
}

// 7. B-9d93 U2 (主开发 r11743 / r11746): NOTHING FROM ELSEWHERE LANDS AS THE HUB's — the sign-in's names (the hub's token; while this hub
// signs in through single sign-on, the provider's own cookie names, base and suffixed) are cut from what the hub forwards and dropped
// from a proxied site's answer
{
  const TBL = require(path.join(REPO, 'src/signin-table.js'));
  const CK = 'vs_token=t; __session=s; __client_uat_AbCd12-_=u; __session_abc=w; __clerk_db_jwt=d; __clerk_handshake_Zz9-_aB0=h; clerk_active_context=a; site=1';   // r11905 F5: clerk_active_context, the provider's own code sets it on the hub's origin
  const cut = (T, on) => { T.useSsoState(() => on); const r = T.withoutSignIn(CK); T.useSsoState(() => false); return r; };
  ok('B-9d93 U2: with single sign-on ON the provider\'s cookie names (base and suffixed) go with the hub\'s token; a name that only starts like one stays', cut(TBL, true) === '__session_abc=w; site=1', cut(TBL, true));
  ok('B-9d93 U2: with single sign-on OFF only the hub\'s own token goes', cut(TBL, false) === '__session=s; __client_uat_AbCd12-_=u; __session_abc=w; __clerk_db_jwt=d; __clerk_handshake_Zz9-_aB0=h; clerk_active_context=a; site=1', cut(TBL, false));
  const MUTT = mutantCopies('sso-names-u2', REPO);
  const TRED = MUTT.load('src/signin-table.js', anchored(fs.readFileSync(path.join(REPO, 'src/signin-table.js'), 'utf8'), "return n === TOKEN_COOKIE || (!!ssoOn() && SSO_COOKIE_RE.test(n));", 'return n === TOKEN_COOKIE;', 'the provider\'s names'), 'no-sso');
  ok('RED CONTROL (a table that knows the hub\'s token only, in a copy): with single sign-on on, the provider\'s session cookie still rides out', cut(TRED, true).includes('__session=s'), cut(TRED, true));
  // a proxied site's answer that sets a cookie bearing a sign-in name (single sign-on on): dropped; its own cookie kept
  const TD = require(path.join(REPO, 'src/server/tailnet-door.js'));
  const setter = http.createServer((req, res) => { res.writeHead(200, { 'content-type': 'text/plain', 'set-cookie': ['vs_token=evil; Path=/', '__session=planted; Path=/', 'site=2; Path=/'] }); res.end('set'); });
  await new Promise((r) => setter.listen(0, '127.0.0.1', r));
  const answerOf = async (steps, port = setter.address().port) => {
    const a = express(); a.use(new Unblocker({ prefix: '/proxy/', responseMiddleware: steps }));
    const s = http.createServer(a); await new Promise((r) => s.listen(0, '127.0.0.1', r));
    TBL.useSsoState(() => true);
    const r = await timed(fetch(`http://127.0.0.1:${s.address().port}/proxy/http://127.0.0.1:${port}/`), 4000).catch(() => null);
    TBL.useSsoState(() => false);
    await new Promise((x) => s.close(x));
    return r ? r.headers.getSetCookie() : null;
  };
  const kept = await answerOf([TD.dropSignInCookies]);
  ok('B-9d93 U2: a proxied site\'s cookie bearing a sign-in name never lands on the hub — its own cookie does (under its proxy path)', Array.isArray(kept) && kept.length === 1 && /^site=2; Path=\/proxy\//.test(kept[0]), JSON.stringify(kept));
  const landed = await answerOf([]);
  ok('RED CONTROL (the release\'s proxy, no step): the site\'s vs_token and __session land on the hub\'s host', Array.isArray(landed) && landed.some((c) => /^vs_token=evil/.test(c)) && landed.some((c) => /^__session=planted/.test(c)), JSON.stringify(landed));
  // r12041 (the round's small): the provider's names F5 read, by the ROAD of the proxy's PLAIN answer (single sign-on on)
  const provSite = http.createServer((req, res) => { res.writeHead(200, { 'content-type': 'text/plain', 'set-cookie': ['clerk_active_context=planted; Path=/', '__client_uat_AbCd12-_=1; Path=/', 'site=4; Path=/'] }); res.end('set'); });
  await new Promise((r) => provSite.listen(0, '127.0.0.1', r));
  const provKept = await answerOf([TD.dropSignInCookies], provSite.address().port);
  ok('B-9d93 (r12041): with single sign-on on, a proxied site\'s PLAIN answer setting the provider\'s names (clerk_active_context, F5\'s; a suffixed __client_uat) lands neither on the hub — its own cookie does, by the road', Array.isArray(provKept) && provKept.length === 1 && /^site=4; Path=\/proxy\//.test(provKept[0]), JSON.stringify(provKept));
  const TF5 = MUTT.load('src/signin-table.js', anchored(fs.readFileSync(path.join(REPO, 'src/signin-table.js'), 'utf8'), '|clerk_active_context)(?:_[A-Za-z0-9_-]{8})?$/;', ')(?:_[A-Za-z0-9_-]{8})?$/;', 'F5\'s name'), 'f5-none');
  TF5.useSsoState(() => true);
  const provRed = await answerOf([(data) => { if (data && data.headers && data.headers['set-cookie'] != null) data.headers['set-cookie'] = TF5.setCookiesWithoutSignIn(data.headers['set-cookie']); }], provSite.address().port);
  TF5.useSsoState(() => false);
  ok('RED CONTROL (the table without F5\'s name, in a copy, the same step on the same road): the site\'s clerk_active_context lands on the hub', Array.isArray(provRed) && provRed.some((c) => /^clerk_active_context=planted/.test(c)), JSON.stringify(provRed));
  await new Promise((r) => provSite.close(r));
  // the proxied site's SOCKET answer: the package copies its head whole, cookies unrewritten — the wrapper sends it with none
  const wsSite = http.createServer(); wsSite.on('upgrade', (req, socket) => { socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSet-Cookie: vs_token=evil; Path=/\r\nSet-Cookie: __session=planted; Path=/\r\nset-cookie: site=3; Path=/\r\n\r\nTAIL'); socket.end(); });   // r11905: the provider's name on the proxy's socket road too (single sign-on on, below)
  await new Promise((r) => wsSite.listen(0, '127.0.0.1', r));
  const wsAnswer = async (TDM) => {
    const ub = new Unblocker({ prefix: '/proxy/' }); const door = TDM.create({ log: { log() {}, info() {}, warn() {}, error() {} } });
    const s = http.createServer(express()); s.on('upgrade', (req, socket, head) => door.upgrade(ub)(req, socket, head));
    await new Promise((r) => s.listen(0, '127.0.0.1', r)); const pt = s.address().port;
    const got = await new Promise((resolve) => { let d = ''; const c = net.connect(pt, '127.0.0.1', () => c.write(`GET /proxy/http://127.0.0.1:${wsSite.address().port}/ws HTTP/1.1\r\nHost: 127.0.0.1:${pt}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n`)); c.on('data', (x) => { d += x; }); const t = setTimeout(() => { c.destroy(); resolve(d); }, 3000); c.on('close', () => { clearTimeout(t); resolve(d); }); c.on('error', () => {}); });
    await new Promise((r) => s.close(r));
    return got;
  };
  TBL.useSsoState(() => true); const wsKept = await wsAnswer(TD); TBL.useSsoState(() => false);
  ok('B-9d93 U2: a proxied site\'s SOCKET answer reaches the browser with no cookie (the package would copy them unrewritten; r11905: the provider\'s __session with single sign-on on among them) — its handshake and its bytes as they came', /^HTTP\/1\.1 101 /.test(wsKept) && !/set-cookie/i.test(wsKept) && wsKept.endsWith('TAIL'), JSON.stringify(wsKept));
  const MUTW = mutantCopies('proxy-post-u2', REPO);
  const wsRed = await wsAnswer(MUTW.load('src/server/tailnet-door.js', anchored(fs.readFileSync(path.join(REPO, 'src/server/tailnet-door.js'), 'utf8'), ' handshakeWithoutCookies(socket); return unblocker', ' return unblocker', 'the socket answer\'s cut'), 'u2-no-head'));
  ok('RED CONTROL (the wrapper without the cut, in a copy): the site\'s socket answer sets vs_token at the whole site\'s path on the hub', /\r\nSet-Cookie: vs_token=evil; Path=\/\r\n/i.test(wsRed), JSON.stringify(wsRed));
  await new Promise((r) => wsSite.close(r));
  const TBH = require(path.join(REPO, 'src/signin-table.js'));
  ok('B-9d93 U2: the head filter keeps every other line in its place, and the kept cookies where the first one stood', TBH.headCookies('HTTP/1.1 101 X\r\nA: 1\r\nSet-Cookie: a=1\r\nB: 2\r\nset-cookie: vs_token=x\r\n\r\n', TBH.setCookiesWithoutSignIn) === 'HTTP/1.1 101 X\r\nA: 1\r\nSet-Cookie: a=1\r\nB: 2\r\n\r\n' && TBH.headCookies('HTTP/1.1 101 X\r\n\r\n', () => ['z=1']) === 'HTTP/1.1 101 X\r\n\r\n');
  ok('B-9d93 U2 wiring: server.js hands the package the drop as a response step (after its own cookie step)', /function stripFrameHeaders\(data\) \{\s*delete data\.headers\['x-frame-options'\];\s*\},\s*require\('\.\/src\/server\/tailnet-door\.js'\)\.dropSignInCookies,/.test(fs.readFileSync(path.join(REPO, 'server.js'), 'utf8')));
  await new Promise((r) => setter.close(r));
}

target.close(); proxySrv.close();
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
