// Row B-9d93, HALF ONE, P1 (主开发 r11764 / r11771): A PUBLIC TARGET IS SERVED SEALED — the chrome row.
// HEAVY: headless chrome + loopback stand-ins only (no real site is ever asked).
//
// ① THE TWO UNKNOWNS, MEASURED FIRST (r11771 «before anything is built on them»), on a stand-in of the seal itself: a top page of
//    one origin frames a page answered with the seal (Content-Security-Policy: sandbox …, no allow-same-origin). The facts read:
//    (a) the sealed page's script — storage, the indexed store and its cookie call: do they throw?
//    (b) does its sub-request SEND the cookie its origin's own page set (frame-host.js:38 says no, measured for the frame host)?
//    (c) does a Set-Cookie on the answer to its sub-request get KEPT by the browser — a default (Lax) one, a Strict one, a None one
//        without Secure (plain http) — read back from the top page's own same-origin request?
//    The second unknown (how many of the person's usual public sites survive the seal without the storage aid) cannot be read here:
//    no suite asks a real site. Said in the line.
//
// Run: node scripts/test-proxy-seal-chrome.mjs   (SKIPs without chrome)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { freePorts, scratch, anchored, ONBOARDED_SOURCE, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { markTimedOut } from './lib/timed-out.mjs';   // a wait that runs out says so: THE ONE MARK (test-ci-gate §2p)
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 (the train's census, test-start-scrub-debt; 主开发 r12957): THE ONE SCRUB of this suite's browser start
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);

const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)) : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const closedIn = async (s, ms = 3000, name = 'a server') => {   // a server's close under a bound: a connection the browser keeps never holds the suite (test-proxy-post's own)
  const held = await new Promise((r) => { try { s.getConnections((e, n) => r(e ? '?' : n)); } catch { r('?'); } });   // r12535 A6: what it held at its close, said
  try { s.closeAllConnections?.(); } catch { } let won = false;
  await Promise.race([new Promise((r) => s.close(r)), new Promise((r) => setTimeout(() => { won = true; r(); }, ms).unref())]);
  console.log(`    CLOSED ${name}: ${held} connection(s) open at its close${won ? ` — its ${ms} ms bound WON (something it held never closed)` : ''}`);
};

const root = scratch('proxy-seal-chrome');
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true, mode: 0o700 });   // the one scrub takes a home only where it stands under a root it is handed
const prof = path.join(root, 'profile'); fs.mkdirSync(prof, { recursive: true, mode: 0o700 });
const [STAND_PORT, CDP_PORT] = await freePorts(2);

// ── the stand-in: the top page, the sealed page, and the cookie doors it reads ──
const seen = [];   // { path, cookie }
const SEAL = 'sandbox allow-scripts allow-forms allow-popups allow-modals allow-downloads';
const SEALED_JS = `(async () => {
  const out = {};
  const tryIt = (k, f) => { try { out[k] = f(); } catch (e) { out[k] = 'threw ' + e.name; } };
  tryIt('localStorage', () => { localStorage.setItem('a', '1'); return 'kept ' + localStorage.getItem('a'); });
  tryIt('sessionStorage', () => { sessionStorage.setItem('a', '1'); return 'kept'; });
  tryIt('indexedDB', () => { indexedDB.open('x'); return 'opened'; });
  tryIt('cookieWrite', () => { document.cookie = 'page=1'; return 'wrote'; });
  tryIt('cookieRead', () => String(document.cookie));
  out.set = await fetch('/set').then((r) => r.status, (e) => 'err ' + e.message);
  out.readAfter = await fetch('/read?from=sealed').then((r) => r.text(), (e) => 'err ' + e.message);
  parent.postMessage({ seal: out }, '*');
})();`;
const stand = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  seen.push({ path: u.pathname + u.search, cookie: req.headers.cookie || '' });
  if (u.pathname === '/top') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    return res.end(`<!doctype html><title>top</title><script>document.cookie = 'hub=1; path=/'; window.__seal = null; addEventListener('message', (e) => { if (e.data && e.data.seal) window.__seal = e.data.seal; });</script><iframe id="f" sandbox="${SEAL}" src="/sealed"></iframe>`);
  }
  if (u.pathname === '/sealed') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': SEAL });
    return res.end(`<!doctype html><title>sealed</title><script>${SEALED_JS}</script>`);
  }
  if (u.pathname === '/set') {
    res.writeHead(200, { 'access-control-allow-origin': '*', 'set-cookie': ['laxdefault=1; Path=/', 'strict=1; Path=/; SameSite=Strict', 'none=1; Path=/; SameSite=None'] });
    return res.end('set');
  }
  if (u.pathname === '/read') { res.writeHead(200, { 'access-control-allow-origin': '*', 'content-type': 'text/plain' }); return res.end(req.headers.cookie || ''); }
  res.writeHead(404); res.end();
});
await new Promise((r) => stand.listen(STAND_PORT, '127.0.0.1', r));

// THE BROWSER DOOR (test-architecture §47h): started through scripts/cdp-page-target.mjs startChrome, its waiter the door's own
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu',
  `--user-data-dir=${prof}`, 'about:blank'], { env: driverEnv(process.env, { roots: [prof, chromeHome], tmp: chromeHome, home: chromeHome, runnerNames: false }), polls: 40, everyMs: 250, suite: 'test-proxy-seal-chrome' });   // B-1279 (the train's census, test-start-scrub-debt; 主开发 r12957): THE ONE SCRUB of this suite's browser start, its home and temp folder the run's own
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch { } try { stand.close(); } catch { } try { fs.rmSync(root, { recursive: true, force: true }); } catch { } };
process.on('exit', cleanup);

const WebSocket = require('ws');
if (!target) { console.error('✗ chrome gave no page target'); process.exit(1); }
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 16 * 1024 * 1024 });
let seq = 0; const pend = new Map();
ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
await new Promise((r) => ws.on('open', r));
const cmd = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(method + ': ' + m.error.message)) : res(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evalJs = async (expr) => { const r = await cmd('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };

console.log('① the two unknowns, measured on a stand-in of the seal (r11771: before anything is built on them)');
await cmd('Page.enable');
await cmd('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });   // every chrome suite pre-sets vs-onboarded before each navigate (§47)
await cmd('Page.navigate', { url: `http://127.0.0.1:${STAND_PORT}/top` });
let seal = null;
for (let i = 0; i < 80 && !seal; i++) { await sleep(100); try { seal = await evalJs('window.__seal'); } catch { /* loading */ } }
const jarAfter = await evalJs("fetch('/read?from=top', { credentials: 'include' }).then((r) => r.text())").catch((e) => 'err ' + e.message);
const sealedRead = seen.find((x) => x.path === '/read?from=sealed');
console.log('    MEASURED (chrome ' + (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`)).json()).Browser + '): ' + JSON.stringify({ seal, sealedSent: sealedRead && sealedRead.cookie, jarAfter }));
ok(!!seal && /^threw /.test(seal.localStorage) && /^threw /.test(seal.sessionStorage) && /^threw /.test(seal.cookieWrite) && /^threw /.test(seal.cookieRead), '(a) in a sealed page its script\'s storage and its cookie call THROW (what the storage aid answers)', seal);
ok(!!sealedRead && sealedRead.cookie === '', '(b) a sealed page\'s sub-request SENDS NO cookie — not even the one its own origin\'s page set (frame-host.js:38, read again here)', sealedRead);
ok(gateOf(typeof jarAfter === 'string') && verdictOf(!/laxdefault=1|strict=1|none=1/.test(jarAfter)), '(c) a Set-Cookie on the answer to a sealed page\'s sub-request is NOT KEPT by the browser — a default (Lax) one, a Strict one, a None one on plain http: the top page\'s own request carries none of them', jarAfter);

// ② THE SEAL THROUGH THE REAL MODULE (src/server/proxy-pass.js): a top page of the hub's origin frames a sealed address exactly as
//    the Web view does (the sandbox the mint answers, the address under the pass); a loopback stand-in poses as a PUBLIC site (the
//    module's lookup answers a public-looking address for its names, `dial` maps it to the stand-in) — no real site is asked.
console.log('② a sealed page through src/server/proxy-pass.js, in a real browser');
{
  const express = require(path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'node_modules', 'express'));
  const Unblocker = require(path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'node_modules', 'unblocker'));
  const PPM = require(path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'src', 'server', 'proxy-pass.js'));
  const PUB = '93.184.215.14';
  const asked = [], ownPre = [];   // r12535 A6: the preflights the site saw for its own-header address
  // M3 (主开发 r11830): a SECOND stand-in the sealed page asks DIRECTLY (an address its script built): it answers the Referer it got
  const refGot = [];
  const refSrv = http.createServer((req, res) => { refGot.push(req.headers.referer || ''); res.writeHead(200, { 'access-control-allow-origin': '*', 'content-type': 'text/plain' }); res.end(req.headers.referer || ''); });
  await new Promise((r) => refSrv.listen(0, '127.0.0.1', r));
  const site = http.createServer((req, res) => {
    asked.push({ url: req.url, cookie: req.headers.cookie || '', referer: req.headers.referer || '' });
    // r12267 (3): the site's own JSON road — its preflight answer (the names and methods it takes) and the post itself
    if (req.url === '/api-own' && req.method === 'OPTIONS') { ownPre.push(String(req.headers['access-control-request-method'] || '')); res.writeHead(204, { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'x-page-own', 'access-control-allow-methods': 'GET, PUT', 'access-control-max-age': '600' }); return res.end(); }   // r12535 A6
    if (req.url === '/api-own') { res.writeHead(200, { 'access-control-allow-origin': '*', 'content-type': 'text/plain' }); return res.end(`${req.method}:${req.headers['x-page-own'] || 'none'}`); }
    if (req.url === '/api-json' && req.method === 'OPTIONS') { res.writeHead(204, { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST', 'access-control-max-age': '600' }); return res.end(); }
    if (req.url === '/api-json' && req.method === 'POST') { let b = ''; req.on('data', (d) => { b += d; }); req.on('end', () => { let q = null; try { q = JSON.parse(b).q; } catch { /* not JSON */ } res.writeHead(200, { 'access-control-allow-origin': '*', 'content-type': 'application/json' }); res.end(JSON.stringify({ got: q, type: String(req.headers['content-type'] || '') })); }); return undefined; }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'set-cookie': 'sid=1; Path=/' });
    res.end(`<!doctype html><title>site</title><a id="l" href="http://site.test:${site.address().port}/next">next</a><script>(async () => {
      const out = {};
      // DIRECT addresses are built from pieces: the package's url-prefixer rewrites every quoted http: (and a quoted //host) in a
      // proxied page, its scripts too (unblocker lib/url-prefixer.js re_abs_url / re_rel_proto) — a literal would go through the pass
      const HTTP = 'ht' + 'tp:/' + '/';
      try { localStorage.setItem('a', '1'); out.ls = 'kept'; } catch (e) { out.ls = 'threw ' + e.name; }
      try { out.hubMark = String(localStorage.getItem('hub-mark')); localStorage.setItem('seen-by-site', out.hubMark); } catch (e) { out.hubMark = 'threw ' + e.name; }
      try { out.parentDoc = String(!!parent.document); } catch (e) { out.parentDoc = 'threw ' + e.name; }
      try { top.location.href = '/hijacked'; out.topNav = 'navigated'; } catch (e) { out.topNav = 'threw ' + e.name; }
      try { const w = window.open('about:blank'); out.popup = w ? 'opened' : 'blocked'; try { out.popupStorage = (w.localStorage.setItem('b', '1'), 'kept'); } catch (e) { out.popupStorage = 'threw ' + e.name; } } catch (e) { out.popup = 'threw ' + e.name; }
      out.own = await fetch(HTTP + '127.0.0.1:' + location.port + '/x').then((r) => r.status, (e) => 'err');
      out.directRef = await fetch(HTTP + '127.0.0.1:${refSrv.address().port}/ref').then((r) => r.text(), (e) => 'err ' + e.message);
      out.json = await fetch('api-json', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q: 'mine' }) }).then((r) => r.json()).then((j) => j.got, (e) => 'err ' + e.message);   // r12267 (3): a preflighted post
      out.own1 = await fetch('api-own', { headers: { 'x-page-own': 'first' } }).then((r) => r.text(), (e) => 'err ' + e.message);   // r12535 A6: the page's own header after its preflight
      out.own2 = await fetch('api-own', { method: 'PUT', headers: { 'x-page-own': 'second' } }).then((r) => r.text(), (e) => 'err ' + e.message);   // and a second method, inside the browser's cached preflight
      out.href = location.href; out.link = document.getElementById('l').href;
      parent.postMessage({ sealed: out }, '*');
    })();</script>`);
  });
  await new Promise((r) => site.listen(0, '127.0.0.1', r));
  const lookup = (h, o, cb) => (h === 'site.test' ? (o && o.all ? cb(null, [{ address: PUB, family: 4 }]) : cb(null, PUB, 4)) : cb(Object.assign(new Error('ENOTFOUND'), { code: 'ENOTFOUND' })));
  const P = PPM.create({ Unblocker, lookup, dial: (ip) => (ip === PUB ? '127.0.0.1' : ip), hubAddrs: () => [] });
  const app = express(); app.use('/sealed/', P.door);
  const passNow = P.mint('chrome-view', '127.0.0.1');   // P1's follow: the browser below reaches the hub from this address
  const SP = site.address().port;
  app.get('/top', (req, res) => { res.type('html').send(`<!doctype html><title>hub</title><script>document.cookie = 'vs_token=hubcookie; path=/'; localStorage.setItem('hub-mark', 'the hub'); window.__sealed = null; addEventListener('message', (e) => { if (e.data && e.data.sealed) window.__sealed = e.data.sealed; });</script><iframe id="f" sandbox="${PPM.SEALED_SANDBOX}" src="/sealed/${passNow}/http://site.test:${SP}/page"></iframe>`); });
  const hubSrv = http.createServer(app); await new Promise((r) => hubSrv.listen(0, '127.0.0.1', r));
  await cmd('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });   // §47: before EVERY navigate
  await cmd('Page.navigate', { url: `http://127.0.0.1:${hubSrv.address().port}/top` });
  let sealed = null;
  for (let i = 0; i < 100 && !sealed; i++) { await sleep(100); try { sealed = await evalJs('window.__sealed'); } catch { /* loading */ } }
  const topHere = await evalJs('location.pathname').catch(() => '?');
  const first = asked.find((x) => x.url === '/page');
  console.log('    MEASURED ②: ' + JSON.stringify({ sealed, topHere, siteGot: first }));
  // THE TWO TOLD APART (r15061 (4)): the hub's page leaves a mark in its own storage; the site's page copies what it finds under that name into
  // ITS storage under a second one. Sealed, the hub's storage holds the first and never the second; unsealed (the red below) it holds both
  const marksOf = async () => { for (let i = 0; i < 20; i++) { const v = await evalJs("JSON.stringify([localStorage.getItem('hub-mark'), localStorage.getItem('seen-by-site')])").catch(() => null); if (v) return JSON.parse(v); await sleep(100); } return null; };
  const marks = await marksOf();
  ok(!!sealed && sealed.ls === 'kept' && sealed.hubMark === 'null' && !!marks && marks[0] === 'the hub' && marks[1] === null, '② a sealed page\'s storage answers from memory (r11771 C4 (ii)) and is NOT the hub\'s: the mark the hub\'s own page put in its localStorage stands there and is not seen in the sealed page, and what the sealed page writes never lands there', { ls: sealed && sealed.ls, seen: sealed && sealed.hubMark, marks });
  ok(!!sealed && /^threw /.test(sealed.parentDoc) && topHere === '/top', '② it cannot reach the hub\'s page (its parent is another origin) nor navigate the hub\'s tab (no top navigation)', { sealed, topHere });
  ok(!!sealed && (sealed.popup === 'blocked' || /^threw /.test(String(sealed.popupStorage))), '② its pop-up is sealed too (it inherits the sandbox: storage throws there)', sealed);
  ok(!!sealed && String(sealed.link).includes(`/sealed/${passNow}/http://site.test:${SP}/next`), '② its links stay under the same pass (C1)', sealed && sealed.link);
  ok(!!first && first.cookie === '' && !first.referer.includes('/sealed/'), '② the public site receives no cookie of the hub\'s and no Referer naming the pass (S4)', first);
  ok(!!first && first.referer === '', '② (r12146): the site\'s FIRST request, the frame\'s own load asked by the hub\'s page, carries NO Referer — the hub page\'s address never leaves', first);
  ok(!!sealed && sealed.own === 'err', '② a fetch from the sealed page to an own address directly is not readable as the hub\'s (no cookie, another origin: the browser refuses the answer)', sealed && sealed.own);
  ok(!!sealed && sealed.directRef === '' && refGot.length > 0 && refGot.every((x) => x === ''), '② M3: a DIRECT request of the sealed page to another site carries NO Referer (the hub\'s address never leaves: Referrer-Policy no-referrer on every sealed answer)', { directRef: sealed && sealed.directRef, refGot });
  console.log('    MEASURED ② the page\'s own header: ' + JSON.stringify({ own1: sealed && sealed.own1, own2: sealed && sealed.own2, preflights: ownPre }));
  ok(!!sealed && sealed.own1 === 'GET:first' && sealed.own2 === 'PUT:second', '② (r12535 M1 / A6): a sealed page\'s OWN header reaches its site after the browser\'s preflight, and a second method with it too (the preflights the site saw are printed above: one means the browser sent the second under its cached answer)', sealed && { own1: sealed.own1, own2: sealed.own2, preflights: ownPre });
  ok(!!sealed && sealed.json === 'mine', '② (r12267, step two): a sealed page POSTS JSON to its own site and reads the answer — the browser\'s preflight passes, the site\'s allow answer reaching the page through the hub', sealed && sealed.json);
  // its red: P1's tip, the site's preflight answer stripped of its four allow names (PASSED_HEADERS without them), in a copy — a second hub
  const REPO = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
  const MUS = mutantCopies('seal-chrome-p1tip', REPO);
  const P1T = MUS.load('src/server/proxy-pass.js', anchored(fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8'), /  'access-control-(?:allow-headers|allow-methods|max-age|expose-headers)': [^\n]*\n/, '', 'the preflight answer\'s four', { count: 4 }), 'p1tip');
  const PR = P1T.create({ Unblocker, lookup, dial: (ip) => (ip === PUB ? '127.0.0.1' : ip), hubAddrs: () => [] });
  const appR = express(); appR.use('/sealed/', PR.door);
  const passR = PR.mint('chrome-view-red', '127.0.0.1');
  appR.get('/top', (req, res) => { res.type('html').send(`<!doctype html><title>hub</title><script>window.__sealed = null; addEventListener('message', (e) => { if (e.data && e.data.sealed) window.__sealed = e.data.sealed; });</script><iframe id="f" sandbox="${PPM.SEALED_SANDBOX}" src="/sealed/${passR}/http://site.test:${SP}/page"></iframe>`); });
  const hubR = http.createServer(appR); await new Promise((r) => hubR.listen(0, '127.0.0.1', r));
  await cmd('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });   // §47: before EVERY navigate
  await cmd('Page.navigate', { url: `http://127.0.0.1:${hubR.address().port}/top` });
  let sealedR = null;
  for (let i = 0; i < 100 && !sealedR; i++) { await sleep(100); try { sealedR = await evalJs('window.__sealed'); } catch { /* loading */ } }
  ok(!!sealedR && /^err /.test(String(sealedR.json)), 'RED CONTROL (P1\'s tip, in a copy: the site\'s preflight answer loses its allow names): the sealed page\'s JSON post FAILS in the browser', sealedR && sealedR.json);
  await closedIn(hubR, 3000, 'the red hub (P1 tip)');
  // RED CONTROL (主开发 r12270: the real-browser scene's own red): the same scene with NO seal — the frame without its sandbox and the answer
  // without the hub's (a copy of the module) — the site's page keeps the hub's storage, reads the hub's page or moves the hub's tab
  const REPO_DIR = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
  const SRCU = fs.readFileSync(path.join(REPO_DIR, 'src/server/proxy-pass.js'), 'utf8');
  const unsealed = mutantCopies('proxy-seal-chrome', REPO_DIR).load('src/server/proxy-pass.js', anchored(anchored(SRCU, "  h['content-security-policy'] = SEAL;\n", '', 'the seal on the answer'), "res.setHeader('Content-Security-Policy', SEAL); ", '', 'the seal on every answer'), 'chrome-unsealed');
  const PU = unsealed.create({ Unblocker, lookup, dial: (ip) => (ip === PUB ? '127.0.0.1' : ip), hubAddrs: () => [] });
  const appU = express(); appU.use('/sealed/', PU.door);
  const passU = PU.mint('chrome-red', '127.0.0.1');
  appU.get('/top', (req, res) => { res.type('html').send(`<!doctype html><title>hub</title><script>localStorage.setItem('hub-mark', 'the hub'); window.__sealed = null; addEventListener('message', (e) => { if (e.data && e.data.sealed) window.__sealed = e.data.sealed; });</script><iframe id="f" src="/sealed/${passU}/http://site.test:${SP}/page"></iframe>`); });
  const hubU = http.createServer(appU); await new Promise((r) => hubU.listen(0, '127.0.0.1', r));
  await cmd('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });   // §47: before EVERY navigate
  await cmd('Page.navigate', { url: `http://127.0.0.1:${hubU.address().port}/top` });
  let redSealed = null, redTop = '';
  for (let i = 0; i < 100 && !redSealed && redTop !== '/hijacked'; i++) { await sleep(100); redTop = await evalJs('location.pathname').catch(() => ''); if (redTop !== '/hijacked') { try { redSealed = await evalJs('window.__sealed'); } catch { /* loading */ } } }
  const redMarks = await marksOf();   // read from the hub's origin, wherever the site's page has moved the tab
  console.log('    MEASURED ② RED: ' + JSON.stringify({ redTop, redSealed, redMarks }));
  ok(redTop === '/hijacked' || (!!redSealed && redSealed.parentDoc === 'true'), 'RED CONTROL (no seal: the frame without its sandbox, the answer without the hub\'s, in a copy): the site\'s page moves the hub\'s tab, or reads its page', { redTop, redSealed });
  ok(!!redMarks && redMarks[0] === 'the hub' && redMarks[1] === 'the hub', 'RED CONTROL (the same copy): the site\'s page reads the hub\'s own mark and writes it back into the hub\'s storage', redMarks);
  await closedIn(hubU, 3000, 'the unsealed hub (the red control)');
  await closedIn(hubSrv, 3000, 'the hub'); await closedIn(site, 3000, 'the site'); await closedIn(refSrv, 3000, 'the direct site');
}

// ③ THE STORAGE IN MEMORY (主开发 r11771 C4 (ii), formed again r15039 / r15061): through the real module a sealed page's own script finds a
//    store in memory — localStorage, sessionStorage and document.cookie answer, the indexed store still throws, its requests still carry no
//    cookie; and a page that reloads itself until its store keeps a mark goes on ONLY while its view is open (accepted, no bound: as in a
//    browser with storage blocked): the frame's element taken out, as the hub's own window close takes it out, it has ended. Every wait ends
//    on a fact, each under a counted expiry
console.log('③ the storage in memory, in a real browser');
{
  const REPO3 = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
  const express = require(path.join(REPO3, 'node_modules', 'express')), Unblocker = require(path.join(REPO3, 'node_modules', 'unblocker'));
  const PPM = require(path.join(REPO3, 'src', 'server', 'proxy-pass.js')), SRC3 = fs.readFileSync(path.join(REPO3, 'src/server/proxy-pass.js'), 'utf8');
  const MU3 = mutantCopies('seal-chrome-store', REPO3);
  const PUB = '93.184.215.14'; let loops = 0;
  const site = http.createServer((req, res) => {
    if (req.url === '/next') { res.writeHead(200, { 'access-control-allow-origin': '*' }); return res.end('ok'); }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    if (req.url === '/loop') { loops++; return res.end(`<!doctype html><html><head><title>loop</title></head><body><script>setTimeout(() => { if (!/seen=1/.test(document.cookie)) { document.cookie = 'seen=1'; location.reload(); } }, 50);</script></body></html>`); }   // a page that wants its cookie kept before it goes on
    return res.end(`<!doctype html><html><head><title>s</title></head><body><script>(async () => { const out = {};
      try { localStorage.setItem('a', '1'); out.ls = 'kept ' + localStorage.getItem('a'); } catch (e) { out.ls = 'threw ' + e.name; }
      try { sessionStorage.setItem('b', '2'); out.ss = 'kept ' + sessionStorage.getItem('b'); } catch (e) { out.ss = 'threw ' + e.name; }
      try { document.cookie = 'c=2; path=/'; out.ck = String(document.cookie); } catch (e) { out.ck = 'threw ' + e.name; }
      try { indexedDB.open('x'); out.idb = 'opened'; } catch (e) { out.idb = 'threw ' + e.name; }
      out.next = await fetch('next').then((r) => r.text(), () => 'err');
      parent.postMessage({ store: out }, '*'); })();</script></body></html>`);
  });
  await new Promise((r) => site.listen(0, '127.0.0.1', r));
  const lookup = (h, o, cb) => (h === 'store.test' ? (o && o.all ? cb(null, [{ address: PUB, family: 4 }]) : cb(null, PUB, 4)) : cb(Object.assign(new Error('ENOTFOUND'), { code: 'ENOTFOUND' })));
  const hubOf = async (Mod, view, page, sandbox = PPM.SEALED_SANDBOX) => {
    const P = Mod.create({ Unblocker, lookup, dial: (ip) => (ip === PUB ? '127.0.0.1' : ip), hubAddrs: () => [] }), app = express(), atHub = [];
    app.use('/sealed/', (req, res, next) => { atHub.push([String(req.originalUrl).split('/').pop(), String(req.headers.cookie || '')]); next(); }, P.door);   // what the BROWSER sent, read before the door cuts anything
    const pp = P.mint(view, '127.0.0.1');
    app.get('/top3', (req, res) => { res.type('html').send(`<!doctype html><title>hub</title><script>window.__store = null; addEventListener('message', (e) => { if (e.data && e.data.store) window.__store = e.data.store; });</script><div id="win"><iframe id="view"${sandbox ? ` sandbox="${sandbox}"` : ''} src="/sealed/${pp}/http://store.test:${site.address().port}${page}"></iframe></div>`); });
    const s = http.createServer(app); await new Promise((r) => s.listen(0, '127.0.0.1', r));
    await cmd('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });   // §47: before EVERY navigate
    await cmd('Page.navigate', { url: `http://127.0.0.1:${s.address().port}/top3` });
    return { s, atHub };
  };
  const factOf = async (read, done, tries = 200) => { let v = null; for (let i = 0; i < tries; i++) { try { v = await read(); } catch { v = null; /* loading */ } if (done(v)) return v; await sleep(100); } return markTimedOut(v, tries * 100, 'a fact of the page'); };
  const sceneOf = async (Mod, view, sandbox) => { const h = await hubOf(Mod, view, '/page', sandbox), store = await factOf(() => evalJs('window.__store'), (v) => !!v); await closedIn(h.s, 3000, 'the hub of ' + view); return { store, sent: h.atHub }; };
  const real = await sceneOf(PPM, 'chrome-store'), store = real.store;
  const noStep = await sceneOf(MU3.load('src/server/proxy-pass.js', anchored(SRC3, ', sealedResponse, storagePrelude] });', ', sealedResponse] });', 'the storage step'), 'chrome-nostore'), 'chrome-store-red'), storeRed = noStep.store;
  // the unsealed shape (no sandbox on the frame, no seal on the answer, in a copy): the page's cookie is the browser's own, and rides
  const bare = await sceneOf(MU3.load('src/server/proxy-pass.js', anchored(anchored(SRC3, "  h['content-security-policy'] = SEAL;\n", '', 'the seal on the answer'), "res.setHeader('Content-Security-Policy', SEAL); ", '', 'the seal on every answer'), 'chrome-store-unsealed'), 'chrome-store-bare', '');
  console.log('    MEASURED ③: ' + JSON.stringify({ store, storeRed, sent: real.sent, sentUnsealed: bare.sent }));
  ok(!!store && store.ls === 'kept 1' && store.ss === 'kept 2' && store.ck === 'c=2', '③ a sealed page\'s localStorage, sessionStorage and document.cookie answer from memory', store);
  ok(!!store && /^threw /.test(store.idb), '③ the indexed store is not covered: it still throws (said in the kb)', store && store.idb);
  const carries = (x) => x.sent.some(([what, c]) => what === 'next' && /(?:^|; )c=2(?:;|$)/.test(c));
  ok(!!store && store.next === 'ok' && real.sent.some(([what]) => what === 'next') && real.sent.every(([, c]) => !c.includes('c=2')), '③ the page\'s cookie stays in its memory: the browser sends it with none of the page\'s requests (read at the hub, before the door cuts anything)', real.sent);
  ok(carries(bare) === true, 'RED CONTROL (no seal, in a copy): the page\'s cookie is the browser\'s own and rides on its next request', bare.sent);
  ok(!!storeRed && /^threw /.test(storeRed.ls) && /^threw /.test(storeRed.ss) && /^threw /.test(storeRed.ck), 'RED CONTROL (the storage step out, in a copy): the same page\'s three calls throw', storeRed);
  // CLOSING THE VIEW ENDS A PAGE THAT RELOADS ITSELF (r15061 (3)): the pass stays alive and the hub up, so nothing but the frame's end stops it
  const h3 = await hubOf(PPM, 'chrome-loop', '/loop');
  const open1 = await factOf(async () => loops, (v) => v >= 5), open2 = await factOf(async () => loops, (v) => v >= open1 + 5);   // it goes on while the view is open
  // the hub's own close of a window: it takes the window's element out of the page, the frame in it (src/lib/window.js closeWindow; the Web view
  // puts its frame in that element, src/lib/browser-window.js) — read here, then done to this page's window the same way
  const winSrc = fs.readFileSync(path.join(REPO3, 'src/lib/window.js'), 'utf8'), closeAt = winSrc.indexOf('\n  closeWindow(id) {'), closeBody = closeAt < 0 ? '' : winSrc.slice(closeAt, winSrc.indexOf('\n  }\n', closeAt));
  const takesOut = (body) => /if \(win\.onClose\) win\.onClose\(\); win\.element\.remove\(\);/.test(body);
  ok(takesOut(closeBody) === true && takesOut(closeBody.replace('win.element.remove(); ', '')) === false, '③ the hub closes a window by taking its element out of the page (RED: the same body without that call)', closeBody.slice(0, 200));
  const closed = await factOf(() => evalJs("(() => { const w = document.getElementById('win'); if (w) w.remove(); return !document.getElementById('view'); })()"), (v) => v === true);
  let still = loops, quiet = 0; for (let i = 0; i < 100 && quiet < 20; i++) { await sleep(100); if (loops === still) quiet++; else { still = loops; quiet = 0; } }   // two seconds with no load (its own turn is 50 ms and a load)
  console.log('    MEASURED ③ the reload: ' + JSON.stringify({ open1, open2, closed, atClose: still, quiet }));
  ok(open1 >= 5 && open2 >= open1 + 5, '③ a page that reloads itself until its cookie is kept goes on while its view is open (accepted: as in a browser with storage blocked; no bound is built)', { open1, open2 });
  ok(closed === true && quiet >= 20, '③ closing the view ends it: its element taken out as the hub\'s close does, the site is asked no more, its pass still alive and the hub still up', { closed, still, quiet });
  await closedIn(h3.s, 3000, 'the loop hub'); await closedIn(site, 3000, 'the store site');
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
