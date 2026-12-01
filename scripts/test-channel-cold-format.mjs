#!/usr/bin/env node
// test-channel-cold-format — B-f37d C1a (lane bl-scratch, 主开发 r6756 / r7013 / r7144): THE BORN-COLD ARCHIVE's SEGMENT FORMAT, PURE.
// FAST, in-process, made-up threads only: build → parse gives the same threads (1, 2 and 2 048 of them; a 2 049th refused); every
// refusal by its NAME (size, head, shape, whose, seat, sum, offset, line, build); PARSE NEVER TRUSTS THE HEAD before the size equation
// (r7144 (a)) — a torn head naming two thousand million rows allocates nothing and reads nothing past the head; AN OFFSET NEVER POINTS
// OUTSIDE ITS BLOCK and a line past its bound is refused, never parsed (r7144 (b)); the print pinned by its vector and ONE function
// with the store's fpOf (the debt r7144 (c) names); the row maker of exactly the eight facts; the module requires nothing. Each law has
// its RED: the module with that guard cut, in a copy. Run: node scripts/test-channel-cold-format.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const MC = mutantCopies('channel-cold-format', REPO); scratch('channel-cold-format');
const REL = 'src/channel-cold-format.js', SRC = fs.readFileSync(path.join(REPO, REL), 'utf8');
const F = require(path.join(REPO, REL));
const copy = (text, tag) => MC.load(REL, text, tag);
const sum = (b) => crypto.createHash('sha1').update(b).digest('hex');
const O = { acct: 'acct-made-up', owner: '0123456789abcdef', seg: 7, landedAt: 1700000000000, sum };
const thread = (i, x = {}) => ({ id: `t${i}`, title: `Made-up title ${i}`, participants: 'userL, userW', lastAt: 1700000000000 - i * 1000, ...x });
const many = (n) => Array.from({ length: n }, (_, i) => thread(i));
const reason = (fn) => { try { fn(); return null; } catch (e) { return e.reason || `(no reason: ${e.message})`; } };
const plain = (t) => JSON.parse(JSON.stringify(t));
const headText = (b) => new TextDecoder().decode(b.subarray(0, 511)).replace(/ +$/, '');
/** rewrite a segment's head (a whole JSON object, padded) — the sum recomputed over its columns unless told not to */
function rehead(bytes, patch, { resum = true } = {}) {
  const h = { ...JSON.parse(headText(bytes)), ...patch };
  const out = bytes.slice();
  if (resum) h.sum = sum(out.subarray(512, h.namesAt));
  const hb = new TextEncoder().encode(JSON.stringify(h));
  out.fill(0x20, 0, 511); out.set(hb, 0); out[511] = 0x0a;
  return out;
}

try {
  console.log('① build → parse gives the same threads (1, 2 and 2 048 of them); a 2 049th refused by name');
  {
    for (const n of [1, 2, 2048]) {
      const ts = many(n).map((t, i) => (i % 3 === 1 ? { ...t, vendorId: `v${i}`, kind: 'chat', app: true } : t));
      const b = F.build(ts, O), p = F.parse(b, { acct: O.acct, owner: O.owner, seg: O.seg, rows: n, bytes: b.length }, { sum });
      const want = ts.map((t) => { const l = { id: t.id, title: t.title, participants: t.participants, lastAt: t.lastAt }; if (t.vendorId) l.vendorId = t.vendorId; if (t.kind) l.kind = t.kind; if (t.app) l.app = true; return l; });
      ok(JSON.stringify(p.threads) === JSON.stringify(want) && p.head.rows === n && p.head.minAt === Math.min(...ts.map((t) => t.lastAt)) && p.head.maxAt === Math.max(...ts.map((t) => t.lastAt)) && b.length === 512 + 24 * n + 8 + p.head.namesLen + p.head.rowsLen,
        `${n} thread(s): built (${b.length} bytes) and parsed back the same, the head's facts and the size equation true`);
    }
    ok(reason(() => F.build(many(2049), O)) === 'build' && reason(() => F.build([], O)) === 'build', 'a 2 049th thread and an empty segment: refused at build, by name');
    ok(reason(() => F.build([thread(1, { title: '' })], O)) === 'build' && reason(() => F.build([thread(1, { lastAt: 0 })], O)) === 'build', 'an unnamed or undated thread never lands cold (the memo\'s F6): refused at build');
    ok(reason(() => F.build([thread(1, { title: 'x'.repeat(F.MAX_LINE) })], O)) === 'build', `a thread whose line would pass ${F.MAX_LINE} bytes: refused at build, never cut`);
  }

  console.log('② every refusal by its NAME — and nothing parsed past it');
  {
    const b = F.build(many(3), O), ex = { acct: O.acct, owner: O.owner, seg: O.seg, rows: 3, bytes: b.length };
    const short = b.subarray(0, b.length - 1), long = new Uint8Array(b.length + 1); long.set(b);
    const kind = rehead(b, { kind: 'vs-other' }), acct2 = F.build(many(3), { ...O, acct: 'someone-else' });
    const flip = b.slice(); flip[520] ^= 1;   // a print's byte: the columns no longer match their sum
    const line = b.slice(); { const h = JSON.parse(headText(b)); line[h.rowsAt + 2] = 0x78; }   // a row line's byte («"id"» → «"xd"»)
    const got = { short: reason(() => F.parse(short, {}, { sum })), long: reason(() => F.parse(long, {}, { sum })), manifest: reason(() => F.parse(b, { bytes: b.length + 5 }, { sum })), kind: reason(() => F.parse(kind, {}, { sum })),
      whose: reason(() => F.parse(acct2, ex, { sum })), seat: reason(() => F.parse(b, { ...ex, seg: 8 }, { sum })), sum: reason(() => F.parse(flip, ex, { sum })), line: reason(() => F.parse(line, ex, { sum })), nosum: reason(() => F.parse(b, ex, {})) };
    ok(got.short === 'size' && got.long === 'size' && got.manifest === 'size' && got.kind === 'shape' && got.whose === 'whose' && got.seat === 'seat' && got.sum === 'sum' && got.line === 'line' && got.nosum === 'sum',
      `one byte short / long, the manifest's size, another kind, another account, another seat, a torn sum, a broken line, no hash handed: ${JSON.stringify(got)}`);
    ok(F.REASONS.every((r) => /^[a-z]+$/.test(r)) && (() => { try { F.parse(flip, ex, { sum }); } catch (e) { return e.code === 'COLD_SUM'; } return false; })(), 'each refusal carries its reason as a code (COLD_<REASON>), the one C1b\'s torn entry writes');
    ok(reason(() => F.build(many(1), { ...O, acct: 'a'.repeat(400) })) === 'build', 'an account id that would pass the 512-byte head: refused at build, never cut (主开发 r7013 (1))');
  }

  console.log('③ PARSE NEVER TRUSTS THE HEAD (主开发 r7144 (a)): its numbers whole and bounded, the size equation true, BEFORE anything else is read');
  {
    const b = F.build(many(2), O), h = JSON.parse(headText(b));
    let calls = 0; const spy = (x) => { calls++; return sum(x); };
    const R = 2000000000, NA = 512 + 24 * R + 8;   // a torn head naming two thousand million rows (its places where they would stand), and nothing past it
    const huge = rehead(b.subarray(0, 512), { rows: R, namesAt: NA, rowsAt: NA + h.namesLen }, { resum: false });
    const r1 = reason(() => F.parse(huge, {}, { sum: spy }));
    const r2 = reason(() => F.parse(rehead(b, { rows: 1.5 }, { resum: false }), {}, { sum: spy })), r3 = reason(() => F.parse(rehead(b, { rowsLen: '9' }, { resum: false }), {}, { sum: spy }));
    const r4 = reason(() => F.parse(rehead(b, { rowsLen: h.rowsLen + 1 }, { resum: false }), {}, { sum: spy }));   // the size equation broken by one byte
    ok(r1 === 'head' && r2 === 'head' && r3 === 'head' && r4 === 'size' && calls === 0,
      `two thousand million rows («${r1}»), a fraction («${r2}»), a number written as text («${r3}»), the equation off by one («${r4}»): refused by name, and the hash never asked — no column read (${calls} reads)`);
    // RED: the bounds cut (the head's numbers trusted) — the torn head reaches the columns (its hash asked) or allocates by its count
    const TRUSTING = anchored(anchored(SRC, "  if (!isWhole(h.rows, 1, MAX_ROWS)) throw refused('head', `rows ${JSON.stringify(h.rows)} is not a whole number 1..${MAX_ROWS}`);\n", '', 'the rows bound'),
      "  if (bytes.length !== size) throw refused('size', `${bytes.length} bytes, the size equation says ${size}`);\n", '', 'the size equation');
    let redCalls = 0; const redSpy = (x) => { redCalls++; return sum(x); };
    const rr = reason(() => copy(TRUSTING, 'trusting').parse(huge, {}, { sum: redSpy }));
    ok(TRUSTING !== SRC && (redCalls > 0 || rr !== 'head'), `RED (the bounds and the equation cut, in a copy): the torn head went on («${rr}», the hash asked ${redCalls} time(s))`);
  }

  console.log('④ AN OFFSET NEVER POINTS OUTSIDE ITS BLOCK; a line past its bound is refused, NEVER parsed (主开发 r7144 (b))');
  {
    const b = F.build(many(2), O), h = JSON.parse(headText(b)), dv = (x) => new DataView(x.buffer, x.byteOffset, x.byteLength);
    const oAt = 512 + 16 * 2;   // the O column: rows + 1 offsets
    const past = b.slice(); dv(past).setUint32(oAt + 4, h.rowsLen + 40, true);
    const fall = b.slice(); dv(fall).setUint32(oAt + 4, 0, true);
    const r1 = reason(() => F.parse(rehead(past, {}), {}, { sum })), r2 = reason(() => F.parse(rehead(fall, {}), {}, { sum }));
    // a line longer than its bound: two rows, the first line's offsets 16 390 bytes apart (the file made to hold them, its sum true)
    const big = 16390, rowsLen = big + 10;
    const lb = new Uint8Array(h.rowsAt + rowsLen); lb.set(b.subarray(0, h.rowsAt)); lb.fill(0x20, h.rowsAt);
    dv(lb).setUint32(oAt, 0, true); dv(lb).setUint32(oAt + 4, big, true); dv(lb).setUint32(oAt + 8, rowsLen, true);
    let parsed = 0; const keepParse = JSON.parse; JSON.parse = function counted(t, ...a) { if (typeof t === 'string' && t.length > 1000) parsed++; return keepParse.call(JSON, t, ...a); };
    let r3; try { r3 = reason(() => F.parse(rehead(lb, { rowsLen }), {}, { sum })); } finally { JSON.parse = keepParse; }
    ok(r1 === 'offset' && r2 === 'offset' && r3 === 'line' && parsed === 0,
      `an offset past its block («${r1}»), one that falls back («${r2}»), a line of ${big} bytes («${r3}»): refused — and that line never handed to JSON.parse (${parsed})`);
    // RED: the offsets' check cut — the line past the block is read (a decode error or a parse, never the named refusal)
    const BLIND = anchored(SRC, "  offsets(oAt, h.rowsLen, MAX_LINE, 'row line'); offsets(nAt, h.namesLen, MAX_ENTRY, 'names entry');\n", '', 'the offsets judged first');
    const rr = reason(() => copy(BLIND, 'blind').parse(rehead(past, {}), {}, { sum }));
    ok(BLIND !== SRC && rr !== 'offset', `RED (the offsets' check cut, in a copy): the offset past its block was followed («${rr}»)`);
  }

  console.log('⑤ THE PRINT, PINNED: its vector; ONE function with the store\'s fpOf (the debt 主开发 r7144 (c) names); the folds the list filter\'s');
  {
    const VECTOR = { key: 'acct-made-up/conv-made-up-1', print: F.fpOf('acct-made-up/conv-made-up-1') };
    ok(VECTOR.print === 8098948722743105 && F.fpOf('a') === 7929297801672961 && F.printOf('acct-made-up', 'conv-made-up-1') === VECTOR.print && Number.isSafeInteger(VECTOR.print),
      `the print of a fixed key equals its pinned vector (${VECTOR.print}; cyrb53 of «a» its published 7929297801672961)`);
    const RED_V = anchored(SRC, 'h2 = 0x41c6ce57;', 'h2 = 0x41c6ce58;', 'one constant of the print');
    ok(copy(RED_V, 'print-red').fpOf(VECTOR.key) !== VECTOR.print, 'RED (one constant changed, in a copy): the vector no longer holds');
    const fnText = (text, name) => { const m = new RegExp(`function ${name}\\(line\\) \\{[^\\n]*\\}`).exec(text); return m ? m[0] : null; };
    const store = fnText(fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf8'), 'fpOf'), mine = fnText(SRC, 'fpOf');
    ok(!!store && store === mine && fnText(RED_V, 'fpOf') !== store, 'the store\'s fpOf and this copy are ONE text, letter for letter (CONTROL: the changed copy is not) — the belt until one pure module holds it');
    const hid = /const HIDDEN_RE = (\/[^\n]*\/gu);/, theirs = hid.exec(fs.readFileSync(path.join(REPO, 'src/hidden-chars.js'), 'utf8')), ours = hid.exec(SRC);
    ok(!!theirs && !!ours && theirs[1] === ours[1], 'the hidden characters dropped from an untitled row\'s participants are src/hidden-chars.js\'s set, letter for letter');
    const e1 = F.namesEntry({ id: 'T9', title: 'Quarterly NUMBERS', participants: 'userL, userW' }), e2 = F.namesEntry({ id: 'T9', title: 'T9', participants: 'u\u200bs\u200be\u200br\u200bN' });
    ok(e1 === 'quarterly numbers\u001fuserl, userw\u001ft9' && e2 === 't9\u001fusern\u001ft9', 'a names entry: the title and id lower-cased; an untitled row\'s participants with their hidden characters dropped (the list filter\'s own nameCould)');
  }

  console.log('⑥ THE ROW MAKER: a cold line → EXACTLY the eight facts (the memo\'s F5), nothing else');
  {
    const r = F.coldRow({ id: 't1', title: 'A title', participants: 'userL', lastAt: 1700000000000, vendorId: 'v1', kind: 'chat', app: true }, { linkedAt: 1690000000000 });
    const d = F.coldRow({ id: 't2', title: 'B', participants: '', lastAt: 1 });
    ok(JSON.stringify(Object.keys(r)) === JSON.stringify(F.ROW_FACTS) && JSON.stringify(Object.keys(d)) === JSON.stringify(F.ROW_FACTS) && r.named === true && r.readAt === 1690000000000 && d.vendorId === 't2' && d.kind === 'thread' && d.app === false && d.readAt === 0,
      `the eight facts and no other field (${F.ROW_FACTS.join(', ')}); defaults said; readAt = the link instant`);
    const NINTH = anchored(SRC, 'lastAt: line.lastAt, readAt: Number(linkedAt) || 0 };', 'lastAt: line.lastAt, readAt: Number(linkedAt) || 0, listedAt: line.lastAt };', 'the eight facts');
    ok(Object.keys(copy(NINTH, 'ninth').coldRow({ id: 'x', title: 'X', lastAt: 1 })).length === 9, 'RED (a ninth field, in a copy): the row maker stores what the memo forbids (listedAt)');
  }

  console.log('⑦ PURE: the module requires nothing, reads no clock, no random, no process, no file');
  {
    const code = SRC.split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
    const bad = [/\brequire\(/, /\bprocess\./, /\bDate\b/, /Math\.random/, /\bset(?:Timeout|Interval|Immediate)\(/, /\bfs\./].filter((r) => r.test(code));
    ok(!bad.length, `none of require / process / Date / Math.random / timers / fs in its code (${bad.map(String).join(', ') || 'clean'})`);
    const TA = fs.readFileSync(path.join(REPO, 'scripts/test-architecture.mjs'), 'utf8');
    const pureSet = (/const PURE = new Set\(\[([\s\S]*?)\]\);/.exec(TA) || [])[1] || '';   // the set whole, to its closing «]);»
    ok(pureSet.includes("'src/channel-cold-format.js'"), 'the PURE tier holds it (test-architecture judges that it imports nothing)');
  }
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' · ') : e}`); }
report();
