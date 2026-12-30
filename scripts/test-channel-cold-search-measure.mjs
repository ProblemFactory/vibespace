#!/usr/bin/env node
// test-channel-cold-search-measure — A MEASUREMENT (row B-f37d C4b, lane hub-loop-stalls, 主开发 r8898: «the measure first»): what a
// search over older mail costs a person's first page. An archive stand-in on the test machine's DISK (/var/tmp, removed at every exit
// and signal): ONE account's cold archive of SEGS segments of 2 048 made-up threads (mail subjects, the owner's stand-in name userL in
// every thread's participants), landed by the store's own land() after its own ready() — a suite starts the store, never product code.
// THE DELAY IS PLACED INSIDE THE READER (no mount): a wrapper worker file (the store's workerPath seam) holds every open of a segment
// and every read of it a STATED time, and counts them. Three words: a RARE one (three threads — the newest segment, the middle, the
// oldest), a TITLE word (one thread in fifty), the OWNER's NAME (every participants: each thread a candidate the list refuses).
//   1. the stand-in: segments, threads, the generation, the time to land it
//   2. THE RELEASE's SCAN (store.scan: every listed segment read whole, the whole query as one piece): per word, the candidates, the
//      segments opened and read, the bytes, the time — with no delay, then with the delay
//   3. THE CURED ROAD, when this tree has it (the store's stepped scan, cold.scanSteps): per word, the segments read before n judged
//      rows stand above every unscanned segment, and the time
// Exits 1 BY DESIGN: the test kit returns a red suite's log only (the MEASURE lines are the result). ci.mjs EXCLUDED names it.
// Run: tb gate <worktree> --one test-channel-cold-search-measure
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import './scratch.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { TMP_ROOTS, FIXTURE_CWD_PREFIX } = require(path.join(REPO, 'src/fixture-guard.js'));
const ROOT = path.join(TMP_ROOTS[1], `${FIXTURE_CWD_PREFIX}cold-search-${process.pid}`);
const clean = () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } };
process.on('exit', clean);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { clean(); process.exit(130); });
fs.mkdirSync(ROOT, { recursive: true });
const CS = require(path.join(REPO, 'src/channel-cold-store.js'));
const SW = require(path.join(REPO, 'src/store-writer.js'));
const { safeSeg } = require(path.join(REPO, 'src/channel-store.js'));

const DELAY = Object.freeze({ open: 100, read: 10 });   // STATED (主开发 r8851: one open of a file on the owner's folder costs a tenth of a second to seconds — the low end)
const SEGS = 80, ROWS = 2048, ACCT = 'acct-made-up', OWNER = { owner: '00000000000000c1', linkedAt: 0 }, T0 = Date.now() - 400 * 864e5;
const log = (s) => console.log('  ' + s);
const ms = (t) => Date.now() - t;
const HOLD = path.join(ROOT, 'hold-on'), COUNTS = path.join(ROOT, 'reader-counts.json'), WRAP = path.join(ROOT, 'reader-held.cjs');
fs.writeFileSync(WRAP, `'use strict';
// SUITE-OWNED (scripts/test-channel-cold-search-measure.mjs): the release's cold reader, its opens and reads of a SEGMENT held while
// the suite's mark stands, every one counted; the counts written beside after each answer
const fs = require('fs'), wt = require('worker_threads');
const D = ${JSON.stringify(DELAY)}, HOLD = ${JSON.stringify(HOLD)}, COUNTS = ${JSON.stringify(COUNTS)};
const n = { open: 0, read: 0, bytes: 0 };
const nap = (t) => new Promise((z) => setTimeout(z, t));
require(${JSON.stringify(path.join(REPO, 'src/channel-cold-worker.js'))});   // it sets an open of its own (src/own-thread-fs.js): the counting one goes over that
const P = fs.promises, open0 = P.open.bind(P);
P.open = async (p, ...a) => {
  const fh = await open0(p, ...a);
  if (/seg-\\d+\\.vsc$/.test(String(p))) {
    const held = fs.existsSync(HOLD);
    n.open++; if (held) await nap(D.open);
    const rd = fh.read.bind(fh);
    fh.read = async (...b) => { n.read++; if (fs.existsSync(HOLD)) await nap(D.read); const r = await rd(...b); n.bytes += r.bytesRead || 0; return r; };
  }
  return fh;
};
const pp = wt.parentPort, post = pp.postMessage.bind(pp);
pp.postMessage = (m, t) => { if (m && m.id != null && !m.progress && !m.step) { try { fs.writeFileSync(COUNTS, JSON.stringify(n)); } catch { } } return post(m, t); };
`);
const counts = () => { try { return JSON.parse(fs.readFileSync(COUNTS, 'utf8')); } catch { return { open: 0, read: 0, bytes: 0 }; } };

// ── 1. THE STAND-IN ──
const SUBJECTS = ['Re: Quarterly budget review', 'Fwd: Travel plans for the offsite', 'Weekly team sync notes', 'Re: Re: Contract renewal', 'Your order has shipped', 'Meeting moved to Thursday', 'Design review feedback', 'Re: Fwd: Hiring loop schedule', 'Monthly newsletter', 'Password reset requested'];
const rareAt = new Set([0, Math.floor(SEGS / 2) * ROWS + 7, SEGS * ROWS - 3]);
const thread = (i) => ({ id: `t${i}`, title: rareAt.has(i) ? `Notes on the zephyrine shipment ${i}` : i % 50 === 0 ? `Invoice ${i} for services` : `${SUBJECTS[i % SUBJECTS.length]} ${i}`, participants: `userL, person${i % 97}`, lastAt: T0 + (SEGS * ROWS - i) * 6e4 });
const Wr = SW.create({ log: { warn() { }, log() { }, error() { } } });
const store = CS.createColdStore({ dir: ROOT, writer: Wr, log: { warn() { }, log() { }, error() { } }, segOf: safeSeg, workerPath: WRAP }).start();
const t1 = Date.now();
await store.ready(ACCT, OWNER);
// each landing waits for its merge (the store holds at most four landed segments waiting for theirs: cold-merge-behind past it)
for (let s = 0; s < SEGS; s++) { await store.land(ACCT, Array.from({ length: ROWS }, (_, k) => thread(s * ROWS + k))); if (!(await store.settled(ACCT))) throw new Error(`segment ${s}'s merge did not end in 10 s`); }
const k = store.counts(ACCT);
log(`MEASURE stand-in: ${SEGS} segments × ${ROWS} threads = ${SEGS * ROWS} threads landed by land() in ${ms(t1)} ms; live ${k ? k.live : '?'}; the reader's counts so far ${JSON.stringify(counts())}`);

// ── 2. THE RELEASE's SCAN ──
console.log('② THE RELEASE\'s SCAN (store.scan: every listed segment read whole; the whole query as one piece of the names entry)');
const WORDS = [['a rare word', 'zephyrine'], ['a title word', 'invoice'], ['the owner\'s name', 'userl']];
async function scanOnce(word, held) {
  if (held) fs.writeFileSync(HOLD, '1'); else fs.rmSync(HOLD, { force: true });
  const c0 = counts(), t = Date.now();
  let hits = null, err = null;
  try { hits = await store.scan(ACCT, word); } catch (e) { err = `${e.code || ''} ${e.message || e}`.trim(); }
  const took = ms(t), c1 = counts();
  fs.rmSync(HOLD, { force: true });
  return { took, hits: hits ? hits.length : null, err, opens: c1.open - c0.open, reads: c1.read - c0.read, mb: ((c1.bytes - c0.bytes) / 1048576).toFixed(1) };
}
for (const [what, word] of WORDS) {
  const a = await scanOnce(word, false), b = await scanOnce(word, true);
  log(`MEASURE release scan, ${what} («${word}»): ${a.hits} candidates; no delay ${a.took} ms (${a.opens} opens, ${a.reads} reads, ${a.mb} MB); delay ${JSON.stringify(DELAY)} ${b.took} ms (${b.opens} opens, ${b.reads} reads)${a.err || b.err ? ' — ' + (a.err || b.err) : ''}`);
}

// ── 3. THE CURED ROAD ──
console.log('③ THE CURED ROAD (the stepped scan: the reader proposes a segment at a time, the list judges, the scan stops when n judged rows stand)');
if (typeof store.scanSteps !== 'function') log('MEASURE the cured road is not in this tree (no cold.scanSteps): the release\'s numbers above are the «before»');
else {
  const judge = (word) => (row) => String(row.title || '').toLowerCase().includes(word);   // the list's deciding half, stood in: the shown title holds the word
  for (const [what, word] of WORDS) for (const held of [false, true]) {
    if (held) fs.writeFileSync(HOLD, '1'); else fs.rmSync(HOLD, { force: true });
    const c0 = counts(), t = Date.now();
    let r = null, err = null;
    try { r = await store.scanSteps(ACCT, word, { n: 60, judge: judge(word) }); } catch (e) { err = `${e.code || ''} ${e.message || e}`.trim(); }
    const took = ms(t), c1 = counts();
    fs.rmSync(HOLD, { force: true });
    log(`MEASURE cured road, ${what} («${word}»), ${held ? 'delay' : 'no delay'}: ${r ? `${r.rows.length} judged rows, ${r.scanned} of ${r.of} segments, state ${r.state}` : 'no answer'} in ${took} ms (${c1.open - c0.open} opens, ${c1.read - c0.read} reads)${err ? ' — ' + err : ''}`);
  }
}
try { await store.stop?.(); } catch { }
console.log('MEASURE lines above are the result — exit 1 by design');
process.exit(1);
