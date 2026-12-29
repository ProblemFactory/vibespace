#!/usr/bin/env node
// test-own-names-chrome — A WEBSITE'S OWN NAME, POINTED AT THIS MACHINE AFTER ITS PAGE HAS LOADED (row B-e978, lane bl-fleet) — HEAVY (chrome, no product server, loopback only).
// The page and this hub are one origin for the browser then: its reads, its presses and its sockets carry no word that tells them apart, but the name. Measured in a real browser over the real gate
// (src/auth.js middleware and requestAuthed, src/own-names.js) of a VibeSpace with no sign-in. One listener stands for the name: at first it serves the website's page, then it is the hub (`turned`), which is
// what the browser sees when the name's address changes.
//   ① the page's script reads nothing, writes nothing and holds no socket. RED (the gate as it was): it reads the hub's own answer, writes, and hears its socket
//   ② a person who opens the hub by such a name gets the page that says why, in the browser's language, with nothing to press
//   ③ the same hub by a name of the house: served
//   ④ the same hub behind a proxy that speaks https, by a name nobody told it: served from the first opening on, its reads, presses and sockets too (src/own-names.js provenBy). The website's page tries to forge
//      that proof with every word a script may write, and by opening itself: it proves nothing. RED (the proxy's word believed alone): it proves its own name and reads
// The Chrome it ran on is printed. Pictures where VS_UI_SHOTS_DIR names a folder: own-names-{en,zh,ja}.png, own-names-narrow.png, own-names-proxy-{en,zh,ja}.png.
// Requires google-chrome (SKIP without). Run: node scripts/test-own-names-chrome.mjs
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePort, scratch, ONBOARDED_SOURCE, CHROME_STORE, CHROME_QUIET, chromeNames, anchored } from './scratch.mjs';
import { launchChrome, waitPageTarget } from './cdp-page-target.mjs';   // THE BROWSER DOOR (test-architecture §47h)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // THE ONE SCRUB of this suite's browser start
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), J = JSON.stringify, read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const express = require('express'), WebSocket = require('ws');
const SITE = 'news.site.example', HOUSE = 'box.test', TEAM = 'team.company.example', SECRET = 'what-only-the-person-may-read';

// ── the world: the real gate with no sign-in, one page and one read behind it, its socket; and the same with the gate as it was ──
const MUT = mutantCopies('own-names-chrome', REPO), WORLD = scratch('own-names-chrome-hub'); fs.mkdirSync(WORLD, { recursive: true });
const DOOR = 'src/door.js', AUTH = 'src/auth.js';
const doorWas = MUT.write(DOOR, anchored(read(DOOR), "  const stranger = enabled ? null : strangerIn(req.headers, names || {});", '  const stranger = null;', 'the class asks no name'), 'as-it-was');
const AuthWas = MUT.load(AUTH, anchored(anchored(read(AUTH), "require('./door.js')", `require(${J(doorWas)})`, 'its class'), 'return !this.strangerName(req);', 'return true;', 'the sockets\' judge asks no name'), 'as-it-was').Auth;
// the proof with the browser's words unasked: what a proxy says is believed alone
const NAMES = 'src/own-names.js', halfNames = MUT.write(NAMES, anchored(read(NAMES), " || word('sec-fetch-mode') !== 'navigate' || word('sec-fetch-dest') !== 'document'", '', 'the browser\'s words go unasked'), 'proxy-word-alone');
const AuthHalf = MUT.load(AUTH, anchored(anchored(read(AUTH), "const { strangerIn, provenBy } = require('./own-names.js')", `const { strangerIn } = require('./own-names.js'), { provenBy } = require(${J(halfNames)})`, 'its proof'), " || req.headers['sec-fetch-mode'] !== 'navigate'", '', 'nor before it'), 'proxy-word-alone').Auth;
const { create: addressesOf } = require(path.join(REPO, 'src/server/instance-url.js'));
let nHub = 0;
const hubOf = async (Auth) => {
  const dir = path.join(WORLD, `h${++nHub}`); fs.mkdirSync(dir); const auth = new Auth(dir), port = await freePort(); auth.port = port;
  const iu = addressesOf({ dataDir: dir, port, plugins: null, serverSetting: () => null, authEnabled: () => false, broadcast: () => { }, log: () => { } }); auth.ownNames = () => iu.ownNames(); auth.nameProven = (n, how) => iu.nameProven(n, how);   // server.js
  const st = { turned: false, wrote: 0, sockets: 0 }, wss = new WebSocket.Server({ noServer: true }), heard = [];
  const app = express(); app.use(auth.middleware()); app.get('/api/home', (req, res) => res.json({ home: SECRET })); app.post('/api/tasks', (req, res) => { st.wrote++; res.json({ ok: true }); });
  app.get('/', (req, res) => res.type('html').send('<!doctype html><meta charset="utf-8"><title>VibeSpace</title><p id="hub">the hub</p>'));
  const server = http.createServer((req, res) => { if (st.turned) { heard.push([req.method, req.url, ...['host', 'x-forwarded-proto', 'sec-fetch-mode', 'sec-fetch-dest', 'sec-fetch-site'].map((k) => req.headers[k] || '-')].join(' ')); return app(req, res); } res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', Connection: 'close' }); return res.end('<!doctype html><meta charset="utf-8"><title>a website</title><p id="site">a website</p>'); });
  server.on('upgrade', (req, s, head) => { st.site = String(req.headers['sec-fetch-site'] || 'nothing'); if (!auth.requestAuthed(req)) { s.end('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n'); return; } wss.handleUpgrade(req, s, head, (w) => { st.sockets++; w.send(SECRET); }); });
  await new Promise((r) => server.listen(port, '127.0.0.1', r)); return { st, server, port, wss, heard, proven: () => iu.ownNames().set };
};
const quiet = console.warn; console.warn = (...a) => { if (!/asked for this VibeSpace by a name/.test(a.map(String).join(' '))) quiet(...a); };
const HUB = await hubOf(require(path.join(REPO, AUTH)).Auth), WAS = await hubOf(AuthWas), HALF = await hubOf(AuthHalf), CDP_PORT = await freePort();
// a company's proxy: it opens https for its own name and passes the name on, as a proxy in front of a VibeSpace has to (docs/deployment.md)
const leafC = path.join(WORLD, 'leaf.crt'), leafK = path.join(WORLD, 'leaf.key'); execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-keyout', leafK, '-out', leafC, '-days', '30', '-subj', `/CN=${TEAM}`, '-addext', `subjectAltName=DNS:${TEAM}`], { stdio: 'ignore' });
const SPKI = crypto.createHash('sha256').update(crypto.createPublicKey(fs.readFileSync(leafC)).export({ type: 'spki', format: 'der' })).digest('base64'), FRONT_PORT = await freePort();
const front = https.createServer({ cert: fs.readFileSync(leafC), key: fs.readFileSync(leafK) }, (req, res) => { const q = http.request({ host: '127.0.0.1', port: HUB.port, method: req.method, path: req.url, headers: { ...req.headers, 'x-forwarded-proto': 'https' } }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); }); q.on('error', () => res.destroy()); req.pipe(q); });
front.on('upgrade', (req, s, head) => { const up = net.connect(HUB.port, '127.0.0.1', () => { up.write(`${req.method} ${req.url} HTTP/1.1\r\n${Object.entries({ ...req.headers, 'x-forwarded-proto': 'https' }).map(([k, v]) => `${k}: ${v}`).join('\r\n')}\r\n\r\n`); if (head.length) up.write(head); up.pipe(s); s.pipe(up); }); for (const x of [up, s]) x.on('error', () => { up.destroy(); s.destroy(); }); });
await new Promise((r) => front.listen(FRONT_PORT, '127.0.0.1', r));

const chromeDir = scratch('own-names-chrome'), chromeHome = scratch('own-names-chrome-home');
for (const d of [chromeDir, chromeHome]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
const chrome = launchChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, chromeNames({ map: { [SITE]: '127.0.0.1', [HOUSE]: '127.0.0.1', [TEAM]: '127.0.0.1' } }), `--ignore-certificate-errors-spki-list=${SPKI}`, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', `--user-data-dir=${chromeDir}`, 'about:blank'], { stdio: 'ignore', env: driverEnv(process.env, { roots: [chromeDir, chromeHome], tmp: chromeHome, home: chromeHome, runnerNames: false }) });
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch { } try { front.closeAllConnections?.(); front.close(); } catch { } for (const h of [HUB, WAS, HALF]) { try { h.wss.close(); h.server.closeAllConnections?.(); h.server.close(); } catch { } } for (const d of [chromeDir, chromeHome, WORLD]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } };
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });

const tgt = await waitPageTarget(CDP_PORT, { child: chrome });
const ws = new WebSocket(tgt.webSocketDebuggerUrl, { maxPayload: 16 * 1024 * 1024 });
await new Promise((r) => ws.on('open', r));
let seq = 0; const pend = new Map();
ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); ws.send(J({ id, method, params })); });
await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Network.enable');
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });   // the onboarding preset (test-architecture §47)
const ev = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (!r.result || r.result.exceptionDetails) throw new Error('page threw: ' + J(r.result && r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
const until = async (expr, ms = 10000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(expr).catch(() => false)) return true; await sleep(100); } return false; };
const SHOTS = process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-own-names-chrome') : ''; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const shot = async (name) => { if (!SHOTS) return; try { const { result } = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(result.data, 'base64')); } catch { } };
const size = (width, height) => cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
let version = '?'; try { version = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`)).json()).Browser || '?'; } catch { }
console.log(`measured on ${version}`);

/** the website's page loads, the name turns to the hub, then its script asks: a read, a write, a socket → what it got */
const turned = async (H) => {
  await cdp('Page.navigate', { url: `http://${SITE}:${H.port}/` }); const stood = await until("!!document.getElementById('site')"); H.st.turned = true;
  const got = await ev(`(async () => { const r = await fetch('/api/home').then((x) => x.text(), () => 'no answer'), w = await fetch('/api/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).then((x) => x.status, () => 0); const s = await new Promise((done) => { const k = new WebSocket('ws://' + location.host + '/ws'); k.onmessage = (m) => { done(m.data); k.close(); }; k.onerror = () => done('refused'); }); return { origin: location.origin, read: r, write: w, socket: s }; })()`);
  return { stood, ...got, wrote: H.st.wrote, sockets: H.st.sockets };
};
try {
  const now = await turned(HUB), was = await turned(WAS);
  console.log(`measured: a socket's handshake says of its page (Sec-Fetch-Site): ${WAS.st.site}`);   // what the page's words on a proxy speak of: without it the Host decides (src/write-origin.js)
  ok(now.stood && !now.read.includes(SECRET) && /stranger_name/.test(now.read) && now.write === 403 && now.socket === 'refused' && now.wrote === 0 && now.sockets === 0, '① a website\'s page whose name turned to this machine reads nothing, writes nothing and holds no socket', J(now));
  ok(was.stood && was.read.includes(SECRET) && was.write === 200 && was.socket === SECRET && was.wrote === 1 && was.sockets === 1, '① RED (the gate as it was): it reads what is the person\'s, writes, and hears the hub', J(was));
  await size(1000, 700); const pages = {};
  for (const [lang, tag, title] of [['en', 'en-US,en', 'VibeSpace does not open under this name'], ['zh', 'zh-CN,zh', 'VibeSpace 不会在这个名字下打开'], ['ja', 'ja', 'VibeSpace はこの名前では開きません']]) {
    await cdp('Network.setExtraHTTPHeaders', { headers: { 'Accept-Language': tag } }); await cdp('Page.navigate', { url: `http://${SITE}:${HUB.port}/?l=${lang}` });
    await until(`document.title === ${J(title)}`); pages[lang] = await ev(`({ title: document.title, text: document.body.innerText, pressable: document.querySelectorAll('a,button,input,form,script').length, wide: document.documentElement.scrollWidth > innerWidth })`); await shot(`own-names-${lang}`);
    pages[lang].ok = pages[lang].title === title;
  }
  ok(Object.values(pages).every((p) => p.ok && p.text.includes(SITE) && p.text.includes(`VIBESPACE_PUBLIC_URL=http://${SITE}`) && p.text.includes(`http://localhost:${HUB.port}`) && p.pressable === 0 && !p.wide), '② a person who opens the hub by such a name is told why and both ways on, in the browser\'s language, with nothing to press', J(pages));
  await size(360, 700); await cdp('Page.navigate', { url: `http://${SITE}:${HUB.port}/?l=narrow` }); await until('document.body && document.body.innerText.length > 50'); await sleep(200); const narrow = await ev('document.documentElement.scrollWidth <= innerWidth'); await shot('own-names-narrow');
  ok(narrow === true, '② …and it fits a narrow window', String(narrow));
  // the longest of them: behind a proxy that hides the name (the app asks for it by an OPTIONS and shows it in its own place: scripts/test-own-names.mjs ⑤)
  const { strangerAnswer } = require(path.join(REPO, 'src/stranger-page.js')), { strangerIn } = require(path.join(REPO, NAMES)), fits = [], hiddenBy = { host: `localhost:${HUB.port}`, origin: `https://${SITE}` };
  for (const lang of ['en', 'zh', 'ja']) { const { result: { frameTree } } = await cdp('Page.getFrameTree'); await cdp('Page.setDocumentContent', { frameId: frameTree.frame.id, html: strangerAnswer({ method: 'OPTIONS', headers: { ...hiddenBy, accept: 'text/html', 'accept-language': lang }, stranger: strangerIn(hiddenBy, {}), port: HUB.port }).body }); await sleep(200); fits.push(await ev("document.documentElement.scrollWidth <= innerWidth && document.body.innerText.includes('proxy_set_header Host $http_host;')")); await size(1000, 700); await shot(`own-names-proxy-${lang}`); await size(360, 700); }
  ok(fits.every((x) => x === true), '② …and so does the page behind a proxy that hides the name, in each language', J(fits));
  await cdp('Page.navigate', { url: `http://${HOUSE}:${HUB.port}/` }); const house = await until("!!document.getElementById('hub')"), reads = await ev("fetch('/api/home').then((x) => x.text())");
  // the same measure at an address the browser trusts (localhost), where its other requests do say it
  await cdp('Page.navigate', { url: `http://localhost:${HUB.port}/` }); await until("!!document.getElementById('hub')"); await ev("new Promise((done) => { const k = new WebSocket('ws://' + location.host + '/ws'); k.onmessage = () => { k.close(); done(1); }; k.onerror = () => done(0); })"); console.log(`measured: and at localhost: ${HUB.st.site}`);
  ok(house && reads.includes(SECRET), '③ the same hub by a name of the house is served', J([house, reads]));
  // ④ a sign-in of a company in front, none here, and nobody told the hub its name
  const reach = `(async () => { const r = await fetch('/api/home').then((x) => x.text(), () => 'no answer'), w = await fetch('/api/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).then((x) => x.status, () => 0); const s = await new Promise((done) => { const k = new WebSocket(location.origin.replace(/^http/, 'ws') + '/ws'); k.onmessage = (m) => { done(m.data); k.close(); }; k.onerror = () => done('refused'); }); return { origin: location.origin, read: r, write: w, socket: s }; })()`;
  // first the website's page: every word a script may write, then the page opens itself, in a frame and whole
  const forge = async (H) => { await cdp('Page.navigate', { url: 'about:blank' }); H.st.turned = false; await cdp('Page.navigate', { url: `http://${SITE}:${H.port}/` }); await until("!!document.getElementById('site')"); H.st.turned = true; H.heard.length = 0;
    await ev(`(async () => { const h = { 'X-Forwarded-Proto': 'https', 'Sec-Fetch-Mode': 'navigate', 'Sec-Fetch-Dest': 'document', 'Sec-Fetch-Site': 'none', Accept: 'text/html' }; for (const [mode, url] of [['cors', '/?f=1'], ['same-origin', '/?f=2']]) await fetch(url, { mode, headers: h }).catch(() => {}); await new Promise((done) => { const x = new XMLHttpRequest(); x.open('GET', '/?f=3'); for (const [k, v] of Object.entries(h)) try { x.setRequestHeader(k, v); } catch {} x.onloadend = done; x.send(); }); await new Promise((done) => { setTimeout(done, 4000); const f = document.createElement('iframe'); f.onload = done; f.src = '/?f=4'; document.body.append(f); }); return true; })()`);
    const read = await ev(`fetch('/api/home').then((x) => x.text())`); await ev("location.href = '/?f=5'; true"); await until("location.search === '?f=5' && document.readyState === 'complete'"); return { read, proven: H.proven(), heard: H.heard.slice() }; };
  const forgedNow = await forge(HUB), forgedHalf = await forge(HALF);
  console.log(`measured: what the website's page made of it (method, address, host, X-Forwarded-Proto, Sec-Fetch-Mode, -Dest, -Site):\n    ${forgedNow.heard.join('\n    ')}`);
  ok(!forgedNow.read.includes(SECRET) && forgedNow.proven.length === 0 && forgedNow.heard.filter((l) => / https /.test(l)).length === 3 && !forgedNow.heard.some((l) => / navigate /.test(l)), '④ the website\'s page cannot say that it was opened over https: the proxy\'s word it writes, the browser\'s own never, and the page opened over http says none', J(forgedNow));
  ok(forgedHalf.read.includes(SECRET) && forgedHalf.proven.includes(SITE), '④ RED (the proxy\'s word believed alone): it proves its own name, and reads what is the person\'s', J(forgedHalf));
  HUB.heard.length = 0; await cdp('Page.navigate', { url: `https://${TEAM}:${FRONT_PORT}/` }); const stoodTeam = await until("!!document.getElementById('hub')"), team = stoodTeam ? await ev(reach) : null;
  console.log(`measured: a page opened over https through a proxy: ${HUB.heard[0]}`);
  ok(stoodTeam && team.origin === `https://${TEAM}:${FRONT_PORT}` && team.read.includes(SECRET) && team.write === 200 && team.socket === SECRET && J(HUB.proven()) === J([TEAM]), '④ behind a proxy that speaks https the page opens at the first time, by a name nobody told, and its read, press and socket go through', J({ stoodTeam, team, proven: HUB.proven() }));
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
finally { try { ws.close(); } catch { } }
report();
