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
import { freePorts, scratch, ONBOARDED_SOURCE, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);

const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)) : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const root = scratch('proxy-seal-chrome');
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });
const prof = path.join(root, 'profile'); fs.mkdirSync(prof, { recursive: true });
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
  `--user-data-dir=${prof}`, 'about:blank'], { env: { ...process.env, HOME: chromeHome }, polls: 40, everyMs: 250, suite: 'test-proxy-seal-chrome' });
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

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
