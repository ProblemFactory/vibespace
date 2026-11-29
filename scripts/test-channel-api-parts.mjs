#!/usr/bin/env node
// test-channel-api-parts — A BODY IS DRAWN BY WHAT IT IS, PART BY PART (主开发 r5789 must 1; the design's line 3 — lane bl-proposals):
//   ① PURE (src/channel-api.js bodyPartsOf / pictureKindOf): a form's parts — each text field as text (bounded), a picture by its BYTES
//      (PNG / JPEG / GIF / WebP; never SVG, never the declared type alone), any other file by its kind and size; at most PARTS_MAX
//      listed; text sent under application/yaml is text
//   ② NEVER MORE DECODED THAN SHOWN: the bytes the reader turns into text, counted at Buffer's own toString — the part headers and the
//      shown text only, whatever the parts' size (+ its RED copy: a reader that decodes each text field whole)
//   ③ THE REAL ORCHESTRATOR: a filed upload's view carries its parts (never a byte range); its picture is read back from the proposal's
//      body FILE at the range found at the filing, its kind sniffed again; a text part, an SVG, a file gone or changed under it: none
//      (+ its RED copy: a reader that trusts the filing's kind)
//   ④ THE ROUTE (the real channels router over the real orchestrator): the owner's page gets the picture — its sniffed type, nosniff,
//      inline, no-store, a sandboxing CSP; an agent's bearer, another site, a text part: refused by name
import { landingWriter, scratchDir, anchored } from './scratch.mjs';   // §113: the first import after node's own
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const FP = path.join(ROOT, 'src/channel-api.js'), ORCHP = path.join(ROOT, 'src/server/channel-api.js');
const F = require(FP), ORCH = require(ORCHP), ACL = require(path.join(ROOT, 'src/channel-acl.js')), LARK = require(path.join(ROOT, 'src/channels/lark.js'));
const quiet = { log() {}, info() {}, warn() {}, error() {} };
const root = scratchDir('api-parts'); let nDir = 0;
const sub = (tag) => { const d = path.join(root, `${tag}-${++nDir}`); fs.mkdirSync(d, { recursive: true }); return d; };
const M = mutantCopies('api-parts', ROOT);

// the bytes each picture kind STARTS with (its magic), then filler — a picture by its bytes, whatever a part declares
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(200, 7)]);
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(100, 1)]);
const GIF = Buffer.concat([Buffer.from('GIF89a', 'latin1'), Buffer.alloc(50, 2)]);
const WEBP = Buffer.concat([Buffer.from('RIFF', 'latin1'), Buffer.from([0x40, 0, 0, 0]), Buffer.from('WEBPVP8 ', 'latin1'), Buffer.alloc(50, 3)]);
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
const form = (b, parts, { close = true } = {}) => Buffer.concat([...parts.flatMap((p) => [
  Buffer.from(`--${b}\r\nContent-Disposition: form-data; name="${p.name}"${p.file != null ? `; filename="${p.file}"` : ''}${p.star ? `; filename*=UTF-8''${p.star}` : ''}\r\n${p.type ? `Content-Type: ${p.type}\r\n` : ''}\r\n`, 'utf8'),
  Buffer.isBuffer(p.body) ? p.body : Buffer.from(String(p.body), 'utf8'), Buffer.from('\r\n')]), Buffer.from(close ? `--${b}--\r\n` : '')]);
const H = (b) => ({ 'content-type': `multipart/form-data; boundary=${b}` });

console.log('① PURE: a form drawn by its parts');
{
  const body = form('zz', [{ name: 'image_type', body: 'message' }, { name: 'image', file: 'cat.png', type: 'image/png', body: PNG }, { name: 'doc', file: 'a.svg', type: 'image/svg+xml', body: SVG }]);
  const r = F.bodyPartsOf(H('zz'), body);
  const [t0, p1, s2] = r ? r.parts : [];
  ok(!!(r && r.parts.length === 3 && r.more === 0 && t0.name === 'image_type' && t0.text === 'message' && t0.file === null && t0.cut === false), 'a text field (no file name, no type) is its name and its text', r);
  ok(!!(p1 && p1.picture === 'image/png' && p1.file === 'cat.png' && p1.size === PNG.length && body.subarray(p1.at, p1.at + p1.size).equals(PNG) && p1.text === undefined), 'a PNG file is a picture: its kind sniffed, its byte range in the body exactly its bytes', p1);
  ok(!!(s2 && !s2.picture && s2.kind === 'image/svg+xml' && s2.size === SVG.length && s2.text === undefined), 'an SVG (a picture that can carry script) is never a picture — its kind and size, never its text', s2);
}
{
  const r = F.bodyPartsOf(H('b1'), form('b1', [{ name: 'a', file: 'x.bin', type: 'application/octet-stream', body: PNG }, { name: 'b', file: 'y.png', type: 'image/png', body: SVG }, { name: 'c', file: 'j.jpg', type: 'image/jpeg', body: JPG }, { name: 'd', file: 'g.gif', body: GIF }, { name: 'e', file: 'w.webp', type: 'image/webp', body: WEBP }, { name: 'f', file: 'notes.txt', type: 'text/plain', body: 'a text FILE is a file' }]));
  const k = r ? r.parts.map((x) => x.picture || `file:${x.kind}`) : [];
  ok(JSON.stringify(k) === JSON.stringify(['image/png', 'file:image/png', 'image/jpeg', 'image/gif', 'image/webp', 'file:text/plain']) && r.parts[5].text === undefined,
    'the kind is the BYTES\': PNG bytes declared octet-stream are a picture; SVG bytes declared image/png are not; JPEG, GIF, WebP sniffed; a text FILE is a file (its kind and size)', k);
}
{
  const long = '你'.repeat(1000);   // 3000 bytes: the cut at 1024 splits a character (341 whole + one byte)
  const r = F.bodyPartsOf(H('q'), form('q', [{ name: 'long', body: long }, ...[1, 2, 3, 4, 5].map((i) => ({ name: `f${i}`, body: 'x'.repeat(1000) }))]));
  const said = r ? r.parts.reduce((s, x) => s + Buffer.byteLength(x.text || ''), 0) : -1;
  ok(!!(r && r.parts[0].cut && Buffer.byteLength(r.parts[0].text) <= F.PART_TEXT_MAX && !/�/.test(r.parts[0].text) && r.parts[0].text.length === 341), `a long field: its first ${F.PART_TEXT_MAX} bytes, cut and said; a character the cut split is not drawn broken`, r && r.parts[0].text.length);
  ok(!!(r && said <= F.SHOWN_BODY_MAX && r.parts[4].cut && r.parts[5].text === '' && r.parts[5].cut && r.parts[5].size === 1000), `the card's own bound over every field: at most ${F.SHOWN_BODY_MAX} bytes of text in all (${said}); a field past it is its name and size`, said);
}
{
  const many = F.bodyPartsOf(H('m'), form('m', Array.from({ length: F.PARTS_MAX + 5 }, (_, i) => ({ name: `k${i}`, body: String(i) }))));
  ok(!!(many && many.parts.length === F.PARTS_MAX && many.more === 5), `at most ${F.PARTS_MAX} parts listed, the rest counted (5)`, many && { n: many.parts.length, more: many.more });
  const quoted = F.bodyPartsOf({ 'content-type': 'multipart/form-data; boundary="a b:c"' }, form('a b:c', [{ name: 'q', body: 'quoted' }]));
  ok(!!(quoted && quoted.parts[0].text === 'quoted'), 'a quoted boundary', quoted);
  const star = F.bodyPartsOf(H('s'), form('s', [{ name: 'f', star: 'na%C3%AFve.png', body: PNG }]));
  ok(!!(star && star.parts[0].file === '' && star.parts[0].picture === 'image/png'), 'a part named only by filename* is a FILE (never read as a text field)', star);
  ok(F.bodyPartsOf(H('t'), form('t', [{ name: 'x', body: 'no end' }], { close: false }).subarray(0, 40)) === null && F.bodyPartsOf({ 'content-type': 'application/json' }, Buffer.from('{"a":1}')) === null && F.bodyPartsOf(H('zz'), Buffer.alloc(0)) === null && F.bodyPartsOf(H('zz'), Buffer.from('no delimiter at all')) === null,
    'no parts: a part with no end, a body that is not a form, an empty body, a form with no delimiter');
  ok(F.bodyKindOf({ 'content-type': 'application/yaml' }) === null && F.bodyKindOf({ 'content-type': 'application/x-yaml; charset=utf-8' }) === null && F.bodyKindOf({ 'content-type': 'application/toml' }) === null && F.bodyKindOf({ 'content-type': 'image/png' }) === 'image/png' && F.bodyKindOf({ 'content-type': 'multipart/form-data; boundary=x' }) === 'multipart/form-data',
    'text sent under application/yaml (or toml) is TEXT — shown as text; a picture and a form keep their kind');
}

console.log('② never more decoded than shown');
const decodedBy = (fn) => { const orig = Buffer.prototype.toString; let n = 0; Buffer.prototype.toString = function (...a) { n += this.length; return orig.apply(this, a); }; let out; try { out = fn(); } finally { Buffer.prototype.toString = orig; } return { n, out }; };
const BIG = form('big', [{ name: 'title', body: 'Quarterly' }, { name: 'notes', body: 'n'.repeat(500 * 1024) }, { name: 'photo', file: 'p.png', type: 'image/png', body: Buffer.concat([PNG, Buffer.alloc(300 * 1024, 9)]) }]);
{
  const d = decodedBy(() => F.bodyPartsOf(H('big'), BIG));
  ok(!!(d.out && d.out.parts.length === 3 && d.n <= F.PART_TEXT_MAX * 2 + 1024 && d.n < BIG.length / 100), `a ${Math.round(BIG.length / 1024)} KB form (a 500 KB text field, a 300 KB picture): ${d.n} bytes decoded — the part headers and the shown text only`, d.n);
  const whole = M.load('src/channel-api.js', anchored(fs.readFileSync(FP, 'utf8'), 'const take = Math.max(0, Math.min(size, PART_TEXT_MAX, SHOWN_BODY_MAX - said));', 'const take = size;   /* RED: each text field decoded whole */', 'parts decoded whole'), 'parts-whole');
  const red = decodedBy(() => whole.bodyPartsOf(H('big'), BIG));
  ok(red.n > 500 * 1024, `RED ② a reader that decodes each text field whole: ${Math.round(red.n / 1024)} KB decoded`, red.n);
}

console.log('③ the real orchestrator: the parts filed once; the picture read back from the body file');
const A = { kind: 'agent', id: 'conv-A', name: 'Agent A', groups: [] };
const UPLOAD = { cred: 'lark-1', method: 'POST', path: '/open-apis/im/v1/images', headers: H('up') };
const UP_BODY = form('up', [{ name: 'image_type', body: 'message' }, { name: 'image', file: 'cat.png', type: 'image/png', body: PNG }, { name: 'logo', file: 'l.svg', type: 'image/svg+xml', body: SVG }]);
const world = async (Orch = ORCH, body = UP_BODY) => {
  const dataDir = sub('d'), e = { rows: [] };
  e.apiAccounts = () => [{ id: 'lark-1', kind: 'lark', label: 'Lark · ops' }];
  e.apiGrants = () => e.rows;
  e.apiTierFor = (ctx, cred) => ACL.effectiveApi(ctx, cred, e.rows);
  e.setApiGrants = async (cred, rows) => { e.rows = [...e.rows.filter((g) => g.scope.id !== cred), ...rows]; return { ok: true, rows }; };
  e.apiCredential = (id) => (id === 'lark-1' ? { id, kind: 'lark', api: LARK.API_ROW, label: 'Lark · ops', source: 'channels', bearer: async () => 'u-TOKEN-5', gate: () => null, charge: () => {}, rateLimited: () => {} } : null);
  const api = Orch.create({ dataDir, engine: e, fetchFn: async () => new Response('{"code":0}', { status: 200, headers: { 'content-type': 'application/json' } }), broadcast: () => {}, writer: landingWriter(), log: quiet });
  await api.setTiers('lark-1', [{ principal: A, tier: 'write-ask' }], { by: 'user' });
  const r = await api.call(A, { ...UPLOAD, body });
  return { api, id: r && r.proposal && r.proposal.id, r };
};
{
  const W = await world();
  const v = (W.api.ownerView().proposals || []).find((p) => p.id === W.id) || {};
  const bp = v.bodyParts || [];
  ok(!!(W.id && bp.length === 3 && bp[0].text === 'message' && bp[1].picture === 'image/png' && bp[1].file === 'cat.png' && !bp[2].picture && bp.every((x) => !('at' in x)) && v.bodyKind === 'multipart/form-data'),
    'a filed upload\'s view carries its parts — the text field, the picture, the SVG as a file — and never a byte range', { id: W.id, bp, code: W.r && W.r.code });
  const pic = await W.api.pictureOf(W.id, 1);
  ok(!!(pic.ok && pic.kind === 'image/png' && pic.buf.equals(PNG)), 'the picture is read back from the proposal\'s OWN body file (bodyFileOf), at the range found at the filing: exactly its bytes', pic.ok ? pic.kind : pic);
  const none = [await W.api.pictureOf(W.id, 0), await W.api.pictureOf(W.id, 2), await W.api.pictureOf(W.id, 9), await W.api.pictureOf('api-000000000000', 1)];
  ok(none.every((x) => x.ok === false && x.code === 'not-found'), 'no picture for a text field, an SVG, a part that is not there, a proposal that is not there', none);
  const file = W.api.bodyFileOf(W.id);
  // storage faults (no product road writes a body file twice): the file changed under the record, then gone
  const kept = fs.readFileSync(file), at1 = UP_BODY.indexOf(PNG);
  fs.writeFileSync(file, kept.subarray(0, at1 + 10));   // r5931 (j): SHORTENED under the record — the range runs past its end
  const short = await W.api.pictureOf(W.id, 1);
  ok(short.ok === false && short.code === 'not-a-picture', 'a body file SHORTENED under the record: the range reads short — none served', short);
  fs.writeFileSync(file, Buffer.alloc(kept.length, 0x20));
  const changed = await W.api.pictureOf(W.id, 1);
  ok(changed.ok === false && changed.code === 'not-a-picture', 'a body file changed under the record: its bytes are sniffed AGAIN — not a picture, none served', changed);
  const Trust = M.load('src/server/channel-api.js', anchored(fs.readFileSync(ORCHP, 'utf8'), 'const kind = bytesRead === x.size ? F.pictureKindOf(buf) : null;', 'const kind = bytesRead === x.size ? x.picture : null;   /* RED: the filing\'s kind trusted */', 'pictureOf trusts the filing'), 'orch-trust');
  const T = await world(Trust); const tf = T.api.bodyFileOf(T.id); fs.writeFileSync(tf, Buffer.alloc(fs.statSync(tf).size, 0x20));
  const trusted = await T.api.pictureOf(T.id, 1);
  ok(trusted.ok === true, 'RED ③ a reader that trusts the filing\'s kind serves bytes that are no picture as image/png', trusted.ok ? trusted.kind : trusted);
  fs.unlinkSync(file);
  const gone = await W.api.pictureOf(W.id, 1);
  ok(gone.ok === false && gone.code === 'not-found', 'its body file gone: none', gone);
  for (const x of [W, T]) { try { x.api.close(); } catch { } }
}

console.log('④ the route: the owner\'s page only, an image and nothing else');
{
  const W = await world();
  const express = require('express');
  const mod = require(path.join(ROOT, 'src/routes/channels.js'));
  mod.setup({ getEngine: () => ({ rawApi: W.api }) });
  const app = express(); app.use(express.json()); app.use(mod.router);
  const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const own = `http://127.0.0.1:${srv.address().port}`;
  const get = async (n, headers) => { const r = await fetch(`${own}/api/channels/api/proposals/${W.id}/parts/${n}`, { headers }); const b = Buffer.from(await r.arrayBuffer()); let j = null; try { j = JSON.parse(b.toString('utf8')); } catch { } return { status: r.status, h: Object.fromEntries(r.headers), b, code: j && j.code }; };
  const page = await get(1, { 'Sec-Fetch-Site': 'same-origin' });
  ok(page.status === 200 && page.h['content-type'] === 'image/png' && page.h['x-content-type-options'] === 'nosniff' && /^inline; filename="cat\.png"/.test(page.h['content-disposition'] || '') && /no-store/.test(page.h['cache-control'] || '') && /default-src 'none'/.test(page.h['content-security-policy'] || '') && /sandbox/.test(page.h['content-security-policy'] || '') && page.b.equals(PNG),
    'the owner\'s page gets the picture: its SNIFFED type, nosniff, inline under the part\'s own name (contentDisposition, both forms), kept by no cache, a sandboxing CSP — its exact bytes', { status: page.status, h: page.h });
  const refused = [await get(1, { Authorization: 'Bearer vsst_x', 'Sec-Fetch-Site': 'same-origin' }), await get(1, { Authorization: 'Bearer jbt_x' }), await get(1, { 'Sec-Fetch-Site': 'cross-site' }), await get(1, { Origin: 'http://elsewhere.invalid' }), await get(0, { 'Sec-Fetch-Site': 'same-origin' })];
  ok(refused[0].status === 403 && refused[0].code === 'agent-forbidden' && refused[1].status === 403 && refused[1].code === 'agent-forbidden' && refused[2].status === 403 && refused[2].code === 'cross_site' && refused[3].status === 403 && refused[3].code === 'cross_site' && refused[4].status === 404 && refused[4].code === 'not-found' && refused.every((x) => !x.b.equals(PNG)),
    'refused by name: an agent\'s and a job\'s bearer (even claiming this page), another site (by Sec-Fetch-Site or by Origin); a text part is no picture (404)', refused.map((x) => [x.status, x.code]));
  const unread = await get(1, { Origin: 'null' });
  ok(unread.status === 403 && unread.code === 'cross_site', 'r5982 (c): an Origin header present but unreadable («null») is FOREIGN — never «no page»', [unread.status, unread.code]);
  const plain = await get(1, {});
  ok(plain.status === 200 && plain.b.equals(PNG), 'r5931 (b): a request with NEITHER Sec-Fetch-Site nor Origin — this hub\'s own page over plain HTTP, where the browser sends neither — gets the picture (a read with no effect, an image that cannot run)', [plain.status, plain.code]);
  // r5931 (j): a part's file name carrying a quote and a path — the header is the builder's, the name its last segment only
  const Wq = await world(ORCH, form('up', [{ name: 'image', file: '../x/we\\"ird.png', type: 'image/png', body: PNG }]));
  const q = await fetch(`${own}/api/channels/api/proposals/${Wq.id}/parts/0`, { headers: { 'Sec-Fetch-Site': 'same-origin' } });
  mod.setup({ getEngine: () => ({ rawApi: Wq.api }) });
  const q2 = await fetch(`${own}/api/channels/api/proposals/${Wq.id}/parts/0`, { headers: { 'Sec-Fetch-Site': 'same-origin' } }), cd = q2.headers.get('content-disposition') || '';
  ok(q.status === 404 && q2.status === 200 && /^inline; filename="weird\.png"; filename\*=UTF-8''we%22ird\.png$/.test(cd) && !/[\r\n]|\.\.|\//.test(cd), 'a file name with a quote and a path: «inline» under its last segment, the quote kept only in the encoded form — no path, no break in the header (a newline cannot be filed: a part\'s header line ends at its CRLF)', cd);
  await new Promise((r) => { if (typeof srv.closeAllConnections === 'function') srv.closeAllConnections(); srv.close(r); });   // idle keep-alive sockets first
  for (const x of [W, Wq]) { try { x.api.close(); } catch { } }
}

report();
