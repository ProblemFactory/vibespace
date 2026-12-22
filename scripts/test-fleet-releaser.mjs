#!/usr/bin/env node
// test-fleet-releaser — row B-079b, unit K4 (主开发 r6839 / r6845): THE SERVICE's SCRIPT, deploy/fleet-release/releaser.mjs,
// IN PROCESS against a STAND-IN API on the loopback (never a cluster). HEAVY by the tier rule: two servers and their sockets.
// The act goes through the script's one transport seam (here plain HTTP to the stand-in); the https options themselves (the
// mounted CA, verification on, no redirect) are pinned by test-fleet-release-rights §6 — no certificate or key in the tree.
// Every seed and key is made at run time; the clock is injected; the record, the token and the CA are in-memory files.
// §1 each platform answer: 200 (once; asked again → «released», no second act), 422, 403, 404 — the act's bytes.
// §2 a hang → «maybe»; the row's next ask sends again → 200 → «released».
// §3 the callers it did not prove: a neighbour's name under the caller's key, an unknown name, a bad shape — the SAME bytes;
//    no act; an oversized body and a trickled header cut; another method or path 404 with no body.
// §4 a flood from one source: the per-source limit; another source still answered. RED: the limit off answers the flood.
// §5 fail closed (r6845 (a), (b)): the record unreadable / paused / past its end, no platform address, the credential
//    unreadable — no act; the log's own words.
// §6 the token read fresh at each act; the log: a line for an ACT only, a COUNT a minute for the refused (r6845 (d)); no line
//    carries the token, a path, a body or a request's words.
// §8 (主开发 r7112) THE PRODUCTION TRANSPORT's OWN WORD: the script's default https transport (no seam handed) dials a closed
//    loopback port, and a port that takes the TCP connection and closes it before any secure connection: «not left» both —
//    closed, «not sent», the place given back under a ceiling of one. RED: a copy marking the connection when the socket is
//    handed out (not when the secure connection stands) keeps the place. The CA is the runtime's own public root (a real PEM).
// §9 (the check owed since the pod's quiet rule, 主开发 r7873; stand-ins only) THE QUIET ROAD, JOINED: the hub's REAL engine
//    (src/server/pod-update-engine.js; its clock, its quiet facts and its store the leg's) calls this REAL script. Quiet past the
//    deadline: ONE act, the act of a person's press. A person back during the announcement: none. Past the record's end: none, and
//    once the next activity takes the quiet wish down the page promises nothing. RED: an engine that never raises the quiet wish; one
//    whose announcement ends without looking again; a service that ignores the end (the page then still promises). It stands here, not
//    in the acceptance kit's suite (test-fleet-stage §11): that one runs child programs and holds no engine. Two more joined legs (the
//    design memo's step 7, 主开发 r15111): A PRESS WITH THE SERVICE AT ZERO is served by itself once a service stands (RED: an engine
//    that asks once), and A PRESS AFTER THE CLOSE releases nothing — nobody answers, ten minutes, no more calls; pressed again with a
//    service put back and the grant off: «closed», once (RED: an engine that asks past the ten minutes; a service that takes any
//    answer as a release; an engine that asks a refusal again).
import http from 'node:http';
import net from 'node:net';
import tls from 'node:tls';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { anchored, scratch } from './scratch.mjs';   // §113: the scratch import first (after node's own); r6930 F6: no unused binding
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const W = require(path.join(REPO, 'src/pod-release-wire.js'));
const SCRIPT_REL = 'deploy/fleet-release/releaser.mjs';
const { createReleaser } = await import(pathToFileURL(path.join(REPO, SCRIPT_REL)).href);
const SCRIPT = fs.readFileSync(path.join(REPO, SCRIPT_REL), 'utf8');
const MUT = mutantCopies('frs', REPO);
/** an ESM mutant of the script (its import.meta.url rebased to the original: it loads the tree's own wire and plan) */
const mutantScript = async (edits, tag) => { let t = SCRIPT; for (const [from, to] of edits) t = anchored(t, from, to, tag); return (await import(pathToFileURL(MUT.write(SCRIPT_REL, t, tag, { esm: true })).href)).createReleaser; };

let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof n !== 'string') throw new TypeError(`ok(cond, name): the name is a ${typeof n} — the arguments are swapped`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + JSON.stringify(e).slice(0, 400) : '')); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const listen = (srv, host = '127.0.0.1', port = 0) => new Promise((r) => srv.listen(port, host, () => r(srv.address().port)));
const closeAll = [];

// made-up names; seeds and keys made at run time; a token made at run time (never a literal)
const seed = () => crypto.randomBytes(32).toString('base64');
const SEEDS = { ada: seed(), bob: seed() };
const ROWS = Object.keys(SEEDS).map((who) => ({ who, deployment: `vibespace-${who}`, pub: W.publicOfSeed(SEEDS[who], crypto) }));
const ID = '2026-12-a';
let clock = 1_800_000_000_000;
const recordOf = (over = {}) => JSON.stringify({ v: 1, ns: 'fleet-users', id: ID, paused: false, rows: ROWS, ...over });
const TOKEN1 = ['tok', crypto.randomBytes(12).toString('hex')].join('-'), TOKEN2 = ['tok', crypto.randomBytes(12).toString('hex')].join('-');

/** THE STAND-IN API: records every request; answers from a script — a status, «hang» (never answers: the act's own limit ends
 *  it) or «hold» (answered only when the test calls api.release(status): never by a time) */
const api = { seen: [], next: [], held: [] };
api.release = (status = 200) => { const r = api.held.shift(); if (r) { r.writeHead(status, { 'Content-Type': 'application/json' }); r.end('{}'); } };
const apiSrv = http.createServer((req, res) => {
  const parts = []; req.on('data', (c) => parts.push(c));
  req.on('end', () => {
    api.seen.push({ method: req.method, url: req.url, auth: req.headers.authorization, type: req.headers['content-type'], body: Buffer.concat(parts).toString() });
    const step = api.next.length ? api.next.shift() : 200;
    if (step === 'hang') return;   // never answers: the act's own limit ends it
    if (step === 'hold') { api.held.push(res); return; }   // answered when the test releases it
    res.writeHead(step, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ kind: 'Status', message: 'a platform sentence that must never reach a pod' }));
  });
});
const API_PORT = await listen(apiSrv); closeAll.push(() => apiSrv.close()); apiSrv.unref();
/** the transport seam: plain HTTP to the stand-in, the script's own limit honoured */
const httpTransport = ({ host, port, method, path: p, headers, body, timeoutMs }) => new Promise((resolve) => {
  let connected = false, written = false, done = false;
  const end = (status) => { if (!done) { done = true; resolve({ status, left: Number.isInteger(status) || (connected && written) }); } };   // r7086 (a): its own word
  const req = http.request({ host, port, method, path: p, headers, agent: false, timeout: timeoutMs }, (res) => { const s = res.statusCode; res.resume(); res.on('end', () => end(s)); });
  req.on('socket', (sock) => sock.once('connect', () => { connected = true; }));
  req.on('finish', () => { written = true; });
  req.on('timeout', () => { req.destroy(); end(null); }); req.on('error', () => end(null)); req.end(body);
});

/** r7112: hand `transport: PRODUCTION` to run the script's OWN default transport (none handed to it) */
const PRODUCTION = Symbol('the script\'s own transport');
/** ONE service in process: its files in memory (a missing one throws), its clock injected, its log captured */
async function service({ files = {}, env = { KUBERNETES_SERVICE_HOST: '127.0.0.1', KUBERNETES_SERVICE_PORT: String(API_PORT) }, opts = {}, create = createReleaser, transport = httpTransport, at = null } = {}) {
  const fs0 = { '/etc/release-record/record.json': recordOf(), '/var/run/releaser/token': TOKEN1, '/var/run/releaser/ca.crt': 'a-ca-placeholder', ...files };
  const lines = [];
  const r = create({ env, opts: { actMs: 400, headersMs: 300, bodyMs: 300, ...opts }, readFile: async (f) => { if (fs0[f] === undefined || fs0[f] === null) throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' }); return Buffer.from(typeof fs0[f] === 'function' ? await fs0[f]() : fs0[f]); }, now: () => clock, ...(transport === PRODUCTION ? {} : { transport }), log: (l) => lines.push(l), crypto });
  const port = await (at ? listen(r.server, at.host, at.port) : listen(r.server));
  closeAll.push(() => r.server.close());
  return { r, port, fs: fs0, lines };
}
const post = (port, text, { localAddress = '127.0.0.1', method = 'POST', path: p = W.PATH, length } = {}) => new Promise((resolve) => {
  const req = http.request({ host: '127.0.0.1', port, method, path: p, localAddress, agent: false, headers: { 'Content-Type': 'application/json', 'Content-Length': length ?? Buffer.byteLength(text) } }, (res) => {
    const parts = []; res.on('data', (c) => parts.push(c)); res.on('end', () => resolve({ status: res.statusCode, text: Buffer.concat(parts).toString() }));
  });
  req.on('error', () => resolve({ status: null, text: null })); req.end(text);
});
const ask = (who, { seedOf = who, id = ID, t = clock } = {}) => W.buildRequest({ who, id, t }, SEEDS[seedOf] || seed(), crypto);
const reply = (x) => (x.text ? W.parseReply(x.text) : null);

console.log('§1 each platform answer, and the act\'s bytes');
{
  const S = await service();
  api.seen = []; api.next = [200];
  const a = await post(S.port, ask('ada'));
  const act = api.seen[0];
  ok(same(reply(a), { state: 'released' }) && api.seen.length === 1 && act.method === 'PATCH' && act.url === '/apis/apps/v1/namespaces/fleet-users/deployments/vibespace-ada' && act.type === 'application/json-patch+json' && act.auth === `Bearer ${TOKEN1}`,
    '200 → «released»: ONE PATCH of the row\'s Deployment in the record\'s namespace, a JSON Patch, the mounted token', { reply: reply(a), act: act && { ...act, auth: act.auth === `Bearer ${TOKEN1}` } });
  ok(act.body === JSON.stringify([{ op: 'test', path: '/spec/paused', value: true }, { op: 'test', path: '/spec/template/metadata/annotations/vibespace-built-for', value: ID }, { op: 'replace', path: '/spec/paused', value: false }]), 'the act\'s body: the three operations from the owner\'s record only', act.body);
  clock += 10;
  const again = await post(S.port, ask('ada'));
  ok(same(reply(again), { state: 'released' }) && api.seen.length === 1, 'asked again for the same target → «released» from the service\'s memory, NO second act');
  for (const [status, want] of [[422, { state: 'refused', code: 'not-staged' }], [403, { state: 'refused', code: 'closed' }], [404, { state: 'refused', code: 'gone' }]]) {
    const T = await service();
    api.seen = []; api.next = [status]; clock += 10;
    const x = await post(T.port, ask('bob'));
    ok(same(reply(x), want) && api.seen.length === 1 && !x.text.includes('platform sentence'), `${status} → ${want.state}/${want.code}: one act, and no word of the platform reaches the pod`, { reply: reply(x), text: x.text });
  }
}

console.log('§2 a hang, then the resend');
{
  const S = await service();
  api.seen = []; api.next = ['hang', 200]; clock += 10;
  const first = await post(S.port, ask('ada'));
  ok(same(reply(first), { state: 'maybe' }) && api.seen.length === 1, 'the platform never answers → «maybe» (it may have landed) after the act\'s own limit', reply(first));
  clock += 1000;
  const second = await post(S.port, ask('ada'));
  ok(same(reply(second), { state: 'released' }) && api.seen.length === 2, 'the row\'s next ask SENDS AGAIN → 200 → «released»', { reply: reply(second), acts: api.seen.length });
  const S2 = await service();
  api.seen = []; api.next = ['hang', 422]; clock += 10;
  await post(S2.port, ask('bob'));
  clock += 1000;
  const after = await post(S2.port, ask('bob'));
  ok(same(reply(after), { state: 'maybe' }), 'a resend after a hang answered 422 → «maybe» again, never «failed»', reply(after));
}

console.log('§3 the callers it did not prove');
{
  const S = await service();
  api.seen = []; clock += 10;
  const neighbour = await post(S.port, ask('bob', { seedOf: 'ada' }));
  const stranger = await post(S.port, W.buildRequest({ who: 'zed', id: ID, t: clock }, seed(), crypto));
  const shape = await post(S.port, JSON.stringify({ v: 1, who: 'ada', id: ID, t: clock, say: 'go', sig: 'A'.repeat(86) + '==', extra: 1 }));
  ok(neighbour.text === stranger.text && stranger.text === shape.text && same(reply(neighbour), { state: 'refused', code: 'not-known' }) && api.seen.length === 0,
    'a NEIGHBOUR\'s name under the caller\'s key, an UNKNOWN name and a bad SHAPE: the SAME bytes, refused/not-known; NO act', [neighbour.text, stranger.text, shape.text]);
  const big = await post(S.port, 'x'.repeat(W.REQUEST_MAX + 1));
  const lied = await post(S.port, 'x'.repeat(W.REQUEST_MAX + 1), { length: 10 });
  ok(big.status === null && (lied.status === null || reply(lied) !== null) && api.seen.length === 0, 'an OVERSIZED body (a stated length over 1 KiB, or a body past it) is cut: no reply, no act', { big: big.status, lied: lied.status });
  const other = await post(S.port, ask('ada'), { method: 'GET' }), elsewhere = await post(S.port, ask('ada'), { path: '/v1/health' });
  ok(other.status === 404 && other.text === '' && elsewhere.status === 404 && elsewhere.text === '', 'r6845 (c): ONE route — another method or path answers 404 with no body (no health route)');
  const trickled = await new Promise((resolve) => { const s = net.connect(S.port, '127.0.0.1', () => { s.write('POST /v1/release HTTP/1.1\r\nHost: x\r\n'); }); let closed = false; s.on('close', () => { closed = true; resolve(true); }); s.on('error', () => {}); setTimeout(() => { if (!closed) { s.destroy(); resolve(false); } }, 3000); });
  ok(trickled, 'a TRICKLED header (headers never finished) is cut by the service\'s own limit: no slow trickle holds the holder');
}

console.log('§4 a flood from one source');
{
  const S = await service({ opts: { perSource: { burst: 3, everyMs: 60000 } } });
  api.seen = []; api.next = []; clock += 10;
  const outs = [];
  for (let i = 0; i < 12; i++) outs.push(await post(S.port, W.buildRequest({ who: 'zed', id: ID, t: clock + i }, seed(), crypto)));
  const answered = outs.filter((x) => x.status === 200).length, cut = outs.filter((x) => x.status === null).length;
  const other = await post(S.port, W.buildRequest({ who: 'zed', id: ID, t: clock }, seed(), crypto), { localAddress: '127.0.0.2' });
  ok(answered === 3 && cut === 9 && other.status === 200, 'the per-source limit: 3 answered, 9 cut with no reply (the pod reads «unreached» and asks again); ANOTHER source still answered', { answered, cut, other: other.status });
  const R = await service({ opts: { perSource: { burst: 1000, everyMs: 1 } } });
  const outs2 = [];
  for (let i = 0; i < 12; i++) outs2.push(await post(R.port, W.buildRequest({ who: 'zed', id: ID, t: clock + i }, seed(), crypto)));
  ok(outs2.filter((x) => x.status === 200).length === 12, 'RED: with the limit off the same flood is answered whole (the leg above measures the limit, not the load)');
}

console.log('§5 fail closed');
{
  const cases = [
    ['the record unreadable', { files: { '/etc/release-record/record.json': null } }, { state: 'refused', code: 'paused' }, 'record unreadable'],
    ['the record empty', { files: { '/etc/release-record/record.json': '' } }, { state: 'refused', code: 'paused' }, 'record unreadable'],
    ['the record with no namespace', { files: { '/etc/release-record/record.json': JSON.stringify({ v: 1, id: ID, paused: false, rows: ROWS }) } }, { state: 'refused', code: 'paused' }, 'record unreadable'],
    ['the record paused', { files: { '/etc/release-record/record.json': recordOf({ paused: true }) } }, { state: 'refused', code: 'paused' }, 'refused a minute'],
    ['the end date passed', { files: { '/etc/release-record/record.json': recordOf({ actUntil: 1 }) } }, { state: 'refused', code: 'closed' }, 'past the end: close me'],
    ['no platform address', { env: {} }, { state: 'refused', code: 'closed' }, 'no platform address'],
    ['the credential unreadable', { files: { '/var/run/releaser/token': null } }, { state: 'refused', code: 'closed' }, 'credential unreadable'],
    ['the authority file unreadable', { files: { '/var/run/releaser/ca.crt': null } }, { state: 'refused', code: 'closed' }, 'credential unreadable'],   // r6930 F5
    ['a token no header can carry', { files: { '/var/run/releaser/token': 'tok\nsplit' } }, { state: 'refused', code: 'closed' }, 'credential unreadable'],   // r6930 F4: closed, never maybe
    ['an address that cannot be one', { env: { KUBERNETES_SERVICE_HOST: 'not an address', KUBERNETES_SERVICE_PORT: '443' } }, { state: 'refused', code: 'closed' }, 'no platform address'],   // r6930 F4
    ['an address the runtime cannot read («1.2.3»)', { env: { KUBERNETES_SERVICE_HOST: '1.2.3', KUBERNETES_SERVICE_PORT: '443' } }, { state: 'refused', code: 'closed' }, 'no platform address'],   // r7018 should: judged whole
  ];
  for (const [name, o, want, word] of cases) {
    const S = await service(o);
    api.seen = []; clock += 10;
    const x = await post(S.port, ask('ada'));
    clock += 61000;
    await post(S.port, 'x');   // a new minute: the counts of the last one are said
    ok(same(reply(x), want) && api.seen.length === 0 && S.lines.some((l) => l.includes(` ${word} `) || l.endsWith(` ${word}`)), `${name} → ${want.state}/${want.code}, NO act, and the log's own word «${word}»`, { reply: reply(x), acts: api.seen.length, lines: S.lines });
  }
  const S = await service({ env: {} });
  ok(S.r.startOk === false, 'r6845 (a): at the START, no platform address is known (the script\'s main says «no platform address» and ends)');
}

console.log('§6 the token fresh, and the log');
{
  const S = await service();
  api.seen = []; api.next = [200, 200]; clock += 10;
  await post(S.port, ask('ada'));
  S.fs['/var/run/releaser/token'] = TOKEN2; clock += 10;
  await post(S.port, ask('bob'));
  ok(api.seen.length === 2 && api.seen[0].auth === `Bearer ${TOKEN1}` && api.seen[1].auth === `Bearer ${TOKEN2}`, 'the token file READ FRESH at each act (the kubelet rotates it): the second act carries the new one');
  const before = S.lines.length;
  for (let i = 0; i < 25; i++) await post(S.port, W.buildRequest({ who: 'zed', id: ID, t: clock + i }, seed(), crypto), { localAddress: `127.0.1.${i + 1}` });
  ok(S.lines.length === before, 'r6845 (d): 25 refused callers write NO line while the minute runs (a flood never fills a disk or buries the acts)', S.lines.slice(before));
  clock += 61000;
  await post(S.port, 'x', { localAddress: '127.0.2.1' });
  const tally = S.lines.slice(before).find((l) => / refused a minute \d+$/.test(l));
  ok(!!tally && Number(tally.split(' ').pop()) >= 25, 'the next minute says them as ONE count', S.lines.slice(before));
  const acts = S.lines.filter((l) => / (released|maybe|not-staged|closed|gone|held) /.test(l));
  const leak = S.lines.filter((l) => l.includes(TOKEN1) || l.includes(TOKEN2) || l.includes('/apis/') || l.includes('"op"') || l.includes('sig') || l.includes('platform sentence'));
  ok(acts.length === 2 && acts.every((l) => /^\S+ released (ada|bob) 2026-12-a$/.test(l)) && leak.length === 0, 'ONE line an act — the time, the word, the RECORD row\'s name, the target; no line carries the token, a path, a body, a signature or a platform word', { acts, leak });
}

console.log('§7 THE FOLLOW (r6930 F3 / F5): one act in flight a row, the deadline alone, the raw bytes of a cut, the cap, a few sockets a source');
{
  /** wait until a fact holds (a hand-off, never a sleep), bounded at 3 s */
  const settleOn = async (pred) => { for (let i = 0; i < 300 && !pred(); i++) await wait(10); return pred(); };
  /** a raw socket: write `parts` (with gaps), collect every byte until the server closes it or `waitMs` passes */
  const raw = (port, parts, { gapMs = 0, waitMs = 3000, localAddress = '127.0.0.1' } = {}) => new Promise((resolve) => {
    const s = net.connect({ port, host: '127.0.0.1', localAddress }); const got = []; let closedAt = null, byUs = false; const t0 = Date.now();
    // closedAt: when the SERVER closed it; null when it stayed open until this helper gave up (its own destroy is no cut)
    s.on('data', (c) => got.push(c)); s.on('error', () => {}); s.on('close', () => { closedAt = byUs ? null : Date.now() - t0; resolve({ text: Buffer.concat(got).toString('latin1'), closedAt }); });
    s.on('connect', async () => { for (const p of parts) { if (s.destroyed) break; s.write(p); if (gapMs) await wait(gapMs); } });
    setTimeout(() => { if (!s.destroyed) { byUs = true; s.destroy(); } }, waitMs);
  });
  // one act in flight a row: two asks while the first is HELD (released by the test, never by a time) → ONE platform call
  {
    const S = await service({ opts: { actMs: 30000 } });
    api.seen = []; api.next = ['hold']; clock += 10;
    const p1 = post(S.port, ask('ada'));
    await settleOn(() => api.seen.length === 1); clock += 1;
    const second = await post(S.port, ask('ada'));
    api.release(200);
    const first = await p1;
    ok(api.seen.length === 1 && same(reply(second), { state: 'maybe' }) && same(reply(first), { state: 'released' }), 'one act IN FLIGHT a row: a second ask while the first is held makes NO second platform call and is told «maybe»; the first, released, says «released»', { calls: api.seen.length, second: reply(second), first: reply(first) });
    const noGuard = await mutantScript([["      if (inflight.has(row.who)) return reply(res, MAYBE);\n", '']], 'no in-flight guard');
    const R = await service({ opts: { actMs: 30000 }, create: noGuard });
    api.seen = []; api.next = ['hold', 'hold']; clock += 10;
    const q1 = post(R.port, ask('bob'));
    await settleOn(() => api.seen.length === 1); clock += 1;
    const q2 = post(R.port, ask('bob'));
    await settleOn(() => api.seen.length === 2);
    const calls = api.seen.length; api.release(200); api.release(200); await q1; await q2;
    ok(calls === 2, 'RED: without the in-flight guard the same two asks make TWO platform calls', calls);
  }
  // the absolute deadline of a connection, isolated from the header and body limits (set apart, long)
  {
    const S = await service({ opts: { headersMs: 8000, bodyMs: 8000, connectionMs: 700 } });
    const head = 'POST /v1/release HTTP/1.1\r\nHost: x\r\nContent-Type: application/json\r\nContent-Length: 200\r\n\r\n';
    const r1 = await raw(S.port, [head, ...Array.from({ length: 20 }, () => 'x')], { gapMs: 150, waitMs: 4000 });
    ok(r1.closedAt !== null && r1.closedAt < 2500 && r1.text === '', 'the connection\'s ABSOLUTE deadline alone cuts a body trickled byte by byte (the header and body limits set apart at 8 s): cut with no reply', r1);
    const L = await service({ opts: { headersMs: 8000, bodyMs: 8000 } });
    const r2 = await raw(L.port, [head, ...Array.from({ length: 20 }, () => 'x')], { gapMs: 150, waitMs: 2500 });
    ok(r2.closedAt === null, 'RED (the deadline left at its sum of the long limits): the same trickle is not cut within 2.5 s — the leg above measures the deadline', r2.closedAt);
  }
  // «cut with no reply», read on the RAW bytes of the socket: never the runtime's own 400 text
  {
    const S = await service();
    const head = 'POST /v1/release HTTP/1.1\r\nHost: x\r\nContent-Type: application/json\r\nContent-Length: 10\r\n\r\n';
    const r = await raw(S.port, [head + 'x'.repeat(W.REQUEST_MAX + 1)], { waitMs: 2000 });
    ok(!/HTTP\/1\.1 400|Bad Request/.test(r.text) && r.closedAt !== null, 'bytes past a stated length: the raw socket reads NO «400 Bad Request» (the runtime\'s own text) — the connection is cut', r.text.slice(0, 120));
    const over = await raw(S.port, ['POST /v1/release HTTP/1.1\r\nHost: x\r\nContent-Length: 5000\r\n\r\n' + 'x'.repeat(5000)], { waitMs: 2000 });
    ok(over.text === '' && over.closedAt !== null, 'a stated length over 1 KiB: the raw socket reads NOTHING, the connection cut', over.text.slice(0, 80));
  }
  // the red of the 1 KiB cap
  {
    const noCap = await mutantScript([
      ["    if (Number.isFinite(len) && len > W.REQUEST_MAX) { count('refused'); req.socket.destroy(); return; }\n", ''],
      ["if (size > W.REQUEST_MAX) { over = true; clearTimeout(timer); count('refused'); req.socket.destroy(); return; } ", ''],
    ], 'no 1 KiB cap');
    const R = await service({ create: noCap });
    const big = await post(R.port, 'x'.repeat(W.REQUEST_MAX + 100));
    ok(big.status === 200, 'RED: without the 1 KiB cap an oversized body is READ and answered (the real script cuts it, §3)', big.status);
  }
  // 主开发 r7086 THE LAW: a place at the ceiling is held from the decision and KEPT ONLY IF THE REQUEST LEFT — ONE finally, from the
  // transport's own word. Its red, for every exit at once: a copy whose finally keeps the place.
  {
    const keepAll = () => mutantScript([["      if (!left) P.unsent(memory, record, row, d.sentAt, d.epoch);\n", '']], 'the finally keeps every place');
    const rec2 = recordOf({ rate: { n: 2, minutes: 10 } }), rec1 = recordOf({ rate: { n: 1, minutes: 10 } });
    // the act in flight: a ceiling of two, one act held, the same pod asks again, the next pod still acts
    const S = await service({ files: { '/etc/release-record/record.json': rec2 }, opts: { actMs: 30000 } });
    api.seen = []; api.next = ['hold', 200]; clock += 10;
    const p1 = post(S.port, ask('ada'));
    await settleOn(() => api.seen.length === 1); clock += 1;
    const again = await post(S.port, ask('ada')); clock += 1;
    const next = await post(S.port, ask('bob'));
    api.release(200); await p1;
    ok(same(reply(again), { state: 'maybe' }) && same(reply(next), { state: 'released' }) && api.seen.length === 2, 'r7018 / r7086: a ceiling of two, one act held, the same pod asks again («maybe», nothing sent) — the NEXT pod still acts', { again: reply(again), next: reply(next), calls: api.seen.length });
    // a credential missing for one ask, then present: the next ask acts under a ceiling of ONE
    const C = await service({ files: { '/etc/release-record/record.json': rec1, '/var/run/releaser/token': null } });
    api.seen = []; api.next = [200]; clock += 10;
    const miss = await post(C.port, ask('ada'));
    C.fs['/var/run/releaser/token'] = TOKEN1; clock += 1;
    const back = await post(C.port, ask('bob'));
    ok(same(reply(miss), { state: 'refused', code: 'closed' }) && same(reply(back), { state: 'released' }) && api.seen.length === 1, 'r7018 / r7086: a credential missing for one ask (closed, nothing sent), then present — the next ask acts under a ceiling of ONE', { miss: reply(miss), back: reply(back) });
    // r7086 (a): a transport that reports «refused BEFORE the connection» (nothing left) under a ceiling of one: the next row acts
    let firstRefused = true;
    const refusing = async (o) => { if (firstRefused) { firstRefused = false; return { status: null, left: false }; } return httpTransport(o); };
    const F = await service({ files: { '/etc/release-record/record.json': rec1 }, transport: refusing });
    api.seen = []; api.next = [200]; clock += 10;
    const notLeft = await post(F.port, ask('ada')); clock += 1;
    const after = await post(F.port, ask('bob'));
    clock += 61000; await post(F.port, 'x');
    ok(same(reply(notLeft), { state: 'refused', code: 'closed' }) && same(reply(after), { state: 'released' }) && api.seen.length === 1 && F.lines.some((l) => / not sent 1$/.test(l)),
      'r7086 (a)–(c): a request REFUSED BEFORE THE CONNECTION is answered closed (as a send that could not be made), counted «not sent», marks nothing unknown — and under a ceiling of one the next row acts', { notLeft: reply(notLeft), after: reply(after), lines: F.lines });
    // the opposite control: SENT and its answer LOST stays counted (a broken link never releases a whole cluster)
    let firstLost = true;
    const losing = async (o) => { if (firstLost) { firstLost = false; await httpTransport(o); return { status: null, left: true }; } return httpTransport(o); };
    const G = await service({ files: { '/etc/release-record/record.json': rec1 }, transport: losing });
    api.seen = []; api.next = [200, 200]; clock += 10;
    const lost = await post(G.port, ask('ada')); clock += 1;
    const heldNext = await post(G.port, ask('bob'));
    ok(same(reply(lost), { state: 'maybe' }) && same(reply(heldNext), { state: 'held' }), 'r7086 (a), the opposite control: a request that LEFT and whose answer was lost stays counted — «maybe», and the next row is «held» under a ceiling of one', { lost: reply(lost), next: reply(heldNext) });
    // the reds
    const KA = await keepAll();
    let firstRefused2 = true;
    const refusing2 = async (o) => { if (firstRefused2) { firstRefused2 = false; return { status: null, left: false }; } return httpTransport(o); };
    const KR = await service({ files: { '/etc/release-record/record.json': rec1 }, transport: refusing2, create: KA });
    api.seen = []; api.next = [200]; clock += 10;
    await post(KR.port, ask('ada')); clock += 1;
    const keptHeld = await post(KR.port, ask('bob'));
    const KC = await service({ files: { '/etc/release-record/record.json': rec1, '/var/run/releaser/token': null }, create: KA });
    clock += 10; await post(KC.port, ask('ada')); KC.fs['/var/run/releaser/token'] = TOKEN1; clock += 1;
    const keptHeldC = await post(KC.port, ask('bob'));
    ok(same(reply(keptHeld), { state: 'held' }) && same(reply(keptHeldC), { state: 'held' }), 'RED (r7086): a copy whose ONE finally keeps the place — a request refused before the connection, and a missing credential, each leave the next pod «held» with nothing on the wire', { refused: reply(keptHeld), credential: reply(keptHeldC) });
    const anyNull = await mutantScript([["      left = !!out && out.left === true;\n", "      left = !!out && Number.isInteger(out.status);\n"]], 'any null gives the place back');
    let firstLost2 = true;
    const losing2 = async (o) => { if (firstLost2) { firstLost2 = false; await httpTransport(o); return { status: null, left: true }; } return httpTransport(o); };
    const AN = await service({ files: { '/etc/release-record/record.json': rec1 }, transport: losing2, create: anyNull });
    api.seen = []; api.next = [200, 200]; clock += 10;
    await post(AN.port, ask('ada')); clock += 1;
    const releasedWrongly = await post(AN.port, ask('bob'));
    ok(same(reply(releasedWrongly), { state: 'released' }), 'RED (the opposite control\'s): a copy that gives the place back on ANY null lets a lost answer free the place — the next row acts while the first may be landing', reply(releasedWrongly));
  }
  // r7086 (d): THE ROW IS IN FLIGHT BEFORE THE CREDENTIAL's READ — a stall placed in that read; two asks of one pod; one call
  {
    let releaseRead = null;
    const stalled = () => new Promise((r) => { releaseRead = () => r(TOKEN1); });
    const S = await service({ files: { '/var/run/releaser/token': stalled }, opts: { actMs: 30000 } });
    api.seen = []; api.next = [200]; clock += 10;
    const p1 = post(S.port, ask('ada'));
    await settleOn(() => typeof releaseRead === 'function'); clock += 1;
    const second = await post(S.port, ask('ada'));
    releaseRead();
    const first = await p1;
    ok(same(reply(second), { state: 'maybe' }) && same(reply(first), { state: 'released' }) && api.seen.length === 1, 'r7086 (d): with the credential\'s read STALLED, a second ask of the same pod is told «maybe» and sends nothing — ONE platform call', { second: reply(second), calls: api.seen.length });
    const late = await mutantScript([
      ["      inflight.add(row.who); mine = true;   // (d): the row is IN FLIGHT before any wait (the credential's read included)\n", ''],
      ["      const act = P.actOf(record, row);\n", "      inflight.add(row.who); mine = true;\n      const act = P.actOf(record, row);\n"],
    ], 'the row in flight only after the credential read');
    let releaseRead2 = null, stalls = 0;
    const stalled2 = () => new Promise((r) => { stalls += 1; const prev = releaseRead2; releaseRead2 = () => { if (prev) prev(); r(TOKEN1); }; });
    const L = await service({ files: { '/var/run/releaser/token': stalled2 }, opts: { actMs: 30000 }, create: late });
    api.seen = []; api.next = [200, 200]; clock += 10;
    const l1 = post(L.port, ask('bob'));
    await settleOn(() => typeof releaseRead2 === 'function'); clock += 1;
    const l2 = post(L.port, ask('bob'));
    await settleOn(() => stalls === 2); releaseRead2(); await l1; await l2;   // both asks inside the read: a fact, never a time
    ok(api.seen.length === 2, 'RED (the release\'s order): a row marked in flight only after the credential\'s read lets both asks pass the read and BOTH send', api.seen.length);
  }
  // r6930 F6: «past the end» only when the reply IS closed; «released again» is its own word, never a refusal
  {
    const S = await service({ files: { '/etc/release-record/record.json': recordOf({ paused: true, actUntil: 1 }) } });
    clock += 10;
    const paused = await post(S.port, ask('ada'));
    const T = await service();
    api.seen = []; api.next = [200]; clock += 10;
    await post(T.port, ask('bob')); clock += 1;
    const again = await post(T.port, ask('bob'));
    clock += 61000;
    await post(S.port, 'x'); await post(T.port, 'x');
    ok(same(reply(paused), { state: 'refused', code: 'paused' }) && !S.lines.some((l) => l.includes('past the end')) && same(reply(again), { state: 'released' }) && T.lines.some((l) => / released again 1$/.test(l)),
      'r6930 F6: a PAUSED reply past the end counts no «past the end» line; a «released» answered again from memory is counted as «released again», never as refused', { s: S.lines, t: T.lines });
  }
  // r7086's small item: «past the end» IS counted when the reply is closed by it
  {
    const S = await service({ files: { '/etc/release-record/record.json': recordOf({ actUntil: 1 }) } });
    clock += 10; const closed = await post(S.port, ask('ada'));
    clock += 61000; await post(S.port, 'x');
    ok(same(reply(closed), { state: 'refused', code: 'closed' }) && S.lines.some((l) => / past the end: close me 1$/.test(l)), 'r7086: a reply CLOSED by the end date counts «past the end: close me» (its line in the next minute)', S.lines);
  }
  // r6930 F3: a few open connections a source, the server's own bound beside it
  {
    const S = await service({ opts: { headersMs: 4000, bodyMs: 4000, connectionMs: 6000, perSourceSockets: 4 } });
    const part = 'POST /v1/release HTTP/1.1\r\nHost: x\r\n';
    const six = Array.from({ length: 6 }, () => raw(S.port, [part], { waitMs: 600 }));
    const outs = await Promise.all(six);
    const cutEarly = outs.filter((x) => x.closedAt !== null && x.closedAt < 500).length;
    const other = await raw(S.port, [part], { waitMs: 400, localAddress: '127.0.0.3' });
    ok(cutEarly === 2 && other.closedAt === null && S.r.server.maxConnections === 64, 'r6930 F3: one source holds at most 4 open connections (the fifth and sixth are cut at once); another source is still taken; the server\'s own bound is 64', { cutEarly, other: other.closedAt, max: S.r.server.maxConnections });
  }
}

console.log('§8 THE PRODUCTION TRANSPORT\'s OWN WORD (主开发 r7112): the script\'s default https transport at the loopback');
{
  // a port that answers nothing: listened on, then closed (the runtime refuses a connection to it)
  const closedPort = await (async () => { const s0 = net.createServer(); const p0 = await listen(s0); await new Promise((r) => s0.close(r)); return p0; })();
  // a port that takes the TCP connection and closes it before any secure connection stands — it counts what dialled it
  let dialled = 0;
  const tcpOnly = net.createServer((sock) => { dialled++; sock.destroy(); });
  const TCP_PORT = await listen(tcpOnly); closeAll.push(() => tcpOnly.close()); tcpOnly.unref();
  const ROOT = tls.rootCertificates[0];   // the runtime's own public root, a real PEM: no bad authority file can stand in for the refusal
  const rec1 = recordOf({ rate: { n: 1, minutes: 10 } });
  /** two asks under a ceiling of one through ONE service on the script's own transport (or a copy's); the minute's counts */
  const twoAsks = async (port, create = createReleaser) => {
    const S = await service({ files: { '/etc/release-record/record.json': rec1, '/var/run/releaser/ca.crt': ROOT }, env: { KUBERNETES_SERVICE_HOST: '127.0.0.1', KUBERNETES_SERVICE_PORT: String(port) }, transport: PRODUCTION, create });
    clock += 10; const first = await post(S.port, ask('ada')); clock += 1;
    const second = await post(S.port, ask('bob'));
    clock += 61000; await post(S.port, 'x');
    return { first: reply(first), second: reply(second), lines: S.lines };
  };
  const CLOSED = { state: 'refused', code: 'closed' };
  const refused = await twoAsks(closedPort);
  ok(same(refused.first, CLOSED) && same(refused.second, CLOSED) && refused.lines.some((l) => / not sent 2$/.test(l)),
    'r7112: the PRODUCTION transport at a CLOSED loopback port says «not left» — closed, counted «not sent», nothing unknown; under a ceiling of one the next row is TRIED too (never «held»)', refused);
  dialled = 0;
  const reset = await twoAsks(TCP_PORT);
  ok(dialled === 2 && same(reset.first, CLOSED) && same(reset.second, CLOSED) && reset.lines.some((l) => / not sent 2$/.test(l)),
    'r7112: the PRODUCTION transport DIALS (the stand-in counted both asks) a port that closes before any secure connection stands — «not left», the place given back', { dialled, reset });
  // THE RED: the mark set when the socket is handed out, not when the secure connection stands (the word read from that mark)
  const socketMark = await mutantScript([
    ["    req.on('socket', (sock) => { sock.once('secureConnect', () => { connected = true; }); });\n", "    req.on('socket', () => { connected = true; });\n"],
    ['left: Number.isInteger(status) || (connected && written) })', 'left: Number.isInteger(status) || connected })'],
  ], 'the mark at the socket, not the secure connection');
  const kept = await twoAsks(closedPort, socketMark);
  ok(same(kept.first, { state: 'maybe' }) && same(kept.second, { state: 'held' }),
    'RED (r7112): a copy marking the connection when the socket is handed out, not when the secure connection stands — the closed port reads «maybe» and keeps the place: the next row «held»', kept);
  // A MEASURE, not a leg: the secure-connection mark ALONE dropped (the word read from the write's finish only)
  const writeOnly = await mutantScript([['left: Number.isInteger(status) || (connected && written) })', 'left: Number.isInteger(status) || written })']], 'the write alone');
  const m1 = await twoAsks(closedPort, writeOnly), m2 = await twoAsks(TCP_PORT, writeOnly);
  console.log(`  · measure (not a leg): the secure-connection mark alone dropped — closed port: ${JSON.stringify([m1.first, m1.second])}; closed before TLS: ${JSON.stringify([m2.first, m2.second])}`);
}

console.log('§9 THE QUIET ROAD, JOINED (主开发 r7873, the check owed since the pod\'s quiet rule): the hub\'s real engine to this real script');
{
  const express = require('express');
  const POD = require(path.join(REPO, 'src/pod-update-model.js'));
  const OPEN = require(path.join(REPO, 'src/fleet-open-plan.js'));   // the owner's own builders of the target and of the record's limits
  const ENG_REL = 'src/server/pod-update-engine.js';
  const ENG = require(path.join(REPO, ENG_REL)), ENG_SRC = fs.readFileSync(path.join(REPO, ENG_REL), 'utf8');
  const ROOT = scratch('frs-pods'), FAR = 600000, HOUR = 3600000;
  const HELD = Object.fromEntries(POD.QUIET_FACTS.map((k) => [k, true]));
  /** wait until a fact holds (never a verdict on time: every leg below judges what was sent, and in what order) */
  const until = async (pred, ms = 15000) => { for (const t0 = Date.now(); Date.now() - t0 < ms;) { if (pred()) return true; await wait(5); } return !!pred(); };
  /** ONE OPENING, as the owner's commands build it from the clock: the target, `days` ahead, and the record's end, `endDays` past it */
  const opening = (days, endDays) => {
    clock = Math.ceil(clock / 1000) * 1000;
    const tg = OPEN.targetFrom({ id: ID, days, reasonText: JSON.stringify({ en: 'An update.' }), now: clock });
    const lim = tg.ok ? OPEN.limitsOf({ ceiling: '5/5', endDays: String(endDays), deadline: tg.target.deadline }) : tg;
    if (!lim.ok) throw new Error(`§9: the opening was not formed — ${lim.why}`);
    return { target: tg.target, actUntil: lim.actUntil, record: recordOf({ rate: lim.rate, actUntil: lim.actUntil }) };
  };
  let made = 0;
  /** one service of this script on an opening's record, its limits FAR away; `at`: at that address */
  const stands = (op, create, at = null) => service({ files: { '/etc/release-record/record.json': op.record }, opts: { actMs: 30000, headersMs: 30000, bodyMs: 30000 }, create, at });
  /** ONE POD: the hub's real engine (its clock, its quiet facts and its store the leg's) on the road to ONE service of this script.
   *  The coarse look stands FAR away, so every look is one the leg makes or the announcement's own end.
   *  `at`: the road leads to that address, where no service stands yet ((d), (e)); without it the pod's own service stands from the start */
  async function pod(who, op, { mod = ENG, create = createReleaser, onAnnounced = null, at = null, retryMs = FAR } = {}) {
    const S = at ? { lines: [], port: at.port } : await stands(op, create);
    const p = { S, facts: { look: HELD, stamps: { person: 0, terminal: 0 } }, looks: 0, pushes: [], announced: null, disk: null };
    const dataDir = path.join(ROOT, `pod-${++made}`); fs.mkdirSync(dataDir, { recursive: true });
    let produce = null;
    const writer = { dirty: (f, o) => { produce = o.produce; }, durable: (f, { answer }) => { p.disk = produce(); answer(true); return Promise.resolve(); } };
    const app = express(); app.use(express.json());
    p.eng = mod.create({ app, dataDir, writer, now: () => clock, upAt: clock - 3 * HOUR, appVersion: '2.400.0', log: { log() {}, warn() {}, error() {} },
      env: { VIBESPACE_INSTANCE_NAME: who, VIBESPACE_POD_GENERATION: '2026-11-z' }, readStamp: () => Promise.resolve({ version: '9.9.8' }),
      presets: { fleet: () => ({ podUpdate: op.target, podStaged: ID, podRelease: { url: `http://${at ? at.host : '127.0.0.1'}:${S.port}`, key: SEEDS[who] } }), onChange: () => {} },
      quietSource: () => { p.looks++; return p.facts; }, quietLimits: { tickMs: FAR, announceMs: 40 }, callLimits: { timeoutMs: 30000, retryMs, jitterMs: 0 },
      // the first announcement: what the page then says, the looks so far, and the leg's own act IN THE SAME TURN (before its end can come)
      broadcast: (m) => { p.pushes.push(m); if (m.state === 'announced' && !p.announced) { p.announced = { looks: p.looks, byItself: m.quietRoad.byItself }; if (onAnnounced) onAnnounced(p); } } });
    const srv = http.createServer(app), appPort = await listen(srv);
    closeAll.push(() => { p.eng.stop(); srv.close(); });
    await p.eng.ready;
    p.firstAt = clock;   // the notice first shown (the engine stamps it as its store reads)
    p.view = () => p.eng.view();
    p.call = () => { const r = p.view().release; return r ? r.state + (r.code ? `/${r.code}` : '') : null; };
    p.wish = () => { const f = p.disk ? JSON.parse(p.disk) : null; return f && f.wish ? f.wish.by : null; };
    /** a wish was EVER raised: the engine lands its record durably for a wish alone, up or down. A leg that says «no wish» after a
     *  withdraw reads this, never the wish that stands — that press takes any wish back */
    p.landed = () => p.disk !== null;
    /** the engine says «asking» BEFORE a call leaves: none said ⇒ nothing left */
    p.asked = () => p.pushes.some((m) => m.release && m.release.state === 'asking');
    /** the call's states as the page was told them, one for each change: every call says «asking» first */
    p.told = () => p.pushes.map((m) => (m.release ? m.release.state + (m.release.code ? `/${m.release.code}` : '') : null)).filter(Boolean).filter((s, i, all) => s !== all[i - 1]);
    p.calls = () => p.told().filter((s) => s === 'asking').length;
    p.press = (door) => new Promise((resolve) => {
      const body = JSON.stringify({ id: ID });
      const req = http.request({ host: '127.0.0.1', port: appPort, method: 'POST', path: `/api/pod-update/${door}`, agent: false, headers: { 'sec-fetch-site': 'same-origin', 'content-type': 'application/json', 'content-length': Buffer.byteLength(body) } }, (res) => { res.resume(); res.on('end', () => resolve(res.statusCode)); });
      req.on('error', () => resolve(null)); req.end(body);
    });
    /** past the road's opening: one look and one settle by hand (the look that finds it by itself is test-pod-update-quiet ④b's) */
    p.openRoad = () => { clock = POD.roadOpenAt(op.target, { targetId: ID, at: p.firstAt }) + 1000; p.eng.lookNow(); p.eng.settle(); };
    /** the announcement's end has judged, and everything it started is over: its look was counted, and a press that has nothing to take
     *  back was answered BEHIND it (the engine takes its acts one at a time) */
    p.endJudged = async () => (await until(() => p.announced && p.looks > p.announced.looks)) && (await p.press('withdraw')) === 200;
    return p;
  }
  const acts = (p) => p.S.lines.filter((l) => / (released|maybe|not-staged|closed|gone|held) /.test(l)).map((l) => l.slice(l.indexOf(' ') + 1));
  const facts = (p, more = {}) => ({ sent: api.seen.length, asked: p.asked(), call: p.call(), wish: p.wish(), landed: p.landed(), announced: p.announced, state: `${p.view().state}/${p.view().variant}`, road: p.view().quietRoad, lines: p.S.lines, ...more });
  const shown = (list) => list.map(({ auth, ...rest }) => ({ ...rest, token: auth === `Bearer ${TOKEN1}` }));   // a failing leg never prints the token
  const PERSON_BACK = (p) => { p.facts = { look: HELD, stamps: { person: clock, terminal: 0 } }; };

  // (a) QUIET PAST THE DEADLINE: one act, the act of a person's press
  {
    const op = opening(14, 7);   // the first update's own numbers for the end (the owner's: 7 days)
    api.seen = []; api.next = [];
    const B = await pod('bob', op); await B.press('consent'); await until(() => B.call() === 'released');
    const byNeighbour = api.seen.slice(); api.seen = [];
    const P = await pod('ada', op); await P.press('consent'); await until(() => P.call() === 'released');
    const byPress = api.seen.slice(); api.seen = [];
    const Q = await pod('ada', op); Q.openRoad(); const past = clock > Date.parse(op.target.deadline); await until(() => Q.call() === 'released');
    const byQuiet = api.seen.slice();
    ok(past && P.wish() === 'person' && byPress.length === 1 && Q.announced && Q.wish() === 'quiet' && byQuiet.length === 1 && same(byQuiet[0], byPress[0]) && same(acts(Q), [`released ada ${ID}`]) && same(acts(P), acts(Q)),
      'a QUIET pod past the deadline: announced, then ONE act reaches the platform — its method, path, type, token and body those of a person\'s press on the same pod — and the service logs «released», the same line', { past, ...facts(Q), quiet: shown(byQuiet), press: shown(byPress) });
    ok(byNeighbour.length === 1 && !same(byNeighbour[0], byPress[0]), 'RED (the comparison): a press on ANOTHER pod is another act — the equality above can fail', { neighbour: shown(byNeighbour), press: shown(byPress) });
    const never = MUT.load(ENG_REL, anchored(ENG_SRC, "      if (!(await land({ ...base, wish: { by: 'quiet', at: now() } }))) { settle(); return; }\n", '      { settle(); return; }\n', '§9 the quiet wish'), 'no quiet wish');
    const op2 = opening(14, 7);
    api.seen = [];
    const R = await pod('ada', op2, { mod: never }); R.openRoad();
    const judged = await R.endJudged();
    ok(judged && !R.asked() && !R.landed() && api.seen.length === 0 && acts(R).length === 0, 'RED: a copy of the engine that never raises the quiet wish — the announcement ran to its end and NOTHING was sent', facts(R, { judged }));
  }

  // (b) A PERSON BACK DURING THE ANNOUNCEMENT: no act. Two guards hold it: any look cancels the announcement (test-pod-update-quiet ②),
  // and its END looks again, live. The coarse look is far away here, so the end's own look stands ALONE — its red drops exactly that
  for (const [label, mod] of [['the engine', ENG], ['RED', MUT.load(ENG_REL, anchored(ENG_SRC, "      if (stopped || !t || t.id !== targetId) { settle(); return; }\n      lookNow();\n", "      if (stopped || !t || t.id !== targetId) { settle(); return; }\n", '§9 the look at the announcement\'s end'), 'no look at the end')]]) {
    const op = opening(14, 7);
    api.seen = []; api.next = [];
    const p = await pod('ada', op, { mod, onAnnounced: PERSON_BACK }); p.openRoad();
    if (label === 'RED') {
      await until(() => p.call() === 'released');
      ok(!!p.announced && p.looks === p.announced.looks && api.seen.length === 1 && same(acts(p), [`released ada ${ID}`]), 'RED: a copy whose announcement ends WITHOUT looking again — the pod is released with the person back', facts(p));
    } else {
      const judged = await p.endJudged();
      ok(judged && !p.asked() && !p.landed() && api.seen.length === 0 && acts(p).length === 0 && p.view().state === 'overdue' && p.view().quietRoad.why === 'person', 'a person BACK during the announcement: its end looks again and stops — no wish, no call, no act; the page says who used it is why', facts(p, { judged }));
    }
  }

  // (c) PAST THE RECORD's END: the service releases nothing. The acceptance kit's own numbers (accept.mjs: a deadline of 1 day, an end 1 day
  // past it): the road opens 48 hours after a notice that itself comes after the stage, so the end is always first — the kit cannot
  // show the quiet road on a real cluster (in one run). THE PAGE LEARNS THE END FROM THE SERVICE's ANSWER ONLY: until then it holds its
  // own (7 days). While the refused wish stands the strip says the service's «no»; the next activity takes that wish down, and what the
  // page then promises is judged — after the same steps in both legs, the service's answer the one difference
  for (const [label, create] of [['the service', createReleaser], ['RED', await mutantScript([['    const record = rec.record;\n', '    const record = { ...rec.record, actUntil: null };\n']], 'the end ignored')]]) {
    const op = opening(1, 1);
    clock += 60000;   // the pod shows its notice a minute after the stage
    api.seen = []; api.next = [];
    const p = await pod('ada', op, { create }); p.openRoad();
    const past = clock > op.actUntil;
    if (label === 'RED') {
      await until(() => p.call() === 'released');
      ok(past && !!p.announced && api.seen.length === 1 && same(acts(p), [`released ada ${ID}`]), 'RED: a copy of the service that ignores the record\'s end releases the pod past it', facts(p, { past }));
      PERSON_BACK(p); p.eng.lookNow(); p.eng.settle();
      const after = await p.press('withdraw'), v = p.view();   // a released wish stands through an activity: the press takes it down
      ok(after === 200 && v.state === 'overdue' && v.variant === null && v.quietRoad.byItself === true, 'RED (the page): no «closed» was said — after the same activity the page still promises «by itself»', { after, v });
    } else {
      await until(() => p.call() === 'refused/closed');
      const answered = p.call();
      PERSON_BACK(p); p.eng.lookNow(); p.eng.settle();   // the next activity takes the quiet wish down BY ITSELF …
      const down = await until(() => p.view().state === 'overdue');
      const after = await p.press('withdraw'), v = p.view();   // … and the press, answered behind that act, has nothing to take back
      clock += 61000; await post(p.S.port, 'x');
      ok(past && !!p.announced && answered === 'refused/closed' && api.seen.length === 0 && acts(p).length === 0 && p.S.lines.some((l) => / past the end: close me 1$/.test(l)), 'PAST THE RECORD\'s END (the kit\'s own numbers): the quiet pod asks, is told «closed», and no act reaches the platform; the service counts «past the end: close me»', facts(p, { past, answered }));
      ok(!!p.announced && p.announced.byItself === true && down && after === 200 && v.state === 'overdue' && v.variant === 'ended' && v.quietRoad.byItself === false, 'the page promised «by itself» as it announced (it holds its own end, the deadline + 7 days); the next activity takes the refused wish down, and the page promises it no more: the administrator\'s hand', { down, after, announced: p.announced, v });
    }
  }

  // (d) and (e): A PRESS WHILE NO SERVICE STANDS (the design memo's step 7; 主开发 r15111). The road's address answers nobody, as a
  // service at zero: the port is held on 127.0.0.1 so no other program takes it, and the road leads to another loopback address, where
  // a service comes to stand later. NOTHING HERE JUDGES A TIME: the engine asks again every RETRY ms, and timers of one length end in the
  // order they were armed, so a timer armed after another has ended only when that one ended too
  const RETRY = 25;
  const ENG_RETRY = "    if (state === 'held' || state === 'unreached') arm('retry', targetId,";
  const nobody = async () => {
    const hold = net.createServer(), at = { host: '127.0.0.9', port: await listen(hold) };
    closeAll.push(() => hold.close());
    const word = await new Promise((resolve) => { const c = net.connect(at.port, at.host); c.on('connect', () => { c.destroy(); resolve('connected'); }); c.on('error', (e) => resolve(e.code)); });
    return { ...at, word };
  };
  /** every call this pod had waiting has left: an equal wait, begun after its own */
  const waitedOut = () => wait(RETRY);

  // (d) THEN THE SERVICE STANDS AGAIN: the same press is served, by no hand. The RED copy's pod pressed FIRST, on the same road
  {
    const op = opening(14, 7), at = await nobody();
    api.seen = []; api.next = [];
    const once = MUT.load(ENG_REL, anchored(ENG_SRC, ENG_RETRY, "    if (state === 'held') arm('retry', targetId,", '§9 the call again'), 'not reached is not asked again');
    const R = await pod('bob', op, { mod: once, at, retryMs: RETRY });
    const rPress = await R.press('consent'); await until(() => R.call() === 'unreached');
    const P = await pod('ada', op, { at, retryMs: RETRY });
    const press = await P.press('consent'); await until(() => P.calls() >= 3 && P.call() === 'unreached');
    const zero = { told: P.told().slice(0, 4), sent: api.seen.length, wish: P.wish(), state: P.view().state };
    ok(at.word === 'ECONNREFUSED' && press === 200 && P.calls() >= 3 && same(zero, { told: ['asking', 'unreached', 'asking', 'unreached'], sent: 0, wish: 'person', state: 'waiting' }), 'a press with the service at ZERO: the page is told the service did not answer, and the pod asks again and again', { word: at.word, press, zero });
    const S = await stands(op, createReleaser, at);
    await until(() => P.call() === 'released');
    ok(P.call() === 'released' && P.wish() === 'person' && api.seen.length === 1 && api.seen[0].url.endsWith('/vibespace-ada') && same(acts({ S }), [`released ada ${ID}`]), 'the service stands again: the SAME press is served, no second press — one act reaches the platform, the service logs one «released»', { told: P.told(), sent: shown(api.seen), lines: S.lines });
    ok(rPress === 200 && R.wish() === 'person' && same(R.told(), ['asking', 'unreached']), 'RED: a copy of the engine that asks once and never again when nobody answered — the service stands, its pod, pressed before the other, is left waiting', { told: R.told(), lines: S.lines });
  }

  // (e) AFTER THE OWNER's CLOSE (close.mjs: the service to zero, then the grant deleted). A press finds nobody; its ten minutes over, the
  // page says so and the pod asks no more. Then a service put back by hand, with no new opening: the platform refuses its act (403)
  for (const [label, mod, create] of [
    ['the close', ENG, createReleaser],
    ['RED (the service)', ENG, await mutantScript([['P.afterAnswer(memory, record, row, status, now()', 'P.afterAnswer(memory, record, row, 200, now()']], 'any answer is a release')],
    ['RED (the engine)', MUT.load(ENG_REL, anchored(ENG_SRC, ENG_RETRY, "    if (state === 'held' || state === 'unreached' || state === 'refused') arm('retry', targetId,", '§9 a refusal asked again'), 'a refusal is asked again'), createReleaser],
    ['RED (ten minutes)', MUT.load(ENG_REL, anchored(ENG_SRC, "    if (g === 'late') { release = { targetId, state: 'late', at: now() }; push(); return; }\n    if (g !== true) { settle(); return; }\n", '', '§9 the ten minutes'), 'no end to the asking'), createReleaser],
  ]) {
    const op = opening(14, 7), at = await nobody();
    api.seen = []; api.next = [403];   // the grant is off for the act a press sends; an act after it would land
    const p = await pod('ada', op, { mod, at, retryMs: RETRY });
    const first = await p.press('consent'); await until(() => p.calls() >= 2 && p.call() === 'unreached');
    clock += POD.GO_MS;
    if (label === 'RED (ten minutes)') {
      p.S = await stands(op, create, at); await until(() => acts(p).length > 0);
      ok(api.seen.length === 1 && same(acts(p), [`closed ada ${ID}`]) && !p.told().includes('late'), 'RED: a copy of the engine without the ten minutes\' end — the pod asks on, and a service put back is sent the act of an old press by itself', facts(p));
      continue;
    }
    await until(() => p.call() === 'late');
    const late = p.call(), calls = p.calls();
    p.S = await stands(op, create, at); await waitedOut();
    const alone = { calls: p.calls() - calls, sent: api.seen.length, state: p.call() };
    const again = await p.press('consent'); await until(() => /^(refused|released)/.test(p.call() || ''));
    const answered = p.call(), told = p.told().slice(-2);
    await waitedOut();
    const asks = p.calls() - calls;   // the press's own call, and any the pod made by itself after the answer
    clock += 1000;
    if (label === 'RED (the engine)') {
      await until(() => p.call() === 'released');
      ok(answered === 'refused/closed' && asks >= 2 && api.seen.length === 2 && same(acts(p), [`closed ada ${ID}`, `released ada ${ID}`]), 'RED: a copy of the engine that asks again after a refusal — within the wait that judges it, and once the grant is back the pod is released by a press that was already told «no»', facts(p, { answered, asks }));
      continue;
    }
    await waitedOut();   // and no later one, a second on
    if (label === 'RED (the service)') ok(answered === 'released' && api.seen.length === 1 && same(acts(p), [`released ada ${ID}`]), 'RED: a copy of the service that takes any answer as a release — the platform said no, and the page says the restart is on its way', facts(p));
    else {
      ok(at.word === 'ECONNREFUSED' && first === 200 && late === 'late' && same(alone, { calls: 0, sent: 0, state: 'late' }), 'a press AFTER THE CLOSE: nobody answers, and ten minutes later the page says so; the pod asks no more, not even when a service stands there again', { word: at.word, first, late, alone });
      const v = p.view();
      ok(again === 200 && same(told, ['asking', 'refused/closed']) && asks === 1 && p.calls() === calls + 1 && api.seen.length === 1 && same(acts(p), [`closed ada ${ID}`]) && v.state === 'waiting' && p.wish() === 'person', 'pressed again, with the service put back and no new opening: the platform refuses the act, the page is told «closed», and nothing is asked again', facts(p, { again, asks, calls: p.calls() - calls, told, toldAll: p.told() }));
    }
  }
}

for (const c of closeAll) { try { c(); } catch { /* closed */ } }
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
