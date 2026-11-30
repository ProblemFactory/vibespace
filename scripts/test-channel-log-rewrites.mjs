#!/usr/bin/env node
// test-channel-log-rewrites — row B-5ab4 unit 2a (lane lg-rewind, 主开发 r6561 / r6567): A CHANNEL MESSAGE LOG IS REWRITTEN OFF THE
// LOOP. FAST, in-process: real channel stores on scratch folders with their own store writers; the default is STILL the release's
// bounds (90 days / 5 000 records / 7-day floor) — no person sees a change. Each leg with its red:
//   ① THE TRIM (trimAsync — the engine's two roads): the same log the release's trim leaves, byte for byte; read off the loop — no
//      synchronous read of the log (red: the release's road, `trim`, reads it whole on the loop).
//   ② THE MUST (r6567 (3)): A RECORD APPENDED WHILE THE LOG IS REWRITTEN is in the log after the rename, ONCE — the stall PLACED in
//      that window (the store's `rewritePause`, a test's: the append lands between two windows of the rewrite, never by load). Red: a
//      store whose last step copies no tail (the record lost).
//   ③ THE PREPEND (prependRecordsAsync — loadOlder's road): an older page is a new HEAD with the old log's bytes behind it, the same
//      log the release's prepend leaves; a page that meets the log's HEAD beyond the dedup window (DEDUP_MAX) is judged there — the
//      duplicate counted, stored once (red: the release's prepend stores it twice); no synchronous read of the log.
//   ④ THE SEARCH by windows from the end answers the release's hits on the same logs (a record lying across two windows found once)
//      — its red: the reference copy is the release's own loop, so a window that dropped its carried line would differ.
//   ⑤ findRecordAsync: the lookup by id for ANY stored message (the log's first record of a long log), the sync one's answer where
//      both reach; the sync one BOUNDED (a copy with a small bound answers null past it, the awaiting one still finds it).
//   ⑥ THE TEMP: every rewrite goes through the shared synced door to `<log>.tmp-<pid>`; a leftover temp of an earlier crash (another
//      pid) is never read as the log and is left as it is.
// Run: node scripts/test-channel-log-rewrites.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored, scratch } from './scratch.mjs';   // FIRST after node's own (§113)
import { checker } from './lib/check.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const ROOT = scratch('channel-log-rewrites');
const S = require(path.join(REPO, 'src/channel-store.js'));
const SW = require(path.join(REPO, 'src/store-writer.js'));
const SRC = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf8');
const MB = mutantCopies('channel-log-rewrites', REPO);
const T = Date.parse('2026-11-30T12:00:00Z'), DAY = 86400e3;
const quiet = { info() { }, log() { }, debug() { }, error() { }, warn() { } };
let seq = 0;
const open = (opts = {}, Smod = S) => { const dir = path.join(ROOT, `s${++seq}`), w = SW.create({ log: quiet }); return { dir, w, st: Smod.createChannelStore({ dir, log: quiet, now: () => T, writer: w, ...opts }) }; };
const shut = (o) => { try { o.st.close(); } catch { } try { o.w.stop(); } catch { } };
const A = 'acct-a', C = 'conv-1';
const logOf = (o, conv = C) => path.join(o.dir, 'msgs', A, `${conv}.ndjson`);
const rec = (i, at, extra = {}) => ({ vendorId: `m${String(i).padStart(6, '0')}`, at, text: `message ${i} tok${i}z ${'x'.repeat(380)}`, author: { id: 'p1', name: 'P' }, ...extra });
// a stand-in log: n records, oldest first, one every three minutes ending `endAt` (6 200 span 12.9 days — past the 7-day floor, so the
// 5 000 bound cuts: one a minute spanned 4.3 days, inside the floor, and no trim cut anything)
const fill = (o, n, endAt, conv = C) => { const recs = Array.from({ length: n }, (_, i) => rec(i, endAt - (n - 1 - i) * 180e3)); for (let i = 0; i < n; i += 1000) o.st.appendRecords(A, conv, recs.slice(i, i + 1000)); return recs; };
const twin = (o) => { const t = open(); fs.mkdirSync(path.dirname(logOf(t)), { recursive: true }); fs.copyFileSync(logOf(o), logOf(t)); return t; };
// THE SYNCHRONOUS READS OF ONE LOG (the loop's cost): every readFileSync of its path, every readSync of an fd openSync gave for it
function countSync(file) {
  const fds = new Set(); let bytes = 0;
  const o0 = fs.openSync, r0 = fs.readSync, f0 = fs.readFileSync;
  fs.openSync = function (p, ...a) { const fd = o0.call(this, p, ...a); if (String(p) === file) fds.add(fd); return fd; };
  fs.readSync = function (fd, buf, ...a) { const n = r0.call(this, fd, buf, ...a); if (fds.has(fd)) bytes += n; return n; };
  fs.readFileSync = function (p, ...a) { const b = f0.call(this, p, ...a); if (String(p) === file) bytes += Buffer.byteLength(b); return b; };
  return { done: () => { fs.openSync = o0; fs.readSync = r0; fs.readFileSync = f0; return bytes; } };
}

console.log('① the trim off the loop: the release\'s log byte for byte; no synchronous read of the log');
{
  const o = open(); fill(o, 6200, T);   // past the 5 000 bound
  const orig = fs.readFileSync(logOf(o));
  const t = twin(o);
  const ref = t.st.trim(A, C);   // the release's road (synchronous), on a copy
  const c = countSync(logOf(o));
  const got = await o.st.trimAsync(A, C);
  const syncBytes = c.done();
  ok(got.removed === 1200 && ref.removed === 1200 && fs.readFileSync(logOf(o)).equals(fs.readFileSync(logOf(t))) && syncBytes === 0,
    '① trimAsync past the 5 000 bound: the 1 200 oldest dropped, the log byte for byte the release\'s trim\'s, and NOT ONE byte of the log read synchronously (read and rewritten window by window off the loop)', { got, ref, syncBytes });
  const r = open(); fs.mkdirSync(path.dirname(logOf(r)), { recursive: true }); fs.writeFileSync(logOf(r), orig);
  const cr = countSync(logOf(r)); r.st.trim(A, C); const relBytes = cr.done();
  ok(relBytes >= orig.length, 'RED CONTROL: the release\'s road (the synchronous trim) reads the whole log on the loop — the leg above is red on it', { relBytes, size: orig.length });
  for (const x of [o, t, r]) shut(x);
}

console.log('② THE MUST (r6567 (3)): a record appended WHILE the log is rewritten is in the log after the rename, once — the stall placed in that window');
{
  const leg = async (Smod) => {
    const box = {};
    let done = false;
    box.o = open({ rewritePause: async ({ phase, window }) => { if (phase === 'rewrite' && window === 1 && !done) { done = true; box.o.st.appendRecords(A, C, [rec(999999, T + 60e3)]); } } }, Smod);
    fill(box.o, 6200, T);
    const size0 = fs.statSync(logOf(box.o)).size;
    const got = await box.o.st.trimAsync(A, C);
    const lines = fs.readFileSync(logOf(box.o), 'utf8').split('\n').filter(Boolean);
    const n = lines.filter((l) => l.includes('"vendorId":"m999999"')).length;
    shut(box.o);
    return { got, n, total: lines.length, windows: Math.ceil(size0 / (2 * 1024 * 1024)), stalled: done };
  };
  const g = await leg(S);
  ok(g.stalled && g.windows >= 2 && g.n === 1 && g.total === 5001 && g.got.removed === 1200,
    '② the append landed between two windows of the rewrite (the placed stall) and the log after the rename holds it ONCE, with the 5 000 kept — the short synchronous step copied the tail before the name', g);
  const NOTAIL = MB.load('src/channel-store.js', anchored(SRC, '          if (st.size > n0) {\n', '          if (false) {\n', 'the tail copy before the name'), 'no-tail');
  const red = await leg(NOTAIL);
  ok(red.stalled && red.n === 0, 'RED CONTROL: a rewrite whose last step copies no tail LOSES the record appended during it — the leg above is red on it', red);
}

console.log('③ the prepend off the loop: a new head with the old bytes behind it; its overlap judged at the log\'s head, beyond the dedup window');
{
  const o = open(); const recs = fill(o, 9000, T);   // past DEDUP_MAX (8 000): the log's head is outside the dedup set
  const oldest = recs[0];
  const page = Array.from({ length: 50 }, (_, i) => rec(100000 + i, oldest.at - (50 - i) * 60e3));
  const t = twin(o);
  const before = fs.readFileSync(logOf(o));
  const c = countSync(logOf(o));
  const got = await o.st.prependRecordsAsync(A, C, [...page, { ...oldest }]);
  const syncBytes = c.done();
  const after = fs.readFileSync(logOf(o));
  const head = after.subarray(0, after.length - before.length).toString('utf8').split('\n').filter(Boolean);
  const occ = (buf, id) => buf.toString('utf8').split('\n').filter((l) => l.includes(`"vendorId":"${id}"`)).length;
  ok(got.appended === 50 && got.duplicates === 1 && after.subarray(after.length - before.length).equals(before) && head.length === 50 && occ(after, oldest.vendorId) === 1 && syncBytes === 0,
    '③ an older page lands as a NEW HEAD with the old log\'s bytes behind it, unchanged; the copy of the log\'s oldest record (beyond the newest 8 000) counted a duplicate, stored once; no synchronous read of the log', { got, head: head.length, syncBytes, occ: occ(after, oldest.vendorId) });
  const ct = countSync(logOf(t));
  const rel = t.st.prependRecords(A, C, [...page, { ...oldest }]);
  const relBytes = ct.done();
  ok(rel.duplicates === 0 && occ(fs.readFileSync(logOf(t)), oldest.vendorId) === 2 && relBytes >= before.length,
    'RED CONTROL: the release\'s prepend on the same log stores the head\'s copy TWICE (its dedup reaches the newest 8 000 only) and reads the whole log synchronously — the leg above is red on it', { rel, relBytes });
  // parity where both reach: a small log, a page with no overlap — the two prepends leave the same bytes
  const p = open(); const pr = fill(p, 300, T); const q = twin(p);
  const pg = Array.from({ length: 20 }, (_, i) => rec(200000 + i, pr[0].at - (20 - i) * 60e3));
  await p.st.prependRecordsAsync(A, C, pg); q.st.prependRecords(A, C, pg);
  ok(fs.readFileSync(logOf(p)).equals(fs.readFileSync(logOf(q))), '③ where both reach, the off-loop prepend leaves the log the release\'s prepend leaves, byte for byte');
  for (const x of [o, t, p, q]) shut(x);
}

console.log('④ the search by windows from the end: the release\'s hits on the same logs (a record across two windows found once)');
{
  const o = open(); fill(o, 6200, T, 'conv-2'); fill(o, 300, T, C);
  const copyOf = () => { const d = path.join(ROOT, `copy${++seq}`); fs.cpSync(o.dir, d, { recursive: true }); return d; };
  const text = fs.readFileSync(logOf(o, 'conv-2'), 'utf8'), boundary = Buffer.byteLength(text) - 2 * 1024 * 1024;
  let pos = 0, across = null;
  for (const l of text.split('\n')) { const n = Buffer.byteLength(l) + 1; if (pos < boundary && pos + n > boundary) { across = JSON.parse(l); break; } pos += n; }
  const REL = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/channel-search-release-loop.json'), 'utf8'));
  const a0 = SRC.indexOf('      // row B-5ab4 unit 2a (主开发 r6567 (4)): THE FILE IS READ BY WINDOWS FROM ITS END'), b0 = SRC.indexOf('      if (hits.length > limit * 4)', a0);
  const RELEASE = MB.load('src/channel-store.js', anchored(SRC, SRC.slice(a0, b0), REL, 'the release\'s search loop (the reference)'), 'release-search');
  const rs = RELEASE.createChannelStore({ dir: copyOf(), log: quiet, now: () => T, writer: SW.create({ log: quiet }) });
  const ids = (r) => r.results.map((x) => `${x.vendorId}@${x.at}`).join();
  const q1 = await o.st.search(A, `tok${across ? Number(across.vendorId.slice(1)) : 0}z`), r1 = await rs.search(A, `tok${across ? Number(across.vendorId.slice(1)) : 0}z`);
  const q2 = await o.st.search(A, 'message', { limit: 200 }), r2 = await rs.search(A, 'message', { limit: 200 });
  ok(!!across && q1.results.length === 1 && q1.results[0].vendorId === across.vendorId && ids(q1) === ids(r1) && ids(q2) === ids(r2) && q2.matched === r2.matched && q2.files === r2.files && q2.scannedBytes === r2.scannedBytes,
    '④ the windowed search answers the release\'s hits, counts and bytes on the same logs; the record lying across the 2 MiB window boundary is found, once', { across: across && across.vendorId, q1: q1.results.length, m: [q2.matched, r2.matched] });
  const NOCARRY = MB.load('src/channel-store.js', anchored(SRC, '          await fh.read(buf, 0, buf.length, start);\n          let chunk = carry.length ? Buffer.concat([buf, carry]) : buf;', '          await fh.read(buf, 0, buf.length, start);\n          let chunk = buf;', 'a window that drops its carried line'), 'no-carry');
  const ns = NOCARRY.createChannelStore({ dir: copyOf(), log: quiet, now: () => T, writer: SW.create({ log: quiet }) });
  const n1 = await ns.search(A, `tok${across ? Number(across.vendorId.slice(1)) : 0}z`);
  ok(n1.results.length === 0, 'RED CONTROL: a windowed search that drops the line it carries across a window loses the record lying across the boundary — the parity leg above is red on it', n1.results.length);
  try { rs.close(); ns.close(); } catch { }
  shut(o);
}

console.log('⑤ findRecordAsync: the lookup by id for ANY stored message; the synchronous one bounded');
{
  const o = open(); const recs = fill(o, 6200, T);   // ≈ 2.9 MB: the first record is a window away from the end
  const first = await o.st.findRecordAsync(A, C, recs[0].vendorId), sync = o.st.findRecord(A, C, recs[0].vendorId);
  ok(!!first && first.vendorId === recs[0].vendorId && !!sync && sync.vendorId === first.vendorId && (await o.st.findRecordAsync(A, C, 'no-such-id')) === null,
    '⑤ findRecordAsync finds the log\'s FIRST record of a long log (the sync one\'s answer where both reach); an id the log does not hold is null');
  const SMALL = MB.load('src/channel-store.js', anchored(SRC, 'const FIND_SYNC_BYTES = 64 * 1024 * 1024;', 'const FIND_SYNC_BYTES = 2 * 1024 * 1024;', 'a small bound'), 'small-bound');
  const sbDir = path.join(ROOT, `copy${++seq}`); fs.cpSync(o.dir, sbDir, { recursive: true });
  const sb = SMALL.createChannelStore({ dir: sbDir, log: quiet, now: () => T, writer: SW.create({ log: quiet }) });
  const past = sb.findRecord(A, C, recs[0].vendorId), still = await sb.findRecordAsync(A, C, recs[0].vendorId), near = sb.findRecord(A, C, recs[recs.length - 1].vendorId);
  ok(past === null && !!still && !!near, '⑤ the synchronous lookup is BOUNDED (here a copy bound to 2 MiB: the first record past it answers null, the newest still found) — the awaiting one still finds it', { past, still: !!still, near: !!near });
  try { sb.close(); } catch { }
  shut(o);
}

console.log('⑥ the temp: the shared synced door, `<log>.tmp-<pid>`; a leftover temp of an earlier crash is never read as the log and left as it is');
{
  const o = open(); fill(o, 6200, T);
  const left = `${logOf(o)}.tmp-999999`;
  fs.writeFileSync(left, 'a crash left these bytes\n');
  await o.st.trimAsync(A, C);
  const tail = o.st.readTail(A, C, { limit: 2 });
  ok(fs.readFileSync(left, 'utf8') === 'a crash left these bytes\n' && tail.length === 2 && tail.every((r) => /^m\d{6}$/.test(r.vendorId)) && !fs.existsSync(`${logOf(o)}.tmp-${process.pid}`)
    && SRC.includes('const renamed = await FC.renameSyncedStreamed(`${fp}.tmp-${process.pid}`, fp, {'),
    '⑥ every off-loop rewrite takes its name through the shared synced door (fd-close renameSyncedStreamed) from `<log>.tmp-<pid>`; a leftover temp of another pid is left whole, never read as the log; no temp of this rewrite remains');
  shut(o);
}

for (const r of copiesCensus(MB.files, MB.dir, REPO, { minCopies: 4, label: 'B-5ab4 unit 2a ' })) ok(r.pass, r.name, r.pass ? undefined : r.detail);
report();
