#!/usr/bin/env node
// THE COUNTED READER's OWN LEGS (主开发 r7700 / r7712 / r7717, lane card-door-in-chat — THE SHORT-READ LAW): src/read-exact.js
//   ① readExactSync: reads to its ask over a reader that answers in pieces; stops at the file's end and answers the count (never
//      padded, never more than the ask); `most` bounds each call; a null position reads on from the descriptor's own; a read error
//      is thrown as it is; a zero count ends the loop
//   ② readExact: the same over a FileHandle
//   ③ readWholeSync / readWhole: the whole window, or ESHORTREAD whose words say both counts
//   ④ RED CONTROLS (mutant copies of the reader): a reader that reads once, a reader that pads its count, a «whole» that does not throw —
//      for the synchronous reader AND the asynchronous one (主开发 r8661 (4))
// In-process, a scratch file; no millisecond bound (the suite prints its own time).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (e !== undefined ? '\n    ' + JSON.stringify(e).slice(0, 600) : '')); } };
const t0 = process.hrtime.bigint();
const REL = 'src/read-exact.js', SRC = fs.readFileSync(path.join(REPO, REL), 'utf8');
const RE = require(path.join(REPO, REL));
const M = mutantCopies('read-exact', REPO);
const DIR = scratch('read-exact'); fs.mkdirSync(DIR, { recursive: true });
const BYTES = Buffer.from(Array.from({ length: 10000 }, (_, i) => (i * 7 + 3) % 251));
const BIG = path.join(DIR, 'big.bin'), SMALL = path.join(DIR, 'small.bin');
fs.writeFileSync(BIG, BYTES); fs.writeFileSync(SMALL, BYTES.subarray(0, 100));
/** fs.readSync answers at most `piece` bytes a call (a reader that answers in pieces); every call's ask recorded */
function pieces(piece, fn) {
  const real = fs.readSync, asks = [];
  fs.readSync = function (fd, buf, off, len, pos) { asks.push(len); return real.call(fs, fd, buf, off, Math.min(len, piece), pos); };
  try { return { out: fn(), asks }; } finally { fs.readSync = real; }
}
const withFd = (file, fn) => { const fd = fs.openSync(file, 'r'); try { return fn(fd); } finally { fs.closeSync(fd); } };
/** a FileHandle stand-in over a buffer: answers at most `piece` bytes a call */
const fhOf = (bytes, piece = Infinity, asks = []) => ({ async read(buf, off, len, pos) { asks.push(len); const n = Math.max(0, Math.min(len, piece, bytes.length - pos)); bytes.copy(buf, off, pos, pos + n); return { bytesRead: n, buffer: buf }; } });

console.log('① readExactSync');
const legsSync = (R) => {
  const a = pieces(7, () => withFd(BIG, (fd) => { const b = Buffer.alloc(1000); return { n: R.readExactSync(fd, b, 0, 1000, 0), b }; }));
  const e = withFd(SMALL, (fd) => { const b = Buffer.alloc(300); return { n: R.readExactSync(fd, b, 0, 300, 0), b }; });
  return { a, e };
};
{
  const { a, e } = legsSync(RE);
  ok(a.out.n === 1000 && a.out.b.equals(BYTES.subarray(0, 1000)) && a.asks.length >= 143, 'a reader that answers seven bytes a call: the whole ask read, byte for byte (it asked again from its count)', { n: a.out.n, calls: a.asks.length });
  ok(e.n === 100 && e.b.subarray(0, 100).equals(BYTES.subarray(0, 100)) && e.b.subarray(100).every((x) => x === 0), 'the file ends first: the count read (100 of 300), the buffer zeros past it — never padded, never more than the ask', { n: e.n });
  const m = pieces(Infinity, () => withFd(BIG, (fd) => RE.readExactSync(fd, Buffer.alloc(1000), 0, 1000, 0, 64)));
  ok(m.out === 1000 && m.asks.every((x) => x <= 64) && m.asks.length === 16, '`most`: each call asks at most its bound (a site that read in bounded pieces keeps its piece)', { n: m.out, asks: m.asks.length });
  const seq = withFd(BIG, (fd) => { const b1 = Buffer.alloc(10), b2 = Buffer.alloc(10); RE.readExactSync(fd, b1, 0, 10, null); RE.readExactSync(fd, b2, 0, 10, null); return [b1, b2]; });
  ok(seq[0].equals(BYTES.subarray(0, 10)) && seq[1].equals(BYTES.subarray(10, 20)), 'a null position reads on from the descriptor\'s own');
  const real = fs.readSync; let calls = 0, thrown = null, zero = null;
  fs.readSync = () => { throw Object.assign(new Error('EIO: i/o error'), { code: 'EIO' }); };
  try { withFd(BIG, (fd) => RE.readExactSync(fd, Buffer.alloc(10), 0, 10, 0)); } catch (x) { thrown = x; } finally { fs.readSync = real; }
  fs.readSync = () => { calls++; return 0; };
  try { zero = withFd(BIG, (fd) => RE.readExactSync(fd, Buffer.alloc(10), 0, 10, 0)); } finally { fs.readSync = real; }
  ok(!!thrown && thrown.code === 'EIO' && zero === 0 && calls === 1, 'a read error is thrown as it is; a zero count ends the loop (one call, count 0)', { code: thrown && thrown.code, zero, calls });
}

console.log('② readExact (a FileHandle)');
{
  const asks = [];
  const b = Buffer.alloc(1000);
  const n = await RE.readExact(fhOf(BYTES, 5, asks), b, 0, 1000, 0);
  const b2 = Buffer.alloc(300), n2 = await RE.readExact(fhOf(BYTES.subarray(0, 100)), b2, 0, 300, 0);
  const asks3 = [], n3 = await RE.readExact(fhOf(BYTES, Infinity, asks3), Buffer.alloc(1000), 0, 1000, 0, 100);
  let thrown = null; try { await RE.readExact({ read: async () => { throw Object.assign(new Error('EIO'), { code: 'EIO' }); } }, Buffer.alloc(4), 0, 4, 0); } catch (x) { thrown = x; }
  ok(n === 1000 && b.equals(BYTES.subarray(0, 1000)) && asks.length === 200 && n2 === 100 && b2.subarray(100).every((x) => x === 0) && n3 === 1000 && asks3.every((x) => x <= 100) && !!thrown && thrown.code === 'EIO',
    'pieces read to the ask, the end answered by its count (never padded), `most` kept, an error thrown as it is', { n, n2, n3, calls: asks.length });
}

console.log('③ readWholeSync / readWhole: the whole window or «not read»');
{
  const whole = withFd(BIG, (fd) => RE.readWholeSync(fd, Buffer.alloc(500), 0, 500, 100, 'a window'));
  let e1 = null; try { withFd(SMALL, (fd) => RE.readWholeSync(fd, Buffer.alloc(300), 0, 300, 0, 'the head')); } catch (x) { e1 = x; }
  let e2 = null; try { await RE.readWhole(fhOf(BYTES.subarray(0, 100)), Buffer.alloc(300), 0, 300, 0, 'the tail'); } catch (x) { e2 = x; }
  const w2 = await RE.readWhole(fhOf(BYTES, 9), Buffer.alloc(500), 0, 500, 0);
  ok(whole === 500 && w2 === 500, 'the whole window answers its length (over a reader in pieces too)', { whole, w2 });
  ok(!!e1 && e1.code === 'ESHORTREAD' && e1.got === 100 && e1.len === 300 && e1.message === 'the head: 100 of 300 bytes read — not read' && !!e2 && e2.code === 'ESHORTREAD' && e2.message === 'the tail: 100 of 300 bytes read — not read',
    'a short window is «not read»: ESHORTREAD, both counts in its words — the site\'s own catch decides what is said', { e1: e1 && e1.message, e2: e2 && e2.message });
}

console.log('④ red controls (mutant copies of the reader)');
{
  const once = M.load(REL, anchored(SRC, '    got += n;\n  }\n  return got;\n}\n\n/** The same over a FileHandle', '    got += n;\n    break;\n  }\n  return got;\n}\n\n/** The same over a FileHandle', 'the reader asks again'), 'read-once');
  ok(legsSync(once).a.out.n === 7, 'RED CONTROL: a reader that reads once answers 7 of 1000 — the pieces leg goes red on it');
  const padded = M.load(REL, anchored(SRC, '  return got;\n}\n\n/** The same over a FileHandle', '  return len;\n}\n\n/** The same over a FileHandle', 'the count, never padded'), 'padded');
  ok(legsSync(padded).e.n === 300, 'RED CONTROL: a reader that pads its count answers 300 for a 100-byte file — the end leg goes red on it');
  const quiet = M.load(REL, anchored(SRC, "function readWholeSync(fd, buf, off, len, pos, what = '') {\n  const got = readExactSync(fd, buf, off, len, pos);\n  if (got < len) throw notRead(got, len, what);\n", "function readWholeSync(fd, buf, off, len, pos, what = '') {\n  const got = readExactSync(fd, buf, off, len, pos);\n", 'the whole or «not read»'), 'whole-quiet');
  let threw = false, got = null; try { got = withFd(SMALL, (fd) => quiet.readWholeSync(fd, Buffer.alloc(300), 0, 300, 0)); } catch { threw = true; }
  ok(!threw && got === 100, 'RED CONTROL: a «whole» that does not throw answers 100 quietly — the «not read» leg goes red on it', { threw, got });
}
{ // 主开发 r8661 (4): THE ASYNCHRONOUS READER's own mutants — a readExact that reads once, one that pads its count, a readWhole that does not throw
  const TAILA = '    got += bytesRead;\n  }\n  return got;\n}\n\n/** r7717';
  const onceA = M.load(REL, anchored(SRC, TAILA, '    got += bytesRead;\n    break;\n  }\n  return got;\n}\n\n/** r7717', 'the async reader asks again'), 'read-once-async');
  const n1 = await onceA.readExact(fhOf(BYTES, 5), Buffer.alloc(1000), 0, 1000, 0);
  ok(n1 === 5, 'RED CONTROL: an async reader that reads once answers 5 of 1000 — the pieces leg of ② goes red on it', { n1 });
  const padA = M.load(REL, anchored(SRC, TAILA, '    got += bytesRead;\n  }\n  return len;\n}\n\n/** r7717', 'the async count, never padded'), 'padded-async');
  const n2 = await padA.readExact(fhOf(BYTES.subarray(0, 100)), Buffer.alloc(300), 0, 300, 0);
  ok(n2 === 300, 'RED CONTROL: an async reader that pads its count answers 300 for a 100-byte file — the end leg of ② goes red on it', { n2 });
  const quietA = M.load(REL, anchored(SRC, "async function readWhole(fh, buf, off, len, pos, what = '') {\n  const got = await readExact(fh, buf, off, len, pos);\n  if (got < len) throw notRead(got, len, what);\n", "async function readWhole(fh, buf, off, len, pos, what = '') {\n  const got = await readExact(fh, buf, off, len, pos);\n", 'the async whole or «not read»'), 'whole-quiet-async');
  let threw = false, got = null; try { got = await quietA.readWhole(fhOf(BYTES.subarray(0, 100)), Buffer.alloc(300), 0, 300, 0); } catch { threw = true; }
  ok(!threw && got === 100, 'RED CONTROL: an async «whole» that does not throw answers 100 quietly — the «not read» leg of ③ goes red on it', { threw, got });
}
for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 6 })) ok(r.pass === true, 'mutant-copy census: ' + r.name, r.pass ? undefined : r.detail);
console.log(`(the suite's own time: ${Math.round(Number(process.hrtime.bigint() - t0) / 1e6)} ms)`);
console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
