#!/usr/bin/env node
// A CHANNEL MESSAGE's FILES KEPT FOR GOOD, UNDER ONE LAYOUT MADE WITH CARE (B-5ab4 step 3 part B, unit 1; 主开发 r6565 / r6592 /
// r6654, lane nl-mounts) — src/channel-files.js: the layout (PURE), the streamed store door, the file's record. In-process over a
// scratch folder; each red is the wrong road in a copy of the module.
//  ① every name the HUB makes (account, conversation, month, message, file): a peer's name with separators, dots, a device name,
//     10 000 characters, a NUL, an RTL mark, a look-alike extension never reaches a path — RED (the display name as the file's
//     name): the path leaves its folder / holds the peer's text
//  ② a stream LANDS: its bytes, 0600 in a 0700 folder, the record's identity; the same file again ⇒ «already», nothing replaced;
//     ②b its extension decided once: a lookup by another mime finds it by its record's path — RED: a second name made
//     ②c a vendor's JSON file and its record: two names (f-<hex>.json, f-<hex>.record.json) — RED: the record over the file's bytes
//  ③ a stream over its BOUND is cut: the temp removed, nothing lands — RED (no bound): the whole stream landed
//  ④ the caller's ROOM: asked before the first byte and every `roomEvery`; «no» ⇒ held, the temp removed, nothing lands
//  ⑤ a name another identity holds is REFUSED (link(2)), its bytes untouched — RED (rename(2) as the final step): replaced
//  ⑥ the FINDS on the record (r6592 A3): over / gone / removed, each its own field, the others kept; removed clears kept
//  ⑦ the MONTH level (r6592 A4): the record's own time, UTC; no time ⇒ «no-time»; the index files hold the peer's words inside
//  ⑧ a PURGE: before ⇒ nothing made; landing after it ⇒ what it made taken away again
//  ⑨ a stream that FAILS: thrown, the temp removed, nothing named
//  ⑩ never the hub's loop: no synchronous fs call in the module (a text pin), and a slow stream leaves the loop turning
//  ⑪ THE OLD CACHE's MOVE, one file (adopt, r6592 A5): moved by link(2) (the bytes under the new name, the old name gone); a disk
//     that refuses the link (EXDEV): it STAYS, nothing copied; already kept: answered so, nothing touched
//  ⑫ THE OLD CACHE's MOVE, a real store (moveOldAttachments): a file whose message the log holds moves; a bare id and a message the
//     log does not hold STAY (the old look-up finds them) — RED (no move): the kept layout never finds the old cache's file
//  ⑬ THE TALLY (the account card's count and size): walked ONCE off the loop, then kept current by a landing and a removal
//  ⑭ A PERSON's LIMIT (r6592 A6): beyond it the least recently OPENED goes first, said on its record; none ⇒ nothing ever removed —
//     RED (the opening ignored: the landing order alone): the file just opened is the one removed
//  ⑭b the trim SPARES the file just landed (and those served this minute) — RED: it removed itself; ⑥b a find then a landing:
//     found where it stands now, «gone» over; ⑮ a file that landed without its record is met as its own; an ended process's temp swept
import './scratch.mjs';   // FIRST (B-ba47): a temp home of its own before any of its code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const MC = mutantCopies('channel-files', REPO);
const ROOT = scratch('channel-files');
const REL = 'src/channel-files.js';
const SRC = fs.readFileSync(path.join(REPO, REL), 'utf8');
const CF = require(path.join(REPO, REL));
let seq = 0;
const scene = () => { const d = path.join(ROOT, `s-${++seq}`, 'files'); fs.mkdirSync(d, { recursive: true }); return d; };
const chunks = async function* (parts, { failAt = -1, slow = false } = {}) { let i = 0; for (const p of parts) { if (i++ === failAt) throw Object.assign(new Error('the vendor\'s body broke (a stand-in)'), { code: 'ECONNRESET' }); if (slow) await new Promise((r) => setTimeout(r, 1)); yield Buffer.from(p); } };
const ID = { account: 'lark-acct-1', kind: 'lark', conv: 'oc_ABC', msg: 'om_1', msgAt: Date.UTC(2026, 10, 30, 12), att: 'file_v1', name: 'report.pdf', mime: 'application/pdf' };
const mode = (p) => fs.statSync(p).mode & 0o777;
const partsIn = (d) => { const out = []; const walk = (x) => { for (const n of fs.readdirSync(x)) { const p = path.join(x, n); if (fs.lstatSync(p).isDirectory()) walk(p); else out.push(n); } }; walk(d); return out; };

console.log('① every name the hub makes');
const PEER = ['../../../../../../../tmp/escaped', '../../etc/passwd', '..', 'CON', 'NUL.txt', 'x'.repeat(10000) + '.pdf', 'a\u0000b.txt', 'evil‮fdp.exe', 'report.рdf', 'A/B\\C.TXT'];
const shapes = PEER.map((name) => CF.layoutOf('/root', { ...ID, name, att: name, msg: name, conv: name }));
const NAME_RE = /^(lark|slack|gmail|acct)-[0-9a-f]{12}\/c-[0-9a-f]{24}\/(\d{4}-\d{2}|no-time)\/m-[0-9a-f]{24}\/f-[0-9a-f]{16}(\.[a-z0-9]{1,8})?$/;
const WRONG = require(MC.write(REL, anchored(SRC, '  const leaf = ext ? `${base}.${ext}` : base;', '  const leaf = String(name);', 'the display name as the file\'s name'), 'wrong-leaf'));
const wrongs = PEER.map((name) => { try { return WRONG.layoutOf('/root', { ...ID, name }); } catch (e) { return { file: `threw ${e.code}` }; } });
const escaped = (L) => !String(L.file).startsWith('/root/') || String(L.file).includes('..');
ok(shapes.every((L) => NAME_RE.test(L.rel) && L.file.startsWith('/root/') && !L.file.includes('..') && L.rel.length <= 120) && CF.layoutOf('/root', ID).rel.endsWith('.pdf')
  && CF.extOf('report.\u0440df', null) === '' && CF.extOf('report.PDF', null) === 'pdf' && CF.extOf('a.tar..', null) === '' && CF.extOf('noext', 'image/png') === 'png'
  && wrongs.some(escaped),
  `① every component the hub's own (${shapes[0].rel}); a peer's «../../etc/passwd», «..», «CON», a 10 000-character name, a NUL, an RTL mark, a look-alike «.рdf» never reach a path (the look-alike gets no extension; «report.pdf» keeps «.pdf») — RED (the display name as the file's name): «${String((wrongs.find(escaped) || {}).file).slice(0, 60)}» left its folder`, JSON.stringify(shapes.map((L) => L.rel)));

console.log('② a stream lands');
const r2 = scene(), F2 = CF.createChannelFiles({ root: r2 });
const a2 = await F2.put({ ...ID, stated: 11, stream: chunks(['hello ', 'world']) });
const a2b = await F2.put({ ...ID, stream: chunks(['OTHER BYTES']) });
const L2 = F2.layoutOf(ID);
ok(a2.landed && a2.bytes === 11 && fs.readFileSync(L2.file, 'utf8') === 'hello world' && mode(L2.file) === 0o600 && mode(L2.msgDir) === 0o700 && mode(L2.record) === 0o600
  && a2.record.id === 'file_v1' && a2.record.msg === 'om_1' && a2.record.name === 'report.pdf' && a2.record.stated === 11 && a2.record.kept.bytes === 11 && a2.record.over === null
  && a2b.landed && a2b.already && fs.readFileSync(L2.file, 'utf8') === 'hello world' && !partsIn(r2).some((n) => n.startsWith('.part-')),
  `② «report.pdf» landed (${a2.bytes} bytes, 0600 in a 0700 folder; the record names its identity and keeps «report.pdf» as its display name); the same file again: «already», nothing replaced; no part left`, JSON.stringify({ a2: { ...a2, record: undefined }, a2b: { ...a2b, record: undefined } }));

// ②b (its gate's find): the extension is decided ONCE, at the landing (the adapter's mime) — a later lookup whose record says another
// mime (a vendor's «image/*») finds the SAME file by its record's own path, and a second landing makes no second name
const COMPUTED = require(MC.write(REL, anchored(SRC, "    if (record.kept) { try { await fs.promises.stat(at); return { file: at, record }; }", "    if (record.kept) { try { await fs.promises.stat(L.file); return { file: L.file, record }; }", 'the lookup by the computed path'), 'computed'));   // stale-pins: kept (the red control writes the computed-path lookup back)
const extScene = async (M) => { const r = scene(), F = M.createChannelFiles({ root: r }); const S = { ...ID, att: 'pic_1', name: null }; await F.put({ ...S, mime: 'image/png', stream: chunks(['PNG']) }); const g = await F.get({ ...S, mime: 'image/*' }); const again = await F.put({ ...S, mime: 'image/*', stream: chunks(['PNG']) }); return { found: !!(g && g.file && g.file.endsWith('.png')), already: !!again.already, names: partsIn(r).filter((n) => n.startsWith('f-') && !n.endsWith('.json')) }; };
const e2 = await extScene(CF), e2r = await extScene(COMPUTED);
ok(e2.found && e2.already && e2.names.length === 1 && !e2r.found && e2r.names.length === 2,
  `②b landed as «.png» (the adapter's mime), asked with the record's «image/*»: found by its record's own path, a second landing «already» — ONE file (${e2.names.join(', ')}) — RED (the lookup by the computed path): not found, a second name made (${e2r.names.join(', ')})`, JSON.stringify({ e2, e2r }));

// ②c (the 4/n gate's find): a vendor's JSON file lands as f-<hex>.json — its RECORD has a name of its own (f-<hex>.record.json),
// never the file's: the bytes stand as they came, the record reads back, the tally counts the file and not the record
const SAME_NAME = require(MC.write(REL, anchored(SRC, "record: path.join(msgDir, `${base}.record.json`)", "record: path.join(msgDir, `${base}.json`)", 'the record named as a JSON file'), 'same-name'));   // stale-pins: kept (the red control writes the old record name back)
const jsonScene = async (M) => { const r = scene(), F = M.createChannelFiles({ root: r }); const S = { ...ID, att: 'json_1', name: 'data.json', mime: 'application/json' }; const a = await F.put({ ...S, stream: chunks(['{"rows":[1,2,3]}']) }); const L = F.layoutOf(S); const g = await F.get(S); return { landed: !!a.landed, two: L.file !== L.record, bytes: fs.existsSync(L.file) ? fs.readFileSync(L.file, 'utf8') : null, rec: !!(g && g.record && g.record.id === 'json_1'), tally: await F.tallyOf(S.account) }; };
const j2 = await jsonScene(CF), j2r = await jsonScene(SAME_NAME);
ok(j2.landed && j2.two && j2.bytes === '{"rows":[1,2,3]}' && j2.rec && j2.tally.files === 1 && j2.tally.bytes === 16 && j2r.bytes !== '{"rows":[1,2,3]}',
  `②c a vendor's «data.json» landed: its 16 bytes stand as they came, its record beside it under a name of its own, the tally ${j2.tally.files} file / ${j2.tally.bytes} bytes — RED (the record named as a JSON file): the file's bytes replaced by its record («${String(j2r.bytes).slice(0, 40)}»)`, JSON.stringify({ j2, j2r }));

console.log('③ a stream over its bound');
const NO_BOUND = require(MC.write(REL, anchored(SRC, "          if (bytes + b.length > bound) { out = { cut: { bound, bytes: bytes + b.length } }; break; }   // the iterator is returned: the body ends\n", '', 'no bound'), 'no-bound'));
const over = async (M) => { const r = scene(), F = M.createChannelFiles({ root: r }); const a = await F.put({ ...ID, stream: chunks(['0123456789', '0123456789', '0123456789']), bound: 15 }); const L = F.layoutOf(ID); return { a, file: fs.existsSync(L.file), record: fs.existsSync(L.record), parts: partsIn(r).filter((n) => n.startsWith('.part-')).length }; };
const f3 = await over(CF), f3r = await over(NO_BOUND);
ok(f3.a.cut && f3.a.cut.bound === 15 && f3.a.cut.bytes === 20 && !f3.file && !f3.record && f3.parts === 0 && f3r.a.landed && f3r.a.bytes === 30,
  `③ a 30-byte stream with a bound of 15: cut at ${f3.a.cut && f3.a.cut.bytes} bytes read, the temp removed, nothing landed (no file, no record) — RED (no bound): ${f3r.a.bytes} bytes landed`, JSON.stringify({ f3, f3r: { landed: f3r.a.landed, bytes: f3r.a.bytes } }));

console.log('④ the caller\'s room');
const roomScene = async (answers) => { const r = scene(), F = CF.createChannelFiles({ root: r, roomEvery: 8 }); let asked = 0; const a = await F.put({ ...ID, stream: chunks(['abcd', 'efgh', 'ijkl', 'mnop']), room: async () => answers[asked++] !== false }); return { a, asked, file: fs.existsSync(F.layoutOf(ID).file), parts: partsIn(r).filter((n) => n.startsWith('.part-')).length }; };
const r4a = await roomScene([false]), r4b = await roomScene([true, false]), r4c = await roomScene([]);
ok(r4a.a.held === 'room' && r4a.asked === 1 && !r4a.file && r4b.a.held === 'room' && r4b.asked === 2 && !r4b.file && r4b.parts === 0 && r4c.a.landed && r4c.asked === 3,
  `④ room «no» before the first byte: held (${r4a.asked} ask); «no» at the second ask (every 8 bytes): held, nothing landed, no part; always «yes»: landed after ${r4c.asked} asks`, JSON.stringify({ r4a, r4b, r4c: { asked: r4c.asked } }));

console.log('⑤ a name another identity holds');
const LINKED = require(MC.write(REL, anchored(SRC, "    try { await fs.promises.link(tmp, L.file); return 'landed'; }", "    try { await fs.promises.rename(tmp, L.file); return 'landed'; }", 'rename(2) as the final step'), 'renamed'));
const stands = async (M) => { const r = scene(), F = M.createChannelFiles({ root: r }); const L = F.layoutOf(ID); fs.mkdirSync(L.msgDir, { recursive: true }); fs.writeFileSync(L.file, 'ANOTHER file\n'); fs.writeFileSync(L.record, JSON.stringify({ v: 1, id: 'someone-else', msg: 'om_x', conv: 'oc_x', account: 'x' })); const a = await F.put({ ...ID, stream: chunks(['mine']) }); return { a, bytes: fs.readFileSync(L.file, 'utf8') }; };
const f5 = await stands(CF), f5r = await stands(LINKED);
ok(f5.a.stands === true && f5.bytes === 'ANOTHER file\n' && f5r.a.landed && f5r.bytes === 'mine',
  `⑤ a file of ANOTHER identity at the name: refused (stands), its bytes untouched — RED (rename(2) as the final step): replaced («${f5r.bytes}»)`, JSON.stringify({ f5: f5.a, f5r: { landed: f5r.a.landed } }));

console.log('⑥ the finds on the record');
const r6 = scene(), F6 = CF.createChannelFiles({ root: r6 });
const SPEC6 = { ...ID, att: 'big_v1', name: 'film.mov', stated: 9e9 };
const o6 = await F6.mark(SPEC6, { over: { by: 'length', bytes: 9e9, size: 200 * 1048576 } });
const g6 = await F6.get(SPEC6);
await F6.put({ ...ID, att: 'k_v1', name: 'k.txt', stream: chunks(['kept']) });
const gone6 = await F6.mark({ ...ID, att: 'k_v1', name: 'k.txt' }, { gone: { status: 404 } });
const rm6 = await F6.mark({ ...ID, att: 'k_v1', name: 'k.txt' }, { removed: { by: 'limit' } });
const back6 = await F6.recordOf({ ...ID, att: 'k_v1', name: 'k.txt' });
let bad6 = null; try { await F6.mark(SPEC6, { over: {}, gone: {} }); } catch (e) { bad6 = e.code; }
ok(o6.over && o6.over.by === 'length' && o6.kept === null && g6 && g6.file === null && g6.record.over.bytes === 9e9
  && gone6.gone.status === 404 && gone6.kept && gone6.kept.bytes === 4 && rm6.removed.by === 'limit' && rm6.kept === null && rm6.gone.status === 404 && back6.removed && bad6 === 'files_find'
  && !fs.existsSync(F6.layoutOf({ ...ID, att: 'k_v1', name: 'k.txt' }).file),
  '⑥ «over» on a file never fetched (its record stands alone: get → no file, the record); «gone» kept beside «kept»; «removed» clears «kept» AND takes its bytes, «gone» stays; two finds at once refused by name', JSON.stringify({ o6, rm6 }));

// ⑥b (the fresh read's should 3 / 4): «gone» said on a record a FIND wrote first (no mime: no extension in its path), then the file
// LANDS (the adapter's mime gives «.png»): found where it stands NOW, and «gone» is over (its body came: the platform serves it)
const REL_FROZEN = require(MC.write(REL, anchored(SRC, "      rec.rel = L.rel; rec.month = L.month;   // where it stands NOW", '      rec.month = L.month;   // where it stands NOW', 'the path kept from the first write'), 'rel-frozen'));
const findThenLand = async (M) => { const r = scene(), F = M.createChannelFiles({ root: r }); const S = { ...ID, att: 'pic_gone', name: null, mime: null }; await F.mark(S, { gone: { status: 'not-found' } }); const a = await F.put({ ...S, mime: 'image/png', stream: chunks(['PNG']) }); const g = await F.get(S); return { landed: !!a.landed, found: !!(g && g.file && g.file.endsWith('.png')), gone: g && g.record ? g.record.gone : 'no record' }; };
const f6b = await findThenLand(CF), f6br = await findThenLand(REL_FROZEN);
ok(f6b.landed && f6b.found && f6b.gone === null && f6br.landed && !f6br.found,
  `⑥b a record a find wrote first, then the file landed as «.png»: found where it stands now, «gone» over (${JSON.stringify(f6b.gone)}) — RED (the path kept from the first write): not found, every open fetched it again`, JSON.stringify({ f6b, f6br }));

console.log('⑦ the month level');
const r7 = scene(), F7 = CF.createChannelFiles({ root: r7 });
await F7.put({ ...ID, convTitle: '../«标书» 群', author: 'Peer‮', stream: chunks(['x']) });
await F7.put({ ...ID, msg: 'om_2', msgAt: null, stream: chunks(['y']) });
const L7 = F7.layoutOf(ID), L7n = F7.layoutOf({ ...ID, msg: 'om_2', msgAt: null });
const about7 = JSON.parse(fs.readFileSync(path.join(L7.convDir, '_about.json'), 'utf8')), msgAbout7 = JSON.parse(fs.readFileSync(path.join(L7.msgDir, '_about.json'), 'utf8'));
ok(L7.month === '2026-11' && L7n.month === 'no-time' && fs.existsSync(L7n.file) && about7.conversation === '../«标书» 群' && about7.vendorId === 'oc_ABC' && msgAbout7.month === '2026-11' && msgAbout7.author === 'Peer‮'
  && !partsIn(r7).some((n) => n.includes('标书') || n.includes('Peer')),
  `⑦ the message's month «${L7.month}» (its own time, UTC); a record without one: «${L7n.month}»; the index files beside them hold the title and the author (a peer's words INSIDE, never in a name)`);

console.log('⑧ a purge');
const r8 = scene(); let purgedNow = true;
const F8 = CF.createChannelFiles({ root: r8, purged: () => purgedNow });
const p8a = await F8.put({ ...ID, stream: chunks(['x']) });
const made8a = fs.existsSync(F8.layoutOf(ID).msgDir);   // read NOW, before the second scene makes the folder
let calls = 0; const F8b = CF.createChannelFiles({ root: r8, purged: () => ++calls >= 3 });
const p8b = await F8b.put({ ...ID, stream: chunks(['late']) });
const L8 = F8b.layoutOf(ID);
ok(p8a.gone === true && !made8a && p8b.gone === true && !fs.existsSync(L8.file) && !fs.existsSync(L8.record) && !fs.existsSync(L8.accountDir),
  '⑧ an account purged before: nothing made; a purge that lands while the file lands: what it made taken away again — the file, the record and the account\'s folder with its index files (a peer\'s words)', JSON.stringify({ p8a, p8b }));

console.log('⑨ a stream that fails');
const r9 = scene(), F9 = CF.createChannelFiles({ root: r9 });
let err9 = null; try { await F9.put({ ...ID, stream: chunks(['a', 'b', 'c'], { failAt: 2 }) }); } catch (e) { err9 = e.code; }
ok(err9 === 'ECONNRESET' && !fs.existsSync(F9.layoutOf(ID).file) && partsIn(r9).filter((n) => n.startsWith('.part-')).length === 0, `⑨ a body that breaks mid-way: thrown (${err9}), the temp removed, nothing named`);

console.log('⑩ never the hub\'s loop');
const r10 = scene(), F10 = CF.createChannelFiles({ root: r10 });
let turns = 0, spinning = true; const spin = () => { if (!spinning) return; turns++; setImmediate(spin); }; setImmediate(spin);
const a10 = await F10.put({ ...ID, stream: chunks(Array.from({ length: 40 }, () => 'z'.repeat(1024)), { slow: true }) });
spinning = false;
const syncCalls = (SRC.match(/\bfs\.\w+Sync\(/g) || []).length;
ok(syncCalls === 0 && a10.landed && a10.bytes === 40 * 1024 && turns >= 40, `⑩ no synchronous fs call in the module (${syncCalls}); a slow 40-chunk stream landed while the loop turned ${turns} times`);

console.log('⑪ the old cache\'s move, one file (adopt)');
const r11 = scene(), F11 = CF.createChannelFiles({ root: r11 });
const old11 = path.join(ROOT, `old-${seq}`); fs.mkdirSync(old11, { recursive: true });
fs.writeFileSync(path.join(old11, 'a1'), 'OLD BYTES'); fs.writeFileSync(path.join(old11, 'a2'), 'OTHER');
const S11 = { ...ID, att: 'old_1' };
const m11 = await F11.adopt(S11, path.join(old11, 'a1'), { at: 123 });
const g11 = await F11.get(S11);
const again11 = await F11.adopt(S11, path.join(old11, 'a2'));
const realLink = fs.promises.link; fs.promises.link = async () => { throw Object.assign(new Error('EXDEV: cross-device link not permitted (a stand-in)'), { code: 'EXDEV' }); };
let x11; try { x11 = await F11.adopt({ ...ID, att: 'old_2' }, path.join(old11, 'a2')); } finally { fs.promises.link = realLink; }
ok(m11 === 'moved' && g11 && g11.file && fs.readFileSync(g11.file, 'utf8') === 'OLD BYTES' && g11.record.kept.bytes === 9 && g11.record.kept.at === 123 && !fs.existsSync(path.join(old11, 'a1'))
  && again11 === 'kept-already' && fs.readFileSync(path.join(old11, 'a2'), 'utf8') === 'OTHER' && x11 === 'stays:EXDEV' && fs.existsSync(path.join(old11, 'a2')),
  `⑪ an old cache file adopted: «${m11}» (its bytes under the new name, the old name gone, the record kept with its old time); the same file again: «${again11}», nothing touched; a disk that refuses the link: «${x11}» — never a copy, the file where it was`);

// ⑪b (the second fresh read's should 4): adopt writes the RECORD BEFORE THE NAME too — a file of this identity standing with no record
// (an earlier move that lost its record write) is met as its own: moved, its record completed — RED: the record after the name
const ADOPT_LATE = require(MC.write(REL, anchored(SRC, '    if (!(await readRecord(L.record))) await writeSmall(L.record, blank(s, L));   // the record BEFORE the name (as put)\n', '', 'adopt: the record after the name'), 'adopt-late'));
const orphan11 = async (M) => { const r = scene(), F = M.createChannelFiles({ root: r }); const o = path.join(ROOT, `old-b-${++seq}`); fs.mkdirSync(o, { recursive: true }); fs.writeFileSync(path.join(o, 'a1'), 'OLD BYTES'); const S = { ...ID, att: 'old_9' }; const L = F.layoutOf(S); fs.mkdirSync(L.msgDir, { recursive: true }); fs.linkSync(path.join(o, 'a1'), L.file); const how = await F.adopt(S, path.join(o, 'a1')); const g = await F.get(S); return { how, found: !!(g && g.file) }; };
const o11 = await orphan11(CF), o11r = await orphan11(ADOPT_LATE);
ok(o11.how === 'moved' && o11.found && o11r.how === 'stays:stands' && !o11r.found,
  `⑪b a file of this identity standing with no record: the move meets it as its own («${o11.how}», found) — RED (the record after the name): «${o11r.how}», never found`);

console.log('⑫ the old cache\'s move, a real store');
const CS = require(path.join(REPO, 'src/channel-store.js'));
const REC = require(path.join(REPO, 'src/channel-record.js'));
const SW = require(path.join(REPO, 'src/store-writer.js'));
const OMR = require(path.join(REPO, 'src/old-mail-run.js'));   // r10010 (4): the reserved name, from its one place
const moveScene = async (mod, { reserved = false } = {}) => {
  const dir = path.join(ROOT, `store-${++seq}`); fs.mkdirSync(dir, { recursive: true });
  const w = SW.create({ log: { log() {}, warn() {}, error() {} } });
  let clk = 1000;   // the files are cached at 1000; the move begins later (it takes only what was cached BEFORE it began)
  const st = mod.createChannelStore({ dir, log: { log() {}, warn() {}, error() {} }, writer: w, now: () => clk });
  const rec = REC.makeRecord({ adapterId: 'lark-a', convId: 'oc_1', vendorId: 'om_1', at: Date.UTC(2026, 9, 5), text: 'a file', attachments: [{ id: 'k1', name: 'deck.pdf', bytes: 5, mime: 'application/pdf' }] });
  await st.appendRecords('lark-a', 'oc_1', [rec]);
  await st.attachmentPut('lark-a', 'oc_1', 'k1', { msg: 'om_1', data: Buffer.from('DECK!'), name: 'deck.pdf', mime: 'application/pdf' });
  await st.attachmentPut('lark-a', 'oc_1', 'bare', { msg: null, data: Buffer.from('BARE'), name: 'b.txt', mime: 'text/plain' });
  await st.attachmentPut('lark-a', 'oc_1', 'k9', { msg: 'om_gone', data: Buffer.from('NOREC'), name: 'n.txt', mime: 'text/plain' });
  if (reserved) await st.attachmentPut('lark-a', 'oc_1', OMR.keptBodyName('om_1'), { msg: 'om_1', data: Buffer.from('<p>kept</p>'), mime: 'text/html', textFrom: 'html' });   // the older mails' run's part: its message IS in the log
  try { if (typeof w.durable === 'function') await w.durable(st.logPath('lark-a', 'oc_1')); } catch { }   // the log on disk before the move reads it
  clk = 5000;
  const moved = typeof st.moveOldAttachments === 'function' ? await st.moveOldAttachments({ accounts: [{ id: 'lark-a', kind: 'lark' }], convsOf: () => ['oc_1'] }) : null;
  const kept = await st.files.get({ account: 'lark-a', kind: 'lark', conv: 'oc_1', msg: 'om_1', msgAt: rec.at, att: 'k1', name: 'deck.pdf', mime: 'application/pdf' });
  const reservedStill = !!st.attachmentGet('lark-a', 'oc_1', OMR.keptBodyName('om_1'), 'om_1');
  const bareStill = !!st.attachmentGet('lark-a', 'oc_1', 'bare'), norecStill = !!st.attachmentGet('lark-a', 'oc_1', 'k9', 'om_gone'), oldStill = !!st.attachmentGet('lark-a', 'oc_1', 'k1', 'om_1');
  // THE MOVE's LEDGER, read off the loop before the (synchronous) runner is ever asked (7/n's MUST 3): absent, recorded, torn
  const ID12 = '2026-11-b5ab4-old-attachments-kept';
  const none = await st.oldAttachmentsMoved(ID12);
  fs.writeFileSync(st.filesMovedLedger, JSON.stringify({ v: 1, applied: { [ID12]: 1 } }));
  const recorded = await st.oldAttachmentsMoved(ID12), other = await st.oldAttachmentsMoved('another-id');
  fs.writeFileSync(st.filesMovedLedger, '{"applied": {');
  const torn = await st.oldAttachmentsMoved(ID12);
  return { moved, kept: kept && kept.file ? fs.readFileSync(kept.file, 'utf8') : null, month: kept && kept.record && kept.record.month, bareStill, norecStill, oldStill, reservedStill, ledger: { none, recorded, other, torn } };
};
const STORE_REL = 'src/channel-store.js', STORE_SRC = fs.readFileSync(path.join(REPO, STORE_REL), 'utf8');
const ENGINE_SRC12 = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
const NO_MOVE = require(MC.write(STORE_REL, anchored(STORE_SRC, "    files, moveOldAttachments, oldAttachmentsMoved, filesMovedLedger,   // B-5ab4", "    files, moveOldAttachments: async () => ({ moved: 0, stayed: 0 }), oldAttachmentsMoved, filesMovedLedger,   // RED: no move — B-5ab4", 'no move'), 'no-move'));   // restated at 9/n (7/n's export line; the second fresh read's MUST 1)
const f12 = await moveScene(CS), f12r = await moveScene(NO_MOVE);
ok(f12.ledger.none === false && f12.ledger.recorded === true && f12.ledger.other === false && f12.ledger.torn === false && ENGINE_SRC12.includes("track(store.oldAttachmentsMoved(MOVE_ID).then((done) => done ? null : require('../migration-runner.js').runMigrations({"),
  `⑫b the move's ledger read off the loop: none → ${f12.ledger.none}, recorded → ${f12.ledger.recorded}, another id → ${f12.ledger.other}, torn → ${f12.ledger.torn} (the runner says why); the engine asks the runner ONLY while it is not recorded (its start's line)`);
ok(f12.moved && f12.moved.moved === 1 && f12.moved.stayed === 2 && f12.kept === 'DECK!' && f12.month === '2026-10' && !f12.oldStill && f12.bareStill && f12.norecStill && f12r.kept === null && f12r.oldStill,
  `⑫ a real store's old cache: the file its message names moved (${f12.moved && f12.moved.moved}) into the month of its message (${f12.month}); a bare id and a message the log does not hold STAYED (${f12.moved && f12.moved.stayed}), the old look-up still finds them — RED (no move): the kept layout finds nothing (the old cache left out of the layout)`, JSON.stringify({ f12, f12r }));

// ⑫c 主开发 r10010 (4): THE MOVE NEVER ADOPTS A RESERVED PART — the older mails' run's body:<id> (its message in the log) stays the
// cache's own — RED: a copy of the store without that guard moves it into the kept files
{
  const g = await moveScene(CS, { reserved: true });
  const NO_GUARD = require(MC.write(STORE_REL, anchored(STORE_SRC, " && !OldMailRun.isKeptBodyName(String(meta.id))) metas.push({ n, meta });", ") metas.push({ n, meta });", 'the move adopts a reserved part'), 'move-adopts-reserved'));
  const gr = await moveScene(NO_GUARD, { reserved: true });
  ok(g.reservedStill && g.moved && g.moved.moved === 1 && g.moved.stayed === 3 && g.kept === 'DECK!' && !gr.reservedStill && gr.moved && gr.moved.moved === 2,
    `⑫c the old cache's move beside a reserved part (${OMR.keptBodyName('om_1')}, its message in the log): the file moved (${g.moved && g.moved.moved}), the reserved part STAYED in the cache — RED (no guard): moved ${gr.moved && gr.moved.moved}, the part gone from the cache`, JSON.stringify({ g: g.moved, gr: gr.moved }));
}
console.log('⑬ the tally');
const r13 = scene(), F13 = CF.createChannelFiles({ root: r13 });
await F13.put({ ...ID, att: 't1', stream: chunks(['aaaa']) }); await F13.put({ ...ID, att: 't2', stream: chunks(['bbbbbb']) });
const realReaddir = fs.promises.readdir; let walks = 0; fs.promises.readdir = async (...a) => { walks++; return realReaddir.apply(fs.promises, a); };
let t13a, t13b, t13c, t13d, walked1, walked2;
try {
  t13a = await F13.tallyOf(ID.account); walked1 = walks;
  await F13.put({ ...ID, att: 't3', stream: chunks(['cc']) });
  t13b = await F13.tallyOf(ID.account); walked2 = walks;
  await F13.mark({ ...ID, att: 't1' }, { removed: { by: 'limit' } });
  t13c = await F13.tallyOf(ID.account);
  t13d = await F13.tallyOf('another-account');
} finally { fs.promises.readdir = realReaddir; }
ok(t13a.files === 2 && t13a.bytes === 10 && walked1 > 0 && t13b.files === 3 && t13b.bytes === 12 && walked2 === walked1 && t13c.files === 2 && t13c.bytes === 8 && t13d.files === 0 && !fs.existsSync(F13.layoutOf({ ...ID, att: 't1' }).file),
  `⑬ the tally walked ONCE (${walked1} folder reads) — 2 files, 10 bytes; a landing kept it current with no second walk (3 files, 12 bytes; reads still ${walked2}); a removal took its bytes off (${t13c.files} files, ${t13c.bytes} bytes); an account with nothing kept: 0`);

console.log('⑭ a person\'s limit');
const BY_LANDING = require(MC.write(REL, anchored(SRC, "at: Number(openedAt.get(x.file)) || (r && r.kept && Number(r.kept.at)) || 0", "at: (r && r.kept && Number(r.kept.at)) || 0", 'the opening ignored'), 'by-landing'));
const limitScene = async (M) => {
  const r = scene(), F = M.createChannelFiles({ root: r });
  const A = { ...ID, att: 'old' }, B = { ...ID, att: 'mid' }, C = { ...ID, att: 'new' };
  await F.put({ ...A, stream: chunks(['A'.repeat(40)]) }); await new Promise((z) => setTimeout(z, 5));
  await F.put({ ...B, stream: chunks(['B'.repeat(40)]) }); await new Promise((z) => setTimeout(z, 5));
  await F.put({ ...C, stream: chunks(['C'.repeat(40)]) });
  const none = await F.trimTo(ID.account, 0);
  const opened = new Map([[F.layoutOf(A).file, Date.now() + 1000]]);   // «old» was OPENED just now: the least recently opened is «mid»
  const cut = await F.trimTo(ID.account, 90, opened);
  const a1 = !!(await F.get(A) || {}).file, b1 = !!(await F.get(B) || {}).file, c1 = !!(await F.get(C) || {}).file, bRec = await F.recordOf(B);
  // ⑭b the SPARED file (the fresh read's MUST 4: the one just landed, one served this minute) — here the OLDEST, so only a spare keeps it
  const spareA = (f) => f === F.layoutOf(A).file;
  const spared = await F.trimTo(ID.account, 50, new Map(), { spare: spareA });
  const a2 = !!(await F.get(A) || {}).file, c2 = !!(await F.get(C) || {}).file;
  // ⑭d a limit the spared file ALONE passes: removing the rest never reaches it — nothing goes (the second read's should 2)
  const D = { ...ID, att: 'later' };
  await F.put({ ...D, stream: chunks(['D'.repeat(40)]) });
  const unreachable = await F.trimTo(ID.account, 30, new Map(), { spare: spareA });
  const d2 = !!(await F.get(D) || {}).file;
  // ⑭c a LANDING between its name and its record (its record says no «kept» yet) is never a trim's (the second read's MUST 2)
  const E = { ...ID, att: 'landing' }, LE = F.layoutOf(E);
  fs.mkdirSync(LE.msgDir, { recursive: true }); fs.writeFileSync(LE.file, 'E'.repeat(40)); fs.writeFileSync(LE.record, JSON.stringify({ v: 1, id: 'landing', msg: ID.msg, conv: ID.conv, account: ID.account, rel: LE.rel, kept: null, over: null, gone: null, removed: null }));
  const inflight = await F.trimTo(ID.account, 1, new Map());
  return { none, cut, a: a1, b: b1, c: c1, bRec, spared, a2, c2, unreachable, d2, inflight, e2: fs.existsSync(LE.file) };
};
const NO_SPARE = require(MC.write(REL, anchored(SRC, '      if (spared(x.file)) continue;\n', '', 'no file spared'), 'no-spare'));
const NO_REACH = require(MC.write(REL, anchored(SRC, "    if (fixedBytes > limit) { say(`${where}: the files just opened alone pass the person's limit — nothing removed`); return { removed: 0, bytes: 0, unreachable: true }; }\n", '', 'an unreachable limit trims anyway'), 'no-reach'));
const NO_INFLIGHT = require(MC.write(REL, anchored(SRC, '      if (!r || !r.kept) continue;', '      if (!r) continue;', 'a landing in flight trimmed'), 'no-inflight'));
const f14 = await limitScene(CF), f14r = await limitScene(BY_LANDING), f14s = await limitScene(NO_SPARE), f14u = await limitScene(NO_REACH), f14i = await limitScene(NO_INFLIGHT);
ok(f14.spared.removed === 1 && f14.a2 && !f14.c2 && f14s.spared.removed === 1 && !f14s.a2,
  `⑭b a limit of 50 with «old» spared (the file just landed / served this minute): «new» goes instead (${f14.spared.removed} removed), «old» stays — RED (no file spared): the spared file removed`, JSON.stringify({ spared: f14.spared, ctl: f14s.spared }));
ok(f14.unreachable.removed === 0 && f14.unreachable.unreachable === true && f14.d2 && f14u.unreachable.removed === 1 && !f14u.d2,
  `⑭d a limit of 30 the spared 40-byte file alone passes: nothing removed, said (${f14.unreachable.removed}) — RED (trims anyway): «later» removed for a limit it could never reach`, JSON.stringify({ u: f14.unreachable, ctl: f14u.unreachable }));
ok(f14.e2 && f14i.inflight.removed >= 1 && !f14i.e2,
  `⑭c a landing between its name and its record (no «kept» yet) is never a trim's: its file stands (${f14.e2}) — RED (a record without «kept» trimmed): the landing's file removed`, JSON.stringify({ inflight: f14.inflight, ctl: f14i.inflight }));
ok(f14.none.removed === 0 && f14.cut.removed === 1 && f14.a && !f14.b && f14.c && f14.bRec && f14.bRec.removed && f14.bRec.removed.by === 'limit' && f14.bRec.kept === null && f14r.cut.removed === 1 && !f14r.a,
  `⑭ no limit (0): ${f14.none.removed} removed; three files of 40 bytes under a limit of 90: ONE goes — «mid», the least recently OPENED («old» was opened just now), its record says removed by the limit — RED (the landing order alone): «old» removed, the file just opened`, JSON.stringify({ f14: { ...f14, bRec: undefined }, f14r: { cut: f14r.cut, a: f14r.a } }));

console.log('⑮ a file that landed without its record; a temp an ended process left');
// the fresh read's MUST 2: a file that took its name and then lost its record write (a full disk, a restart) stood with no record —
// every later open fetched it again and met «kept-name-stands» for good; and a temp an ENDED process left is swept at the walk
const NO_RECORD_FIRST = require(MC.write(REL, anchored(SRC, '      if (!(await readRecord(L.record))) await writeSmall(L.record, blank(s, L));\n      const how = await landName(tmp, L, s);\n', '      const how = await landName(tmp, L, s);\n', 'the record after the name (the release order)'), 'no-record-first'));
const orphan = async (M) => {
  const r = scene(), F = M.createChannelFiles({ root: r }); const L = F.layoutOf(ID);
  fs.mkdirSync(L.msgDir, { recursive: true }); fs.writeFileSync(L.file, 'hello world'); fs.writeFileSync(path.join(L.msgDir, '.part-0-0123456789ab'), 'left by an ended process');   // stale-pins: kept (a planted temp's own bytes, not a product pin)
  const past = new Date(Date.now() - 2 * 3600e3); fs.utimesSync(path.join(L.msgDir, '.part-0-0123456789ab'), past, past);   // untouched for two hours: an ended landing's
  fs.writeFileSync(path.join(L.msgDir, '.part-0-live00000000'), 'a landing still writing');   // written just now: a live landing's (whatever its pid) — it stays
  const a = await F.put({ ...ID, stream: chunks(['hello world']) }); const g = await F.get(ID);
  const tally = await M.createChannelFiles({ root: r }).tallyOf(ID.account);
  return { a: { landed: !!a.landed, already: !!a.already, stands: !!a.stands }, found: !!(g && g.file), tally, partLeft: fs.existsSync(path.join(L.msgDir, '.part-0-0123456789ab')), liveLeft: fs.existsSync(path.join(L.msgDir, '.part-0-live00000000')) };
};
const o15 = await orphan(CF), o15r = await orphan(NO_RECORD_FIRST);
ok(o15.a.landed && o15.a.already && o15.found && o15.tally.files === 1 && o15.tally.bytes === 11 && !o15.partLeft && o15.liveLeft && o15r.a.stands && !o15r.found,
  `⑮ a file standing with no record: the next landing meets it as THIS identity's («already»), its record completed, found; the tally ${o15.tally.files} file / ${o15.tally.bytes} bytes; a temp untouched for two hours swept at the walk, one written just now kept — RED (the record after the name): «kept-name-stands» for good, never found`, JSON.stringify({ o15, o15r }));

try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
report();
