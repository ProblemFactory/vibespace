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
import { anchored, deadPort, freePort } from './scratch.mjs';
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
const { answered } = require(path.join(REPO, 'src/server/proxy-pass.js'));   // the hub's own form of the package (server.js, 主开发 r15093): never the bare one

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (typeof cond !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof cond}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (cond) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.error(`  ✗ ${name}${extra ? ' — ' + extra : ''}`); } };

// FREE ports (2026-09-07 round 2): a fixed pair is a claim on a name the whole
// BOX shares, and the fast tier that runs this suite is fail-fast with no
// retry — one squatter from any of this machine's ~160 checkouts of this repo
// turns an unrelated push red. Nothing outside this process needs the numbers.
// freePort is scratch.mjs's — 主开发 r13959: the helper's pick (scratch.mjs: the band, claimed for this process's life)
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
app.use(answered(Unblocker, { prefix: '/proxy/', responseMiddleware: [function stripFrameHeaders(data) { delete data.headers['x-frame-options']; }] }));
const proxySrv = app.listen(PROXY_PORT);
await new Promise((r) => proxySrv.on('listening', r));

const base = `http://127.0.0.1:${PROXY_PORT}`;
const tgt = `http://127.0.0.1:${TARGET_PORT}`;
const timed = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('TIMEOUT ' + ms + 'ms')), ms))]);
const closedIn = (s, ms = 3000) => { try { s.closeAllConnections?.(); } catch { } let won = false; return Promise.race([new Promise((r) => s.close(r)), new Promise((r) => setTimeout(() => { won = true; r(); }, ms).unref())]).then(() => { if (won) console.log(`  · a server's close waited out its ${ms} ms bound (something it held never closed: r12535 A6 says it, never hides it)`); }); };   // a server's close under a bound: a leftover socket never holds the suite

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
    !/not on this device/.test(lp.viaName.text) && !lp.localZh.text.includes('不在这台设备上') && !lp.localJa.text.includes('このデバイス上のものではありません') && /machine VibeSpace runs on/.test(lp.viaName.text) && /VibeSpace 所在.+上的服务/.test(lp.localZh.text) && lp.localJa.text.includes('VibeSpace が動いているマシン上のサービス'), lp.viaName.text.slice(0, 240));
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
  const atF93 = MUP.load('src/server/proxy-pass.js', anchored(anchored(anchored(SRCPP, "    if (!headerLaw(req, e, keyOf(full, `${PREFIX}${m[1]}/`), requestKind(req))) return wordsPage(res, 431, LAW_REFUSED_WORDS[lang] || LAW_REFUSED_WORDS.en);   // r12151 step two: the header law, before the package reads (r12535 M1: the address as the package reads it; r12542 F1: refused by name)\n", '', 'the header law (step two)'), "    if (req.headers && req.headers.referer != null) { let own = false; try { own = new URL(String(req.headers.referer)).pathname.startsWith(\`\${PREFIX}\${m[1]}/\`); } catch { /* not an address */ } if (!own) delete req.headers.referer; }   // r12146 (1)\n", '', 'the Referer allow-list'), "  for (const k of Object.keys(h)) { const l = k.toLowerCase(); if (l.startsWith('x-forwarded-') || FORWARD_HEADERS.includes(l)) delete h[k]; }   // r12146 (3)\n", '', 'the forwarded kinds'), 'p1-noref');
  const PRF = atF93.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock });
  const appRF = express(); appRF.use('/sealed/', PRF.door); const SRF = http.createServer(appRF); await new Promise((r) => SRF.listen(0, '127.0.0.1', r));
  const HRF = `http://127.0.0.1:${SRF.address().port}`;
  const askRF = async (u, h = {}) => { const r = await timed(fetch(HRF + u, { headers: h, redirect: 'manual' }), 6000).catch(() => null); if (r) await r.text().catch(() => ''); };
  const wkRed = await walkAsk(askRF, HRF, PRF.mint('view-rf', '127.0.0.1'), PRF.mint('view-rf2', '127.0.0.1'));
  ok('RED CONTROL (f93fad4fc\'s door, in a copy): the hub page\'s full address reaches the site as its Referer, and the forwarded kinds go on', !!wkRed.hub && String(wkRed.hub.referer || '').startsWith(`${HRF}/`) && leftW(wkRed.hub).includes('x-forwarded-host'), JSON.stringify({ referer: wkRed.hub && wkRed.hub.referer, left: leftW(wkRed.hub) }));
  await new Promise((r) => SRF.close(r));
  // r12151's red: the request step without the identity fence (e39add3bb's), in a copy
  const noId = MUP.load('src/server/proxy-pass.js', anchored(anchored(SRCPP, "    if (!headerLaw(req, e, keyOf(full, `${PREFIX}${m[1]}/`), requestKind(req))) return wordsPage(res, 431, LAW_REFUSED_WORDS[lang] || LAW_REFUSED_WORDS.en);   // r12151 step two: the header law, before the package reads (r12535 M1: the address as the package reads it; r12542 F1: refused by name)\n", '', 'the header law (step two)'), "  for (const k of Object.keys(h)) { const l = k.toLowerCase(); if (IDENTITY_PREFIXES.some((p) => l.startsWith(p)) || IDENTITY_HEADERS.includes(l)) delete h[k]; }   // r12151: a first fence\n", '', 'the identity fence'), 'p1-noid');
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
  const cookieRoad = (Pinst) => { const a = express(); a.use('/proxy/', Pinst.ownRoad(() => 'en')); a.use(answered(Unblocker, { prefix: '/proxy/', ...TDJ.agents() })); return a; };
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
    const ap = express(); ap.use(TDF.embedded(answered(Unblocker, { prefix: '/proxy/', ...TDF.agents() }))); if (step) ap.use(['/proxy/', '/sealed/'], P.failure);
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
  await closedIn(hang);
  await new Promise((r) => S5.close(r)); await new Promise((r) => site.close(r));
}

// 4d. B-9d93 HALF ONE, THE STORAGE IN MEMORY (主开发 r11771 C4 (ii), formed again r15039 / r15061): one small script FIRST in a sealed HTML
// document gives its page an in-memory localStorage, sessionStorage and document.cookie. (a) WHERE it goes, the real walk on every shape,
// whole and cut at every byte; (b) through the real door: once, only into a document asked as one, every other byte as without the step (a
// copy with the step out is the measure); (c) what is held back is bounded; (d) the cookie script itself.
{
  const PPS = require(path.join(REPO, 'src/server/proxy-pass.js'));
  const SRC = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8');
  const MUS = mutantCopies('proxy-pass-store', REPO);
  const copy = (from, to, name, tag) => MUS.load('src/server/proxy-pass.js', anchored(SRC, from, to, name), tag);
  const PRE = PPS.STORAGE_PRELUDE(), PUBS = '93.184.215.14';
  // (a) shape → where the script goes: «|» marks the place, no mark: left alone (-1)
  const SHAPES = {
    head: '<!doctype html><html><head>|<title>t</title></head><body>x<head></head></body></html>',
    upper: '<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.01//EN">\n<HTML LANG="en">\n<HEAD profile="a>b">|<TITLE>t</TITLE>',
    headerTag: '<!doctype html>|<header>top</header><script>1</script>',   // <header> is not <head>
    noHead: '<!doctype html><html lang=en>|<body class="b">y</body></html>',
    noDoctype: '<html>|<body><a href="/x">other</a></body></html>',   // the shape the suites' stand-in sites send
    noTags: '|<title>t</title><p>x', scriptFirst: '|<script>localStorage.a</script>',
    comment: '\xEF\xBB\xBF<!-- a <head> in words, a > too -->\n<?xml version="1.0"?><!doctype html><!--> <html data-a = \'x>y\' data-b=z"q><head\n>|<meta charset="utf-8">',
    bangEnd: '<!doctype html>|<!--x--!><script>var s="--><head>";</script>', bangOpen: '<!doctype html>|<!--!><head>--><title>t</title>',   // a comment ends at --!> too, never by its own opening
    eqFirst: '<!doctype html><html><head =">|<script>var s=">";</script>', unquoted: '<!doctype html><html a=b=">|<title>">t</title>',   // a quote opens a value only where a value begins
    vtHtml: '<html\v lang="x"><title>t</title></html>', vtHead: '<!doctype html><html>|<head\v><title>t</title>', nbspHead: '<!doctype html>|<head\xA0><title>t</title>',   // six signs alone end a tag's name: with any other it is another tag, and the content begins
    bom: '\xEF\xBB\xBF|<body>x', json: '{"a":"<head>"}', words: 'not a page <head>', part: '<div>a part</div><head>', partHeader: '<header>a part</header>', nothing: '', space: ' \n ',
  };
  const placeOf = (s) => { const n = s.indexOf('|'); return { text: s.replace('|', ''), at: n }; };
  const wholeOf = (Mod, text) => { const r = Mod.documentStart()(text); return r === undefined ? -1 : r; };
  const cutOf = (Mod, text) => { const rd = Mod.documentStart(); for (const c of text) { const r = rd(c); if (r !== undefined) return r; } return -1; };
  const misplaced = (Mod) => Object.entries(SHAPES).filter(([, s]) => { const { text, at } = placeOf(s); return wholeOf(Mod, text) !== at || cutOf(Mod, text) !== at; }).map(([k]) => k);
  ok(`B-9d93 storage (a): the script's place in ${Object.keys(SHAPES).length} shapes, whole and cut at every byte — after the real <head>, else <html>, else the doctype, else a document's first tag; a <header>, a <head> in a comment and a > inside a quoted value never taken; JSON, words and a part of a page left alone`, misplaced(PPS).length === 0, JSON.stringify(misplaced(PPS).map((k) => [k, placeOf(SHAPES[k]).at, wholeOf(PPS, placeOf(SHAPES[k]).text), cutOf(PPS, placeOf(SHAPES[k]).text)])));
  const loose = copy('  let text = \'\', i = 0, start = 0, begun = false, at = -1, seek = 0, quote = \'\', st = 0;\n', '  let all = \'\'; return function old(more) { all += more; const m = /<head[^>]*>/i.exec(all); return m ? m.index + m[0].length : undefined; };\n  let text = \'\', i = 0, start = 0, begun = false, at = -1, seek = 0, quote = \'\', st = 0;\n', 'a search for <head', 'store-loose');
  const looseMissed = misplaced(loose);
  ok('RED CONTROL (a search for the first <head instead of the walk, in a copy): a <header>, a <head> in a comment, JSON and a page with no <head> are all misplaced', ['headerTag', 'comment', 'json', 'noDoctype'].every((k) => looseMissed.includes(k)), JSON.stringify(looseMissed));
  const noCheck = copy('if (at < 0 && DOCUMENT_TAGS.has(name)) at = start;', 'if (at < 0) at = start;', 'the document check', 'store-nocheck');
  ok('RED CONTROL (the document check out, in a copy): a part of a page sent as text/html gets a script', misplaced(noCheck).includes('part'), JSON.stringify(misplaced(noCheck)));
  const anySpace = copy('/^<([a-z]+)[ \\t\\n\\f\\r/>]/.exec(word)', '/^<([a-z]+)[\\s/>]/.exec(word)', 'the end of a tag\'s name', 'store-anyspace');
  ok('RED CONTROL (a tag\'s name read as ending at any white space, in a copy): a vertical tab or a no-break space in the name is taken for <html> or <head>', JSON.stringify(misplaced(anySpace)) === '["vtHtml","vtHead","nbspHead"]', JSON.stringify(misplaced(anySpace)));
  const oneEnd = copy('const end = /--!?>/g;', 'const end = /-->/g;', 'a comment\'s second end', 'store-oneend'), anyQuote = copy("else st = c === '=' && st ? BEFORE_VALUE : IN_NAME;", "else st = c === '=' ? BEFORE_VALUE : IN_NAME;", 'where a value begins', 'store-anyquote');
  ok('RED CONTROLS (a comment read as ending at --> only; a quote after any = opening a value; each in a copy): the script lands INSIDE the page\'s own script', misplaced(oneEnd).includes('bangEnd') && misplaced(anyQuote).includes('eqFirst'), JSON.stringify([misplaced(oneEnd), misplaced(anyQuote)]));
  // (b) through the door
  const DOC = 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8';   // what a browser's navigation names in its Accept (over plain http its only mark)
  const pages = { '/doc': placeOf(SHAPES.head).text, '/header': placeOf(SHAPES.headerTag).text, '/bare': placeOf(SHAPES.noDoctype).text, '/json': SHAPES.json, '/part': SHAPES.part, '/accent': '<!doctype html><html><head><title>é — 中文 — 🙂</title></head><body>é</body></html>' };
  const typeOf = (u) => (u === '/plain' ? 'text/plain' : u === '/xhtml' ? 'application/xhtml+xml' : ['/gbk', '/uncoded'].includes(u) ? 'text/html' : 'text/html; charset=utf-8');
  pages['/gbk'] = Buffer.from('<!doctype html><html><head><meta charset="gbk"><title>\xD6\xD0\xCE\xC4</title> </head><body>\xD6\xD0\xCE\xC4</body></html>', 'latin1');   // «中文» in GBK, the coding named in a meta tag alone; the space after the title puts it into the piece the script's step holds (the package keeps a page's last word back)
  pages['/uncoded'] = pages['/accent'];   // UTF-8 with no coding named anywhere
  pages['/plain'] = pages['/doc']; pages['/xhtml'] = '<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>t</title></head><body>x</body></html>';
  pages['/download'] = pages['/doc']; pages['/saved'] = pages['/doc']; pages['/named'] = pages['/doc']; pages['/fragment'] = '<style>.a{}</style><div>a part</div>';   // a fragment that begins as a document may
  const SAID = { '/download': 'attachment; filename="p.html"', '/saved': 'Download; filename="p.html"', '/named': 'filename="p.html"', '/header': 'inline; filename="p.html"' };   // a browser saves any type but «inline»; a header that names no type is shown
  const st = http.createServer((q, r) => {
    const u = q.url.split('?')[0]; r.writeHead(200, { 'content-type': typeOf(u), ...(SAID[u] ? { 'content-disposition': SAID[u] } : {}) }); r.end(pages[u] || '');
  });
  await new Promise((r) => st.listen(0, '127.0.0.1', r));
  const lk = (h, o, cb) => (h === 'store.test' ? (o && o.all ? cb(null, [{ address: PUBS, family: 4 }]) : cb(null, PUBS, 4)) : cb(Object.assign(new Error('ENOTFOUND'), { code: 'ENOTFOUND' })));
  const roadOf = async (Mod, extra = {}) => {
    const Pi = Mod.create({ Unblocker, lookup: lk, dial: (ip) => (ip === PUBS ? '127.0.0.1' : ip), hubAddrs: () => [], ...extra });
    const ap = express(); ap.use('/sealed/', Pi.door); const s = http.createServer(ap); await new Promise((r) => s.listen(0, '127.0.0.1', r));
    const pp = Pi.mint('view-store', '127.0.0.1');
    const ask = (u, headers = { accept: DOC }) => timed(new Promise((resolve, rej) => { http.get({ host: '127.0.0.1', port: s.address().port, path: `/sealed/${pp}/http://store.test:${st.address().port}${u}`, headers }, (r) => { const b = []; r.on('data', (d) => b.push(d)); r.on('end', () => resolve({ text: Buffer.concat(b).toString('utf8').split(pp).join('PASS'), status: r.statusCode, type: r.headers['content-type'] })); }).on('error', rej); }), 6000).catch((e) => ({ text: 'ERR ' + e.message, status: 0 }));
    return { ask, end: () => closedIn(s) };
  };
  const noStep = copy(', sealedResponse, storagePrelude] });', ', sealedResponse] });', 'the storage step', 'store-none');
  const real = await roadOf(PPS), bare = await roadOf(noStep);
  const got4 = {}; for (const u of Object.keys(pages)) got4[u] = { with: (await real.ask(u)).text, without: (await bare.ask(u)).text };
  const once = (u, before) => { const g = got4[u]; return g.with.split(PRE).length === 2 && g.with.startsWith(before + PRE) && g.with.replace(PRE, '') === g.without; };
  ok('B-9d93 storage (b): through the door a sealed document carries the script ONCE — right after its <head> (before the package\'s own script), its doctype still first; with a <header> only, after its doctype; with no doctype and no <head>, after its <html> — and every other byte is as without the step', once('/doc', '<!doctype html><html><head>') && once('/header', '<!doctype html>') && once('/bare', '<html>') && once('/accent', '<!doctype html><html><head>') && got4['/accent'].with.includes('é — 中文 — 🙂'), JSON.stringify(Object.fromEntries(['/doc', '/header', '/bare', '/accent'].map((u) => [u, got4[u].with.replace(PRE, '«PRE»').slice(0, 120)]))));
  const HEADED = '<!doctype html><html><head>', coded = async (w) => { const g = await w.ask('/gbk'), u = await w.ask('/uncoded'); return { type: [g.type, u.type], gbk: g.text.startsWith(HEADED + PRE) && g.text.includes('<title>中文</title>') && g.text.includes('<body>中文</body>') && g.text.includes('charset="UTF-8"'), uncoded: u.text.startsWith(HEADED + PRE) && u.text.includes('<title>é — 中文 — 🙂</title>') && u.text.includes('<body>é</body>') }; };
  const codedReal = await coded(real);
  ok('B-9d93 storage (b): a GBK page that names its coding only in a meta tag, and a UTF-8 page that names none, read right with the script in place — once, right after the <head>, and said to be UTF-8 as they are now sent', codedReal.gbk && codedReal.uncoded && once('/gbk', HEADED) && once('/uncoded', HEADED) && codedReal.type.every((t) => t === 'text/html; charset=UTF-8'), JSON.stringify([codedReal, got4['/gbk'].with.replace(PRE, '«PRE»').slice(0, 160)]));
  const latinRoad = await roadOf(copy('const all = Buffer.concat(held); held = [];\n', 'const all = Buffer.from(Buffer.concat(held).toString(\'latin1\')); held = [];\n', 'the held bytes as they came', 'store-latin')), codedRed = await coded(latinRoad); await latinRoad.end();
  ok('RED CONTROL (what is held written again as one character a byte, in a copy): both pages\' words are broken', codedRed.gbk === false && codedRed.uncoded === false, JSON.stringify(codedRed));
  const LEFT = ['/xhtml', '/plain', '/json', '/part', '/download', '/saved'], touched = (u, t) => t !== got4[u].without;
  ok('B-9d93 storage (b): XHTML, text/plain, JSON, a part of a page sent as text/html and a page the browser is told to save (by attachment, or by a type it does not know) get nothing from this step — as without it, byte for byte; a header naming no type is shown, with the script', LEFT.every((u) => !touched(u, got4[u].with) && got4[u].with.length > 0) && got4['/named'].with.includes(PRE), JSON.stringify(LEFT.filter((u) => touched(u, got4[u].with))));
  ok('RED CONTROL (the pass\'s package without the storage step, in a copy): a sealed document gets no script', !got4['/doc'].without.includes(PRE) && got4['/doc'].without.includes('<title>t</title>'), got4['/doc'].without.slice(0, 120));
  const marks = (dest, mode, accept = '*/*') => ({ accept, 'sec-fetch-dest': dest, 'sec-fetch-mode': mode, 'sec-fetch-site': 'same-origin' });
  const OWN = { fetch: marks('empty', 'cors'), 'fetch naming every document type': marks('empty', 'cors', DOC), image: marks('image', 'no-cors', DOC), script: marks('script', 'no-cors'), 'unmarked fetch': { accept: '*/*' }, 'unmarked fetch for text/html': { accept: 'text/html, */*; q=0.01' }, 'a page library\'s unmarked fetch for the next page': { accept: 'text/html, application/xhtml+xml' } };
  const ownOf = async (w) => { const hit = []; for (const [k, h] of Object.entries(OWN)) for (const u of ['/doc', '/fragment']) if ((await w.ask(u, h)).text.includes(PRE)) hit.push(k + ' ' + u); return hit; };
  const ownHit = await ownOf(real), shown = []; for (const d of PPS.DOCUMENT_DESTS) shown.push((await real.ask('/doc', marks(d, 'navigate'))).text.includes(PRE));
  ok(`B-9d93 storage (b): what a page asks for itself — a fetch, an image, a script, marked or not, a document or a fragment — gets no script; a document's own load carries it, by its mark (${[...PPS.DOCUMENT_DESTS].join(', ')}) or, where the browser sends none, by the Accept a browser writes for a navigation`, ownHit.length === 0 && shown.length === 5 && shown.every((x) => x === true) && got4['/fragment'].with.includes(PRE), JSON.stringify({ ownHit, shown }));
  const redRoad = async (from, name, tag, read) => { const w = await roadOf(copy(from, '', name, tag)); const v = await read(w); await w.end(); return v; };
  const noType = await redRoad("String(data.contentType || '').toLowerCase() !== 'text/html' || ", 'the type check', 'store-notype', async (w) => [(await w.ask('/xhtml')).text.includes(PRE), (await w.ask('/plain')).text.includes(PRE)]);
  const noAsked = await redRoad('!documentAsked(data.clientRequest) || ', 'the document check of the ask', 'store-noasked', ownOf);
  const noSave = await redRoad(" || savedNotShown((data.headers || {})['content-disposition'])", 'the download check', 'store-nosave', async (w) => (await w.ask('/download')).text.includes(PRE) && (await w.ask('/saved')).text.includes(PRE));
  const twoWords = await redRoad(' && /\\*\\/\\*/.test(accept)', 'the third word of a navigation\'s Accept', 'store-twowords', ownOf);
  ok('RED CONTROLS (each check out, in a copy): XHTML and plain text get the script; a page\'s own fetches, its image and its script get it; a saved page gets it; with the third word of a navigation\'s Accept not asked for, the page library\'s fetch gets it', noType.every((x) => x === true) && noAsked.length === 2 * Object.keys(OWN).length && noSave === true && twoWords.length === 2 && twoWords.every((x) => x.startsWith('a page library')), JSON.stringify({ noType, noAsked, noSave, twoWords }));
  let goneClock = 1000; const goneRoad = await roadOf(PPS, { now: () => goneClock }), alive = await goneRoad.ask('/doc'); goneClock += PPS.DIES_AFTER_MS + 1; const gone = await goneRoad.ask('/doc'); await goneRoad.end();
  ok('B-9d93 storage (b): a pass that is gone answers the hub\'s own words (410) with no script in them', alive.status === 200 && alive.text.includes(PRE) && gone.status === 410 && gone.text.length > 0 && !gone.text.includes('<script'), JSON.stringify([alive.status, gone.status, gone.text.slice(0, 80)]));
  // (c) THE BOUND: a start that never ends, piece by piece through the step itself (no package before it: its own search is another unit's)
  const { PassThrough } = require('stream');
  const feed = async (Mod, pieces) => {
    const data = { contentType: 'text/html', headers: {}, clientRequest: { method: 'GET', headers: { accept: DOC } }, stream: new PassThrough() }, src = data.stream;
    Mod.storagePrelude(data); const out = []; let sent = 0, had = 0, most = 0; data.stream.on('data', (d) => { out.push(d); had += d.length; });
    const done = new Promise((r) => data.stream.on('end', r));
    for (const p of pieces) { src.write(p); sent += p.length; await new Promise((r) => setImmediate(r)); most = Math.max(most, sent - had); }
    src.end(); await timed(done, 6000).catch(() => { out.push(Buffer.from(' «never ended»')); }); return { text: Buffer.concat(out).toString('latin1'), most };
  };
  const CUT = ['<!doctype html><html><hea', 'd lang="x"><title>s</title></head><body>z', '</body></html>'];   // the pieces by construction (over a socket two writes may arrive as one)
  const cut = await feed(PPS, CUT), noCarry = await feed(copy('      if (at === undefined) return next();\n', '      if (at === undefined) { placed = true; const all = Buffer.concat(held); held = []; return next(null, all); }\n', 'the piece held back', 'store-nocarry'), CUT);
  ok('B-9d93 storage (r11845): a <head> tag cut across two pieces is read whole — the script once, right after it, every byte as sent', cut.text.startsWith('<!doctype html><html><head lang="x">' + PRE) && cut.text.replace(PRE, '') === CUT.join(''), cut.text.replace(PRE, '«PRE»').slice(0, 160));
  ok('RED CONTROL (nothing held back, in a copy): the cut <head> is missed and the document gets no script', noCarry.text === CUT.join(''), noCarry.text.slice(0, 120));
  const PIECE = 4096, run = (s) => s.repeat(Math.ceil(PIECE / s.length)).slice(0, PIECE), many = (s, n = 32) => Array.from({ length: n }, () => run(s));
  const never = { head: many('<head '), comment: ['<!doctype html><!--', ...many('a <head> ')], quote: ['<!doctype html><html a="', ...many('>')], space: many(' ') };
  const fed = {}; for (const [k, v] of Object.entries(never)) fed[k] = { v: v.join(''), ...(await feed(PPS, v)) };
  const LIM = PPS.STORAGE_HOLD_MAX + 2 * PIECE;
  ok(`B-9d93 storage (c): a start that never ends (a <head, a comment, a quoted value, white space; 128 KB in 4 KB pieces) — what is held stays under its bound (${PPS.STORAGE_HOLD_MAX} bytes and the piece that passes it), every byte goes on, and after a doctype the script stands right behind it`, Object.values(fed).every((x) => x.most <= LIM && x.text.replace(PRE, '') === x.v) && ['comment', 'quote'].every((k) => fed[k].text.startsWith('<!doctype html>' + PRE)) && !fed.space.text.includes(PRE), JSON.stringify(Object.fromEntries(Object.entries(fed).map(([k, x]) => [k, x.most]))));
  const unbound = await feed(copy('const wait = () => (text.length >= max ? at : undefined);', 'const wait = () => undefined;', 'the bound', 'store-unbound'), never.comment);
  ok('RED CONTROL (no bound, in a copy): the whole never-ending comment is held', unbound.most > LIM, String(unbound.most));
  // (d) THE COOKIE SCRIPT itself, where the browser's own throws and where it does not
  const vm = require('vm'), PAST = 'expires=Thu, 01 Jan 1970 00:00:00 GMT', SPACED = PAST.replace('=', ' = '), LATER = 'expires=Fri, 01 Jan 2100 00:00:00 GMT';
  const runCookie = (Mod, document) => { vm.runInNewContext(Mod.COOKIE_PRELUDE.replace(/^<script>|<\/script>$/g, ''), { document, Object, String, Number, Date, isNaN }); return document; };
  const shutDoc = () => ({ get cookie() { throw new Error('SecurityError'); }, set cookie(v) { throw new Error('SecurityError'); } });
  const cookieWalk = (Mod) => {
    const d = runCookie(Mod, shutDoc()), put = (...w) => { for (const v of w) d.cookie = v; return d.cookie; };
    return { three: put('a=1; path=/; secure', 'b=x=y', '__proto__=p'), gone: put('a=2', 'b=; Max-Age=0', '__proto__=; ' + PAST, 's=1', 's=; Max-Age = 0', 't=1', 't=; ' + SPACED, 'nameless'), kept: put('z=1; expires=0', 'e=1; Max-Age=', 'w=1; Max-Age=soon', `m=1; Max-Age=100; ${PAST}`, 'n=1', `n=2; Max-Age=-1; ${LATER}`) };
  };
  const WALK = JSON.stringify({ three: 'a=1; b=x=y; __proto__=p', gone: 'a=2', kept: 'a=2; z=1; e=1; w=1; m=1' }), walked = JSON.stringify(cookieWalk(PPS));
  const own = (Mod) => { const d = runCookie(Mod, { cookie: 'own=1' }); return d.cookie === 'own=1' && 'value' in Object.getOwnPropertyDescriptor(d, 'cookie'); };
  ok('B-9d93 storage (d): the cookie script keeps each write by its name (any name), a second write replaces, a Max-Age of 0 or less or a past expiry removes (with spaces around its = too), Max-Age before the expiry; an expiry that names no month and a Max-Age that is no number say nothing, as in a browser', walked === WALK, walked);
  ok('B-9d93 storage (d): where the browser\'s own cookie answers, the script changes nothing', own(PPS) === true, '');
  const noDelete = copy('if(age!==null?age<=0:end!==null&&end<=Date.now())delete m[k];else ', '', 'a cookie\'s end', 'store-nodelete'), noOwn = copy('var ok=false;try{document.cookie;ok=true}catch(e){}if(ok)return;var m', 'var m', 'the browser\'s own first', 'store-noown'), noTrim = copy('n=a.slice(0,e<0?a.length:e).trim().toLowerCase()', 'n=a.slice(1,e<0?a.length:e).toLowerCase()', 'an attribute\'s own name', 'store-notrim');
  ok('RED CONTROLS (each in a copy): with no end a removed cookie stays; an attribute read with its spaces keeps the two written so; without its first question the script covers a cookie that works', cookieWalk(noDelete).gone !== 'a=2' && cookieWalk(noTrim).gone === 'a=2; s=; t=' && own(noOwn) === false, JSON.stringify([cookieWalk(noDelete).gone, cookieWalk(noTrim).gone, own(noOwn)]));
  ok('B-9d93 storage (d): the script is the published pages\' own prelude (ONE implementation) and the cookie one; it asks nothing of anyone', PRE === require(path.join(REPO, 'src/server/page-prelude.js')).COMPAT_PRELUDE + PPS.COOKIE_PRELUDE && !/fetch\(|XMLHttpRequest|sendBeacon|https?:|postMessage/.test(PRE), String(PRE.length));
  await real.end(); await bare.end(); await closedIn(st);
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
    const ub = answered(Unblocker, { prefix: '/proxy/' });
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
  ok('B-9d93 U1 wiring: the upgrade dispatcher hands a /proxy/ socket to the wrapper\'s cut (after the sign-in is judged and both socket holds, the login\'s and the error\'s, then P1 M1\'s scheme refused on the held socket: r11830), never to the package directly', /pathname\.startsWith\('\/proxy\/'\)\) \{\s*if \(!auth\.requestAuthed\(req\)\) return deny\(\);\s*auth\.holdSocket\(req, socket\);\s*require\('\.\/src\/server\/live-socket\.js'\)\.holdRawSocket\(socket, 'the embedded browser\\'s proxy'\); if \(proxyPass\.schemeRefused\(req\.url, '\/proxy\/'\)\) \{[^\n]*\n\s*require\('\.\/src\/server\/tailnet-door\.js'\)\.upgrade\(unblocker\)\(req, socket, head\);/.test(svU) && !/unblocker\.onUpgrade\(req, socket, head\)/.test(svU));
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
  const TRED = MUTT.load('src/signin-table.js', anchored(fs.readFileSync(path.join(REPO, 'src/signin-table.js'), 'utf8'), "return n === TOKEN_COOKIE || OWN_NAME_RE.test(n) || (!!ssoOn() && SSO_COOKIE_RE.test(n));", 'return n === TOKEN_COOKIE;', 'the provider\'s names'), 'no-sso');
  ok('RED CONTROL (a table that knows the hub\'s token only, in a copy): with single sign-on on, the provider\'s session cookie still rides out', cut(TRED, true).includes('__session=s'), cut(TRED, true));
  // a proxied site's answer that sets a cookie bearing a sign-in name (single sign-on on): dropped; its own cookie kept
  const TD = require(path.join(REPO, 'src/server/tailnet-door.js'));
  const setter = http.createServer((req, res) => { res.writeHead(200, { 'content-type': 'text/plain', 'set-cookie': ['vs_token=evil; Path=/', '__session=planted; Path=/', 'site=2; Path=/'] }); res.end('set'); });
  await new Promise((r) => setter.listen(0, '127.0.0.1', r));
  const answerOf = async (steps, port = setter.address().port) => {
    const a = express(); a.use(answered(Unblocker, { prefix: '/proxy/', responseMiddleware: steps }));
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
    const ub = answered(Unblocker, { prefix: '/proxy/' }); const door = TDM.create({ log: { log() {}, info() {}, warn() {}, error() {} } });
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

// 8. B-9d93 (主开发 r15148): THE THREE STEPS OVER A PAGE'S TEXT ARE THE HUB'S OWN (src/server/proxy-text.js), AND THE TEXT IS THE PACKAGE'S: both are
// read side by side, at every cut of a page into pieces; what they cost is compared on texts where the package reads the same characters over and over
{
  const { PassThrough } = require('stream'), { quickSteps, HOLD_MAX } = require(path.join(REPO, 'src/server/proxy-text.js'));
  const config = { prefix: '/proxy/', processContentTypes: [...Unblocker.contentTypes.html, ...Unblocker.contentTypes.css] };
  const THEIRS = [Unblocker.charsets(config), Unblocker.urlPrefixer(config), Unblocker.clientScripts(config).injector, Unblocker.cookies(config).handleResponse], OURS = quickSteps(THEIRS, config);   // the package's step for cookies stays: it needs each address whole in one piece
  /** the steps over one page, in these pieces → [its text, the coding, the header] */
  const over = (steps, pieces, type) => new Promise((resolve, reject) => {
    const first = new PassThrough(), got = [], data = { url: 'http://site.example.com:81/a/b?c=1', contentType: type.split(';')[0], headers: { 'content-type': type }, stream: first };
    for (const step of steps) step(data);
    data.stream.on('data', (c) => got.push(Buffer.from(c))).on('end', () => resolve([Buffer.concat(got).toString(), data.charset, data.headers['content-type']])).on('error', reject);
    for (const p of pieces) first.write(p); first.end();
  });
  const differs = async (pieces, type) => { const [a, b] = await Promise.all([OURS, THEIRS].map((steps) => over(steps, pieces, type))); return JSON.stringify(a) === JSON.stringify(b) ? null : { pieces: pieces.map(String), type, ours: a, theirs: b }; };
  let seed = 15148; const upTo = (n) => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return (seed >>> 8) % n; };
  const say = console.error, still = () => { console.error = () => { }; }, told = (...a) => { console.error = say; ok(...a); still(); }; still();   // the package says each coding it does not know; a leg's own words are printed
  try {
    const SHORT = ['<meta charset=charset="gbk">\u00e9', '<meta charset="charset="gbk">', '<?xml encoding="encoding="gbk">', '<?xml x encoding="gbk"<meta charset="x">'].map((s) => Buffer.from(s));   // a value inside a value, and two tags open at once
    const PAGES = ['<?xml version="1.0" encoding="gbk"?><meta name=a charset=x "><head a="1">é你</head>', '<!DOCTYPE html PUBLIC "a" "http://w3.example/x.dtd"><html xmlns="http://w3.example/1" xmlns:og="http://og.example/"><HEAD><meta  charset=\'shift_jis\'/><title>é</title></HEAD>',
      '<p a=charset="x"><meta http-equiv="a" content="text/html; charset=utf-8" charset="gbk"><a href="/b" src=\'//img.example.com/d?a=1&amp;b=2\' style="background: url(  /e) url( http://f.example/)">g  </a> <header>h</header>', 'a { background: url(   "/x") } b{c:url(//d.example/e)}\n  '].map((s) => Buffer.from(s));
    const each = SHORT.flatMap((b) => Array.from(b, (_, i) => [[b.subarray(0, i), b.subarray(i)].filter((p) => p.length), 'text/html'])); for (const b of PAGES) for (const type of ['text/html', 'text/html; charset=utf-8', 'text/css']) { each.push([Array.from(b, (x) => Buffer.from([x])), type]); for (let i = 0; i <= b.length; i++) each.push([[b.subarray(0, i), b.subarray(i)].filter((p) => p.length), type]); }
    const WORDS = ['<meta ', '<META ', '<?xml', '<?XML ', ' ', '   ', '\n', '\u00a0', '>', '"', '\'', '=', 'charset=', 'CharSet=', 'encoding="', 'encoding=', 'gbk', 'utf-8', 'x', 'none-such', '</head>', '</HEAD>', '<head', '<head>', '<HEADER a>', '<!DOCTYPE', '<!doctype ', '/proxy/', '"/proxy/', '"http://a.example/', '"https://img.example.com/', 'https:', '//b', '/c', 'href=', 'SRC=', 'action="', 'url(', 'URL( ', 'xmlns="', 'xmlns:og="', '你', 'é', '😀', [0xff], [0xc3]].map((w) => Buffer.from(w));
    const TYPES = ['text/html', 'text/html', 'text/html; charset=utf-8', 'text/html; charset=gbk', 'application/xhtml+xml; charset=none-such', 'text/css', 'text/plain'];
    for (let n = 0; n < 1200; n++) { const b = Buffer.concat(Array.from({ length: 4 + upTo(40) }, () => WORDS[upTo(WORDS.length)])), cuts = Array.from({ length: upTo(6) }, () => upTo(b.length)).sort((p, q) => p - q); each.push([[0, ...cuts].map((c, i) => b.subarray(c, cuts[i])).filter((p) => p.length), TYPES[upTo(TYPES.length)]]); }
    const wrong = []; for (const [pieces, type] of each) { const d = await differs(pieces, type); if (d) wrong.push(d); }
    told(`the text steps: the same text, coding and header as the package's at ${each.length} cuts of pages (eight pages cut at every byte, and 1200 made of the words the steps look for)`, OURS.filter((step, i) => step !== THEIRS[i]).length === 3 && each.length > 2000 && wrong.length === 0, JSON.stringify([wrong.length, wrong[0]]).slice(0, 1500));
    const inPieces = (s, size) => { const b = Buffer.from(s); return Array.from({ length: Math.ceil(b.length / size) }, (_, i) => b.subarray(i * size, (i + 1) * size)); };
    // PAST WHAT THEY HOLD BACK: a word that is one address after another (a cut that asks nothing lands inside one, and the step for cookies then leads it wrong); a word of characters of two halves, which such a cut
    // lands between; a page that names no coding and has no head, a mark of its byte order first; and the bound itself: a coding named behind it is not waited for
    const WORD = '<meta charset="utf-8"><head><p style=' + Array.from({ length: 2200 }, (_, i) => `"http://img.example.com/${i}/${'abcdefgh'.repeat(31)}?x=1&amp;y=2";`).join('') + ' >end', OPEN = `\ufeff<title>é</title>${'<p>a page that names no coding and has no head </p>\n'.repeat(12000)}`;
    const FAR = `<meta charset="utf-8"><head><p style=${Array.from({ length: 60 }, (_, i) => `"http://img.example.com/${i}/${'abcdefgh'.repeat(750)}?x=1&amp;y=2";`).join('')} >end`;   // each address longer than any near look back
    const LONG = { 'a word of addresses': WORD, 'a word of addresses of six thousand characters': FAR, 'a word of pairs': `a ${'😀x'.repeat(100000)} b`, 'no coding, no head': OPEN }, apart = {};
    for (const [name, s] of Object.entries(LONG)) { const [a, b] = [await over(OURS, inPieces(s, 60000), 'text/html'), await over(THEIRS, inPieces(s, 60000), 'text/html')]; let at = 0; while (at < a[0].length && a[0][at] === b[0][at]) at++; if (JSON.stringify(a) !== JSON.stringify(b)) apart[name] = [a[0].length, b[0].length, a[1], b[1], at, a[0].slice(at - 80, at + 80), b[0].slice(at - 80, at + 80)]; }
    const late = await Promise.all([OURS, THEIRS].map((steps) => over(steps, inPieces(`${OPEN}<meta charset="gbk">`, 60000), 'text/html')));
    told(`the text steps: past what they hold back the text is the package's too (${Object.keys(LONG).join('; ')}); RED (the bound is there): a coding named behind it is known to the package alone`, Object.values(LONG).every((s) => s.length > HOLD_MAX) && Object.keys(apart).length === 0 && late[0][1] === undefined && late[1][1] === 'gbk', JSON.stringify([apart, late.map((l) => l[1])]).slice(0, 1500));
    // each guard of that word alone, out of a copy: the look back for an address's end, the rule for a character of two halves, the bound itself
    const MUX = mutantCopies('proxy-text', REPO), TEXT = fs.readFileSync(path.join(REPO, 'src/server/proxy-text.js'), 'utf8'), stepsOf = (from, to, name, tag) => MUX.load('src/server/proxy-text.js', anchored(TEXT, from, to, name), tag).quickSteps(THEIRS, config);
    const parts = async (steps, s) => { const [a, b] = await Promise.all([steps, THEIRS].map((x) => over(x, inPieces(s, 60000), 'text/css; charset=utf-8'))); return JSON.stringify(a) !== JSON.stringify(b); }, PAIR = LONG['a word of pairs'];   // the cut is counted from the end of what has come, and a decoded piece ends on a whole «😀x»: without the rule it falls between two halves
    const noLook = stepsOf("  for (let c = last; c > 8; c--) if ('\"\\')\\\\'.includes(s[c]) && !'=(/'.includes(s[c - 1])) return c;\n", '', 'the look back', 'no-look'), noPair = stepsOf('inPair = (c) => (s.charCodeAt(c) & 0xfc00) === 0xdc00;', 'inPair = () => false;', 'the pair rule', 'no-pair');
    const cuts = [await parts(OURS, WORD), await parts(noLook, WORD)], halves = [await parts(OURS, PAIR), await parts(noPair, PAIR)];
    told('the text steps: a word without an end is cut before an address and never inside a character; RED (each rule out of a copy): the text is no longer the package\'s', JSON.stringify([cuts, halves]) === '[[false,true],[false,true]]', JSON.stringify([cuts, halves]));
    const heldMost = async (steps) => {   // the most of a word the step for addresses held between two pieces
      const data = { url: 'http://site.example.com:81/a/b?c=1', contentType: 'text/css', headers: { 'content-type': 'text/css' }, stream: new PassThrough({ encoding: 'utf8' }) }; const first = data.stream; steps[1](data);
      let fed = 0, out = 0, most = 0; const end = new Promise((r) => data.stream.on('data', (c) => { out += c.length; }).on('end', r)); for (const p of inPieces(`a ${'b'.repeat(600000)}`, 40000)) { first.write(p); fed += p.length; for (let i = 0; i < 8; i++) await new Promise((r) => setImmediate(r)); most = Math.max(most, fed - out); } first.end(); await end; return [most, out];
    };
    const [most, whole] = await heldMost(OURS), [mostRed] = await heldMost(stepsOf('        if (size <= HOLD_MAX) return next();\n', '        return next();\n', 'the bound of a word', 'no-word-bound'));
    told(`the text steps: of one word of 600 KB in pieces of 40 KB never more waits than the bound and one piece (${most} of ${HOLD_MAX} and 40000); RED (no bound, in a copy): all of it (${mostRed})`, most <= HOLD_MAX + 40000 && whole === 600002 && mostRed >= 600000, JSON.stringify([most, whole, mostRed]));
    // THE COST: the processor's time, ours the least of three. A step that goes over the same characters again costs what the package's does
    const spent = async (steps, pieces, type) => { const t = process.cpuUsage(); await over(steps, pieces, type); const d = process.cpuUsage(t); return d.user + d.system; };
    const COSTLY = { 'tags without an end, no coding named': [['<meta a '.repeat(2000)], 'text/html'], 'the same, as xml': [['<?xml a '.repeat(2000)], 'text/html'], 'doctypes without an end': [['<!DOCTYPE a '.repeat(2000)], 'text/css'], 'heads without an end': [['<head a '.repeat(2500)], 'text/html; charset=utf-8'], 'one word in many pieces': [inPieces(`a ${'b'.repeat(60000)}`, 40), 'text/css'], 'a head in many pieces, no coding named': [inPieces('<p>word '.repeat(7000), 40), 'text/html'] };
    const cost = {}; for (const [name, [pieces, type]] of Object.entries(COSTLY)) { const mine = []; for (let i = 0; i < 3; i++) mine.push(await spent(OURS, pieces, type)); cost[name] = [Math.min(...mine), await spent(THEIRS, pieces, type)]; }
    told(`the text steps: on ${Object.keys(COSTLY).length} texts the package goes over again and again, the hub's own steps cost less than half (ours, the package's, in microseconds: ${JSON.stringify(cost)})`, Object.values(cost).every(([a, b]) => b > 2 * a), JSON.stringify(cost));
  } finally { console.error = say; }
  // THE WIRING, by what comes out: the hub's form of the package runs these steps — the page's own address stands in the head's script as it is, a «$» in it too (the package reads one as a pattern)
  const page = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end('<head></head>'); }); await new Promise((r) => page.listen(0, '127.0.0.1', r));
  const headOf = async (make) => {   // the server serves until it is closed: no port is picked and let go (test-architecture §81d reads one line)
    const s = http.createServer(express().use(make({ prefix: '/proxy/' })));
    await new Promise((r) => s.listen(0, '127.0.0.1', r));
    try { return await (await fetch(`http://127.0.0.1:${s.address().port}/proxy/http://127.0.0.1:${page.address().port}/a?b=$&c`)).text(); }
    finally { s.closeAllConnections(); await new Promise((r) => s.close(r)); }
  };
  const mine = await headOf((c) => answered(Unblocker, c)), bare = await headOf((c) => new Unblocker(c));
  ok('the text steps are the ones the hub\'s own form of the package runs; RED (the package as it is): the address in its script is not the page\'s', mine.includes('/a?b=$&c"') && !bare.includes('/a?b=$&c"') && bare.includes('unblockerInit('), JSON.stringify([mine, bare]));
  page.closeAllConnections(); await new Promise((r) => page.close(r));
}

target.close(); proxySrv.close();
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
