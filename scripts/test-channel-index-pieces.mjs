#!/usr/bin/env node
// test-channel-index-pieces — row B-f37d A1 (lane lg-providers; the design memo's first unit, 主开发 r6644 / r6728 / r6689): THE ONE
// INDEX FILE, READ IN PIECES AND STOPPED WITHOUT ONE TURN. FAST, in-process: the real channels store in scratch folders (no engine, no
// server, no vendor). ① THE KEPT ROW COUNT (store.index.count(): O(1), kept at each birth, counted at the open, recounted once after an
// act that reached the whole map; 0 while held) equals the map's keys after every step; RED: a copy without the whole-map recount.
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

report();
