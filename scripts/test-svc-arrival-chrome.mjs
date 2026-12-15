#!/usr/bin/env node
// test-svc-arrival-chrome — B-9d93 (lane card-door-in-chat, 主开发 r12059 M-b) — HEAVY (chrome, no product server, loopback only):
// THE PRIVATE MOUNT's PRESS, MEASURED IN A REAL BROWSER. The REAL /svc door — src/server/path-mounts.js's handler, its arrival door
// src/write-origin.js svcArrivalRefused — on a stand-in registry; a stand-in SERVICE on loopback that logs every address it is asked;
// ANOTHER SITE (site.localhost, mapped to this machine by the names rule: cross-site to 127.0.0.1) whose page links to the mount. Chrome follows the link (an arrival from another
// site: the hub's arrival page), then the arrival page's press is pressed:
//   ① with a fragment (a sign-in that answers in it): the service is asked ONE more document, at EXACTLY the address the person
//     arrived with (the press's mark never reaches it: the hub answers the marked press with one redirect of its own), and the page it
//     serves holds the arrival's fragment (the browser carries it over the redirect)
//   ② with no fragment: the press loads the service as at the base
//   ③ RED (the doors follow 2f23a0a6d's press — the page's own address, the one script adding the fragment — in a copy): the press
//     pressed, NOTHING is fetched (a move inside the same document, by the HTML standard's navigate words), the page stays
// The Chrome it ran on is printed (the kb names the one it was measured on).
// Requires google-chrome (SKIP without). Run: node scripts/test-svc-arrival-chrome.mjs
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePort, scratch, ONBOARDED_SOURCE, CHROME_STORE, CHROME_QUIET, chromeNames, anchored } from './scratch.mjs';
import { launchChrome, waitPageTarget } from './cdp-page-target.mjs';   // THE BROWSER DOOR (test-architecture §47h)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 (the train's census, test-start-scrub-debt; 主开发 r12520): THE ONE SCRUB of this suite's browser start
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const express = require('express');

// ── the world: a service on loopback (its every ask logged), the real /svc door twice (this tree's, and the doors follow's in a copy),
// another site whose page carries the link ──
const asked = [];   // {url, dest, site} — the service's own view of every request
const svc = http.createServer((req, res) => {
  asked.push({ url: req.url, dest: String(req.headers['sec-fetch-dest'] || ''), site: String(req.headers['sec-fetch-site'] || '') });
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end('<!doctype html><meta charset="utf-8"><title>the service</title><p id="svc">the service</p>');
});
const docsAsked = () => asked.filter((x) => x.dest === 'document');
const MARK = require(path.join(REPO, 'src/write-origin.js')).PRESS_MARK;
const MUT = mutantCopies('svc-arrival-chrome', REPO);
const WO_SRC = fs.readFileSync(path.join(REPO, 'src/write-origin.js'), 'utf8');
const PM_SRC = fs.readFileSync(path.join(REPO, 'src/server/path-mounts.js'), 'utf8');
// the doors follow's press: the page's own address, no hop (the same two lines test-path-mounts' red takes)
const woTip = MUT.write('src/write-origin.js', anchored(anchored(WO_SRC, 'href: withPressMark(here) }));', 'href: here }));', 'the marked press'), "    res.status(302).set({ Location: back, 'Cache-Control': 'no-store' }).end();", '    return false;', 'the hop'), 'tip');
const PM_TIP = MUT.load('src/server/path-mounts.js', anchored(PM_SRC, "require('../write-origin.js')", `require(${JSON.stringify(woTip)})`, 'the copy reads the tip\'s write-origin'), 'tip');
const PM = require(path.join(REPO, 'src/server/path-mounts.js'));
const hubOf = (PMod) => {
  const reg = { app: { pathMount: 'app', localPort: 0 } };
  const pmx = PMod.create({ getPortForwards: () => ({ pathMountTarget: (n) => (reg[n] ? { localPort: svc.address().port, rec: reg[n] } : null) }), requestAuthed: () => true });
  const log = [];
  const a = express();
  a.use((req, res, next) => { log.push(String(req.originalUrl || req.url)); next(); });
  a.use('/svc', pmx.handler);
  return { server: http.createServer(a), log };
};
const HUB = hubOf(PM), HUB_TIP = hubOf(PM_TIP);
const escAttr = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const site = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://site.invalid');
  if (u.pathname !== '/') { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(`<!doctype html><meta charset="utf-8"><title>another site</title><a id="go" href="${escAttr(u.searchParams.get('to') || '')}">go</a>`);
});
const SVC_PORT = await freePort(), HUB_PORT = await freePort(), TIP_PORT = await freePort(), SITE_PORT = await freePort(), CDP_PORT = await freePort();
await new Promise((r) => svc.listen(SVC_PORT, '127.0.0.1', r));
await new Promise((r) => HUB.server.listen(HUB_PORT, '127.0.0.1', r));
await new Promise((r) => HUB_TIP.server.listen(TIP_PORT, '127.0.0.1', r));
await new Promise((r) => site.listen(SITE_PORT, '127.0.0.1', r));

const chromeDir = scratch('svc-arrival-chrome'), chromeHome = scratch('svc-arrival-chrome-home');
for (const d of [chromeDir, chromeHome]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });   // the one scrub takes a home only where it stands under a root it is handed
const chrome = launchChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, chromeNames({ map: { 'site.localhost': '127.0.0.1' } }) /* the other SITE: the names rule's own map */, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', `--user-data-dir=${chromeDir}`, 'about:blank'], { stdio: 'ignore', env: driverEnv(process.env, { roots: [chromeDir, chromeHome], tmp: chromeHome, home: chromeHome, runnerNames: false }) });   // the session's names never, a home and a temp folder of the run's own
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch { } for (const s of [svc, HUB.server, HUB_TIP.server, site]) { try { s.closeAllConnections?.(); s.close(); } catch { } } for (const d of [chromeDir, chromeHome]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } };
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });

const WebSocket = require('ws');
const tgt = await waitPageTarget(CDP_PORT, { child: chrome });   // the door's wait: a browser that never answers is the run's law, said by name
const ws = new WebSocket(tgt.webSocketDebuggerUrl, { maxPayload: 16 * 1024 * 1024 });
await new Promise((r) => ws.on('open', r));
let seq = 0; const pend = new Map();
ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
await cdp('Runtime.enable'); await cdp('Page.enable');
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });   // the onboarding preset (test-architecture §47)
const ev = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (!r.result || r.result.exceptionDetails) throw new Error('page threw: ' + JSON.stringify(r.result && r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
const until = async (expr, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(expr).catch(() => false)) return true; await sleep(100); } return false; };
let version = '?';
try { version = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`)).json()).Browser || '?'; } catch { }
console.log(`measured on ${version}`);

/** one arrival from the other site at `hubPort` + `p` (+ `#frag`), then the arrival page's press pressed → what each side saw */
async function arrival(hub, hubPort, p, frag, { pressWaitMs = 8000 } = {}) {
  const to = `http://127.0.0.1:${hubPort}${p}${frag ? '#' + frag : ''}`;
  await cdp('Page.navigate', { url: `http://site.localhost:${SITE_PORT}/?to=${encodeURIComponent(to)}` });
  const onSite = await until("!!document.getElementById('go')", 10000);
  const before = docsAsked().length, hubBefore = hub.log.length;
  await ev("(document.getElementById('go').click(), true)").catch(() => false);
  const arrived = await until("!!document.getElementById('vs-press')", 10000);
  const arrivalHref = arrived ? await ev('location.href').catch(() => null) : null;
  const pressHref = arrived ? await ev("document.getElementById('vs-press').href").catch(() => null) : null;
  const askedAtArrival = docsAsked().length - before;
  if (arrived) await ev("(document.getElementById('vs-press').click(), true)").catch(() => false);
  const loaded = arrived ? await until("!!document.getElementById('svc')", pressWaitMs) : false;
  await sleep(300);
  const finalHref = await ev('location.href').catch(() => null);
  return { onSite, arrived, arrivalHref, pressHref, askedAtArrival, loaded, finalHref, asked: docsAsked().slice(before).map((x) => x.url), hops: hub.log.slice(hubBefore).filter((u) => u.includes(MARK)).length };
}

try {
  const FRAG = 'access_token=abc&state=s1';
  const g1 = await arrival(HUB, HUB_PORT, '/svc/app/cb?x=1', FRAG);
  ok(g1.onSite === true && g1.arrived === true && g1.askedAtArrival === 0 && typeof g1.pressHref === 'string' && g1.pressHref.includes(MARK) && g1.pressHref.endsWith('#' + FRAG),
    '① an arrival from another site (site.localhost → 127.0.0.1) gets the hub\'s arrival page, the service not asked; its press is the address marked, the fragment on it', JSON.stringify(g1));
  ok(g1.loaded === true && g1.asked.length === 1 && g1.asked[0] === '/cb?x=1' && g1.hops === 1 && g1.finalHref === `http://127.0.0.1:${HUB_PORT}/svc/app/cb?x=1#${FRAG}`,
    '① the press pressed: the service is asked ONE document, at EXACTLY the address the person arrived with (the mark answered by the hub\'s own one redirect, never reaching it); the page it serves holds the arrival\'s fragment', JSON.stringify(g1));
  const g2 = await arrival(HUB, HUB_PORT, '/svc/app/plain?y=2', '');
  ok(g2.arrived === true && g2.loaded === true && g2.asked.length === 1 && g2.asked[0] === '/plain?y=2' && g2.finalHref === `http://127.0.0.1:${HUB_PORT}/svc/app/plain?y=2`,
    '② an arrival with no fragment: the press loads the service as at the base', JSON.stringify(g2));
  const r1 = await arrival(HUB_TIP, TIP_PORT, '/svc/app/cb?x=1', FRAG, { pressWaitMs: 3000 });
  ok(r1.arrived === true && r1.loaded === false && r1.asked.length === 0 && typeof r1.arrivalHref === 'string' && r1.finalHref === r1.arrivalHref && r1.pressHref === r1.arrivalHref,
    '③ RED (the doors follow\'s press, in a copy): the press is the page\'s own address with its fragment — pressed, NOTHING is fetched (a move inside the same document), the page stays', JSON.stringify(r1));
  console.log(`  (measured on ${version})`);
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
finally { try { ws.close(); } catch { } }
report();
