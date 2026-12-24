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
//   ⑤ lookUpRecord: the lookup by id for ANY stored message (the log's first record of a long log), the sync one's answer where
//      both reach; the sync one BOUNDED (a copy with a small bound answers null past it, the awaiting one still finds it).
//   ⑥ THE TEMP: every rewrite goes through the shared synced door to its OWN temp `<log>.tmp-<pid>.r<seq><random>`, made exclusively;
//      a leftover temp of an earlier crash (another pid) is never read as the log and is left as it is.
//   ②b–②f THE CURE (主开发 r6752): a clear (the synchronous rewriter), the synchronous trim and prepend run between two windows — the
//      log is byte for byte theirs (red: the shared temp name tears it and brings the cleared words back); a torn last line sealed by
//      an append; an account purged; more than the short step's bound appended — each abandons, saying which, the log as left.
//   ⑦ «keep» (row B-5ab4 unit 2b — channels.retention's default, the engine's {keep: true}): a log past BOTH bounds (6 200 records,
//      the oldest 90+ days back) is neither read nor cut — not one open of it; red: the same trim without «keep» (the bounds) cuts.
//   ⑧ THE WEBHOOK CLEAR OFF THE LOOP (row B-5ab4 unit 2b cure, 主开发 r6814 — under «keep» a webhook log is never trimmed):
//      rewriteRecordsAsync answers the release's rewriteRecords and leaves its bytes, reading NOT ONE byte synchronously (red: the
//      release's road reads the whole log on the loop); a call appended while it streams is in the log after it, once; nothing to
//      change renames nothing (red: a store that renames anyway — a new inode); at the door, a clear another writer met clears
//      nothing and is answered «failed» (red: a door that does not ask — «cleared» while the words stand).
//   ⑨ WHAT WAS CLEARED STAYS CLEARED ON THE PAGE TOO (the chain's follow, 主开发 r6836 (1)): a clear PLACED between two windows of one
//      page (its new file renamed in while the page's walk holds the old one) — the person's page (readTailSettled) and the agents'
//      (readPageAsync) are read once more from the file that stands: the answer carries no cleared word (red: the page read once,
//      the tip before the follow — the words from before the clear; a store whose agents' page asks nothing).
//   ⑩ THE LOOKUP BY ID READS FROM THE FILE THAT STANDS (the chain's last commit, 主开发 r7024): a clear placed between two windows of
//      one lookUpRecord walk — the record comes back cleared, never with the words from before the clear (red: a lookup that asks
//      nothing after its walk).
//   ⑲ ONE MESSAGE IS ONE LINE WHATEVER ROAD BROUGHT IT (r12547 F3, 主开发 r12550): an older page judged fresh, the same id stored
//      meanwhile by another road — before the rewrite's start, after it, or by a second page in flight — stands on one line (reds: the
//      page writes what another road stored; the tail copied whole).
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
/** B-7169: the rewrite itself leaves out what stands at its place already, a second belt behind the set and the head read: a control of either takes it off too */
const UNBELTED = anchored(SRC, 'else if (page[fi].vendorId) stand.add(String(page[fi].vendorId)); }', 'else out.push(JSON.stringify(page[fi])); }', 'the rewrite leaves nothing out');
const MB = mutantCopies('channel-log-rewrites', REPO);
// B-7e49 (主开发 r8916, lane bl-ci): ⑱ (k)'s SCALE. The fast row judges the let-go's constant work and its red at 2 000 sets past a
// ceiling of 1 000 sets' weight; the heavy twin test-channel-log-rewrites-scale (CHANNEL_LOG_REWRITES_SCALE=1) runs this whole file
// at r7787's own scale — 20 000 sets past a ceiling of 10 000 (its red, the walk past every set the poll holds, is quadratic in it)
const LET_GO_CEIL = process.env.CHANNEL_LOG_REWRITES_SCALE === '1' ? 10000 : 1000;
const spaced = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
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
const fill = async (o, n, endAt, conv = C) => { const recs = Array.from({ length: n }, (_, i) => rec(i, endAt - (n - 1 - i) * 180e3)); for (let i = 0; i < n; i += 1000) await o.st.appendRecords(A, conv, recs.slice(i, i + 1000)); return recs; };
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
  const o = open(); await fill(o, 6200, T);   // past the 5 000 bound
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
    box.o = open({ rewritePause: async ({ phase, window }) => { if (phase === 'rewrite' && window === 1 && !done) { done = true; await box.o.st.appendRecords(A, C, [rec(999999, T + 60e3)]); } } }, Smod);
    await fill(box.o, 6200, T);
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

console.log('②b–②f THE CURE (主开发 r6752): the streamed rewrite never shares a temp with a synchronous rewriter; an abandoned rewrite leaves the log as the other writer left it');
{
  // the store's placed stall runs `act` between window 1 and window 2 of a trim's rewrite, once
  const withPause = async (Smod, act, { setup = null, check = null } = {}) => {
    const box = { fired: false, after: null };
    box.o = open({ rewritePause: async ({ phase, window }) => { if (phase === 'rewrite' && window === 1 && !box.fired) { box.fired = true; await act(box); } } }, Smod);
    await fill(box.o, 6200, T);
    if (setup) setup(box);
    box.got = await box.o.st.trimAsync(A, C);
    const lf = logOf(box.o), d = path.dirname(lf);
    box.bytes = fs.existsSync(lf) ? fs.readFileSync(lf) : null;
    box.temps = fs.existsSync(d) ? fs.readdirSync(d).filter((n) => n.includes('.tmp-')) : [];
    if (check) box.checked = await check(box);
    shut(box.o);
    return box;
  };
  const CLEAR_IDS = Array.from({ length: 10 }, (_, i) => `m${String(5000 + i).padStart(6, '0')}`);
  const clearedWords = (buf) => !!buf && CLEAR_IDS.some((id) => buf.toString('utf8').includes(`message ${Number(id.slice(1))} tok`));
  const clearAct = (box) => { box.o.st.rewriteRecords(A, C, CLEAR_IDS, (r) => ({ ...r, text: 'CLEARED' })); box.after = fs.readFileSync(logOf(box.o)); };
  const b = await withPause(S, clearAct);
  ok(b.fired && b.got.abandoned === true && b.got.why === 'replaced' && !!b.after && !!b.bytes && b.bytes.equals(b.after) && !clearedWords(b.bytes) && b.temps.length === 0,
    '②b a CLEAR (rewriteRecords, the synchronous rewriter) run between two windows of a trim: the trim abandons, the log is BYTE FOR BYTE the clear\'s, the cleared words nowhere, no temp left (the streamed temp is its own name, made exclusively)', { got: b.got, temps: b.temps });
  const SHARED = MB.load('src/channel-store.js', anchored(SRC, 'FC.renameSyncedStreamed(own, fp, {', 'FC.renameSyncedStreamed(`${fp}.tmp-${process.pid}`, fp, {', 'the shared temp name (the release\'s, before the cure)'), 'shared-temp');
  const br = await withPause(SHARED, clearAct);
  ok(br.fired && (!br.bytes || !br.after || !br.bytes.equals(br.after) || clearedWords(br.bytes)), 'RED CONTROL: with the SHARED temp name the clear empties and renames the stream\'s own file onto the log and the stream writes the old bytes into it — the log is not the clear\'s (torn, the cleared words back) — the leg above is red on it', { same: !!(br.bytes && br.after && br.bytes.equals(br.after)), words: clearedWords(br.bytes) });
  // the synchronous trim and prepend, where a caller can still reach them, under the same pause
  const t2 = await withPause(S, (box) => { box.o.st.trim(A, C, { maxRecords: 3000, floorDays: 0 }); box.after = fs.readFileSync(logOf(box.o)); });
  const p2 = await withPause(S, async (box) => { await box.o.st.prependRecords(A, C, [rec(800000, T - 999 * DAY)]); box.after = fs.readFileSync(logOf(box.o)); });
  ok(t2.got.abandoned === true && !!t2.bytes && t2.bytes.equals(t2.after) && p2.got.abandoned === true && !!p2.bytes && p2.bytes.equals(p2.after) && t2.temps.length === 0 && p2.temps.length === 0,
    '②c the synchronous trim and the synchronous prepend run between two windows: the streamed trim abandons and the log is byte for byte what they left');
  // a torn last line at the rewrite's start, sealed by an append during it
  const td = await withPause(S, async (box) => { await box.o.st.appendRecords(A, C, [rec(999998, T + 120e3)]); }, { setup: (box) => fs.appendFileSync(logOf(box.o), '{"vendorId":"torn'),
    // r6783 (4): the sealed torn tail leaves an empty line; every reader drops it — the tail reader and the page reader answer records only
    check: async (box) => { const t = box.o.st.readTail(A, C, { limit: 50 }); const pg = await box.o.st.readPageAsync(A, C, { limit: 50 }); return { blankTail: t.some((r) => !r || !r.vendorId), blankPage: pg.records.some((r) => !r || !r.vendorId), raw: fs.readFileSync(logOf(box.o), 'utf8').includes('\n\n') }; } });
  const tl = td.bytes ? td.bytes.toString('utf8').split('\n').filter(Boolean) : [];
  // the torn line counts as one of the 5 000 kept (the release's own count: a line that does not parse is kept, and counted) — 1 201 go
  ok(!!td.checked && td.checked.raw === true && td.checked.blankTail === false && td.checked.blankPage === false && td.got.removed === 1201 && tl.length === 5001 && tl.filter((l) => l === '{"vendorId":"torn').length === 1 && tl.filter((l) => l.includes('"vendorId":"m999998"')).length === 1 && tl.filter((l) => { try { JSON.parse(l); return false; } catch { return true; } }).length === 1,
    '②d a log whose last line was TORN when the rewrite began, sealed by an append during it: the torn line kept once in its place, the appended record once, every other line whole; the EMPTY line the seal leaves is in the file and every reader drops it (the tail reader, the page reader)', { removed: td.got.removed, lines: tl.length });
  // an account purged during the rewrite: the abandon by the failed stat — no log written back, no temp left
  const pg = await withPause(S, async (box) => { try { await box.o.st.purgeAccount(A); } catch (e) { box.err = e; } });
  ok(!pg.err && pg.got.abandoned === true && pg.got.why === 'removed' && pg.bytes === null && pg.temps.length === 0, '②e the account PURGED during the rewrite: the rewrite abandons (its stat fails) — nothing is written back, the log stays gone, no temp left', { got: pg.got, temps: pg.temps });
  // more than the short step's bound appended during the rewrite: abandoned, said, the log whole
  const many = Array.from({ length: 10000 }, (_, i) => rec(700000 + i, T + 200e3 + i));
  const tb = await withPause(S, async (box) => { for (let i = 0; i < many.length; i += 1000) await box.o.st.appendRecords(A, C, many.slice(i, i + 1000)); });
  const tbl = tb.bytes ? tb.bytes.toString('utf8').split('\n').filter(Boolean).length : 0;
  ok(tb.got.abandoned === true && tb.got.why === 'tail' && tbl === 16200 && tb.temps.length === 0, `②f more than ${4} MiB appended during the rewrite (10 000 records): the short step's bound abandons it — every message stays in the log (${tbl} lines), the next trim tries again`, { got: tb.got, lines: tbl });
}

console.log('③ the prepend off the loop: a new head with the old bytes behind it; its overlap judged at the log\'s head, beyond the dedup window');
{
  const o = open(); const recs = await fill(o, 9000, T);   // past DEDUP_MAX (8 000): the log's head is outside the dedup set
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
  const rel = await t.st.prependRecords(A, C, [...page, { ...oldest }]);
  const relBytes = ct.done();
  ok(rel.duplicates === 0 && occ(fs.readFileSync(logOf(t)), oldest.vendorId) === 2 && relBytes >= before.length,
    'RED CONTROL: the release\'s prepend on the same log stores the head\'s copy TWICE (its dedup reaches the newest 8 000 only) and reads the whole log synchronously — the leg above is red on it', { rel, relBytes });
  // parity where both reach: a small log, a page with no overlap — the two prepends leave the same bytes
  const p = open(); const pr = await fill(p, 300, T); const q = twin(p);
  const pg = Array.from({ length: 20 }, (_, i) => rec(200000 + i, pr[0].at - (20 - i) * 60e3));
  await p.st.prependRecordsAsync(A, C, pg); await q.st.prependRecords(A, C, pg);
  ok(fs.readFileSync(logOf(p)).equals(fs.readFileSync(logOf(q))), '③ where both reach, the off-loop prepend leaves the log the release\'s prepend leaves, byte for byte');
  for (const x of [o, t, p, q]) shut(x);
}

console.log('④ the search by windows from the end: the release\'s hits on the same logs (a record across two windows found once)');
{
  const o = open(); await fill(o, 6200, T, 'conv-2'); await fill(o, 300, T, C);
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
  const NOCARRY = MB.load('src/channel-store.js', anchored(SRC, '          { if (await readExact(fh, buf, 0, buf.length, start) !== buf.length) throw logChanged(); }   // r6700: a log cut short under the handle — that file\'s walk ends unparsed\n          let chunk = carry.length ? Buffer.concat([buf, carry]) : buf;', '          { if (await readExact(fh, buf, 0, buf.length, start) !== buf.length) throw logChanged(); }   // r6700: a log cut short under the handle — that file\'s walk ends unparsed\n          let chunk = buf;', 'a window that drops its carried line'), 'no-carry');
  const ns = NOCARRY.createChannelStore({ dir: copyOf(), log: quiet, now: () => T, writer: SW.create({ log: quiet }) });
  const n1 = await ns.search(A, `tok${across ? Number(across.vendorId.slice(1)) : 0}z`);
  ok(n1.results.length === 0, 'RED CONTROL: a windowed search that drops the line it carries across a window loses the record lying across the boundary — the parity leg above is red on it', n1.results.length);
  try { rs.close(); ns.close(); } catch { }
  shut(o);
}

console.log('⑤ lookUpRecord: the lookup by id for ANY stored message; the synchronous one bounded');
{
  const o = open(); const recs = await fill(o, 6200, T);   // ≈ 2.9 MB: the first record is a window away from the end
  const byId = async (st, id) => (await st.lookUpRecord(A, C, id)).record;
  const first = await byId(o.st, recs[0].vendorId), sync = o.st.findRecord(A, C, recs[0].vendorId);
  ok(!!first && first.vendorId === recs[0].vendorId && !!sync && sync.vendorId === first.vendorId && (await byId(o.st, 'no-such-id')) === null,
    '⑤ lookUpRecord finds the log\'s FIRST record of a long log (the sync one\'s answer where both reach); an id the log does not hold is null');
  const SMALL = MB.load('src/channel-store.js', anchored(SRC, 'const FIND_SYNC_BYTES = 64 * 1024 * 1024;', 'const FIND_SYNC_BYTES = 2 * 1024 * 1024;', 'a small bound'), 'small-bound');
  const sbDir = path.join(ROOT, `copy${++seq}`); fs.cpSync(o.dir, sbDir, { recursive: true });
  const sb = SMALL.createChannelStore({ dir: sbDir, log: quiet, now: () => T, writer: SW.create({ log: quiet }) });
  const past = sb.findRecord(A, C, recs[0].vendorId), still = await byId(sb, recs[0].vendorId), near = sb.findRecord(A, C, recs[recs.length - 1].vendorId);
  ok(past === null && !!still && !!near, '⑤ the synchronous lookup is BOUNDED (here a copy bound to 2 MiB: the first record past it answers null, the newest still found) — the awaiting one still finds it', { past, still: !!still, near: !!near });
  try { sb.close(); } catch { }
  shut(o);
}

console.log('⑥ the temp: the shared synced door, `<log>.tmp-<pid>`; a leftover temp of an earlier crash is never read as the log and left as it is');
{
  const o = open(); await fill(o, 6200, T);
  const left = `${logOf(o)}.tmp-999999`;
  fs.writeFileSync(left, 'a crash left these bytes\n');
  await o.st.trimAsync(A, C);
  const tail = o.st.readTail(A, C, { limit: 2 });
  const ownLeft = fs.readdirSync(path.dirname(logOf(o))).filter((n) => n.startsWith(`${path.basename(logOf(o))}.tmp-${process.pid}`));
  ok(fs.readFileSync(left, 'utf8') === 'a crash left these bytes\n' && tail.length === 2 && tail.every((r) => /^m\d{6}$/.test(r.vendorId)) && ownLeft.length === 0
    && SRC.includes('const own = `${fp}.tmp-${process.pid}.r${++rewriteSeq}${crypto.randomBytes(4).toString(\'hex\')}`;') && SRC.includes('renamed = await FC.renameSyncedStreamed(own, fp, {') && fs.readFileSync(path.join(REPO, 'src/fd-close.js'), 'utf8').includes("const fh = await fsp.open(tmp, 'wx',"),
    '⑥ every off-loop rewrite takes its name through the shared synced door (fd-close renameSyncedStreamed) from its OWN temp `<log>.tmp-<pid>.r<seq><random>`, made exclusively (主开发 r6752); a leftover temp of another pid is left whole, never read as the log; no temp of this rewrite remains');
  shut(o);
}

console.log('⑦ «keep» (unit 2b): a log past both bounds is neither read nor cut');
{
  const o = open(); const recs = await fill(o, 6200, T);
  await o.st.appendRecords(A, C, [rec(900000, T - 120 * DAY)]);   // and one 120 days old (an out-of-order arrival: past the 90 days too)
  const before = fs.readFileSync(logOf(o));
  const fp = logOf(o), O0 = fs.promises.open, c = countSync(fp);
  let opens = 0;
  fs.promises.open = async function (q, ...x) { if (String(q) === fp) opens++; return O0.call(this, q, ...x); };
  let got;
  try { got = await o.st.trimAsync(A, C, { keep: true }); } finally { fs.promises.open = O0; }
  const syncBytes = c.done();
  ok(got.removed === 0 && got.keep === true && opens === 0 && syncBytes === 0 && fs.readFileSync(fp).equals(before) && recs.length === 6200,
    '⑦ under «keep» a log of 6 201 records (past the 5 000 bound, one 120 days old) is NOT CUT and NOT READ — not one open of it, the log byte for byte', { got, opens, syncBytes });
  const red = await o.st.trimAsync(A, C);
  ok(red.removed > 1000, 'RED CONTROL: the same trim without «keep» (the bounds — the release\'s) cuts the log past the 5 000 bound — the leg above is red on a trim that ignores «keep»', { removed: red.removed });
  shut(o);
}

console.log('⑧ THE WEBHOOK CLEAR OFF THE LOOP (row B-5ab4 unit 2b cure, 主开发 r6814): rewriteRecordsAsync — the release\'s answer and bytes, no synchronous read; an append meanwhile kept once; nothing to change, nothing renamed; an abandoned clear answered «failed»');
{
  const J = (x) => JSON.stringify([...(x || [])].sort());
  const CL = ['m000003', 'm006199', 'm999999'];   // the head, the newest, an id the log does not hold
  const clearFn = (r) => ({ ...r, text: 'CLEARED' });
  const o = open(); await fill(o, 6200, T);
  const t = twin(o);
  const ref = t.st.rewriteRecords(A, C, CL, clearFn);   // the release's road (synchronous), on a copy
  const c = countSync(logOf(o));
  const got = await o.st.rewriteRecordsAsync(A, C, CL, clearFn);
  const syncBytes = c.done();
  ok(J(got.changed) === J(['m000003', 'm006199']) && J(got.changed) === J(ref.changed) && J(got.unknown) === J(ref.unknown) && J(got.unknown) === J(['m999999'])
    && fs.readFileSync(logOf(o)).equals(fs.readFileSync(logOf(t))) && syncBytes === 0,
    `⑧ the webhook clear over a 6 200-record log: the release\'s answer (changed, unknown) and its log byte for byte — and NOT ONE byte of the log read synchronously (${syncBytes})`, { got, ref, syncBytes });
  const rr = open(); await fill(rr, 6200, T); const rsize = fs.statSync(logOf(rr)).size;
  const cr = countSync(logOf(rr)); rr.st.rewriteRecords(A, C, CL, clearFn); const relBytes = cr.done();
  ok(relBytes >= rsize, `RED CONTROL: the release\'s road (rewriteRecords) reads the whole log on the loop (${relBytes} of ${rsize} bytes) — the leg above is red on it`);
  // nothing to change: no rename (the log keeps its inode), no temp left
  const ino0 = fs.statSync(logOf(o)).ino;
  const g3 = await o.st.rewriteRecordsAsync(A, C, ['m999998'], clearFn);
  const g4 = await o.st.rewriteRecordsAsync(A, C, ['m000004'], () => null);   // a verdict that changes nothing (refused, already)
  const left = fs.readdirSync(path.dirname(logOf(o))).filter((n) => n.includes('.tmp-'));
  ok(g3.changed.length === 0 && J(g3.unknown) === J(['m999998']) && g4.changed.length === 0 && g4.unknown.length === 0 && fs.statSync(logOf(o)).ino === ino0 && left.length === 0,
    '⑧ nothing to change (an id the log does not hold; a verdict that changes nothing): nothing renamed — the log keeps its inode — and no temp left', { g3, g4, left });
  const RENAMES = MB.load('src/channel-store.js', anchored(SRC, 'if (unchanged) return false;', 'if (false) return false;   // RED: renamed when nothing changed', 'the rename taken when nothing changed'), 'renames-anyway');
  const n = open({}, RENAMES); await fill(n, 6200, T); const inoN = fs.statSync(logOf(n)).ino;
  await n.st.rewriteRecordsAsync(A, C, ['m000004'], () => null);
  ok(fs.statSync(logOf(n)).ino !== inoN, 'RED CONTROL: a store that renames when nothing changed gives the log a new inode — the leg above is red on it');
  // a call appended while the clear streams (the stall PLACED between its windows): in the log after it, once
  const box = { fired: false, act: null };
  box.o = open({ rewritePause: async ({ phase, window }) => { if (phase === 'rewrite' && window === 1 && !box.fired && box.act) { box.fired = true; await box.act(); } } });
  await fill(box.o, 6200, T);
  box.act = async () => { await box.o.st.appendRecords(A, C, [rec(999990, T + 60e3)]); };
  const g2 = await box.o.st.rewriteRecordsAsync(A, C, ['m000003'], clearFn);
  const lines = fs.readFileSync(logOf(box.o), 'utf8').split('\n').filter(Boolean);
  ok(box.fired && J(g2.changed) === J(['m000003']) && lines.length === 6201 && lines.filter((l) => l.includes('"vendorId":"m999990"')).length === 1 && JSON.parse(lines[3]).text === 'CLEARED' && JSON.parse(lines[4]).text !== 'CLEARED',
    '⑧ a call appended WHILE the clear streams (the stall placed between its windows): in the log after it, once — and the named call cleared', { fired: box.fired, n: lines.length });
  // THE DOOR (record-clear's channel-webhook): a clear another writer met (abandoned) clears NOTHING and says «failed»
  const RCS = require(path.join(REPO, 'src/server/record-clear.js'));
  const RCSRC = fs.readFileSync(path.join(REPO, 'src/server/record-clear.js'), 'utf8');
  const RCm = require(path.join(REPO, 'src/record-clear.js'));
  const doorWorld = async (mod) => {
    const w = { fired: false };
    w.o = open({ rewritePause: async ({ phase, window }) => { if (phase === 'rewrite' && window === 1 && !w.fired) { w.fired = true; w.o.st.rewriteRecords('webhook', 'ci', ['m000010'], (r) => ({ ...r, text: 'OTHER' })); } } });
    const recs = Array.from({ length: 6200 }, (_, i) => rec(i, T - (6199 - i) * 180e3));
    for (let i = 0; i < recs.length; i += 1000) await w.o.st.appendRecords('webhook', 'ci', recs.slice(i, i + 1000));
    const door = mod.create({ getChannels: () => ({ store: w.o.st }), log: () => { } });
    w.res = await door.clearMany([{ kind: 'channel-webhook', path: 'ci', id: 'm000003' }], { caller: { role: 'owner' } });
    w.lines = fs.readFileSync(path.join(w.o.dir, 'msgs', 'webhook', 'ci.ndjson'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
    shut(w.o);
    return w;
  };
  const dw = await doorWorld(RCS);
  ok(dw.fired && dw.res.cleared === 0 && dw.res.refused.length === 1 && dw.res.refused[0].code === 'failed' && dw.lines[3].text !== RCm.CLEARED_TEXT && /message 3 tok3z/.test(dw.lines[3].text) && dw.lines[10].text === 'OTHER',
    '⑧ the door: a webhook clear whose rewrite another writer met (abandoned) clears NOTHING and is answered «failed» by name — the log is that writer\'s, the call\'s words still there', { res: dw.res });
  const NOASK = MB.load('src/server/record-clear.js', anchored(RCSRC, "      if (r.abandoned) return { error: RC.refuse('failed') };", "      // RED: the abandon not asked", 'the door that does not ask'), 'door-no-abandon');
  const dr = await doorWorld(NOASK);
  ok(dr.fired && dr.res.cleared === 1 && /message 3 tok3z/.test(dr.lines[3].text), 'RED CONTROL: a door that does not ask answers «cleared» while the call\'s words stand in the log — the leg above is red on it', { res: dr.res });
  for (const x of [o, t, rr, n]) shut(x);
  shut(box.o);
}
console.log('⑨ WHAT WAS CLEARED STAYS CLEARED ON THE PAGE TOO (the chain\'s follow, 主开发 r6836 (1)): a clear placed between two windows of one page');
{
  const CLR = ['m000060', 'm000061', 'm000062', 'm000063', 'm000064'];   // inside the page asked (the 50 before m000100)
  const wordsOf = (recs) => (recs || []).filter((r) => CLR.includes(r.vendorId)).map((r) => r.text);
  // the stall PLACED: the second read of a handle the page opened on the log runs the clear (the synchronous rewriter: its new
  // file renamed over the log while the page's walk holds the old one), once
  const placed = (o) => {
    const O0 = fs.promises.open, file = logOf(o), box = { fired: false };
    fs.promises.open = async function (pth, ...x) {
      const fh = await O0.call(this, pth, ...x);
      if (path.resolve(String(pth)) !== path.resolve(file)) return fh;
      let reads = 0;
      return new Proxy(fh, { get(t, k) {
        if (k === 'read') return async (...a) => { if (++reads === 2 && !box.fired) { box.fired = true; o.st.rewriteRecords(A, C, CLR, (r) => ({ ...r, text: 'CLEARED' })); } return t.read(...a); };
        const v = t[k]; return typeof v === 'function' ? v.bind(t) : v;
      } });
    };
    box.restore = () => { fs.promises.open = O0; };
    return box;
  };
  const pageOf = async (st, fn) => { const o = open({}, st); const recs = await fill(o, 6200, T); const b = placed(o); let r; try { r = await fn(o, recs); } finally { b.restore(); } const after = fs.readFileSync(logOf(o), 'utf8'); shut(o); return { r, fired: b.fired, cleared: CLR.every((id) => after.includes(`"vendorId":"${id}"`)) && !after.includes('message 60 tok60z') }; };
  const edge = (recs) => ({ before: recs[100].at, beforeId: recs[100].vendorId, limit: 50 });
  const pw = await pageOf(S, (o, recs) => o.st.readTailSettled(A, C, edge(recs)));
  ok(pw.fired && pw.cleared && !pw.r.stale && pw.r.records.length === 50 && wordsOf(pw.r.records).length === 5 && wordsOf(pw.r.records).every((x) => x === 'CLEARED'),
    '⑨ the person\'s page (readTailSettled, the window\'s road): a clear renamed in between two of its windows — read once more from the file that stands: the 50 records, the five cleared ones CLEARED, no word from before the clear', { fired: pw.fired, words: wordsOf(pw.r.records).map((x) => x.slice(0, 16)) });
  const tip = await pageOf(S, (o, recs) => o.st.readTailAsync(A, C, edge(recs)));
  ok(tip.fired && tip.r.stale === true && wordsOf(tip.r.records).some((x) => /tok6[0-4]z/.test(x)), 'RED CONTROL (the tip before the follow: the page read once): it answers the words from before the clear — the leg above is red on it', { words: wordsOf(tip.r.records).map((x) => x.slice(0, 16)) });
  const pa = await pageOf(S, (o) => o.st.readPageAsync(A, C, { limit: 50, beforeMsg: 'm000100' }));
  ok(pa.fired && pa.r.records.length === 50 && wordsOf(pa.r.records).length === 5 && wordsOf(pa.r.records).every((x) => x === 'CLEARED') && pa.r.stale === undefined,
    '⑨ the agents\' page (readPageAsync, unit 2a\'s road): the same clear between two of its windows — read once more: no word from before the clear', { words: wordsOf(pa.r.records).map((x) => x.slice(0, 16)) });
  const NOASKP = MB.load('src/channel-store.js', anchored(SRC, '    const settled = async (v) => ((await sameFile(fh, fp)) ? v : { ...v, stale: true });', '    const settled = async (v) => v;   // RED: the file not asked', 'the agents\' page that asks nothing'), 'page-asks-nothing');
  const pr = await pageOf(NOASKP, (o) => o.st.readPageAsync(A, C, { limit: 50, beforeMsg: 'm000100' }));
  ok(pr.fired && wordsOf(pr.r.records).some((x) => /tok6[0-4]z/.test(x)), 'RED CONTROL: an agents\' page that does not ask which file it read answers the words from before the clear — the leg above is red on it');
}
console.log('⑩ the lookup by id reads from the file that stands (the chain\'s last commit, r7024): a clear placed inside one lookUpRecord walk');
{
  const look = async (Smod) => {
    const o = open({}, Smod); await fill(o, 6200, T);
    const O0 = fs.promises.open, file = path.resolve(logOf(o)); let fired = false;
    fs.promises.open = async function (pth, ...x) {
      const fh = await O0.call(this, pth, ...x);
      if (path.resolve(String(pth)) !== file) return fh;
      let reads = 0;
      return new Proxy(fh, { get(t, k) {
        if (k === 'read') return async (...a) => { if (++reads === 2 && !fired) { fired = true; o.st.rewriteRecords(A, C, ['m000060'], (r) => ({ ...r, text: 'CLEARED' })); } return t.read(...a); };
        const v = t[k]; return typeof v === 'function' ? v.bind(t) : v;
      } });
    };
    let r; try { r = (await o.st.lookUpRecord(A, C, 'm000060')).record; } finally { fs.promises.open = O0; }
    shut(o);
    return { fired, text: r && String(r.text).slice(0, 20) };
  };
  const l = await look(S);
  ok(l.fired && l.text === 'CLEARED', `⑩ a clear renamed in between two windows of one lookup by id (the walk held the old file): the record comes back as the file that stands has it (${l.text}) — never the words from before the clear`, l);
  const NOASKF = MB.load('src/channel-store.js', anchored(SRC, "            if (!(await sameFile(fh, fp))) return again;   // r7024: the file it read is the file that stands\n", '', 'a lookup that asks nothing after its walk'), 'lookup-asks-nothing');
  const lr = await look(NOASKF);
  ok(lr.fired && /tok60z/.test(lr.text || ''), `RED CONTROL: a lookup that asks nothing after its walk answers the words from before the clear (${lr.text}) — the leg above is red on it`, lr);
  // ⑩b r7092 (c): A MISS ASKS TOO — the walk finds nothing in the file it holds while a file that holds the id is renamed in (a PLANT: the log's copy with the id at its head):
  // the miss is walked once more and finds it (red: a lookup that asks «is it the file that stands» only when it FOUND the id)
  const miss = async (Smod) => {
    const o = open({}, Smod); await fill(o, 6200, T);
    const O0 = fs.promises.open, file = path.resolve(logOf(o)); let fired = false;
    fs.promises.open = async function (pth, ...x) {
      const fh = await O0.call(this, pth, ...x);
      if (path.resolve(String(pth)) !== file) return fh;
      let reads = 0;
      return new Proxy(fh, { get(t, k) {
        if (k === 'read') return async (...a) => { if (++reads === 2 && !fired) { fired = true; const t = fs.readFileSync(file, 'utf8'); fs.writeFileSync(file + '.plant', JSON.stringify(rec(999999, T - 30 * DAY)) + '\n' + t); fs.renameSync(file + '.plant', file); } return t.read(...a); };
        const v = t[k]; return typeof v === 'function' ? v.bind(t) : v;
      } });
    };
    let r; try { r = (await o.st.lookUpRecord(A, C, 'm999999')).record; } finally { fs.promises.open = O0; }
    shut(o);
    return { fired, found: !!r && r.vendorId === 'm999999' };
  };
  const mi = await miss(S);
  ok(mi.fired && mi.found, `⑩b r7092 (c): a walk that found NOTHING while a file holding the id was renamed in is walked once more — found (${mi.found})`, mi);
  const NOMISS = MB.load('src/channel-store.js', anchored(SRC, "      return (await sameFile(fh, fp)) ? none() : again;\n", "      return none();\n", 'a lookup that asks only when it found the id'), 'nomissask');
  const mr = await miss(NOMISS);
  ok(mr.fired && !mr.found, `RED CONTROL: a lookup that asks «is it the file that stands» only when it FOUND the id answers a false «not found» (${mr.found}) — the leg above is red on it`, mr);
}
console.log('⑫ r7287 (lane lg-providers\' find): a read of nought bytes below the size is the log CHANGING — never its end; the rewrite carries the WHOLE of what it set out to carry or is abandoned');
{
  // an older page's prepend over a 6 200-record log; the PLANT: the rewrite's walk of the old log is answered NOUGHT bytes at its second window
  const shortWalk = async (Smod) => {
    const o = open({}, Smod); await fill(o, 6200, T);
    const before = fs.readFileSync(logOf(o));
    const O0 = fs.promises.open, file = path.resolve(logOf(o)); let fired = false;
    fs.promises.open = async function (pth, ...x) {
      const fh = await O0.call(this, pth, ...x);
      if (path.resolve(String(pth)) !== file) return fh;
      let reads = 0;
      return new Proxy(fh, { get(t, k) {
        if (k === 'read') return async (buf, off, len, pos) => { reads++; if (!fired && pos === 2 * 1024 * 1024) { fired = true; return { bytesRead: 0, buffer: buf }; } return t.read(buf, off, len, pos); };   // the walk's SECOND window (the rewrite reads a 64-byte probe of its end first)
        const v = t[k]; return typeof v === 'function' ? v.bind(t) : v;
      } });
    };
    let w = null, err = null;
    try { w = await o.st.prependRecordsAsync(A, C, [rec(9999999, T - 400 * DAY)]); } catch (e) { err = e; } finally { fs.promises.open = O0; }
    const after = fs.readFileSync(logOf(o));
    shut(o);
    return { fired, same: before.equals(after), lost: Math.max(0, before.length - after.length), abandoned: !!(w && w.abandoned), why: (w && w.why) || null, threw: err ? (err.code || err.message) : null };
  };
  const g = await shortWalk(S);
  ok(g.fired && g.same && g.abandoned && g.why === 'short' && !g.threw, `⑫ the walk answered nought bytes mid-log: the prepend is ABANDONED («${g.why}»), its temp removed, the log byte for byte as before`, g);
  const BREAK = "      if (!(bytesRead > 0)) throw logChanged();\n";
  const LAW = "          if (walkedTo.get(src) !== n0) { abandoned = true; abandonWhy = 'short'; return false; }\n";
  const lawOnly = await shortWalk(MB.load('src/channel-store.js', anchored(SRC, BREAK, "      if (!(bytesRead > 0)) break;\n", 'the release\'s break, the law kept'), 'law-only'));
  ok(lawOnly.fired && lawOnly.same && lawOnly.abandoned && lawOnly.why === 'short', `⑫ r7287 (a) THE LAW alone: with the release's break back, the rewrite whose walk did not reach the size read at its start is still abandoned — the log byte for byte (${lawOnly.why})`, lawOnly);
  const rel = await shortWalk(MB.load('src/channel-store.js', anchored(anchored(SRC, BREAK, "      if (!(bytesRead > 0)) break;\n", 'the release\'s break'), LAW, '', 'no law'), 'release-short-walk'));
  ok(rel.fired && !rel.same && rel.lost > 0 && !rel.abandoned, `RED CONTROL (the release: the break, no law): the temp renamed over the log WITHOUT its tail — ${rel.lost} bytes of messages lost`, rel);
}
console.log('⑬–⑯ r7287 (b), the class hunt\'s finds: what came after the rename keeps its side lines; a widening after its fold is kept; a short side read never empties the side log; the tail\'s reads count');
{
  // ⑬ a message appended BETWEEN the trim's rename and its side trim (the door's closes): its side lines are kept
  const late = async (Smod) => {
    const vid = 'm-late-1', box = { fired: false };
    // the store's placed stall between the trim's rename and its side trim (phase «renamed»): the append lands THERE
    // its side line is a REACTION line (compactSide keeps «rx» / «th» only: a line of another shape is dropped by every trim, live or not)
    box.o = open({ rewritePause: async ({ phase }) => { if (phase === 'renamed' && !box.fired) { box.fired = true; await box.o.st.appendRecords(A, C, [{ ...rec(7777777, T), vendorId: vid }]); await box.o.st.appendSide(A, C, [{ k: 'rx', msg: vid, at: T + 1, form: 'delta', op: 'add', key: 'THUMBSUP', actor: { id: 'u1' }, src: 'event' }]); } } }, Smod);
    const o = box.o; await fill(o, 6200, T);
    const r = await o.st.trimAsync(A, C, {});
    const kept = o.st.readSide(A, C, { msgs: new Set([vid]) }).length;
    const inLog = fs.readFileSync(logOf(o), 'utf8').includes(`"vendorId":"${vid}"`);
    shut(o);
    return { fired: box.fired, removed: r && r.removed, kept, inLog, side: r && r.side };
  };
  const l = await late(S);
  ok(l.fired && l.removed > 0 && l.kept === 1, `⑬ a message appended between the trim's rename and its side trim keeps its side line (${l.kept}) — every append the trim heard while it ran counts as live`, l);
  const NOLATE = "for (const id of watch) liveIds.add(id); ";
  const lr = await late(MB.load('src/channel-store.js', anchored(SRC, NOLATE, '', 'the side trim that reads nothing after the rename'), 'no-late-ids'));
  ok(lr.fired && lr.kept === 0, `RED CONTROL (the chain as lined): that message's side line is DROPPED (${lr.kept}) — it was in no set the trim built`, lr);

  // ⑭ a place widening that lands AFTER its message's window was folded is kept for the next fold
  const widen = async (Smod) => {
    const box = {};
    box.o = open({ rewritePause: async ({ phase, window }) => { if (phase === 'rewrite' && window === 1 && !box.fired) { box.fired = true; await box.o.st.widenPlaces(A, C, [{ vendorId: 'm002000', threadKey: 'omt_seam', root: 'm001999' }], { src: 'walk' }); } } }, Smod);
    await fill(box.o, 6200, T);
    const w0 = await box.o.st.widenPlaces(A, C, [{ vendorId: 'm002000', threadKey: 'omt_seam' }], { src: 'walk' });
    box.w0 = (w0.widened || []).length; box.pm0 = box.o.st.placesOf(A, C).has('m002000');
    box.r = await box.o.st.trimAsync(A, C, {});
    const pl = box.o.st.readSide(A, C, { msgs: new Set(['m002000']) }).filter((x) => x && x.k === 'pl' && x.root === 'm001999').length;
    const plAll = box.o.st.readSide(A, C, { msgs: new Set(['m002000']) }).filter((x) => x && x.k === 'pl').length;
    shut(box.o);
    return { fired: !!box.fired, pl, plAll, w0: box.w0, pm0: box.pm0, folded: box.r && box.r.folded, side: box.r && box.r.side };
  };
  const wd = await widen(S);
  ok(wd.fired && wd.pl === 1, `⑭ a widening (its root) that landed after its message was folded stays in the side log for the next fold (${wd.pl})`, wd);
  const SETRULE = "    if (!(folded instanceof Map)) return folded.has(k);\n";
  const wr = await widen(MB.load('src/channel-store.js', anchored(SRC, SETRULE, "    return folded.has(k);\n", 'the fold judged by the message alone'), 'fold-by-message'));
  ok(wr.fired && wr.pl === 0, `RED CONTROL (the message alone): the later widening is DELETED and was never folded (${wr.pl})`, wr);

  // ⑮ a side log past its read window, read SHORT (nought bytes) by the side trim: never an empty side log renamed over it
  const sideShort = async (Smod) => {
    const o = open({}, Smod); await fill(o, 200, T);
    const msgs = Array.from({ length: 200 }, (_, i) => `m${String(i).padStart(6, '0')}`);
    // the side log past its 2 MiB read window — a PLANT in the store's own line shape (one line written by appendSide, copied with a
    // new reactor each): appendSide's growth compaction would keep it under the window
    await o.st.appendSide(A, C, [{ msg: msgs[0], kind: 'reaction', at: T, by: 'u0', emoji: 'tada' }]);
    const sp = o.st.sidePath(A, C), proto = JSON.parse(fs.readFileSync(sp, 'utf8').split('\n').filter(Boolean)[0]);
    const plant = []; for (let i = 0; i < 30000; i++) plant.push(JSON.stringify({ ...proto, msg: msgs[i % 200], at: T + i, by: `u${i}` }));
    fs.writeFileSync(sp, plant.join('\n') + '\n');
    const before = fs.readFileSync(sp);
    const oo = fs.openSync, rr = fs.readSync; const fds = new Set(); let fired = false;
    fs.openSync = function (pth, ...x) { const fd = oo.call(this, pth, ...x); if (path.resolve(String(pth)) === path.resolve(sp)) fds.add(fd); return fd; };
    fs.readSync = function (fd, ...x) { if (fds.has(fd) && !fired) { fired = true; return 0; } return rr.call(this, fd, ...x); };
    let r = null; try { r = o.st.trimSide(A, C, { liveIds: new Set(msgs.slice(0, 100)) }); } catch (e) { r = { threw: e.code || e.message }; } finally { fs.openSync = oo; fs.readSync = rr; }
    const after = fs.readFileSync(sp);
    shut(o);
    return { fired, big: before.length > 2 * 1024 * 1024, same: before.equals(after), afterBytes: after.length, r };
  };
  const ss = await sideShort(S);
  ok(ss.fired && ss.big && ss.same, `⑮ a side log past its 2 MiB read window, read NOUGHT bytes by the side trim: the side log stands byte for byte (nothing renamed over it)`, ss);
  const SHORT = "      if (n !== maxBytes) return short();\n";
  const sr = await sideShort(MB.load('src/channel-store.js', anchored(SRC, SHORT, '', 'the release\'s unchecked side read'), 'side-unchecked'));
  ok(sr.fired && !sr.same && sr.afterBytes < 1024, `RED CONTROL (the release, in production since 2.369.197): an EMPTY side log renamed over the real one (${sr.afterBytes} bytes left)`, sr);

  // ⑯ the store's synchronous tail counts its reads: strict (the write side's dedup) throws «log changed», a reader reads empty
  const tailShort = async (Smod, strict) => {
    const o = open({}, Smod); await fill(o, 6200, T);
    // r7700 (the hand loops unit): the reader is COUNTED (a short count is asked again from it), so «a short read of the tail» is a
    // short answer whose next read at or past the cut answers 0 — the log cut short under the handle, as a real cut does
    const oo = fs.openSync, rr = fs.readSync, lp = path.resolve(logOf(o)); const fds = new Set(); let fired = false, cutAt = Infinity;
    fs.openSync = function (pth, ...x) { const fd = oo.call(this, pth, ...x); if (path.resolve(String(pth)) === lp) fds.add(fd); return fd; };
    fs.readSync = function (fd, buf, off, len, pos) { if (fds.has(fd) && pos >= cutAt) return 0; if (fds.has(fd) && !fired && len > 1024) { fired = true; cutAt = pos + Math.floor(len / 2); return rr.call(this, fd, buf, off, Math.floor(len / 2), pos); } return rr.call(this, fd, buf, off, len, pos); };
    let out; try { out = { recs: o.st.readTail(A, C, { limit: 8000, strict }).length }; } catch (e) { out = { threw: e.code || e.message }; } finally { fs.openSync = oo; fs.readSync = rr; }
    shut(o);
    return { fired, ...out };
  };
  const ts1 = await tailShort(S, true), ts2 = await tailShort(S, false);
  ok(ts1.fired && ts1.threw === 'ECHANGED' && ts2.fired && ts2.recs === 0, `⑯ a short read of the tail: strict throws «log changed» (${ts1.threw}), a reader reads empty (${ts2.recs}) — never the unread half of a buffer parsed as lines`, { ts1, ts2 });
  const TCOUNT = "        if (readExactSync(fd, buf, 0, buf.length, start) !== buf.length) { if (strict) throw logChanged(); return []; }\n";   // r7700: the counted reader
  const tr = await tailShort(MB.load('src/channel-store.js', anchored(SRC, TCOUNT, "        fs.readSync(fd, buf, 0, buf.length, start);\n", 'the release\'s uncounted tail read'), 'tail-uncounted'), true);
  ok(tr.fired && !tr.threw, `RED CONTROL (the release): the strict reader answered ${tr.recs} records off a half-read window — no «log changed»`, tr);
}
console.log('⑰ r7290 (3)(a) / r7390 (8) (1): the readers that only read count their reads; the 64-byte probe bites; two trims keep their own watches');
{
  // (a) THE THREE READERS — a planted SHORT read (nought bytes) whose buffer still holds a STALE line, as a reused buffer would: each
  // says «not read» by name; the release's readers take their answer from that unread buffer
  const STALE_REC = rec(424242, T - 99 * DAY);   // a record this log never held
  const plantStale = (file, line) => {
    const o0 = fs.openSync, r0 = fs.readSync, fds = new Set(); let planted = 0;
    fs.openSync = function (p, ...a) { const fd = o0.call(this, p, ...a); if (path.resolve(String(p)) === path.resolve(file)) fds.add(fd); return fd; };
    fs.readSync = function (fd, buf, off, len, pos) {
      if (!fds.has(fd)) return r0.call(this, fd, buf, off, len, pos);
      planted++; const b = Buffer.from(line); const o = typeof off === 'number' ? off : 0; const n = typeof len === 'number' ? len : buf.length - o;
      for (let i = 0; i < n; i++) buf[o + i] = b[i % b.length];   // the unread part of the buffer: stale bytes
      return 0;
    };
    return { done: () => { fs.openSync = o0; fs.readSync = r0; return planted; } };
  };
  const readers = async (Smod) => {
    const o = open({}, Smod); await fill(o, 50, T);
    const said = (fn) => { try { const r = fn(); return { threw: null, got: r ? (r.vendorId || r) : null }; } catch (e) { return { threw: e.code || e.message, got: null }; } };
    let p = plantStale(logOf(o), JSON.stringify(STALE_REC) + '\n');
    const f = said(() => o.st.findRecord(A, C, STALE_REC.vendorId));
    const od = said(() => o.st.oldestRecord(A, C));
    const pl1 = p.done();
    // the audit's day: yesterday's line on disk, a fresh store's first audit reads it (a roll names its day)
    shut(o);
    // the day's line on disk is EXACTLY two stale lines long: the unread buffer then ends on a whole stale line (the last line is the one parsed)
    const staleDay = JSON.stringify({ at: T - 5 * DAY, kind: 'stale' }) + '\n', base0 = JSON.stringify({ at: T - DAY, kind: 'x' });
    const ad = path.join(o.dir, 'audit.ndjson'); fs.writeFileSync(ad, JSON.stringify({ at: T - DAY, kind: 'x', pad: 'p'.repeat(2 * staleDay.length - base0.length - 10) }) + '\n');
    const warns = [];
    const o2 = { dir: o.dir, w: SW.create({ log: quiet }) }; o2.st = Smod.createChannelStore({ dir: o.dir, log: { ...quiet, warn: (...a) => warns.push(a.join(' ')) }, now: () => T, writer: o2.w });
    p = plantStale(ad, staleDay);
    try { await o2.st.audit({ kind: 'y' }); } finally { var pl2 = p.done(); }
    const shards = fs.existsSync(path.join(o.dir, 'archive')) ? fs.readdirSync(path.join(o.dir, 'archive')).filter((x) => /^audit-/.test(x)) : [];
    shut(o2);
    return { planted: pl1 > 0 && pl2 > 0, find: f, oldest: od, shards, auditSaid: warns.some((w) => /audit log's last line could not be read whole/.test(w)) };
  };
  const ra = await readers(S);
  ok(ra.planted && ra.find.threw === 'ECHANGED' && ra.oldest.threw === 'ECHANGED' && ra.shards.length === 0 && ra.auditSaid,
    `⑰ (a) a SHORT read is «not read» BY NAME on the three readers that only read: findRecord (${ra.find.threw}), oldestRecord (${ra.oldest.threw}), the audit's day (said in the journal; no roll this time — ${ra.shards.length} shards) — never an answer from an unread buffer`, ra);
  const FREAD = "        if (readExactSync(fd, buf, 0, buf.length, start) !== buf.length) throw logChanged();   // r7290 (3)(a): never a record from an unread buffer\n";
  const OREAD = "      if (readExactSync(fd, buf, 0, buf.length, 0) !== buf.length) throw logChanged();   // r7290 (3)(a): never «the oldest» from an unread buffer\n";
  const AREAD = "        if (readExactSync(fd, buf, 0, buf.length, start) !== buf.length) throw logChanged();   // r7290 (3)(a): never a day from an unread buffer\n";
  const rr = await readers(MB.load('src/channel-store.js', anchored(anchored(anchored(SRC, FREAD, "        fs.readSync(fd, buf, 0, buf.length, start);\n", 'the release\'s uncounted find'), OREAD, "      fs.readSync(fd, buf, 0, buf.length, 0);\n", 'the release\'s uncounted oldest'), AREAD, "        fs.readSync(fd, buf, 0, buf.length, start);\n", 'the release\'s uncounted audit day'), 'readers-uncounted'));
  ok(rr.planted && rr.find.got === STALE_REC.vendorId && rr.oldest.got === STALE_REC.vendorId && rr.shards.some((x) => x.includes(new Date(T - 5 * DAY).toISOString().slice(0, 10))),
    `RED CONTROL (the release's three readers): a record the log never held FOUND (${rr.find.got}), taken for THE OLDEST (${rr.oldest.got}), and the audit rolled into a day read from nowhere (${rr.shards.join(', ')})`, rr);
  // r7493 (a): a read that THROWS after a good open (an i/o error) is «not read» by name too — never «no such record» / «none»
  const plantThrow = (file) => {
    const o0 = fs.openSync, r0 = fs.readSync, fds = new Set(); let planted = 0;
    fs.openSync = function (p, ...a) { const fd = o0.call(this, p, ...a); if (path.resolve(String(p)) === path.resolve(file)) fds.add(fd); return fd; };
    fs.readSync = function (fd, ...a) { if (!fds.has(fd)) return r0.call(this, fd, ...a); planted++; throw Object.assign(new Error('a planted i/o error'), { code: 'EIO' }); };
    return { done: () => { fs.openSync = o0; fs.readSync = r0; return planted; } };
  };
  const readersEIO = async (Smod) => {
    const o = open({}, Smod); await fill(o, 50, T);
    const said = (fn) => { try { const r = fn(); return { threw: null, got: r ? (r.vendorId || r) : null }; } catch (e) { return { threw: e.code || e.message, got: null }; } };
    const p = plantThrow(logOf(o));
    const f = said(() => o.st.findRecord(A, C, 'm000010')), od = said(() => o.st.oldestRecord(A, C));
    const pl = p.done(); shut(o);
    return { planted: pl > 0, find: f, oldest: od };
  };
  const re = await readersEIO(S);
  ok(re.planted && re.find.threw === 'ECHANGED' && re.oldest.threw === 'ECHANGED', `⑰ (a) r7493: a read that THROWS after a good open (EIO) is «not read» by name too — findRecord (${re.find.threw}), oldestRecord (${re.oldest.threw})`, re);
  const FCATCH = "    } catch (e) { throw notReadOf(e); } finally { try { fs.closeSync(fd); } catch {} }   // r7290 (3)(a) + r7493 (a): any failure after a good open — never «no such record»\n";
  const OCATCH = "    } catch (e) { throw notReadOf(e); } finally { try { fs.closeSync(fd); } catch {} }   // r7290 (3)(a) + r7493 (a): any failure after a good open — never «none»\n";
  const PREV = "    } catch (e) { if (e && e.code === 'ECHANGED') throw e; return null; } finally { try { fs.closeSync(fd); } catch {} }\n";
  const rer = await readersEIO(MB.load('src/channel-store.js', anchored(anchored(SRC, FCATCH, PREV, 'the short read only (find)'), OCATCH, PREV, 'the short read only (oldest)'), 'readers-eio-null'));
  ok(rer.planted && rer.find.threw === null && rer.find.got === null && rer.oldest.threw === null && rer.oldest.got === null, `RED CONTROL (only a SHORT read named): the i/o error answers «no such record» (${rer.find.got}) and «none» (${rer.oldest.got})`, rer);
  // …and one that does not OPEN (B-54e3, 主开发 r16411): not read; only a log that is not there holds nothing
  const shutLog = async (Smod) => {
    const o = open({}, Smod); await fill(o, 50, T);
    const o0 = fs.openSync, file = path.resolve(logOf(o)); let refused = 0;
    const said = (fn) => { try { const r = fn(); return r ? r.vendorId : 'none'; } catch (e) { return e.code || e.message; } };
    fs.openSync = function (p, ...a) { if (path.resolve(String(p)) === file) { refused++; throw Object.assign(new Error('a planted refusal'), { code: 'EACCES' }); } return o0.call(this, p, ...a); };
    let shutSays; try { shutSays = said(() => o.st.findRecord(A, C, 'm000010')); } finally { fs.openSync = o0; }
    const out = { refused, shut: shutSays, open: said(() => o.st.findRecord(A, C, 'm000010')), absent: said(() => o.st.findRecord(A, 'nobody-wrote-here', 'm000010')) }; shut(o); return out;
  };
  const so = await shutLog(S), sor = await shutLog(MB.load('src/channel-store.js', anchored(SRC, "catch (e) { if (e && e.code === 'ENOENT') return null; throw notReadOf(e); }   // B-54e3 (主开发 r16411): nor a log that does not open\n", 'catch { return null; }\n', 'a log that does not open holds nothing'), 'find-shut-is-none'));
  ok(so.refused >= 1 && so.shut === 'ECHANGED' && so.open === 'm000010' && so.absent === 'none', `⑰ (a) r16411: a log that does not open is «not read» by name (${so.shut}); one that is not there holds nothing (${so.absent})`, so);
  ok(sor.refused >= 1 && sor.shut === 'none', `RED CONTROL (the release): a log that does not open answers «no such record» (${sor.shut})`, sor);

  // (b) THE 64-BYTE PROBE (r7390 (8)): a log CUT AND GROWN BACK ON ITS INODE between two windows of a trim's walk — the walk reaches
  // the size it set out with, the inode and the size pass; only the probe sees that the bytes it set out to carry are gone
  const regrown = async (Smod) => {
    const box = { done: false, planted: null };
    box.o = open({ rewritePause: async ({ phase, pos }) => {
      if (box.done || phase !== 'rewrite' || !(pos > 0)) return;
      box.done = true;
      const f = logOf(box.o), n0 = fs.statSync(f).size, ino = fs.statSync(f).ino;
      fs.truncateSync(f, Math.floor(n0 / 2));   // THE PLANT: another writer cuts the log back on its inode…
      let add = ''; for (let i = 0; Buffer.byteLength(add) < n0 - Math.floor(n0 / 2) + 300; i++) add += JSON.stringify(rec(950000 + i, T - 3 * DAY)) + '\n';
      fs.appendFileSync(f, add);   // …and grows it back past where the walk set out to stop
      box.planted = { ino: fs.statSync(f).ino === ino, bytes: fs.readFileSync(f) };
    } }, Smod);
    const o = box.o; await fill(o, 6200, T);
    const r = await o.st.trimAsync(A, C, {});
    const after = fs.readFileSync(logOf(o)); shut(o);
    return { fired: box.done, sameInode: box.planted && box.planted.ino, abandoned: !!(r && r.abandoned), why: (r && r.why) || null, stands: !!(box.planted && box.planted.bytes.equals(after)) };
  };
  const rg = await regrown(S);
  ok(rg.fired && rg.sameInode && rg.abandoned && rg.why === 'cut' && rg.stands, `⑰ (b) a log cut and grown back ON ITS INODE under the walk: the trim is ABANDONED («${rg.why}») by the 64-byte probe — the log stands as the other writer left it`, rg);
  const PROBE_LINE = SRC.split('\n').find((l) => l.startsWith('          if (PROBE) { const live = Buffer.alloc(PROBE);')) + '\n';
  const rgr = await regrown(MB.load('src/channel-store.js', anchored(SRC, PROBE_LINE, '', 'no 64-byte probe'), 'no-probe'));
  ok(rgr.fired && rgr.sameInode && !rgr.abandoned && !rgr.stands, `RED CONTROL (the probe line cut): the walk's mix of the old head and the regrown bytes is RENAMED over the log — every other check passed`, rgr);

  // (c) TWO TRIMS OF ONE CONVERSATION THAT OVERLAP (r7390 (1)): each keeps its OWN watch — an append in the first trim's gap (its
  // placed stall «renamed») is heard by the first trim, while the second trim's walk has begun (a FACT: its «rewrite» stall, held
  // until the append landed)
  const twoTrims = async (Smod) => {
    const vid = 'm-late-2', box = { fired: false };
    let walked = null, appended = null;
    const secondWalk = new Promise((r) => { walked = r; }), landed = new Promise((r) => { appended = r; });
    box.o = open({ rewritePause: async ({ phase }) => {
      if (phase === 'renamed' && !box.fired) {
        box.fired = true;
        box.premise = await Promise.race([secondWalk.then(() => 'walking'), box.p2.then(() => 'settled')]);
        await box.o.st.appendRecords(A, C, [{ ...rec(7777778, T), vendorId: vid }]);
        await box.o.st.appendSide(A, C, [{ k: 'rx', msg: vid, at: T + 1, form: 'delta', op: 'add', key: 'THUMBSUP', actor: { id: 'u1' }, src: 'event' }]);
        appended();
      } else if (phase === 'rewrite' && box.fired && !box.held) { box.held = true; walked(); await landed; }
    } }, Smod);
    const o = box.o; await fill(o, 6200, T);
    const p1 = o.st.trimAsync(A, C, {}); box.p2 = o.st.trimAsync(A, C, {});
    await Promise.all([p1, box.p2]);
    const kept = o.st.readSide(A, C, { msgs: new Set([vid]) }).length; shut(o);
    return { fired: box.fired, premise: box.premise || null, kept };
  };
  const tt = await twoTrims(S);
  ok(tt.fired && tt.premise === 'walking' && tt.kept === 1, `⑰ (c) two trims of one conversation that overlap: an append in the first trim's gap keeps its side line (${tt.kept}) — each trim hears it through its own watch`, tt);
  const OPEN = "    let watches = appendWatch.get(watchKey); if (!watches) appendWatch.set(watchKey, watches = new Set()); watches.add(watch);\n";
  const tr = await twoTrims(MB.load('src/channel-store.js', anchored(SRC, OPEN, "    const watches = new Set([watch]); appendWatch.set(watchKey, watches);\n", 'one slot a conversation (the second trim takes the first one\'s)'), 'one-watch-slot'));
  ok(tr.fired && tr.premise === 'walking' && tr.kept === 0, `RED CONTROL (one watch slot a conversation): the second trim took the slot — the first trim's side trim DROPPED that line (${tr.kept})`, tr);
}
console.log('⑱ r7287 (2) / r7288 / r7731: THE PREPEND ROAD\'s FIRST DEDUP READ OFF THE LOOP, its head read proven, its sets bounded by their WEIGHT, exact under writes and a removal');
{
  const WB = 256 * 1024;   // the store's DEDUP_WINDOW_BYTES: the set's first window starts at size − WB
  const base = open(); const recs = await fill(base, 9000, T);   // ~4 MB: past DEDUP_MAX, and the tail's first window lies past the head's
  const size0 = fs.statSync(logOf(base)).size;
  const copyOf = (Smod = S, opts = {}) => { const t = open(opts, Smod); fs.mkdirSync(path.dirname(logOf(t)), { recursive: true }); fs.copyFileSync(logOf(base), logOf(t)); return t; };   // a store with NO set, over the same bytes
  // THE PLANT's hook: every FileHandle read of one log passes fn(pos, len) — undefined: read as it is; {bytesRead}: answered so; a throw:
  // the read fails. `onClose`: each such handle's close, after it resolved.
  const hookReads = (file, fn, onClose = null) => {
    const O0 = fs.promises.open;
    fs.promises.open = async function (pth, ...x) {
      const fh = await O0.call(this, pth, ...x);
      if (path.resolve(String(pth)) !== path.resolve(file)) return fh;
      return new Proxy(fh, { get(t, k) {
        if (k === 'read') return async (buf, off, len, pos) => { const v = await fn(pos, len); if (v) return { bytesRead: v.bytesRead, buffer: buf }; return t.read(buf, off, len, pos); };
        if (k === 'close') return async () => { const r = await t.close(); if (onClose) onClose(); return r; };
        const v = t[k]; return typeof v === 'function' ? v.bind(t) : v;
      } });
    };
    return () => { fs.promises.open = O0; };
  };
  /** the bytes of one log read while f runs, on the loop or off it */
  const readOf = async (file, f) => { let n = 0; const off = hookReads(file, (pos, len) => { n += len; }), c = countSync(file); try { await f(); } finally { off(); n += c.done(); } return n; };
  const older = rec(700000, recs[0].at - 60e3);
  const occ = (o, id, conv = C) => fs.readFileSync(logOf(o, conv), 'utf8').split('\n').filter((l) => l.includes(`"vendorId":"${id}"`)).length;
  const census = (o) => { const r = o.st.dedupCensus(); const m = /(\d+) let go/.exec(r.unit), h = /(\d+) the poll's/.exec(r.unit); return { sets: r.count, letGo: m ? Number(m[1]) : null, hot: h ? Number(h[1]) : null, bytes: r.bytes }; };

  // (a) a prepend on a conversation with NO set builds it off the loop
  const firstRead = async (Smod) => {
    const t = copyOf(Smod); const c = countSync(logOf(t));
    const w = await t.st.prependRecordsAsync(A, C, [older, { ...recs[8999] }]);
    const bytes = c.done(); shut(t);
    return { bytes, appended: w.appended, duplicates: w.duplicates };
  };
  const fa = await firstRead(S);
  ok(fa.bytes === 0 && fa.appended === 1 && fa.duplicates === 1, `⑱ (a) a prepend on a conversation with NO set builds it OFF THE LOOP — no synchronous read of its log (${fa.bytes} bytes); the newest record's copy judged a duplicate by that set`, fa);
  const READ1 = "          const r = await readTailSettled(adapterId, convId, { limit: DEDUP_MAX, raw: true, pick: asKnown, maxBytes: dedupReadBytes, windowBytes: DEDUP_WINDOW_BYTES });\n";
  const ra = await firstRead(MB.load('src/channel-store.js', anchored(SRC, READ1, "          const r = { records: readTail(adapterId, convId, { limit: DEDUP_MAX, strict: true }) };\n", 'the release\'s synchronous first read'), 'dedup-sync-first'));
  ok(ra.bytes > 0 && ra.duplicates === 1, `RED CONTROL (the release's first read): the set is built by a SYNCHRONOUS tail read on the loop — ${ra.bytes} bytes`, ra);

  // (b) two prepends at once build the set ONCE — the first build's read HELD until the second prepend has asked (a fact: its head
  // read's handle closed, then one turn), never a count of loop turns (r7731: one turn is enough — the second prepend asks for the set
  // in the microtasks after its head handle's close, and every microtask runs before the setImmediate that releases the hold)
  const twoAtOnce = async (Smod) => {
    const t = copyOf(Smod); let builds = 0, held = null, release = null, closes = 0, armed = false;
    const heldNow = new Promise((r) => { held = r; });
    const gate = new Promise((r) => { release = r; });
    const off = hookReads(logOf(t), async (pos) => { if (pos !== size0 - WB) return; builds++; if (builds === 1) { held(); await gate; } }, () => { if (armed && ++closes === 1) setImmediate(release); });
    let ws = null;
    try {
      const p1 = t.st.prependRecordsAsync(A, C, [rec(710000, recs[0].at - 120e3)]);
      await heldNow; armed = true;
      const p2 = t.st.prependRecordsAsync(A, C, [{ ...recs[8998] }]);
      ws = await Promise.all([p1, p2]);
    } finally { off(); }
    shut(t);
    return { builds, first: ws[0].appended, dup: ws[1].duplicates };
  };
  const tb = await twoAtOnce(S);
  ok(tb.builds === 1 && tb.first === 1 && tb.dup === 1, `⑱ (b) two prepends at once: the set is built ONCE (${tb.builds}) — the second awaits the first's build and judges by it`, tb);
  const FLIGHT = "    if (fl) return fl.p;\n";
  const rb = await twoAtOnce(MB.load('src/channel-store.js', anchored(SRC, FLIGHT, '', 'no single flight'), 'dedup-no-flight'));
  ok(rb.builds === 2, `RED CONTROL (no single flight): the same set built twice (${rb.builds})`, rb);

  // (c) a planted nought-byte HEAD read: abandoned «short», the log byte for byte
  const headNought = async (Smod) => {
    const t = copyOf(Smod); const before = fs.readFileSync(logOf(t)); let fired = false;
    const off = hookReads(logOf(t), (pos) => { if (!fired && pos === 0) { fired = true; return { bytesRead: 0 }; } });
    let w = null, err = null;
    try { w = await t.st.prependRecordsAsync(A, C, [older, { ...recs[0] }]); } catch (e) { err = e; } finally { off(); }
    const same = before.equals(fs.readFileSync(logOf(t))), copies = occ(t, recs[0].vendorId); shut(t);
    return { fired, same, copies, abandoned: !!(w && w.abandoned), why: (w && w.why) || null, threw: err ? (err.code || err.message) : null };
  };
  const hc = await headNought(S);
  ok(hc.fired && hc.same && hc.abandoned && hc.why === 'short' && !hc.threw && hc.copies === 1, `⑱ (c) the head read answered nought bytes: the prepend is ABANDONED «${hc.why}», the log byte for byte as before`, hc);
  // r7700 (the hand loops unit): the head read moved onto the counted reader — the anchor follows it
  const HEAD = "const want = Math.min((await fh.stat()).size, TAIL_BYTES); const b = Buffer.allocUnsafe(want); const got = await readExact(fh, b, 0, want, 0); if (got < want) throw logChanged();   /* r7700: the counted reader */ const t = b.toString('utf-8', 0, got); const cut = got === TAIL_BYTES ? t.lastIndexOf('\\n') : t.length; ";
  const RELHEAD = "const b = Buffer.allocUnsafe(TAIL_BYTES); const { bytesRead } = await fh.read(b, 0, b.length, 0); const t = b.toString('utf-8', 0, bytesRead); const cut = bytesRead === b.length ? t.lastIndexOf('\\n') : t.length; ";
  const rc = await headNought(MB.load('src/channel-store.js', anchored(UNBELTED, HEAD, RELHEAD, 'the release\'s head read'), 'dedup-head-release'));
  ok(rc.fired && !rc.same && rc.copies === 2 && !rc.abandoned, `RED CONTROL (the release's head read): judged against HALF a head (none) — the log's oldest record stored twice (${rc.copies})`, rc);

  // (d) r7731 MUST 2 (i): THE BOUND IS WHAT THE SETS WEIGH — 300 small conversations the poll wrote ALL keep their sets under the real
  // ceiling (a small conversation's set is never let go to keep a count); past a ceiling handed small (200 one-id sets' weight) the
  // least recently used go, and a set the poll touched again STAYS (a hit moves its set in the use order)
  const one = await (async () => { const t = open(); await t.st.appendRecords(A, 'w1', [rec(1, T)]); const b = t.st.dedupCensus().bytes; shut(t); return b; })();   // a one-id set's weight
  const manySmall = async (Smod, opts, touch) => {
    const t = open(opts, Smod);
    for (let i = 0; i < 300; i++) { await t.st.appendRecords(A, `b${i}`, [rec(800000 + i, T - 3600e3)], { poll: true }); if (touch && i === 150) await t.st.appendRecords(A, 'b0', [rec(800000, T - 3600e3)], { poll: true }); }
    const c1 = census(t);
    let again = null; const b0Read = await readOf(logOf(t, 'b0'), async () => { again = await t.st.appendRecords(A, 'b0', [rec(800000, T - 3600e3)]); });
    shut(t);
    return { ...c1, b0Read, dup: again.duplicates };
  };
  const dw = await manySmall(S, {}, false);
  ok(one === 608 && dw.sets === 300 && dw.letGo === 0 && dw.b0Read === 0 && dw.dup === 1, `⑱ (d) r7731 MUST 2 (i): 300 small conversations the poll wrote — ALL ${dw.sets} sets kept under the weight's ceiling (${dw.letGo} let go; ${dw.bytes} bytes): a small conversation's set is never let go to keep a count; the first one's next page reads nothing (${dw.b0Read} bytes)`, dw);
  const COUNTED = anchored(anchored(SRC, "    if (dedupWeight <= dedupCap) return;\n", "    if (dedup.size <= 256) return;\n", 'a bound that counts conversations'), "    while (dedupWeight > dedupCap) {\n", "    while (dedup.size > 256) {\n", 'a bound that counts conversations');
  const rdw = await manySmall(MB.load('src/channel-store.js', COUNTED, 'dedup-count-bound'), {}, false);
  ok(rdw.sets === 256 && rdw.letGo === 44 && rdw.b0Read > 0, `RED CONTROL (a bound that COUNTS conversations — the unit's first form): ${rdw.sets} kept, ${rdw.letGo} let go; the first one's next page reads its log again (${rdw.b0Read} bytes)`, rdw);
  const ds = await manySmall(S, { dedupSetsBytes: 200 * one }, true);
  ok(ds.sets === 200 && ds.letGo === 100 && ds.b0Read === 0 && ds.dup === 1, `⑱ (d) past a ceiling handed small (200 one-id sets' weight): ${ds.sets} kept, ${ds.letGo} let go, the least recently used first — the first conversation, touched again by the poll halfway, STAYS (its next page reads ${ds.b0Read} bytes)`, ds);
  const NOMOVE = anchored(SRC, "  function touchSet(key, s) { if (dedup.get(key) !== s) dedup.set(key, s); useSet(key); weighSet(key); fitSets(key); return s; }", "  function touchSet(key, s) { if (dedup.get(key) !== s) dedup.set(key, s); weighSet(key); fitSets(key); return s; }", 'a hit that does not move its set');
  const rds = await manySmall(MB.load('src/channel-store.js', NOMOVE, 'dedup-hit-no-move'), { dedupSetsBytes: 200 * one }, true);
  ok(rds.b0Read > 0, `RED CONTROL (a hit that does not move its set): the first conversation, touched again, is let go as the oldest — its next page reads its log again (${rds.b0Read} bytes)`, rds);
  // …and a set let go is built again by its next prepend: the REBUILT SET answers an id OUTSIDE the head window (the log's newest record)
  const rebuilt = async (Smod) => {
    const t = copyOf(Smod, { dedupSetsBytes: 1 });   // a ceiling of one byte: every set but the one in use is let go
    await t.st.prependRecordsAsync(A, C, [older]);   // C's set built off the loop
    await t.st.appendRecords(A, 'x1', [rec(990001, T)]);   // another set used: C's let go
    const c1 = census(t);
    const w = await t.st.prependRecordsAsync(A, C, [rec(700001, recs[0].at - 120e3), { ...recs[8999] }]);
    const out = { ...c1, appended: w.appended, duplicates: w.duplicates, copies: occ(t, recs[8999].vendorId) }; shut(t);
    return out;
  };
  const rb2 = await rebuilt(S);
  ok(rb2.letGo >= 1 && rb2.appended === 1 && rb2.duplicates === 1 && rb2.copies === 1, `⑱ (d) …a conversation whose set was let go (${rb2.letGo} let go) builds it again on its next prepend, and the REBUILT SET answers an id OUTSIDE the head window (the log's newest record): a duplicate, stored once (${rb2.copies})`, rb2);

  // (k) r7787 THE LET-GO IS CONSTANT WORK A VICTIM: 2 × LET_GO_CEIL sets (the twin's scale: 20 000), every one the poll's, past a ceiling of LET_GO_CEIL sets' weight — one more
  // conversation the poll writes costs a constant number of the let-go's steps (each key it looks at, each set it lets go: the store's
  // own count, never a time); RED (the cure's first form: the let-go walks the use order past every set the poll holds)
  const letGoWork = async (Smod) => {
    let steps = 0, counting = false;
    const t = open({ dedupSetsBytes: LET_GO_CEIL * one, dedupStep: () => { if (counting) steps++; } }, Smod);
    for (let i = 0; i < 2 * LET_GO_CEIL; i++) await t.st.appendRecords(A, `k${i}`, [rec(860000 + i, T - 3600e3)], { poll: true });
    const c1 = census(t);
    counting = true; await t.st.appendRecords(A, 'k-last', [rec(890000, T - 3600e3)], { poll: true }); counting = false;
    const c2 = census(t); shut(t);
    return { steps, kept: c1.sets, letGo: c1.letGo, hot: c1.hot, after: c2.sets };
  };
  const lw = await letGoWork(S);
  ok(lw.kept === LET_GO_CEIL && lw.letGo === LET_GO_CEIL && lw.hot === LET_GO_CEIL && lw.after === LET_GO_CEIL && lw.steps > 0 && lw.steps <= 8, `⑱ (k) r7787: ${spaced(2 * LET_GO_CEIL)} sets, every one the poll's, past a ceiling of ${spaced(LET_GO_CEIL)} sets' weight (${lw.kept} kept, ${lw.letGo} let go): one more conversation the poll writes costs ${lw.steps} let-go steps — constant, whatever the number kept`, lw);
  const VICTIM = "      const victim = firstOf(coldOrder, keep) ?? firstOf(hotOrder, keep);   // r7787: the walk's least recently used, else the poll's — at most two looks an order\n";
  const WALKED = "      let victim; for (const k of dedup.keys()) { if (dedupStep) dedupStep('look'); if (k !== keep && !hotOrder.has(k)) { victim = k; break; } } if (victim === undefined) for (const k of dedup.keys()) { if (dedupStep) dedupStep('look'); if (k !== keep) { victim = k; break; } }   // RED: the cure's first form, the walk\n";
  const lr = await letGoWork(MB.load('src/channel-store.js', anchored(SRC, VICTIM, WALKED, 'the walk past every set the poll holds'), 'dedup-walk'));
  ok(lr.steps > LET_GO_CEIL / 2, `RED CONTROL (the cure's first form: the let-go walks the use order past every set the poll holds): ${lr.steps} steps for that one append (more than half the ${spaced(LET_GO_CEIL)} kept)`, lr);
  // (e) a FAILED first read caches nothing: the prepend says it; the next one builds the set and judges exactly
  const failedFirst = async (Smod) => {
    const t = copyOf(Smod); let fired = false;
    const off = hookReads(logOf(t), (pos) => { if (!fired && pos === size0 - WB) { fired = true; throw Object.assign(new Error('a planted read failure'), { code: 'EIO' }); } });
    let err = null;
    try { await t.st.prependRecordsAsync(A, C, [older, { ...recs[0] }]); } catch (e) { err = e; } finally { off(); }
    const setsAfter = census(t).sets;
    const w2 = await t.st.prependRecordsAsync(A, C, [{ ...recs[8999] }]);
    const out = { fired, threw: err ? (err.code || err.message) : null, setsAfter, duplicates: w2.duplicates, copies: occ(t, recs[8999].vendorId) }; shut(t);
    return out;
  };
  const fe = await failedFirst(S);
  ok(fe.fired && fe.threw === 'EIO' && fe.setsAfter === 0 && fe.duplicates === 1 && fe.copies === 1, `⑱ (e) a failed first read is SAID (${fe.threw}) and caches nothing (${fe.setsAfter} sets); the next prepend builds the set and answers its duplicate exactly`, fe);
  const re = await failedFirst(MB.load('src/channel-store.js', anchored(UNBELTED, READ1, READ1.replace('const r = ', 'let r; try { r = ').replace('\n', ' } catch { r = { records: [] }; }\n'), 'an empty set cached on a failure'), 'dedup-empty-cached'));
  ok(re.fired && !re.threw && re.copies === 2, `RED CONTROL (an empty set cached on a failure): the newest record's copy stored twice (${re.copies})`, re);

  // THE HOLD of the next legs: a dedup build's pass is a handle on the log whose FIRST read is one of the set's own windows, past offset 0 (the
  // head read starts at 0; the rewrite's first read is its probe); the FIRST pass is held at its second read (a fact: its first window
  // was read) until released; every pass is counted (a build that reads again makes a second one)
  const holdPass = (t) => {
    let passes = 0, holding = false, held = null, release = null;
    const heldNow = new Promise((r) => { held = r; }), gate = new Promise((r) => { release = r; });
    const file = path.resolve(logOf(t)), O0 = fs.promises.open;
    fs.promises.open = async function (pth, ...x) {
      const fh = await O0.call(this, pth, ...x);
      if (path.resolve(String(pth)) !== file) return fh;
      let reads = 0, pass = false;
      return new Proxy(fh, { get(tt, k) {
        if (k === 'read') return async (buf, o, len, pos) => {
          const nth = reads++;
          if (nth === 0 && pos > 0 && len === WB) { pass = true; passes++; } else if (pass && nth === 1 && passes === 1 && !holding) { holding = true; held(); await gate; }
          return tt.read(buf, o, len, pos);
        };
        const v = tt[k]; return typeof v === 'function' ? v.bind(tt) : v;
      } });
    };
    return { heldNow, release: () => release(), off: () => { fs.promises.open = O0; }, passes: () => passes };
  };
  // (f) (g) r7731 (a) EXACT UNDER WRITES (since B-54e3 every writer's set is made off the loop, inside its log's line): an append stands in
  // its line, its set made; while its file is being opened the bound lets that set go and an older page begins to make it again; between
  // that build's two windows the append's bytes land — whole (g), or its first line alone and it throws (f: a planted write failure). The
  // build READS AGAIN, and its set holds what landed: offered again a duplicate, stored once
  const underAppend = async (Smod, fails) => {
    const t = copyOf(Smod, { dedupSetsBytes: 1 }), landed = rec(720001, T + 60e3), lost = rec(720002, T + 61e3), out = {};
    await t.st.appendRecords(A, C, [{ ...recs[8999] }]);   // its set is made (a copy: nothing written)
    const h = holdPass(t), O1 = fs.promises.open, own = path.resolve(logOf(t)); let n = 0, opening = null, go = null;
    const atOpen = new Promise((r) => { opening = r; }), opened = new Promise((r) => { go = r; });
    // B-574d: an append writes through its own handle, off the loop — held here before it is open
    fs.promises.open = async function (pth, flags, ...x) {
      if (path.resolve(String(pth)) !== own || !/^a/.test(String(flags))) return O1.call(this, pth, flags, ...x);
      opening(); await opened;
      const fh = await O1.call(this, pth, flags, ...x); if (!fails) return fh;
      const w0 = fh.write.bind(fh);
      fh.write = async (buf, o, len, ...y) => { if (n++ > 0) throw Object.assign(new Error('a planted write failure'), { code: 'EIO' }); const nl = buf.indexOf(10, o); return w0(buf, o, nl >= o ? nl - o + 1 : len, ...y); };
      return fh;
    };
    try {
      const p0 = t.st.appendRecords(A, C, fails ? [landed, lost] : [landed]).then(() => null, (e) => (e && e.code) || String(e));
      await atOpen; await t.st.appendRecords(A, 'x1', [rec(990001, T)]);   // another conversation's set used: C's let go
      const p = t.st.prependRecordsAsync(A, C, [older]); await h.heldNow;
      go(); out.threw = await p0; fs.promises.open = O1; h.release(); await p;
    } finally { h.off(); }
    out.passes = h.passes(); out.dup = (await t.st.appendRecords(A, C, [landed])).duplicates; out.copies = occ(t, landed.vendorId); out.lostCopies = occ(t, lost.vendorId); shut(t);
    return out;
  };
  const ff = await underAppend(S, true);
  ok(ff.threw === 'EIO' && ff.passes === 2 && ff.dup === 1 && ff.copies === 1 && ff.lostCopies === 0, `⑱ (f) r7731 (a) a failed append that LANDED A PREFIX between the two windows of a held build: the build READ AGAIN (${ff.passes} passes) — the landed id offered again is a duplicate, stored once (${ff.copies})`, ff);
  const gs = await underAppend(S, false);
  ok(gs.threw === null && gs.passes === 2 && gs.dup === 1 && gs.copies === 1, `⑱ (g) r7731 (a) a successful append there: read again too (${gs.passes} passes), its id a duplicate, stored once`, gs);
  const RE = "          if (r.stale || b.written) continue;   // a rewrite renamed under the read, or a write landed: read again\n";
  const BLIND = MB.load('src/channel-store.js', anchored(SRC, RE, "          if (r.stale) continue;\n", 'a build blind to a write under it'), 'dedup-blind-write');
  const rf = await underAppend(BLIND, true), rg = await underAppend(BLIND, false);
  ok(rf.passes === 1 && rf.copies === 2 && rg.passes === 1 && rg.copies === 2, `RED CONTROL (a build blind to a write under it): it keeps its first read (${rf.passes} and ${rg.passes} pass) — the landed id stored TWICE (${rf.copies}, ${rg.copies})`, { rf, rg });
  // (h) r7731 MUST 1: AN ACCOUNT REMOVED UNDER A HELD BUILD — the removal is a write to every log of the account for a build in flight,
  // and nothing is kept for an account removed since the build began; the account added back under its id, an id its REMOVED log held
  // offered: STORED ONCE (never judged a duplicate of a log that is gone)
  const removedUnder = async (Smod) => {
    const t = copyOf(Smod), h = holdPass(t);
    let pw = null, perr = null;
    // the reviewer's order (r7731 MUST 1's scene): the build's last read and its keep end BEFORE the purge's folder removal — that
    // removal (fs.promises.rm) is held until the prepend, and its build, has ended (a fact), then let go
    const RM0 = fs.promises.rm; let rmGo = null; const rmHeld = new Promise((r) => { rmGo = r; });
    fs.promises.rm = async function (...x) { await rmHeld; return RM0.apply(this, x); };
    try {
      const p = t.st.prependRecordsAsync(A, C, [older]).then((x) => { pw = x; }, (e) => { perr = e; });
      await h.heldNow;
      const purge = t.st.purgeAccount(A);   // THE REMOVAL under the held build: its marks set synchronously, its folder after
      h.release(); await p; rmGo(); await purge;
    } finally { h.off(); fs.promises.rm = RM0; }
    await t.st.adapters.update((a) => { a.adapters.push({ id: A, kind: 'slack', label: 'A', enabled: true }); });   // THE ACCOUNT BACK under its id
    await t.st.joinedOf(A);
    const back = { ...recs[8999] };
    const w = await t.st.appendRecords(A, C, [back]);
    const out = { prepend: perr ? (perr.code || perr.message) : pw ? (pw.why || (pw.gone ? 'gone' : `appended ${pw.appended}`)) : null, appended: w.appended, duplicates: w.duplicates, gone: !!w.gone, copies: fs.existsSync(logOf(t)) ? occ(t, back.vendorId) : 0 };
    shut(t);
    return out;
  };
  const hr = await removedUnder(S);
  ok(hr.appended === 1 && hr.duplicates === 0 && hr.copies === 1, `⑱ (h) r7731 MUST 1: the account REMOVED under a held build, then added back under its id — an id its removed log held is STORED ONCE (the build kept nothing; the prepend: «${hr.prepend}»)`, hr);
  const GONE = "          if (goneAccounts.has(adapterId) || (purgeSeq.get(adapterId) || 0) !== ep) throw logChanged();   // r7731 MUST 1: removed since the build began — nothing kept for it\n";
  const PURGEW = "    for (const [k, b] of dedupBuilds) if (String(k).startsWith(pre)) b.written++;\n";
  const rh = await removedUnder(MB.load('src/channel-store.js', anchored(anchored(SRC, GONE, '', 'the build blind to a removal'), PURGEW, '', 'the removal no write'), 'dedup-blind-removal'));
  ok(rh.appended === 0 && rh.duplicates === 1, `RED CONTROL (the unit before this cure: the build blind to the removal): the removed log's ids KEPT under the account's id — the re-added account's message judged a duplicate and NEVER STORED (${rh.copies} copies)`, rh);
  // (i) r7731 MUST 2 — THE WALK LETS GO NONE OF THE POLL's SETS: 40 conversations the poll holds, then a walk of older pages over 100
  // other conversations (their logs on disk) under a ceiling of 50 one-id sets' weight — the walk's sets go among themselves; every
  // conversation the poll holds keeps its set (its next page reads nothing)
  const walkVsPoll = async (Smod) => {
    const t = open({ dedupSetsBytes: 50 * one }, Smod);
    for (let i = 0; i < 40; i++) await t.st.appendRecords(A, `p${i}`, [rec(810000 + i, T - 3600e3)], { poll: true });   // the POLL's own ingest marks its sets
    for (let i = 0; i < 100; i++) { const f = logOf(t, `w${i}`); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(rec(820000 + i, T - 3600e3)) + '\n'); }
    for (let i = 0; i < 100; i++) await t.st.prependRecordsAsync(A, `w${i}`, [rec(830000 + i, T - 7200e3)]);
    const c = census(t); let pollRead = 0;
    for (let i = 0; i < 40; i++) pollRead += await readOf(logOf(t, `p${i}`), () => t.st.appendRecords(A, `p${i}`, [rec(810000 + i, T - 3600e3)], { poll: true }));
    shut(t);
    return { ...c, pollRead };
  };
  const wp = await walkVsPoll(S);
  ok(wp.hot === 40 && wp.letGo > 0 && wp.bytes <= 50 * one && wp.pollRead === 0, `⑱ (i) r7731 MUST 2: a walk of older pages over 100 conversations under a small ceiling let go ${wp.letGo} sets — NONE of the ${wp.hot} the poll holds (their next pages read ${wp.pollRead} bytes); the sets weigh ${wp.bytes} bytes, within the ceiling`, wp);
  const ONEORDER = "  function markHot(key) { if (hotOrder.has(key)) return; coldOrder.delete(key); hotOrder.set(key, true); }   // a mark, never a move: the use order moves at a use (useSet)\n";
  const rw = await walkVsPoll(MB.load('src/channel-store.js', anchored(SRC, ONEORDER, '  function markHot(key) { }\n', 'one use order for the walk and the poll'), 'dedup-one-order'));
  ok(rw.pollRead > 0, `RED CONTROL (one use order for the walk and the poll): the walk lets go the poll's sets — their next pages read their logs again (${rw.pollRead} bytes)`, rw);
  // (j) r7731 MUST 2 (iii): A PAGE THAT BRINGS NOTHING TO JUDGE ASKS NO SET — none, or no record with an id: nothing read
  const nothingPage = async (Smod) => {
    const t = copyOf(Smod); let appended = 0;
    const bytes = await readOf(logOf(t), async () => { for (const page of [[], [{ text: 'no id' }]]) appended += (await t.st.appendRecords(A, C, page)).appended; });
    const out = { bytes, sets: census(t).sets, appended }; shut(t);
    return out;
  };
  const np = await nothingPage(S);
  ok(np.bytes === 0 && np.sets === 0 && np.appended === 0, `⑱ (j) r7731 MUST 2 (iii): a page that brings nothing to judge (none, or no record with an id) asks NO set — ${np.bytes} bytes read, no set built`, np);
  const EMPTY = "    if (!list.some((r) => r && r.vendorId)) return { appended: 0, duplicates: 0, lastAt: null, lastText: null, healed: false, freshAt: [], fresh: [], widened: [] };\n";
  const rn = await nothingPage(MB.load('src/channel-store.js', anchored(SRC, EMPTY, '', 'the set asked for an empty page'), 'dedup-empty-page'));
  ok(rn.bytes > 0 && rn.sets === 1, `RED CONTROL (the set asked for an empty page — the release's road): the whole tail read for nothing (${rn.bytes} bytes)`, rn);
  shut(base);
}
// ═══ ⑲ ONE MESSAGE IS ONE LINE WHATEVER ROAD BROUGHT IT (r12547 F3, 主开发 r12550) ═══
// An older page (prependRecordsAsync) is judged fresh at one moment and renamed in later. The same id stored meanwhile by another road
// stood on TWO lines for good. Each window by a gate of the leg's own, never a clock: (a) BEFORE the rewrite's start — the page's own
// open of its log ('a', right after its judging) is the gate: the other road's append is asked there, and stands in the conversation's
// line behind that open and before the rewrite's start (B-574d: a write waits its turn, it is awaited after the page); (b) AFTER it — the
// store's placed stall in the page's first window; (c) TWO
// PAGES IN FLIGHT with one id — the first held in its stall, the second judged, its own 'a' open releases the first.
console.log('⑲ r12547 F3: an older page judged fresh and landed later, the same id stored meanwhile by another road — one line, whatever the window');
{
  const linesOf = (o, id) => fs.readFileSync(logOf(o), 'utf8').split('\n').filter((l) => l.includes(`"vendorId":"${id}"`));
  const turns = async (f, max = 20000) => { for (let i = 0; i < max; i++) { if (f()) return true; await new Promise((z) => setImmediate(z)); } return false; };
  const byOpen = (file, fn) => { const O0 = fs.promises.open; fs.promises.open = async function (p, flags, ...a) { if (String(p) === file && flags === 'a') fn(); return O0.call(this, p, flags, ...a); }; return () => { fs.promises.open = O0; }; };
  // (a) before the rewrite's start: the id lands in the OLD log; the page leaves it out
  const before = async (Smod) => {
    const o = open({}, Smod), recs = await fill(o, 40, T);
    const X = rec(800001, recs[0].at - 3600e3), Y = rec(800002, recs[0].at - 7200e3);
    let placed = false, other = null;
    const off = byOpen(logOf(o), () => { if (!placed) { placed = true; other = o.st.appendRecords(A, C, [{ ...X, text: 'the same message by another road' }]); } });
    let w; try { w = await o.st.prependRecordsAsync(A, C, [X, Y]); } finally { off(); await other; }
    const out = { placed, x: linesOf(o, X.vendorId).length, y: linesOf(o, Y.vendorId).length, appended: w.appended, duplicates: w.duplicates };
    shut(o); return out;
  };
  // (b) after the rewrite's start: the id lands in the TAIL; the short step leaves the tail's copy out (the page's ordered copy stands)
  const after = async (Smod) => {
    let o = null, armed = false, placed = false;
    const X = rec(800011, T - 400 * DAY), Y = rec(800012, T - 401 * DAY);
    o = open({ rewritePause: async ({ phase, window }) => { if (armed && !placed && phase === 'rewrite' && window === 1) { placed = true; await o.st.appendRecords(A, C, [{ ...X, text: 'the same message by another road' }]); } } }, Smod);
    await fill(o, 40, T); armed = true;
    const w = await o.st.prependRecordsAsync(A, C, [X, Y]);
    const xs = linesOf(o, X.vendorId), first = fs.readFileSync(logOf(o), 'utf8').split('\n').filter(Boolean).slice(0, 2).map((l) => JSON.parse(l).vendorId);
    const out = { placed, x: xs.length, pageCopy: xs.length === 1 && !xs[0].includes('by another road'), first, appended: w.appended, tailLeftOut: w.tailLeftOut || 0 };
    shut(o); return out;
  };
  // (c) two pages in flight with one id: the first lands it; the second leaves it out
  const pages = async (Smod) => {
    let o = null, armed = false, holding = false, release = null;
    const held = new Promise((z) => { release = z; });
    const X = rec(800021, T - 500 * DAY);
    o = open({ rewritePause: async ({ phase, window }) => { if (armed && !holding && phase === 'rewrite' && window === 1) { holding = true; await held; } } }, Smod);
    await fill(o, 40, T); armed = true;
    const p1 = o.st.prependRecordsAsync(A, C, [X, rec(800022, T - 501 * DAY)]);
    const isHeld = await turns(() => holding);
    let gated = false;
    const off = byOpen(logOf(o), () => { if (!gated) { gated = true; release(); } });   // the second page judged: its own open releases the first
    let w2;
    try { const p2 = o.st.prependRecordsAsync(A, C, [X, rec(800023, T - 502 * DAY)]); await p1; w2 = await p2; } finally { off(); release(); }
    const out = { held: isHeld && gated, x: linesOf(o, X.vendorId).length, duplicates2: w2.duplicates, appended2: w2.appended };
    shut(o); return out;
  };
  // (d) r12668, THE FIFTH WINDOW: AFTER the rename, before the page resumes — the new file's close (right after the rename, the door's first
  // await) is the gate: the same id appended there is judged against a set that holds the page already
  const fifth = async (Smod) => {
    const o = open({}, Smod); await fill(o, 40, T);
    const X = rec(800031, T - 600 * DAY), Y = rec(800032, T - 601 * DAY);
    let placed = false, other = null;
    const O0 = fs.promises.open, tmpOf = logOf(o) + '.tmp-';
    fs.promises.open = async function (p, flags, ...a) { const h = await O0.call(this, p, flags, ...a); if (flags === 'wx' && String(p).startsWith(tmpOf)) { const c0 = h.close.bind(h); h.close = () => { if (!placed) { placed = true; other = o.st.appendRecords(A, C, [{ ...X, text: 'the same message by another road' }]); } return c0(); }; } return h; };
    let w; try { w = await o.st.prependRecordsAsync(A, C, [X, Y]); } finally { fs.promises.open = O0; await other; }
    const out = { placed, x: linesOf(o, X.vendorId).length, appended: w.appended };
    shut(o); return out;
  };
  // (e) r12668: an append WRITTEN WHOLE whose close threw, while a page holding its id is in flight — marked: the page leaves it out
  const closeThrew = async (Smod) => {
    const o = open({}, Smod), recs = await fill(o, 40, T);
    const X = rec(800041, recs[0].at - 3600e3), Y = rec(800042, recs[0].at - 7200e3);
    let placed = false, threw = null, other = null, once = false;
    // (the append writes through a handle of its own, B-574d: ITS close is the one that throws, after the real one)
    const O1 = fs.promises.open; fs.promises.open = async function (p, flags, ...a) { const h = await O1.call(this, p, flags, ...a); if (String(p) === logOf(o) && flags === 'a+' && placed && !once) { once = true; const c0 = h.close.bind(h); h.close = async () => { await c0(); throw Object.assign(new Error('EIO: a stand-in close'), { code: 'EIO' }); }; } return h; };
    const off = byOpen(logOf(o), () => { if (!placed) { placed = true; other = o.st.appendRecords(A, C, [{ ...X, text: 'the same message by another road' }]).then(() => null, (e) => { threw = e && e.code; }); } });
    let w; try { w = await o.st.prependRecordsAsync(A, C, [X, Y]); } finally { off(); fs.promises.open = O1; await other; }
    const out = { placed, threw, x: linesOf(o, X.vendorId).length, duplicates: w.duplicates };
    shut(o); return out;
  };
  const a = await before(S);
  ok(a.placed && a.x === 1 && a.y === 1 && a.appended === 1 && a.duplicates === 1, `⑲ (a) the same id stored BEFORE the page's rewrite began (the page's own open the gate: ${a.placed}): ${a.x} line of it, the page's other record ${a.y}; the page wrote ${a.appended}, its stored one counted a duplicate (${a.duplicates})`, a);
  const b = await after(S);
  ok(b.placed && b.x === 1 && b.pageCopy && b.first[0] === 'm800012' && b.first[1] === 'm800011' && b.appended === 2 && b.tailLeftOut === 1, `⑲ (b) the same id stored AFTER the page's rewrite began (the placed stall in its first window: ${b.placed}): ${b.x} line of it — the page's, in its ordered place (${JSON.stringify(b.first)}); the tail's copy left out (${b.tailLeftOut})`, b);
  const c = await pages(S);
  ok(c.held && c.x === 1 && c.duplicates2 >= 1, `⑲ (c) two pages in flight with one id (the first held, the second judged, its own open the gate: ${c.held}): ${c.x} line of it; the second counts it a duplicate (${c.duplicates2})`, c);
  const NOPAGE = MB.load('src/channel-store.js', anchored(UNBELTED, '      const page = fresh.filter((x) => !flight.collided.has(String(x.vendorId))).sort(cmpRecord);', '      const page = fresh.slice().sort(cmpRecord);', 'the page writes what another road stored'), 'f3-page');
  const ar = await before(NOPAGE), cr = await pages(NOPAGE);
  ok(ar.placed && ar.x === 2 && cr.held && cr.x === 2, `RED CONTROL (the page writes what another road stored — the release's): the id stands on two lines (before the start: ${ar.x}; two pages: ${cr.x}) — (a) and (c) above are red on it`, { ar, cr });
  const d = await fifth(S);
  ok(d.placed && d.x === 1 && d.appended === 2, `⑲ (d) r12668, the fifth window — the same id appended AFTER the page's rename, before it resumed (the new file's close the gate: ${d.placed}): ${d.x} line of it (the set learned the page in the rename's own turn)`, d);
  const e5 = await closeThrew(S);
  ok(e5.placed && e5.threw === 'EIO' && e5.x === 1, `⑲ (e) r12668 — an append written whole whose close threw (${e5.threw}), a page holding its id in flight: ${e5.x} line of it (the append marked the page)`, e5);
  const LATE = MB.load('src/channel-store.js', anchored(SRC, '    }, { dropTail: (id) => writtenIds.has(id), onRenamed: learnPage });', '    }, { dropTail: (id) => writtenIds.has(id) });', 'the page learned after the awaits that follow its rename'), 'f3-late-learn');
  const dr = await fifth(LATE);
  ok(dr.placed && dr.x === 2, `RED CONTROL (the set learns the page after the awaits that follow its rename — F3 as taken): the id stands on two lines (${dr.x}) — (d) above is red on it`, dr);
  const NOMARK = MB.load('src/channel-store.js', anchored(SRC, '      if (e && e.written) markCollided(adapterId, convId, fresh);   // r12668: written whole, its close threw\n', '', 'no mark of an append whose close threw'), 'f3-close-threw');
  const er = await closeThrew(NOMARK);
  ok(er.placed && er.threw === 'EIO' && er.x === 2, `RED CONTROL (an append whose close threw left unmarked — F3 as taken): the id stands on two lines (${er.x}) — (e) above is red on it`, er);
  const NOTAIL = MB.load('src/channel-store.js', anchored(SRC, '    }, { dropTail: (id) => writtenIds.has(id), onRenamed: learnPage });', '    }, { onRenamed: learnPage });', 'the tail copied whole'), 'f3-tail');
  const br = await after(NOTAIL);
  ok(br.placed && br.x === 2, `RED CONTROL (the tail copied whole — the release's): the id stands on two lines (${br.x}) — (b) above is red on it`, br);
}
for (const r of copiesCensus(MB.files, MB.dir, REPO, { minCopies: 10, label: 'B-5ab4 unit 2a + 2b\'s cure + the chain\'s follow + its last ' })) ok(r.pass, r.name, r.pass ? undefined : r.detail);
report();
