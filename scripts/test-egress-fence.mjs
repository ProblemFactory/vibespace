#!/usr/bin/env node
// test-egress-fence — THE SHARED EGRESS FENCE (lane webhook-l1-server, src/egress-fence.js; docs/design-webhook.zh.md
// §10 fence 5): every address class judged (IPv4 / IPv6 private, loopback, link-local + the metadata address, shared,
// documentation, multicast, IPv4-mapped, NAT64), https only unless private addresses are allowed, the name resolved ONCE
// and the socket pinned to the judged address (a REBINDING resolver is asked once — its second answer never used), every
// answer judged (one private answer refuses the lot), a 3xx answered but never followed, `lost` (sent, no answer) vs
// `refused` (nothing left), the response cut at 64 KiB; «network» (row B-98ea) takes plain http to a private address only (r12480 M3).
// Loopback stub servers only — no outbound network.
// Run: node scripts/test-egress-fence.mjs
import { anchored } from './scratch.mjs';
import http from 'node:http';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const EF = require('../src/egress-fence.js');
let pass = 0, fail = 0;
const ok = (c, n, d) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (d !== undefined ? '\n    ' + JSON.stringify(d).slice(0, 500) : '')); } };

console.log('§1 the address verdict — every class');
const PUBLIC = ['8.8.8.8', '1.1.1.1', '93.184.216.34', '2606:4700:4700::1111', '2a00:1450:4001::1'];
const PRIVATE = ['0.0.0.0', '10.1.2.3', '100.64.0.1', '127.0.0.1', '169.254.169.254', '172.16.5.4', '192.0.0.8', '192.0.2.1', '192.168.1.1', '198.18.0.1', '198.51.100.7', '203.0.113.9', '224.0.0.1', '240.0.0.1', '255.255.255.255',
  '::', '::1', 'fc00::1', 'fd12::3', 'fe80::1', 'ff02::1', '2001:db8::1', '::ffff:127.0.0.1', '::ffff:10.0.0.1', '64:ff9b::a9fe:a9fe', '64:ff9b::7f00:1'];
ok(verdictOf(PUBLIC.every((a) => EF.addressVerdict(a) === null)), 'a public IPv4 / IPv6 address passes (control)', PUBLIC.filter((a) => EF.addressVerdict(a) !== null));
ok(verdictOf(PRIVATE.every((a) => typeof EF.addressVerdict(a) === 'string')), `every private / loopback / link-local (the metadata 169.254.169.254) / shared / documentation / multicast / reserved address is refused — IPv4-mapped and NAT64 judged as their IPv4 (${PRIVATE.length})`, PRIVATE.filter((a) => EF.addressVerdict(a) === null));
ok(EF.addressVerdict('not-an-ip') !== null, 'a name is not an address (refused)');
console.log('§2 the URL');
ok(EF.urlVerdict('http://example.com/x').code === 'bad-url' && gateOf(EF.urlVerdict('http://example.com/x', { allowPrivate: true }).ok) && verdictOf(EF.urlVerdict('https://example.com/x').ok), 'https only — http only beside the private-address switch');
ok(EF.urlVerdict('https://u:p@example.com/').code === 'bad-url' && EF.urlVerdict('ftp://example.com/').code === 'bad-url' && EF.urlVerdict('file:///etc/passwd').code === 'bad-url' && EF.urlVerdict('/relative').code === 'bad-url', 'no credentials in the address; no ftp / file / relative address');

console.log('§3 the fetch (loopback stubs, allowPrivate where they need it)');
const hits = [];
const mk = (handler) => new Promise((r) => { const s = http.createServer((req, res) => { let b = ''; req.on('data', (d) => { b += d; }); req.on('end', () => { hits.push({ port: s.address().port, url: req.url, body: b }); handler(req, res, b); }); }); s.listen(0, '127.0.0.1', () => r(s)); });
const okSrv = await mk((req, res) => res.end('fine'));
const second = await mk((req, res) => res.end('second'));
const redir = await mk((req, res) => { res.writeHead(302, { Location: `http://127.0.0.1:${second.address().port}/x` }); res.end(); });
const silent = await mk(() => { /* never answers */ });
const huge = await mk((req, res) => res.end('z'.repeat(200 * 1024)));
const notFound = await mk((req, res) => { res.writeHead(404); res.end('no'); });
const BIN = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0xff, 0xfe, 0x00, 0x80, 0xc3]);   // row B-98ea unit 2d: bytes no UTF-8 decoder keeps
const bin = await mk((req, res) => { res.setHeader('x-made-up', 'yes'); res.end(BIN); });
const P = (s) => s.address().port;
try {
  let asked = 0;
  const rebind = (name, o) => { asked++; return Promise.resolve(asked === 1 ? [{ address: '127.0.0.1', family: 4 }] : [{ address: '10.255.255.1', family: 4 }]); };
  const r1 = await EF.fenceFetch(`http://rebind.test:${P(okSrv)}/a`, { allowPrivate: true, lookup: rebind, body: '{}' });
  ok(gateOf(r1.ok) && r1.body === 'fine' && r1.address === '127.0.0.1' && asked === 1, `a REBINDING resolver is asked ONCE and the socket connects to the address judged (${asked} lookup, ${r1.address})`, r1);
  let asked2 = 0;
  const mixed = () => { asked2++; return Promise.resolve([{ address: '93.184.216.34', family: 4 }, { address: '169.254.169.254', family: 4 }]); };
  const before = hits.length;
  const r2 = await EF.fenceFetch(`https://mixed.test:${P(okSrv)}/a`, { lookup: mixed });
  ok(!r2.ok && r2.code === 'private-address' && r2.sent === false && hits.length === before && asked2 === 1, 'EVERY answer is judged — one private answer (the metadata address) refuses the lot before anything connects');
  const r3 = await EF.fenceFetch(`https://localhost:${P(okSrv)}/`, { lookup: () => Promise.resolve([{ address: '127.0.0.1', family: 4 }]) });
  ok(!r3.ok && r3.code === 'private-address', 'without the switch a name that resolves to loopback is refused (the switch is `webhook.allowPrivateReplyUrl`)');
  const r4 = await EF.fenceFetch(`http://127.0.0.1:${P(redir)}/go`, { allowPrivate: true });
  await new Promise((r) => setTimeout(r, 100));
  ok(!r4.ok && r4.code === 'redirect' && r4.status === 302 && !hits.some((h) => h.port === P(second)), 'a 3xx is answered as `redirect` and NEVER followed (the second server got nothing)', r4);
  const t0 = Date.now();
  const r5 = await EF.fenceFetch(`http://127.0.0.1:${P(silent)}/`, { allowPrivate: true, timeoutMs: 400, body: 'x' });
  // the 400 ms handed ended it (lane wall-clock-ratchet-down: `< 3000 ms` judged the machine): the timer's own sentence
  // rounds the bound it was given — `within 0 s`, where the 10 s default says `within 10 s`; the ms are information
  ok(!r5.ok && r5.code === 'lost' && r5.sent === true && verdictOf(/no answer within 0 s/.test(r5.error || '')), `a request that LEFT and got no answer is \`lost\` (sent: true — the receiver may have acted: the outbox says unknown) — ended by the timer handed (${Date.now() - t0} ms)`, r5);
  const dead = http.createServer(); await new Promise((r) => dead.listen(0, '127.0.0.1', r)); const dp = P(dead); await new Promise((r) => dead.close(r));
  const r6 = await EF.fenceFetch(`http://127.0.0.1:${dp}/`, { allowPrivate: true, body: 'x' });
  ok(!r6.ok && r6.code === 'refused' && r6.sent === false, 'a connection refused is `refused` (sent: false — nothing left: the outbox says failed)', r6);
  const r7 = await EF.fenceFetch(`http://127.0.0.1:${P(huge)}/`, { allowPrivate: true });
  ok(gateOf(r7.ok) && r7.cut === true && Buffer.byteLength(r7.body) === EF.FENCE_MAX_BYTES, 'the response is read to 64 KiB and no further (cut: true)', { cut: r7.cut, len: r7.body && r7.body.length });
  const r8 = await EF.fenceFetch(`http://127.0.0.1:${P(notFound)}/`, { allowPrivate: true });
  ok(!r8.ok && r8.status === 404 && r8.sent === true, 'a 4xx is an answer, not ok (the reply is `failed`)');
  ok(EF.FENCE_TIMEOUT_MS === 10000, 'one deadline: 10 s');
  const r9 = await EF.fenceFetch(`http://127.0.0.1:${P(okSrv)}/`, { allowPrivate: true, body: 'x'.repeat(EF.FENCE_BODY_MAX + 1) });
  ok(!r9.ok && r9.code === 'too-large' && r9.sent === false, 'a request body over the bound never leaves');
  // row B-98ea (主开发 r6922 (c)): THE NAMED BOUND SETS — `command` (75 s, 512 KiB: one command a linked VibeSpace runs), chosen by name;
  // an option only LOWERS a set; an unknown name is refused before anything resolves or leaves
  const sets = [EF.boundsOf({}), EF.boundsOf({ bounds: 'command' }), EF.boundsOf({ bounds: 'command', timeoutMs: 9e9, maxBytes: 2 ** 31 }), EF.boundsOf({ bounds: 'command', timeoutMs: 5000, maxBytes: 1024 })];
  ok(JSON.stringify(sets) === JSON.stringify([{ maxBytes: 65536, timeoutMs: 10000 }, { maxBytes: 524288, timeoutMs: 75000 }, { maxBytes: 524288, timeoutMs: 75000 }, { maxBytes: 1024, timeoutMs: 5000 }]) && EF.boundsOf({ bounds: 'nope' }) === null,
    'row B-98ea: the named sets — reply 10 s / 64 KiB, command 75 s / 512 KiB, chosen by name; an option never raises a set, only lowers it; an unknown name is no set', sets);
  const rC = await EF.fenceFetch(`http://127.0.0.1:${P(huge)}/`, { allowPrivate: true, bounds: 'command' });
  ok(gateOf(rC.ok) && rC.cut !== true && Buffer.byteLength(rC.body) === 200 * 1024, 'row B-98ea: under `command` a 200 KiB answer is read whole (past the reply set\'s 64 KiB, under 512 KiB)', { cut: rC.cut, len: rC.body && rC.body.length });
  const rN = await EF.fenceFetch(`http://127.0.0.1:${P(okSrv)}/`, { allowPrivate: true, bounds: 'nope' });
  ok(!rN.ok && rN.code === 'bad-bounds' && rN.sent === false && !rN.address, 'row B-98ea: an unknown bound set is refused before anything resolves or leaves', rN);
  // row B-98ea unit 2d C4b: THE PICTURE SET (75 s, 4 MiB + 64 KiB — the covered picture as it leaves, and slack) and BYTES MODE (the body as
  // its bytes, the answer's headers); text mode as before
  const pic = EF.boundsOf({ bounds: 'picture' });
  const rB = await EF.fenceFetch(`http://127.0.0.1:${P(bin)}/`, { allowPrivate: true, bounds: 'picture', as: 'bytes' });
  const rT = await EF.fenceFetch(`http://127.0.0.1:${P(bin)}/`, { allowPrivate: true });
  ok(pic.maxBytes === 4 * 1024 * 1024 + 64 * 1024 && pic.timeoutMs === 75000 && gateOf(rB.ok) && Buffer.isBuffer(rB.body) && rB.body.equals(BIN) && !!rB.headers && rB.headers['x-made-up'] === 'yes' && typeof rT.body === 'string' && !('headers' in rT),
    'row B-98ea unit 2d: the picture set (75 s, 4 MiB + 64 KiB); bytes mode answers the body as its bytes and the answer\'s headers — text mode unchanged', { pic, bytes: rB.body && rB.body.length, text: typeof rT.body });
  { const REPO = path.resolve(new URL('..', import.meta.url).pathname), MC = mutantCopies('egress-fence-bytes', REPO);
    const src = fs.readFileSync(path.join(REPO, 'src/egress-fence.js'), 'utf8');
    const mut = MC.load('src/egress-fence.js', anchored(src, "const bodyOf = (b) => (bytes ? b : b.toString('utf-8'));", "const bodyOf = (b) => b.toString('utf-8');", 'bytes-as-text'), 'bytes-as-text');
    const rM = await mut.fenceFetch(`http://127.0.0.1:${P(bin)}/`, { allowPrivate: true, bounds: 'picture', as: 'bytes' });
    ok(typeof rM.body === 'string' && !Buffer.from(rM.body, 'utf-8').equals(BIN), 'RED: a copy that decodes every body as text loses the picture\'s bytes (the leg above can fail)'); }
  { const REPO = path.resolve(new URL('..', import.meta.url).pathname), MC = mutantCopies('egress-fence', REPO);
    const src = fs.readFileSync(path.join(REPO, 'src/egress-fence.js'), 'utf8'), from = 'command: Object.freeze({ timeoutMs: 75 * 1000, maxBytes: 512 * 1024 })';
    const mut = MC.load('src/egress-fence.js', anchored(src, from, 'command: Object.freeze({ timeoutMs: FENCE_TIMEOUT_MS, maxBytes: FENCE_MAX_BYTES })', 'command-as-reply'), 'command-as-reply');
    ok(!!mut && mut.boundsOf({ bounds: 'command' }).maxBytes === 65536, 'RED: a copy whose `command` set is the reply\'s reads 64 KiB of a command (the leg above can fail)'); }
  // row B-98ea (主开发 r7199 (e)): «network» admits a private NETWORK but never THIS machine or its link
  { const lk = (addr) => async () => [{ address: addr, family: addr.includes(':') ? 6 : 4 }];
    const mv = ['127.0.0.1', '127.8.9.1', '0.0.0.0', '169.254.169.254', '::1', '::', 'fe80::1', '::ffff:127.0.0.1', '::ffff:169.254.1.1'].map((a) => EF.machineVerdict(a));
    const pv = ['10.1.2.3', '192.168.1.5', '172.16.0.9', 'fd00::5', '100.64.1.1'].map((a) => EF.machineVerdict(a));
    const rLoop = await EF.resolveOnce('svc.example.test', { allowPrivate: 'network', lookup: lk('127.0.0.1') });
    const rMeta = await EF.resolveOnce('svc.example.test', { allowPrivate: 'network', lookup: lk('169.254.169.254') });
    const rLan = await EF.resolveOnce('svc.example.test', { allowPrivate: 'network', lookup: lk('10.1.2.3') });
    const rOff = await EF.resolveOnce('svc.example.test', { lookup: lk('10.1.2.3') });
    ok(gateOf(mv.every((x) => typeof x === 'string')) && gateOf(pv.every((x) => x === null)) && !rLoop.ok && rLoop.code === 'private-address' && !rMeta.ok && rLan.ok === true && rLan.address === '10.1.2.3' && !rOff.ok,
      'row B-98ea (r7199 (e)): «network» admits a private network (10/8, 192.168/16, 172.16/12, a unique-local, a shared address) but never this machine (loopback, unspecified) or its link (169.254/16, fe80::/10, mapped forms too); «off» admits neither', { mv, pv, rLoop, rMeta, rLan, rOff });
    const REPO2 = path.resolve(new URL('..', import.meta.url).pathname), MC2 = mutantCopies('egress-fence-network', REPO2);
    const src2 = fs.readFileSync(path.join(REPO2, 'src/egress-fence.js'), 'utf8');
    const mut2 = MC2.load('src/egress-fence.js', anchored(src2, "  if (allowPrivate === 'network') for (const a of all) {", "  if (false) for (const a of all) {", 'network-as-true'), 'network-as-true');
    ok((await mut2.resolveOnce('svc.example.test', { allowPrivate: 'network', lookup: lk('127.0.0.1') })).ok === true, 'RED: a copy reading «network» as «true» reaches this machine (the leg above can fail)');
    // 主开发 r7306 (1): the families addressVerdict unwraps — 6to4, Teredo (server and client), the local-use translator's prefix (whole)
    const fam = ['64:ff9b:1::a9fe:a9fe', '2002:a9fe:a9fe::1', '2002:7f00:1::1', '2001:0:a9fe:a9fe::1', '2001:0:4136:e378:8000:63bf:80ff:fffe'].map((a) => EF.machineVerdict(a));
    const famOk = ['2002:c633:6401::1', '2001:0:4136:e378:8000:63bf:3fff:fdd2'].map((a) => EF.machineVerdict(a));
    const compat = ['::a9fe:a9fe', '::a01:203', '::c633:6401'].map((a) => EF.machineVerdict(a));   // r7348 (2): the IPv4-compatible form, refused whole
    ok(compat.every((x) => typeof x === 'string'), 'r7348 (2): «network» refuses the IPv4-compatible form whole (the first 96 bits nought), as the ordinary verdict does', compat);
    ok(fam.every((x) => typeof x === 'string') && famOk.every((x) => x === null), 'r7306 (1): «network» judges what the 6to4, Teredo and local-use translator forms carry — this machine or its link inside one is refused; a public one is not', { fam, famOk });
    const src3 = fs.readFileSync(path.join(REPO2, 'src/egress-fence.js'), 'utf8');
    const mut3 = MC2.load('src/egress-fence.js', anchored(src3, "  if (g[0] === 0x2002) return machineVerdict(v4(g[1], g[2]));\n", '', 'no-6to4'), 'no-6to4');
    ok(mut3.machineVerdict('2002:a9fe:a9fe::1') === null, 'RED: a copy that does not unwrap 6to4 admits a link-local address inside it (the leg above can fail)');
    // 主开发 r12480 M3: with the setting on («network») plain http goes ONLY to a private address — a public one is asked over https in
    // every mode (the link's own secret never travels in clear over the internet); the webhook's «true» keeps its present meaning
    const PUB = '93.184.216.34';
    const hPub = await EF.resolveOnce('pub.example.test', { allowPrivate: 'network', plain: true, lookup: lk(PUB) });
    const hMix = await EF.resolveOnce('pub.example.test', { allowPrivate: 'network', plain: true, lookup: async () => [{ address: '10.1.2.3', family: 4 }, { address: PUB, family: 4 }] });
    const hLan = await EF.resolveOnce('svc.example.test', { allowPrivate: 'network', plain: true, lookup: lk('192.168.1.5') });
    const sPub = await EF.resolveOnce('pub.example.test', { allowPrivate: 'network', lookup: lk(PUB) });
    const wPub = await EF.resolveOnce('pub.example.test', { allowPrivate: true, plain: true, lookup: lk(PUB) });
    const fPub = await EF.fenceFetch('http://pub.example.test:9/api/peer-link/pair', { allowPrivate: 'network', lookup: lk(PUB), body: '{}' });
    ok(!hPub.ok && hPub.code === 'http-public' && !hMix.ok && hMix.code === 'http-public' && hLan.ok === true && sPub.ok === true && wPub.ok === true && !fPub.ok && fPub.code === 'http-public' && fPub.sent === false,
      'r12480 M3: «network» refuses plain http to a public name BY NAME (http-public), nothing sent — one public answer refuses the lot; http to a private address and https to a public one pass; the webhook\'s «true» keeps its meaning', { hPub, hMix, hLan, sPub, wPub, fPub });
    const src4 = fs.readFileSync(path.join(REPO2, 'src/egress-fence.js'), 'utf8');
    const mut4 = MC2.load('src/egress-fence.js', anchored(src4, "  if (allowPrivate === 'network' && plain) for (const a of all) {", '  if (false) for (const a of all) {', 'http-anywhere'), 'http-anywhere');
    ok((await mut4.resolveOnce('pub.example.test', { allowPrivate: 'network', plain: true, lookup: lk(PUB) })).ok === true, 'RED (r12480 M3): a copy without the check takes plain http to a public address (the leg above can fail)');
    // 主开发 r12579 F1 (M3 to its end): for plain http «private» is a CLOSED list of what cannot leave a site — never «whatever is not
    // public». Under plain, every form named in the round: the forms that can carry to a public host refused by name, the site's own taken
    const plainAt = async (addr) => (await EF.resolveOnce('svc.example.test', { allowPrivate: 'network', plain: true, lookup: lk(addr) })).code || 'ok';
    const CARRY = { '2001:0:a00:1:8000:63bf:f7f7:f7f7': 'Teredo, a private server and a public client',
      '2002:808:808::1': '6to4 over a public IPv4', '2002:c0a8:105::1': '6to4 over a private IPv4 (relayed all the same)', '192.88.99.1': 'the 6to4 relay anycast', '192.0.0.9': '192.0.0.9', '192.0.0.10': '192.0.0.10',
      '64:ff9b::808:808': 'the well-known NAT64 prefix holding a public IPv4', '::ffff:808:808': 'a mapped public IPv4', '198.51.100.7': 'a documentation address', '8.8.8.8': 'a public IPv4' };
    const SITE = { '10.1.2.3': '10/8', '172.16.0.9': '172.16/12', '172.31.255.1': '172.31 (the /12 to its end)', '192.168.1.5': '192.168/16', '100.64.1.1': '100.64/10 (a tailnet\'s)', 'fd12::3': 'fc00::/7',
      '::ffff:a00:1': 'a mapped 10/8', '::ffff:0:c0a8:105': 'a translated 192.168/16', '64:ff9b::c0a8:105': 'the well-known NAT64 prefix holding 192.168/16' };
    const carried = {}, sited = {};
    for (const a of Object.keys(CARRY)) carried[a] = await plainAt(a);
    for (const a of Object.keys(SITE)) sited[a] = await plainAt(a);
    const lit = await EF.fenceFetch('http://8.8.8.8:9/api/peer-link/pair', { allowPrivate: 'network', body: '{}' });   // an address literal: resolved by nobody
    // the local-use translator prefix (the round's first form): refused WHOLE in «network» before plain is judged (r7306 (1)) — public or private inside
    const localUse = [await plainAt('64:ff9b:1::808:808'), await plainAt('64:ff9b:1::a01:203')];
    const near = ['172.32.0.1', '100.128.0.1', '192.169.0.1', '11.0.0.1'].map((a) => EF.siteVerdict(a));   // the edges just past each range
    ok(Object.values(carried).every((c) => c === 'http-public') && Object.values(sited).every((c) => c === 'ok') && !lit.ok && lit.code === 'http-public' && lit.sent === false && near.every((x) => typeof x === 'string') && localUse.every((c) => c === 'private-address'),
      'r12579 F1: under plain, «network» takes ONLY a site\'s own network — RFC 1918, 100.64/10, fc00::/7 and their mapped or translated forms by the IPv4 they hold; Teredo (a private server, a public client), 6to4 over a public or a private IPv4 and its relay anycast, 192.0.0.9 / .10, the well-known prefix over a public IPv4, a mapped public IPv4, a documentation address and a public IPv4 literal refused by name, nothing sent; each range ends where it ends; the local-use translator prefix refused whole before (r7306 (1))', { carried, sited, lit: lit.code, near, localUse });
    const src5 = fs.readFileSync(path.join(REPO2, 'src/egress-fence.js'), 'utf8');
    const mut5 = MC2.load('src/egress-fence.js', anchored(src5, "if (allowPrivate === 'network' && plain) for (const a of all) { const why = siteVerdict(a.address);", "if (allowPrivate === 'network' && plain) for (const a of all) { const why = addressVerdict(a.address) ? null : 'public';", 'plain-not-public'), 'plain-not-public');
    ok((await mut5.resolveOnce('svc.example.test', { allowPrivate: 'network', plain: true, lookup: lk('2001:0:a00:1:8000:63bf:f7f7:f7f7') })).ok === true, 'RED (r12579 F1): the follow\'s form («whatever is not public») takes Teredo with a private server field and a public client (the leg above can fail)'); }
} catch (e) { fail++; console.error('  ✗ threw:', e.stack || e.message); }
finally { for (const s of [okSrv, second, redir, silent, huge, notFound, bin]) { try { s.closeAllConnections && s.closeAllConnections(); s.close(); } catch { } } }
console.log(`\n${fail ? `${fail} FAILED (${pass} passed)` : `ALL PASS (${pass})`}`);
process.exit(fail ? 1 : 0);
