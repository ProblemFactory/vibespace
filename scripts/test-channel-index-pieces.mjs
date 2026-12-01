#!/usr/bin/env node
// test-channel-index-pieces — row B-f37d A1 (lane lg-providers; the design memo's first unit, 主开发 r6644 / r6728 / r6689): THE ONE
// INDEX FILE, READ IN PIECES AND STOPPED WITHOUT ONE TURN. FAST, in-process: the real channels store in scratch folders (no engine, no
// server, no vendor). ① THE KEPT ROW COUNT (store.index.count(): O(1), kept at each birth, counted at the open, recounted once after an
// act that reached the whole map; 0 while held) equals the map's keys after every step; RED: a copy without the whole-map recount.
// ⑦ THE OWED ROW OF r6677 (line 9): the store's writeJsonAtomic — its temp opened, SYNCED, then renamed (a recorded order); a leftover temp
// never keeps its old mode. RED: the release's body (no sync).
import './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch } from './scratch.mjs';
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
  ok(bad.length === 0 && steps.length === 7 && steps[1].count === 40 && steps[3].count === 27 && steps[4].count === 28 && steps[5].count === 28 && steps[6].count === 0 && steps[6].held === true,
    'store.index.count() equals the map\'s keys after EVERY step — births, a touch that is no birth, a whole-map act deleting rows by its own hand (recounted), a birth after it, the next open (the journal replayed), a held start (0)', JSON.stringify(steps));
  const anchor = 'if (curTouch) curTouch.all = true; else { recount(); fire(null);';
  const mut = STORE_SRC.split(anchor).length === 2 ? MUTE.load('src/channel-store.js', STORE_SRC.replace(anchor, 'if (curTouch) curTouch.all = true; else { fire(null);'), 'count-no-recount') : null;
  const red = mut ? await countWalk(mut) : null;
  ok(!!red && red[3].count !== red[3].keys, 'RED CONTROL: a copy without the whole-map recount keeps a stale count after the act that deleted rows by its own hand', JSON.stringify(red && red[3]));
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
  };
  const r = refusals;
  ok(r.parse.ok === false && r.parse.why === 'parse' && r.parseRow.why === 'parse' && r.trailing.why === 'parse' && r.after.why === 'parse' && r.shapeArray.why === 'shape' && r.shapeNoConvs.why === 'shape' && r.shapeNull.why === 'shape',
    'refused by name: not JSON (cut short, a bad row, a trailing comma, bytes after the end) ⇒ parse; JSON that is not an index (an array, no «conversations», a null one) ⇒ shape — the release\'s own verdict in meaning', JSON.stringify(Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v.why]))));
  ok(r.row.ok === false && r.row.why === 'row' && r.row.key === 'a/big' && r.row.size > 4096 && /the row «a\/big»/.test(r.row.words) && /bytes/.test(r.row.words),
    'a single row past the row bound is refused BY NAME — its key and its size in the words (a person can act on them)', JSON.stringify({ why: r.row.why, key: r.row.key, size: r.row.size }));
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
  const written = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
  const st2 = createChannelStore({ dir, log: quiet });
  const live = st2.index.rows();
  ok(JSON.stringify(Object.keys(live)) === JSON.stringify(Object.keys(written.conversations)) && Object.keys(written.conversations).every((k) => JSON.stringify(live[k]) === JSON.stringify(written.conversations[k])) && st2.index.count() === 1500 && !st2.heldOf().length,
    'the store\'s open read the 1 500 rows the close wrote — the same rows in the same order (the map\'s order is data), the count kept', { rows: Object.keys(live).length });
  st2.close();
  // a row past the bound: the family HELD as it stands, the words name the row and its size
  const big = path.join(ROOT, 'bigrow'); fs.mkdirSync(big, { recursive: true });
  const bigText = JSON.stringify({ v: 1, conversations: { 'a/ok': { key: 'a/ok' }, 'a/huge': { key: 'a/huge', blob: 'x'.repeat(17 * 1024 * 1024) } } }, null, 1);
  fs.writeFileSync(path.join(big, 'index.json'), bigText);
  const said = [];
  const st3 = createChannelStore({ dir: big, log: { log() {}, warn: (m) => said.push(String(m)), error() {} } });
  const held = st3.heldOf(['index.json']).length === 1, line = said.find((m) => /a\/huge/.test(m)) || '';
  st3.close();
  ok(held && /the row «a\/huge»/.test(line) && /\d{8} bytes/.test(line) && fs.readFileSync(path.join(big, 'index.json'), 'utf8') === bigText,
    'a single row past 16 MB: the index HELD as it stands (nothing written), the words name the row and its size', line.slice(0, 240));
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
  const mut = STORE_SRC.split(anchor).length === 2 ? MUTE.load('src/channel-store.js', STORE_SRC.replace(anchor, '...(readWhole ? { readWhole } : {}),'), 'no-read-ends') : null;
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
  const rel = STORE_SRC.replace("  if (!missing && r.refused) throw named(", "  if (!missing && r.refused && r.refused.code !== 'not the expected shape') throw named(");
  const relMod = rel !== STORE_SRC ? MUTE.load('src/channel-store.js', rel.replace("  const ix = missing ? { v: 1, conversations: {} } : r.value;", "  if (!missing && r.refused) return JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));\n  const ix = missing ? { v: 1, conversations: {} } : r.value;"), 'family-release') : null;
  let back = null; try { back = relMod && relMod.readIndexFamily(d2); } catch { back = 'threw'; }
  ok(!!back && back !== 'threw' && Object.values((back && back.conversations) || {}).length === 0, 'RED CONTROL: the release\'s road hands the foreign document back unreplayed — its readers count no rows and pass', back);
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
  const mut = STORE_SRC.split(anchor).length === 2 ? MUTE.load('src/channel-store.js', STORE_SRC.replace(anchor, '  if (false) {'), 'no-empty-landing') : null;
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
  const a = 'function writeJsonAtomic(file, obj, { mode = null } = {}) {\n';
  const i = STORE_SRC.indexOf(a), j = i >= 0 ? STORE_SRC.indexOf('\n}\n', i) : -1;
  const release = 'function writeJsonAtomic(file, obj, { mode = null } = {}) {\n  const tmp = `${file}.tmp-${process.pid}`;\n  fs.writeFileSync(tmp, JSON.stringify(obj, RUNTIME_KEYS, 1), mode == null ? undefined : { mode });\n  if (mode != null) { try { fs.chmodSync(tmp, mode); } catch { } }\n  fs.renameSync(tmp, file);';
  const mut = i >= 0 && j > i && STORE_SRC.split(a).length === 2 ? MUTE.load('src/channel-store.js', STORE_SRC.slice(0, i) + release + STORE_SRC.slice(j), 'release-wja') : null;
  const red = mut ? syncedOrder(mut, 'red') : null;
  ok(!!red && !/sync/.test(red.seen) && red.mode === '600', `RED CONTROL: the release's body (temp + rename, no sync) went «${red && red.seen}» — no sync before the rename — the leg above would go red`, red);
}

report();
