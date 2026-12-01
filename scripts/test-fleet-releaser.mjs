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
import { scratch } from './scratch.mjs';   // §113: the scratch import first (after node's own)
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const W = require(path.join(REPO, 'src/pod-release-wire.js'));
const { createReleaser } = await import(pathToFileURL(path.join(REPO, 'deploy/fleet-release/releaser.mjs')).href);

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
async function service({ files = {}, env = { KUBERNETES_SERVICE_HOST: '127.0.0.1', KUBERNETES_SERVICE_PORT: String(API_PORT) }, opts = {} } = {}) {
  const fs0 = { '/etc/release-record/record.json': recordOf(), '/var/run/releaser/token': TOKEN1, '/var/run/releaser/ca.crt': 'a-ca-placeholder', ...files };
  const lines = [];
  const r = createReleaser({ env, opts: { actMs: 400, headersMs: 300, bodyMs: 300, ...opts }, readFile: async (f) => { if (fs0[f] === undefined || fs0[f] === null) throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' }); return Buffer.from(fs0[f]); }, now: () => clock, transport: httpTransport, log: (l) => lines.push(l), crypto });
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

for (const c of closeAll) { try { c(); } catch { /* closed */ } }
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
