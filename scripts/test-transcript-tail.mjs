#!/usr/bin/env node
// A TRANSCRIPT FOLLOWED AS IT GROWS (src/server/transcript-tail.js, row B-1c52) — in-process, a made file of this suite's own, each read asked by hand: no watch, no clock.
//   ① whole lines alone: a line still being written waits for its newline, a character cut in two is whole again; each line is told once, in order, and the end of a read is said once
//   ② the file cut, written again past its old size, or another one under its name: read again from its start, and said
//   ③ a start from a place somebody else read to: the part of a line that stands there, the bytes before it as the guard; a start at the file's size
//   ④ nothing is read before arm(); one read at a time, and a change meanwhile is not lost; a file that is not there is said and read when it is
// REDS: a rule taken out of a copy by a string-exact edit.
import { anchored, scratchDir } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const SRC = fs.readFileSync(path.join(REPO, 'src/server/transcript-tail.js'), 'utf8'), J = (x) => JSON.stringify(x);
const REAL = require(path.join(REPO, 'src/server/transcript-tail.js')), M = mutantCopies('transcript-tail', REPO);
const red = (what, from, to) => M.load('src/server/transcript-tail.js', anchored(SRC, from, to, what), what.replace(/\W+/g, '-'));
const DIR = scratchDir('transcript-tail');
let nF = 0;
/** a file and one who follows it: `said` = what was told, a read's end as «|», a file read again from its start as «cut» or «new file», a failed read as its code */
const follow = (T, opts = {}, text = null) => {
  const fp = path.join(DIR, `${++nF}.jsonl`), said = [];
  if (text !== null) fs.writeFileSync(fp, text);
  const t = T.tailOf(fp, { line: (l) => { said.push(l); if (l === 'throws') throw new Error('its own'); }, cut: (r) => said.push(r ? 'new file' : 'cut'), end: () => said.push('|'), fault: (e) => said.push(e.code), ...opts });
  return { fp, said, t, add: async (x) => { fs.appendFileSync(fp, x); await t.read(); }, take: () => said.splice(0) };
};

try {
  console.log('① WHOLE LINES ALONE');
  const lines = async (T) => {
    const f = follow(T, {}, 'one\ntw'), out = [];
    await f.t.read(); out.push(f.take());
    await f.add('o\n\n  three  \n'); out.push(f.take());
    const four = Buffer.from('quatre é 四\n'); await f.add(four.subarray(0, 8)); await f.add(four.subarray(8, 12)); out.push(f.take()); await f.add(four.subarray(12)); out.push(f.take());
    await f.add('throws\nfive\n'); out.push(f.take());
    await f.t.read(); out.push(f.take());
    return { out, place: f.t.place.offset === fs.statSync(f.fp).size };
  };
  const a = await lines(REAL);
  ok(J(a.out) === J([['one', '|'], ['two', 'three', '|'], [], ['quatre é 四', '|'], ['throws', 'five', '|'], []]) && a.place, 'each whole line once, in order; one still being written waits, a character cut in two is whole; a line whose reader throws does not hold the next one', a);
  const drop = await lines(red('the rest of a line let go', 'held = rest.length ? [rest] : []; heldLen = rest.length;', 'held = []; heldLen = rest.length;'));
  ok(!J(drop.out).includes('"two"'), 'RED (the rest of a line let go): the line that was being written is told in two', drop.out);

  console.log('② THE FILE CUT, OR ANOTHER ONE');
  const cuts = async (T) => {
    const f = follow(T, {}, 'first line\nsecond line\n'), out = [];
    await f.t.read(); f.take();
    fs.writeFileSync(f.fp, 'short\n'); await f.t.read(); out.push(f.take());                                                   // shorter than what was read
    fs.writeFileSync(f.fp, 'other words here\nand a second line of them\n'); await f.t.read(); out.push(f.take());              // grown past the old size before the next look
    fs.writeFileSync(f.fp + '.next', 'another file, longer than the one before it by far\nits second line, long as well\n'); fs.renameSync(f.fp + '.next', f.fp); await f.t.read(); out.push(f.take());   // renamed over the name
    await f.add('behind it\n'); out.push(f.take());
    return out;
  };
  const b = await cuts(REAL);
  ok(J(b) === J([['cut', 'short', '|'], ['cut', 'other words here', 'and a second line of them', '|'], ['new file', 'another file, longer than the one before it by far', 'its second line, long as well', '|'], ['behind it', '|']]), 'a file cut, written anew past its old size, or replaced: read again from its start, and said which', b);
  const blind = await cuts(red('the bytes before the place not read', 'return bytesRead !== tail.length || !probe.equals(tail);', 'return false;'));
  ok(J(blind[0]) === J(b[0]) && J(blind[1]) !== J(b[1]), 'RED (the bytes before the place not looked at): a file written anew past its old size is read from the middle of a line', blind[1]);

  console.log('③ A START FROM A PLACE');
  const placed = async (T) => {
    const text = 'told already\nand this\nhalf of a li', f = follow(T, { armed: false }, text), at = text.lastIndexOf('\n') + 1, buf = Buffer.from(text), out = [], ino = fs.statSync(f.fp).ino;
    f.t.startAt({ ino, offset: at, part: buf.subarray(at), before: buf }); f.t.arm();
    await f.t.read(); out.push(f.take()); await f.add('ne\nnext\n'); out.push(f.take());
    const g = follow(T, { armed: false }, 'told already\nand this\n'); g.t.startAt({ ino: fs.statSync(g.fp).ino, offset: 22, before: Buffer.from('told already\nand this\n') }); g.t.arm(); fs.writeFileSync(g.fp, 'TOLD ALREADY\nAND THIS\nand more\n'); await g.t.read(); out.push(g.take());
    const h = follow(T, { armed: false }, 'one\ntwo\n'); h.t.startAtSize(); h.t.arm(); await h.t.read(); await h.add('three\n'); out.push(h.take());
    return out;
  };
  const c = await placed(REAL);
  ok(J(c) === J([[], ['half of a line', 'next', '|'], ['cut', 'TOLD ALREADY', 'AND THIS', 'and more', '|'], ['three', '|']]), 'begun behind what somebody else read: the line that was being written there is told whole, once; other bytes there are a cut; begun at the size, only what comes', c);

  console.log('④ WHEN IT READS');
  {
    const f = follow(REAL, { armed: false }, 'one\n'); await f.t.read(); const before = f.take(); f.t.arm(); await f.t.read();
    ok(before.length === 0 && J(f.take()) === J(['one', '|']), 'nothing before arm()');
    const g = follow(REAL, {}, 'one\n'); let opens = 0, most = 0; const open = fs.promises.open;
    fs.promises.open = async function (p, ...x) { if (p !== g.fp) return open.call(this, p, ...x); opens++; most = Math.max(most, opens); const h = await open.call(this, p, ...x), close = h.close.bind(h); h.close = async () => { opens--; return close(); }; return h; };
    try { const first = g.t.read(); fs.appendFileSync(g.fp, 'two\n'); await Promise.all([first, g.t.read(), g.t.read()]); } finally { fs.promises.open = open; }
    ok(most === 1 && g.said.filter((x) => x !== '|').join() === 'one,two', 'one read at a time, and what came meanwhile is read behind it', { most, said: g.said });
    const n = follow(REAL); await n.t.read(); fs.writeFileSync(n.fp, 'now\n'); await n.t.read();
    ok(J(n.said) === J(['ENOENT', 'now', '|']), 'a file that is not there yet is said, and read when it is', n.said);
  }
} catch (e) { ok(false, 'the suite ran to its end', (e && e.stack) || String(e)); }
report();
