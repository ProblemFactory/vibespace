#!/usr/bin/env node
// test-dav-failed-upload — A FAILED UPLOAD IS NO WORD TO DELETE THE FILE HERE (row B-7d92, 主开发 r19016 / r19017, lane bl-storage; src/webdav.js isSpoilt).
// The mount program on another machine sends a DELETE of the name one second after any upload that did not end well, to take away what it may have left. This hub leaves nothing (an upload takes
// its name only when it is whole), and it did what the DELETE said: the file that stood here before was gone, or a whole folder of that name.
//   ① a FOLDER here that has the name of a file coming in: the upload is refused, the DELETE behind it too, the folder and all below it stand. RED: the release's door
//   ② an upload cut off in the middle, one that the disk refuses, one still under way: the DELETE is refused with a plain sentence, the file stands, no temp file stays. RED: the same
//     One whose connection is gone while a slow drive is still asked for its place is a failed one, never one under way for ever; one that a storage refuses which is away for a moment, and back
//     for the DELETE. RED, both: the mark set behind those questions, where an upload begins
//   ③ nobody who means it is held up: behind an upload that lands the DELETE is done, also one that lands after others failed; with another pass; two minutes after the failure, counted from
//     its end and not from its start
//   ④ a hub that was stopped in the middle of the upload knows it by the temp file that it left, and an old one of these holds nobody. RED: without that look. Once an upload of the name has landed
//     that file holds nobody either (主开发 r19169), and the many that land push no failed one out. RED: each line as it was
// The real /dav over a real connection. Run: node scripts/test-dav-failed-upload.mjs
import { anchored, scratchDir } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { untilFact } from './lib/disk-answers.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url), express = require('express');
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ROOT = scratchDir('dav-failed-upload'), W = 'src/webdav.js', TEXT = fs.readFileSync(path.join(REPO, W), 'utf8');
const { ok, report } = checker(), J = JSON.stringify, MC = mutantCopies('dav-failed-upload', REPO), now = require(path.join(REPO, W)), P = fs.promises, clock = Date.now;
const REFUSES = 'if (sp) return', release = MC.load(W, anchored(TEXT, REFUSES, 'if (false) return', 'the release'), 'release');

let doors = 0; const open = [];
/** a shared folder behind the real /dav: `ask` sends one request with a pass; `cut` ends the connection in the middle of the upload; `part` sends the first half and → { rest(), cut() } */
const door = async (mod) => {
  const dir = path.join(ROOT, `share-${++doors}`), app = express(); fs.mkdirSync(path.join(dir, 'report', 'below'), { recursive: true }); fs.writeFileSync(path.join(dir, 'report', 'below', 'a.txt'), 'made here'); fs.writeFileSync(path.join(dir, 'notes.md'), 'the one here');
  mod.registerWebdav(app, { tokens: { resolve: (pass) => (pass ? { id: pass, root: dir, mode: 'rw' } : null) } }); const srv = await new Promise((r) => { const s = http.createServer(app).listen(0, '127.0.0.1', () => r(s)); }); open.push(srv); let conns = 0; srv.on('connection', (c) => { conns++; c.on('close', () => { conns--; }); });
  const send = (method, f, length, pass = 'one') => { let q; const said = new Promise((r) => { q = http.request({ port: srv.address().port, host: '127.0.0.1', method, path: `/dav/${encodeURIComponent(f)}`, headers: { Authorization: `Bearer ${pass}`, 'Content-Length': length } }, (a) => { let text = ''; a.setEncoding('utf8').on('data', (d) => { text += d; }).on('end', () => r({ status: a.statusCode, text })); }); q.on('error', () => r({ status: 0, text: '' })); }); return { q, said }; };
  const d = { dir, send, conns: () => conns, has: (f) => fs.existsSync(path.join(dir, f)), read: (f) => fs.readFileSync(path.join(dir, f), 'utf8'), temps: () => fs.readdirSync(dir).filter((n) => n.includes('.vsdav-')) };
  d.ask = (method, f, body = '', pass) => { const { q, said } = send(method, f, Buffer.byteLength(body), pass); q.end(body); return said; };
  d.part = async (f, pass) => { const { q, said } = send('PUT', f, 8, pass); q.write('half'); await untilFact(() => d.temps().length, 'the upload under way'); return { rest: () => { q.end('rest'); return said; }, cut: async () => { q.destroy(); await untilFact(() => !d.temps().length, 'its temp file gone'); return said; } }; };
  return d;
};

const folder = async (mod) => { const d = await door(mod), put = await d.ask('PUT', 'report', 'a file'), del = await d.ask('DELETE', 'report'); return { put: put.status, del: del.status, stands: d.has('report/below/a.txt') }; };
const cut = async (mod) => { const d = await door(mod); await (await d.part('notes.md')).cut(); const del = await d.ask('DELETE', 'notes.md'); return { del: del.status, text: del.text, stands: d.has('notes.md') && d.read('notes.md') === 'the one here', temps: d.temps().length }; };
{
  console.log('① A FOLDER OF THAT NAME');
  const r = await folder(now), red = await folder(release); ok(r.put === 409 && r.del === 409 && r.stands, 'the upload is refused, the DELETE behind it too: the folder and all below it stand', r); ok(red.put === 409 && red.del === 204 && !red.stands, 'RED (the release): the whole folder is gone', red);
}
{
  console.log('② THE FILE THAT STOOD HERE');
  const r = await cut(now), red = await cut(release); ok(r.del === 409 && r.stands && r.temps === 0 && r.text === 'The last upload of notes.md failed, so it was not deleted. Try again in two minutes.', 'an upload cut off in the middle: refused with a sentence, the file stands as it was', r); ok(red.del === 204 && !red.stands, 'RED (the release): the file is gone', red);
  const d = await door(now), rename = P.rename; P.rename = async (a, b) => { if (/\.vsdav-/.test(a)) throw Object.assign(new Error('ENOSPC'), { code: 'ENOSPC' }); return rename(a, b); }; const full = await d.ask('PUT', 'notes.md', 'new'); P.rename = rename; const del = await d.ask('DELETE', 'notes.md'), twice = await d.ask('DELETE', 'notes.md');
  ok(full.status === 500 && del.status === 409 && twice.status === 409 && d.read('notes.md') === 'the one here' && !d.temps().length, 'one that the disk refuses: the same, and for a DELETE that is sent once more', { full, del, twice });
  const u = await door(now), up = await u.part('notes.md'), mid = await u.ask('DELETE', 'notes.md'), end = await up.rest(); ok(mid.status === 409 && mid.text === 'notes.md is still being uploaded, so it was not deleted. Try again when that has ended.' && end.status === 204 && u.read('notes.md') === 'halfrest', 'one still under way: refused in words of its own, and the upload lands', { mid, end });
  const slow = async (mod) => { const s = await door(mod), real = P.realpath; let let1, asked = 0; const held = new Promise((r) => { let1 = r; }); P.realpath = async function (...a) { asked++; await held; return real.apply(this, a); };
    const { q, said } = s.send('PUT', 'notes.md', 8); q.write('half'); await untilFact(() => asked, 'the drive asked'); q.destroy(); await said; await untilFact(() => !s.conns(), 'the end of its connection'); P.realpath = real; let1(); await new Promise((r) => setTimeout(r, 30));
    const soon = await s.ask('DELETE', 'notes.md'), put = await s.ask('PUT', 'notes.md', 'whole'), del = await s.ask('DELETE', 'notes.md'); return { soon: soon.status, text: soon.text, put: put.status, del: del.status, gone: !s.has('notes.md') }; };
  const g = await slow(now), LATE = MC.load(W, anchored(anchored(TEXT, "    if (req.method === 'PUT') uploadOf(`${tok.id}\\0${target}`, res);", '', 'not before the questions'), "        case 'PUT': {\n", "        case 'PUT': {\n          uploadOf(`${tok.id}\\0${target}`, res);\n", 'where an upload begins'), 'too-late'), stuck = await slow(LATE); ok(g.soon === 409 && / failed, /.test(g.text) && g.put === 204 && g.del === 204 && g.gone, 'one whose connection ended while a slow drive was asked for its place: it failed, and one that lands behind it takes the mark away', g); ok(stuck.put === 204 && stuck.del === 409, 'RED (the mark set where the upload begins): under way for ever, the name can never be deleted again', stuck);
  const away = async (mod) => { const s = await door(mod), D = require(path.join(REPO, 'src/mount-door.js')); D.register({ pathBlocked: (p) => (p.startsWith(s.dir) ? s.dir : false) }); const put = await s.ask('PUT', 'notes.md', 'new'); D.register(null); const del = await s.ask('DELETE', 'notes.md'); return { put: put.status, del: del.status, stands: s.has('notes.md') && s.read('notes.md') === 'the one here' }; };
  const b = await away(now), low = await away(LATE); ok(b.put === 503 && b.del === 409 && b.stands, 'one that is refused because its storage is away for a moment, and the storage is back: the DELETE is refused, the file stands', b); ok(low.put === 503 && low.del === 204 && !low.stands, 'RED (the same copy): the file is gone', low);
}
{
  console.log('③ WHOEVER MEANS IT');
  const d = await door(now), put = await d.ask('PUT', 'notes.md', 'new'), del = await d.ask('DELETE', 'notes.md'); ok(put.status === 204 && del.status === 204 && !d.has('notes.md'), 'saved, and then deleted: done', { put, del });
  const a = await door(now); await (await a.part('notes.md')).cut(); await (await a.part('notes.md')).cut(); const lands = await a.ask('PUT', 'notes.md', 'whole'), then = await a.ask('DELETE', 'notes.md'); ok(lands.status === 204 && then.status === 204 && !a.has('notes.md'), 'two that failed and one that landed: the mark is gone', { lands, then });
  const b = await door(now); await (await b.part('notes.md')).cut(); const other = await b.ask('DELETE', 'notes.md', '', 'two'); ok(other.status === 204 && !b.has('notes.md'), 'with another pass: its own word', other);
  const c = await door(now), slow = await c.part('notes.md'), t0 = clock(); Date.now = () => clock() + 3600e3; await slow.cut(); const soon = await c.ask('DELETE', 'notes.md'); Date.now = () => clock() + 3600e3 + 121e3; const later = await c.ask('DELETE', 'notes.md'); Date.now = clock;
  ok(soon.status === 409 && later.status === 204 && !c.has('notes.md') && clock() - t0 < 60e3, 'an upload that failed after an hour: two minutes from its end, then done', { soon, later });
  const none = await (await door(now)).ask('DELETE', 'nothing.txt'); ok(none.status === 404, 'a name that is not here: as ever', none);
}
{
  console.log('④ A HUB THAT WAS STOPPED MEANWHILE');
  const after = async (mod, ageMs) => { const d = await door(mod), left = path.join(d.dir, 'notes.md.vsdav-0a1b2c3d'); fs.writeFileSync(left, 'half'); const at = (clock() - ageMs) / 1000; fs.utimesSync(left, at, at); const del = await d.ask('DELETE', 'notes.md'); return { del: del.status, stands: d.has('notes.md') }; };
  const fresh = await after(now, 5000), away = await after(now, 180e3), old = await after(now, 660e3), red = await after(MC.load(W, anchored(TEXT, "if (!first()) return '';", "return '';", 'no look'), 'no-look'), 5000);
  ok(fresh.del === 409 && fresh.stands && away.del === 409 && away.stands && old.del === 204 && !old.stands, 'the fresh temp file of the upload that its stop cut off is a mark, also behind three minutes of an update; an old one holds nobody', { fresh, away, old }); ok(red.del === 204 && !red.stands, 'RED (without that look): the file is gone', red);
  const landed = async (mod) => { const d = await door(mod); fs.writeFileSync(path.join(d.dir, 'notes.md.vsdav-0a1b2c3d'), 'half'); const put = await d.ask('PUT', 'notes.md', 'whole'), other = await d.ask('DELETE', 'notes.md', '', 'two'), del = await d.ask('DELETE', 'notes.md'); return { put: put.status, other: other.status, del: del.status, stands: d.has('notes.md') }; };
  const l = await landed(now), lr = await landed(MC.load(W, anchored(TEXT, ' && !first() && spoilt.get(key)', ' && spoilt.get(key)', 'the mark of one that landed goes at once'), 'landed-red'));
  ok(l.put === 204 && l.other === 409 && l.del === 204 && !l.stands, 'the program brought the file again and it landed: a DELETE of it is done, though the old temp file still lies there; one with another pass knows nothing of that and waits', l); ok(lr.put === 204 && lr.del === 409 && lr.stands, 'RED (that mark dropped as it lands): refused for an upload that ended well', lr);
  const many = async (text, tag) => { const d = await door(MC.load(W, anchored(text, 'spoilt.size > 2000', 'spoilt.size > 3', 'a bound of three'), tag)); await d.ask('PUT', 'one.txt', '1'); await (await d.part('notes.md')).cut(); for (const f of ['two.txt', 'three.txt', 'four.txt', 'five.txt']) await d.ask('PUT', f, 'x'); const del = await d.ask('DELETE', 'notes.md'); return { del: del.status, stands: d.has('notes.md') }; };
  const m = await many(TEXT, 'three'), mr = await many(anchored(TEXT, 'old ??= k; if (!v.at) { old = k; break; }', 'old = k; break;', 'the oldest goes'), 'three-red'); ok(m.del === 409 && m.stands, 'many uploads that land behind one that failed: its mark stays', m); ok(mr.del === 204 && !mr.stands, 'RED (the oldest goes, whatever it was): the file is gone', mr);
}
for (const s of open) { s.closeAllConnections(); s.close(); }
report();
