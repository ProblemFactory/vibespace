#!/usr/bin/env node
import './scratch.mjs';   // FIRST (B-ba47): a temp home of its own before any of its code
// test-line-bound — row B-54e3 (主开发 r9232 / r9237): THE ONE LINE BOUND AND ITS CARRY (src/line-bound.js, PURE, bundled by the
// device agent). FAST, in-process, nothing large: every leg runs the carry under a small bound (4 KiB), the largest line 40 KiB.
//   ① the facts: a line inside a chunk handed on as a view of it, one across chunks as one buffer of its bytes, a line of exactly
//     the bound handed on, one byte over said ONCE (its length) and never handed on, an over line across many chunks one fact,
//     empty lines, the file offsets of each; tail() of an unfinished line (inside and past the bound) and end() of one
//   ② what it holds: the most bytes of an unfinished line held at once is PRINTED (≤ the bound), and no line handed on passes
//     the bound — RED (a copy without the bound's switch): it holds the whole over line and hands it on
//   ④ (r9291 (5)) the edges: a line end at a chunk edge, CR LF and a multi-byte character across one — the same lines whatever the chunk
//   ③ ONE NUMBER: src/transcript-folds.js reads its LINE_BOUND from the leaf (r9255: its one line; the codex adapter reads the
//     folds' — its own line untouched), and each of the four
//     roads (the task scan, the rescue, the usage walk, the origin backfill) takes the leaf's number and carry — none spells
//     its own
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { verdictOf } from './lib/check.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + e : '')); } };
const J = JSON.stringify;
const LB = require(path.join(REPO, 'src/line-bound.js'));
const SRC = fs.readFileSync(path.join(REPO, 'src/line-bound.js'), 'utf-8');
const B = 4096;
// feed `text` (a Buffer) in chunks of `size` → every fact, as plain values (a line as its text)
const feed = (mod, buf, size, { bound = B } = {}) => {
  const c = mod.lineCarry({ bound }), facts = [];
  let longest = 0;
  for (let at = 0; at < buf.length; at += size) {
    for (const f of c.push(buf.subarray(at, Math.min(buf.length, at + size)), at)) {
      if (f.line) longest = Math.max(longest, f.line.length);
      facts.push(f.over ? { over: f.bytes, start: f.start } : { line: f.line.toString('utf8'), start: f.start, end: f.end });
    }
  }
  return { facts, tail: c.tail(), heldMax: c.heldMax, longest, carry: c };
};
console.log('B-54e3: the one line bound and its carry');
try {
  // ① THE FACTS
  const a = 'a'.repeat(100), exact = 'e'.repeat(B), over1 = 'o'.repeat(B + 1), big = 'g'.repeat(10 * B);
  const text = Buffer.from(`${a}\n\n${exact}\n${over1}\n${big}\nlast\n`);
  const r1 = feed(LB, text, 1000);
  const want = [
    { line: a, start: 0, end: 100 }, { line: '', start: 101, end: 101 }, { line: exact, start: 102, end: 102 + B },
    { over: B + 1, start: 103 + B }, { over: 10 * B, start: 104 + 2 * B + 1 }, { line: 'last', start: 105 + 12 * B + 1, end: 109 + 12 * B + 1 },
  ];
  ok(J(r1.facts) === J(want) && r1.tail === null,
    `① the facts in order with their offsets: a short line, an empty one, one of exactly the bound (${B}) handed on, one byte over said once (${B + 1} bytes), a ${10 * B}-byte line across ${Math.ceil(10 * B / 1000)} chunks said once, the last line; nothing left unfinished`, J(r1.facts.map((f) => (f.line !== undefined ? { len: f.line.length, start: f.start, end: f.end } : f))));
  const v = LB.lineCarry({ bound: B }), chunk = Buffer.from('xy\nzw\n'), got = v.push(chunk, 0);
  ok(got.length === 2 && got[0].line.buffer === chunk.buffer && got[0].line.byteOffset === chunk.byteOffset, '① a line inside its chunk is handed on as a VIEW of the chunk (no copy)');
  const t1 = LB.lineCarry({ bound: B }); t1.push(Buffer.from('done\npart'), 0);
  const t2 = LB.lineCarry({ bound: B }); t2.push(Buffer.from('done\n' + 'p'.repeat(B + 10)), 0);
  const e1 = t1.end(), e2 = t2.end();
  ok(J(t1.tail()) === 'null' && e1.length === 1 && e1[0].line.toString() === 'part' && e1[0].start === 5 && e1[0].end === null && e2.length === 1 && e2[0].over === true && e2[0].bytes === B + 10,
    '① end(): the unfinished last line taken as ended by the file\'s end — handed on inside the bound, said once (its bytes) past it', J({ e1: e1.map((f) => ({ line: f.line && f.line.toString(), start: f.start })), e2 }));
  const t3 = LB.lineCarry({ bound: B }); t3.push(Buffer.from('done\npart'), 0);
  const t4 = LB.lineCarry({ bound: B }); t4.push(Buffer.from('done\n' + 'p'.repeat(B + 10)), 0); t4.push(Buffer.from('q'.repeat(50)), 5 + B + 10);
  ok(J(t3.tail()) === J({ start: 5, bytes: 4, over: false }) && J(t4.tail()) === J({ start: 5, bytes: B + 60, over: true }),
    '① tail(): an unfinished line — where it starts (a road with a cursor keeps it there) and its bytes so far, inside or past the bound; nothing said for it yet', J({ t3: t3.tail(), t4: t4.tail() }));
  // ② WHAT IT HOLDS
  const many = Buffer.from(`${'h'.repeat(40 * 1024)}\nend\n`);
  const r2 = feed(LB, many, 512);
  console.log(`    the carry held at most ${r2.heldMax} bytes of an unfinished line (bound ${B}); the longest line it handed on: ${r2.longest} bytes`);
  const Mc = mutantCopies('line-bound', REPO);
  const SWITCH = '      if (!over && held + piece.length > max) { over = true; overBytes = held; parts = []; held = 0; }   // past the bound: let go\n';
  ok(verdictOf(SRC.split(SWITCH).length === 2), '② control setup: the bound\'s switch is present ONCE in src/line-bound.js');
  const NoSwitch = Mc.load('src/line-bound.js', anchored(SRC, SWITCH, '      if (false) { }\n', 'no-bound-switch'), 'no-bound-switch');
  const r2r = feed(NoSwitch, many, 512);
  ok(r2.heldMax <= B && r2.longest <= B && J(r2.facts.map((f) => f.over || f.line)) === J([40 * 1024, 'end']) && r2r.heldMax > B && r2r.longest === 40 * 1024,
    `② a 40 KiB line fed in 512-byte chunks: held at most ${r2.heldMax} bytes (≤ ${B}), said once, never handed on — RED (the switch cut): held ${r2r.heldMax} bytes and handed on a ${r2r.longest}-byte line`);
  // ③ ONE NUMBER
  const CX = fs.readFileSync(path.join(REPO, 'src/adapters/codex.js'), 'utf-8'), TF = fs.readFileSync(path.join(REPO, 'src/transcript-folds.js'), 'utf-8');
  const roads = ['src/session-store.js', 'src/transcript-rescue-worker.js', 'src/usage-walker.js', 'src/usage-origin-backfill.js'];   // the rescue's road: its worker since 主开发 r10792 P1
  const reads = roads.map((f) => { const t = fs.readFileSync(path.join(REPO, f), 'utf-8'); return { f, leaf: /require\('\.\/line-bound\.js'\)/.test(t) && /lineCarry\(\{ bound: /.test(t), own: /64 \* 1024 \* 1024/.test(t.split('\n').filter((l) => /LINE_BOUND|[Bb]ound\b/.test(l)).join('\n')) }; });
  ok(LB.LINE_BOUND === 64 * 1024 * 1024 && TF.split("const LINE_BOUND = require('./line-bound.js').LINE_BOUND;").length === 2 && CX.split('const LINE_BOUND = FOLDS.LINE_BOUND;').length === 2 && !/const LINE_BOUND = \d/.test(CX + TF) && reads.every((x) => x.leaf && !x.own),
    `③ ONE number (${LB.LINE_BOUND} bytes): transcript-folds.js reads its LINE_BOUND from the leaf and the codex adapter the folds'; the four roads take the leaf's number and carry, none spells its own (${reads.map((x) => path.basename(x.f)).join(', ')})`, J(reads));
  // ④ (主开发 r9291 (5)) THE EDGES the round named: a line end exactly at a chunk edge, CR LF split across an edge, a multi-byte character
  // split across an edge — the same lines byte for byte whatever the chunk (1 byte, 7 bytes, the whole), each CR kept, é whole
  const mixed = Buffer.from('café\r\nsix66\n\r\n' + 'é'.repeat(30) + '\r\n12345\nlast é\r\n', 'utf8');
  const one = J(feed(LB, mixed, mixed.length).facts), by1 = J(feed(LB, mixed, 1).facts), by7 = J(feed(LB, mixed, 7).facts);
  const lines4 = feed(LB, mixed, 1).facts.map((f) => f.line);
  ok(one === by1 && one === by7 && J(lines4) === J(['café\r', 'six66', '\r', 'é'.repeat(30) + '\r', '12345', 'last é\r']) && mixed.indexOf(10, 0) === 6,
    `④ the same ${lines4.length} lines fed by 1 byte, by 7 bytes and whole: a line end at a 7-byte chunk's last byte (byte ${mixed.indexOf(10, 0)}), CR LF across edges (each CR kept), «é» split across edges whole`, J({ one: JSON.parse(one).length, by1: JSON.parse(by1).length, by7: JSON.parse(by7).length }));
  for (const x of copiesCensus(Mc.files, Mc.dir, REPO, { minCopies: 1, label: '' })) ok(verdictOf(x.pass), x.name + (x.pass ? '' : ' — ' + x.detail));
} catch (e) {
  ok(false, `the walk threw: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' | ') : e}`);
}
console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
