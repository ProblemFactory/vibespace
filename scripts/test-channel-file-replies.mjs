#!/usr/bin/env node
import './scratch.mjs';   // FIRST (B-ba47): a temp home of its own before any of its code
// test-channel-file-replies — r11123 (lane lg-providers; 主开发 r11439): THE CHANNELS' THREE FILE REPLIES — a channel's file, a person's
// avatar picture, a custom emoji — read through the train's ONE reader (src/server/file-reply.js fileReader). THE HOUSE LAW: A REFUSAL
// CARRIES NO HEADER OF THE BODY IT DID NOT SEND. Through the REAL router (src/routes/channels.js) on a real express app, a stand-in engine
// (made-up ids, no vendor, no account of anyone's) naming a scratch file:
//   ① each route serves its file whole (the leg reaches the site)
//   ② a folder planted where the file is named (its stat passes, its read fails): the reply is a STATUS (404) that names no file, states
//      no length and no type of the body, and keeps no cache lifetime — and THE NEXT REQUEST is answered whole
// RED, each in a copy built from the product line by anchored(): (a) each route's line before the cure (a bare read whose fault answered
// 500 with the body's headers still on: the file's name, its length, its type, its cache lifetime); (b) the one reader keeping the cache
// lifetime (the refusal kept by the browser for an hour, or a day for an avatar).
// Run: node scripts/test-channel-file-replies.mjs
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const express = require(path.join(REPO, 'node_modules/express'));
const ROOT = scratch('channel-file-replies');
fs.mkdirSync(ROOT, { recursive: true });
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const J = (x) => JSON.stringify(x);
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const GOOD = path.join(ROOT, 'picture.png'); fs.writeFileSync(GOOD, PNG);
const HOLE = path.join(ROOT, 'a-folder-where-the-file-was'); fs.mkdirSync(HOLE, { recursive: true });   // its stat passes, its read fails (EISDIR)

const RREL = 'src/routes/channels.js', FREL = 'src/server/file-reply.js';
const RSRC = fs.readFileSync(path.join(REPO, RREL), 'utf8'), FSRC = fs.readFileSync(path.join(REPO, FREL), 'utf8');
const MK = mutantCopies('channel-file-replies', REPO);
const OLD = (v) => `    const ${v} = fs.createReadStream(r.file);\n    ${v}.on('error', (e) => { if (!res.headersSent) bad(res, 500, String((e && e.message) || e)); else res.destroy(); });\n`;
const AV = "    const rs = fileReader(r.file, res);   // r11123: a fault before the first byte answers a status (404 gone, else 500) with no header of the picture it did not send; after it, destroyed\n";
const EM = "    const st = fileReader(r.file, res);   // r11123: the train's one reader — its refusal names no file\n";
const AT = "    const st = fileReader(r.file, res);   // r11123: the train's one reader — its refusal carries neither the file's name nor its length\n";
// (a) THE LINE BEFORE, each route (the tip b5d29c6b6)
const ROUTES_BEFORE = MK.load(RREL, anchored(anchored(anchored(RSRC, AV, OLD('rs'), 'the avatar read before r11123'), EM, OLD('st'), 'the emoji read before r11123'), AT, OLD('st'), 'the file read before r11123'), 'reads-before');
// (b) THE ONE READER KEEPING THE CACHE LIFETIME — the routes on that reader
const FR_CACHE = MK.write(FREL, anchored(FSRC, ", 'Content-Encoding', 'Cache-Control'];", ", 'Content-Encoding'];", 'the refusal keeping the cache lifetime'), 'reader-keeps-cache');
const ROUTES_CACHE = MK.load(RREL, anchored(RSRC, "require('../server/file-reply.js')", `require(${J(FR_CACHE)})`, 'the routes on that reader'), 'routes-on-cache-reader');

/** ONE hub: the router as written, a stand-in engine whose three reads name `at.file` (with each route's own meta) */
async function hub(routesMod) {
  const at = { file: GOOD };
  const engine = {
    avatarImage: async () => ({ ok: true, file: at.file, meta: { mime: 'image/png' } }),
    emojiImage: async () => ({ ok: true, file: at.file, meta: { mime: 'image/png' } }),
    attachment: async () => ({ ok: true, file: at.file, meta: { mime: 'application/pdf', name: 'Quarterly report (draft).pdf' } }),
  };
  routesMod.setup({ getEngine: () => engine });
  const app = express(); app.use(routesMod.router);
  const server = http.createServer(app);
  await new Promise((z) => server.listen(0, '127.0.0.1', z));
  const port = server.address().port;
  const get = (p) => new Promise((resolve) => {
    const req = http.get({ host: '127.0.0.1', port, path: p }, (res) => { const bufs = []; res.on('data', (b) => bufs.push(b)); res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(bufs) })); res.on('error', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(bufs), cut: true })); });
    req.on('error', (e) => resolve({ status: 0, headers: {}, body: Buffer.alloc(0), error: String(e.message) }));
  });
  return { at, get, close: () => new Promise((z) => server.close(z)) };
}
const ROUTES = [
  { name: 'a channel\'s file', path: '/api/channels/gm-1/thr-1/attachment/part:2?msg=m-1' },
  { name: 'an avatar', path: '/api/channels/avatar?account=gm-1&author=a-1' },
  { name: 'a custom emoji', path: '/api/channels/gm-1/emoji/party' },
];
/** each route: served whole; then the folder in the file's place; then whole again */
async function walk(routesMod) {
  const h = await hub(routesMod), out = [];
  try {
    for (const r of ROUTES) {
      h.at.file = GOOD; const whole = await h.get(r.path);
      h.at.file = HOLE; const refused = await h.get(r.path);
      h.at.file = GOOD; const next = await h.get(r.path);
      out.push({ route: r.name, whole: { status: whole.status, same: whole.body.equals(PNG) }, refused: { status: refused.status, cd: refused.headers['content-disposition'] || null, len: refused.headers['content-length'] || null, type: refused.headers['content-type'] || null, cache: refused.headers['cache-control'] || null }, next: { status: next.status, same: next.body.equals(PNG) } });
    }
  } finally { await h.close(); }
  return out;
}
const saysNothing = (x) => !x.cd && (x.len === null || x.len === '0') && !x.type && !(x.cache && /max-age/.test(x.cache));

try {
console.log('① each route serves its file whole; ② a folder planted where it is named: a status that says nothing of a body, the next request whole');
{
  const real = await walk(require(path.join(REPO, RREL)));
  for (const x of real) {
    ok(x.whole.status === 200 && x.whole.same, `① ${x.route}: served whole (${x.whole.status}) — the leg reaches its site`, x.whole);
    ok(x.refused.status === 404 && saysNothing(x.refused), `② ${x.route}: its read failed before the first byte — a ${x.refused.status} that names no file, states no length or type of the body and keeps no cache lifetime (${J(x.refused)})`, x.refused);
    ok(x.next.status === 200 && x.next.same, `② ${x.route}: THE NEXT REQUEST is answered whole (${x.next.status})`, x.next);
  }
}
console.log('RED (a) each route\'s line before r11123; (b) the one reader keeping the cache lifetime');
{
  const before = await walk(ROUTES_BEFORE);
  const file = before.find((x) => x.route === 'a channel\'s file'), avatar = before.find((x) => x.route === 'an avatar'), emoji = before.find((x) => x.route === 'a custom emoji');
  ok(before.every((x) => x.refused.status === 500 && !saysNothing(x.refused)) && /Quarterly/.test(file.refused.cd || '') && /image\/png/.test(avatar.refused.type || '') && /emoji\.png/.test(emoji.refused.cd || '') && /max-age/.test(avatar.refused.cache || ''),
    `RED (a) — the line before (b5d29c6b6): each refusal still carries the body's headers — the file's name «${file.refused.cd}», the avatar's type «${avatar.refused.type}» and its day of cache «${avatar.refused.cache}», the emoji's «${emoji.refused.cd}»`, before.map((x) => x.refused));
  const cache = await walk(ROUTES_CACHE);
  ok(cache.every((x) => x.refused.status === 404 && /max-age/.test(x.refused.cache || '')), `RED (b) — the one reader keeping the cache lifetime: each refusal is kept by the browser as the body would have been (${cache.map((x) => x.refused.cache).join(' · ')})`, cache.map((x) => x.refused));
}
for (const x of copiesCensus(MK.files, MK.dir, REPO, { minCopies: 3, label: '' })) ok(x.pass, x.name, x.detail);
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 5).join(' · ') : e}`); }
report();
