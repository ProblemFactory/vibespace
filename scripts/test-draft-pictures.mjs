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

// THE ENTRY OF A PAGE, AS THE HUB WRITES IT, in each phase of an attach: the texts cut out of the product, never written by hand (round 886: an entry made up here had hidden that the wait for the history is over long before the answer goes)
const WSH = read(WS_REL), { armResume, clientCaps } = mod('src/server/session-broadcast.js'), { viewerOnly } = mod('src/server/old-page.js');
const cut = (text, re, what) => { const m = [...text.matchAll(new RegExp(re, 'gm'))]; if (m.length !== 1) ok(false, `THE ENTRY (${what}): found ${m.length} times, one meant`); return m[0] ? m[0][1] : 'undefined'; };
const seqStateOf = Function(`return ${cut(WSH, '^const seqStateOf = (.+?);   //', 'what outlives a resize')};`)();
const writes = (re, what) => { const put = Function('session', 's0', 'sess', 'ws', 'data', 'clientCaps', 'seqStateOf', 'prev', 'prevV', 'vOnly', cut(WSH, re, what)); return (s, ws, caps = ['op-seq']) => { const was = s.clients.get(ws); put(s, s, s, ws, { caps, cols: 90, rows: 20 }, clientCaps, seqStateOf, was, was, viewerOnly(was)); }; };
const STEP = {
  line: writes('(s0\\.clients\\.set\\(ws, .+?\\}\\);)', 'it stands in the line for its history'), read: writes('(session\\.clients\\.set\\(ws, \\{ cols: .+?\\}\\);)', 'its history is read'), answer: (s, ws) => armResume(s, ws),
  resize: writes('(session\\.clients\\.set\\(ws, \\{ \\.\\.\\.seqStateOf.+?\\}\\);)', 'its window is resized'), helper: writes('(sess\\.clients\\.set\\(ws, .+?\\}\\);)', 'it opens a helper of the run'),
  began: (s, ws) => s.clients.set(...Function('ws', 'data', `return ${cut(read('src/ws-create.js'), 'clients: new Map\\(\\[(\\[ws, .+?\\])\\]\\)', 'it began the run')};`)(ws, {})),
};
let hubs = 0, sent = 0, drops = 0;
/** so many of these rows do not come back */
const lostOf = (rows) => rows.reduce((n, r) => n + (r.lost || 0), 0);
/** a page that begins to show the run `id`: what it is told; of what does not come it tells the person, and answers that it did (src/lib/given-pictures.js) */
const opens = (pics, id) => { const all = pics.attachOf(id).draftPictures.rows, off = all.filter((r) => r.lost); pics.takeOut(off.map((r) => r.id)); return { rows: all.length - off.length, lost: lostOf(off) }; };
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
    const ws = { readyState: 1, send() { } }, s = { mode: 'chat', backend: 'claude', name: 'made up', clients: new Map(), buffer: '', _webuiId: id, _normalizer: normalizer }, ops = [];
    for (const step of Array.isArray(pages) ? pages : pages ? [STEP.began] : []) step(s, ws);   // `pages`: the page that began it, none, or what the hub wrote of one, step by step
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
/** as long as it takes, on a slow machine too: `tries` looks, two milliseconds apart */
const until = async (f, tries = 5000) => { for (let i = 0; i < tries && !f(); i++) await new Promise((r) => setTimeout(r, 2)); return !!f(); };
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
  ok(is(hub.saved(), { 'chat:run-1': rows.map((r, i) => ({ id: r.id, sha: sha([A, B][i]), mediaType: 'image/png', bytes: r.bytes, msgId: one.msgId, nth: i })) }), '…and the list on the disk says which conversation each is of, and of which message', hub.saved());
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
    const box = hub.pics.rowsOf(ended ? 'run-next' : 'run-old');
    return { images: c.toast().images, rows: c.rows().length, old: box.filter((r) => !r.lost).length, marks: box.filter((r) => r.lost).length, files: hub.files().length, lost: opens(hub.pics, 'run-next').lost, again: opens(hub.pics, 'run-next').lost, words: next.box().trim() };
  };
  const full = await crowd(true), busy = await crowd(false), rf = await crowd(false, red(DP_REL, ' && ended(k.slice(5)));', ');', 'a running one too'));
  ok(is(full, { images: 0, rows: 1, old: 0, marks: 1, files: 1, lost: 2, again: 0, words: 'one' }), 'the bound of all is full: a run that ended gives its box\'s pictures up for the newer one; one mark says how many, and its next run\'s first page is told, once', full);
  const each = await crowd(true, red(DP_REL, 'lost && r === out[0] ? [{ id: r.id, lost: out.reduce((k, x) => k + (x.lost || 1), 0), msgId: r.msgId }]', 'lost ? [{ id: r.id, lost: 1, msgId: r.msgId }]', 'a mark for each'));
  ok(each.marks === 2 && each.lost === 2, 'RED (a mark for each): the list keeps as many as there were pictures, for good where nobody resumes that run', each);
  ok(busy.images === 1 && busy.rows === 0 && busy.old === 2, '…a conversation that goes on gives up nothing: the newer one is to be attached again', busy);
  ok(rf.old === 0, 'RED (whoever is oldest): a running conversation loses what stands in its box', rf);
  const roads = (id) => (id === 'run-old' ? 'machine' : null), way = await crowd(true, null, roads), rw = await crowd(true, red(DP_REL, ' && !roadOf(id);', ';', 'no road asked'), roads);
  ok(way.images === 1 && way.rows === 0 && way.old === 2 && way.lost === 0, '…nor does one that a restart has not brought back yet: its road is open', way);
  ok(rw.old === 0 && rw.lost === 2, 'RED (the road not asked): it loses what stands in its box while its machine comes back', rw);
  const wide = red(DP_REL, 'if (!room(key, bytes)) { full++; continue; }', '', 'no bound'), rb = await miss([A, B, C], { dp: wide, ...small({ rows: 2 }) });
  ok(rb.rows === 3 && rb.images === 0, 'RED (nobody asks for room): the list grows past its bound', rb);
  ok(DP.BOUND.rows === 100 && DP.BOUND.bytes >= mod('src/image-attach-rule.js').CARRY_B64 * 0.75 && DP.BOUND.allBytes === 8 * DP.BOUND.bytes, 'the bound of a conversation holds one whole message of pictures and more', DP.BOUND);

  // THE LIST IS NOT READ: it is no empty one
  const unread = async (mods) => {
    const first = hubOn(), c1 = first.conv('run-1'); c1.stop([c1.send('before', A)]); await first.pics.idle(); const was = realReadSync(first.list, 'utf8');
    REFUSE.add(first.list); const hub = await quiet(() => hubOn(first.dir, mods)), c = hub.conv('run-1');
    await quiet(async () => { c.stop([c.send('and after', B)]); await hub.pics.idle(); await hub.pics.sweep(); });
    const r = { images: c.toast().images, rows: c.rows().length, says: hub.pics.attachOf('run-1'), box: c.box().startsWith('and after'), files: hub.files(), same: realReadSync(hub.list, 'utf8') === was };
    REFUSE.delete(first.list); await quiet(() => hub.pics.store._hold.again()); await hub.pics.idle();
    return { ...r, then: c.rows().length, told: c.told() && c.told().rows.length, torn: !!(c.told() && c.told().torn) || !!hub.pics.attachOf('run-1').draftPictures.torn };
  };
  const u = await unread(), ru = await unread({ dp: red(DP_REL, 'const held = store.held() ? [] : picturesOf(it.msgId)', 'const held = picturesOf(it.msgId)', 'an unread list takes') });
  ok(u.images === 1 && u.rows === 0 && u.box && is(u.files, [`${sha(A)}.png`]) && u.same, 'the list cannot be read: the words come, the picture is to be attached again; the list on the disk and the file it names stay as they are', u);
  ok(is(u.says, {}) && u.then === 1 && u.told === 1 && u.torn === false, '…a page that asks meanwhile hears nothing, not «none»; and once it reads, its row is there, and the page is told', u);
  const rs0 = await unread({ dp: red(DP_REL, '(store.held() ? {} : { draftPictures: said(id) })', '({ draftPictures: said(id) })', 'says none') }); ok(is(rs0.says.draftPictures.rows, []), 'RED (an unread list says «none»): the page takes the pictures out of its box', rs0.says);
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
    const killed = async (dp) => { const hub = hubOn(undefined, dp ? { dp } : {}), c = hub.conv('run-1'); c.stop([c.send('one', A, B)]); hub.pics.store.flush(); const promised = c.rows().length, next = hubOn(hub.dir, dp ? { dp } : {}), r = { promised, unsaid: lostOf(next.pics.attachOf('run-1').draftPictures.rows), first: opens(next.pics, 'run-1'), second: opens(next.pics, 'run-1') }; await hub.pics.idle(); await next.pics.idle(); return r; };
    const k = await killed(), rk = await killed(red(DP_REL, "lay(key, [...allAt(key), { id: c.id, lost: 1, msgId, nth: c.nth }]);", '', 'no mark'));
    ok(is(k, { promised: 2, unsaid: 2, first: { rows: 0, lost: 2 }, second: { rows: 0, lost: 0 } }), 'killed while two pictures were on their way: the next hub promises neither, and tells of two until a page says that the person was told; then nobody hears it again', k);
    ok(rk.first.lost === 0, 'RED (nothing marked while they come): they are gone, and nobody is told', rk);
  }
  {
    // its file stands, and the list that names it is on its way to the disk
    const late = async (dp, takes = true) => {
      let go = null, asked = false; const gate = new Promise((r) => { go = r; }), w = landingWriter(), hub = hubOn(undefined, { writer: { ...w, durable: async () => { asked = true; await gate; return takes; } }, ...(dp ? { dp } : {}) }), c = hub.conv('run-1'); c.stop([c.send('one', A)]);
      await until(() => asked || hub.frames.length > 1);
      const at = { file: hub.files().includes(`${sha(A)}.png`), comes: comes(c.told().rows), frames: hub.frames.length }; go(); await hub.pics.idle(); return { at, then: comes(c.told().rows), frames: hub.frames.length };
    };
    const l = await late(), no = await late(null, false), rl = await late(red(DP_REL, 'store.durable().catch(() => false).then(', 'Promise.resolve().then(', 'told at once'));
    ok(is(l, { at: { file: true, comes: [true], frames: 1 }, then: [false], frames: 2 }), 'its file stands and the list that names it is not on the disk yet: the pages have it as on its way, so none loses it in silence where the hub is killed there; then they hear that it stands', l);
    ok(is(no.then, [false]), '…a disk that does not take the list keeps nobody waiting: the picture is told all the same', no);
    ok(is(rl.at.comes, [false]), 'RED (told at once): a hub that is killed there knows of neither the picture nor its mark, and the page takes it for one that was sent', rl);
    // …and the disk is slow with the list: the files behind it are written meanwhile, those of other conversations too
    const slow = async (tries, dp) => {
      let go = null, asked = 0; const gate = new Promise((r) => { go = r; }), w = landingWriter(), hub = hubOn(undefined, { writer: { ...w, durable: async () => { asked++; await gate; return true; } }, ...(dp ? { dp } : {}) }), a = hub.conv('run-a'), b = hub.conv('run-b'), stand = () => hub.files().filter((f) => f.endsWith('.png')).length;
      a.stop([a.send('one', A, B)]); b.stop([b.send('two', C)]); await until(() => asked > 0); await until(() => stand() === 3, tries); const at = { files: stand(), comes: [...comes(a.rows()), ...comes(b.rows())] }; go(); await hub.pics.idle(); return { at, then: [...comes(a.rows()), ...comes(b.rows())], files: stand() };
    };
    const sl = await slow(), rsl = await slow(50, red(DP_REL, 'saving.add(saved);', 'saving.add(saved); await saved;', 'one after the other'));
    ok(is(sl, { at: { files: 3, comes: [true, true, true] }, then: [false, false, false], files: 3 }), 'the list is slow to land: all three files stand by then, and one write of the list tells all three', sl);
    ok(rsl.at.files === 1 && rsl.files === 3, 'RED (each waits for the list of the one before): one slow write holds up the pictures of every conversation', rsl);
  }
  {
    // the list itself is torn: it starts empty, its bytes are kept aside, and what they name stays
    const torn = async (dp) => {
      const old = hubOn(), c = old.conv('run-1'); c.stop([c.send('one', A, B)]); await old.pics.idle(); old.pics.store.flush(); const text = realReadSync(old.list, 'utf8'); fs.writeFileSync(old.list, text.slice(0, text.length - 20));
      const lay = (name) => { const t = Date.now() / 1000 - 9999; fs.utimesSync(path.join(old.folder, name), t, t); }; fs.writeFileSync(path.join(old.folder, `${sha(C)}.png`), 'x'); for (const n of old.files()) lay(n);
      return quiet(async () => { const hub = hubOn(old.dir, dp ? { dp } : {}), n = hub.conv('run-1'); hub.conv('run-2', undefined, 0); for (let i = 0; i < 400 && hub.pics.store.held(); i++) await new Promise((r) => setTimeout(r, 5)); await hub.pics.idle(); const t = n.told(), a = hub.pics.attachOf('run-1').draftPictures; return { rows: hub.pics.rowsOf('run-1').length, page: t && [t.rows.length, t.torn === true, a.torn === true, t.life === a.life], files: hub.files(), aside: fs.readdirSync(old.dir).filter((n) => n.startsWith('draft-pictures.json.corrupt-')).length }; });
    };
    const t = await torn(), rt = await torn(red(DP_REL, "(f.startsWith('.') || !copies.names(f.slice(0, 64)))", 'true', 'the kept copy not asked'));
    ok(is(t, { rows: 0, page: [0, true, true, true], files: [`${sha(A)}.png`, `${sha(B)}.png`].sort(), aside: 1 }), 'the list is torn: nothing that its kept copy names is removed, a file that nobody names is; and a page that shows a conversation hears that this hub began with none', t);
    const mute = await torn(red(DP_REL, 'torn = !!lost; ', '', 'as an empty one')); ok(is(mute.page, [0, false, false, true]), 'RED (as an empty one): the page takes its pictures for sent ones', mute.page);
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
    // …or where one of the two stood: the card is asked for the other one, and only where the hub before had marked it
    const half = async (dp, off = '') => {
      const h = hubOn(), x = h.conv('run-1'), xr = x.send('one', A, B), rec = x.stop([xr]); await h.pics.idle(); const saved = JSON.parse(realReadSync(h.list, 'utf8')), rows = saved.data['chat:run-1'], keeps = rows[0].id;
      if (off === 'the other') h.pics.takeOut([rows[1].id]); else { rows[1] = { id: rows[1].id, lost: 1, msgId: rows[1].msgId, nth: 1 }; if (off === 'the first') rows.shift(); fs.writeFileSync(h.list, J(saved)); fs.unlinkSync(path.join(h.folder, `${sha(B)}.png`)); }
      const m = hubOn(h.dir, dp ? { dp } : {}), y = m.conv('run-1'); N.feedLive(y.s, { type: 'user', message: { role: 'user', content: [image(A), image(B), { type: 'text', text: 'one' }] }, msgId: xr.msgId, timestamp: new Date(1e12).toISOString(), _fromWebui: true });
      y.stop(null, rec); await m.pics.idle(); const got = []; for (const r of y.rows()) got.push((await m.bytes('run-1', r.id)).equals(A) ? 'A' : 'B'); return { got: got.join(), same: y.rows()[0].id === keeps, marks: y.marks(), images: y.toast().images };
    };
    const hf = await half(), ho = await half(null, 'the other'), h1 = await half(null, 'the first'), rh = await half(red(DP_REL, 'due = held.filter(', 'due = there.length ? [] : held.filter(', 'the card not asked')), r1 = await half(red(DP_REL, 'exact = same.length > 0 && stale.every((r) => Number.isSafeInteger(r.nth))', 'exact = same.length > 0 && !stale.length', 'all that are not there'), 'the first');
    ok(is(hf, { got: 'A,B', same: true, marks: 0, images: 0 }), '…one of them stood, the other one was only marked: that one is taken out of the card, the first stays as it is', hf);
    ok(ho.got === 'A' && ho.images === 0, '…one that the person took off meanwhile does not come back, and nobody is asked for it', ho);
    ok(is([h1.got, h1.marks, h1.images], ['B', 0, 0]) && r1.got === 'A,B', '…the first one was sent or taken off, and the other one marked: the marked one alone comes; RED (all that are not there): the first is there once more', { h1, r1 });
    ok(rh.got === 'A', 'RED (the card not asked): it does not come back, while the card holds it', rh);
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
    const trimmed = async (dp) => {
      const hub = hubOn(undefined, dp ? { dp } : {}); let c = null, row = null;
      const w = await born(chat(600), { at: (i, x) => { if (i !== 300) return; c = hub.conv(x.sid, x.mm()); x.session._webuiId = x.sid; row = c.send('it waits', A); N.feedLive(c.s, { type: 'queue_changed', items: [{ id: row.id, msgId: row.msgId, preview: 'it waits', ts: 1, kind: 'user' }], verbs: [] }); } });
      const n = w.list().length, chip = () => (w.list().find((m) => m.webuiMsgId === row.msgId || (w.mm().userMessageIds.get(row.msgId) === m.id)) || {}).queueState || null, before = chip(), why = await cut(w);
      const waits = { why, n, left: w.list().length, floor: !!w.session._historyFloor, before, now: chip(), pictures: w.mm().picturesOf(row.msgId).length };
      c.stop([row]); const rows = c.rows();
      // …a moment later its card is gone with others: what was taken is held by nobody else
      for (const m of w.list()) if (Array.isArray(m.content)) for (const b of m.content) if (b.type === 'image') b.data = '';
      for (let i = 0; i < 300; i++) says(w, i % 5 ? said(when(700 + i), `msg_late${i}`, `answer ${i}`) : typed(when(700 + i), `question ${i}`)); await cut(w); await hub.pics.idle();
      const got = await hub.bytes(c.id, rows[0].id); return { waits, rows: rows.length, images: c.toast().images, whole: Buffer.isBuffer(got) && got.equals(A), marks: c.marks() };
    };
    const g = await trimmed(), rt = await trimmed(red(DP_REL, 'msgId, nth: p.nth, data: p.data };', "msgId, nth: p.nth, get data() { const now = picturesOf(it.msgId).find((x) => x.nth === p.nth); return now ? now.data : ''; }, set data(v) { } };", 'read from the card later'));
    ok(g.waits.left < g.waits.n && g.waits.floor && g.waits.before === 'queued' && g.waits.now === 'queued' && g.waits.pictures === 1, 'a message that waits with its picture since the middle of a long conversation: the oldest cards go, its card stays, picture and all', g.waits);
    ok(g.rows === 1 && g.images === 0 && g.whole && g.marks === 0, 'given back, and its card is let go before the file stands: the picture is whole', g);
    ok(!rt.whole && rt.marks === 1, 'RED (its bytes looked for in the card when the file is written): the card has let them go, and the picture does not come back', rt);
  } finally { T.seams(); T.stop(); SS.trimFacts = facts; }

  // a disk that is full in the middle of a file: nothing of it stays, and the pages hear that it does not come
  {
    const p0 = await fs.promises.open(path.join(scratchDir('draft-pictures-hub'), 'probe-full'), 'w'), H0 = Object.getPrototypeOf(p0), real0 = H0.appendFile; await p0.close(); let n = 0;
    H0.appendFile = function (b, ...a) { return n++ ? Promise.reject(Object.assign(new Error('ENOSPC: made up'), { code: 'ENOSPC' })) : real0.call(this, b, ...a); };
    try { const hub = hubOn(), c = hub.conv('run-1'); c.stop([c.send('one', png(400 * 1024, 'e'))]); await hub.pics.idle(); ok(n === 2 && hub.files().length === 0 && c.rows().length === 0 && c.marks() === 1, 'a disk that is full in the middle of a picture: nothing of it is left there, and the pages hear that it does not come', { n, files: hub.files() }); } finally { H0.appendFile = real0; }
  }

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
  // …it is listed no more while the file is still being written: what became of it is told to the first page of its next run
  const ends = async (broken) => {
    const h = hubOn(), e = h.conv('run-1'); if (broken) fs.writeFileSync(h.folder, 'no folder'); h.putback.atEnd(e.s, 'run-1', leftOf([e.send('it waited', A)]), CID); h.active.delete('run-1'); await h.pics.idle();
    const heard = h.frames.length; h.conv('run-2', undefined, 0); h.putback.goesOn('run-2', 'run-1'); return { heard, next: opens(h.pics, 'run-2') };
  };
  const stands = await ends(false), breaks = await ends(true), alone = hubOn(); { const e = alone.conv('run-1', undefined, 0); fs.writeFileSync(alone.folder, 'no folder'); alone.putback.atEnd(e.s, 'run-1', leftOf([e.send('it waited', A)]), CID); alone.active.delete('run-1'); await alone.pics.idle(); alone.conv('run-2', undefined, 0); alone.putback.goesOn('run-2', 'run-1'); }
  ok(is(stands, { heard: 1, next: { rows: 1, lost: 0 } }) && is(breaks, { heard: 1, next: { rows: 0, lost: 1 } }), 'ended before the file stands: its own pages hear no more of it (they have no box), and its next run\'s first page finds it there, or is told that it does not come', { stands, breaks });
  ok(is([alone.frames.length, opens(alone.pics, 'run-2'), opens(alone.pics, 'run-2')], [0, { rows: 0, lost: 1 }, { rows: 0, lost: 0 }]), '…no page was there: the first page of its next run is told, once', alone.frames);

  // THE HUB STARTS AND FINDS A RUN DEAD: its wrapper's file says what waited; there is no card and no page
  const dead = async (put) => { const old = hubOn(), o = old.conv('run-1'), rows = [o.send('it waited', A, B)], h = hubOn(undefined, put ? { put } : {}); h.putback.atEnd({ backend: 'claude' }, 'run-1', leftOf(rows), CID); const b = h.conv('run-2', undefined, 0); h.putback.goesOn('run-2', 'run-1'); return { box: b.box().trim(), first: opens(h.pics, 'run-2'), second: opens(h.pics, 'run-2') }; };
  const OWES = '{ owe: !heard }', found = await dead(), rd = await dead(red(PUT_REL, OWES, '{ }', 'nothing owed'));
  ok(is(found, { box: 'it waited', first: { rows: 0, lost: 2 }, second: { rows: 0, lost: 0 } }), 'a run found dead at the hub\'s start: its words go on, and the first page of its next run is told of two pictures', found);
  ok(rd.first.lost === 0 && rd.box === 'it waited', 'RED (as before): the words stand there, and nobody says that two pictures were with them', rd);

  // THE HUB BRINGS A RUN BACK THAT NO PAGE SHOWS: it lives on, and its list of messages is empty until one does. Then it ends, by itself or by the person's Terminate in the list
  const unseen = async (how, put, pages = 0, dp) => {
    const old = hubOn(), row = old.conv('run-1').send('it waited', A, B), h = hubOn(undefined, { ...(put ? { put } : {}), ...(dp ? { dp } : {}) }), e = h.conv('run-1', undefined, pages), rec = leftOf([row]), cards = e.s._normalizer.messages.length; let says = 0;
    if (how === 'exit') { h.putback.onLiveRecord(e.s, 'run-1', rec); N.feedLive(e.s, rec); says = e.toast().images; } else says = h.putback.atEnd(e.s, 'run-1', rec, CID).images;
    h.active.delete('run-1'); const b = h.conv('run-2', undefined, 0); h.putback.goesOn('run-2', 'run-1'); return { cards, says, there: e.told() ? lostOf(e.told().rows) : 0, box: b.box().trim(), first: opens(h.pics, 'run-2'), second: opens(h.pics, 'run-2') };
  };
  const byItself = await unseen('exit'), ended = await unseen('Terminate'), seen = await unseen('Terminate', undefined, 1), ru = await unseen('Terminate', red(PUT_REL, OWES, '{ owe: !cards }', 'a list is a page'));
  for (const [what, r] of [['its own record says it', byItself], ['its wrapper\'s file says it', ended]]) ok(is(r, { cards: 0, says: 0, there: 0, box: 'it waited', first: { rows: 0, lost: 2 }, second: { rows: 0, lost: 0 } }), `a run that no page has opened since the hub's start ends with a message that waited, and ${what}: its next run's first page is told of the two pictures, once`, r);
  ok(is([seen.first, seen.there], [{ rows: 0, lost: 0 }, 0]), '…with a page there, that page hears it with the end: nothing is told twice', seen);
  // …A PAGE THAT IS STILL LOADING IT DRAWS NOTHING OF IT, from its place in the line for the histories to the answer: in each phase, as the hub writes its entry; whether it ends by itself or by Terminate
  const older = (s, ws) => STEP.line(s, ws, null), LOADS = [['stands in the line for its history', [STEP.line]], ['has its history read', [STEP.line, STEP.read]], ['has its history read, and its window is resized', [STEP.line, STEP.read, STEP.resize]], ['states nothing of what it can, and stands in that line', [older]], ['has a helper of it open, and not the run', [STEP.helper]]];
  const DRAWS = [['has its answer', [STEP.line, STEP.read, STEP.answer]], ['has its answer, and its window was resized', [STEP.line, STEP.read, STEP.answer, STEP.resize]], ['has its answer, and opened a helper of it', [STEP.line, STEP.read, STEP.answer, STEP.helper]], ['began the run', [STEP.began]], ['began the run, and its window was resized', [STEP.began, STEP.resize]]];
  for (const [what, steps] of LOADS) for (const how of ['exit', 'Terminate']) { const r = await unseen(how, undefined, steps); ok(r.says === 0 && r.there === 2 && r.first.lost === 2 && r.second.lost === 0, `a page ${what} (${how === 'exit' ? 'it ends by itself' : how}): the two are marked, told on the hub's own road until a page answers, and the toast does not say them as well`, r); }
  for (const [what, steps] of DRAWS) for (const how of ['exit', 'Terminate']) { const r = await unseen(how, undefined, steps); ok(r.says === 2 && r.there === 0 && r.first.lost === 0, `a page ${what} (${how === 'exit' ? 'it ends by itself' : how}): it hears it with the end, and no mark is laid`, r); }
  const without = (from, tag) => red(PUT_REL, from, '', tag), rl = await unseen('Terminate', without(' || (Array.isArray(page.caps) && !page.resumeArmed)', 'whoever left the line'), LOADS[1][1]), rp = await unseen('Terminate', without('page.pending || ', 'whoever states nothing'), LOADS[3][1]), rs = await unseen('Terminate', without(' || page.viewerOnly', 'whoever shows a helper'), LOADS[4][1]);
  for (const [what, r] of [['a page whose history is being read', rl], ['an older page in the line for its history', rp], ['a page that shows a helper alone', rs]]) ok(r.there === 0 && r.first.lost === 0 && r.box === 'it waited', `RED (${what} is taken for one that hears): the words stand there, and nobody says that two pictures were with them`, r);
  const rt = await unseen('Terminate', undefined, LOADS[1][1], red(DP_REL, 'out.left -= owed;', '', 'said by both')); ok(rt.says === 2 && rt.first.lost === 2, 'RED (what a mark says is counted for the toast as well): a page that is attaching again is told twice', rt);
  ok(ru.first.lost === 0 && ru.box === 'it waited', 'RED (a list of messages taken for a page): the words stand there, and nobody says that two pictures were with them', ru);

  // ITS END IS READ BEHIND THE RESUME: words and pictures go to the box where the conversation stands by now
  const behind = async (put) => { const h = hubOn(undefined, put ? { put } : {}), e = h.conv('run-1'), row = e.send('it waited', A); h.active.delete('run-1'); const b = h.conv('run-2'); h.putback.goesOn('run-2', 'run-1'); h.putback.atEnd(e.s, 'run-1', leftOf([row]), CID); await h.pics.idle(); return { box: b.box().trim(), rows: b.rows().length, told: b.told() ? b.told().rows.length : 0, old: h.pics.rowsOf('run-1').length }; };
  const bh = await behind(), rb = await behind(red(PUT_REL, 'bring(session, store ? boxNow(store, id).slice(5) : id, d)', 'bring(session, id, d)', 'the box of the run that ended'));
  ok(is(bh, { box: 'it waited', rows: 1, told: 1, old: 0 }), 'the end of a run is read when its conversation goes on already: the picture stands beside the words, in the next run\'s box', bh);
  ok(rb.box === 'it waited' && rb.rows === 0 && rb.old === 1, 'RED (the box of the run that ended): the words go on, the picture stands under a run that nobody shows', rb);
  // …and what is owed is told there and then, where that run has a page
  const owedNow = async () => { const h = hubOn(), e = h.conv('run-1', undefined, 0), row = { ...e.send('it waited', A), msgId: 'w-of-another-life' }; h.active.delete('run-1'); const b = h.conv('run-2'); h.putback.goesOn('run-2', 'run-1'); h.putback.atEnd(e.s, 'run-1', leftOf([row]), CID); await h.pics.idle(); return b.told() ? lostOf(b.told().rows) : 0; };
  const on = await owedNow(); ok(on === 1, '…one that does not come back is told to the page of that run at once', on);

  // THE LIST CANNOT BE READ while its conversation goes on: the pictures go on once it can
  {
    const first = hubOn(), c1 = first.conv('run-1'); c1.stop([c1.send('before', A)]); await first.pics.idle(); REFUSE.add(first.list);
    const h = await quiet(() => hubOn(first.dir)), b = h.conv('run-2'); h.putback.goesOn('run-2', 'run-1'); const at = Object.keys(h.pics.attachOf('run-2')).length; REFUSE.delete(first.list); await quiet(() => h.pics.store._hold.again()); await h.pics.idle();
    ok(at === 0 && b.rows().length === 1 && h.pics.rowsOf('run-1').length === 0 && b.told().rows.length === 1, 'the list cannot be read when the conversation goes on: its pictures go on once it reads, and the page hears it', b.rows());
  }

  // …and what does not come back in that time is owed until the list reads, where no page heard it
  const owedLate = async (dp, same = false) => {
    const first = hubOn(), c1 = first.conv('run-1'), row = c1.send('before', A), record = c1.stop([row]); await first.pics.idle(); REFUSE.add(first.list);
    const h = await quiet(() => hubOn(first.dir, dp ? { dp } : {})), e = h.conv('run-1', undefined, 0); await quiet(async () => { if (same) e.stop(null, record); else e.stop([e.send('and after', B)]); }); REFUSE.delete(first.list); await quiet(() => h.pics.store._hold.again()); await h.pics.idle();
    return [opens(h.pics, 'run-1'), opens(h.pics, 'run-1').lost];
  };
  const ow = await owedLate(), os = await owedLate(null, true), row1 = await owedLate(red(DP_REL, 'if (owe && miss) store.whenRead(', 'if (owe && miss && !store.held()) store.whenRead(', 'an unread list is owed nothing')), row2 = await owedLate(red(DP_REL, 'if (late && msgId && allAt(key).some((r) => r.msgId === msgId)) return;', '', 'whatever the list says'), true);
  ok(is(ow, [{ rows: 1, lost: 1 }, 0]), 'the list cannot be read and no page is there when a message comes back: once it reads, the first page hears of the picture that did not, once', ow);
  ok(is(row1, [{ rows: 1, lost: 0 }, 0]), 'RED (nothing owed while it is unread): nobody says it', row1);
  ok(is(os, [{ rows: 1, lost: 0 }, 0]) && row2[0].lost === 1, '…a put-back that is read again in that time: the list has its picture, and nobody is told that it is missing; RED (whatever the list says): somebody is', { os, row2 });
  {
    const first = hubOn(), c1 = first.conv('run-1'); c1.stop([c1.send('before', A)]); await first.pics.idle(); REFUSE.add(first.list);
    const h = await quiet(() => hubOn(first.dir)), e = h.conv('run-1'); await quiet(async () => { h.putback.atEnd(e.s, 'run-1', leftOf([e.send('it waited', B)]), null); }); REFUSE.delete(first.list); await quiet(() => h.pics.store._hold.again()); await h.pics.idle();
    ok(e.rows().length === 0 && e.marks() === 0, 'a run that nobody can resume ends in that time: its pictures end with it once the list reads', e.rows());
  }

  // …and a run that nobody can resume ends with what it had
  const last = hub.conv('run-2'); last.stop([last.send('before', B)]); await hub.pics.idle(); const had = last.rows().length, end = hub.putback.atEnd(last.s, 'run-2', leftOf([last.send('it waited', C)]), null); await new Promise((r) => setImmediate(r)); await hub.pics.idle();
  ok(had === 1 && end.lost === true && last.rows().length === 0 && is(hub.files(), [`${sha(A)}.png`]), 'a run without a conversation of its own: nobody can resume it, and its pictures end with it', { end, files: hub.files() });
  // …but one whose next conversation, begun by a clear, was not taken as its own yet can be: that one is there (主开发 r18599)
  const cleared = async (put, more = {}) => { const h = hubOn(undefined, put ? { put } : {}), e = h.conv('run-1'); Object.assign(e.s, { _nobody: { was: 'c0000000-0000-4000-8000-000000000002', named: CID, left: true, why: 'left-out' } }, more); const said = h.putback.atEnd(e.s, 'run-1', leftOf([e.send('it waited', A)])); await h.pics.idle(); return [said.lost === true, e.rows().length, e.box().startsWith('it waited')]; };
  const goes = await cleared(), term = await cleared(undefined, { mode: 'terminal' }), rn = await cleared(red(PUT_REL, 'conv = addressableId(session) || endsIn(session))', 'conv = addressableId(session))', 'nobody ends in no conversation'));
  ok(is(goes, [false, 1, true]) && is(term, [true, 0, true]) && is(rn, [true, 0, true]), 'a chat that ended before its next conversation was taken gives its waiting message back with its picture (RED, the id it holds alone: told as lost, and the picture is gone)', { goes, term, rn });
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
    const realOpen = fs.promises.open; let refused = null; fs.promises.open = function (p, ...x) { return String(p).endsWith(`${sha(A)}.png`) ? Promise.reject(eio()) : realOpen.call(this, p, ...x); }; try { refused = await get(`run-1/${a}`); } finally { fs.promises.open = realOpen; }
    ok(refused.status === 500 && refused.code === 'unreadable' && c.rows().length === 2, 'its file cannot be read now: said by name, and the row stays', refused.status);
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
  {
    // which life of the hub says it: the list of messages can be made anew within one (its epoch moves), the picture that is gone by then was sent, not lost
    const hub = hubOn(), c = hub.conv('run-1'); c.stop([c.send('one', A)]); await hub.pics.idle(); const life = () => hub.pics.attachOf('run-1').draftPictures.life, first = life(), told = c.told().life; await N.rebuildHistory(c.s, 'run-1', []); const e1 = c.s._normEpoch; await N.rebuildHistory(c.s, 'run-1', []);
    const other = hubOn(hub.dir); other.conv('run-1');
    ok(typeof first === 'string' && first.length === 8 && told === first && c.s._normEpoch > e1 && life() === first && other.pics.attachOf('run-1').draftPictures.life !== first, 'every word about the pictures names the hub\'s life: a history that is loaded anew is the same one, the hub\'s next start another', { first, told, now: life() });
  }
  const made = read('src/ws-create.js'), at = made.indexOf("type: 'created', sessionId: id,"), start = made.slice(at, made.indexOf('}));', at)), goes = made.indexOf('.goesOn(id, last);');
  ok(is(DP.attachOf('run-1'), {}) && read(WS_REL).includes("...require('./server/draft-pictures.js').attachOf(data.sessionId),"), 'a hub without the list says nothing; the answer to an attach carries what it says');
  ok(at > goes && goes > 0 && start.includes("...(sessionMode === 'chat' ? require('./server/draft-pictures.js').attachOf(id) : {}),"), 'so does the answer to a start, behind the step that takes the box on: the page that resumed the conversation gets no other (test-draft-pictures-chrome ⑥ presses it)');
});

try { pool.close(); } catch { }
report();
