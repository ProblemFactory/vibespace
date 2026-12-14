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
import { anchored } from './scratch.mjs';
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
  ok('B-9d93 U1 wiring: the upgrade dispatcher hands a /proxy/ socket to the wrapper\'s cut (after the sign-in is judged and the train\'s socket hold), never to the package directly', /pathname\.startsWith\('\/proxy\/'\)\) \{\s*if \(!auth\.requestAuthed\(req\)\) return deny\(\);\s*auth\.holdSocket\(req, socket\);\s*require\('\.\/src\/server\/live-socket\.js'\)\.holdRawSocket\(socket, 'the embedded browser\\'s proxy'\); require\('\.\/src\/server\/tailnet-door\.js'\)\.upgrade\(unblocker\)\(req, socket, head\);/.test(svU) && !/unblocker\.onUpgrade\(req, socket, head\)/.test(svU));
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
