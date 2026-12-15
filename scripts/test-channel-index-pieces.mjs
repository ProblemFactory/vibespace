#!/usr/bin/env node
// test-channel-index-pieces — row B-f37d A1 (lane lg-providers; the design memo's first unit, 主开发 r6644 / r6728 / r6689): THE ONE
// INDEX FILE, READ IN PIECES AND STOPPED WITHOUT ONE TURN. FAST, in-process: the real channels store in scratch folders (no engine, no
// server, no vendor). ① THE KEPT ROW COUNT (store.index.count(): O(1), kept at each birth, counted at the open, recounted once after an
// act that reached the whole map; 0 while held) equals the map's keys after every step; RED: a copy without the whole-map recount.
// ⑤b THE TWO NO-ENGINE MIGRATIONS over a foreign index (r6728 (b)): failed by name at each start, retried; the start whole; one word
// each a start. RED: the release's road records them done. ⑧ (r6968 (2)) a list of rows past 20 000: refused by name, said once; REDs: the
// bound removed, said at every refusal. ⑨ (r6968 (6)) after a whole act the per-account keys are rebuilt in slices; RED: the release's lazy
// whole build. ⑦ THE OWED ROW OF r6677 (line 9): the store's writeJsonAtomic — its temp opened, SYNCED, then renamed (a recorded order); a leftover temp
// never keeps its old mode. RED: the release's body (no sync).
import './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const ROOT = scratch('chan-index-pieces');
const cleanup = () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } };
process.on('exit', cleanup);
fs.rmSync(ROOT, { recursive: true, force: true });
const MUTE = mutantCopies('chan-index-pieces', REPO);
const STORE_SRC = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf8');
const PIECES_SRC = fs.readFileSync(path.join(REPO, 'src/channel-index-pieces.js'), 'utf8');
const quiet = { log() {}, warn() {}, error() {} };
let seq = 0;

// ── ① THE KEPT ROW COUNT ─────────────────────────────────────────────────────────────────────────────────────────────
console.log('① the kept row count: equal to the map\'s keys after every step; recounted after a whole-map act; 0 while held');
async function countWalk(mod) {
  const { createChannelStore } = mod;
  const dir = path.join(ROOT, `c${++seq}`);
  const steps = [];
  const st = createChannelStore({ dir, log: quiet });
  const keys = () => Object.keys(st.index.rows()).length;
  const step = (what) => steps.push({ what, count: st.index.count(), keys: keys() });
  step('empty');
  await st.index.update(() => { for (let i = 0; i < 40; i++) st.index.entry(`a${i % 3}`, `c${i}`); });
  step('40 births');
  await st.index.update(() => { st.index.entry('a0', 'c0'); st.index.entry('a0', 'c0').title = 'again'; });
  step('a row touched again (no birth)');
  await st.index.update(() => { const all = st.index.live(); for (const k of Object.keys(all)) if (k.startsWith('a1/')) delete all[k]; });   // reached the whole map: deletes by its own hand
  step('a whole-map act deleting an account\'s rows');
  await st.index.update(() => { st.index.entry('a9', 'late'); });
  step('a birth after it');
  st.index.flush();   // every row's print known (the keyed removal's certain road)
  await st.index.update(() => { delete st.index.rows()['a0/c3']; st.index.touch('a0/c3'); });   // r6968 (3): a KEYED removal through the rows door
  step('a keyed removal through the rows door');
  await st.index.update(() => { st.index.rows()['a0/door'] = { key: 'a0/door', id: 'door', adapterId: 'a0' }; st.index.touch('a0/door'); });
  step('a birth through the rows door');
  st.close();
  const st2 = createChannelStore({ dir, log: quiet });
  steps.push({ what: 'the next open (the index + its journal replayed)', count: st2.index.count(), keys: Object.keys(st2.index.rows()).length });
  st2.close();
  fs.writeFileSync(path.join(dir, 'index.json'), '[1, 2, 3]');   // JSON, not an index: held «damaged»
  try { fs.rmSync(path.join(dir, 'index-acts.ndjson'), { force: true }); } catch { }
  const st3 = createChannelStore({ dir, log: quiet });
  steps.push({ what: 'a held start (a document that is not an index)', count: st3.index.count(), keys: Object.keys(st3.index.rows()).length, held: st3.heldOf(['index.json']).length === 1 });
  st3.close();
  return steps;
}
{
  const steps = await countWalk(require(path.join(REPO, 'src/channel-store.js')));
  const bad = steps.filter((x) => x.count !== x.keys);
  ok(bad.length === 0 && steps.length === 9 && steps[1].count === 40 && steps[3].count === 27 && steps[4].count === 28 && steps[5].count === 27 && steps[6].count === 28 && steps[7].count === 28 && steps[8].count === 0 && steps[8].held === true,
    'store.index.count() equals the map\'s keys after EVERY step — births, a touch that is no birth, a whole-map act deleting rows by its own hand (recounted), a birth after it, a keyed removal and a birth through the rows door (r6968 (3)), the next open (the journal replayed), a held start (0)', JSON.stringify(steps));
  const anchor = 'if (curTouch) curTouch.all = true; else { recount(); fire(null);';
  const mut = MUTE.load('src/channel-store.js', anchored(anchored(STORE_SRC, anchor, 'if (curTouch) curTouch.all = true; else { fire(null);', 'the whole-map recount removed'), "if (k === 'whole' || countUnsure) recount();", 'if (countUnsure) recount();', 'the whole act\'s recount removed'), 'count-no-recount');
  const red = mut ? await countWalk(mut) : null;
  ok(!!red && red[3].count !== red[3].keys, 'RED CONTROL: a copy without the whole-map recount keeps a stale count after the act that deleted rows by its own hand', JSON.stringify(red && red[3]));
  const keyed = MUTE.load('src/channel-store.js', anchored(STORE_SRC, "      if (bornNow) { if (!has) rowCount--; } else if (!fpReady) countUnsure = true; else if (!has && prev !== undefined) rowCount--; else if (prev === undefined) countUnsure = true;   // r7087 (3): born and gone in one act — uncounted whatever the prints\n", '', 'the keyed changes not followed (A1 before its follow)'), 'count-no-keyed');
  const rk = await countWalk(keyed);
  // (a keyed REMOVAL through touch() is a whole-map touch in this tree — «a removal moves the map's order» — so it is recounted on every
  // road; the keyed change that only the follow counts is a BIRTH through the rows door: step 6)
  ok(rk[6].count !== rk[6].keys, `RED CONTROL: A1 before its follow (no keyed change followed) keeps ${rk[6].count} for ${rk[6].keys} rows after a birth through the rows door — the leg above would go red`, JSON.stringify(rk[6]));
}

// ── ② THE SPLITTER (src/channel-index-pieces.js, PURE): the same object JSON.parse makes, at every piece size ─────────────
console.log('② the splitter: equal to JSON.parse of the whole text on every fixture, at every piece size; refusals by name');
{
  const PC = require(path.join(REPO, 'src/channel-index-pieces.js'));
  const split = (text, piece, opts = {}) => { const b = Buffer.isBuffer(text) ? text : Buffer.from(text, 'utf8'); const s = PC.createSplitter(opts); for (let i = 0; i < b.length; i += piece) s.push(b.subarray(i, Math.min(b.length, i + piece))); return s.end(); };
  const same = (a, b) => JSON.stringify(Object.keys(a)) === JSON.stringify(Object.keys(b)) && Object.keys(a).every((k) => JSON.stringify(a[k]) === JSON.stringify(b[k]))
    && (!a.conversations || typeof a.conversations !== 'object' || JSON.stringify(Object.keys(a.conversations)) === JSON.stringify(Object.keys(b.conversations)));
  const rows = {};
  for (let i = 0; i < 700; i++) rows[`acct${i % 3}/c${i}`] = { key: `acct${i % 3}/c${i}`, title: i % 5 ? `a title ${i}` : 'quotes \" and \\ backslashes \\\\" and braces { } [ ] in a string', n: i, list: [1, { a: '}' }, [']']], uni: i % 7 ? 'ü — 日本 — 😀' : '\ud800 a lone surrogate', empty: {}, nil: null };
  const store = JSON.stringify({ v: 1, conversations: rows, updatedAt: 7, accountGrants: { a: [1, 2] } }, null, 1);
  const fixtures = {
    'the store\'s own layout (JSON.stringify(ix, null, 1)), 700 rows': store,
    'compact (no whitespace)': JSON.stringify({ v: 1, conversations: rows, filters: [] }),
    'tables before and after, a string and a number at the top': JSON.stringify({ name: 'x \"y\"', conversations: { 'a/1': { k: 1 } }, n: -1.5e3, t: true, z: null }),
    'an empty map': '{ "v": 1, "conversations": {} }',
    'scalar rows (a string, a number, null, true)': '{"conversations":{"a/1":"s \\" t","a/2":42,"a/3":null,"a/4":true}}',
    'a duplicate row key (first place, last value) and a duplicate top key': '{"conversations":{"a/1":{"x":1},"a/2":{"x":2},"a/1":{"x":3}},"v":1,"v":2}',
    'a key named __proto__': '{"conversations":{"__proto__":{"polluted":true},"a/1":{}},"__proto__":{"top":1}}',
    'escaped quotes ending in backslashes inside keys': '{"conversations":{"a/\\\\":{"q":"\\\\\\""},"a/\\"q\\"":{}}}',
  };
  const pieces = [1, 2, 3, 7, 64, 4096];
  const bad = [];
  for (const [name, text] of Object.entries(fixtures)) {
    const whole = JSON.parse(text);
    for (const p of pieces) {
      const r = split(text, p, { chunkRows: 4 });
      if (!r.ok || !same(r.doc, whole) || r.rows !== Object.keys(whole.conversations || {}).length || r.bytes !== Buffer.byteLength(text)) bad.push(`${name} @${p}: ${r.ok ? 'differs' : r.words}`);
    }
  }
  ok(bad.length === 0, `the splitter's answer EQUALS JSON.parse of the whole text — ${Object.keys(fixtures).length} fixtures × piece sizes ${pieces.join(', ')} bytes (every boundary crossed: inside strings, escapes, keys, multi-byte characters, between rows), chunks of 4 rows`, JSON.stringify(bad.slice(0, 5)));
  const sha = (t) => require('crypto').createHash('sha1').update(t).digest('hex');
  ok(split(store, 4096).sha1 === sha(store), 'the streamed sha1 is the sha1 of the whole bytes (the start\'s print)');
  const refusals = {
    parse: split('{"conversations":{"a/1":{"x":1}', 3),
    parseRow: split('{"conversations":{"a/1":{"x":1,}}}', 5),
    trailing: split('{"conversations":{"a/1":{}},}', 4),
    after: split('{"conversations":{}} x', 4),
    shapeArray: split('[1, 2]', 2),
    shapeNoConvs: split('{"v":1}', 2),
    shapeNull: split('{"conversations":null}', 3),
    row: split(`{"conversations":{"a/small":{},"a/big":{"t":"${'x'.repeat(5000)}"}}}`, 512, { rowBytesMax: 4096 }),
    scalarNum: split('5', 1), scalarStr: split('"an index"', 3), scalarNull: split(' null ', 2), scalarBad: split('nul', 2),
  };
  const r = refusals;
  ok(r.parse.ok === false && r.parse.why === 'parse' && r.parseRow.why === 'parse' && r.trailing.why === 'parse' && r.after.why === 'parse' && r.shapeArray.why === 'shape' && r.shapeNoConvs.why === 'shape' && r.shapeNull.why === 'shape',
    'refused by name: not JSON (cut short, a bad row, a trailing comma, bytes after the end) ⇒ parse; JSON that is not an index (an array, no «conversations», a null one) ⇒ shape — the release\'s own verdict in meaning', JSON.stringify(Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v.why]))));
  ok(r.row.ok === false && r.row.why === 'row' && r.row.key === 'a/big' && r.row.size > 4096 && /the row «a\/big»/.test(r.row.words) && /bytes/.test(r.row.words),
    'a single row past the row bound is refused BY NAME — its key and its size in the words (a person can act on them)', JSON.stringify({ why: r.row.why, key: r.row.key, size: r.row.size }));
  // r6728 (a): a chunk is cut by BYTES too (after the row that passes the bound) — its one string stays small whatever the rows weigh
  const heavyRows = JSON.stringify({ v: 1, conversations: Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`a/h${i}`, { key: `a/h${i}`, t: 'w'.repeat(300 + i) }])) }, null, 1);
  const byBytes = split(heavyRows, 64, { chunkBytesMax: 1000 }), byRows = split(heavyRows, 64);
  ok(byBytes.ok && byRows.ok && byBytes.chunks >= 10 && byRows.chunks === 1 && JSON.stringify(byBytes.doc) === JSON.stringify(JSON.parse(heavyRows)) && JSON.stringify(byRows.doc) === JSON.stringify(JSON.parse(heavyRows)),
    `a chunk is cut by bytes as well as by rows: 40 rows of ~320 bytes under a 1 000-byte chunk bound parse in ${byBytes.chunks} chunks (one chunk under the default bounds: ${byRows.chunks}), the map equal to JSON.parse each time`, { byBytes: byBytes.chunks, byRows: byRows.chunks });
  ok(r.scalarNum.why === 'shape' && r.scalarStr.why === 'shape' && r.scalarNull.why === 'shape' && r.scalarBad.why === 'parse' && /not an index/.test(r.scalarNum.words),
    'a valid JSON document that is a single value (5, a string, null) is refused under the SHAPE\'s name, as the release said it; one that does not parse (nul) as not JSON (r6968 (4))', JSON.stringify({ n: r.scalarNum.why, s: r.scalarStr.why, z: r.scalarNull.why, b: r.scalarBad.why }));
  // r7087 THE MUST: a document that does not open with «{» or «[» past 64 KiB (a zero-filled index after a crash) is refused AT the bound —
  // the bytes COPIED and JOINED counted (Buffer.from of a buffer, Buffer.concat), never past the bound; nothing parsed
  const damaged = Buffer.alloc(300000, 0);
  const counted = (mod) => {
    const rf = Buffer.from, rc = Buffer.concat; let copied = 0, joined = 0;
    Buffer.from = function (x, ...a) { if (x && typeof x === 'object' && typeof x.length === 'number' && !(typeof a[0] === 'string')) copied += x.length; return rf.call(Buffer, x, ...a); };
    Buffer.concat = function (list, ...a) { joined = Math.max(joined, (list || []).reduce((n, b) => n + b.length, 0)); return rc.call(Buffer, list, ...a); };
    let r; try { const sp = mod.createSplitter(); for (let i = 0; i < damaged.length; i += 4096) sp.push(damaged.subarray(i, i + 4096)); r = sp.end(); } finally { Buffer.from = rf; Buffer.concat = rc; }
    return { why: r.why, words: String(r.words || '').slice(0, 160), copied, joined };
  };
  const dm = counted(PC);
  ok(dm.why === 'parse' && /runs past 65536 bytes/.test(dm.words) && dm.copied <= 65536 && dm.joined <= 65536, `a 300 000-byte document that opens with no «{» is refused AT its 64 KiB bound — ${dm.copied} bytes copied, ${dm.joined} joined (counted), nothing parsed (r7087)`, dm);
  const tipCopy = MUTE.load('src/channel-index-pieces.js', anchored(anchored(PIECES_SRC, 'if (scalarBytes + buf.length > scalarBytesMax) { scalarPast(scalarBytes + buf.length); return; } ', '', 'the single value collected whole (the follow\'s tip)'), "          if (n - i > scalarBytesMax) { scalarPast(n - i); break; }   // r7087: past the bound in its first piece — nothing copied\n", '', 'its first piece unbounded'), 'scalar-unbounded');
  const dt = counted(tipCopy);
  ok(dt.copied > 65536 && dt.joined > 65536, `RED CONTROL: the follow's tip collects the single value whole — ${dt.copied} bytes copied, ${dt.joined} joined — the leg above would go red`, dt);
  const arrConvs = split('{"conversations":[1,2]}', 3);
  ok(arrConvs.ok === true && Array.isArray(arrConvs.doc.conversations) && Array.isArray(JSON.parse('{"conversations":[1,2]}').conversations), 'an array «conversations» passes as the release\'s test passes it (an object of any kind): the verdict unchanged in meaning');
}

// ── ③ THE START READ IN PIECES ─────────────────────────────────────────────────────────────────────────────────────────
console.log('③ the start reads index.json in pieces: the map as written; a row past its bound held by name (its key and size)');
{
  const { createChannelStore } = require(path.join(REPO, 'src/channel-store.js'));
  const dir = path.join(ROOT, 'start'); const st = createChannelStore({ dir, log: quiet });
  await st.index.update(() => { for (let i = 0; i < 1500; i++) { const en = st.index.entry(`a${i % 4}`, `c${i}`); en.title = `t ${i} «ü» "q" \\ {}`; } });
  st.close();
  const written = require(path.join(REPO, 'src/channel-store.js')).readIndexFamily(dir);   // row B-f37d A1 (f): index + journal (the stop folds nothing)
  const st2 = createChannelStore({ dir, log: quiet });
  const live = st2.index.rows();
  ok(JSON.stringify(Object.keys(live)) === JSON.stringify(Object.keys(written.conversations)) && Object.keys(written.conversations).every((k) => JSON.stringify(live[k]) === JSON.stringify(written.conversations[k])) && st2.index.count() === 1500 && !st2.heldOf().length,
    'the store\'s open read the 1 500 rows the close left (index + journal) — the same rows in the same order (the map\'s order is data), the count kept', { rows: Object.keys(live).length });
  st2.close();
  // r6728 (a): A ROW A PRODUCT ROAD CAN WRITE IS NEVER NEWLY HELD — a row of 17 MB (a watcher's pending records are whole messages:
  // their own bounds reach it) is READ at the hub's bounds; the hold (its words name the row and its size — the refusal a person's change
  // meets) is only past the engine's longest string, where no release reads the file either: a suite stands in for that wall (indexPieces)
  const big = path.join(ROOT, 'bigrow'); fs.mkdirSync(big, { recursive: true });
  const bigText = JSON.stringify({ v: 1, conversations: { 'a/ok': { key: 'a/ok' }, 'a/huge': { key: 'a/huge', blob: 'x'.repeat(17 * 1024 * 1024) } } }, null, 1);
  fs.writeFileSync(path.join(big, 'index.json'), bigText);
  const bigScene = async (indexPieces) => {
    const s = createChannelStore({ dir: big, log: quiet, ...(indexPieces ? { indexPieces } : {}) });
    const held = s.heldOf(['index.json']).length === 1;
    let words = '', blob = 0;
    if (held) { try { await s.index.update(() => { s.index.entry('a', 'probe'); }); } catch (e) { words = String((e && e.message) || e); } }
    else blob = ((s.index.rows()['a/huge'] || {}).blob || '').length;
    s.close();
    return { held, blob, words, kept: fs.readFileSync(path.join(big, 'index.json'), 'utf8') === bigText };
  };
  const hub = await bigScene(null), wall = await bigScene({ rowBytesMax: 4 * 1024 * 1024 });
  ok(!hub.held && hub.blob === 17 * 1024 * 1024 && hub.kept, `a row of 17 MB is READ at the hub's bounds (held: ${hub.held}; its ${hub.blob} characters back) — no store a release reads is newly held for a row a product road can write`, { held: hub.held, blob: hub.blob });
  ok(wall.held && /the row «a\/huge»/.test(wall.words) && /\d{7,} bytes/.test(wall.words) && wall.kept, 'past the row bound (a 4 MB stand-in for the wall): the index HELD as it stands (nothing written), a change refused in words that name the row and its size', wall.words.slice(0, 240));
  const draft = await bigScene({ rowBytesMax: 16 * 1024 * 1024 });
  ok(draft.held, `RED CONTROL: the ten lines' first bound (16 MB a row) HOLDS this row (${draft.held}) — a store a release reads, held: the first leg above would go red`, { held: draft.held });
}

// ── ④ A BIG HELD FAMILY READS AGAIN FROM ITS HEAD AND TAIL (the cheap check reads no more; a whole text past the wall cannot) ──
console.log('④ the read again of a held index reads its head and tail only — a whole read walled by the engine\'s longest string never lifts it');
async function readAgainScene(mod, tag) {
  const { createChannelStore } = mod;
  const dir = path.join(ROOT, `again-${tag}`); fs.mkdirSync(dir, { recursive: true });
  const st0 = createChannelStore({ dir, log: quiet }); await st0.index.update(() => { st0.index.entry('a', 'one'); }); st0.close();
  const file = path.join(dir, 'index.json'), aside = path.join(ROOT, `again-${tag}.json`);
  fs.renameSync(file, aside); fs.mkdirSync(file);   // unreadable at the start (a folder in its place: EISDIR, whoever runs the suite): held, read again on its ladder
  const said = [];
  const st = createChannelStore({ dir, log: { log() {}, warn: (m) => said.push(String(m)), error() {} }, heldRetry: { firstMs: 30, maxMs: 60 } });
  const heldAtStart = st.heldOf(['index.json']).length === 1;
  fs.rmdirSync(file); fs.renameSync(aside, file);
  // the WALL placed: a whole read of this file answers as a file past the engine's longest string does
  const realRead = fs.promises.readFile; let walled = 0;
  fs.promises.readFile = async (f, ...rest) => { if (String(f) === file) { walled++; const e = new Error('Cannot create a string longer than 0x1fffffe8 characters'); e.code = 'ERR_STRING_TOO_LONG'; throw e; } return realRead(f, ...rest); };
  let readsAgain = false; const t0 = Date.now();
  // the fact: the lift said, or three whole reads walled with no lift (the release's road) — never a clock's verdict
  while (!readsAgain && walled < 3 && Date.now() - t0 < 20000) { await new Promise((r) => setTimeout(r, 10)); readsAgain = said.some((m) => /index\.json reads again/.test(m)); }
  fs.promises.readFile = realRead;
  st.close();
  return { heldAtStart, readsAgain, walled };
}
{
  const STORE = require(path.join(REPO, 'src/channel-store.js'));
  const a = await readAgainScene(STORE, 'a1');
  ok(a.heldAtStart && a.readsAgain, 'a held index whose whole read is walled READS AGAIN (head and tail: the cheap check) — «loaded at the next start»', a);
  const anchor = "...(readWhole ? { readWhole } : {}), ...(big ? { readEnds } : {}),";
  const mut = MUTE.load('src/channel-store.js', anchored(STORE_SRC, anchor, '...(readWhole ? { readWhole } : {}),', 'the read again of head and tail removed'), 'no-read-ends');
  const red = mut ? await readAgainScene(mut, 'red') : null;
  ok(!!red && red.heldAtStart && !red.readsAgain, 'RED CONTROL: the release\'s read again (the whole text) never lifts it while the wall stands', red);
}

// ── ⑤ readIndexFamily: a document that is not an index THROWS by name (r6728 (b)) ───────────────────────────────────────
console.log('⑤ readIndexFamily (the readers with no engine): in pieces; a document of another shape throws by name');
{
  const STORE = require(path.join(REPO, 'src/channel-store.js'));
  const d1 = path.join(ROOT, 'family-ok'); const st = STORE.createChannelStore({ dir: d1, log: quiet });
  await st.index.update(() => { for (let i = 0; i < 30; i++) st.index.entry('a', `c${i}`); }); await st.index.update(() => { st.index.entry('a', 'late'); });
  st.close();
  const fam = STORE.readIndexFamily(d1);
  ok(!!fam && Object.keys(fam.conversations).length === 31, 'the family read in pieces: index.json + its journal replayed = 31 rows', { rows: fam && Object.keys(fam.conversations).length });
  const d2 = path.join(ROOT, 'family-foreign'); fs.mkdirSync(d2, { recursive: true }); fs.writeFileSync(path.join(d2, 'index.json'), JSON.stringify({ v: 1, rows: [] }));
  let threw = null; try { STORE.readIndexFamily(d2); } catch (e) { threw = e; }
  ok(!!threw && threw.code === 'EINDEXSHAPE' && threw.file === 'index.json' && /not an index/.test(threw.message), 'a document that is not an index THROWS by name (EINDEXSHAPE, the file named) — a migration with no engine never counts it as no rows and passes', threw && { code: threw.code, file: threw.file });
  const relMod = MUTE.load('src/channel-store.js', anchored(anchored(STORE_SRC, "  if (!missing && r.refused) throw named(", "  if (!missing && r.refused && r.refused.code !== 'not the expected shape') throw named(", 'the shape refusal removed'), "  const ix = missing ? { v: 1, conversations: {} } : r.value;", "  if (!missing && r.refused) return JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));\n  const ix = missing ? { v: 1, conversations: {} } : r.value;", 'the foreign document handed back'), 'family-release');
  let back = null; try { back = relMod && relMod.readIndexFamily(d2); } catch { back = 'threw'; }
  ok(!!back && back !== 'threw' && Object.values((back && back.conversations) || {}).length === 0, 'RED CONTROL: the release\'s road hands the foreign document back unreplayed — its readers count no rows and pass', back);
}

// ── ⑤b THE TWO MIGRATIONS WITH NO ENGINE OVER A FOREIGN INDEX (r6728 (b)): each FAILS by name and is retried at the next start;
//    the start goes on (a migration after them runs); one word each a start, never at every tick ───────────────────────────
console.log('⑤b the no-engine migrations over a foreign index: failed by name, retried at the next start, the start whole, said once a start');
{
  const STORE = require(path.join(REPO, 'src/channel-store.js'));
  const { runMigrations } = require(path.join(REPO, 'src/migration-runner.js'));
  const MG = require(path.join(REPO, 'src/server/migrations.js'));
  const IDS = ['2026-09-channels-aggregated-im', '2026-09-channels-access-watchers'];
  const scene = (tag) => {
    const r = path.join(ROOT, `mig-${tag}`), d = path.join(r, 'data'), home = path.join(ROOT, `mig-home-${tag}`);
    fs.mkdirSync(path.join(d, 'channels'), { recursive: true }); fs.mkdirSync(home, { recursive: true });
    fs.writeFileSync(path.join(d, 'channels', 'index.json'), JSON.stringify({ v: 1, rows: [{ title: 'a row of another shape', tracked: true }] }));
    const after = { id: 'zz-after-the-channels', run: () => ({ ran: 1 }) };   // a migration after them: the start goes on past the refusals
    const start = () => {
      const warns = [];
      const mm = MG.create({ rootDir: r, homeDir: home, serverNotice: () => { }, channels: null });
      const res = runMigrations({ ledgerPath: path.join(d, 'migrations.json'), migrations: [...mm.MIGRATIONS.filter((x) => IDS.includes(x.id)), after], log: () => { }, warn: (...a) => warns.push(a.join(' ')) });
      return { res: res.map((x) => ({ id: x.id, status: x.status, error: String(x.error || '').slice(0, 200) })), warns: warns.map((w) => w.slice(0, 200)) };
    };
    return [start(), start()];
  };
  const failedByName = (s) => IDS.every((id) => { const x = s.res.find((y) => y.id === id); return !!x && x.status === 'failed' && x.error.includes('index.json') && x.error.includes('EINDEXSHAPE'); });
  const saidOnce = (s) => IDS.every((id) => s.warns.filter((w) => w.includes(id)).length === 1);
  const statusOf = (s, id) => (s.res.find((x) => x.id === id) || {}).status || null;
  const [s1, s2] = scene('a1');
  ok(failedByName(s1) && failedByName(s2) && saidOnce(s1) && saidOnce(s2) && statusOf(s1, 'zz-after-the-channels') === 'ran' && statusOf(s2, 'zz-after-the-channels') === 'already', `two starts over a foreign index: each no-engine migration FAILED by name at both (index.json, EINDEXSHAPE — retried at the next start), one word each a start (${s1.warns.length} / ${s2.warns.length} lines); the migration after them ran at the first start (${statusOf(s1, 'zz-after-the-channels')}) — the start whole`, { s1, s2 });
  // RED CONTROL: the release's road (⑤'s copy hands the foreign document back unreplayed) — the migrations count no rows and are RECORDED
  const relMod = MUTE.load('src/channel-store.js', anchored(anchored(STORE_SRC, "  if (!missing && r.refused) throw named(", "  if (!missing && r.refused && r.refused.code !== 'not the expected shape') throw named(", 'the shape refusal removed'), "  const ix = missing ? { v: 1, conversations: {} } : r.value;", "  if (!missing && r.refused) return JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));\n  const ix = missing ? { v: 1, conversations: {} } : r.value;", 'the foreign document handed back'), 'release-family-mig');
  const real = STORE.readIndexFamily;
  let red = null;
  STORE.readIndexFamily = relMod.readIndexFamily; try { red = scene('red'); } finally { STORE.readIndexFamily = real; }
  ok(!!red && IDS.every((id) => statusOf(red[0], id) === 'ran'), `RED CONTROL: the release's road (the foreign document handed back) — the two migrations count no rows and are RECORDED done (${red ? IDS.map((id) => statusOf(red[0], id)).join(', ') : 'no copy'}) — stranded for good: the leg above would go red`, red && red[0]);
}

// ── ⑥ AN INDEX READ MISSING WHERE NONE STOOD LANDS EMPTY AT THE OPEN (r6728, line 6) ─────────────────────────────────────
console.log('⑥ a fresh folder: an empty index lands at the open, so the first birth is journaled; where a journal or a log stands: as the release');
async function freshScene(mod, tag, plant = null) {
  const { createChannelStore } = mod;
  const dir = path.join(ROOT, `fresh-${tag}`); fs.mkdirSync(dir, { recursive: true });
  if (plant) plant(dir);
  const st = createChannelStore({ dir, log: quiet });
  const landed = fs.existsSync(path.join(dir, 'index.json'));
  await st.index.update(() => { st.index.entry('a', 'first'); });
  const js = st.index.journalStats();
  st.close();
  return { landed, wholeOwedAfterBirth: !!js.wholeOwed, journalLines: js.lines };
}
{
  const STORE = require(path.join(REPO, 'src/channel-store.js'));
  const fresh = await freshScene(STORE, 'a1');
  ok(fresh.landed && !fresh.wholeOwedAfterBirth && fresh.journalLines >= 1, 'a fresh folder: index.json (empty) is on disk after the open, and the first birth rides the JOURNAL (no whole write owed)', fresh);
  const withJournal = await freshScene(STORE, 'journal', (d) => fs.writeFileSync(path.join(d, 'index-acts.ndjson'), JSON.stringify({ seq: 1, at: 1, rows: { 'a/old': { key: 'a/old', id: 'old', adapterId: 'a' } } }) + '\n'));
  const withLog = await freshScene(STORE, 'log', (d) => { fs.mkdirSync(path.join(d, 'msgs', 'a'), { recursive: true }); fs.writeFileSync(path.join(d, 'msgs', 'a', 'old.ndjson'), '{"vendorId":"m1","at":1}\n'); });
  ok(!withJournal.landed && !withLog.landed, 'where a journal stands, or a message log, an index that once stood is NOT replaced by an empty one at the open — the start is the release\'s', { withJournal, withLog });
  const anchor = '  if (ixLoad.missing && !ixLoad.blocked && !actsAtStart && !logsStand()) {';
  const mut = MUTE.load('src/channel-store.js', anchored(STORE_SRC, anchor, '  if (false) {', 'the empty landing removed'), 'no-empty-landing');
  const red = mut ? await freshScene(mut, 'red') : null;
  ok(!!red && !red.landed && red.wholeOwedAfterBirth, 'RED CONTROL: the release\'s road — no index at the open, the first birth journals nothing and owes the whole file (the 5× loss road)', red);
}

// ── ⑦ THE OWED ROW OF r6677 CURED (line 9): the store's writeJsonAtomic syncs its temp before the rename ─────────────────
console.log('⑦ writeJsonAtomic: open, write, SYNC, close, rename — a recorded order; a leftover temp never keeps its old mode');
function syncedOrder(mod, tag) {
  const dir = path.join(ROOT, `wja-${tag}`); fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'memo.json'), tmp = `${file}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, 'a crashed write\'s leftover', { mode: 0o644 }); fs.chmodSync(tmp, 0o644);
  const seen = [], fds = new Set(), real = { openSync: fs.openSync, fsyncSync: fs.fsyncSync, renameSync: fs.renameSync };
  fs.openSync = function (p, ...a) { const fd = real.openSync.call(fs, p, ...a); if (p === tmp) { fds.add(fd); seen.push('open'); } return fd; };
  fs.fsyncSync = function (fd, ...a) { if (fds.has(fd)) seen.push('sync'); return real.fsyncSync.call(fs, fd, ...a); };
  fs.renameSync = function (from, to, ...a) { if (from === tmp && to === file) seen.push('rename'); return real.renameSync.call(fs, from, to, ...a); };
  let threw = null;
  try { mod.writeJsonAtomic(file, { code: 'refused', _runtime: 1 }, { mode: 0o600 }); } catch (e) { threw = String((e && e.message) || e); }
  finally { Object.assign(fs, real); }
  let body = null; try { body = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { }
  return { seen: seen.join(' → '), threw, body, mode: (() => { try { return (fs.statSync(file).mode & 0o777).toString(8); } catch { return null; } })(), tmpLeft: fs.existsSync(tmp) };
}
{
  const STORE = require(path.join(REPO, 'src/channel-store.js'));
  const r = syncedOrder(STORE, 'a1');
  ok(r.seen === 'open → sync → rename' && !r.threw && r.body && r.body.code === 'refused' && !('_runtime' in r.body) && r.mode === '600' && !r.tmpLeft, `the store's writeJsonAtomic (its one product caller: the avatars' refusal memo) went «${r.seen}» — the temp synced before it took the name; the landed file reads back (runtime keys dropped), mode ${r.mode} over a leftover 644 temp; no temp left`, r);
  const mut = MUTE.load('src/channel-store.js', anchored(STORE_SRC, "  if (mode != null) { try { fs.unlinkSync(tmp); } catch { /* none left */ } }\n  FC.renameSynced(tmp, file, JSON.stringify(obj, RUNTIME_KEYS, 1), { mode: mode == null ? undefined : mode, where: '[channels] a small store (writeJsonAtomic)' });", "  fs.writeFileSync(tmp, JSON.stringify(obj, RUNTIME_KEYS, 1), mode == null ? undefined : { mode });\n  if (mode != null) { try { fs.chmodSync(tmp, mode); } catch { } }\n  fs.renameSync(tmp, file);", 'the release\'s body (no sync)'), 'release-wja');
  const red = mut ? syncedOrder(mut, 'red') : null;
  ok(!!red && !/sync/.test(red.seen) && red.mode === '600', `RED CONTROL: the release's body (temp + rename, no sync) went «${red && red.seen}» — no sync before the rename — the leg above would go red`, red);
}

// ── ⑧ THE ONE-STRING SIDE ROAD BOUNDED (r6968 (2)): a map whose rows are a LIST (a hand-made document) past 20 000 rows ───────
console.log('⑧ a map whose rows are not plain rows past 20 000: refused by name, said once, index.json untouched');
async function oneStringScene(mod, tag) {
  const dir = path.join(ROOT, `onestring-${tag}`); fs.mkdirSync(dir, { recursive: true });
  const text = JSON.stringify({ v: 1, conversations: Array.from({ length: 20001 }, (_, i) => ({ key: `a/x${i}` })) });
  fs.writeFileSync(path.join(dir, 'index.json'), text);
  const said = [];
  const st = mod.createChannelStore({ dir, log: { log() {}, warn: (m) => said.push(String(m)), error() {} } });
  await st.index.update((ix) => { ix.policies = { a: { mode: 'x' } }; });   // a change the index owes
  const flushes = [st.index.flush(), st.index.flush()];
  let closeThrew = null; try { st.close(); } catch (e) { closeThrew = String((e && e.message) || e); }
  const foldAfter = await st.index.fold();   // r7087 (1): a CLOSED store asked «is it on disk» over the refused index
  return { held: st.heldOf(['index.json']).length, flushes, closeThrew, foldAfter, refusals: said.filter((m) => /EINDEXONESTRING/.test(m)).length, words: (said.find((m) => /EINDEXONESTRING/.test(m)) || '').slice(0, 200), untouched: fs.readFileSync(path.join(dir, 'index.json'), 'utf8') === text };
}
{
  const STORE = require(path.join(REPO, 'src/channel-store.js'));
  const r = await oneStringScene(STORE, 'a1');
  ok(r.held === 0 && r.flushes.every((x) => x === false) && !r.closeThrew && r.refusals === 1 && /more than 20000/.test(r.words) && r.untouched, `a list of 20 001 rows: two flushes and the stop wrote nothing (${JSON.stringify(r.flushes)}, the stop ${r.closeThrew ? 'threw' : 'quiet'}), refused by name ONCE (${r.refusals}: EINDEXONESTRING), index.json byte for byte`, r);
  ok(r.foldAfter === false, `the CLOSED store asked «is it on disk» over that index answers ${r.foldAfter} — never «done» over an index the refusal did not write (r7087 (1))`, r);
  const yes = MUTE.load('src/channel-store.js', anchored(STORE_SRC, '      fold: () => { if (closed) { try { flush(); } catch { return Promise.resolve(false); } return Promise.resolve(!flushDeferred && !ixLoad.blocked && !oneStringRefused()); }', '      fold: () => { if (closed) { try { flush(); } catch { return Promise.resolve(false); } return Promise.resolve(!ixLoad.blocked); }', 'the closed answer blind to the refusal (the follow\'s tip)'), 'onestring-closed-yes');
  const ry = await oneStringScene(yes, 'red-closed');
  ok(ry.foldAfter === true, `RED CONTROL: the follow's tip answers ${ry.foldAfter} on the closed store — the leg above would go red`, ry);
  const open = MUTE.load('src/channel-store.js', anchored(STORE_SRC, '  const oneStringRefused = () => !plainRows(ix.conversations) && countRowsTo(ix.conversations, ONE_STRING_ROWS_MAX) > ONE_STRING_ROWS_MAX;', '  const oneStringRefused = () => false;', 'the bound removed'), 'onestring-open');
  const ro = await oneStringScene(open, 'red-open');
  ok(!ro.untouched, `RED CONTROL: the bound removed — the one-string road rewrote index.json (untouched: ${ro.untouched}) — the leg above would go red`, ro);
  const again = MUTE.load('src/channel-store.js', anchored(STORE_SRC, '  const sayOneString = () => { if (oneStringSaid) return; oneStringSaid = true;', '  const sayOneString = () => {', 'said at every refusal'), 'onestring-again');
  const ra = await oneStringScene(again, 'red-again');
  ok(ra.refusals > 1, `RED CONTROL: said at every refusal — ${ra.refusals} lines — the leg above would go red`, ra);
}

// ── ⑨ THE PER-ACCOUNT KEYS AFTER A WHOLE ACT: rebuilt IN SLICES (r6968 (6)), never whole in the next reader's turn ─────────
console.log('⑨ a whole-map act: the per-account keys rebuilt in slices (a reader awaits them), the kept keys equal a walk');
async function keysScene(mod, tag) {
  const dir = path.join(ROOT, `keys-${tag}`); fs.mkdirSync(dir, { recursive: true });
  const st = mod.createChannelStore({ dir, log: quiet, walk: { syncRows: 64, sliceMs: 0 } });
  await st.index.update(() => { for (let i = 0; i < 300; i++) st.index.entry(`k${i % 2}`, `c${i}`); });
  st.index.keysOf('k0'); await st.index.keysReady();
  const b0 = st.index.keysStats().builds;
  await st.index.update((ix) => { for (const k of Object.keys(ix.conversations)) ix.conversations[k].unread = 1; });   // reaches the whole map
  const warming = st.index.keysStats().warming;
  await st.index.keysReady();
  const kept = st.index.keysOf('k0'), walked = Object.keys(st.index.rows()).filter((k) => k.startsWith('k0/'));
  const out = { warming, builds: st.index.keysStats().builds - b0, same: JSON.stringify(kept) === JSON.stringify(walked), rows: kept.length };
  st.close();
  return out;
}
{
  const STORE = require(path.join(REPO, 'src/channel-store.js'));
  const r = await keysScene(STORE, 'a1');
  ok(r.warming && r.same && r.rows === 150, `after a whole-map act the per-account keys are being rebuilt in slices at once (warming: ${r.warming}); awaited, the kept keys equal a walk of the map (${r.rows} rows, in order: ${r.same})`, r);
  const lazy = MUTE.load('src/channel-store.js', anchored(STORE_SRC, '    if (key === null && !closed) acctWarmStart();', '', 'the whole touch starts no build'), 'keys-lazy');
  const rl = await keysScene(lazy, 'red');
  ok(!rl.warming, `RED CONTROL: the release's whole touch (the keys dropped, built whole by the next reader in its turn) — warming: ${rl.warming} — the leg above would go red`, rl);
}

// ── ⑩ A ROW BORN AND REMOVED IN ONE ACT WHILE THE PRINTS ARE NOT READY (r7087 (3)): the count stays the map's ──────────────────────
console.log('⑩ born and gone in one act, the layout being built in slices (no prints): the count equals the map');
async function bornGoneScene(mod, tag) {
  const dir = path.join(ROOT, `borngone-${tag}`); fs.mkdirSync(dir, { recursive: true });
  let letGo = null, standing = false; const held = new Promise((z) => { letGo = z; });
  const st = mod.createChannelStore({ dir, log: quiet, walk: { syncRows: 64, sliceMs: 0, onSlice: async (i, what) => { if (what !== 'layout' || standing) return; standing = true; await held; } } });
  await st.index.update(() => { for (let i = 0; i < 300; i++) st.index.entry(`b${i % 2}`, `c${i}`); });
  await st.index.update((ix) => { for (const k of Object.keys(ix.conversations)) ix.conversations[k].unread = 1; });   // a whole act: the next write lays the map out in slices
  const folded = st.index.fold();
  for (let k = 0; k < 400 && !standing; k++) await new Promise((z) => setTimeout(z, 10));   // the layout's first slice held (a fact; its harness bound in the loop)
  const out = { standing };
  await st.index.update(() => { st.index.entry('z', 'brief').title = 'born'; delete st.index.rows()['z/brief']; });   // born and gone in one act
  out.count = st.index.count(); out.keys = Object.keys(st.index.rows()).length;
  letGo(); await folded.catch(() => false);
  st.close();
  return out;
}
{
  const STORE = require(path.join(REPO, 'src/channel-store.js'));
  const r = await bornGoneScene(STORE, 'a1');
  ok(r.standing && r.count === r.keys, `a row born and removed in one act while the layout is built in slices: count ${r.count} = keys ${r.keys} (r7087 (3))`, r);
  if (!r.standing) console.error('  HARNESS (⑩): the layout\'s first slice was never seen held — the scene\'s premise (no prints) did not stand');
  const tip = MUTE.load('src/channel-store.js', anchored(STORE_SRC, "      if (bornNow) { if (!has) rowCount--; } else if (!fpReady) countUnsure = true;", "      if (!fpReady) { if (!bornNow) countUnsure = true; } else if (bornNow) { if (!has) rowCount--; }", "the follow's tip: no prints, nothing counted"), 'borngone-tip');
  const rt = await bornGoneScene(tip, 'red');
  ok(rt.standing && rt.count === rt.keys + 1, `RED CONTROL: the follow's tip leaves the count one too high (${rt.count} for ${rt.keys}) — the leg above would go red`, rt);
}

report();
