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
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { anchored } from './scratch.mjs';   // §113: the scratch import first (after node's own); r6930 F6: no unused binding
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
const listen = (srv, host = '127.0.0.1') => new Promise((r) => srv.listen(0, host, () => r(srv.address().port)));
const closeAll = [];

// made-up names; seeds and keys made at run time; a token made at run time (never a literal)
const seed = () => crypto.randomBytes(32).toString('base64');
const SEEDS = { ada: seed(), bob: seed() };
const ROWS = Object.keys(SEEDS).map((who) => ({ who, deployment: `vibespace-${who}`, pub: W.publicOfSeed(SEEDS[who], crypto) }));
const ID = '2026-12-a';
let clock = 1_800_000_000_000;
const recordOf = (over = {}) => JSON.stringify({ v: 1, ns: 'fleet-users', id: ID, paused: false, rows: ROWS, ...over });
const TOKEN1 = ['tok', crypto.randomBytes(12).toString('hex')].join('-'), TOKEN2 = ['tok', crypto.randomBytes(12).toString('hex')].join('-');

/** THE STAND-IN API: records every request; answers from a script — a status, or «hang» (never answers) */
const api = { seen: [], next: [] };
const apiSrv = http.createServer((req, res) => {
  const parts = []; req.on('data', (c) => parts.push(c));
  req.on('end', () => {
    api.seen.push({ method: req.method, url: req.url, auth: req.headers.authorization, type: req.headers['content-type'], body: Buffer.concat(parts).toString() });
    const step = api.next.length ? api.next.shift() : 200;
    if (step === 'hang') return;   // never answers: the act's own limit ends it
    res.writeHead(step, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ kind: 'Status', message: 'a platform sentence that must never reach a pod' }));
  });
});
const API_PORT = await listen(apiSrv); closeAll.push(() => apiSrv.close()); apiSrv.unref();
/** the transport seam: plain HTTP to the stand-in, the script's own limit honoured */
const httpTransport = ({ host, port, method, path: p, headers, body, timeoutMs }) => new Promise((resolve) => {
  const req = http.request({ host, port, method, path: p, headers, agent: false, timeout: timeoutMs }, (res) => { const s = res.statusCode; res.resume(); res.on('end', () => resolve(s)); });
  req.on('timeout', () => { req.destroy(); resolve(null); }); req.on('error', () => resolve(null)); req.end(body);
});

/** ONE service in process: its files in memory (a missing one throws), its clock injected, its log captured */
async function service({ files = {}, env = { KUBERNETES_SERVICE_HOST: '127.0.0.1', KUBERNETES_SERVICE_PORT: String(API_PORT) }, opts = {}, create = createReleaser } = {}) {
  const fs0 = { '/etc/release-record/record.json': recordOf(), '/var/run/releaser/token': TOKEN1, '/var/run/releaser/ca.crt': 'a-ca-placeholder', ...files };
  const lines = [];
  const r = create({ env, opts: { actMs: 400, headersMs: 300, bodyMs: 300, ...opts }, readFile: async (f) => { if (fs0[f] === undefined || fs0[f] === null) throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' }); return Buffer.from(fs0[f]); }, now: () => clock, transport: httpTransport, log: (l) => lines.push(l), crypto });
  const port = await listen(r.server);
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
  // one act in flight a row: two asks while the first hangs → ONE platform call, the second told «maybe»
  {
    const S = await service({ opts: { actMs: 800 } });
    api.seen = []; api.next = ['hang']; clock += 10;
    const p1 = post(S.port, ask('ada'));
    await settleOn(() => api.seen.length === 1); clock += 1;   // r7018 should: a held hand-off, never a sleep
    const second = await post(S.port, ask('ada'));
    const first = await p1;
    ok(api.seen.length === 1 && same(reply(second), { state: 'maybe' }) && same(reply(first), { state: 'maybe' }), 'one act IN FLIGHT a row: a second ask while the first hangs makes NO second platform call and is told «maybe»', { calls: api.seen.length, second: reply(second) });
    const noGuard = await mutantScript([["    if (inflight.has(row.who)) { P.unsent(memory, record, row, d.sentAt, d.epoch); return reply(res, MAYBE); }\n", '']], 'no in-flight guard');
    const R = await service({ opts: { actMs: 800 }, create: noGuard });
    api.seen = []; api.next = ['hang', 'hang']; clock += 10;
    const q1 = post(R.port, ask('bob'));
    await settleOn(() => api.seen.length === 1); clock += 1;
    await post(R.port, ask('bob')); await q1;
    ok(api.seen.length === 2, 'RED: without the in-flight guard the same two asks make TWO platform calls', api.seen.length);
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
  // r7018's MUST: AN ACT IS COUNTED WHEN IT IS SENT
  {
    const rec2 = recordOf({ rate: { n: 2, minutes: 10 } });
    const S = await service({ files: { '/etc/release-record/record.json': rec2 }, opts: { actMs: 800 } });
    api.seen = []; api.next = ['hang', 200]; clock += 10;
    const p1 = post(S.port, ask('ada'));
    await settleOn(() => api.seen.length === 1); clock += 1;
    const again = await post(S.port, ask('ada'));
    clock += 1;
    const next = await post(S.port, ask('bob'));
    await p1;
    ok(same(reply(again), { state: 'maybe' }) && same(reply(next), { state: 'released' }) && api.seen.length === 2, 'r7018: a ceiling of two, one act hung, the same pod asks again («maybe», nothing sent) — the NEXT pod still acts (one act on the wire, one place free)', { again: reply(again), next: reply(next), calls: api.seen.length });
    const keep = await mutantScript([["    if (inflight.has(row.who)) { P.unsent(memory, record, row, d.sentAt, d.epoch); return reply(res, MAYBE); }\n", "    if (inflight.has(row.who)) { return reply(res, MAYBE); }\n"]], 'the in-flight exit keeps its place');
    const R = await service({ files: { '/etc/release-record/record.json': rec2 }, opts: { actMs: 800 }, create: keep });
    api.seen = []; api.next = ['hang']; clock += 10;
    const r1 = post(R.port, ask('ada'));
    await settleOn(() => api.seen.length === 1); clock += 1;
    await post(R.port, ask('ada')); clock += 1;
    const held = await post(R.port, ask('bob')); await r1;
    ok(same(reply(held), { state: 'held' }), 'RED (r7018): an in-flight exit that keeps its place — the next pod is told «held» with ONE act on the wire', reply(held));
    const rec1 = recordOf({ rate: { n: 1, minutes: 10 } });
    const C = await service({ files: { '/etc/release-record/record.json': rec1, '/var/run/releaser/token': null } });
    api.seen = []; api.next = [200]; clock += 10;
    const miss = await post(C.port, ask('ada'));
    C.fs['/var/run/releaser/token'] = TOKEN1; clock += 1;
    const back = await post(C.port, ask('bob'));
    ok(same(reply(miss), { state: 'refused', code: 'closed' }) && same(reply(back), { state: 'released' }) && api.seen.length === 1, 'r7018: a credential missing for one ask (closed, nothing sent), then present — the next ask acts under a ceiling of ONE', { miss: reply(miss), back: reply(back) });
    const keepC = await mutantScript([["    if (!token || !ca || !HEADER_VALUE_RE.test(token)) { P.unsent(memory, record, row, d.sentAt, d.epoch); count('credential unreadable'); return reply(res, CLOSED); }", "    if (!token || !ca || !HEADER_VALUE_RE.test(token)) { count('credential unreadable'); return reply(res, CLOSED); }"]], 'the credential exit keeps its place');
    const K = await service({ files: { '/etc/release-record/record.json': rec1, '/var/run/releaser/token': null }, create: keepC });
    api.seen = []; clock += 10;
    await post(K.port, ask('ada'));
    K.fs['/var/run/releaser/token'] = TOKEN1; clock += 1;
    const kHeld = await post(K.port, ask('bob'));
    ok(same(reply(kHeld), { state: 'held' }), 'RED (r7018): a credential exit that keeps its place — after the credential returns every pod is held for the window', reply(kHeld));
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

for (const c of closeAll) { try { c(); } catch { /* closed */ } }
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
