#!/usr/bin/env node
// B-9d93 half one, THE LAW FOLLOW's socket legs (主开发 r12535 A4 / A5 / A6): moved WORD FOR WORD out of test-proxy-follows by 主开发 r12742
// (test-proxy-follows read 9108 / 9153 ms quiet alone at 31ef6429c, within a tenth of FAST_MAX_MS). The shared stand-ins they read (a
// loopback site posing as a PUBLIC one: the lookup answers a public-looking address for its names and `dial` maps it to the stand-in;
// no real site is ever asked) are set up again here word for word; its own mutant copies. A4 the request's parse error reduced to its
// code; A5 the plainly answered socket's request ended with it, one the site never answers at the bound; A6 the healthy slow socket kept past it.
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
const closedIn = (s, ms = 3000) => { try { s.closeAllConnections?.(); } catch { } let won = false; return Promise.race([new Promise((r) => s.close(r)), new Promise((r) => setTimeout(() => { won = true; r(); }, ms).unref())]).then(() => { if (won) console.log(`  · a server's close waited out its ${ms} ms bound (something it held never closed: r12535 A6 says it, never hides it)`); }); };   // a server's close under a bound: a leftover socket never holds the suite

{
  const PPM = require(path.join(REPO, 'src/server/proxy-pass.js'));
  const PUB = '93.184.215.14', PRIV = '192.168.7.7';
  const lookup = (h, o, cb) => { const ip = h === 'site.test' || h === 'other.test' ? PUB : h === 'evil.test' ? PRIV : h === 'both.test' ? [PUB, PRIV] : null; if (!ip) return cb(Object.assign(new Error('ENOTFOUND ' + h), { code: 'ENOTFOUND' })); const list = (Array.isArray(ip) ? ip : [ip]).map((a) => ({ address: a, family: 4 })); return o && o.all ? cb(null, list) : cb(null, list[0].address, 4); };
  const dial = (ip) => (ip === PUB || ip === PRIV ? '127.0.0.1' : ip);
  let clock = 1000000;
  const sockAsk = (port, u) => new Promise((resolve) => { let d = ''; const c = net.connect(port, '127.0.0.1', () => c.write(`GET ${u} HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n`)); c.on('data', (x) => { d += x; }); const t = setTimeout(() => { c.destroy(); resolve(d.split('\r\n')[0]); }, 3000); c.on('close', () => { clearTimeout(t); resolve(d.split('\r\n')[0]); }); c.on('error', () => {}); });
  const MUP = mutantCopies('proxy-follows-socket', REPO);
  const bindRoad = async (Pm) => { const ap = express(); ap.use('/sealed/', Pm.door); const s = http.createServer(ap); s.on('upgrade', (q, so, h) => Pm.upgrade(q, so, h)); await new Promise((r) => s.listen(0, '127.0.0.1', r)); return s; };
  const quiet = { log() {}, info() {}, warn() {}, error() {} };
  const wireAsk = (port, u, ms = 3000, before = () => { }) => new Promise((resolve) => { let d = ''; const c = net.connect(port, '127.0.0.1', () => c.write(`GET ${u} HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n`)); c.on('data', (x) => { d += x; }); const t = setTimeout(() => { before(); c.destroy(); resolve(d); }, ms); c.on('close', () => { clearTimeout(t); resolve(d); }); c.on('error', () => {}); });
  // r12535 A4: a site that answers the socket ask with bytes that are no HTTP makes a parse error carrying its raw bytes (rawPacket), which
  // the package's socket road prints whole. The hub answers the socket and leaves no line of it. RED: the package's socket road alone, the
  // request's error as it came, in a copy.
  const garbage = net.createServer((so) => { so.once('data', () => { try { so.write('SITE-BYTES not an http answer at all\r\n\r\n'); } catch { } }); so.on('error', () => {}); });
  await new Promise((r) => garbage.listen(0, '127.0.0.1', r));
  const parseOf = async (M) => {
    let head = ''; const said = [], ce = console.error, line = (...a) => { said.push(require('util').inspect(a, { depth: 4 })); };
    const Pm = M.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock, log: { log: line, info: line, warn: line, error: line } });   // the hub's own words and the package's
    console.error = line;
    try { const s = await bindRoad(Pm); head = await sockAsk(s.address().port, `/sealed/${Pm.mint('view-parse', '127.0.0.1')}/http://site.test:${garbage.address().port}/ws`); await closedIn(s); } finally { console.error = ce; }
    const all = said.join('\n'); return { head, lines: said.length, raw: /rawPacket|bytesParsed/.test(all) };
  };
  const pz = await parseOf(PPM);
  ok('P1 law follow A4 (r12535): a site answering the socket ask with bytes that are no HTTP — the browser\'s socket is answered and the journal holds nothing of them', /^HTTP\/1\.1 500/.test(pz.head) && pz.lines === 0, JSON.stringify(pz));
  const SRCA4 = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8');
  const reqLoud = MUP.load('src/server/proxy-pass.js', anchored(anchored(SRCA4, 'a.addRequest = (req, opts) => { quietErrors(req); ', 'a.addRequest = (req, opts) => { ', 'the request reduced'), '    let over = false;\n', '    return;\n    let over = false;\n', 'the hub\'s own end'), 'lf-reqloud');
  const pzRed = await parseOf(reqLoud);
  ok('RED CONTROL (the package\'s socket road alone, the request\'s error not reduced, in a copy): the parse error\'s raw bytes stand in the journal', pzRed.raw, JSON.stringify(pzRed));
  await closedIn(garbage);
  // r12535 A5: the plainly-answered socket — the door ends the browser's socket AND its request to the site (the package neither reads nor
  // ends that request: a site that never closes would keep it); a site that says nothing at all: both at the bound. RED: the request left to
  // the site, in a copy; the bound not handed to the instance, in a copy (the shipped half minute: nothing has ended yet).
  let siteOpen = 0, says = true; const kept = net.createServer((so) => { siteOpen += 1; so.on('close', () => { siteOpen -= 1; }); so.on('error', () => {}); so.once('data', () => { if (says) try { so.write('HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: 100\r\n\r\npartial'); } catch { } }); });
  await new Promise((r) => kept.listen(0, '127.0.0.1', r));
  const keptOf = async (Pm, wait = 5000) => { let waiting = null; const s = await bindRoad(Pm); const head = await wireAsk(s.address().port, `/sealed/${Pm.mint('view-kept', '127.0.0.1')}/http://site.test:${kept.address().port}/ws`, 1200, () => { waiting = siteOpen; }); for (const till = Date.now() + wait; siteOpen && Date.now() < till;) await new Promise((r) => setTimeout(r, 20)); const open = siteOpen; await closedIn(s); return { head: head.split('\r\n')[0], open, waiting }; };   // `waiting`: the site's connections while a browser that was told nothing is still there (null = it was told)
  const kp5 = await keptOf(PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock, log: quiet, socketAnswerMs: 300 }));
  ok('P1 law follow A5 (r12535): the sealed socket door ends the browser\'s socket with the site\'s status AND its request to the site — the site holds no connection after it', /^HTTP\/1\.1 200/.test(kp5.head) && kp5.open === 0, JSON.stringify(kp5));
  says = false; const kp6 = await keptOf(PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock, log: quiet, socketAnswerMs: 300 }));
  ok('P1 law follow A5: a site that says nothing to the ask — both ended at the door\'s bound (502)', /^HTTP\/1\.1 502/.test(kp6.head) && kp6.open === 0, JSON.stringify(kp6));
  const longBound = MUP.load('src/server/proxy-pass.js', anchored(SRCA4, 'tell: sayFailure, socketMs: socketAnswerMs });', 'tell: sayFailure });', 'the bound handed on'), 'lf-longbound');
  const kp6Red = await keptOf(longBound.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock, log: quiet, socketAnswerMs: 300 }));
  ok('RED CONTROL (the door\'s bound not handed on, in a copy): four bounds on, nothing is written and the site holds the connection until the browser leaves', kp6Red.head === '' && kp6Red.waiting === 1 && kp6Red.open === 0, JSON.stringify(kp6Red));
  says = true; const leftOpen = MUP.load('src/server/proxy-pass.js', anchored(SRCA4, 'if (first()) { site.destroy(); endSocketWith(', 'if (first()) { endSocketWith(', 'the request ended'), 'lf-leftopen');
  const kp5Red = await keptOf(leftOpen.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock, log: quiet, socketAnswerMs: 300 }), 300);
  ok('RED CONTROL (the follow\'s socket door, in a copy: its request left to the site): the site still holds the connection after the browser\'s socket ended', kp5Red.open === 1, JSON.stringify(kp5Red));
  for (const c of [kept]) { try { c.close(); } catch { } }
  // r12535 A6: a HEALTHY socket whose site answers slowly but inside the bound keeps working past it — the bound's timer gone when the site
  // opens it. RED: a timer that asks nobody and is not cleared there, in a copy (the socket ended under a live connection).
  const slowWs = http.createServer(); slowWs.on('upgrade', (q, so) => { so.on('error', () => {}); setTimeout(() => { try { so.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=\r\n\r\n'); } catch { } }, 150); setTimeout(() => { try { so.write('LATE-DATA'); } catch { } }, 1300); setTimeout(() => { try { so.end(); } catch { } }, 1400); });
  await new Promise((r) => slowWs.listen(0, '127.0.0.1', r));
  const slowOf = async (Pm) => { const s = await bindRoad(Pm); const d = await wireAsk(s.address().port, `/sealed/${Pm.mint('view-slow-ws', '127.0.0.1')}/http://site.test:${slowWs.address().port}/ws`, 2500); await closedIn(s); return d; };
  const sw = await slowOf(PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock, log: quiet, socketAnswerMs: 900 }));
  ok('P1 law follow A6 (r12535): a healthy socket whose site answers in 150 ms keeps working past the 900 ms bound — its later bytes arrive, no plain 502', /^HTTP\/1\.1 101 /.test(sw) && sw.includes('LATE-DATA') && !/502/.test(sw), JSON.stringify(sw));
  const notCleared = MUP.load('src/server/proxy-pass.js', anchored(anchored(SRCA4, 'over = true; clearTimeout(bound); ', 'over = true; ', 'the timer cleared'), 'setTimeout(unanswered, socketMs)', 'setTimeout(() => socket.destroy(), socketMs)', 'the timer that asks'), 'lf-notcleared');
  const swRed = await slowOf(notCleared.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock, log: quiet, socketAnswerMs: 900 }));
  ok('RED CONTROL (the bound not cleared where the site opens it, in a copy): the live socket is ended at the bound — it had opened, and its later bytes never arrive', /^HTTP\/1\.1 101 /.test(swRed) && !swRed.includes('LATE-DATA'), JSON.stringify(swRed));
  await closedIn(slowWs);
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
