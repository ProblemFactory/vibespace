#!/usr/bin/env node
// test-pod-release-call — row B-079b, unit K2 (主开发 r6837 / r6876 / r6903; design round 3, the owner's standing service): the
// hub's ONE signed call to the fleet's release service (src/server/pod-update-engine.js afterConsentLanded, over K1's wire
// src/pod-release-wire.js). FAST and in-process: a loopback express app for the person's page, an in-process fake service on
// the run's own loopback address (主开发 r10826: never 127.0.0.1) that opens every request with the wire's own openRequest, a store
// writer whose answer a leg holds, an injected clock.
// Every seed is made at run time; every name is made up; nothing leaves the box (a stand-in resolver for the one name leg).
// THE LEGS, each with its red control where one can bite:
//   every closed answer (released, maybe, held, refused with each code) — the service sees who = the instance name, verified
//   «asking» is pushed BEFORE the request leaves — RED: a retry's call that pushes nothing first
//   a foreign answer (oversized, not the wire's, another status) and a 302 are unreached; a redirect is never followed —
//     RED: a call that follows the redirect asks the second address
//   a hang is unreached at the limit; a name that does not resolve and a refused connection are unreached
//   held arms ONE retry; past ten minutes the state is late and the calls stop — RED: a retry without goOf's re-check
//   a withdraw in mid-retry: no call while its flag is owed, none after — RED: a withdraw that does not cancel first
//   a wish read from the file at the start makes NO call (old or fresh: r6903, memory took a consent only on a landing): late
//   a consent over a standing wish RENEWS wish.at and calls — RED: a consent that keeps the old wish.at
//   no road, a malformed road, a local box, a paused target: no call — RED: a forced kind calls on a local box; an open target
//     after a pause lets the wish this hub landed follow by itself
//   r6876 (2) a road changed while a retry waits: the retry is cancelled, the old address never called again — RED: a call that
//     remembers the road it was armed with
//   r6876 (3) a name the wire refuses: no road, the by-hand body, ONE log line why
//   THE SEED is in no journal line, push, read body, flag byte or request byte — RED: a copy that logs the presets' field
//   r6967 THE MUST: a road moved while a call is OUT: the old road's answer moves nothing, the new road is asked — RED: a check that
//     looks only at a waiting retry; a withdraw while a call is out: its answer moves nothing — RED: an answer left fresh
//   r6967: a pause keeps a released or refused it showed; a pause or a removed road while a retry waits stops it
//   «maybe» turns late at ten minutes; K0's caution 2 (the presets listener takes no argument); nothing synchronous
//   r8667 / r8715 every world ends before the next begins, and NO STRANGER: an ask signed for another world is red at the end, named
//     (its stand-in, its sender's world, its time since the stand-in was made) — RED: world A's key at world B's address
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import net from 'node:net';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const express = require('express');
// 主开发 r10826: EACH RUN's STAND-INS LISTEN ON A LOOPBACK ADDRESS OF THE RUN's OWN, by construction — never 127.0.0.1. Linux answers the
// whole of 127/8 on loopback; the address is drawn from this process's number p as 127.(64 + (p >> 16 & 63)).(p >> 8 & 255).(p & 255): no
// two live runs share it, so an engine of another run still calling its own ended road (its port number handed again by the kernel to the
// next listener, in any process) can never reach a stand-in of this run — the kit's red at load 46 («NO STRANGER … no world of this run»).
// Every listen of the suite takes it (the stand-ins, the page's app, the refused connection's dead port). A bind there REFUSED is NOT
// FORMED by name and counted in the closing line — never a silent fallback to 127.0.0.1
const ownLoopback = (p, band = 64) => `127.${band + ((p >> 16) & 63)}.${(p >> 8) & 255}.${p & 255}`;
const HOST = ownLoopback(process.pid);
const unformed = [];
const notFormed = (tag, why) => { unformed.push(tag); console.log(`  - SKIP — NOT FORMED: ${tag}: ${why}`); };
const nfTail = () => (unformed.length ? `, ${unformed.length} NOT FORMED: ${unformed.join('; ')}` : '');
/** listen at host:port → null, or the refusal's code (the server's own error, never thrown) */
const listenAt = (server, port, host) => new Promise((resolve) => { const no = (e) => resolve((e && (e.code || e.message)) || 'refused'); server.once('error', no); server.listen(port, host, () => { server.off('error', no); resolve(null); }); });
// 主开发 r10880: A SUITE THAT JUDGED NOTHING IS NEVER A GREEN ROW. On Linux (where every gate of ours runs) all of 127/8 answers on
// loopback, so a refused bind at the run's own address is the MACHINE's fault: RED by that name. On any other system the NOT FORMED
// stands, said (never a fallback to 127.0.0.1). → { red, words }
const bindVerdict = (why, platform = process.platform) => (platform === 'linux'
  ? { red: true, words: `its bind was refused (${why}): on Linux all of 127/8 answers on loopback, so this is the machine's fault — RED by that name` }
  : { red: false, words: `its bind was refused (${why}) on ${platform} — NOT FORMED, no stand-in of this run listens on 127.0.0.1 instead` });
{ const probe = http.createServer(), why = await listenAt(probe, 0, HOST); if (!why) await new Promise((r) => probe.close(() => r()));
  if (why) {
    const v = bindVerdict(why);
    if (v.red) { console.error(`  ✗ r10880: the run's own loopback address ${HOST} — ${v.words}`); console.log('\n1 FAILED (0 passed)'); process.exit(1); }
    notFormed(`the run's own loopback address ${HOST}`, v.words); console.log(`\nALL PASS (0${nfTail()})`); process.exit(0);
  } }
console.log(`  · r10826: this run's own loopback address ${HOST} (process ${process.pid}) — every listen of the suite takes it`);

let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof n !== 'string') throw new TypeError(`ok(cond, name): the name is a ${typeof n} — the arguments are swapped`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 600) : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 5000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(5); } return !!fn(); };

const ENG_REL = 'src/server/pod-update-engine.js';
const ENG_SRC = fs.readFileSync(path.join(REPO, ENG_REL), 'utf8');
const ENG = require(path.join(REPO, ENG_REL));
const POD = require(path.join(REPO, 'src/pod-update-model.js'));
const W = require(path.join(REPO, 'src/pod-release-wire.js'));
const M = mutantCopies('prc', REPO);
const ROOT = scratch('prc');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
let dirs = 0;
const newDir = () => { const d = path.join(ROOT, 'data-' + (++dirs)); fs.mkdirSync(d, { recursive: true }); return d; };
const codeOf = (s) => String(s).replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '$1')).join('\n');

// made-up names and values only (public repository); the seed is made at run time
const SEED = crypto.randomBytes(32).toString('base64');
const PUB = W.publicOfSeed(SEED, crypto);
const T = { id: '2026-12-a', reason: { en: 'Security fixes.' }, deadline: '2026-12-08T00:00:00Z', paused: false, minutes: 4 };
const NOW0 = 1_800_000_000_000;
const CLUSTER_ENV = { VIBESPACE_INSTANCE_NAME: 'pod-a', VIBESPACE_POD_GENERATION: '2026-11-z' };
const PAGE = { 'sec-fetch-site': 'same-origin' };
const CONSENT = '/api/pod-update/consent', WITHDRAW = '/api/pod-update/withdraw';

/** the presets reader's shape: fleet() a shallow copy, onChange, dir; set() moves fleet fields and tells the listeners */
function presetsOf(o = {}) {
  let fleet = { podUpdate: 'target' in o ? o.target : T, podStaged: 'staged' in o ? o.staged : T.id, ...(o.road ? { podRelease: o.road } : {}) };
  const fns = new Set();
  return { dir: 'dir' in o ? o.dir : path.join(ROOT, 'presets'), fleet: () => ({ ...fleet }), onChange: (fn) => { fns.add(fn); return () => fns.delete(fn); },
    set(patch) { fleet = { ...fleet, ...patch }; for (const k of Object.keys(fleet)) if (fleet[k] === undefined) delete fleet[k]; for (const fn of fns) fn(); } };
}
/** a store writer whose durable answer a leg holds or gives; `disk` = the bytes produce() gave when a write LANDED */
function writerOf(mode = 'ok') {
  const w = { asks: 0, durables: 0, disk: null, held: [], mode, produce: null };
  w.dirty = (file, o) => { w.asks++; w.produce = o.produce; };
  w.durable = (file, { answer }) => { w.durables++; const go = (good) => { if (good) w.disk = w.produce(); answer(good); }; if (w.mode === 'hold') w.held.push(go); else go(w.mode === 'ok'); return Promise.resolve(); };
  w.release = (good = true) => { for (const g of w.held.splice(0)) g(good); };
  return w;
}
const capture = () => { const lines = []; return { lines, log: { log: (...a) => lines.push(a.join(' ')), warn: (...a) => lines.push('W ' + a.join(' ')), error: (...a) => lines.push('E ' + a.join(' ')) } }; };

const services = [], open = [], leftOpen = [];   // r8667: a world still open when the next begins, by the line that began the next
/** THE FAKE SERVICE: opens every request with the wire's own openRequest under the row's public key, then answers as told */
async function serviceOf(mode = { state: 'released' }, { seed: worldSeed, apart, host = HOST, port = 0 } = {}) {   // `worldSeed`: a second address of the SAME world (the redirect leg's)
  // `connected` (主开发 r8326 / r8330): each connection the stand-in ACCEPTS — a fact that forms even when the engine's own limit ends
  // the request before the stand-in has read its body whole (`asked` counts only a body read to its end, on the same loop)
  // 主开发 r8667: EACH WORLD ITS OWN MARK — the stand-in's own seed (its road carries it), so an ask signed for ANOTHER world (an engine
  // of an earlier leg still calling its road) is a STRANGER's: counted apart (`strangers`), never in `asked`
  const seed = worldSeed || crypto.randomBytes(32).toString('base64'), pub = W.publicOfSeed(seed, crypto);
  const s = { asked: 0, strangers: 0, connected: 0, opened: [], raw: [], mode, sockets: new Set(), onReceipt: null, deferred: [], read: 0, seed, pub };
  // r8715: each world by the line that made it, and its stranger asks kept (bytes, time since made) for the end's judge to name
  s.madeAt = Date.now(); s.made = 'line ' + (((new Error().stack.split('\n')[2] || '').match(/:(\d+):\d+\)?$/) || [])[1] || '?'); s.strangerAsks = [];
  s.server = http.createServer((req, res) => {
    const parts = []; req.on('data', (c) => parts.push(c));
    req.on('end', () => {
      const bytes = Buffer.concat(parts);
      const opened = W.openRequest(bytes, { pubOf: (who) => (who === 'pod-a' ? pub : null), crypto });
      if (!(opened && opened.ok === true)) { s.strangers++; s.strangerAsks.push({ bytes, ms: Date.now() - s.madeAt }); res.writeHead(409, { connection: 'close' }); res.end(); return; }   // r8667 / r8715: another world's ask: never in asked, named at the end
      s.asked++;
      s.raw.push(bytes.toString('latin1'));
      s.opened.push(opened);
      if (s.onReceipt) s.onReceipt();
      const m = s.mode;
      if (m.hang) return;
      if (m.defer) { s.deferred.push(res); return; }   // held: the leg answers later (s.answer)
      if (m.status) { res.writeHead(m.status, { ...(m.headers || {}), connection: 'close' }); res.end(m.text || ''); return; }
      const text = m.text !== undefined ? m.text : W.buildReply(m.code ? { state: m.state, code: m.code } : { state: m.state });
      res.writeHead(200, { 'content-type': 'application/json', connection: 'close' }); res.end(text);
    });
  });
  s.server.on('connection', (c) => { s.connected++; s.sockets.add(c); c.on('close', () => s.sockets.delete(c)); });
  { const why = await listenAt(s.server, port, host);   // r10826: the run's own address; an explicit port (the control's) refused is the caller's NOT FORMED
    if (why) { s.refused = `${host}:${port} ${why}`; if (port) return s; throw new Error(`the stand-in's bind at ${host}:0 was refused (${why}) after the run's own address formed`); } }
  s.origin = `http://${host}:${s.server.address().port}`;
  s.road = { url: s.origin, key: seed };   // r8667: this world's own key
  // a held reply, written now; `read` counts each one the ENGINE has read: its connection closes only after the engine's end()
  // read the whole answer and handed it on (the engine and the stand-in share this process, so its answer() has run by then)
  s.answer = (m) => { const text = W.buildReply(m); for (const res of s.deferred.splice(0)) { res.socket.once('close', () => { s.read++; }); res.writeHead(200, { 'content-type': 'application/json', connection: 'close' }); res.end(text); } };
  s.close = () => new Promise((r) => { for (const c of s.sockets) c.destroy(); s.server.close(() => r()); });
  (apart || services).push(s);   // `apart`: a leg's own worlds (the red control's), outside the end's count
  return s;
}
/** one engine on a loopback express app; short call limits (the product's are 10 s, 30 s + 5 s; a red control waits for its fact, never a fixed window) */
/** r8715: every stranger's ask of `list`, NAMED — its stand-in, its sender's world (the stand-in among `among` whose seed signed
 *  it; «no world of this run» when none did) and its time since the stand-in was made */
function strangersOf(list, among = list) {
  const signedBy = (bytes, w) => { try { const o = W.openRequest(bytes, { pubOf: (who) => (who === 'pod-a' ? w.pub : null), crypto }); return !!(o && o.ok === true); } catch { return false; } };
  const out = [];
  for (const s of list) for (const a of s.strangerAsks) {
    const from = among.find((w) => w !== s && signedBy(a.bytes, w));
    out.push({ standIn: `${s.made} ${s.origin}`, sender: from ? `${from.made} ${from.origin}` : 'no world of this run', ms: a.ms });
  }
  return out;
}

async function serve(o = {}) {
  { const live = open.filter((w) => !w.closed); if (live.length) leftOpen.push({ at: (new Error().stack.split('\n')[2] || '').trim(), live: live.length }); }   // r8667: said by the end leg
  const clock = o.clock || { t: NOW0 };
  const writer = o.writer || writerOf();
  const cap = capture();
  const dataDir = o.dataDir || newDir();
  const presets = o.presets || presetsOf();
  const pushes = [];
  const app = express(); app.use(express.json());
  const env = o.env || { ...CLUSTER_ENV };
  const eng = (o.mod || ENG).create({ app, dataDir, presets, env, appVersion: '2.400.0', broadcast: (m) => pushes.push(m), log: cap.log, now: () => clock.t,
    writer, readStamp: () => Promise.resolve({ version: '9.9.8' }), ...(o.kind ? { kind: o.kind } : {}), callLimits: { timeoutMs: 2000, retryMs: 40, jitterMs: 0, ...(o.limits || {}) } });
  const srv = http.createServer(app); { const why = await listenAt(srv, 0, HOST); if (why) throw new Error(`the page's app bind at ${HOST}:0 was refused (${why}) after the run's own address formed`); }
  const port = srv.address().port;
  const call = (method, p, body, headers = {}) => new Promise((resolve, reject) => {
    const data = body === undefined ? null : Buffer.from(JSON.stringify(body));
    const req = http.request({ host: HOST, port, method, path: p, headers: { ...(data ? { 'content-type': 'application/json', 'content-length': data.length } : {}), ...headers } }, (res) => {
      let b = ''; res.setEncoding('utf8'); res.on('data', (c) => { b += c; }); res.on('end', () => { let j = null; try { j = JSON.parse(b); } catch { } resolve({ status: res.statusCode, body: j }); });
    });
    req.on('error', reject); if (data) req.write(data); req.end();
  });
  const s = { eng, pushes, writer, clock, cap, dataDir, presets, env,
    get: () => call('GET', '/api/pod-update', undefined, {}), post: (p, body) => call('POST', p, body, PAGE),
    rel: () => eng.view().release, state: () => (eng.view().release || {}).state,
    close: () => new Promise((r) => { s.closed = true; eng.stop(); srv.close(() => r()); }) };
  open.push(s);
  await eng.ready;
  return s;
}
const engineMutant = (from, to, tag) => M.load(ENG_REL, anchored(ENG_SRC, from, to, tag), tag);
const settled = (s) => until(() => s.state() && s.state() !== 'asking');

// ═══ THE CALL AND EVERY CLOSED ANSWER ═════════════════════════════════════
console.log('the call: one signed request after a consent landed, and every closed answer');
{
  const cases = [['released'], ['maybe'], ['held'], ...W.REPLY_CODES.map((c) => ['refused', c])];
  for (const [state, code] of cases) {
    const svc = await serviceOf({ state, ...(code ? { code } : {}) });
    const s = await serve({ presets: presetsOf({ road: svc.road }) });
    const c = await s.post(CONSENT, { id: T.id });
    const done = await settled(s);
    const r = s.rel() || {};
    const o = svc.opened[0] || {};
    ok(c.status === 200 && c.body.state === 'waiting' && done && r.state === state && r.code === code && o.ok === true && o.who === 'pod-a' && o.id === T.id && o.say === 'go',
      `${state}${code ? ' / ' + code : ''}: the service opened ONE request under the row's key (who = the instance name, the target's id) and the body says ${state}${code ? ' with its code' : ''}`, { c: c.body, r, o });
    await s.close();
  }
  const svc = await serviceOf({ state: 'released' });
  const s = await serve({ presets: presetsOf({ road: svc.road }) });
  await s.post(CONSENT, { id: T.id });
  await settled(s);
  const states = s.pushes.map((p) => (p.release ? p.release.state : null));
  ok(states.includes('asking') && states.indexOf('asking') < states.indexOf('released') && s.pushes.every((p) => p.type === 'pod-update') && !('release' in s.pushes[0]),
    'every change reaches every page: one push for asking, then one for released (the body before the consent has no release field)', states);
  const body = s.eng.view();
  ok(Object.keys(body.release).join() === 'state,at' && !JSON.stringify(body).includes(svc.origin) && !JSON.stringify(body).includes('pod-a'), 'the body\'s release says the state and its time: never the address, the key or the name');
  await s.close();   // r8667: this world ends before the next begins (it was left open: its engine outlived the leg)
}

// ═══ «ASKING» BEFORE THE REQUEST LEAVES ═══════════════════════════════════
console.log('the push order: asking is pushed BEFORE the request leaves, on the first call and on a retry');
{
  const order = async (mod) => {
    const svc = await serviceOf({ state: 'held' });
    const s = await serve({ presets: presetsOf({ road: svc.road }), mod });
    const seen = [];
    svc.onReceipt = () => { const last = s.pushes[s.pushes.length - 1]; seen.push(last && last.release ? last.release.state : null); };
    await s.post(CONSENT, { id: T.id });
    await until(() => svc.asked >= 2);
    await s.close();
    return seen;
  };
  const seen = await order();
  ok(seen.length >= 2 && seen.slice(0, 2).every((x) => x === 'asking'), 'at each request\'s arrival the last push already said asking (the first call and the retry)', seen);
  const red = await order(engineMutant("    release = { targetId, state: 'asking', at: now() };\n    push();\n", "    release = { targetId, state: 'asking', at: now() };\n", 'push-after-request'));
  ok(red.length >= 2 && red[1] === 'held', 'RED control: a call that pushes nothing first leaves the retry\'s request arriving under «held» (the leg above bites)', red);
}

// ═══ A FOREIGN ANSWER AND A REDIRECT ═══════════════════════════════════════
console.log('a foreign answer is unreached, and a redirect is never followed');
{
  const foreign = [
    ['an answer over 256 bytes', { text: JSON.stringify({ v: 1, state: 'released' }) + ' '.repeat(300) }],
    ['an answer that is not the wire\'s', { text: 'hello' }],
    ['an extra key', { text: JSON.stringify({ v: 1, state: 'released', x: 1 }) }],
    ['another status (500)', { status: 500, text: JSON.stringify({ v: 1, state: 'released' }) }],
  ];
  for (const [what, mode] of foreign) {
    const svc = await serviceOf(mode);
    const s = await serve({ presets: presetsOf({ road: svc.road }) });
    await s.post(CONSENT, { id: T.id });
    ok(await settled(s) && s.state() === 'unreached', `${what}: unreached`, s.rel());
    await s.close();
  }
  const redirect = async (mod) => {
    const second = await serviceOf({ state: 'released' });
    // the redirect's two addresses are ONE world (one mark): a call that follows it signs for the second as for the first
    const svc = await serviceOf({ status: 302, headers: { location: second.origin + W.PATH }, text: JSON.stringify({ v: 1, state: 'released' }) }, { seed: second.seed });
    const s = await serve({ presets: presetsOf({ road: svc.road }), mod });
    await s.post(CONSENT, { id: T.id });
    await settled(s);
    const out = { state: s.state(), second: second.asked, strangers: second.strangers };
    await s.close();
    return out;
  };
  const r = await redirect();
  ok(r.state === 'unreached' && r.second === 0, 'a 302 is a foreign answer: unreached, and the second address is never asked', r);
  const red = await redirect(engineMutant("        if (res.statusCode !== 200) { res.resume(); return end(null); }   // a 3xx is a foreign answer: never followed\n",
    "        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) { res.resume(); done = true; if (timer) clearTimeout(timer); return resolve(post(new URL(res.headers.location).origin, body)); }\n        if (res.statusCode !== 200) { res.resume(); return end(null); }\n", 'follows-redirect'));
  ok(red.second === 1, 'RED control: a call that follows the redirect asks the second address (the leg above bites)', red);
}

// ═══ A HANG, NO NAME, A REFUSED CONNECTION ═════════════════════════════════
console.log('a hang, a name that does not resolve and a refused connection are unreached');
{
  const svc = await serviceOf({ hang: true });
  const s = await serve({ presets: presetsOf({ road: svc.road }), limits: { timeoutMs: 200, retryMs: 5000 } });
  const t0 = Date.now();
  await s.post(CONSENT, { id: T.id });
  const st = await settled(s), ms = Date.now() - t0;
  // the stand-in's own fact, waited on (bounded): the call LEFT once — a connection accepted; no second (the retry is 5 s away)
  const left = await until(() => svc.connected >= 1, 3000);
  ok(st && s.state() === 'unreached' && ms >= 150 && left && svc.connected === 1, 'a service that never answers: unreached at the limit (an injected 200 ms; the product\'s is 10 s), the call left once', { state: s.state(), ms, connected: svc.connected, asked: svc.asked });
  await s.close();
  const refuse = (host, opts, cb) => cb(Object.assign(new Error('no such name'), { code: 'ENOTFOUND' }));
  const named = await serve({ presets: presetsOf({ road: { url: 'http://release.example.test:8080', key: SEED } }), limits: { lookup: refuse, retryMs: 5000 } });
  await named.post(CONSENT, { id: T.id });
  ok(await settled(named) && named.state() === 'unreached', 'a name that does not resolve (a stand-in resolver: nothing asks the network) is unreached', named.rel());
  await named.close();
  const gone = http.createServer(); { const why = await listenAt(gone, 0, HOST); if (why) throw new Error(`the dead port's bind at ${HOST}:0 was refused (${why})`); }
  const port = gone.address().port; await new Promise((r) => gone.close(r));
  const closed = await serve({ presets: presetsOf({ road: { url: `http://${HOST}:${port}`, key: SEED } }), limits: { retryMs: 5000 } });
  await closed.post(CONSENT, { id: T.id });
  ok(await settled(closed) && closed.state() === 'unreached', 'a refused connection is unreached', closed.rel());
  await closed.close();
}

// ═══ THE RETRY AND ITS END ════════════════════════════════════════════════
console.log('held arms ONE retry, alive only while goOf holds; past ten minutes the state is late and the calls stop');
{
  const run = async (mod) => {
    const svc = await serviceOf({ state: 'held' });
    const s = await serve({ presets: presetsOf({ road: svc.road }), mod });
    await s.post(CONSENT, { id: T.id });
    const again = await until(() => svc.asked >= 2);
    s.clock.t += POD.GO_MS + 1;
    await until(() => s.state() === 'late' || svc.asked >= 6, 3000);
    const n = svc.asked;
    await sleep(200);
    const out = { again, state: s.state(), n, after: svc.asked };
    await s.close();
    return out;
  };
  const r = await run();
  ok(r.again && r.state === 'late' && r.after === r.n, 'a held answer is asked again; once the wish is ten minutes old the state is late and no call follows', r);
  const red = await run(engineMutant("    if (g === 'late') { release = { targetId, state: 'late', at: now() }; push(); return; }\n", "    if (g === 'late') { callNow(targetId); return; }\n", 'retry-no-late'));
  ok(red.after > red.n, 'RED control: a retry without goOf\'s verdict keeps calling past ten minutes (the leg above bites)', red);
}

// ═══ A WITHDRAW IN MID-RETRY ══════════════════════════════════════════════
console.log('a withdraw in mid-retry: the retry is cancelled BEFORE the flag lands, and no call follows');
{
  const run = async (mod, red = false) => {
    const svc = await serviceOf({ state: 'held' });
    const s = await serve({ presets: presetsOf({ road: svc.road }), mod, limits: { retryMs: 300 } });
    await s.post(CONSENT, { id: T.id });
    await settled(s);
    s.writer.mode = 'hold';
    const n = svc.asked;
    const wp = s.post(WITHDRAW, { id: T.id });
    await until(() => s.writer.held.length === 1);
    if (red) await until(() => svc.asked > n, 3000); else await sleep(500);
    const during = svc.asked;
    s.writer.release(true);
    const w = await wp;
    await sleep(400);
    const out = { n, during, after: svc.asked, status: w.status, state: w.body && w.body.state, rel: s.rel() };
    await s.close();
    return out;
  };
  const r = await run();
  ok(r.during === r.n && r.after === r.n && r.status === 200 && r.state === 'asked' && r.rel === undefined, 'no call while the withdraw\'s flag is owed, none after it; the body says asked with no release state', r);
  const red = await run(engineMutant("      cancelRetry(); callSeq++;   // K2: the retry is CANCELLED before the flag lands, and an answer still out moves nothing\n", '', 'withdraw-no-cancel'), true);
  ok(red.during > red.n, 'RED control: a withdraw that does not cancel first lets the retry call while its flag is owed (the leg above bites)', red);
}

console.log('a withdraw while a call is OUT: its answer, landing while the flag is owed, moves nothing (r6967\'s round, lens three)');
{
  const run = async (mod, red = false) => {
    const svc = await serviceOf({ defer: true });
    const s = await serve({ presets: presetsOf({ road: svc.road }), mod, limits: { retryMs: 150 } });
    await s.post(CONSENT, { id: T.id });
    await until(() => svc.deferred.length === 1);
    s.writer.mode = 'hold';
    const wp = s.post(WITHDRAW, { id: T.id });
    await until(() => s.writer.held.length === 1);
    svc.answer({ state: 'held' });
    const read = await until(() => svc.read === 1, 5000);   // THE FACT: the engine has read the answer that was out
    const shown = (s.rel() || {}).state;   // stale: still «asking»; taken: «held» (and a retry armed)
    if (red) await until(() => svc.asked > 1, 5000);   // the red's own fact: the retry that answer armed calls
    const during = svc.asked;
    s.writer.release(true);
    const w = await wp;
    const out = { read, shown, during, status: w.status, state: w.body && w.body.state, rel: s.rel() };
    await s.close();
    return out;
  };
  const r = await run();
  ok(r.read && r.shown === 'asking' && r.during === 1 && r.status === 200 && r.state === 'asked' && r.rel === undefined, 'the answer that was out, read by the engine while the withdraw\'s flag is owed, moves nothing and arms nothing (no second call)', r);
  const red = await run(engineMutant("      cancelRetry(); callSeq++;   // K2: the retry is CANCELLED before the flag lands, and an answer still out moves nothing\n", "      cancelRetry();   // K2: the retry is CANCELLED before the flag lands\n", 'withdraw-no-stale'), true);
  ok(red.read && red.shown === 'held' && red.during > 1, 'RED control: a withdraw that cancels the retry but leaves the answer out fresh takes it («held») and lets it arm a retry that calls while the flag is owed (the leg above bites)', red);
}

// ═══ THE HUB's START ══════════════════════════════════════════════════════
console.log('a wish read from the file at the start makes NO call: it is late (r6903)');
{
  const startWith = async (age, mod) => {
    const svc = await serviceOf({ state: 'released' });
    const dataDir = newDir();
    fs.writeFileSync(path.join(dataDir, 'pod-update.json'), POD.flagBytes({ v: 1, targetId: T.id, firstShownAt: NOW0 - age, wish: { by: 'person', at: NOW0 - age } }));
    const s = await serve({ presets: presetsOf({ road: svc.road }), dataDir, mod });
    await until(() => s.state() === 'late', 1000);
    await sleep(100);
    return { s, svc };
  };
  for (const [what, age] of [['ten minutes old', POD.GO_MS + 5], ['a minute old', 60000]]) {
    const { s, svc } = await startWith(age);
    ok(svc.asked === 0 && s.state() === 'late' && s.eng.view().state === 'waiting', `a wish ${what} read at the start: no call, late (the page offers to restart now)`, { asked: svc.asked, body: s.eng.view() });
    await s.close();
  }
  // a consent over the standing wish RENEWS wish.at, lands, and the call follows
  const renew = async (mod) => {
    const { s, svc } = await startWith(POD.GO_MS + 5, mod);
    s.clock.t += 7;
    const c = await s.post(CONSENT, { id: T.id });
    await until(() => svc.asked >= 1 && s.state() === 'released', 1500);
    const disk = s.writer.disk ? POD.parseFlag(s.writer.disk) : null;
    const out = { status: c.status, asked: svc.asked, state: s.state(), wishAt: disk && disk.wish ? disk.wish.at : null, now: s.clock.t, durables: s.writer.durables };
    await s.close();
    return out;
  };
  const r = await renew();
  ok(r.status === 200 && r.wishAt === r.now && r.asked === 1 && r.state === 'released', 'a consent over the standing wish renews wish.at on disk, and the call follows (memo-3: [Restart now] after late)', r);
  const red = await renew(engineMutant("  const renews = (t) => roadOf() === 'call'", "  const renews = (t) => false && roadOf() === 'call'", 'keeps-old-wish'));
  ok(red.durables === 0 && red.asked === 0 && red.state === 'late', 'RED control: a consent that keeps the old wish.at writes nothing and calls nothing (the leg above bites)', red);
}

// ═══ NO ROAD, A LOCAL BOX, A PAUSED TARGET ═════════════════════════════════
console.log('no road, a malformed road, a local box, a paused target: no call');
{
  for (const [what, road] of [['no road', null], ['a road with a path', { url: `http://${HOST}:9/x`, key: SEED }], ['a road with a short key', { url: `http://${HOST}:9`, key: SEED.slice(1) }]]) {
    const s = await serve({ presets: presetsOf({ road }) });
    const c = await s.post(CONSENT, { id: T.id });
    await sleep(60);
    ok(c.status === 200 && c.body.state === 'waiting' && !('release' in c.body) && s.pushes.every((p) => !('release' in p)), `${what}: the consent is kept (the by-hand body), no release field, no call`, c.body);
    await s.close();
  }
  const local = async (mod) => {
    const svc = await serviceOf({ state: 'released' });
    const s = await serve({ presets: presetsOf({ road: svc.road, dir: null }), kind: 'local', mod });
    const c = await s.post(CONSENT, { id: T.id });
    await sleep(100);
    const out = { code: c.body && c.body.code, asked: svc.asked };
    await s.close();
    return out;
  };
  const l = await local();
  ok(l.code === 'none' && l.asked === 0, 'a local box (even with a name and a road in reach): none, no call', l);
  const lr = await local(engineMutant('  const instanceKind = kind || instanceKindOf(env, { presetsDir: presets && presets.dir ? presets.dir : null });', "  const instanceKind = 'cluster';", 'kind-forced'));
  ok(lr.asked === 1, 'RED control: an engine whose kind is forced calls on a local box (the leg above bites)', lr);
  const svc = await serviceOf({ state: 'released' });
  const presets = presetsOf({ road: svc.road, target: { ...T, paused: true } });
  const s = await serve({ presets });
  const c = await s.post(CONSENT, { id: T.id });
  await sleep(100);
  ok(c.status === 200 && c.body.variant === 'paused' && !('release' in c.body) && svc.asked === 0, 'a paused target keeps the consent and makes no call (nothing starts while paused)', { body: c.body, asked: svc.asked });
  presets.set({ podUpdate: { ...T, paused: false } });
  ok(await until(() => svc.asked === 1 && s.state() === 'released', 1500), 'the target open again: the wish THIS hub landed, still fresh, follows by itself (r6795 (a))', { asked: svc.asked, rel: s.rel() });
  await s.close();
  // settle runs inside each set(): what a pause keeps, and whether an open target asks again (callNow says «asking» at once), is
  // decided before set() returns — no window decides it
  const pauseKeeps = async (state, code, mod) => {
    const svc2 = await serviceOf({ state, ...(code ? { code } : {}) });
    const p2 = presetsOf({ road: svc2.road });
    const s2 = await serve({ presets: p2, mod });
    await s2.post(CONSENT, { id: T.id });
    await settled(s2);
    p2.set({ podUpdate: { ...T, paused: true } });
    const during = s2.eng.view();
    p2.set({ podUpdate: { ...T, paused: false } });
    const out = { during, now: s2.state(), asked: svc2.asked };
    await s2.close();
    return out;
  };
  for (const [state, code] of [['released'], ['refused', 'paused']]) {
    const k = await pauseKeeps(state, code);
    ok(k.during.variant === 'paused' && k.during.release && k.during.release.state === state && k.now === state && k.asked === 1, `r6967: a pause keeps the ${state} it already showed, and the target open again asks nothing a second time`, k);
  }
  const kr = await pauseKeeps('released', undefined, engineMutant("      const keep = !!release && (release.state === 'released' || release.state === 'refused');\n", '      const keep = false;\n', 'pause-drops-shown'));
  ok(!kr.during.release && kr.now === 'asking', 'RED control: a pause that keeps nothing wipes the released it showed, and the target open again asks a second time (the leg above bites)', kr);
  for (const [what, patch] of [['a pause', (p) => p.set({ podUpdate: { ...T, paused: true } })], ['the road removed', (p) => p.set({ podRelease: undefined })]]) {
    const svc3 = await serviceOf({ state: 'held' });
    const p3 = presetsOf({ road: svc3.road });
    const s3 = await serve({ presets: p3, limits: { retryMs: 100 } });
    await s3.post(CONSENT, { id: T.id });
    await settled(s3);
    const n = svc3.asked;
    patch(p3);   // the drop (the retry cancelled with the state, in one settle) is decided inside this call
    ok(svc3.asked === n && s3.rel() === undefined, `${what} while a retry waits: the retry is cancelled with the state in the same settle, and the body has no release`, { n, asked: svc3.asked, rel: s3.rel() });
    await s3.close();
  }
}

// ═══ r6876 (2): A ROAD CHANGED WHILE A RETRY WAITS ═════════════════════════
console.log('r6876 (2): a road changed while a retry waits cancels that retry; the old address is never called again');
{
  const run = async (mod) => {
    const one = await serviceOf({ state: 'held' }), two = await serviceOf({ state: 'released' });
    const presets = presetsOf({ road: one.road });
    const s = await serve({ presets, mod, limits: { retryMs: 300 } });
    await s.post(CONSENT, { id: T.id });
    await settled(s);
    const n = one.asked;
    presets.set({ podRelease: two.road });
    await until(() => two.asked >= 1 || one.asked > n, 3000);
    await sleep(500);
    const out = { n, one: one.asked, two: two.asked, state: s.state() };
    await s.close();
    return out;
  };
  const r = await run();
  ok(r.one === r.n && r.two === 1 && r.state === 'released', 'the pending retry is cancelled; the road as it now stands is asked, and the old address never again', r);
  const red = await run(engineMutant('  function requestOf(targetId) {\n    const r = roadNow();\n', '  let lastRoad = null;\n  function requestOf(targetId) {\n    const r = lastRoad || (lastRoad = roadNow());\n', 'remembers-road'));
  ok(red.one > red.n && red.two === 0, 'RED control: a call that remembers the road it was armed with asks the old address again (the leg above bites)', red);
}

console.log('r6967 (THE MUST): a road moved while a call is OUT: the old road\'s answer moves nothing, and the road as it now stands is asked');
{
  const run = async (mod, red = false) => {
    const one = await serviceOf({ defer: true }), two = await serviceOf({ state: 'released' });
    const presets = presetsOf({ road: one.road });
    const s = await serve({ presets, mod });
    await s.post(CONSENT, { id: T.id });
    await until(() => one.deferred.length === 1);
    presets.set({ podRelease: two.road });   // settle runs inside this call: a drop (or none) is decided before it returns
    if (!red) await until(() => two.asked >= 1 && s.state() === 'released', 5000);   // the new road answered
    one.answer({ state: 'refused', code: 'not-known' });
    const read = await until(() => one.read === 1, 5000);   // THE FACT: the engine has read the old road's answer and handed it on
    const out = { read, one: one.asked, two: two.asked, state: s.state(), code: (s.rel() || {}).code };
    await s.close();
    return out;
  };
  const r = await run();
  ok(r.read && r.one === 1 && r.two === 1 && r.state === 'released' && r.code === undefined, 'the new road is asked at once, and the old road\'s «refused / not-known», read by the engine after it, moves nothing', r);
  const red = await run(engineMutant("    if ((retry && retry.kind === 'retry' && retry.mark !== mark) || (out && out.mark !== mark)) drop();\n", "    if (retry && retry.kind === 'retry' && retry.mark !== mark) drop();\n", 'call-out-kept'), true);
  ok(red.read && red.two === 0 && red.state === 'refused', 'RED control: a check that looks only at a waiting retry takes the old road\'s «said no», once the engine has read it, and never asks the new road (the leg above bites)', red);
}

// ═══ r6876 (3): A NAME THE WIRE REFUSES ════════════════════════════════════
console.log('r6876 (3): a name the wire refuses leaves the pod with no road, the by-hand body, and ONE log line why');
{
  const svc = await serviceOf({ state: 'released' });
  const presets = presetsOf({ road: svc.road });
  const s = await serve({ presets, env: { ...CLUSTER_ENV, VIBESPACE_INSTANCE_NAME: 'Pod_A' } });
  const c = await s.post(CONSENT, { id: T.id });
  presets.set({}); presets.set({});
  await sleep(100);
  const said = s.cap.lines.filter((l) => l.includes('no road'));
  ok(c.status === 200 && c.body.state === 'waiting' && c.body.variant === 'by-hand' && !('release' in c.body) && svc.asked === 0 && said.length === 1 && !said[0].includes('Pod_A'),
    'no call, the by-hand body, and the hub says ONCE why (a name the pattern refuses; the name itself is not written)', { body: c.body, said });
  await s.close();
}

// ═══ THE SEED ═════════════════════════════════════════════════════════════
console.log('THE SEED is never logged, stored, broadcast or handed to an agent; the service sees only the signature');
{
  const run = async (mod) => {
    const svc = await serviceOf({ state: 'held' });
    const s = await serve({ presets: presetsOf({ road: svc.road }), mod });
    await s.post(CONSENT, { id: T.id });
    await until(() => svc.asked >= 2);
    await s.post(WITHDRAW, { id: T.id });
    const read = await s.get();
    const places = { journal: s.cap.lines.join('\n'), pushes: JSON.stringify(s.pushes), read: JSON.stringify(read.body), flag: String(s.writer.disk || ''), request: svc.raw.join('\n') };
    const found = Object.keys(places).filter((k) => places[k].includes(svc.seed));   // r8667: the world's own seed (its road's key)
    const out = { found, opened: svc.opened[0] };
    await s.close();
    return out;
  };
  const r = await run();
  ok(r.found.length === 0 && r.opened.ok === true && r.opened.who === 'pod-a', 'the planted seed is in no journal line, push, read body, flag byte or request byte (it rides no env at all: the presets reader\'s memory only); the service verified the signature under the row\'s public key', r);
  const red = await run(engineMutant('    const r = roadNow();\n    if (!r || !who) return null;\n', "    const r = roadNow();\n    log.log('[pod-update] the road ' + JSON.stringify(fleetNow()));\n    if (!r || !who) return null;\n", 'logs-the-road'));
  ok(red.found.includes('journal'), 'RED control: a copy that logs the presets\' field puts the seed in a journal line (the search above bites)', red.found);
}

// ═══ «MAYBE» TURNS LATE; THE LISTENER; NOTHING SYNCHRONOUS ═════════════════
console.log('maybe keeps the progress view until ten minutes, then late; the presets listener takes no argument; nothing synchronous');
{
  const svc = await serviceOf({ state: 'maybe' });
  const s = await serve({ presets: presetsOf({ road: svc.road }) });
  await s.post(CONSENT, { id: T.id });
  await settled(s);
  await sleep(120);
  const still = s.state();
  s.clock.t += POD.GO_MS + 1;
  ok(still === 'maybe' && await until(() => s.state() === 'late', 1500) && svc.asked === 1, 'maybe stands (no call again) until the wish is ten minutes old, then late', { still, now: s.state(), asked: svc.asked });
  await s.close();
  const code = codeOf(ENG_SRC);
  ok(/presets\.onChange\(\(\) => settle\(\)\)/.test(code) && (code.match(/\.onChange\(/g) || []).length === 1, 'K0\'s caution 2: the engine\'s presets listener takes NO argument (the change notice and its earlier merge are never handed on)');
  ok(!/Sync\(/.test(code) && !/\bfetch\(/.test(code) && /agent: false/.test(code), 'nothing synchronous; node\'s own http(s), never fetch; a fresh connection each call (agent: false)');
}

console.log('r8715: every world ends before the next begins, and a stranger is a red of its own, named');
{ // RED control: world A's key at world B's address — the engine signs for A and asks B: B's stranger, named by the judge
  const apart = [];
  const A = await serviceOf({ state: 'released' }, { apart }), B = await serviceOf({ state: 'released' }, { apart });
  const s = await serve({ presets: presetsOf({ road: { url: B.origin, key: A.seed } }) });
  await s.post(CONSENT, { id: T.id });
  await settled(s);
  await s.close();
  const named = strangersOf(apart);
  ok(named.length >= 1 && named.every((x) => x.standIn === `${B.made} ${B.origin}` && x.sender === `${A.made} ${A.origin}` && x.ms >= 0) && A.asked === 0 && B.asked === 0,
    'RED control: an ask signed for world A at world B\'s address is a stranger, named with its stand-in, its sender\'s world and its time (the judge below bites)', named);
  for (const x of apart) await x.close();
}
// 主开发 r10880 — ONE LEG FOR EACH SIDE of a refused bind, the refusal PLANTED by a bind to an address the suite knows is not its own
// (192.0.2.1, TEST-NET-1 of RFC 5737: never this machine's): judged as if on Linux it is RED by name, judged as if elsewhere NOT FORMED
{
  const planted = await listenAt(http.createServer(), 0, '192.0.2.1');
  if (!planted) notFormed('r10880 the refused bind\'s two legs', '192.0.2.1 was bound on this machine — the planted refusal did not form');
  else {
    const lin = bindVerdict(planted, 'linux'), other = bindVerdict(planted, 'darwin');
    ok(lin.red === true && /machine's fault — RED by that name/.test(lin.words), `r10880: a bind refused at the run's own address, on Linux — RED by name (planted: ${planted} at 192.0.2.1): «${lin.words}»`, lin);
    ok(other.red === false && /NOT FORMED/.test(other.words) && !/127\.0\.0\.1 instead/.test(lin.words), `r10880: the same refusal on another system — NOT FORMED as said, never a green: «${other.words}»`, other);
  }
}
console.log('主开发 r10826: THE CONTROL BY PLACEMENT — two stand-ins one after the other on ONE port number, the first\'s engine still calling');
{ // each placement: stand-in A at `first` (port 0: its number P), an engine on A's road answered «held» (its retry armed; held and unreached
  // alike arm one, every 40 ms here); A closes; stand-in B listens at `second` on the SAME number P. Each wait ends on a FACT under ONE named
  // bound, PLACE_WAIT_MS: A's ask read, then TWO armings of the engine's retry after B listened (the engine asks its random() once per
  // arming: the call between them began with B listening). ON ONE SHARED ADDRESS (both at the run's own, as every run once shared 127.0.0.1)
  // B reads the first's ask as a STRANGER, named; EACH ON ITS RUN's OWN ADDRESS (A at this run's, B at a second address of this run's own,
  // standing for another run's) the first's call is REFUSED at the connection and nothing reaches B. A bind refused, or a fact not seen
  // within the bound, is that placement NOT FORMED, by name
  const PLACE_WAIT_MS = 10000, TWIN = ownLoopback(process.pid, 128);
  const doorAt = (port, host) => new Promise((r) => { const c = net.connect(port, host); c.once('connect', () => { c.destroy(); r('connected'); }); c.once('error', (e) => r(e.code || e.message)); });
  const place = async (first, second) => { const apart = [];
    const A = await serviceOf({ state: 'held' }, { apart, host: first });
    let arms = 0; const s = await serve({ presets: presetsOf({ road: A.road }), limits: { random: () => { arms++; return 0; } } });
    await s.post(CONSENT, { id: T.id });
    if (!(await until(() => A.asked >= 1 && arms >= 1, PLACE_WAIT_MS))) { await s.close(); await A.close(); return { nf: `A's ask and the engine's first arming not seen within PLACE_WAIT_MS (${PLACE_WAIT_MS / 1000} s)` }; }
    const P = A.server.address().port; await A.close();
    const B = await serviceOf({ state: 'released' }, { apart, host: second, port: P });
    if (B.refused) { await s.close(); return { nf: `B's bind refused at ${B.refused}` }; }
    const arms0 = arms;
    if (!(await until(() => arms >= arms0 + 2, PLACE_WAIT_MS))) { await s.close(); await B.close(); return { nf: `two armings after B listened not seen within PLACE_WAIT_MS (${PLACE_WAIT_MS / 1000} s)` }; }
    const door = await doorAt(P, first), state = s.state(); await s.close(); await B.close();
    return { P, door, state, B: { connected: B.connected, strangers: B.strangers, asked: B.asked }, named: strangersOf([B], [A, B]), sender: `${A.made} ${A.origin}` };
  };
  const shared = await place(HOST, HOST), own = await place(HOST, TWIN);
  for (const [what, r] of [['the shared placement', shared], ['the own placement', own]]) if (r.nf) notFormed(`r10826 control, ${what}`, r.nf);
  if (!shared.nf && !own.nf) ok(shared.B.strangers >= 1 && shared.named.some((x) => x.sender === shared.sender) && shared.door === 'connected' && own.B.connected === 0 && own.B.strangers === 0 && own.door === 'ECONNREFUSED' && own.state === 'unreached',
    `r10826 CONTROL — two stand-ins one after the other on ONE port number, the first's engine still calling: on ONE shared address the second reads the first's ask as a STRANGER, named (${shared.named.length}, its sender the first's world); each on its run's own address the first's call is REFUSED at the connection (${own.door}) and nothing reaches the second (${own.B.connected} connection(s))`, { shared, own });
}
ok(leftOpen.length === 0, 'r8667: every world ENDS its engine before the next begins (none still open when a new one starts)', leftOpen);
{ const named = strangersOf(services);   // r8715: with every world ended first, a stranger can only be an engine still calling after its world ended
  ok(named.length === 0, 'r8715: NO STRANGER — no ask signed for another world reached any stand-in (each named: its stand-in, its sender\'s world, ms since the stand-in was made) — r10826: every stand-in listens on the run\'s own loopback address, drawn from its process number p as 127.(64 + p>>16).(p>>8 & 255).(p & 255), never 127.0.0.1', named); }
for (const s of open) { try { await s.close(); } catch { } }
for (const s of services) { try { await s.close(); } catch { } }
for (const row of copiesCensus(M.files, M.dir, REPO, { minCopies: 11 })) ok(row.pass, row.name, row.detail);
console.log(fail ? `\n${fail} FAILED (${pass} passed${nfTail()})` : `\nALL PASS (${pass}${nfTail()})`);   // r10826: NOT FORMED counted here, by name
process.exit(fail ? 1 : 0);
