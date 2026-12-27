#!/usr/bin/env node
// test-draft-pictures.mjs — A MESSAGE THAT A STOP GIVES BACK BRINGS ITS PICTURES (row B-1e68, 主开发 r18246). Its words went back into the box, its pictures did not: «attach them again». Now they come out of the
// message's own card, in the step in which the words land, and stand as files of the hub beside the draft until they are sent or taken off (src/server/draft-pictures.js).
// THE RIG: the REAL list of messages, the REAL writer of a put-back (src/server/queue-putback.js), the REAL drafts and the REAL list of pictures on a scratch folder; the page is what its frames say. Every program's own
// record through the REAL bridge is test-stop-held's ⑥; what the box does with the rows is test-given-pictures'; both in a browser: test-draft-pictures-chrome.
//   ① the scene · ② a message without words · ③ what does not come back is said · ④ a second Stop, a ✕, a send, a hub that is killed, a list that is torn · ⑤ a history that is cut meanwhile
//   ⑥ the end and a Resume, a run found dead at the hub's start
//   ⑦ the door · ⑧ what a page says about them
// RED CONTROLS: copies of the product with ONE edit. Run: node scripts/test-draft-pictures.mjs
import { scratchDir, landingWriter, anchored } from './scratch.mjs';   // FIRST of the lib imports (§113)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { N, SS, J, mod, read, pool, chat, born, say as says, when, typed, said } from './lib/floor-hub.mjs';

const { ok, report } = checker(), require = createRequire(import.meta.url), REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const M = mutantCopies('draft-pictures', REPO), DP_REL = 'src/server/draft-pictures.js', PUT_REL = 'src/server/queue-putback.js', ROUTE_REL = 'src/routes/draft-pictures.js', WS_REL = 'src/ws-handler.js';
const DP = mod(DP_REL), PUT = mod(PUT_REL), RULE = mod('src/queue-putback.js'), { SyncStore } = mod('src/sync-store.js');
/** a RED copy: one edit of one file */
const red = (rel, from, to, tag) => M.load(rel, anchored(read(rel), from, to, tag), tag);
const is = (a, b) => J(a) === J(b), sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const section = async (name, fn) => { console.log(name); try { await fn(); } catch (e) { ok(false, `the section threw, its later legs did not run: ${e && e.stack}`); } };

// the read of a list REFUSED BY PLACEMENT (EIO) while its file is in REFUSE: never a real storage made to fail
const REFUSE = new Set(), realReadSync = fs.readFileSync, realRead = fs.promises.readFile, eio = () => Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' });
fs.readFileSync = function (p, ...a) { if (REFUSE.has(String(p))) throw eio(); return realReadSync.call(this, p, ...a); };
fs.promises.readFile = function (p, ...a) { if (REFUSE.has(String(p))) return Promise.reject(eio()); return realRead.call(this, p, ...a); };
const quiet = async (fn) => { const w = console.warn; console.warn = () => { }; try { return await fn(); } finally { console.warn = w; } };

/** made-up pictures: a head that says png, and bytes of their own */
const png = (n, fill) => Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.alloc(n, fill)]);
const A = png(300, 'a'), B = png(700, 'b'), C = png(1100, 'c');
const image = (b, type = 'image/png') => ({ type: 'image', source: { type: 'base64', media_type: type, data: b.toString('base64') } });

let hubs = 0, sent = 0, drops = 0;
/** so many of these rows do not come back */
const lostOf = (rows) => rows.reduce((n, r) => n + (r.lost || 0), 0);
/** a page that begins to show the run `id`: what it is told; of what does not come it tells the person, and answers that it did (src/lib/given-pictures.js) */
const opens = (pics, id) => { const all = pics.attachOf(id).draftPictures, off = all.filter((r) => r.lost); pics.takeOut(off.map((r) => r.id)); return { rows: all.length - off.length, lost: lostOf(off) }; };
/** one hub's time over an instance's folder */
function hubOn(dir = path.join(scratchDir('draft-pictures-hub'), String(++hubs)), { dp = DP, put = PUT, bound, writer = landingWriter(), now, roadOf } = {}) {
  fs.mkdirSync(dir, { recursive: true });
  const active = new Map(), frames = [], lines = [], log = (l) => lines.push(String(l));
  const drafts = new SyncStore('drafts', path.join(dir, 'drafts.json'), { clients: new Set() }, { saveDelay: 0, writer: landingWriter() });
  const pics = dp.create({ dataDir: dir, activeSessions: active, broadcastToSession: (s, id, m) => frames.push(JSON.parse(J(m))), writer, log, ...(bound ? { bound } : {}), ...(now ? { now } : {}), ...(roadOf ? { roadOf } : {}) });
  const putback = put.create({ getSyncStore: (n) => (n === 'drafts' ? drafts : null), activeSessions: active, log, pictures: () => pics });
  const hub = { dir, active, frames, lines, drafts, pics, putback, folder: path.join(dir, 'draft-pictures'), list: path.join(dir, 'draft-pictures.json') };
  hub.files = () => { try { return fs.readdirSync(hub.folder).sort(); } catch { return []; } };
  hub.saved = () => JSON.parse(realReadSync(hub.list, 'utf8')).data;
  hub.bytes = async (id, row) => { const r = await pics.open(id, row); if (!r || r.gone) return r; try { return await r.fh.readFile(); } finally { await r.fh.close(); } };
  /** a conversation of this hub, its list of messages and what its pages hear */
  hub.conv = (id, normalizer = N.createMessageManager('claude', id), pages = 1) => {
    const s = { mode: 'chat', backend: 'claude', name: 'made up', clients: new Map(pages ? [[{ readyState: 1, send() { } }, {}]] : []), buffer: '', _webuiId: id, _normalizer: normalizer }, ops = [];
    normalizer.onOp((op) => ops.push(op)); active.set(id, s);
    const c = { id, s, ops, box: () => drafts.get('chat:' + id) || '', rows: () => pics.rowsOf(id).filter((r) => !r.lost), marks: () => lostOf(pics.rowsOf(id)), told: () => frames.filter((f) => f.sessionId === id && f.type === 'draft-pictures').at(-1) || null, toast: () => ops.filter((o) => o.subtype === 'queue-putback').at(-1) || null };
    /** the person sends: words and pictures, as the page's frame lands in the list → the row that waits with the wrapper */
    c.send = (text, ...pictures) => {
      const msgId = `w-${++sent}`, blocks = pictures.map((p) => (Buffer.isBuffer(p) ? image(p) : p));
      N.feedLive(s, { type: 'user', message: { role: 'user', content: [...blocks, ...(text ? [{ type: 'text', text }] : [])] }, msgId, timestamp: new Date(1e12 + sent).toISOString(), _fromWebui: true });
      return { id: 'q-' + msgId, msgId, ts: sent, text, attachments: blocks.map(() => ({ type: 'image', mime: 'image/png', name: null })) };
    };
    /** the record of a Stop that took those rows out of the queue, by the hub's own gate: the writer first, then the list */
    c.stop = (rows, record = { type: 'queue_dropped', ...RULE.droppedRecordFor(rows, { dropId: `7-${++drops}`, turnId: null }) }) => { putback.onLiveRecord(s, id, record); N.feedLive(s, record); return record; };
    return c;
  };
  return hub;
}
const ids = (rows) => rows.map((r) => r.id), comes = (rows) => rows.map((r) => r.coming === true);

await section('① the scene: two messages wait, one of them with two pictures, and the person presses Stop', async () => {
  const scene = async (mods) => { const hub = hubOn(undefined, mods), c = hub.conv('run-1'), one = c.send('look at these', A, B), two = c.send('and go on'); c.stop([one, two]); const at = { box: c.box(), rows: c.rows(), told: c.told(), toast: c.toast(), files: hub.files() }; await hub.pics.idle(); return { hub, c, one, at }; };
  const { hub, c, one, at } = await scene();
  ok(at.box.startsWith('look at these') && at.box.includes('and go on') && at.files.length === 0, 'the words stand in the box in that step, before any file is written', at);
  ok(at.rows.length === 2 && is(comes(at.rows), [true, true]) && is(at.rows.map((r) => r.bytes), [A.length, B.length]) && is(at.told.rows, at.rows) && new Set(ids(at.rows)).size === 2, '…and every page is told both pictures at once, as on their way', at);
  ok(at.toast.n === 2 && at.toast.back === 2 && at.toast.images === 0, 'the toast says two messages and two pictures, and asks for none to be attached again', at.toast);
  const rows = c.rows();
  ok(is(ids(rows), ids(at.rows)) && is(comes(rows), [false, false]) && is(c.told().rows, rows), 'their files stand: the same rows, in their order, and the pages hear it', rows);
  ok(is(hub.files(), [`${sha(A)}.png`, `${sha(B)}.png`].sort()) && (fs.statSync(hub.folder).mode & 0o777) === 0o700 && hub.files().every((f) => (fs.statSync(path.join(hub.folder, f)).mode & 0o777) === 0o600), 'two files, each named by its content, for the owner\'s eyes alone', hub.files());
  ok(is(hub.saved(), { 'chat:run-1': rows.map((r, i) => ({ id: r.id, sha: sha([A, B][i]), mediaType: 'image/png', bytes: r.bytes, name: '', msgId: one.msgId })) }), '…and the list on the disk says which conversation each is of, and of which message', hub.saved());
  ok((await hub.bytes('run-1', rows[0].id)).equals(A) && (await hub.bytes('run-1', rows[1].id)).equals(B), 'what is read back is what was sent, byte for byte');
  // the blocks are looked for by the message's id: a look that walks the list is seen here
  const list = c.s._normalizer, cards = list.messages; let walked = 0;
  Object.defineProperty(list, 'messages', { configurable: true, get() { walked++; return cards; } });
  const found = list.picturesOf(one.msgId); delete list.messages; list.messages = cards;
  ok(found.length === 2 && walked === 0, 'the hub finds them by the message\'s id: the conversation is not walked', { found: found.length, walked });
  const r = await scene({ put: red(PUT_REL, "land(session, 'chat:' + id, d, store); bring(session, id, d);", "land(session, 'chat:' + id, d, store);", 'words alone') });
  ok(r.at.box === at.box && r.at.rows.length === 0 && r.at.toast.images === 2, 'RED (nobody asks the card): the words come alone, and two pictures are to be attached again', r.at);
});

await section('② a message without words', async () => {
  const hub = hubOn(), c = hub.conv('run-1'); c.stop([c.send('', A)]);
  ok(c.box() === '' && c.rows().length === 1 && c.toast().n === 0 && c.toast().back === 1 && c.toast().alone === 1 && c.toast().images === 0, 'its picture comes back, and the toast names it: no other count says that anything did', { toast: c.toast(), rows: c.rows() });
  await hub.pics.idle();
  ok((await hub.bytes('run-1', c.rows()[0].id)).equals(A), '…and stands');
});

await section('③ what does not come back is said, as before', async () => {
  const miss = async (blocks, opt = {}, edit = (x) => x) => { const hub = hubOn(undefined, opt), c = hub.conv('run-1'), row = edit(c.send('words', ...blocks), c); c.stop([row]); const toast = c.toast(); await hub.pics.idle(); return { images: toast.images, n: toast.n, rows: c.rows().length, files: hub.files().length, lost: c.marks() }; };
  const cases = {
    'a message whose card this hub does not have': await miss([A], {}, (row) => ({ ...row, msgId: 'w-of-another-life' })),
    'a card that keeps no bytes': await miss([A], {}, (row, c) => { for (const m of c.s._normalizer.messages) for (const b of m.content) if (b.type === 'image') delete b.data; return row; }),
    'a kind of picture that no box takes': await miss([image(A, 'image/bmp')]),
  };
  for (const [what, r] of Object.entries(cases)) ok(is(r, { images: 1, n: 1, rows: 0, files: 0, lost: 0 }), `${what}: the words come, and the picture is to be attached again`, r);

  // THE BOUND, by rows and by bytes, of a conversation and of all
  const small = (over) => ({ bound: { rows: 100, bytes: 1e6, allRows: 1000, allBytes: 1e6, ...over } });
  const bounds = { 'two rows of a conversation': { rows: 2 }, 'two rows in all': { allRows: 2 }, 'as many bytes of a conversation as two of them have': { bytes: A.length + B.length }, 'as many bytes in all': { allBytes: A.length + B.length } };
  for (const [what, over] of Object.entries(bounds)) { const r = await miss([A, B, C], small(over)); ok(is(r, { images: 1, n: 1, rows: 2, files: 2, lost: 0 }), `room for ${what}: two of three come back, one is to be attached again`, r); }
  // …where all of them together are at the bound, the box of a run that ended and was not resumed gives its pictures up, and whoever resumes that one is told
  const crowd = async (ended, dp, roadOf) => {
    const hub = hubOn(undefined, { ...small({ allRows: 2 }), ...(dp ? { dp } : {}), ...(roadOf ? { roadOf } : {}) }), old = hub.conv('run-old'); old.stop([old.send('one', A, B)]); await hub.pics.idle(); if (ended) hub.active.delete('run-old');
    const c = hub.conv('run-1'); c.stop([c.send('two', C)]); await hub.pics.idle(); await new Promise((r) => setImmediate(r)); await hub.pics.idle(); const next = hub.conv('run-next', undefined, 0); hub.putback.goesOn('run-next', 'run-old');
    return { images: c.toast().images, rows: c.rows().length, old: hub.pics.rowsOf(ended ? 'run-next' : 'run-old').filter((r) => !r.lost).length, files: hub.files().length, lost: opens(hub.pics, 'run-next').lost, again: opens(hub.pics, 'run-next').lost, words: next.box().trim() };
  };
  const full = await crowd(true), busy = await crowd(false), rf = await crowd(false, red(DP_REL, ' && ended(k.slice(5)));', ');', 'a running one too'));
  ok(is(full, { images: 0, rows: 1, old: 0, files: 1, lost: 2, again: 0, words: 'one' }), 'the bound of all is full: a run that ended gives its box\'s pictures up for the newer one, and its next run\'s first page is told of both, once', full);
  ok(busy.images === 1 && busy.rows === 0 && busy.old === 2, '…a conversation that goes on gives up nothing: the newer one is to be attached again', busy);
  ok(rf.old === 0, 'RED (whoever is oldest): a running conversation loses what stands in its box', rf);
  const roads = (id) => (id === 'run-old' ? 'machine' : null), way = await crowd(true, null, roads), rw = await crowd(true, red(DP_REL, ' && !roadOf(id);', ';', 'no road asked'), roads);
  ok(way.images === 1 && way.rows === 0 && way.old === 2 && way.lost === 0, '…nor does one that a restart has not brought back yet: its road is open', way);
  ok(rw.old === 0 && rw.lost === 2, 'RED (the road not asked): it loses what stands in its box while its machine comes back', rw);
  const wide = red(DP_REL, 'if (!room(key, bytes)) { full++; return; }', '', 'no bound'), rb = await miss([A, B, C], { dp: wide, ...small({ rows: 2 }) });
  ok(rb.rows === 3 && rb.images === 0, 'RED (nobody asks for room): the list grows past its bound', rb);
  ok(DP.BOUND.rows === 100 && DP.BOUND.bytes >= mod('src/image-attach-rule.js').CARRY_B64 * 0.75 && DP.BOUND.allBytes === 8 * DP.BOUND.bytes, 'the bound of a conversation holds one whole message of pictures and more', DP.BOUND);

  // THE LIST IS NOT READ: it is no empty one
  const unread = async (mods) => {
    const first = hubOn(), c1 = first.conv('run-1'); c1.stop([c1.send('before', A)]); await first.pics.idle(); const was = realReadSync(first.list, 'utf8');
    REFUSE.add(first.list); const hub = await quiet(() => hubOn(first.dir, mods)), c = hub.conv('run-1');
    await quiet(async () => { c.stop([c.send('and after', B)]); await hub.pics.idle(); await hub.pics.sweep(); });
    const r = { images: c.toast().images, rows: c.rows().length, says: hub.pics.attachOf('run-1'), box: c.box().startsWith('and after'), files: hub.files(), same: realReadSync(hub.list, 'utf8') === was };
    REFUSE.delete(first.list); await quiet(() => hub.pics.store._hold.again()); await hub.pics.idle();
    return { ...r, then: c.rows().length, told: c.told() && c.told().rows.length };
  };
  const u = await unread(), ru = await unread({ dp: red(DP_REL, 'const held = store.held() ? [] : picturesOf(it.msgId)', 'const held = picturesOf(it.msgId)', 'an unread list takes') });
  ok(u.images === 1 && u.rows === 0 && u.box && is(u.files, [`${sha(A)}.png`]) && u.same, 'the list cannot be read: the words come, the picture is to be attached again; the list on the disk and the file it names stay as they are', u);
  ok(is(u.says, {}) && u.then === 1 && u.told === 1, '…a page that asks meanwhile hears nothing, not «none»; and once it reads, its row is there, and the page is told', u);
  const rs0 = await unread({ dp: red(DP_REL, '(store.held() ? {} : { draftPictures: rowsOf(id) })', '({ draftPictures: rowsOf(id) })', 'says none') }); ok(is(rs0.says, { draftPictures: [] }), 'RED (an unread list says «none»): the page takes the pictures out of its box', rs0.says);
  ok(ru.images === 0 && ru.rows === 0, 'RED (taken all the same): the toast asks for nothing, and no picture is there', ru);

  // THE DISK REFUSES: a file stands where the folder should be
  const hub = hubOn(), c = hub.conv('run-1'); fs.writeFileSync(hub.folder, 'no folder'); c.stop([c.send('words', A, B)]); const at = c.rows().length; await hub.pics.idle();
  ok(at === 2 && c.rows().length === 0 && is(hub.frames.map((f) => lostOf(f.rows)), [0, 1, 2]) && c.box().startsWith('words') && hub.lines.filter((l) => l.includes('was not written')).length === 2, 'a disk that takes no file: the words stand, and the pages hear of each picture that it does not come after all', hub.frames);
});

await section('④ a second Stop, a ✕, a send, a hub that is killed', async () => {
  {
    const hub = hubOn(), c = hub.conv('run-1'); c.stop([c.send('one', A, B)]); const first = ids(c.rows()); c.stop([c.send('two', C)]);
    const rows = c.rows(); ok(rows.length === 3 && is(ids(rows).slice(0, 2), first) && rows.every((r) => r.coming), 'a second Stop before the first one\'s files stand: all three are on their way', rows);
    // …the person takes one off meanwhile, and sends the message with another
    hub.pics.takeOut([rows[1].id]); const off = c.told().rows.length; hub.pics.takeOut([rows[0].id]); await hub.pics.idle();
    ok(off === 2 && is(ids(c.rows()), [rows[2].id]) && is(hub.files(), [`${sha(C)}.png`]) && hub.frames.every((f) => lostOf(f.rows) === 0), 'two of them are taken off while they come: no row and no file of theirs is left, and nobody is told that one was lost', { files: hub.files(), rows: c.rows() });
  }
  {
    // the same picture in two conversations, and twice in one
    const two = async (mods) => { const hub = hubOn(undefined, mods), a = hub.conv('run-a'), b = hub.conv('run-b'); a.stop([a.send('one', A, A)]); b.stop([b.send('two', A)]); await hub.pics.idle(); const files = hub.files().length; hub.pics.takeOut(ids(a.rows())); await hub.pics.idle(); await new Promise((r) => setImmediate(r)); await hub.pics.idle(); return { hub, a, b, files, after: hub.files().length }; };
    const t = await two(); ok(t.files === 1 && t.after === 1 && t.a.rows().length === 0 && (await t.hub.bytes('run-b', t.b.rows()[0].id)).equals(A), 'the same picture three times is one file, and it stands as long as one row names it', t.files);
    t.hub.pics.takeOut(ids(t.b.rows())); await new Promise((r) => setImmediate(r)); await t.hub.pics.idle(); ok(t.hub.files().length === 0, '…the last row takes it along', t.hub.files());
    const r = await two({ dp: red(DP_REL, 'files.filter((f) => !named.has(f) && (', 'files.filter((f) => (', 'whoever names it') }); ok(r.after === 0 && is(await r.hub.bytes('run-b', r.b.rows()[0].id), { gone: true }), 'RED (nobody looks who else names it): the other conversation loses its picture', r.after);
  }
  {
    // the list without the row does not reach the disk: the list that stands there still names the file
    const deaf = () => { const w = landingWriter(); let shut = false; return { w: { ...w, dirty: (f, o) => { if (!shut) w.dirty(f, o); }, durable: async () => !shut }, shut: () => { shut = true; } }; };
    const cut = async (dp) => { const d = deaf(), hub = hubOn(undefined, { writer: d.w, ...(dp ? { dp } : {}) }), c = hub.conv('run-1'); c.stop([c.send('one', A)]); await hub.pics.idle(); d.shut(); hub.pics.takeOut(ids(c.rows())); await new Promise((r) => setImmediate(r)); await hub.pics.idle(); const next = hubOn(hub.dir), n = next.conv('run-1'); await next.pics.idle(); return { rows: n.rows().length, file: n.rows().length ? Buffer.isBuffer(await next.bytes('run-1', n.rows()[0].id)) : null }; };
    const k = await cut(), rk = await cut(red(DP_REL, "(ok ? inLine('the removal of a file'", "(true ? inLine('the removal of a file'", 'the file first'));
    ok(k.rows === 1 && k.file === true, 'taken off, and the hub is killed before the list is on the disk: the next one has the row and its file', k);
    ok(rk.rows === 1 && rk.file === false, 'RED (the file goes first): a row without its file', rk);
  }
  {
    // killed between a file and its row, and between the words and the file
    const start = async (dp) => {
      const old = hubOn(), c1 = old.conv('run-1'); c1.stop([c1.send('one', A)]); await old.pics.idle();
      const lay = (name, age) => { const f = path.join(old.folder, name); fs.writeFileSync(f, 'x'); const t = (Date.now() - age) / 1000; fs.utimesSync(f, t, t); return name; };
      const left = [lay(`${sha(B)}.png`, 120000), lay('.0123456789abcdef.tmp', 120000)], young = lay(`${sha(C)}.png`, 1000), foreign = lay('a note of mine.txt', 120000), named = `${sha(A)}.png`; const t = Date.now() / 1000 - 9999; fs.utimesSync(path.join(old.folder, named), t, t);
      const hub = hubOn(old.dir, dp ? { dp } : {}); await hub.pics.idle(); return { files: hub.files(), left, stay: [young, foreign, named].sort(), rows: hub.pics.rowsOf('run-1').length };
    };
    const s = await start(), rs = await start(red(DP_REL, 'files.filter((f) => !named.has(f) && (', 'files.filter((f) => (', 'every old one'));
    ok(is(s.files, s.stay) && s.rows === 1, 'files that no row names are removed at the next start: not one a minute young, not one of another name, not one a row names', s);
    ok(!rs.files.includes(`${sha(A)}.png`), 'RED (nobody asks the list): the picture of a draft goes', rs.files);
    const killed = async (dp) => { const hub = hubOn(undefined, dp ? { dp } : {}), c = hub.conv('run-1'); c.stop([c.send('one', A, B)]); hub.pics.store.flush(); const promised = c.rows().length, next = hubOn(hub.dir, dp ? { dp } : {}), r = { promised, unsaid: lostOf(next.pics.attachOf('run-1').draftPictures), first: opens(next.pics, 'run-1'), second: opens(next.pics, 'run-1') }; await hub.pics.idle(); await next.pics.idle(); return r; };
    const k = await killed(), rk = await killed(red(DP_REL, "lay(key, [...allAt(key), { id: c.id, lost: 1, msgId }]);", '', 'no mark'));
    ok(is(k, { promised: 2, unsaid: 2, first: { rows: 0, lost: 2 }, second: { rows: 0, lost: 0 } }), 'killed while two pictures were on their way: the next hub promises neither, and tells of two until a page says that the person was told; then nobody hears it again', k);
    ok(rk.first.lost === 0, 'RED (nothing marked while they come): they are gone, and nobody is told', rk);
  }
  {
    // the list itself is torn: it starts empty, its bytes are kept aside, and what they name stays
    const torn = async (dp) => {
      const old = hubOn(), c = old.conv('run-1'); c.stop([c.send('one', A, B)]); await old.pics.idle(); old.pics.store.flush(); const text = realReadSync(old.list, 'utf8'); fs.writeFileSync(old.list, text.slice(0, text.length - 20));
      const lay = (name) => { const t = Date.now() / 1000 - 9999; fs.utimesSync(path.join(old.folder, name), t, t); }; fs.writeFileSync(path.join(old.folder, `${sha(C)}.png`), 'x'); for (const n of old.files()) lay(n);
      return quiet(async () => { const hub = hubOn(old.dir, dp ? { dp } : {}); for (let i = 0; i < 400 && hub.pics.store.held(); i++) await new Promise((r) => setTimeout(r, 5)); await hub.pics.idle(); return { rows: hub.pics.rowsOf('run-1').length, files: hub.files(), aside: fs.readdirSync(old.dir).filter((n) => n.startsWith('draft-pictures.json.corrupt-')).length }; });
    };
    const t = await torn(), rt = await torn(red(DP_REL, "(f.startsWith('.') || !copies.names(f.slice(0, 64)))", 'true', 'the kept copy not asked'));
    ok(is(t, { rows: 0, files: [`${sha(A)}.png`, `${sha(B)}.png`].sort(), aside: 1 }), 'the list is torn: nothing that its kept copy names is removed, a file that nobody names is', t);
    ok(rt.files.length === 0, 'RED (the kept copy not asked): one bad write costs every picture of every box', rt.files);
  }
  {
    // the record of one Stop read twice, by two lives of the hub
    const hub = hubOn(), c = hub.conv('run-1'), row = c.send('one', A, B), record = c.stop([row]); await hub.pics.idle();
    const next = hubOn(hub.dir), n = next.conv('run-1'); N.feedLive(n.s, { type: 'user', message: { role: 'user', content: [image(A), image(B), { type: 'text', text: 'one' }] }, msgId: row.msgId, timestamp: new Date(1e12).toISOString(), _fromWebui: true });
    n.stop(null, record); await next.pics.idle(); ok(n.rows().length === 2 && n.toast().images === 0, 'the same put-back read by the next hub too: its two pictures are there once', n.rows());
    // …and where the first one was killed before their files stood
    const cut = hubOn(), k = cut.conv('run-1'), kr = k.send('one', A, B), record2 = k.stop([kr]); cut.pics.store.flush(); const after = hubOn(cut.dir), a = after.conv('run-1'); N.feedLive(a.s, { type: 'user', message: { role: 'user', content: [image(A), image(B), { type: 'text', text: 'one' }] }, msgId: kr.msgId, timestamp: new Date(1e12).toISOString(), _fromWebui: true });
    a.stop(null, record2); await after.pics.idle(); ok(a.rows().length === 2 && a.toast().images === 0 && a.marks() === 0, '…they come then, and none is told as lost', a.rows()); await cut.pics.idle();
  }
  {
    // a row whose file is not the one that was written
    const spoil = async (how, dp) => { const hub = hubOn(undefined, dp ? { dp } : {}), c = hub.conv('run-1'); c.stop([c.send('one', A, B)]); await hub.pics.idle(); how(path.join(hub.folder, `${sha(A)}.png`), hub); const got = await hub.bytes('run-1', c.rows()[0].id); return { got: Buffer.isBuffer(got) ? 'bytes' : got, rows: c.rows().length, lost: lostOf(c.told().rows) }; };
    const link = (f, hub) => { const other = path.join(hub.dir, 'another file'); fs.writeFileSync(other, png(300, 'z')); fs.unlinkSync(f); fs.symlinkSync(other, f); };
    for (const [what, how] of [['gone', (f) => fs.unlinkSync(f)], ['cut short', (f) => fs.truncateSync(f, 9)], ['a link to another file', link]]) { const r = await spoil(how); ok(is(r, { got: { gone: true }, rows: 1, lost: 1 }), `its file is ${what}: that row goes, the pages are told of one, and the other one stays`, r); }
    const rl = await spoil(link, red(DP_REL, 'fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW', 'fs.constants.O_RDONLY', 'follows a link')); ok(rl.got === 'bytes', 'RED (a link is followed): another file is served', rl);
  }
});

await section('⑤ the hub lets the oldest cards of a long conversation go meanwhile, and writes a large picture in pieces', async () => {
  const T = mod('src/server/history-trim.js'), HW = mod('src/history-weight.js'), SEARCH = mod('src/server/search-index.js'), live = new Map(), facts = SS.trimFacts;
  SEARCH.use({ sentTo: () => Infinity, noteLive() { } }); SS.trimFacts = async () => { }; T.wire({ activeSessions: live, serverSetting: (k) => (k === 'history.trimWindow' ? true : undefined) });
  const weightOf = (cards) => cards.reduce((n, m) => n + HW.recordWeight(m), 0), cut = async (w) => { const keep = weightOf(w.list().slice(-150)); T.seams({ window: { keep, trimAt: Math.round(weightOf(w.list()) * 0.8) }, journal() { } }); return T.trim(w.session, w.sid); };
  try {
    const hub = hubOn(); let c = null, row = null;
    const w = await born(chat(600), { at: (i, x) => { if (i !== 300) return; c = hub.conv(x.sid, x.mm()); x.session._webuiId = x.sid; row = c.send('it waits', A); N.feedLive(c.s, { type: 'queue_changed', items: [{ id: row.id, msgId: row.msgId, preview: 'it waits', ts: 1, kind: 'user' }], verbs: [] }); } });
    const n = w.list().length, chip = () => (w.list().find((m) => m.webuiMsgId === row.msgId || (w.mm().userMessageIds.get(row.msgId) === m.id)) || {}).queueState || null, before = chip(), why = await cut(w);
    ok(w.list().length < n && !!w.session._historyFloor && before === 'queued' && chip() === 'queued' && w.mm().picturesOf(row.msgId).length === 1, 'a message that waits with its picture since the middle of a long conversation: the oldest cards go, its card stays, picture and all', { why, n, left: w.list().length, before, now: chip() });
    c.stop([row]); const rows = c.rows();
    // …a moment later its card is gone with others: what was taken is held by nobody else
    for (const m of w.list()) if (Array.isArray(m.content)) for (const b of m.content) if (b.type === 'image') b.data = '';
    for (let i = 0; i < 300; i++) says(w, i % 5 ? said(when(700 + i), `msg_late${i}`, `answer ${i}`) : typed(when(700 + i), `question ${i}`)); await cut(w); await hub.pics.idle();
    ok(rows.length === 1 && c.toast().images === 0 && (await hub.bytes(c.id, rows[0].id)).equals(A), 'given back, and its card is let go before the file stands: the picture is whole', { rows, toast: c.toast() });
  } finally { T.seams(); T.stop(); SS.trimFacts = facts; }

  // a picture of some 3 MiB: how much of it is turned into bytes in one step
  const big = png(3 * 1024 * 1024, 'd'), probe = await fs.promises.open(path.join(scratchDir('draft-pictures-hub'), 'probe'), 'w'), H = Object.getPrototypeOf(probe), real = H.appendFile; await probe.close();
  const steps = async (dp) => { const seen = []; H.appendFile = function (b, ...a) { seen.push(b.length); return real.call(this, b, ...a); }; try { const hub = hubOn(undefined, dp ? { dp } : {}), c = hub.conv('run-1'); c.stop([c.send('one', big)]); await hub.pics.idle(); return { most: Math.max(...seen), steps: seen.length, whole: (await hub.bytes('run-1', c.rows()[0].id)).equals(big) }; } finally { H.appendFile = real; } };
  const s = await steps(), rs = await steps(red(DP_REL, 'const SLICE = 256 * 1024;', 'const SLICE = 1024 * 1024 * 1024;', 'in one piece'));
  ok(s.whole && s.most === DP.SLICE * 3 / 4 && s.steps === Math.ceil(big.length / s.most), 'three MiB are written in pieces of 192 KiB, the loop is free between two', s);
  ok(rs.whole && rs.steps === 1 && rs.most === big.length, 'RED (in one piece): the hub answers nobody until all of it is turned', rs);
});

await section('⑥ the end of a run, and a Resume', async () => {
  const CID = 'c0000000-0000-4000-8000-000000000001', leftOf = (rows) => ({ type: 'queue_dropped', ...RULE.droppedRecordFor(rows, { dropId: `7-end-${++drops}`, turnId: null }), by: 'exit' });
  const resume = async (words, when_, put) => {
    const hub = hubOn(undefined, put ? { put } : {}), a = hub.conv('run-a'); a.stop([a.send(words, A)]); if (when_ === 'after') await hub.pics.idle(); const was = ids(a.rows());
    hub.active.delete('run-a'); const b = hub.conv('run-b'); hub.putback.goesOn('run-b', 'run-a'); const told = b.told(); await hub.pics.idle();
    return { hub, was, now: ids(b.rows()), left: a.rows().length, told: told ? told.rows.length : 0, box: b.box().startsWith(words), got: b.rows().length ? (await hub.bytes('run-b', b.rows()[0].id)).equals(A) : null, old: await hub.pics.open('run-a', was[0]) };
  };
  for (const [what, words, at] of [['with words', 'go on', 'after'], ['of a message without words', '', 'after'], ['still on its way', 'go on', 'at once']]) {
    const r = await resume(words, at); ok(is(r.now, r.was) && r.left === 0 && r.told === 1 && r.box && r.got === true && r.old === null, `a picture ${what}: it goes on into the box of the conversation's next run, under its own id`, { now: r.now, was: r.was, left: r.left, told: r.told });
  }
  const rr = await resume('go on', 'after', red(PUT_REL, 'pictures()?.goesOn(id, from);', '', 'the words alone go on'));
  ok(rr.now.length === 0 && rr.left === 1 && rr.box, 'RED (the words go on alone): the picture stands under a run that nobody shows', rr.now);

  // the program ends with a message that waited: its wrapper's file says so, its card has the picture
  const hub = hubOn(), c = hub.conv('run-1'), row = c.send('it waited', A), facts = hub.putback.atEnd(c.s, 'run-1', leftOf([row]), CID); await hub.pics.idle();
  ok(facts.n === 1 && facts.images === 0 && c.rows().length === 1 && c.box().startsWith('it waited'), 'the end of a program gives a waiting message back with its picture', { facts, rows: c.rows() });
  // …it is listed no more while the file is still being written: the pages that show its end hear what became of it; with no page there, the first one of its next run
  const ends = async (broken, pages, dp) => {
    const h = hubOn(undefined, dp ? { dp } : {}), e = h.conv('run-1', undefined, pages); if (broken) fs.writeFileSync(h.folder, 'no folder'); h.putback.atEnd(e.s, 'run-1', leftOf([e.send('it waited', A)]), CID); h.active.delete('run-1'); await h.pics.idle();
    const all = e.told().rows, off = all.filter((r) => r.lost), heard = { rows: all.filter((r) => !r.lost).map((r) => r.coming === true), lost: lostOf(off) }; h.pics.takeOut(off.map((r) => r.id)); h.conv('run-2', undefined, 0); h.putback.goesOn('run-2', 'run-1'); return { heard, next: opens(h.pics, 'run-2') };
  };
  const stands = await ends(false, 1), breaks = await ends(true, 1), alone = hubOn(); { const e = alone.conv('run-1', undefined, 0); fs.writeFileSync(alone.folder, 'no folder'); alone.putback.atEnd(e.s, 'run-1', leftOf([e.send('it waited', A)]), CID); alone.active.delete('run-1'); await alone.pics.idle(); alone.conv('run-2', undefined, 0); alone.putback.goesOn('run-2', 'run-1'); }
  ok(is(stands, { heard: { rows: [false], lost: 0 }, next: { rows: 1, lost: 0 } }) && is(breaks, { heard: { rows: [], lost: 1 }, next: { rows: 0, lost: 0 } }), 'ended before the file stands: its pages still hear that it stands, or that it does not come', { stands, breaks });
  ok(is([alone.frames.length, opens(alone.pics, 'run-2'), opens(alone.pics, 'run-2')], [0, { rows: 0, lost: 1 }, { rows: 0, lost: 0 }]), '…no page was there: the first page of its next run is told, once', alone.frames);
  const re = await ends(false, 1, red(DP_REL, ' || p.session);', ' || null);', 'the listed ones alone')); ok(is(re.heard.rows, [true]), 'RED (only what is listed is told): its page waits for a picture that stands', re.heard);

  // THE HUB STARTS AND FINDS A RUN DEAD: its wrapper's file says what waited; there is no card and no page
  const dead = async (put) => { const old = hubOn(), o = old.conv('run-1'), rows = [o.send('it waited', A, B)], h = hubOn(undefined, put ? { put } : {}); h.putback.atEnd({ backend: 'claude' }, 'run-1', leftOf(rows), CID); const b = h.conv('run-2', undefined, 0); h.putback.goesOn('run-2', 'run-1'); return { box: b.box().trim(), first: opens(h.pics, 'run-2'), second: opens(h.pics, 'run-2') }; };
  const found = await dead(), rd = await dead(red(PUT_REL, '{ owe: !cards }', '{ }', 'nothing owed'));
  ok(is(found, { box: 'it waited', first: { rows: 0, lost: 2 }, second: { rows: 0, lost: 0 } }), 'a run found dead at the hub\'s start: its words go on, and the first page of its next run is told of two pictures', found);
  ok(rd.first.lost === 0 && rd.box === 'it waited', 'RED (as before): the words stand there, and nobody says that two pictures were with them', rd);

  // …and a run that nobody can resume ends with what it had
  const last = hub.conv('run-2'); last.stop([last.send('before', B)]); await hub.pics.idle(); const had = last.rows().length, end = hub.putback.atEnd(last.s, 'run-2', leftOf([last.send('it waited', C)]), null); await new Promise((r) => setImmediate(r)); await hub.pics.idle();
  ok(had === 1 && end.lost === true && last.rows().length === 0 && is(hub.files(), [`${sha(A)}.png`]), 'a run without a conversation of its own: nobody can resume it, and its pictures end with it', { end, files: hub.files() });
});

await section('⑦ the door', async () => {
  const express = require('express'), { doorClassOf } = mod('src/door.js');
  const hub = hubOn(), c = hub.conv('run-1'); hub.conv('run-2'); c.stop([c.send('one', A, B)]); await hub.pics.idle(); const [a, b] = ids(c.rows());
  const app = express(); mod(ROUTE_REL).registerDraftPictureRoutes(app, { pictures: hub.pics });
  const server = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  const get = async (at, headers = {}) => { const r = await fetch(`http://127.0.0.1:${server.address().port}/api/draft-picture/${at}`, { headers }), body = Buffer.from(await r.arrayBuffer()); let code = null; try { code = JSON.parse(body).code; } catch { } return { status: r.status, code, body, h: r.headers }; };
  try {
    const got = await get(`run-1/${a}`);
    ok(got.status === 200 && got.body.equals(A) && got.h.get('content-type') === 'image/png' && got.h.get('content-length') === String(A.length) && got.h.get('x-content-type-options') === 'nosniff' && /no-store/.test(got.h.get('cache-control')), 'the picture, whole, by its own type, kept by no browser', got.status);
    const said_ = {}; for (const [what, at, h] of [['another run', `run-2/${a}`], ['no such row', `run-1/${'0'.repeat(18)}`], ['no id', 'run-1/x'], ['a way out of the folder', `run-1/${encodeURIComponent('../draft-pictures')}`], ['a way out of the run', `${encodeURIComponent('../run-1')}/${a}`], ['a bearer', `run-1/${a}`, { authorization: 'Bearer made-up' }]]) { const r = await get(at, h); said_[what] = `${r.status} ${r.code}`; }
    ok(is(said_, { 'another run': '404 unknown', 'no such row': '404 unknown', 'no id': '400 bad_place', 'a way out of the folder': '400 bad_place', 'a way out of the run': '400 bad_place', 'a bearer': '403 bearer_refused' }), 'asked for under another run, by an id that is none, or with a bearer: refused by name', said_);
    fs.unlinkSync(path.join(hub.folder, `${sha(B)}.png`)); const gone = await get(`run-1/${b}`), again = await get(`run-1/${b}`);
    ok(gone.status === 410 && gone.code === 'gone' && again.status === 404 && is(ids(c.rows()), [a]), 'its file is gone: said once, and the row goes', [gone.status, again.status]);
  } finally { server.closeAllConnections?.(); await new Promise((r) => server.close(r)); }
  const kind = (headers) => doorClassOf({ method: 'GET', path: `/api/draft-picture/run-1/${a}`, headers }, { enabled: true }).kind;
  ok(kind({}) === 'page' && kind({ authorization: 'Bearer made-up' }) === 'page', 'it is no door of its own: the owner\'s sign-in answers in front of it, for a shared page and a paired one as for anybody', kind({}));
});

await section('⑧ what a page says about them', async () => {
  const WSH = require(path.join(REPO, WS_REL));
  const world = async (Wsh, answer) => {
    const hub = hubOn(), c = hub.conv('run-1'); c.stop([c.send('one', A, B)]); await hub.pics.idle(); DP.install(hub.pics);
    const on = {}, wss = { _heartbeatTimer: true, clients: new Set(), on: (ev, fn) => { on[ev] = fn; } }, h = {}, heard = [], sock = { readyState: 1, bufferedAmount: 0, send: (t) => heard.push(JSON.parse(t)), on: (ev, fn) => { h[ev] = fn; }, ping() { }, terminate() { }, close() { } };
    Wsh.registerWsHandler(wss, new Proxy({ activeSessions: hub.active, WS_OPEN: 1, fs, path, telemetry: { record() { } }, sendUserInput: () => answer, serverNotice: () => 1, activeSessionsPayload: () => [], broadcastActiveSessions() { }, broadcastToSession() { }, refreshWebuiPids() { }, readSessionMeta: () => ({}), writeSessionMeta: () => Promise.resolve(true), readLayouts: () => ({}), writeLayouts() { } }, { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) }));
    wss.clients.add(sock); on.connection(sock); c.s.clients.set(sock, {});
    return { hub, c, rows: ids(c.rows()), heard, say: async (m) => { await h.message(J({ sessionId: 'run-1', ...m })); await hub.pics.idle(); } };
  };
  try {
    const w = await world(WSH, { ok: true }), frame = (w_) => ({ type: 'chat-input', text: J({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'one' }] } }), msgId: 'p-1', draftPictures: [w_.rows[0]] });
    await w.say(frame(w)); ok(is(ids(w.c.rows()), [w.rows[1]]) && is(ids(w.c.told().rows), [w.rows[1]]), 'a message that was taken with one of them: its row is over, and every page hears it', w.c.rows());
    await w.say({ type: 'draft-pictures-remove', ids: [w.rows[1], 'no such', 7] }); ok(w.c.rows().length === 0, 'the ✕ on the other: gone too', w.c.rows());
    const no = await world(WSH, { ok: false, code: 'send_failed', error: 'made up' }); await no.say(frame(no));
    ok(no.c.rows().length === 2 && no.heard.some((f) => f.type === 'error' && f.reason === 'send_failed'), 'a message that was refused keeps them all: its words and pictures stand in the box again', no.heard);
    const r = await world(red(WS_REL, 'if (r.ok && Array.isArray(data.draftPictures))', 'if (Array.isArray(data.draftPictures))', 'taken or not'), { ok: false, code: 'send_failed', error: 'made up' }); await r.say(frame(r));
    ok(r.c.rows().length === 1, 'RED (whatever became of it): the picture of a refused message is gone at the next look', r.c.rows());
  } finally { DP.install(null); }
  const made = read('src/ws-create.js'), at = made.indexOf("type: 'created', sessionId: id,"), start = made.slice(at, made.indexOf('}));', at)), goes = made.indexOf('.goesOn(id, last);');
  ok(is(DP.attachOf('run-1'), {}) && read(WS_REL).includes("...require('./server/draft-pictures.js').attachOf(data.sessionId),"), 'a hub without the list says nothing; the answer to an attach carries what it says');
  ok(at > goes && goes > 0 && start.includes("...(sessionMode === 'chat' ? require('./server/draft-pictures.js').attachOf(id) : {}),"), 'so does the answer to a start, behind the step that takes the box on: the page that resumed the conversation gets no other (test-draft-pictures-chrome ⑥ presses it)');
});

try { pool.close(); } catch { }
report();
