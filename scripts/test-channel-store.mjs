#!/usr/bin/env node
// THE CHANNEL STORE (docs/design-communication-panel.zh.md §5 + §5.1; gate row
// `test-channel-store`).
//
// THE LEG THIS SUITE EXISTS FOR is §5.1's: TWO CONCURRENT PASSES, each
// advancing its OWN cursor, with a READ-MODIFY-WRITE copy as the negative
// control — because `writeJsonAtomic` is atomic at the filesystem layer only,
// and the read-modify-write AROUND it is not. Two adapter passes are
// overlapping BY DESIGN (single-flight is per ADAPTER), so a snapshot-compute-
// write-back shape loses whichever landed first. A clobbered ANCHOR advance
// makes the next pass SKIP messages rather than re-read them; a clobbered
// unread count is a silently wrong badge.
//
// Everything here runs against REAL files in a per-pid scratch dir (never a
// machine-global path — scripts/scratch.mjs mints the name from the ONE
// fixture convention in src/fixture-guard.js).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { scratch } from './scratch.mjs';
import { mutantCopies, copiesCensus, sweepLegacy } from './mutant-copy.mjs';
import { engineSource } from './channels-engine-src.mjs';   // lane dc-channels-seams: the engine + its three family files as one text
import { verdictOf, gateOf } from './lib/check.mjs';
import { judgeInChild } from './work-meter.mjs';   // 主开发 r9921: ⑫ (c) and its CONTROL (ii) count the store's work, never the clock
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? '\n    ' + e : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}

const S = require(path.join(REPO, 'src/channel-store.js'));
const ROOT = scratch('chanstore');
const cleanup = () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch {} };
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });
fs.rmSync(ROOT, { recursive: true, force: true });

// ── PATCHED-COPY HYGIENE ──────────────────────────────────────────────────
// ⑤b's (and r3's) negative controls load PRE-FIX copies of src/channel-store.js.
// They are written OUTSIDE the tree (scripts/mutant-copy.mjs: this process's
// scratch dir, `require` re-bound on line 1 to the real module's path, so its
// relative requires resolve as a sibling's) and ⑩ measures that while they
// exist. They used to be gitignored siblings, src/.channel-store.prefix-*.js —
// a SIGKILL stranded one, and every src/ scanner running beside this suite read
// a second channel-store. Each control still gets its OWN file (node caches
// modules by resolved path; two controls sharing a name would drive the FIRST
// patch twice) — the helper numbers every copy.
const MUTCS = mutantCopies('channel-store', REPO);
sweepLegacy(REPO, ['src'], /^\.channel-store\.prefix-(\d+)(?:-\d+)?\.js$/);   // what a pre-fix run stranded (dead PIDs only)

let seq = 0;
const mk = (name) => S.createChannelStore({ dir: path.join(ROOT, name || `s${++seq}`) });
const NOW = Date.now();
const rec = (conv, i, at) => ({ id: `a:${conv}:v${i}`, adapterId: 'a', convId: conv, vendorId: `v${i}`, at: at || NOW - (100 - i) * 1000, author: { id: 'u', name: 'U', isSelf: false, isBot: false }, text: `m${i}`, mentions: [], attachments: [], replyTo: null, threadKey: null, raw: {} });

// ── ① append-only log + dedup by vendorId (invariants 1 and 2) ──
{
  const st = mk('append');
  const w1 = await st.appendRecords('a', 'c', [rec('c', 1), rec('c', 2), rec('c', 3)]);
  ok(w1.appended === 3 && w1.duplicates === 0, 'a first batch appends everything');
  const w2 = await st.appendRecords('a', 'c', [rec('c', 2), rec('c', 3), rec('c', 4)]);
  ok(w2.appended === 1 && w2.duplicates === 2, 'A REPLAYED PAGE IS A NO-OP — Lark\'s anchor semantics guarantee one at every boundary');
  const lines = fs.readFileSync(st.logPath('a', 'c'), 'utf-8').trim().split('\n');
  ok(lines.length === 4 && verdictOf(lines.every((l) => JSON.parse(l).vendorId)), 'the log is NDJSON, one record per line (appending stays O(1))');
  const st2 = S.createChannelStore({ dir: st.dir });
  ok((await st2.appendRecords('a', 'c', [rec('c', 3)])).duplicates === 1, 'the dedup set REBUILDS from the log tail — a restart does not forget what it already has');
  st.close(); st2.close();
}

// ── ② reading a page ──
{
  const st = mk('read');
  await st.appendRecords('a', 'c', Array.from({ length: 20 }, (_, i) => rec('c', i)));
  const tail = st.readTail('a', 'c', { limit: 5 });
  ok(tail.length === 5 && tail[4].vendorId === 'v19' && tail[0].vendorId === 'v15', 'readTail returns the NEWEST n, oldest-first', tail.map((r) => r.vendorId).join(','));
  const before = st.readTail('a', 'c', { limit: 3, before: tail[0].at });
  ok(before.length === 3 && verdictOf(before.every((r) => r.at < tail[0].at)), '`before` pages strictly backwards (the window\'s upward scroll)');
  ok(st.readTail('a', 'nope', { limit: 5 }).length === 0, 'a conversation with no log reads as empty, never as a throw');
  ok(st.countSince('a', 'c', tail[2].at) === 2, 'countSince re-derives unread from the log and the read mark (invariant 7: a derived value is never only a stored one)');
  st.close();
}

// ── ③ retention: min(N, M days) with a 7-day FLOOR (invariant 5) ──
{
  const day = 86400e3;
  const st = mk('trim');
  const old = Array.from({ length: 5 }, (_, i) => rec('c', i, NOW - (200 - i) * day));
  const recent = Array.from({ length: 5 }, (_, i) => rec('c', 100 + i, NOW - (3 - i * 0.1) * day));
  await st.appendRecords('a', 'c', [...old, ...recent]);
  const t = st.trim('a', 'c');
  ok(t.removed === 5 && t.kept === 5, '200-day-old records are dropped at the 90-day bound', JSON.stringify(t));
  ok(verdictOf(st.readTail('a', 'c', { limit: 99 }).every((r) => r.at > NOW - 90 * day)), 'nothing older than the bound survives');

  const st2 = mk('trim-floor');
  await st2.appendRecords('a', 'c', Array.from({ length: 12 }, (_, i) => rec('c', i, NOW - (6 - i * 0.4) * day)));
  const t2 = st2.trim('a', 'c', { maxRecords: 3 });
  ok(t2.removed === 0 && t2.kept === 12, 'THE 7-DAY FLOOR beats the record count — the estimator is defined over the last 7 days, so nothing inside it is ever dropped', JSON.stringify(t2));
  const t3 = st2.trim('a', 'c', { maxRecords: 3, floorDays: 0 });
  ok(t3.kept === 3, 'NEGATIVE CONTROL: with the floor removed the same store trims to the record count (the floor is what held, not an inert parameter)', JSON.stringify(t3));
  ok(st2.trim('a', 'nothing-here').kept === 0, 'trimming a log that does not exist is a no-op');
  st.close(); st2.close();
}

// ── ④ §5.1 THE SERIALIZED INDEX OWNER — the leg this suite exists for ──
{
  const st = mk('concurrent');
  // Two passes, exactly as the scheduler runs them: they INTERLEAVE across
  // awaits (single-flight is per adapter, so Lark and Gmail overlap by design).
  const step = () => new Promise((r) => setTimeout(r, 1));
  async function passVia(update, adapterId, convId, anchor, unread) {
    const before = st.index.snapshot();          // a snapshot read is NOT a lock
    await step();
    await update(adapterId, convId, anchor, unread, before);
  }
  const viaDoor = (adapterId, convId, anchor, unread) => st.index.update(() => {
    const e = st.index.entry(adapterId, convId);
    e.anchor = anchor; e.unread = unread;
  });
  await Promise.all([
    passVia(viaDoor, 'lark', 'c1', 'lark-9', 4),
    passVia(viaDoor, 'gmail', 'c2', 'gmail-7', 2),
  ]);
  const ix = st.index.snapshot().conversations;
  ok(ix['lark/c1'].anchor === 'lark-9' && ix['gmail/c2'].anchor === 'gmail-7', 'TWO CONCURRENT PASSES EACH ADVANCE THEIR OWN CURSOR', JSON.stringify(ix));
  ok(ix['lark/c1'].unread === 4 && ix['gmail/c2'].unread === 2, '…and neither loses the other\'s unread count');

  // NEGATIVE CONTROL: the read-modify-write shape around one atomic write.
  // Both passes read the SAME snapshot, mutate their own copy and write it
  // back — the second write erases the first. This is the exact shape
  // `index.update()` exists to make unreachable.
  const rmwDir = path.join(ROOT, 'rmw');
  fs.mkdirSync(rmwDir, { recursive: true });
  const rmwFile = path.join(rmwDir, 'index.json');
  fs.writeFileSync(rmwFile, JSON.stringify({ v: 1, conversations: {} }));
  const viaRmw = async (adapterId, convId, anchor, unread) => {
    const snap = JSON.parse(fs.readFileSync(rmwFile, 'utf-8'));   // READ
    await step();                                                  // …and the other pass runs here
    snap.conversations[`${adapterId}/${convId}`] = { anchor, unread }; // MODIFY
    S.writeJsonAtomic(rmwFile, snap);                              // WRITE (atomic at the fs layer only)
  };
  await Promise.all([
    viaRmw('lark', 'c1', 'lark-9', 4),
    viaRmw('gmail', 'c2', 'gmail-7', 2),
  ]);
  const lost = JSON.parse(fs.readFileSync(rmwFile, 'utf-8')).conversations;
  ok(Object.keys(lost).length === 1, 'NEGATIVE CONTROL: the read-modify-write copy LOSES one pass\'s advance entirely (a clobbered anchor makes the next pass SKIP messages)', JSON.stringify(lost));

  // The door also serializes: a throwing update must not break the chain.
  let after = null;
  await st.index.update(() => { throw new Error('boom'); }).catch(() => {});
  await st.index.update(() => { after = 'ran'; });
  ok(after === 'ran', 'a REJECTED update is handed to its own caller and leaves the chain usable for everyone behind it');
  st.close();
}

// ── ⑤ invariant 4's ORDER: the log is durable before the anchor moves ──
{
  const st = mk('order');
  // A pass that crashes AFTER the append but BEFORE the index update must cost
  // a re-read, never a skip.
  await st.appendRecords('a', 'c', [rec('c', 1), rec('c', 2)]);
  // (no index.update — simulate the crash)
  st.close();
  const re = S.createChannelStore({ dir: path.join(ROOT, 'order') });
  ok(re.readTail('a', 'c', { limit: 9 }).length === 2, 'the records are durable');
  ok((re.index.snapshot().conversations['a/c'] || {}).anchor == null, '…and the anchor did NOT move, so the next pass re-reads');
  ok((await re.appendRecords('a', 'c', [rec('c', 1), rec('c', 2)])).appended === 0, 'the re-read is absorbed by the dedup (invariant 2) — a crash costs a re-read, never a duplicate');
  re.close();
}

// ── ⑤b THE SET REMEMBERS ONLY WHAT IS DURABLE (r2, CRITICAL) ──
// One transient append failure used to make every record in the batch a
// PERMANENT duplicate: `rememberVendorId` ran inside the selection loop, so a
// throw from `appendFileSync` left the set claiming the log held records it
// never wrote. The next pass reported `appended:0, duplicates:N`, the engine
// read that as a complete pass and advanced the anchor PAST them. Silent,
// permanent message loss with no crash and no error.
{
  const st = mk('durable-dedup');
  const batch = [rec('c', 1), rec('c', 2), rec('c', 3)];
  const fp = st.logPath('a', 'c');
  fs.mkdirSync(fp, { recursive: true });   // a DIRECTORY where the log must be = EISDIR
  let threw = null;
  try { await st.appendRecords('a', 'c', batch); } catch (e) { threw = e; }
  ok(gateOf(threw) && verdictOf(/EISDIR|illegal operation|directory/i.test(String(threw.message || threw))),
    'a failed append THROWS rather than reporting success', String(threw && threw.message).slice(0, 80));
  fs.rmdirSync(fp);
  const w = await st.appendRecords('a', 'c', batch);
  ok(w.appended === 3 && w.duplicates === 0,
    'THE NEXT PASS STILL WRITES ALL THREE — the set remembers a vendorId only after its bytes are durable', JSON.stringify(w));
  ok(st.readTail('a', 'c', { limit: 9 }).length === 3, '…and they really are on disk');
  st.close();
  // r2's OWN shape (r4): the one throw that lands NOTHING and happens BEFORE
  // the write — a FILE where the adapter DIRECTORY must be makes `mkdir`
  // throw at the door — so ⑤i's invalidation, which only fires for a throw
  // INSIDE the write, never sees it. Only the ORDER protects this path.
  const st2 = mk('durable-dedup-door');
  const batch2 = [rec('d', 1), rec('d', 2), rec('d', 3)];
  const dp = path.dirname(st2.logPath('b', 'd'));
  fs.writeFileSync(dp, '');
  let threw2 = null;
  try { await st2.appendRecords('b', 'd', batch2); } catch (e) { threw2 = e; }
  ok(gateOf(threw2) && verdictOf(/^(EEXIST|ENOTDIR)$/.test(String(threw2.code))), 'a throw BEFORE the write (the adapter directory is a file) throws too, and lands nothing', String(threw2 && threw2.code));
  fs.unlinkSync(dp);
  const w2 = await st2.appendRecords('b', 'd', batch2);
  ok(w2.appended === 3 && w2.duplicates === 0, '…and the next pass still writes all three — the set claimed nothing, so there was nothing to forget', JSON.stringify(w2));
  st2.close();
}

// ⑤b NEGATIVE CONTROL — a patched copy of the REAL module with the remember
// moved back INSIDE the selection loop must lose the batch. (A patched copy,
// not a hand-written mock: the control has to be the shipped code minus one
// named property.) TWO ARMS SINCE r4, because two layers now guard a throw
// and each owes its own control: reverting r2's ORDER alone leaves ⑤i's
// invalidation standing, and that covers the zero-byte EISDIR throw too (it
// drops the polluted set with everything else) — so the r2-only arm must
// show the belt HOLDING on EISDIR and FAILING on r2's own shape (the throw
// BEFORE the write, which r4 structurally cannot see), and only reverting
// BOTH reproduces r1 on the EISDIR fixture. A control that reverts one layer
// and reproduces nothing is not evidence that the layer is inert.
// SINCE r5 a THIRD layer guards the same throws one step earlier: the strict
// dedup REBUILD refuses an unreadable log (both fixtures here — a directory
// where the log must be, a file where the adapter directory must be — make
// the rebuild's open/read fail, so with r5 standing the set is never built,
// nothing can be polluted, and neither arm below could reproduce anything).
// Both arms therefore run on bytes with r5 stripped as well, so they still
// isolate r2 and r4; r5 owes and has its OWN control (⑤j). It is stripped where
// the set is made (dedupSetAsync, 主开发 r16411): a failure of its read, the open's
// (ENOTDIR) or the read's own (EISDIR), is an empty log there.
{
  const shipped = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf-8');
  const MADE = 'const r = await readTailSettled(adapterId, convId, { limit: DEDUP_MAX, raw: true, pick: asKnown, maxBytes: dedupReadBytes, windowBytes: DEDUP_WINDOW_BYTES });';
  const src = editAnchor(shipped, MADE, `let r; try { ${MADE.replace('const r', 'r')} } catch { r = { records: [] }; }`, "src/channel-store.js");
  ok(src !== shipped && src.split('catch { r = { records: [] }; }').length === 2 && (src.match(/throw e/g) || []).length === (shipped.match(/throw e/g) || []).length,
    'NEGATIVE CONTROL setup: r5 (the strict rebuild) is stripped from both arms — it would otherwise refuse both fixtures before the set exists');
  const R2_ONLY = src
    .replace("      inBatch.add(r.vendorId);\n      fresh.push(r);",
             "      rememberVendorId(set, r.vendorId);\n      fresh.push(r);")
    .replace("    // DURABLE NOW — and only now may the set claim to hold them.\n    for (const r of fresh) rememberVendorId(set, r.vendorId);\n", "");
  const BOTH = R2_ONLY.replace("      dedup.delete(`${adapterId}/${convId}`);   // r4: the log is the only witness now\n", "");
  ok(R2_ONLY !== src && !/DURABLE NOW/.test(R2_ONLY) && gateOf(/inBatch/.test(src)) && BOTH !== R2_ONLY,
    'NEGATIVE CONTROL setup: both pre-fix spellings were reconstructed from the shipped bytes (a control that cannot be built proves nothing)');
  // one failed append of each shape, then the retry — on the SAME live store
  const drive = async (PS, name) => {
    const st = PS.createChannelStore({ dir: path.join(ROOT, name) });
    const batch = [rec('c', 1), rec('c', 2), rec('c', 3)];
    const fp = st.logPath('a', 'c');
    fs.mkdirSync(fp, { recursive: true });                 // EISDIR: a throw INSIDE the write, zero bytes
    try { await st.appendRecords('a', 'c', batch); } catch {}
    fs.rmdirSync(fp);
    const inside = await st.appendRecords('a', 'c', batch);
    const dp = path.dirname(st.logPath('b', 'd'));
    fs.writeFileSync(dp, '');                              // EEXIST: a throw BEFORE the write
    try { await st.appendRecords('b', 'd', batch); } catch {}
    fs.unlinkSync(dp);
    const before = await st.appendRecords('b', 'd', batch);
    const rows = st.readTail('a', 'c', { limit: 9 }).length + st.readTail('b', 'd', { limit: 9 }).length;
    st.close();
    return { inside, before, rows };
  };
  const arms = [['r2-only', R2_ONLY], ['both', BOTH]];
  for (const [arm, PRE] of arms) {
    const pf = MUTCS.write('src/channel-store.js', PRE, 'prefix');
    try {
      const r = await drive(require(pf), `durable-dedup-pre-${arm}`);
      if (arm === 'r2-only') {
        ok(r.inside.appended === 3 && r.inside.duplicates === 0,
          'NEGATIVE CONTROL (r2 order reverted, r4 kept, r5 stripped): on the zero-byte EISDIR throw the BELT holds — r4 drops the polluted set with everything else, so the retry still writes all three', JSON.stringify(r.inside));
        ok(r.before.appended === 0 && r.before.duplicates === 3,
          'NEGATIVE CONTROL (r2 order reverted, r4 kept, r5 stripped): on the throw BEFORE the write the whole batch becomes DUPLICATES — r2\'s own shape, which r4 structurally cannot see', JSON.stringify(r.before));
      } else {
        ok(r.inside.appended === 0 && r.inside.duplicates === 3 && r.before.appended === 0 && r.before.duplicates === 3,
          'NEGATIVE CONTROL (r2+r4 reverted, r5 stripped): the r1 copy reports the whole batch as DUPLICATES after one failed append of EITHER shape — the shape that advanced the anchor past nine real messages', JSON.stringify(r));
        ok(r.rows === 0, 'NEGATIVE CONTROL (r2+r4 reverted, r5 stripped): …and both logs are empty, for ever', String(r.rows));
      }
    } finally { /* MUTCS's scratch dir is removed at exit */ }
  }
}

// ── ⑤g A TRUNCATED FINAL LINE MAY NOT SWALLOW THE NEXT RECORD (r3) ──
// The other half of ⑤b. An append is not atomic — node's writeFileSync loops
// write(2) and throws AFTER earlier chunks landed, and a SIGKILL / OOM kill /
// power loss leaves the same bytes — so the log can end in HALF A LINE. ⑤b's
// fixture (a DIRECTORY where the log must be) is the ONE failure that writes
// ZERO bytes, which is why it could not see this: the re-offered batch was
// appended straight onto the fragment, its FIRST record became one
// unparseable line `readTail` skips, and the durable set (correctly, per ⑤b)
// remembered it — every later pass reported it as a duplicate. One message,
// silently, for ever.
{
  const st = mk('partial-line');
  await st.appendRecords('a', 'c', [rec('c', 1), rec('c', 2), rec('c', 3)]);
  const fp = st.logPath('a', 'c');
  // the byte state an interrupted append leaves: a HALF line, no trailing \n
  fs.appendFileSync(fp, JSON.stringify(rec('c', 4)).slice(0, 40));
  ok(!fs.readFileSync(fp).subarray(-1).equals(Buffer.from('\n')), 'FIXTURE: the log ends in a partial line (the shape ⑤b\'s EISDIR fixture cannot produce)');
  const re = S.createChannelStore({ dir: st.dir });          // a restart: the set is rebuilt from the tail
  const w = await re.appendRecords('a', 'c', [rec('c', 4), rec('c', 5)]);
  ok(w.appended === 2 && w.healed === true, 'the re-offered batch appends BOTH records and SAYS it sealed the fragment first', JSON.stringify(w));
  const served = re.readTail('a', 'c', { limit: 99 }).map((r) => r.vendorId);
  ok(served.join(',') === 'v1,v2,v3,v4,v5', 'EVERY record is served — the fragment stayed as one unparseable line nobody parses, and swallowed nothing', served.join(','));
  const lines = fs.readFileSync(fp, 'utf-8').split('\n').filter(Boolean);
  ok(lines.length === 6 && lines.filter((l) => { try { JSON.parse(l); return false; } catch { return true; } }).length === 1,
    'on disk: five records plus exactly ONE sealed fragment', String(lines.length));
  ok((await re.appendRecords('a', 'c', [rec('c', 4), rec('c', 5)])).duplicates === 2, 'a later pass sees v4 as the duplicate it now really is');
  ok((await re.appendRecords('a', 'c', [rec('c', 6)])).healed === false, 'a healthy log is not "healed" (the flag is a fact, not a habit)');
  st.close(); re.close();
}

// ⑤g NEGATIVE CONTROL — the shipped module with the sealing writer swapped
// back for the r2 `appendFileSync` must lose v4 for ever.
{
  const src = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf-8');
  const PRE = editAnchor(src, "      healed = await appendLines(adapterId, fp, fresh.map((r) => JSON.stringify(r)).join('\\n') + '\\n', gone);",
                          "      healed = false; fs.appendFileSync(fp, fresh.map((r) => JSON.stringify(r)).join('\\n') + '\\n');", "src/channel-store.js");
  ok(PRE !== src, 'NEGATIVE CONTROL setup: the r2 writer was reconstructed from the shipped bytes');
  const pf = MUTCS.write('src/channel-store.js', PRE, 'prefix');
  try {
    const PS = require(pf);
    const st = PS.createChannelStore({ dir: path.join(ROOT, 'partial-line-pre') });
    await st.appendRecords('a', 'c', [rec('c', 1), rec('c', 2), rec('c', 3)]);
    const fp = st.logPath('a', 'c');
    fs.appendFileSync(fp, JSON.stringify(rec('c', 4)).slice(0, 40));
    const re = PS.createChannelStore({ dir: st.dir });
    const w = await re.appendRecords('a', 'c', [rec('c', 4), rec('c', 5)]);
    const served = re.readTail('a', 'c', { limit: 99 }).map((r) => r.vendorId);
    ok(w.appended === 2 && served.join(',') === 'v1,v2,v3,v5',
      'NEGATIVE CONTROL: the r2 writer reports v4 appended and cannot serve it — its bytes are glued to the fragment', served.join(','));
    ok((await re.appendRecords('a', 'c', [rec('c', 4)])).duplicates === 1, 'NEGATIVE CONTROL: …and every later pass calls it a duplicate: dropped for ever');
    st.close(); re.close();
  } finally { /* MUTCS's scratch dir is removed at exit */ }
}

// ── ⑤i A FAILED APPEND THAT STOPPED ON A RECORD BOUNDARY (r4) ──
// The half of ⑤g the seal cannot see. r2 left the dedup set untouched when
// the write threw ("remember only what is durable"), but the bytes that DID
// land are durable too, and the live set did not know it. The seal recovers
// a fragment that is UNPARSEABLE (mid-record); when the interrupted write
// stopped exactly after a record's `}` (sealed → a valid line) or after its
// `\n` (nothing to seal), the SAME process re-offered the batch, appended
// that record AGAIN, and the append-only log served it twice for ever —
// `unread` and paging carrying a phantom message no reader removes. A restart
// was already correct (the set is rebuilt from disk and `readTail` parses a
// final line without `\n`), which is what says the mechanism is the stale
// LIVE set, not the file. Driven through the REAL module with its handle's `write`
// landing a prefix and then throwing ENOSPC ONCE — the module's own named
// errno and the short-write shape the r3 header describes; ⑤g's hand-written
// fragment is the mid-record cut only, so it could not see either boundary.
const realHandleOpen = fs.promises.open;
/** The next write of the append's own handle on the log lands `landBytes` and throws (B-574d, r15481: the append writes
 *  through `fs.promises.open`'s handle, off the loop); every other open and write is the real one. */
function faultNextWrite(fpWanted, landBytes) {
  let armed = true;
  fs.promises.open = async function (fp, flags, ...rest) {
    const fh = await realHandleOpen.call(fs.promises, fp, flags, ...rest);
    if (!armed || String(fp) !== fpWanted || !/a/.test(String(flags))) return fh;
    const write = fh.write;
    fh.write = async function (buf, off, len, pos) {
      if (!armed) return write.call(fh, buf, off, len, pos);
      armed = false;
      if (landBytes > 0) await write.call(fh, buf, off, Math.min(landBytes, len), pos);
      const e = new Error('ENOSPC: no space left on device, write'); e.code = 'ENOSPC'; e.errno = -28; e.syscall = 'write';
      throw e;
    };
    return fh;
  };
}
const unfault = () => { fs.promises.open = realHandleOpen; };
const V4 = JSON.stringify(rec('c', 4));      // the record whose line the cut lands in
const MID = 40;                              // ⑤g's shape: inside the record
const CUTS = [['after v4\'s `\\n`', V4.length + 1], ['after v4\'s `}`', V4.length], ['mid-record (⑤g\'s shape)', MID]];
/** One store, one faulted append of [v4,v5], then the retry — on the same
 *  live store, or on a fresh one over the same directory (`restart`). */
async function boundaryRetry(PS, name, land, { restart = false } = {}) {
  const st = PS.createChannelStore({ dir: path.join(ROOT, name) });
  await st.appendRecords('a', 'c', [rec('c', 1), rec('c', 2), rec('c', 3)]);
  const fp = st.logPath('a', 'c');
  const sizeBefore = fs.statSync(fp).size;
  let threw = null;
  faultNextWrite(fp, land);
  try { await st.appendRecords('a', 'c', [rec('c', 4), rec('c', 5)]); } catch (e) { threw = e; } finally { unfault(); }
  const landed = fs.statSync(fp).size - sizeBefore;
  const use = restart ? PS.createChannelStore({ dir: st.dir }) : st;
  const retry = await use.appendRecords('a', 'c', [rec('c', 4), rec('c', 5)]);
  const served = use.readTail('a', 'c', { limit: 99 }).map((r) => r.vendorId);
  const lines = fs.readFileSync(fp, 'utf-8').split('\n').filter(Boolean);
  const out = {
    code: threw && threw.code, landed, retry, served: served.join(','), dup: served.length - new Set(served).size,
    unread: use.countSince('a', 'c', 0), lines: lines.length,
    unparseable: lines.filter((l) => { try { JSON.parse(l); return false; } catch { return true; } }).length,
  };
  st.close(); if (restart) use.close();
  return out;
}
{
  for (const [shape, land] of CUTS) {
    const mid = land === MID;
    const r = await boundaryRetry(S, `boundary-${land}`, land);
    ok(r.code === 'ENOSPC' && r.landed === land, `FIXTURE (cut ${shape}): the write landed exactly ${land} bytes and then threw ENOSPC (a positive control that the fault reached the module)`, JSON.stringify({ code: r.code, landed: r.landed }));
    ok(r.retry.appended === (mid ? 2 : 1) && r.retry.duplicates === (mid ? 0 : 1),
      mid ? `cut ${shape}: the same-process retry writes BOTH — the fragment is unparseable, so neither record landed`
          : `cut ${shape}: THE SAME-PROCESS RETRY WRITES ONLY v5 — the cached set was dropped at the throw and rebuilt from the log, which already holds v4`, JSON.stringify(r.retry));
    ok(r.served === 'v1,v2,v3,v4,v5' && r.dup === 0 && r.unread === 5, `cut ${shape}: five records served once each and unread counts five — no phantom row`, `${r.served} unread=${r.unread}`);
    ok(r.retry.healed === (land !== V4.length + 1) && r.unparseable === (mid ? 1 : 0) && r.lines === (mid ? 6 : 5),
      `cut ${shape}: ${mid ? 'the seal closed the fragment (one unparseable line stays)' : land === V4.length ? 'the seal closed the unterminated v4 line into a valid one' : 'nothing needed sealing'} — healed is a fact, not a habit`,
      JSON.stringify({ healed: r.retry.healed, lines: r.lines, unparseable: r.unparseable }));
    const rr = await boundaryRetry(S, `boundary-${land}-restart`, land, { restart: true });
    ok(rr.retry.appended === r.retry.appended && rr.retry.duplicates === r.retry.duplicates && rr.served === r.served && rr.unread === r.unread,
      `cut ${shape}: BYTE-IDENTICAL to a restart — the retry re-derives the set exactly as a fresh process does`, JSON.stringify(rr.retry));
  }
  ok(fs.promises.open === realHandleOpen, 'the fault harness restored fs.promises.open (nothing below runs against a patched fs)');
}

// ⑤i NEGATIVE CONTROL — the shipped module with the r4 invalidation removed
// (r3's bytes: the set is KEPT across the throw) must serve v4 twice on both
// boundary shapes, and ONLY in the process that threw — a restart over the
// same directory is correct, which pins the mechanism to the LIVE set; and
// it must be fine on the mid-record cut, which is why ⑤g never saw this.
{
  const src = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf-8');
  const PRE = editAnchor(src, "      dedup.delete(`${adapterId}/${convId}`);   // r4: the log is the only witness now\n", "", "src/channel-store.js");
  ok(PRE !== src, 'NEGATIVE CONTROL setup: the r3 spelling (the set kept across the throw) was reconstructed from the shipped bytes');
  const pf = MUTCS.write('src/channel-store.js', PRE, 'prefix');
  try {
    const PS = require(pf);
    for (const [shape, land] of CUTS) {
      const r = await boundaryRetry(PS, `boundary-pre-${land}`, land);
      const rr = await boundaryRetry(PS, `boundary-pre-${land}-restart`, land, { restart: true });
      if (land === MID) {
        ok(r.dup === 0 && rr.dup === 0 && r.served === 'v1,v2,v3,v4,v5',
          `NEGATIVE CONTROL (cut ${shape}): the r3 bytes are FINE on the one shape ⑤g drives — which is exactly why ⑤g could not see the boundary shapes`, r.served);
        continue;
      }
      ok(r.retry.appended === 2 && r.retry.duplicates === 0 && r.served === 'v1,v2,v3,v4,v4,v5' && r.dup === 1 && r.unread === 6,
        `NEGATIVE CONTROL (cut ${shape}): the r3 bytes append v4 AGAIN — six rows served for five records and unread counts a phantom, for ever`, `${r.served} unread=${r.unread}`);
      ok(rr.retry.appended === 1 && rr.retry.duplicates === 1 && rr.dup === 0 && rr.unread === 5,
        `NEGATIVE CONTROL (cut ${shape}): …while a RESTART over the same log is correct — the mechanism is the stale LIVE set, not the file`, JSON.stringify(rr.retry));
    }
  } finally { /* MUTCS's scratch dir is removed at exit */ }
  ok(fs.promises.open === realHandleOpen, 'the fault harness restored fs.promises.open after the control too');
}

// ── ⑤j A LOG THAT CANNOT BE READ IS NOT A LOG THAT HOLDS NOTHING (r5) ──
// The r4 class one layer over. The dedup REBUILD (the one reader whose answer
// writes bytes) derived its set from `readTail`, whose catches collapsed EVERY
// open/read error — EMFILE, EIO, EACCES — into an empty read; the empty set
// was CACHED, the next append wrote the whole re-offered batch as fresh, and a
// replayed boundary record landed twice for ever. The rebuild runs on every
// conversation's FIRST append after a boot, so this is the post-restart shape.
// Driven through the REAL module with the log's open failing ONCE (the
// awaited one: since B-54e3 the rebuild reads off the loop) at the rebuild (a fresh store over an existing log = a restart), the batch
// being the boundary replay Lark's anchor semantics guarantee ([v5, v6] after
// v1..v5 are on disk). The fixed module THROWS the errno out of
// `appendRecords` (the pass fails, the anchor stays), lands nothing, caches
// nothing, and the retry appends only v6; the pre-fix bytes land v5 again.
const realOpenSync = fs.openSync, realOpen = fs.promises.open;
function faultNextOpen(fpWanted, code) {
  let armed = true;
  const refuse = (fp) => {
    if (!armed || String(fp) !== fpWanted) return;
    armed = false;
    const e = new Error(`${code}: injected open failure, open '${fp}'`); e.code = code; e.syscall = 'open'; e.path = fp;
    throw e;
  };
  fs.openSync = function (fp, ...rest) { refuse(fp); return realOpenSync.call(fs, fp, ...rest); };
  fs.promises.open = async function (fp, ...rest) { refuse(fp); return realOpen.call(fs.promises, fp, ...rest); };
}
const unfaultOpen = () => { fs.openSync = realOpenSync; fs.promises.open = realOpen; };
/** Five records on disk, a RESTART, then the boundary replay [v5, v6] with
 *  the log's open failing once at the rebuild. */
async function rebuildUnderFault(PS, name, code) {
  const st0 = PS.createChannelStore({ dir: path.join(ROOT, name) });
  await st0.appendRecords('a', 'c', [1, 2, 3, 4, 5].map((i) => rec('c', i)));
  const fp = st0.logPath('a', 'c');
  st0.close();
  const st = PS.createChannelStore({ dir: st0.dir });          // the restart: no live set
  const sizeBefore = fs.statSync(fp).size;
  let threw = null, first = null;
  faultNextOpen(fp, code);
  try { first = await st.appendRecords('a', 'c', [rec('c', 5), rec('c', 6)]); } catch (e) { threw = e; } finally { unfaultOpen(); }
  const landedBytes = fs.statSync(fp).size - sizeBefore;
  const retry = await st.appendRecords('a', 'c', [rec('c', 5), rec('c', 6)]);   // the re-offer, fault gone
  const served = st.readTail('a', 'c', { limit: 99 }).map((r) => r.vendorId);
  const out = { threw: threw && threw.code, first, landedBytes, retry, served: served.join(','), dup: served.length - new Set(served).size, unread: st.countSince('a', 'c', 0) };
  st.close();
  return out;
}
{
  for (const code of ['EMFILE', 'EIO', 'EACCES']) {
    const r = await rebuildUnderFault(S, `rebuild-${code}`, code);
    ok(r.threw === code && r.first === null && r.landedBytes === 0,
      `${code} at the dedup rebuild: appendRecords THROWS the errno (the pass fails, the anchor stays) and lands NOTHING — an unreadable log is not an empty one`, JSON.stringify({ threw: r.threw, first: r.first, landedBytes: r.landedBytes }));
    ok(r.retry.appended === 1 && r.retry.duplicates === 1,
      `${code}: the retry re-derives the set from the log (nothing was cached at the throw) — v5 is a duplicate, only v6 is written`, JSON.stringify(r.retry));
    ok(r.served === 'v1,v2,v3,v4,v5,v6' && r.dup === 0 && r.unread === 6,
      `${code}: six records served once each, unread counts six — no phantom row`, `${r.served} unread=${r.unread}`);
  }
  // POSITIVE CONTROL: ENOENT is still "no log yet" under strict — a brand-new
  // conversation's first append must not throw.
  {
    const st = S.createChannelStore({ dir: path.join(ROOT, 'rebuild-enoent') });
    let threw = null, w = null;
    try { w = await st.appendRecords('a', 'fresh', [rec('fresh', 1)]); } catch (e) { threw = e; }
    ok(!threw && gateOf(w) && w.appended === 1, 'POSITIVE CONTROL: a conversation with no log yet (ENOENT) still appends — strict refuses errors, not absence', JSON.stringify({ threw: threw && threw.code, w }));
    st.close();
  }
  // READERS stay lenient: a render-side readTail over an unreadable log is an
  // empty read (it self-heals next tick); only the write-side rebuild refuses.
  {
    const st = S.createChannelStore({ dir: path.join(ROOT, 'rebuild-reader') });
    await st.appendRecords('a', 'c', [rec('c', 1)]);
    const fp = st.logPath('a', 'c');
    let threw = null, got = null;
    faultNextOpen(fp, 'EIO');
    try { got = st.readTail('a', 'c', { limit: 5 }); } catch (e) { threw = e; } finally { unfaultOpen(); }
    ok(!threw && gateOf(Array.isArray(got)) && got.length === 0, 'a plain (non-strict) reader still answers an unreadable log with an empty read — the refusal is scoped to the one caller whose answer writes bytes', JSON.stringify({ threw: threw && threw.code, got }));
    st.close();
  }
  ok(fs.openSync === realOpenSync && fs.promises.open === realOpen, 'the open-fault harness restored both opens');
}

// ⑤j NEGATIVE CONTROL — the r4 rule (every error of the rebuild's read is an empty log) must
// return {appended:2} on the faulted first call and serve v5 TWICE for ever.
{
  const src = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf-8');
  const PRE = editAnchor(src, "catch (e) { if (e && e.code === 'ENOENT') return { records: [], whole: true }; throw e; }", 'catch { return { records: [], whole: true }; }', "src/channel-store.js");
  ok(PRE !== src && (PRE.match(/throw e/g) || []).length === (src.match(/throw e/g) || []).length - 1, 'NEGATIVE CONTROL setup: the r4 rule (every read error is an empty read) was put back into the shipped bytes');
  const pf = MUTCS.write('src/channel-store.js', PRE, 'prefix');
  try {
    const PS = require(pf);
    const r = await rebuildUnderFault(PS, 'rebuild-pre-EIO', 'EIO');
    ok(r.threw === null && gateOf(r.first) && r.first.appended === 2 && r.first.duplicates === 0,
      'NEGATIVE CONTROL: the r4 bytes read the unreadable log as EMPTY and append the whole replay — v5 written again', JSON.stringify({ threw: r.threw, first: r.first }));
    ok(r.served === 'v1,v2,v3,v4,v5,v5,v6' && r.dup === 1 && r.unread === 7,
      'NEGATIVE CONTROL: …and the log serves seven rows for six records, for ever', `${r.served} unread=${r.unread}`);
  } finally { /* MUTCS's scratch dir is removed at exit */ }
  ok(fs.openSync === realOpenSync && fs.promises.open === realOpen, 'the open-fault harness restored both opens after the control too');
}

// ── ⑤h HISTORY BEYOND ONE WINDOW IS REACHABLE (r3) ──
// `readTail` read the LAST `TAIL_BYTES` once and filtered by the boundary, so
// once the window's paging walked past 2 MiB every page came back empty and
// the window just stopped — while `trim()` deliberately KEEPS 5,000 records /
// 90 days, so at the retention cap the oldest were unreachable BY
// CONSTRUCTION for any average record over ~419 bytes. The r2 ⑤ class one
// layer down: the bytes on disk, the user can never scroll back to them.
{
  const st = mk('deep');
  const T0 = NOW - 3 * 86400e3;
  const line = 'the deploy finished, logs look clean; can someone look at the staging box? moved the meeting to 3pm; that ticket is ready for review; heads up the nightly job was slow again; thanks merged. '.repeat(3);
  const all = [];
  for (let i = 0; i < 3000; i++) all.push({ ...rec('c', i, T0 + i * 1000), vendorId: `m${String(i).padStart(5, '0')}`, text: line });
  for (let i = 0; i < all.length; i += 500) await st.appendRecords('a', 'c', all.slice(i, i + 500));
  const size = fs.statSync(st.logPath('a', 'c')).size;
  ok(size > S.TAIL_BYTES, `FIXTURE: 3,000 ordinary chat lines are ${(size / 1048576).toFixed(2)} MiB — past one ${S.TAIL_BYTES / 1048576} MiB window and inside the ${S.RETENTION_MAX_RECORDS}-record retention`, String(size));
  ok(st.trim('a', 'c').kept === 3000, 'FIXTURE: retention KEEPS every one of them (the reader must serve what the writer keeps)');
  const page = (store) => {
    const seen = new Set(); let before = null, beforeId = null, pages = 0;
    for (;;) { const p = store.readTail('a', 'c', { limit: 50, before, beforeId }); if (!p.length || pages > 200) break; pages++; for (const r of p) seen.add(r.vendorId); before = Number(p[0].at); beforeId = p[0].vendorId; }
    return { seen, pages };
  };
  const got = page(st);
  ok(got.seen.size === 3000, `paging back exactly as the window does reaches ALL 3,000 (${got.pages} pages)`, `${got.seen.size} reached`);
  ok(st.readTail('a', 'c', { limit: 50 }).map((r) => r.vendorId).join(',') === all.slice(-50).map((r) => r.vendorId).join(','), 'the first page (no boundary) is still the newest 50, in order');
  ok(st.readTail('a', 'c', { limit: 2, before: Number(all[1].at), beforeId: all[1].vendorId }).map((r) => r.vendorId).join(',') === 'm00000', 'the very first record is reachable, and the page before it is empty (a terminating walk)');
  // THE SAME READER REBUILDS THE DEDUP SET, so the fix reaches invariant 2 too:
  // a replayed page older than the window is still a no-op.
  ok((await st.appendRecords('a', 'c', [all[0], all[10]])).duplicates === 2, 'a replayed page OLDER than one window is a duplicate, not a second line (the dedup set is rebuilt from the whole log)');
  st.close();
}

// ⑤h NEGATIVE CONTROL — the shipped reader with its walk pinned to ONE window
// (the r2 shape) must strand the oldest records and forget them in the set.
{
  const src = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf-8');
  // B-54e3: two readers — the page's, and the one the dedup set is made by (off the loop, by its own windows): each pinned to its first window
  const ONE_PAGE = editAnchor(src, '      while (end > 0 && out.length < want) {', '      while (end === size) {', "src/channel-store.js");
  const PRE = editAnchor(ONE_PAGE, '      while (end > 0 && (out.length < want || ((newest < reach || own < need) && read - past < REACH_BYTES)) && read < maxBytes) {', '      while (end > 0 && !read) {', "src/channel-store.js");
  ok(PRE !== ONE_PAGE && ONE_PAGE !== src, 'NEGATIVE CONTROL setup: the one-window readers were reconstructed from the shipped bytes');
  const pf = MUTCS.write('src/channel-store.js', PRE, 'prefix');
  try {
    const PS = require(pf);
    const st = PS.createChannelStore({ dir: path.join(ROOT, 'deep-pre') });
    const T0 = NOW - 3 * 86400e3;
    const line = 'the deploy finished, logs look clean; can someone look at the staging box? moved the meeting to 3pm; that ticket is ready for review; heads up the nightly job was slow again; thanks merged. '.repeat(3);
    const all = [];
    for (let i = 0; i < 3000; i++) all.push({ ...rec('c', i, T0 + i * 1000), vendorId: `m${String(i).padStart(5, '0')}`, text: line });
    for (let i = 0; i < all.length; i += 500) await st.appendRecords('a', 'c', all.slice(i, i + 500));
    const seen = new Set(); let before = null, beforeId = null, pages = 0;
    for (;;) { const p = st.readTail('a', 'c', { limit: 50, before, beforeId }); if (!p.length || pages > 200) break; pages++; for (const r of p) seen.add(r.vendorId); before = Number(p[0].at); beforeId = p[0].vendorId; }
    ok(seen.size < 3000 && !seen.has('m00000'), `NEGATIVE CONTROL: the one-window reader strands ${3000 - seen.size} of 3,000 — the window stops, silently, with the bytes on disk`, String(seen.size));
    const dupe = PS.createChannelStore({ dir: st.dir });      // a fresh set, rebuilt from the tail
    ok((await dupe.appendRecords('a', 'c', [all[0]])).appended === 1, 'NEGATIVE CONTROL: …and its dedup set has FORGOTTEN the oldest record, so a replayed page writes it twice');
    st.close(); dupe.close();
  } finally { /* MUTCS's scratch dir is removed at exit */ }
}

// ── ⑤c A BATCH MAY CARRY THE SAME vendorId TWICE ──
// The in-batch set is what keeps the durable one honest without letting a
// vendor page and its own replayed boundary write the record twice.
{
  const st = mk('batch-dup');
  const w = await st.appendRecords('a', 'c', [rec('c', 1), rec('c', 1), rec('c', 2)]);
  ok(w.appended === 2 && w.duplicates === 1, 'a repeat WITHIN one batch is a duplicate, not a second line', JSON.stringify(w));
  ok(st.readTail('a', 'c', { limit: 9 }).length === 2, '…and the log holds two lines');
  st.close();
}

// ── ⑤d PAGING IS A TOTAL ORDER, NOT A TIMESTAMP (r2) ──
// `at` is NOT unique: a Lark burst shares a millisecond and Gmail's
// internalDate is second-derived. Paging on it alone with a strict `<` made
// every record of such a group at or after a page boundary permanently
// unreachable — the bytes on disk, no way to scroll back to them.
{
  const T0 = 1789000000000;
  const st = mk('page-order');
  const all = [];
  // zero-padded so the (at, vendorId) order and the numeric order agree —
  // the point of this leg is the GROUPS, not the id-sort rule.
  for (let g = 0; g < 4; g++) for (let k = 0; k < 3; k++) all.push({ ...rec('c', g * 3 + k, T0 + g * 1000), vendorId: `m${String(g * 3 + k).padStart(2, '0')}` });
  await st.appendRecords('a', 'c', all);

  // page exactly as src/lib/channel-window.js pages: limit 2 (a boundary
  // INSIDE a group), boundary = the first record of the page just rendered.
  const seen = [];
  let before = null, beforeId = null;
  for (let i = 0; i < 20; i++) {
    const page = st.readTail('a', 'c', { limit: 2, before, beforeId });
    if (!page.length) break;
    for (const r of page) seen.push(r.vendorId);
    before = Number(page[0].at); beforeId = page[0].vendorId;
  }
  const want = all.map((r) => r.vendorId);
  const missing = want.filter((v) => !seen.includes(v));
  ok(!missing.length, 'EVERY record is reachable through the window when a page boundary falls inside a group sharing one instant', `missing ${missing.join(',')} · saw ${seen.join(',')}`);
  ok(new Set(seen).size === seen.length, '…and none is served twice', seen.join(','));

  // NEGATIVE CONTROL: the retired call — `before` alone, strict `<`.
  const lost = [];
  let b2 = null;
  for (let i = 0; i < 20; i++) {
    const page = st.readTail('a', 'c', { limit: 2, before: b2 });
    if (!page.length) break;
    for (const r of page) lost.push(r.vendorId);
    b2 = Math.min(...page.map((x) => Number(x.at)), b2 === null ? Infinity : b2);
  }
  const gone = want.filter((v) => !lost.includes(v));
  ok(gone.length === 4 && gone.join(',') === 'm00,m03,m06,m09',
    'NEGATIVE CONTROL: paging on `at` ALONE strands one record per equal-timestamp group, for ever', gone.join(','));

  // A caller that cannot name a boundary record still TERMINATES (the old
  // shape is the fallback, not a hang).
  ok(verdictOf(st.readTail('a', 'c', { limit: 2, before: T0 + 1000, beforeId: null }).every((r) => Number(r.at) < T0 + 1000)),
    'with no beforeId the whole equal-`at` group is at-or-after — lossy, but terminating');
  st.close();
}

// ── ⑤e THE SERVED ORDER IS THE PAGING ORDER ──
{
  const st = mk('page-sorted');
  const T = 1789111000000;
  await st.appendRecords('a', 'c', [
    { ...rec('c', 9, T), vendorId: 'm9' }, { ...rec('c', 1, T), vendorId: 'm1' }, { ...rec('c', 5, T), vendorId: 'm5' },
  ]);
  ok(st.readTail('a', 'c', { limit: 9 }).map((r) => r.vendorId).join(',') === 'm1,m5,m9',
    'records sharing one instant come back ordered by vendorId — ranking on one order and slicing by another is what made the boundary ambiguous');
  st.close();
}

// ── ⑤f adapters.json HAS ONE OWNER TOO (r2) ──
{
  const st = mk('adapters-owner');
  await st.adapters.update((a) => { a.adapters.push({ id: 'x', kind: 'k', lastPass: null, consecutiveFailures: 0 }); });
  ok(st.adapters.live().adapters.length === 1, 'the live object holds the row');
  ok(JSON.parse(fs.readFileSync(st.adaptersFile, 'utf-8')).adapters[0].id === 'x', 'the door writes it atomically');
  // Two concurrent updates on DIFFERENT rows must both survive.
  await st.adapters.update((a) => { a.adapters.push({ id: 'y', kind: 'k', lastPass: null, consecutiveFailures: 0 }); });
  const both = await Promise.all([
    st.adapters.update((a) => { a.adapters.find((r) => r.id === 'x').consecutiveFailures = 5; }),
    st.adapters.update((a) => { a.adapters.find((r) => r.id === 'y').lastPass = { at: 1, ok: true, code: null }; }),
  ]).then(() => JSON.parse(fs.readFileSync(st.adaptersFile, 'utf-8')).adapters);
  ok(both.find((r) => r.id === 'x').consecutiveFailures === 5 && verdictOf(both.find((r) => r.id === 'y').lastPass),
    'TWO CONCURRENT UPDATES BOTH SURVIVE — a failing adapter\'s health is not wiped by a healthy neighbour', JSON.stringify(both));
  ok(S.createChannelStore({ dir: st.dir }).adapters.live().adapters.length === 2, 'and the file is read ONCE at construction, never re-parsed per call');
  st.close();
}

// ── ⑥ atomic index + coalesced flush ──
{
  fs.mkdirSync(path.join(ROOT, 'flush', 'msgs', 'planted'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'flush', 'msgs', 'planted', 'c.ndjson'), '');   // row B-f37d A1 (4): a folder where NO message log and NO journal stand lands an EMPTY index at the open (its births ride the journal); this scene's subject is the release's road — births owing the index's FIRST WHOLE WRITE — which A1 keeps where a log stands (H3's start): one is planted
  const st = mk('flush');
  await st.index.update(() => { st.index.entry('a', 'c').tracked = true; });
  ok(st.index.isDirty() === true, 'an update marks the index dirty rather than writing per change');
  ok(st.index.flush() === true && st.index.isDirty() === false, 'flush writes once and clears the flag');
  ok(st.index.flush() === false, 'a second flush with nothing dirty is a no-op (coalesced, never per change)');
  ok(JSON.parse(fs.readFileSync(st.indexFile, 'utf-8')).conversations['a/c'].tracked === true, 'the index is on disk, written atomically');
  st.close();
  ok(S.createChannelStore({ dir: st.dir }).index.snapshot().conversations['a/c'].tracked === true, 'and it survives a restart');
}

// ── ⑦ the audit log is APPEND-ONLY and rolls into archive/ ──
{
  let clock = Date.parse('2026-09-10T12:00:00Z');
  const st = S.createChannelStore({ dir: path.join(ROOT, 'audit'), now: () => clock });
  await st.audit({ kind: 'x', who: 'me' });
  await st.audit({ kind: 'y', who: 'me' });
  ok(fs.readFileSync(st.auditFile, 'utf-8').trim().split('\n').length === 2, 'audit lines append');
  // MTIME IS NOT THE DAY: the fixture's real mtime is today, while the lines
  // belong to the injected clock's day. Rolling on mtime would archive a file
  // that had not rolled at all — which is what this leg measures.
  clock = Date.parse('2026-09-10T18:00:00Z');
  await st.audit({ kind: 'still-today' });
  ok(!fs.existsSync(path.join(st.archiveDir, 'audit-2026-09-10.ndjson')) && fs.readFileSync(st.auditFile, 'utf-8').trim().split('\n').length === 3,
    'the roll reads the day off the file\'s OWN last line, never off mtime (a backup or an rsync rewrites mtime; `at` is the stamp we wrote)', fs.readdirSync(st.archiveDir).join(','));

  clock = Date.parse('2026-09-11T09:00:00Z');
  await st.audit({ kind: 'z', who: 'me' });
  const shard = path.join(st.archiveDir, 'audit-2026-09-10.ndjson');
  ok(gateOf(fs.existsSync(shard)) && fs.readFileSync(shard, 'utf-8').trim().split('\n').length === 3, 'yesterday is ARCHIVED, never deleted', fs.readdirSync(st.archiveDir).join(','));
  ok(fs.readFileSync(st.auditFile, 'utf-8').trim().split('\n').length === 1, 'today starts fresh');

  // A SECOND roll naming the SAME archive day (a clock that moved backwards, a
  // restore, two rolls in one process) must APPEND to that shard.
  const back = S.createChannelStore({ dir: st.dir, now: () => clock });
  clock = Date.parse('2026-09-10T23:30:00Z');
  await back.audit({ kind: 'late' });                       // re-opens 09-10
  clock = Date.parse('2026-09-11T10:00:00Z');
  await back.audit({ kind: 'w', who: 'me' });               // rolls 09-10 again
  // 3 lines from the first roll + the ONE `late` line this second roll carries.
  ok(fs.readFileSync(shard, 'utf-8').trim().split('\n').length === 4, 'a SECOND roll onto the same day APPENDS — naming a shard by date and overwriting it is how an archive loses the reason it exists', String(fs.readFileSync(shard, 'utf-8').trim().split('\n').length));
  ok(verdictOf(fs.existsSync(path.join(st.archiveDir, 'audit-2026-09-11.ndjson'))), 'a clock that moves BACKWARDS rolls too — the open file always belongs to exactly one day, whichever direction the clock went');
  st.close(); back.close();
}

// ── ⑧ a vendor id may not escape its directory ──
{
  const bad = (v) => { try { S.safeSeg(v); return false; } catch { return true; } };
  ok(gateOf(bad('a/b')) && gateOf(bad('..')) && gateOf(bad('.')) && gateOf(bad('a\\b')) && verdictOf(bad('')), 'a path segment carrying a slash, a backslash, a dot-dot or nothing is REFUSED (channel ids come from vendors — this is a boundary, not a formality)');
  ok(S.safeSeg('Lark:chat+1@x') === 'Lark:chat+1@x' && verdictOf(S.safeSeg('ünïcode').includes('%')), 'ordinary ids pass through; anything else is percent-encoded rather than silently dropped');
  const st = mk('safe');
  let threw = false;
  try { await st.appendRecords('../../etc', 'passwd', [rec('c', 1)]); } catch { threw = true; }
  ok(verdictOf(threw), 'the refusal reaches the append path, not just the helper');
  st.close();
}

// ── ⑧b RETENTION HAS A CALLER — a policy nobody enforces is not a policy ──
{
  const eng = engineSource(REPO).replace(/^\s*\/\/.*$/gm, '');
  ok(verdictOf(/store\.trimAsync\(/.test(eng)), 'the ingest engine CALLS store.trimAsync (B-0248 row 8: the trim\'s read off the loop; the rewrite still trim\'s) — the retention bounds above are enforced by something, not just implemented');
  // 2026-09-26: at most every TRIM_EVERY_MS per conversation (the trim rewrites the log) — still
  // only after a pass that APPENDED, still on the ONE conversation that grew
  // (row B-5ab4 unit 2b, 主开发 r6561 / r6906: the poll road's trim asks channels.retention — `retentionOpts()` — at each trim)
  ok(gateOf(/if \(trimNow\)[^\n]*store\.trimAsync\(rec\.id, convId, retentionOpts\(\)\)/.test(eng)) && verdictOf(/if \(appended && \(!en\.trimmedAt \|\| now\(\) - en\.trimmedAt >= TRIM_EVERY_MS\) && \(typeof store\.rewriteTake !== 'function' \|\| store\.rewriteTake\(\)\)\) \{ en\.trimmedAt = now\(\); trimNow = true; \}/.test(eng)), '…right after a pass that actually appended, on the ONE conversation that grew, at most every TRIM_EVERY_MS — and the store\'s one pace (B-574d r5834: at most one synced rewrite a second hub-wide, taken before the stamp) (a timer sweeping every conversation would re-read logs nothing touched)', eng.split('\n').filter((l) => /store\.trim|trimNow = true/.test(l)).join(' | '));
}

// (⑨ the tier + hygiene pins — MOVED to the fast scripts/test-channel-store-pins.mjs — lane text-legs, B-94d3: a leg that reads only source text runs in every lane's gate)


console.log('§r3 a BLOCKED family refuses the ACTION, not only the write (r3 finding 6)');
{
  const dir = path.join(ROOT, 'blocked', 'channels');
  fs.mkdirSync(path.join(dir, 'msgs'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'archive'), { recursive: true });
  const HALF = '{"v":1,"half';
  for (const n of ['index.json', 'adapters.json', 'outbox.json', 'groups.json', 'wake-pace.json']) fs.writeFileSync(path.join(dir, n), HALF);
  fs.chmodSync(dir, 0o555);   // the rename cannot happen — the BLOCKED rung
  let canRename = false;
  try { fs.renameSync(path.join(dir, 'index.json'), path.join(dir, 'probe')); fs.renameSync(path.join(dir, 'probe'), path.join(dir, 'index.json')); canRename = true; } catch {}
  if (canRename) console.log('  … SKIP: a read-only directory still allows a rename here (running as root?) — no blocked rung to produce');
  else {
    const warns = [];
    const st = S.createChannelStore({ dir, log: { warn: (...a) => warns.push(a.join(' ')), log() {}, info() {} } });
    ok(verdictOf(['index.json', 'adapters.json', 'outbox.json', 'groups.json'].every((f) => st.quarantined.some((q) => q.file === f && q.held === true && q.kind === 'damaged'))), 'FIXTURE: every family is HELD as damaged (named in store.quarantined — B-f276 1b: torn bytes are held, never set aside)', JSON.stringify(st.quarantined));
    let ixErr = null;
    const r = await st.index.update((ix) => { ix.conversations['fake/c1'] = { key: 'fake/c1', id: 'c1', adapterId: 'fake', tracked: true }; }).then(() => 'RESOLVED', (e) => { ixErr = e; return 'rejected'; });
    ok(r === 'rejected' && gateOf(ixErr) && ixErr.code === 'store-blocked' && ixErr.status === 503 && verdictOf(/index\.json/.test(ixErr.message)), 'index.update over a BLOCKED index.json REJECTS with code store-blocked (503) — never a success the next restart takes back', JSON.stringify({ r, code: ixErr && ixErr.code, status: ixErr && ixErr.status }));
    ok(!st.index.entry('fake', 'c1', { create: false }), '…and the mutation never ran: nothing lives in memory that the disk will not hold');
    for (const fam of ['adapters', 'outbox', 'groups']) {
      let e = null;
      await st[fam].update(() => {}).catch((x) => { e = x; });
      ok(gateOf(e) && e.code === 'store-blocked' && e.status === 503, `${fam}.update over a blocked file rejects with code store-blocked (503) — a route answers {error, code} the panel can word`, JSON.stringify(e && { code: e.code, status: e.status }));
    }
    // the ROUTE answers the code (routes/channels.js fail()): the panel's routeErrorText words it
    const express = require(path.join(REPO, 'node_modules/express'));
    const GE = require(path.join(REPO, 'src/server/groups-engine.js'));
    const CR = require(path.join(REPO, 'src/routes/channels.js'));
    const RA = 'aaaaaaaa-1111-4000-8000-000000000001', RB = 'bbbbbbbb-2222-4000-8000-000000000002';
    const ge = GE.create({ store: st, deliver: null, broadcast() {}, roster: () => [{ cid: RA, name: 'alpha', groups: ['t'] }, { cid: RB, name: 'beta', groups: ['t'] }], groupSetting: () => 'none', log: { info() {}, warn() {}, log() {} } });
    CR.setup({ getEngine: () => null, getGroups: () => ge, authEnabled: () => true });
    const app = express(); app.use(express.json()); app.use(CR.router);
    const srv = await new Promise((resolve) => { const s2 = app.listen(0, '127.0.0.1', () => resolve(s2)); });
    const rr = await fetch(`http://127.0.0.1:${srv.address().port}/api/channel-groups`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'x', members: [RA, RB], quiet: true }) }).then(async (x) => ({ status: x.status, body: await x.json() }));
    await new Promise((resolve) => srv.close(resolve));
    ok(rr.status === 503 && rr.body.code === 'store-blocked' && verdictOf(/groups\.json/.test(rr.body.error)), 'the owner\'s create over a blocked groups.json answers 503 {error, code:"store-blocked"} (was 500 with code null)', JSON.stringify(rr));
    // (the store-blocked words pin: MOVED to the fast scripts/test-channel-store-pins.mjs — lane text-legs, B-94d3: a leg that reads only source text runs in every lane's gate)
    const pw = warns.length;
    st.pace.set({ v: 1, pairs: { 'a|b': 1 }, senders: {} });
    st.pace.flush();
    st.pace.set({ v: 1, pairs: { 'a|c': 2 }, senders: {} });
    st.pace.flush();
    ok(fs.readFileSync(path.join(dir, 'wake-pace.json'), 'utf-8') === HALF && warns.slice(pw).filter((l) => /wake-pace\.json not written/.test(l)).length === 2, 'the BLOCKED pace ledger is never overwritten either, and EVERY refused flush says so (not only the first)', JSON.stringify(warns.slice(pw)));
    st.close();
  }
  fs.chmodSync(dir, 0o755);
  // (the no-once-only-flag pin: MOVED to the fast scripts/test-channel-store-pins.mjs — lane text-legs, B-94d3: a leg that reads only source text runs in every lane's gate)
}


// ── ⑪ THE SIDE LOG (lane channel-threads, invariant 8 — spec §3.2 / §7.1 "test-channel-side-store") ──
// A reaction added or removed, a vendor's thread count: facts that change AFTER a message was written, appended to
// the conversation's side log and folded at read time. The same discipline as the message log: dedup by `sideKey`
// (a replayed event is a no-op), remember only after the bytes, drop the set on a throw, a strict rebuild; and the
// side log is invisible to every message reader.
{
  const R = require(path.join(REPO, 'src/channel-record.js'));
  const side = (x) => R.validateSide(x).side;
  const d = (msg, at, op, key, actor, rid) => side({ k: 'rx', msg, at, form: 'delta', op, key, actor: { id: actor }, src: 'event', ...(rid ? { rid } : {}) });
  const st = mk('side');
  await st.appendRecords('a', 'c', [rec('c', 1), rec('c', 2), rec('c', 3)]);
  // a replayed Lark event (no reaction id — L10) and a Slack (msg, name, user) twin: one line each
  const w1 = await st.appendSide('a', 'c', [d('v1', NOW, 'add', 'THUMBSUP', 'ou_a'), d('v1', NOW, 'add', 'THUMBSUP', 'ou_a')]);
  const w2 = await st.appendSide('a', 'c', [d('v1', NOW, 'add', 'THUMBSUP', 'ou_a')]);
  const w3 = await st.appendSide('a', 'c', [d('v2', NOW + 1, 'add', 'thumbsup', 'U1', null), d('v2', NOW + 1, 'add', 'thumbsup', 'U1', null)]);
  ok(w1.appended === 1 && w1.duplicates === 1 && w2.appended === 0 && w2.duplicates === 1 && w3.appended === 1, 'attack 3: a replayed reaction event is ONE side line (dedup by sideKey, within a batch and across batches)', JSON.stringify([w1, w2, w3]));
  const w4 = await st.appendSide('a', 'c', [d('v1', NOW + 5, 'add', 'OK', 'ou_b', 'rid-1'), d('v1', NOW + 6, 'add', 'OK', 'ou_b', 'rid-1')]);
  ok(w4.appended === 1, 'a vendor reaction id IS the dedup key when it is issued');
  const re = S.createChannelStore({ dir: st.dir });
  ok((await re.appendSide('a', 'c', [d('v1', NOW, 'add', 'THUMBSUP', 'ou_a')])).duplicates === 1, 'after a restart the side dedup set is rebuilt from the side log (a boundary replay is still a no-op)');
  // readSide by needle: a line naming another message is not parsed
  const onlyV1 = re.readSide('a', 'c', { msgs: new Set(['v1']) });
  ok(onlyV1.length === 2 && verdictOf(onlyV1.every((x) => x.msg === 'v1')), 'readSide returns only the lines naming the asked messages');
  fs.appendFileSync(re.sidePath('a', 'c'), '{"k":"rx","msg":"v3","at":1,"form":"delta" THIS LINE IS NOT JSON\n');
  ok(re.readSide('a', 'c', { msgs: new Set(['v1']) }).length === 2 && re.readSide('a', 'c', { msgs: new Set(['v3']) }).length === 0, '…a line naming another message is skipped without parsing its body; a broken one contributes nothing');
  // invariant 8: the message readers never see a side line
  ok(re.readTail('a', 'c', { limit: 99 }).length === 3 && re.countSince('a', 'c', 0) === 3, 'invariant 8: readTail and countSince (unread) see the three messages only — never a side line');
  const found = await re.search('a', 'THUMBSUP');
  ok(found.results.length === 0 && found.files === 1, 'invariant 8: search reads the message log only (the side log lives in a `~side/` subdirectory it never opens)', JSON.stringify(found));
  ok(gateOf(re.sidePath('a', 'c').includes(`${path.sep}~side${path.sep}`)) && !S.safeSeg('x~side').includes('~'), 'the side log sits in `~side/` — a name no vendor id can spell (safeSeg escapes `~`), so a conversation `c.side` never collides with `c`\'s side log');
  // the r2 / r4 discipline: a throw INSIDE the write drops the cached set; the rebuild is strict
  const sp = re.sidePath('a', 'c');
  const saved = fs.readFileSync(sp);
  fs.unlinkSync(sp); fs.mkdirSync(sp);                                  // EISDIR inside the write
  let threw = null; try { await re.appendSide('a', 'c', [d('v2', NOW + 9, 'add', 'OK', 'ou_z')]); } catch (e) { threw = e.code; }
  fs.rmdirSync(sp); fs.writeFileSync(sp, saved);
  const again = await re.appendSide('a', 'c', [d('v2', NOW + 9, 'add', 'OK', 'ou_z')]);
  ok(gateOf(threw) && again.appended === 1, 'a throw INSIDE the side write drops the cached set — the retry re-derives it from the log and writes the line (never a phantom duplicate)', `${threw} ${JSON.stringify(again)}`);
  const re2 = S.createChannelStore({ dir: st.dir });
  fs.chmodSync(sp, 0o000);
  let strict = null; try { await re2.appendSide('a', 'c', [d('v2', NOW + 10, 'add', 'OK', 'ou_q')]); } catch (e) { strict = e.code; }
  fs.chmodSync(sp, 0o644);
  const after = await re2.appendSide('a', 'c', [d('v2', NOW + 10, 'add', 'OK', 'ou_q')]);
  ok((strict === 'EACCES' || gateOf(process.getuid) && process.getuid() === 0) && after.appended === 1, 'a side log that cannot be READ at rebuild THROWS (EACCES) — nothing is cached as "empty"; the next append re-reads it', `${strict} ${JSON.stringify(after)}`);
  st.close(); re.close(); re2.close();
}
// the trim: a message dropped by retention drops its side lines; a kept one is COMPACTED (attack 17: 5 000
// messages, 40 000 side lines ⇒ ≤ 2 × the message count; the newest snapshot survives, newer deltas fold into it)
{
  const R = require(path.join(REPO, 'src/channel-record.js'));
  const Rx = require(path.join(REPO, 'src/channel-reactions.js'));
  const st = mk('side-trim');
  const OLD = NOW - 120 * 86400e3;
  await st.appendRecords('a', 'c', [{ ...rec('c', 0), at: OLD }]);
  const recs = []; for (let i = 1; i <= 5000; i++) recs.push({ ...rec('c', i), at: NOW - (5001 - i) * 1000 });
  await st.appendRecords('a', 'c', recs);
  const sides = [];
  sides.push(R.validateSide({ k: 'rx', msg: 'v0', at: OLD + 1, form: 'delta', op: 'add', key: 'OK', actor: { id: 'u0' }, src: 'event' }).side);
  for (let i = 0; i < 40000; i++) { const m = 'v' + (1 + (i % 5000)); sides.push(R.validateSide({ k: 'rx', msg: m, at: NOW + i, form: 'delta', op: i % 7 === 0 ? 'remove' : 'add', key: ['OK', 'PARTY', 'SOB'][i % 3], actor: { id: 'u' + (i % 37) }, src: 'event' }).side); }
  sides.push(R.validateSide({ k: 'th', msg: 'v1', at: NOW, src: 'history', count: 3 }).side, R.validateSide({ k: 'th', msg: 'v1', at: NOW + 5, src: 'history', count: 4 }).side);
  const w = await st.appendSide('a', 'c', sides);
  const before = st.readSide('a', 'c', { msgs: new Set(['v1']), limit: 1e9 });
  const foldBefore = Rx.foldReactions(before.filter((x) => x.k === 'rx'), {});
  const tr = st.trim('a', 'c');
  const lines = fs.readFileSync(st.sidePath('a', 'c'), 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  ok(w.appended === 40003 && lines.length <= 2 * 5000, `attack 17: 40 003 side lines over 5 000 kept messages trim to ${lines.length} (≤ 2 × the message count)`, JSON.stringify(tr));
  ok(!lines.some((x) => x.msg === 'v0'), 'a message dropped by retention (120 days old) drops its side lines with it');
  const after = st.readSide('a', 'c', { msgs: new Set(['v1']) });
  const foldAfter = Rx.foldReactions(after.filter((x) => x.k === 'rx'), {});
  ok(JSON.stringify(foldAfter.map((x) => [x.key, x.count])) === JSON.stringify(foldBefore.map((x) => [x.key, x.count])) && after.filter((x) => x.k === 'th').length === 1 && after.find((x) => x.k === 'th').count === 4, 'the compacted message folds to the SAME counts, and only its NEWEST thread stat is kept', JSON.stringify([foldBefore.map((x) => [x.key, x.count]), foldAfter.map((x) => [x.key, x.count])]));
  // attack 13: side lines for a conversation that never got a message log are "message gone" at the next trim
  await st.appendSide('a', 'orphan', [R.validateSide({ k: 'rx', msg: 'm', at: NOW, form: 'delta', op: 'add', key: 'OK', actor: { id: 'u' }, src: 'event' }).side]);
  st.trim('a', 'orphan');
  ok(fs.readFileSync(st.sidePath('a', 'orphan'), 'utf-8') === '', 'attack 13: a side line for a conversation with no message log is trimmed as "message gone" — never orphaned for ever');
  st.close();
}
// verify r1 (MONEY / the event loop): the side log's GROWTH is bounded where it happens and a READ is a bounded tail.
// Before: a 20 000-event storm on ONE message (no message append ⇒ no trim ⇒ no compaction) made every page read
// two synchronous whole-file reads of 2.8 MiB on the event loop, for ever.
{
  const R = require(path.join(REPO, 'src/channel-record.js'));
  const Rx = require(path.join(REPO, 'src/channel-reactions.js'));
  // B-574d (r5834 (1)): the growth compaction is PACED (at most one synced rewrite a second, hub-wide) — the store's clock steps one pace a batch
  let gClock = Date.now();
  const st = S.createChannelStore({ dir: path.join(ROOT, 'side-growth'), now: () => gClock });
  await st.appendRecords('a', 'c', [rec('c', 1)]);
  const all = [];
  const mkD = (i) => R.validateSide({ k: 'rx', msg: 'v1', at: 1e12 + i, form: 'delta', op: Math.floor(i / 300) % 2 ? 'remove' : 'add', key: 'OK', actor: { id: 'u' + (i % 300) }, src: 'event' }).side;
  let compactions = 0;
  for (let i = 0; i < 20000; i += 100) { const batch = []; for (let j = i; j < i + 100; j++) { const d = mkD(j); batch.push(d); all.push(d); } gClock += S.REWRITE_PACE_MS; const w = await st.appendSide('a', 'c', batch); if (w.compacted) compactions++; }
  const size = fs.statSync(st.sidePath('a', 'c')).size;
  const oracle = Rx.foldReactions(all, {});
  const folded = Rx.foldReactions(st.readSide('a', 'c', { msgs: new Set(['v1']) }).filter((x) => x.k === 'rx'), {});
  ok(size <= S.SIDE_COMPACT_BYTES + 200 * 1024 && compactions >= 1, `20 000 events on ONE message with no message append: the side log compacts as it grows (${compactions}×) and stays under ${(S.SIDE_COMPACT_BYTES / 1048576).toFixed(0)} MiB + one batch (${(size / 1024).toFixed(0)} KiB)`, JSON.stringify([size, compactions]));
  ok(JSON.stringify(folded.map((x) => [x.key, x.count])) === JSON.stringify(oracle.map((x) => [x.key, x.count])) && gateOf(oracle[0]) && oracle[0].count === 200, 'the compacted log folds to the SAME counts as the whole stream (200 of 300 members reacted at the end)', JSON.stringify([folded.map((x) => [x.key, x.count]), oracle.map((x) => [x.key, x.count])]));
  // the READ is the newest window: a line beyond SIDE_READ_BYTES from the end is not read at all
  const st2 = mk('side-window');
  await st2.appendRecords('a', 'c', [rec('c', 1), rec('c', 2)]);
  const sp = st2.sidePath('a', 'c');
  fs.mkdirSync(path.dirname(sp), { recursive: true });
  const filler = JSON.stringify(R.validateSide({ k: 'rx', msg: 'v2', at: 5, form: 'delta', op: 'add', key: 'OK', actor: { id: 'filler-' + 'x'.repeat(200) }, src: 'event' }).side);
  const headLine = JSON.stringify(R.validateSide({ k: 'rx', msg: 'v1', at: 1, form: 'delta', op: 'add', key: 'SOB', actor: { id: 'head' }, src: 'event' }).side);
  const tailLine = JSON.stringify(R.validateSide({ k: 'rx', msg: 'v1', at: 9, form: 'delta', op: 'add', key: 'OK', actor: { id: 'tail' }, src: 'event' }).side);
  const nFill = Math.ceil((S.SIDE_READ_BYTES + 512 * 1024) / (filler.length + 1));
  fs.writeFileSync(sp, headLine + '\n' + Array.from({ length: nFill }, () => filler).join('\n') + '\n' + tailLine + '\n');
  const got = st2.readSide('a', 'c', { msgs: new Set(['v1']) });
  ok(fs.statSync(sp).size > S.SIDE_READ_BYTES && got.length === 1 && got[0].actor.id === 'tail', `readSide reads the newest ${(S.SIDE_READ_BYTES / 1048576).toFixed(0)} MiB only (a ${(fs.statSync(sp).size / 1048576).toFixed(1)} MiB file: the line at its head is beyond the window; the one at its tail is read)`, JSON.stringify(got.map((x) => x.actor.id)));
  st.close(); st2.close();
  // CONTROLS: a copy that never compacts on growth keeps every line; a copy that reads the whole file finds the head line
  const src = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf-8');
  const G = "      try { compacted = trimSide(adapterId, convId, { liveIds: null }); sideCompactFailedAt.delete(ck); if (compacted && !Number.isFinite(compacted.bytes)) sideCompactedAt.set(ck, size); }";   // B-574d (r5680 / r5834): trimSide itself keeps the bytes it wrote
  const W = "    const tail = sideTail(sidePath(adapterId, convId), Math.max(64 * 1024, Number(maxBytes) || SIDE_READ_BYTES));";
  ok(src.split(G).length === 2 && src.split(W).length === 2, 'CONTROL setup: the growth compaction and the tail window are each present once');
  const PG = require(MUTCS.write('src/channel-store.js', editAnchor(src, G, '      try { }', "src/channel-store.js"), 'side-nocompact'));
  const sg = PG.createChannelStore({ dir: path.join(ROOT, 'side-nocompact') });
  await sg.appendRecords('a', 'c', [rec('c', 1)]);
  for (let i = 0; i < 20000; i += 100) { const batch = []; for (let j = i; j < i + 100; j++) batch.push(mkD(j)); await sg.appendSide('a', 'c', batch); }
  const gSize = fs.statSync(sg.sidePath('a', 'c')).size;
  ok(gSize > 2 * S.SIDE_COMPACT_BYTES && fs.readFileSync(sg.sidePath('a', 'c'), 'utf-8').split('\n').filter(Boolean).length === 20000, `CONTROL: the copy without the growth compaction keeps all 20 000 lines (${(gSize / 1048576).toFixed(1)} MiB) — the growth leg would be red`);
  sg.close();
  const PW = require(MUTCS.write('src/channel-store.js', editAnchor(src, W, "    const tail = { text: fs.readFileSync(sidePath(adapterId, convId), 'utf-8'), cut: false };", "src/channel-store.js"), 'side-wholeread'));
  const sw = PW.createChannelStore({ dir: path.join(ROOT, 'side-wholeread') });
  await sw.appendRecords('a', 'c', [rec('c', 1), rec('c', 2)]);
  const swp = sw.sidePath('a', 'c'); fs.mkdirSync(path.dirname(swp), { recursive: true }); fs.copyFileSync(sp, swp);
  const gotW = sw.readSide('a', 'c', { msgs: new Set(['v1']) });
  ok(gotW.length === 2, 'CONTROL: the copy that reads the whole file finds the head line too (2 lines) — the window leg would be red');
  sw.close();
}
// verify r1 (continued, MONEY / the event loop): a COMPACTED log past the trigger. Before: 5 000 messages each holding a
// list snapshot = a 5.4 MiB log that is already one line per message — every append re-read, re-parsed and re-wrote the
// whole file (43 ms per reaction event, 10.8 MiB read + 5.4 MiB written each), and every message whose snapshot sat
// before the newest SIDE_READ_BYTES was invisible to every read (a new reaction on an old message folded into its line
// at the file's head, outside the window). Now a compaction keeps the most recently changed messages, last, within
// SIDE_KEEP_BYTES.
{
  const R = require(path.join(REPO, 'src/channel-record.js'));
  const Rx = require(path.join(REPO, 'src/channel-reactions.js'));
  const N = 5000;
  const id32 = (p, i) => p + String(i).padStart(32, '0');
  const snapOf = (i) => R.validateSide({ k: 'rx', msg: `v${i}`, at: 1e12 + i * 1000 + 5, form: 'snapshot', src: 'list', list: ['THUMBSUP', 'OK', 'DONE'].map((k, j) => ({ key: k, count: 4, by: [0, 1, 2, 3].map((x) => id32('ou_', x + j)), rids: [0, 1, 2, 3].map((x) => id32('rid_', i * 10 + x + j)) })) }).side;
  const deltaOf = (i, n) => R.validateSide({ k: 'rx', msg: `v${i}`, at: 2e12 + n, form: 'delta', op: 'add', key: 'PARTY', actor: { id: id32('ou_z', n) }, src: 'event' }).side;
  const run = async (SM, name, EV = 300) => {
    let rClock = Date.now();   // B-574d (r5834 (1)): the store's clock one pace a call — the compaction is paced
    const st = SM.createChannelStore({ dir: path.join(ROOT, name), log: { log() {}, warn() {}, error() {} }, now: () => rClock });
    const recs = []; for (let i = 0; i < N; i++) recs.push(rec('c', i, 1e12 + i * 1000));
    await st.appendRecords('a', 'c', recs);
    for (let i = 0; i < N; i += 500) { rClock += S.REWRITE_PACE_MS; await st.appendSide('a', 'c', Array.from({ length: 500 }, (_, j) => snapOf(i + j))); }
    const fp = st.sidePath('a', 'c');
    const size0 = fs.statSync(fp).size;
    const rf = fs.readFileSync, rn = fs.renameSync, ro = fs.openSync;
    let reads = 0, rewrites = 0;
    // a whole-log read = the log opened for reading (the window read, verify r2) or read whole (the pre-r2 reader)
    fs.readFileSync = function (q, ...a) { if (String(q) === fp) reads++; return rf.call(this, q, ...a); };
    fs.openSync = function (q, fl, ...a) { if (String(q) === fp && (fl === 'r' || fl === undefined)) reads++; return ro.call(this, q, fl, ...a); };
    fs.renameSync = function (a, b, ...r) { if (String(b) === fp) rewrites++; return rn.call(this, a, b, ...r); };
    const t0 = process.hrtime.bigint();
    try { for (let n = 0; n < EV; n++) { rClock += S.REWRITE_PACE_MS; await st.appendSide('a', 'c', [deltaOf(N - 1 - (n % 50), n)]); } }
    finally { fs.readFileSync = rf; fs.renameSync = rn; fs.openSync = ro; }
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    // a new reaction on the OLDEST message after the storm: is it visible to a read?
    await st.appendSide('a', 'c', [deltaOf(0, 99999)]);
    const got = st.readSide('a', 'c', { msgs: new Set(['v0']) });
    const f0 = Rx.foldReactions(got.filter((x) => x.k === 'rx'), {});
    const tailIds = new Set(st.readSide('a', 'c', { msgs: new Set(Array.from({ length: 50 }, (_, j) => `v${N - 1 - j}`)) }).map((x) => x.msg));
    const out = { size0, size: fs.statSync(fp).size, reads, rewrites, ms, oldestSeen: f0.some((x) => x.key === 'PARTY'), recentAll: tailIds.size === 50 };
    st.close();
    return out;
  };
  const real = await run(S, 'side-thrash');
  ok(real.size0 <= S.SIDE_COMPACT_BYTES + 600 * 1024 && real.size <= S.SIDE_COMPACT_BYTES + 64 * 1024, `5 000 messages' snapshots: the compacted log stays bounded (${(real.size0 / 1024).toFixed(0)} KiB after the snapshots, ${(real.size / 1024).toFixed(0)} KiB after the storm; the trigger is ${S.SIDE_COMPACT_BYTES / 1024} KiB, a compaction keeps ≤ ${S.SIDE_KEEP_BYTES / 1024} KiB)`, JSON.stringify(real));
  ok(real.reads <= 3 && real.rewrites <= 1, `300 reaction events on a log past the trigger: ${real.reads} whole-file read(s), ${real.rewrites} rewrite(s) (${real.ms.toFixed(0)} ms) — a compaction is SIDE_KEEP_BYTES of appends away, never one per event`, JSON.stringify(real));
  ok(gateOf(real.oldestSeen) && verdictOf(real.recentAll), 'a new reaction on the OLDEST message is visible to a read, and so is every recently changed message (the compacted log never outgrows the read window; the most recently changed sit last)', JSON.stringify(real));
  // CONTROL: the pre-fix compaction (every message kept, first-appearance order) — re-read + re-written per event, and
  // the oldest message's new reaction folded into a line outside the window
  const src = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf-8');
  const BOUND = '      if (from < groups.length && bytes + b > budget) break;';   // B-574d (r5834 (3)): the budget leaves the place lines their room below the window
  const ORDER = '    const order = [...byMsg.keys()].sort((a, b) => last.get(a) - last.get(b));';
  // B-574d (r5680): the store now also waits SIDE_KEEP_BYTES past the bytes a compaction KEPT — a second belt against this thrash; the
  // pre-fix store had neither, so the copy drops both (the output bound stays guarded on its own by the size assert above)
  const KEPT = ' && !(keptAt !== undefined && size < Math.min(keptAt + SIDE_KEEP_BYTES, SIDE_WINDOW_CAP)) && rewriteTake()) {';   // + the pace (r5834 (1)): the pre-fix store had neither
  ok(src.split(BOUND).length === 2 && src.split(ORDER).length === 2 && src.split(KEPT).length === 2, 'CONTROL setup: the output bound, the recency order and the bound by the kept bytes are each present once');
  const PT = require(MUTCS.write('src/channel-store.js', editAnchor(editAnchor(editAnchor(src, BOUND, '      if (false) break;', "src/channel-store.js"), ORDER, '    const order = [...byMsg.keys()];', "src/channel-store.js"), KEPT, ') {', "src/channel-store.js"), 'side-unbounded-compaction'));
  const pre = await run(PT, 'side-thrash-pre', 20);
  // (verify r2: the compaction's INPUT is the read window now, so even the pre-fix compaction can no longer fold a new
  // reaction into a line outside the window — the visibility half has a second belt; the THRASH half is still this
  // control's to show)
  ok(pre.size > S.SIDE_COMPACT_BYTES && pre.reads >= 20 && pre.rewrites >= 20, `CONTROL: the pre-fix compaction (no output bound, no bound by the kept bytes) re-reads the ${(pre.size / 1048576).toFixed(1)} MiB log ${pre.reads}× and re-writes it ${pre.rewrites}× for 20 events (${pre.ms.toFixed(0)} ms) — the thrash assert above would be red`, JSON.stringify(pre));
}
// NEGATIVE CONTROL — a copy that REMEMBERS the side keys BEFORE the bytes: one failed write makes the line a phantom duplicate
{
  const src = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf-8');
  const PRE = editAnchor(editAnchor(src, "      inBatch.add(k);\n      fresh.push(x);\n    }\n    if (!fresh.length) return { appended: 0, duplicates, msgs: [] };", "      inBatch.add(k); set.add(k);\n      fresh.push(x);\n    }\n    if (!fresh.length) return { appended: 0, duplicates, msgs: [] };", "src/channel-store.js"), "    catch (e) { sideDedup.delete(`${adapterId}/${convId}`); throw e; }", '    catch (e) { throw e; }', "src/channel-store.js");
  ok(PRE !== src, 'NEGATIVE CONTROL setup: the remember-before-the-bytes side writer was reconstructed from the shipped bytes');
  const PS = require(MUTCS.write('src/channel-store.js', PRE, 'side-prefix'));
  const R = require(path.join(REPO, 'src/channel-record.js'));
  const st = PS.createChannelStore({ dir: path.join(ROOT, 'side-pre') });
  await st.appendRecords('a', 'c', [rec('c', 1)]);
  const x = R.validateSide({ k: 'rx', msg: 'v1', at: NOW, form: 'delta', op: 'add', key: 'OK', actor: { id: 'u' }, src: 'event' }).side;
  await st.appendSide('a', 'c', [R.validateSide({ k: 'rx', msg: 'v1', at: NOW - 1, form: 'delta', op: 'add', key: 'SOB', actor: { id: 'w' }, src: 'event' }).side]);   // the set is cached now
  const sp = st.sidePath('a', 'c');
  const saved = fs.readFileSync(sp);
  fs.unlinkSync(sp); fs.mkdirSync(sp);                                  // EISDIR inside the write
  try { await st.appendSide('a', 'c', [x]); } catch {}
  fs.rmdirSync(sp); fs.writeFileSync(sp, saved);
  const again = await st.appendSide('a', 'c', [x]);
  ok(again.appended === 0 && again.duplicates === 1 && st.readSide('a', 'c', { msgs: new Set(['v1']) }).length === 1, 'NEGATIVE CONTROL: the remember-before copy calls the never-written reaction a DUPLICATE for ever (the real store appends it — above)', JSON.stringify(again));
  st.close();
}

// ── ⑫ THE SIDE-LOG COST CENSUS (lane channel-threads verify r2, MONEY / the event loop) ──
// Round 1 found three instances of one class (a storm grew the side log without bound; a compact-but-large log was
// re-read + re-written per event; a reaction event scanned the store). This is the census of the class:
//  (a) STATIC, grep-derived (comments stripped): nothing outside the store names the side log's place; every store
//      function that touches a side file is on a CLOSED table with its bound; none reads a file whole
//      (`fs.readFileSync`) — every read is `sideTail`'s bounded read through the counted reader (`readExactSync`, the newest
//      SIDE_READ_BYTES; a count short of the ask is never parsed — r7700 / r8953; RED: a side function that reads the file whole,
//      and the tail read back on a plain uncounted readSync); a write is
//      `appendLines` (append-only) or the compaction's temp + rename; the engine never widens a side read.
//  (b) BYTES, deterministic: 100 reaction events (the append + the broadcast fold's read) on a 1 / 2 / 4 MiB log read
//      at most one window per event after the first, the SAME bytes whatever the log's size — with a working
//      compaction and with one that FAILS (its temp path refused: verify r2 — it used to be retried per event, each
//      attempt reading the whole growing file).
//  (c) WORK (主开发 r9921 — it was a ratio of wall times, red ×2.21 on a two-core hosted runner): the store's counted work for
//      the append that compacts a log of the compaction's worst case (one message's distinct keys), the log ×1.4 inside the
//      window cap, reads ≤ the work meter's linear bound at that step (scripts/work-meter.mjs: exact on any box).
//  CONTROLS: the pre-r2 store (whole-file reads, a failed compaction retried per event) reads MORE per event as the
//  log grows (b red); a store bound to the pre-r1 quadratic compactSide counts past the linear bound per doubling (c red).
console.log('\n⑫ the side-log cost census — bounded reads, append-only writes, O(1) amortised per event');
{
  const R = require(path.join(REPO, 'src/channel-record.js'));
  const strip = (t) => t.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:\\'"`])\/\/.*$/gm, '$1');
  const STORE = 'src/channel-store.js';
  const srcS = fs.readFileSync(path.join(REPO, STORE), 'utf-8');
  // (a) THE STATIC CENSUS
  const SIDE_FNS = {
    sidePath: 'the path — `msgs/<a>/~side/<conv>.ndjson`',
    sideTail: 'THE READ PRIMITIVE: one counted read (readExactSync) of at most `maxBytes` from the end (a partial first line dropped; a short count never parsed)',
    sideWindow: 'the lines of the read window — sideTail(…, SIDE_READ_BYTES)',
    sideLines: 'sideWindow',
    sideWalk: 'B-54e3: the same window OFF THE LOOP — at most SIDE_READ_BYTES from the end, SIDE_WINDOW_BYTES at a time through a FileHandle (readExact)',
    sideDedupSet: 'the keys a side line is judged by — sideWalk (the window, off the loop: B-54e3)',
    sideInLine: 'the work of appendSide, one at a time a log (its line of work, B-574d) — appendLines (append-only) + the growth compaction past SIDE_COMPACT_BYTES, backed off SIDE_KEEP_BYTES after a failure',
    readSide: 'sideTail (the window, ≥ 64 KiB, default SIDE_READ_BYTES)',
    trimSide: 'sideWindow + a temp write ≤ SIDE_KEEP_BYTES + rename',
    trim: 'trimSide (inside the message trim — its own reads and writes are the MESSAGE log\'s, bounded by retention)',
    trimAsync: 'trimSide (B-0248 row 8: the message trim\'s read off the loop — its own whole read is the MESSAGE log\'s; the side log only through trimSide, or trim)',
    placesOf: 'lane lark-threads (A1): sideLines (the window) — the place patches folded ONCE per conversation, cached (PLACE_CACHE_MAX)',
  };
  const VIA_ONLY = new Set(['trim', 'trimAsync']);   // touches a side file only through a listed function
  const code = strip(srcS);
  // each function's body = its declaration to its own closing brace at the factory's indent (a one-line arrow: its line)
  const bodiesOf = (text) => {
    const c = strip(text), bs = new Map();
    for (const m of c.matchAll(/\n  (?:async\s+)?function\s+(\w+)\s*\(|\n  const (\w+) = \(/g)) {
      const end = m[1] ? c.indexOf('\n  }\n', m.index + 1) + 4 : c.indexOf('\n', m.index + 1);
      bs.set(m[1] || m[2], c.slice(m.index, end > m.index ? end : c.length));
    }
    return bs;
  };
  const bodies = bodiesOf(srcS);
  const touches = [...bodies].filter(([n, b]) => /\b(?:sidePath|sideTail|sideWindow|sideLines|sideDedupSet|trimSide)\(|SIDE_DIR\b/.test(b) && n !== 'sidePath').map(([n]) => n);
  const unlisted = touches.filter((n) => !SIDE_FNS[n]);
  const dead = Object.keys(SIDE_FNS).filter((n) => !bodies.has(n));
  // 主开发 r8953 (the train's hosted run 47510785866: test-channel-store red on both tries): record 3102 (r7700, the hand loops) moved
  // sideTail's reads onto THE COUNTED READER (src/read-exact.js readExactSync: a short count asked again, then said) and this pin was
  // not restated — it follows the reader: the tail branch reads at most `maxBytes` from the end through it, a count short of the ask is
  // never parsed, the small branch (size ≤ maxBytes) reads through it too, and no plain readSync stands in sideTail
  const readsOf = (bs) => {
    const tail = bs.get('sideTail') || '';
    return {
      wholeReads: Object.keys(SIDE_FNS).filter((n) => !VIA_ONLY.has(n) && bs.has(n) && /\bfs\.(?:readFileSync|promises\.readFile)\(/.test(bs.get(n))),
      tailRead: /const n = readExactSync\(fd, b, 0, maxBytes, size - maxBytes\);/.test(tail) && /if \(n !== maxBytes\) return short\(\);/.test(tail)
        && /if \(size <= maxBytes\) \{ const b = Buffer\.allocUnsafe\(size\); const n = readExactSync\(fd, b, 0, size, 0\);/.test(tail) && !/\bfs\.readSync\(/.test(tail),
      windowRead: /sideTail\(sidePath\(adapterId, convId\), SIDE_READ_BYTES/.test(bs.get('sideWindow') || '') && /sideTail\(sidePath\(adapterId, convId\), Math\.max\(64 \* 1024, Number\(maxBytes\) \|\| SIDE_READ_BYTES\)\)/.test(bs.get('readSide') || ''),
    };
  };
  const { wholeReads, tailRead, windowRead } = readsOf(bodies);
  const writes = Object.keys(SIDE_FNS).filter((n) => !VIA_ONLY.has(n) && bodies.has(n) && /\bfs\.(?:writeFileSync|appendFileSync|renameSync)\(|\bFC\.renameSynced\(|\bappendLines\(/.test(bodies.get(n)));   // B-574d (r5680): trimSide's replace goes through the synced door
  ok(touches.length >= 6 && !unlisted.length && !dead.length, `(a) every store function that touches a side file is on the closed table (${touches.join(', ')})${unlisted.length ? ' — UNLISTED: ' + unlisted.join(', ') : ''}${dead.length ? ' — dead rows: ' + dead.join(', ') : ''}`);
  ok(!wholeReads.length && gateOf(tailRead) && verdictOf(windowRead), `(a) no side function reads a file whole — every read is sideTail's bounded read through the counted reader (readExactSync), the window SIDE_READ_BYTES (${(S.SIDE_READ_BYTES / 1048576).toFixed(0)} MiB)${wholeReads.length ? ' — whole reads in: ' + wholeReads.join(', ') : ''}`);
  // RED CONTROLS of (a) (r8953): copies of the store's text read by the same census — one whose sideWindow reads the side file whole,
  // one whose tail read is back on a plain, uncounted readSync (the form the pin held before r8953)
  const wholeCopy = readsOf(bodiesOf(editAnchor(srcS, 'tail = sideTail(sidePath(adapterId, convId), SIDE_READ_BYTES, { strict });', "tail = { text: fs.readFileSync(sidePath(adapterId, convId), 'utf-8'), cut: false };", STORE)));   // stale-pins: kept — the RED's replacement, a side function that reads the file whole
  const plainCopy = readsOf(bodiesOf(editAnchor(srcS, 'const n = readExactSync(fd, b, 0, maxBytes, size - maxBytes);', 'const n = fs.readSync(fd, b, 0, maxBytes, size - maxBytes);', STORE)));   // stale-pins: kept — the RED's replacement, the tail read as it stood before r7700
  ok(wholeCopy.wholeReads.join() === 'sideWindow' && plainCopy.tailRead === false && plainCopy.wholeReads.length === 0 && plainCopy.windowRead === true,
    `RED CONTROL (a): a copy whose sideWindow reads the side file whole is named (${wholeCopy.wholeReads.join(', ') || 'none'}); a copy whose tail read is a plain uncounted readSync fails the counted reader's pin (${plainCopy.tailRead}) — the leg above is red on each`);
  ok(writes.sort().join() === 'sideInLine,trimSide' && gateOf(/await appendLines\(adapterId, fp, /.test(bodies.get('sideInLine'))) && verdictOf(/const tmp = `\$\{fp\}\.tmp-\$\{process\.pid\}`;[\s\S]*FC\.renameSynced\(tmp, fp, /.test(bodies.get('trimSide'))), `(a) the side writes are appendSide's append (append-only, inside sideInLine) and trimSide's temp + SYNCED rename (src/fd-close.js renameSynced, B-574d r5680) (${writes.join(', ')})`);
  const walkJs = (d, out = []) => { for (const e of fs.readdirSync(path.join(REPO, d), { withFileTypes: true })) { const f = `${d}/${e.name}`; if (e.isDirectory()) walkJs(f, out); else if (/\.(c|m)?js$/.test(e.name)) out.push(f); } return out; };
  const namers = walkJs('src').filter((f) => f !== STORE && /\bsidePath\(|\bSIDE_DIR\b|['"`]~side\b|\bsideTail\(|\bsideLines\(/.test(strip(fs.readFileSync(path.join(REPO, f), 'utf-8'))));
  const eng = strip(engineSource(REPO));
  const widened = [...eng.matchAll(/store\.readSide\([^)]*\)/g)].map((m) => m[0]).filter((c) => /maxBytes|limit/.test(c));
  ok(!namers.length && !widened.length && [...eng.matchAll(/store\.readSide\(/g)].length >= 2, `(a) nothing outside the store names the side log's place (${namers.length ? namers.join(', ') : 'none'}) and no engine read widens the window (${widened.length ? widened.join(' | ') : 'none'})`);
  // (b) + (c) the per-event cost at 1 / 2 / 4 MiB
  const id24 = (p, i) => p + String(i).padStart(24, '0');
  const snapOf = (i) => R.validateSide({ k: 'rx', msg: `v${i}`, at: 1e12 + i * 1000 + 5, form: 'snapshot', src: 'list', list: ['THUMBSUP', 'OK'].map((k, j) => ({ key: k, count: 3, by: [0, 1, 2].map((x) => id24('ou_', x + j)), rids: [0, 1, 2].map((x) => id24('rid_', i * 10 + x + j)) })) }).side;
  const keyDelta = (i) => R.validateSide({ k: 'rx', msg: 'hot', at: 1e12 + i, form: 'delta', op: 'add', key: 'K_' + 'x'.repeat(48) + i, actor: { id: 'u' + (i % 300) }, src: 'event' }).side;   // long distinct keys (a common prefix): each comparison of a per-key scan costs its length
  const evDelta = (msg, n) => R.validateSide({ k: 'rx', msg, at: 2e12 + n, form: 'delta', op: 'add', key: 'PARTY', actor: { id: id24('ou_z', n) }, src: 'event' }).side;
  let runSeq = 0;
  /** ONE run: a fresh store, a preloaded side log of `mib` MiB (`shape` 'rooms' = distinct messages' snapshots, 'hot' = one
   *  message's distinct keys — the compaction's worst case), then 100 events = the append + the broadcast fold's read. */
  const costRun = async (SM, mib, { shape = 'rooms', failing = false } = {}) => {
    const st = SM.createChannelStore({ dir: path.join(ROOT, `cost-${++runSeq}`), log: { log() {}, warn() {}, error() {} } });
    const fp = st.sidePath('a', 'c');
    fs.mkdirSync(path.dirname(fp), { recursive: true });
    const lines = []; let bytes = 0, i = 0;
    while (bytes < mib * 1048576) { const l = JSON.stringify(shape === 'hot' ? keyDelta(i) : snapOf(i)); i++; lines.push(l); bytes += l.length + 1; }
    fs.writeFileSync(fp, lines.join('\n') + '\n');
    const msgOf = (n) => (shape === 'hot' ? 'hot' : `v${i - 1 - (n % 20)}`);
    if (failing) fs.mkdirSync(`${fp}.tmp-${process.pid}`, { recursive: true });   // every compaction attempt: EISDIR on its temp write
    let read = 0, first = 0;
    const rf = fs.readFileSync, rs = fs.readSync;
    fs.readFileSync = function (q, ...a) { const o = rf.call(this, q, ...a); if (String(q) === fp) read += Buffer.byteLength(o); return o; };
    fs.readSync = function (...a) { const n = rs.apply(this, a); read += n; return n; };
    try {
      for (let n = 0; n < 100; n++) {
        await st.appendSide('a', 'c', [evDelta(msgOf(n), n)]);
        st.readSide('a', 'c', { msgs: new Set([msgOf(n)]) });
        if (n === 0) first = read;
      }
    } finally { fs.readFileSync = rf; fs.readSync = rs; }
    if (failing) { try { fs.rmdirSync(`${fp}.tmp-${process.pid}`); } catch { } }
    st.close && st.close();
    return { perEvent: (read - first) / 99, read };
  };
  const bytesLeg = async (SM, failing) => { const rows = []; for (const mib of [1, 2, 4]) rows.push({ mib, ...(await costRun(SM, mib, { failing })) }); return rows; };   // one after the other: each run patches the shared fs
  const W = S.SIDE_READ_BYTES;
  const inWindow = (rows) => rows.every((r) => r.perEvent <= W + 64 * 1024);
  const flat = (rows) => inWindow(rows) && rows[2].perEvent <= 1.25 * rows[0].perEvent;
  const good = await bytesLeg(S, false), bad = await bytesLeg(S, true);
  const fmt = (rows) => rows.map((r) => `${r.mib} MiB: ${(r.perEvent / 1024).toFixed(0)} KiB/event`).join(', ');
  ok(verdictOf(flat(good)), `(b) 100 events with a working compaction read ≤ one window per event, the same whatever the log's size (${fmt(good)})`);
  ok(verdictOf(inWindow(bad)), `(b) …and with a compaction that FAILS every attempt (the log grows): never more than ONE WINDOW per event whatever its size — a failed compaction is retried SIDE_KEEP_BYTES later, never per event (${fmt(bad)})`);
  // (c) WORK, not time (主开发 r9921: the hosted run read CONTROL (ii)'s wall-time ratio ×2.21 on a two-core runner): the work of the
  // append that COMPACTS a log of the compaction's worst case (one message's distinct keys), counted by the work meter (blocks and
  // native element work, scripts/work-meter.mjs: exact, the same on any box) in a child that starts the meter before the store is
  // loaded; the seed laid OUTSIDE the measured call, each measured run a fresh store over a fresh copy of it. The log grows ×1.4,
  // 1.05 → 1.47 MiB: both past SIDE_COMPACT_BYTES (the append compacts once) and inside SIDE_WINDOW_CAP (the compaction reads the
  // whole log) — a doubling would cross the cap, where the compaction reads one bounded window an event, (b)'s law, and the ratio
  // would measure that change of regime, not the compaction (the first count, 1 → 2 MiB with 20 events, read ×2.74 so)
  const SIDE_COST_FROM_MIB = 1.05, SIDE_COST_STEP = 1.4;
  const sideCostJudge = (storePath, reactionsPath, tag) => {
    const helper = path.join(ROOT, `side-cost-${tag}.cjs`);
    fs.writeFileSync(helper, `'use strict';
const fs = require('fs'), path = require('path');
const S = require(${JSON.stringify(storePath)}), R = require(${JSON.stringify(path.join(REPO, 'src/channel-record.js'))});
const quiet = { log() {}, warn() {}, error() {} };
const id24 = (p, i) => p + String(i).padStart(24, '0');
const keyDelta = (i) => R.validateSide({ k: 'rx', msg: 'hot', at: 1e12 + i, form: 'delta', op: 'add', key: 'K_' + 'x'.repeat(48) + i, actor: { id: 'u' + (i % 300) }, src: 'event' }).side;
const evDelta = (n) => R.validateSide({ k: 'rx', msg: 'hot', at: 2e12 + n, form: 'delta', op: 'add', key: 'PARTY', actor: { id: id24('ou_z', n) }, src: 'event' }).side;
let seq = 0;
function mk(mib) {
  const dir = path.join(${JSON.stringify(ROOT)}, 'side-cost-${tag}-' + (++seq));
  const st0 = S.createChannelStore({ dir, log: quiet });
  const fp = st0.sidePath('a', 'c');
  if (st0.close) st0.close();
  fs.mkdirSync(path.dirname(fp), { recursive: true });
  const lines = []; let bytes = 0, i = 0;
  while (bytes < mib * 1048576) { const l = JSON.stringify(keyDelta(i)); i++; lines.push(l); bytes += l.length + 1; }
  const seed = fp + '.seed';
  fs.writeFileSync(seed, lines.length ? lines.join('\\n') + '\\n' : '');
  return { dir, fp, seed };
}
async function run(x) {
  fs.copyFileSync(x.seed, x.fp);
  const st = S.createChannelStore({ dir: x.dir, log: quiet });
  await st.appendSide('a', 'c', [evDelta(0)]);
  if (st.close) st.close();
}
globalThis.__sideCost = { mk, run };
module.exports = { mk, run };
`);
    return judgeInChild({ module: helper, run: '(M, x) => M.run(x)', awaits: true, mk: '(n) => globalThis.__sideCost.mk(n)', n: SIDE_COST_FROM_MIB, kind: 'linear', files: [storePath, reactionsPath], opts: { factor: SIDE_COST_STEP } }, { timeout: 300000 });
  };
  const cT = sideCostJudge(path.join(REPO, STORE), path.join(REPO, 'src/channel-reactions.js'), 'tree');
  ok(!cT.err && verdictOf(cT.ok), `(c) WORK, not time (r9921): the append that compacts a log of the compaction's worst case (one message's distinct keys), the log ×${SIDE_COST_STEP} (${SIDE_COST_FROM_MIB} → ${(SIDE_COST_FROM_MIB * SIDE_COST_STEP).toFixed(2)} MiB) — the store's counted work ×${Number(cT.r).toFixed(2)} (≤ ${Number(cT.bound).toFixed(2)}, the work meter's linear bound at that step: blocks + native element work, exact)${cT.err ? ` — ${cT.err}` : ''}`, JSON.stringify(cT));
  // CONTROL (i): the pre-r2 store — the whole-file window reader and the per-event retry of a failed compaction
  const PRE_WIN = "    try { tail = sideTail(sidePath(adapterId, convId), SIDE_READ_BYTES, { strict }); } catch (e) { if (strict) throw e; return { lines: [], cut: false }; }";
  const PRE_GATE = '    if (size > SIDE_COMPACT_BYTES && !(failedAt !== undefined && size < failedAt + SIDE_KEEP_BYTES) && !(keptAt !== undefined && size < Math.min(keptAt + SIDE_KEEP_BYTES, SIDE_WINDOW_CAP)) && rewriteTake()) {';   // B-574d (r5680 / r5834): + the bound by the kept bytes and the pace — the pre-r2 store below has none of them
  ok(srcS.split(PRE_WIN).length === 2 && srcS.split(PRE_GATE).length === 2, 'CONTROL (i) setup: the window read and the compaction back-off are each present once');
  const preSrc = srcS.replace(PRE_WIN, "    try { tail = { text: fs.readFileSync(sidePath(adapterId, convId), 'utf-8'), cut: false }; } catch (e) { if (strict && e.code !== 'ENOENT') throw e; return { lines: [], cut: false }; }").replace(PRE_GATE, '    if (size > SIDE_COMPACT_BYTES) {');
  const PS = require(MUTCS.write(STORE, preSrc, 'side-pre-r2'));
  const preBad = await bytesLeg(PS, true);
  ok(!inWindow(preBad) && preBad[2].perEvent >= 2 * preBad[0].perEvent, `CONTROL (i): the pre-r2 store under a failing compaction reads the WHOLE growing log per event — more than a window, more as it grows (${fmt(preBad)}) — (b) would be red`);
  // CONTROL (ii): a store bound to the pre-r1 QUADRATIC compactSide (a closed world: the store copy requires the copy)
  const rxSrc = fs.readFileSync(path.join(REPO, 'src/channel-reactions.js'), 'utf-8');
  const qSrc = editAnchor(editAnchor(editAnchor(rxSrc,
    '    const order = new Set();   // first appearance, never removed (a key that fell to 0 and came back keeps its place)', '    const order = [];', "src/channel-reactions.js"),
    '      if (count > 0) { state.set(e.key, { count, by }); order.add(e.key); }', '      if (count > 0) { state.set(e.key, { count, by }); order.push(e.key); }', "src/channel-reactions.js"),
    '        if (!s) { s = { count: 0, by: [] }; state.set(x.key, s); order.add(x.key); }', '        if (!s) { s = { count: 0, by: [] }; state.set(x.key, s); if (!order.includes(x.key)) order.push(x.key); }', "src/channel-reactions.js");
  ok((qSrc.match(/order\.push/g) || []).length === 2 && verdictOf(qSrc.includes('order.includes(x.key)')), 'CONTROL (ii) setup: the pre-r1 quadratic compactSide was reconstructed (3 edits)');
  const qPath = MUTCS.write('src/channel-reactions.js', qSrc, 'compact-quadratic');
  const IMP = "const { compactSide } = require('./channel-reactions.js');";
  ok(srcS.split(IMP).length === 2, 'CONTROL (ii) setup: the store imports compactSide once');
  const qStorePath = MUTCS.write(STORE, srcS.replace(IMP, `const { compactSide } = require(${JSON.stringify(qPath)});`), 'side-quadratic');
  const cQ = sideCostJudge(qStorePath, qPath, 'quadratic');
  ok(!cQ.err && !cQ.ok && Number(cQ.r) > Number(cQ.bound), `CONTROL (ii): bound to the pre-r1 quadratic compaction the same count reads ×${Number(cQ.r).toFixed(2)} for the log ×${SIDE_COST_STEP} (the bound ${Number(cQ.bound).toFixed(2)}) — (c) would be red${cQ.err ? ` — ${cQ.err}` : ''}`, JSON.stringify(cQ));
}

// ⑫b verify r2 (MONEY): the custom-emoji picture cache's BOUND — the pictures live in the account's attachment LRU
// (`~emoji` — a name no conversation id spells), counted in its usage and evicted least-recently-used with the
// attachments at the account's budget; a picture used since outlives an older one
console.log('⑫b the custom-emoji picture cache: the account\'s attachment budget, LRU');
{
  const st = mk('emoji-lru');
  const MB = 1024 * 1024;
  const budget = 2 * MB;
  const e1 = await st.attachmentPut('a', '~emoji', 'party_parrot', { data: Buffer.alloc(300 * 1024, 1), name: 'party_parrot.png', mime: 'image/png' }, { budgetBytes: budget });
  const e2 = await st.attachmentPut('a', '~emoji', 'shipit', { data: Buffer.alloc(300 * 1024, 2), name: 'shipit.png', mime: 'image/png' }, { budgetBytes: budget });
  ok(st.attachmentUsage('a').bytes === 600 * 1024 && st.attachmentUsage('a').files === 2 && !String(e1.file).includes('party_parrot'), 'two custom-emoji pictures count in the ACCOUNT\'s attachment usage (their file names are hashes, never the key)', JSON.stringify(st.attachmentUsage('a')));
  await new Promise((r) => setTimeout(r, 5));
  st.attachmentGet('a', '~emoji', 'shipit');   // drawn since: the LRU keeps it
  await new Promise((r) => setTimeout(r, 5));
  const a1 = await st.attachmentPut('a', 'c', 'att-1', { data: Buffer.alloc(700 * 1024, 3), name: 'a.bin', mime: 'application/octet-stream' }, { budgetBytes: budget });
  const a2 = await st.attachmentPut('a', 'c', 'att-2', { data: Buffer.alloc(800 * 1024, 4), name: 'b.bin', mime: 'application/octet-stream' }, { budgetBytes: budget });
  const u = st.attachmentUsage('a');
  ok(u.bytes <= budget && [...(a1.evicted || []), ...(a2.evicted || [])].length === 1 && !st.attachmentGet('a', '~emoji', 'party_parrot') && !!st.attachmentGet('a', '~emoji', 'shipit') && !!st.attachmentGet('a', 'c', 'att-2'), `past the budget the least-recently-used picture goes first — the untouched emoji evicted, the one drawn since kept, the newest attachment kept (${Math.round(u.bytes / 1024)} KiB ≤ ${budget / 1024} KiB; evicted ${[...(a1.evicted || []), ...(a2.evicted || [])].length})`, JSON.stringify(u));
  st.close && st.close();
}

// ⑬ lane lark-threads (A1, 2026-10-01 — the owner's post: a Lark message stored BEFORE anyone answered it in a thread
// carries no thread id, and the log's dedup kept that first copy for ever; the later copy naming the thread was thrown
// away). THE PLACE DOOR: widen-only (null → the vendor's key / root; never the reverse, never another field), every append
// path offers its duplicates, every read serves the patched record, ONE write-hook event per widening, the side
// compaction keeps the patch, the log's trim folds it into the line and drops the side line. CONTROL: the pre-lane
// append (duplicates offered to nobody) loses the thread.
console.log('\n⑬ lane lark-threads: the place door (widen-only)');
{
  const R = require(path.join(REPO, 'src/channel-record.js'));
  const hooks = [];
  const st = S.createChannelStore({ dir: path.join(ROOT, 'place'), onWrite: (a, c, w) => hooks.push({ a, c, kind: w && w.kind, patched: w && w.patched }) });
  const root = { ...rec('g', 1), text: 'the post' };
  const reply = { ...rec('g', 2), replyTo: 'v1', threadKey: 'v1', root: 'v1', text: 'a quote' };   // a quote reply: a chain key
  await st.appendRecords('a', 'g', [root, reply, rec('g', 3)]);
  // the vendor's later copy of the root: it heads a topic now (the chat listing re-read / the walk's repeated root)
  const later = { ...root, threadKey: 'omt_born', text: 'EDITED TEXT', author: { id: 'x', name: 'Mallory', isSelf: false, isBot: false } };
  const a1 = await st.appendRecords('a', 'g', [later, rec('g', 4)]);
  const tail = st.readTail('a', 'g', { limit: 10 });
  const r1 = tail.find((r) => r.vendorId === 'v1');
  ok(a1.appended === 1 && a1.duplicates === 1 && a1.widened.length === 1 && a1.widened[0].vendorId === 'v1' && a1.widened[0].threadKey === 'omt_born' && r1.threadKey === 'omt_born' && r1.text === 'the post' && r1.author.name === 'U',
    '⑬ a later copy of a stored root that names its new thread WIDENS the stored place (threadKey null → omt_born) through appendRecords — the text and the author stay the first copy\'s (never any other field)', JSON.stringify({ a1, r1 }));
  const ph = hooks.filter((h) => h.kind === 'place');
  ok(ph.length === 1 && ph[0].a === 'a' && ph[0].c === 'g' && JSON.stringify(ph[0].patched) === JSON.stringify([{ vendorId: 'v1', threadKey: 'omt_born', root: null }]), '⑬ ONE write-hook event per widening, naming the patched message (the engine\'s caches and windows re-derive from it)', JSON.stringify(ph));
  // NEVER THE REVERSE, NEVER A KEY REPLACED: a copy without the thread, a copy naming ANOTHER thread, a chain key replaced
  const a2 = await st.appendRecords('a', 'g', [{ ...root, threadKey: null }, { ...root, threadKey: 'omt_other' }, { ...reply, threadKey: 'omt_x' }]);
  const t2 = st.readTail('a', 'g', { limit: 10 });
  ok(a2.widened.length === 0 && t2.find((r) => r.vendorId === 'v1').threadKey === 'omt_born' && t2.find((r) => r.vendorId === 'v2').threadKey === 'v1' && st.placesOf('a', 'g').size === 1,
    '⑬ widen-only: a copy without the thread, a copy naming another thread and a stored chain key are all no-ops (no side line, no flip)', JSON.stringify(a2.widened));
  // verify r1 F5: a copy naming ANOTHER thread than the stored one is refused (never changed) and SAID once per conversation
  {
    const warned = [];
    const st6 = S.createChannelStore({ dir: path.join(ROOT, 'place-conflict'), log: { warn: (m) => warned.push(String(m)), log() {} } });
    await st6.appendRecords('a', 'g', [{ ...root, threadKey: 'omt_first' }, rec('g', 2)]);
    const c1 = await st6.widenPlaces('a', 'g', [{ vendorId: 'v1', threadKey: 'omt_OTHER' }], { src: 'recheck' });
    const c2 = await st6.widenPlaces('a', 'g', [{ vendorId: 'v1', threadKey: 'omt_OTHER' }], { src: 'recheck' });
    const c3 = await st6.appendRecords('a', 'g', [{ ...root, threadKey: 'omt_THIRD' }]);
    const kept = st6.readTail('a', 'g', { limit: 5 }).find((r) => r.vendorId === 'v1').threadKey;
    ok(c1.widened.length === 0 && JSON.stringify(c1.conflicts) === JSON.stringify([{ vendorId: 'v1', stored: 'omt_first', offered: 'omt_OTHER' }]) && c2.conflicts.length === 1 && c3.widened.length === 0 && kept === 'omt_first' && warned.filter((w) => /DIFFERENT thread id/.test(w)).length === 1 && gateOf(/omt_first/.test(warned[0])) && verdictOf(/omt_OTHER/.test(warned[0])),
      '⑬ verify r1 F5: a copy naming another thread is refused by name (`conflicts`: stored + offered), the stored place never changes, and the door SAYS it once per conversation (three offers, one line)', JSON.stringify({ c1, c2: c2.conflicts, kept, warned }));
    st6.close();
  }
  // the DOOR directly: an unknown message is `unknown` (the caller ingests it); a root offered for a reply that lacks one
  const d1 = await st.widenPlaces('a', 'g', [{ vendorId: 'v-nope', threadKey: 'omt_z' }, { vendorId: 'v3', root: 'v3' }, { vendorId: 'v3', threadKey: 'omt_3' }], { src: 'walk' });
  ok(JSON.stringify(d1.unknown) === JSON.stringify(['v-nope']) && d1.widened.length === 1 && d1.widened[0].vendorId === 'v3' && d1.widened[0].threadKey === 'omt_3' && d1.widened[0].root === null,
    '⑬ the door judges only a STORED message (unknown ⇒ named back, never written); a root equal to the message is no root (no line); a second offer of one message is judged against the first\'s widening', JSON.stringify(d1));
  // EVERY READ serves the patch: findRecord, oldestRecord, search — and a fresh store over the same dir (a restart)
  const st2 = S.createChannelStore({ dir: path.join(ROOT, 'place') });
  const fr = st2.findRecord('a', 'g', 'v1'), od = st2.oldestRecord('a', 'g');
  {
    const sr = await st2.search('a', 'the post');
    ok(gateOf(fr) && fr.threadKey === 'omt_born' && gateOf(od) && od.vendorId === 'v1' && od.threadKey === 'omt_born' && sr.results.length === 1 && sr.results[0].threadKey === 'omt_born' && st2.readTail('a', 'g', { limit: 10 }).find((r) => r.vendorId === 'v3').threadKey === 'omt_3',
      '⑬ every reader serves the patched record — findRecord, oldestRecord, search, readTail — across a restart (the side line is the durable fact)', JSON.stringify({ fr: fr && fr.threadKey, od: od && od.threadKey, sr: sr.results.map((r) => r.threadKey) }));
  }
  // THE BYTES: the message line is untouched (append-only), the patch is ONE validated side line
  const logText = fs.readFileSync(st2.logPath('a', 'g'), 'utf-8');
  const sideL = fs.readFileSync(st2.sidePath('a', 'g'), 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  ok(!logText.includes('omt_born') && sideL.length === 2 && gateOf(sideL.every((x) => x.k === 'pl' && R.validateSide(x).ok)) && sideL.find((x) => x.msg === 'v3').src === 'walk',
    '⑬ the message log stays append-only (the line as first written); each widening is ONE validated `pl` side line naming where it came from', JSON.stringify(sideL));
  // THE SIDE COMPACTION KEEPS IT: 1+ MiB of reactions on another message — the place line survives, never "forgotten"
  const many = [];
  for (let i = 0; i < 9000; i++) many.push(R.validateSide({ k: 'rx', msg: 'v4', at: NOW + i, form: 'delta', op: i % 2 ? 'remove' : 'add', key: 'OK', actor: { id: `u${i % 300}`, name: 'Some One With A Long Name ' + i }, src: 'event' }).side);
  for (let i = 0; i < many.length; i += 500) await st2.appendSide('a', 'g', many.slice(i, i + 500));
  const st3 = S.createChannelStore({ dir: path.join(ROOT, 'place') });
  const sideAfter = fs.readFileSync(st3.sidePath('a', 'g'), 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  ok(fs.statSync(st3.sidePath('a', 'g')).size < S.SIDE_COMPACT_BYTES * 2 && sideAfter.filter((x) => x.k === 'pl').length === 2 && st3.readTail('a', 'g', { limit: 10 }).find((r) => r.vendorId === 'v1').threadKey === 'omt_born',
    '⑬ the side log\'s growth compaction (a reaction storm past 1 MiB) KEEPS the place lines — a patch is never forgotten like an old reaction', JSON.stringify({ size: fs.statSync(st3.sidePath('a', 'g')).size, pl: sideAfter.filter((x) => x.k === 'pl').length }));
  // THE TRIM FOLDS IT: the message line carries the place, the side line goes; the read is unchanged
  const tr = st3.trim('a', 'g');
  const log2 = fs.readFileSync(st3.logPath('a', 'g'), 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const side2 = fs.readFileSync(st3.sidePath('a', 'g'), 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const st4 = S.createChannelStore({ dir: path.join(ROOT, 'place') });
  ok(tr.folded === 2 && log2.find((r) => r.vendorId === 'v1').threadKey === 'omt_born' && log2.find((r) => r.vendorId === 'v3').threadKey === 'omt_3' && side2.filter((x) => x.k === 'pl').length === 0 && st4.placesOf('a', 'g').size === 0 && st4.readTail('a', 'g', { limit: 10 }).find((r) => r.vendorId === 'v1').threadKey === 'omt_born',
    '⑬ the log\'s trim FOLDS the patches into the message lines (temp + rename) and only then drops the side lines — the read is unchanged', JSON.stringify({ tr, pl: side2.filter((x) => x.k === 'pl') }));
  // the PREPEND path (an older page) offers its duplicates too
  const st5 = S.createChannelStore({ dir: path.join(ROOT, 'place-pre') });
  await st5.appendRecords('a', 'h', [rec('h', 10), rec('h', 11)]);
  const pp = await st5.prependRecords('a', 'h', [{ ...rec('h', 10), threadKey: 'omt_old' }, rec('h', 9, NOW - 500e3)]);
  ok(pp.appended === 1 && pp.widened.length === 1 && st5.readTail('a', 'h', { limit: 5 }).find((r) => r.vendorId === 'v10').threadKey === 'omt_old', '⑬ the backfill (prependRecords) offers its duplicates to the door as well', JSON.stringify(pp));
  // CONTROL: the pre-lane append — a duplicate offered to nobody — keeps the key-less first copy for ever
  const src = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf-8');
  const PRE = editAnchor(src, "if (set.has(r.vendorId) || inBatch.has(r.vendorId)) { duplicates++; if (set.has(r.vendorId) && (r.threadKey || r.root)) offers.push(r); continue; }", "if (set.has(r.vendorId) || inBatch.has(r.vendorId)) { duplicates++; continue; }", "src/channel-store.js", 'first');
  ok(PRE !== src, '⑬ CONTROL setup: the pre-lane append (duplicates offered to nobody) was reconstructed from the shipped bytes');
  const PS = require(MUTCS.write('src/channel-store.js', PRE, 'place-pre-lane'));
  const sc = PS.createChannelStore({ dir: path.join(ROOT, 'place-ctl') });
  await sc.appendRecords('a', 'g', [root]);
  await sc.appendRecords('a', 'g', [later]);
  ok(sc.readTail('a', 'g', { limit: 5 })[0].threadKey === null && sc.placesOf('a', 'g').size === 0, '⑬ CONTROL: through the pre-lane append the later copy naming the thread is thrown away — the root never heads its topic (the owner\'s post)');
  for (const x of [st, st2, st3, st4, st5, sc]) x.close();
}

// ── ⑩ THE TREE IS NEVER WRITTEN (B-0220 generalized, batch r1) ──
// Measured HERE, while every patched copy this run made still exists (the exit
// handlers remove them — a census taken after exit passes on the pre-fix
// placement too). The copies used to be SIBLINGS inside src/ (gitignored, so
// a plain `git status` never saw them) and any suite scanning src/ beside this
// one counted them as product code; they are written to this process's scratch
// dir now (scripts/mutant-copy.mjs).
console.log('\n⑬ the incremental index write (B-f32b verify r1): an async update, a row born past the door, the map order');
{
  const src = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf-8');
  const qlog = { log() {}, info() {}, warn() {}, error() {} };
  const RT = (k, v) => (k.startsWith('_') ? undefined : v);
  const disk = (dir) => fs.readFileSync(path.join(dir, 'index.json'), 'utf-8');
  // the gates' drift census (VIBESPACE_CHANNELS_INDEX_VERIFY) rewrites a drifted write whole — it would heal the controls below
  const verifyEnv = process.env.VIBESPACE_CHANNELS_INDEX_VERIFY; delete process.env.VIBESPACE_CHANNELS_INDEX_VERIFY;
  const legs = async (M, tag) => {
    const res = {};
    { // (a) an async update fn, a write inside its await, the fn changes its row after it
      const dir = path.join(ROOT, `ir1-async-${tag}`); fs.mkdirSync(dir, { recursive: true });
      const st = M.createChannelStore({ dir, log: qlog });
      await st.index.update(() => { st.index.entry('a', 'c0').title = 'boot'; }); st.index.flush();
      await st.index.update(() => { st.index.entry('a', 'c1').unread = 5; });   // a write is owed (the flush below is a real one)
      await st.index.update(async () => { const en = st.index.entry('a', 'c2'); en.v = 1; await new Promise((r) => setTimeout(r, 1)); st.index.flush(); en.v = 2; });
      st.index.flush();
      res.async = JSON.parse(disk(dir)).conversations['a/c2'].v;
      st.close();
    }
    { // (b) a row BORN outside entry() (the one-door rule broken): one sweep cycle writes it
      const dir = path.join(ROOT, `ir1-born-${tag}`); fs.mkdirSync(dir, { recursive: true });
      const st = M.createChannelStore({ dir, log: qlog });
      await st.index.update(() => { for (let i = 0; i < 600; i++) st.index.entry('a', 'c' + i); }); st.index.flush();
      st.index.live()['a/ghost'] = { key: 'a/ghost', id: 'ghost', adapterId: 'a', title: 'born past the door' };
      for (let i = 0; i < 3; i++) st.index.sweep();
      st.index.flush();
      res.born = !!JSON.parse(disk(dir)).conversations['a/ghost'];
      st.close();
    }
    { // (c) the file keeps the map's order: a row removed + re-born in one write window; a touch before a birth
      const dir = path.join(ROOT, `ir1-order-${tag}`); fs.mkdirSync(dir, { recursive: true });
      const st = M.createChannelStore({ dir, log: qlog });
      await st.index.update(() => { for (let i = 0; i < 600; i++) st.index.entry('a', 'c' + i); }); st.index.flush();
      await st.index.update(() => { const r = st.index.rows(); delete r['a/c20']; st.index.touch('a/c20'); st.index.entry('a', 'c20').title = 'reborn'; });
      st.index.flush();
      res.reborn = disk(dir) === JSON.stringify(st.index.snapshot(), RT, 1);
      await st.index.update(() => { st.index.touch('a/x'); st.index.entry('a', 'y'); st.index.entry('a', 'x'); });
      st.index.flush();
      res.early = disk(dir) === JSON.stringify(st.index.snapshot(), RT, 1);
      st.close();
    }
    return res;
  };
  const head = await legs(S, 'head');
  ok(head.async === 2, `⑬ an async update fn whose await saw a write: the next write carries the row's LAST state (disk v=${head.async}, memory 2) — the update's rows are marked again at its end`);
  ok(verdictOf(head.born), '⑬ a row born outside entry() reaches the disk within one sweep cycle (the cycle end counts the map against the cached chunks)');
  ok(gateOf(head.reborn) && verdictOf(head.early), `⑬ the incremental file = the whole-file bytes when a row is removed + re-born (${head.reborn}) and when a row is touched before its birth (${head.early})`);
  const DONE = "const done = () => { curTouch = null; if (t.all) { touchAll('update reached the whole map'); } else for (const k of t) { dirtyKeys.add(k); fire(k); } };";
  const CYCLE = /\n    \/\/ verify r1: a row BORN outside `entry\(\)`[^\n]*\n    const bornOutside = [^\n]*\n    if \(bornOutside !== undefined\) \{[^\n]*\n[^\n]*\n[^\n]*\n    \}/;   // B-360d unit 1: the check found beside the rows owed to the next write
  // B-360d found holder 4's follow (lane bl-loop-b, 主开发 r5065 / r5544): entry()'s re-birth guard has TWO halves since that
  // follow: the row's old place in the laid-out chunks, or in a sliced apply's Set still in flight (warm.keys). The order control
  // below cuts the WHOLE line, both halves, and its witness says so. Its legs (c) reach the laid-out half: a 600-row index is laid
  // out in its own turn (WALK_SYNC_ROWS 4 000), so no sliced apply runs. The sliced apply's half has its own leg and red control
  // in test-channel-index-births ②b («a guard that knows the chunks only»)
  const REBORN = /\n      if \(layout && \(layout\.chunkOf\.has\(key\) \|\| \(warm && warm\.keys && warm\.keys\.has\(key\)\)\)\) touchAll\([^\n]*/;
  const TOUCH = /  function touch\(key\) \{[^\n]*/;
  ok(gateOf(src.includes(DONE)) && gateOf(CYCLE.test(src)) && gateOf(REBORN.test(src)) && verdictOf(TOUCH.test(src)), '⑬ fixture: the three rules are where the controls cut them');
  const ma = await legs(require(MUTCS.write('src/channel-store.js', editAnchor(src, DONE, 'const done = () => { curTouch = null; if (t.all) fire(null); else for (const k of t) fire(k); };', "src/channel-store.js"), 'ir1-nore-mark')), 'm-async');
  ok(ma.async === 1, `⑬ CONTROL: the rows NOT marked again at the update's end — the disk keeps the row as the await left it (v=${ma.async}) — red`);
  const mb = await legs(require(MUTCS.write('src/channel-store.js', editAnchor(src, CYCLE, '', "src/channel-store.js"), 'ir1-nocount')), 'm-born');
  ok(!mb.born, '⑬ CONTROL: the sweep without the cycle-end count — the row born past the door never reaches the disk — red');
  const noOrder = editAnchor(editAnchor(src, REBORN, '', "src/channel-store.js"), TOUCH, '  function touch(key) { touchKey(String(key)); }', "src/channel-store.js");
  ok(!noOrder.includes("touchAll('a row re-born") && !noOrder.includes('layout.chunkOf.has(key)') && !noOrder.includes('warm.keys.has(key)'), '⑬ fixture: the order control\'s copy cuts the WHOLE re-birth rule: both halves of entry()\'s guard (the laid-out chunk, the sliced apply\'s Set) are gone from it');
  const mc = await legs(require(MUTCS.write('src/channel-store.js', noOrder, 'ir1-noorder')), 'm-order');
  ok(!mc.reborn && !mc.early, `⑬ CONTROL: without the re-birth / missing-row touch rules the file's order departs from the whole-file bytes (re-born ${mc.reborn}, touched early ${mc.early}) — red`);
  if (verifyEnv !== undefined) process.env.VIBESPACE_CHANNELS_INDEX_VERIFY = verifyEnv;
}

// ── ⑭ THE POLL STAMPS LEAVE THE ROW (design 011 lane 2, 2026-10-03) ──
// userW's 87 MB index was rewritten whole about every 2.3 s: every pass stamped lastPollAt / lastScanAt / walkStartedAt
// into its row, so a pass that brought nothing still dirtied the file. They live in poll-stamps.json now (memory first,
// the journal's compaction since B-360d), the row serializer omits them, a write whose bytes equal the last one is skipped,
// a legacy row is read and healed. Every rule has a patched-copy control. THE JOURNAL (the 2.369.203 heavy run's
// test-channels-e2e ⑰): each set appends one line to poll-stamps.log, folded by the side file's write and replayed at the
// start — a kill -9 before the side file's write keeps every stamp (a lost one read as "never polled": a restored window
// fetched it at once as the owner's, ahead of discovery, and a vendor's rate refusal held the new conversations back).
console.log('\n⑭ design 011 lane 2: the poll stamps leave the row — a quiet pass writes nothing');
{
  const src = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf-8');
  const RT = (k, v) => (k.startsWith('_') ? undefined : v);
  const verifyEnv = process.env.VIBESPACE_CHANNELS_INDEX_VERIFY; delete process.env.VIBESPACE_CHANNELS_INDEX_VERIFY;
  const say = [];
  const slog = { log() {}, info() {}, warn: (...a) => say.push(a.join(' ')), error() {} };
  const T = Date.UTC(2026, 9, 3, 2, 0, 0);
  const ino = (f) => { try { return fs.statSync(f).ino; } catch { return null; } };
  const seed = async (st, n = 600) => { await st.index.update(() => { for (let i = 0; i < n; i++) Object.assign(st.index.entry('a', 'c' + i), { title: 't' + i, lastAt: T - i }); }); st.index.flush(); };
  // the engine's ingest update for a pass that brought nothing (src/server/channels-engine.js, "the index SECOND")
  const quietPass = (st, ids, t, inRow) => st.index.update(() => {
    for (const id of ids) {
      const en = st.index.entry('a', id);
      en.lane = { ...en.lane, via: 'poll' };
      if (inRow) { en.lane.lastPollAt = t; en.lane.walkStartedAt = t; } else st.stamps.set(en.key, { lastPollAt: t, walkStartedAt: t });
      if (en.lane.lastError) delete en.lane.lastError;
    }
  });
  const logLines = (f) => { try { return fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).length; } catch { return 0; } };
  const logBytes = (f) => { try { return fs.statSync(f).size; } catch { return 0; } };
  const quietRun = async (M, tag, inRow) => {
    const dir = path.join(ROOT, `qs-${tag}`); fs.mkdirSync(dir, { recursive: true });
    const st = M.createChannelStore({ dir, log: slog });
    await seed(st);
    const w0 = st.index.flushStats().writes, i0 = ino(st.indexFile);
    for (let p = 1; p <= 10; p++) { await quietPass(st, ['c1', 'c300', 'c599'], T + p * 5e3, inRow); st.index.flush(); }
    const fs1 = st.index.flushStats();
    await st.stamps.written();
    const r = { writes: fs1.writes - w0, skipped: fs1.skipped, sameFile: ino(st.indexFile) === i0, lastOnDisk: fs.readFileSync(st.indexFile, 'utf8').includes(String(T + 50e3)), stamp: st.stamps.lane(st.index.peek('a/c300')).lastPollAt, disk: fs.readFileSync(st.indexFile, 'utf8') === JSON.stringify(st.index.snapshot(), RT, 1), journal: logLines(path.join(dir, 'poll-stamps.log')), jbytes: logBytes(path.join(dir, 'poll-stamps.log')) };   // 主开发 r2287 (3): the journal FILE, never the store's own counter
    st.close();
    return r;
  };
  const head = await quietRun(S, 'head', false);
  // B-360d unit 1 (line 267, 主开发 r2081): a quiet pass makes no journal line and owes the index nothing, so flush() asks no write
  // at all — the law judged: no index write, the inode kept, the stamp journal's lines (the equal-bytes skip is not met on this road — its own scene below)
  ok(head.writes === 0 && gateOf(head.sameFile) && head.stamp === T + 50e3 && head.journal >= 3 && head.journal <= 30, `⑭ ten passes that bring nothing (three rows each, the engine's own update shape): ${head.writes} index writes, the same file (inode kept), ${head.skipped} flushes skipped; the last stamp reads back through stamps.lane(); the journal FILE holds the three rows' stamps, those of one append a line a row (poll-stamps.log read back: ${head.journal} lines, ${head.jbytes} bytes)`, JSON.stringify(head));
  const headRow = await quietRun(S, 'head-inrow', true);
  ok(headRow.writes === 0 && headRow.stamp === T + 50e3 && verdictOf(headRow.disk), `⑭ a pass that still stamps the ROW (a write past the door) is healed where the row is serialized and at the update's end (主开发 r2081): ${headRow.writes} writes, the stamp taken into the side map, the file = the whole-file bytes`, JSON.stringify(headRow));
  const KEEP = ['  const s = JSON.stringify(value, INDEX_KEYS, 1);', '  const s = JSON.stringify(value, RUNTIME_KEYS, 1);'];
  const HEAL = ['      healRow(k, conv[k]);\n', ''];
  const HEAL2 = ['      if (has) healRow(k, conv[k]);\n', ''];   // 主开发 r2081: the update's end heals too
  const SKIP = ['    if (!bytesOwed && top === lastTop) { flushStats.skipped++; return null; }\n', ''];
  const QUIET = ['      if (prev !== undefined && prev === f) continue;', '      void 0;'];   // B-360d unit 1: the journal's compare — the first wall a quiet pass meets
  const CLOSE = ['    flush({ stop: true });\n    stampsFlush();\n', '    flush({ stop: true });\n'];   // row B-f37d A1 (主开发 r6728): the stop's index write is flush({stop:true}) now (the journal first; no whole serialization)
  // channel-store-off-loop (.407 cure): THE ORDER LAW kept, its carrier changed — a healed stamp reaches the disk in the
  // JOURNAL. Since row B-e5ba both are the store writer's, and the product hands the journal's line over first; that it is ON THE DISK before the
  // index is what `stamps.written()` waits for, here. A kill between the two may lose the healed stamps: they read as «never polled». The control cuts that line.
  const OWED = ['    if (took.length) noteLines(took);', '    if (took.length && false) noteLines(took);'];
  const LOADHEAL = ['if (healRow(k, conv[k])) healCount++; ', ''];   // r12339: the load's heal is healKeys' body (the open's, and the stepped read's landing's)
  const PRUNE = ['    if (!hasOwn(conv, k)) { stampMap.delete(k); return null; }\n', ''];   // B-360d: ONE helper for the sliced and the whole road
  const BIRTH = ['      if (stampMap.delete(key)) { stampsDirty = true; stampSeq++; stampsSince.add(key); noteLines(key); }   // design 011 lane 2: a row born under a key that left keeps none of its stamps — B-360d (r4642 (3)): a change of that key for the compaction\'s window (its removal line kept by the fold)\n', ''];
  const SAID = ['      else if (lost) warn(', '      else if (lost && false) warn('];
  const JOURNAL = ['    noteLines(k);   // B-360d: QUIET IS FREE', '    // B-360d: QUIET IS FREE'];   // B-360d: the side file is the journal's compaction
  const REPLAY = ['      if (Object.keys(st).length) stampMap.set(a[0], st); else stampMap.delete(a[0]);\n', ''];
  const FOLD = ['  function oweFold(after) {\n', '  function oweFold(after) { foldLanded(after); return;\n'];   // the fold is owed by the side file's LANDED callback (stampsWritten)
  const cuts = { KEEP, HEAL, HEAL2, SKIP, QUIET, CLOSE, OWED, LOADHEAL, PRUNE, BIRTH, SAID, JOURNAL, REPLAY, FOLD };
  const missing = Object.entries(cuts).filter(([, [from]]) => src.split(from).length !== 2).map(([k]) => k);
  ok(!missing.length, `⑭ CONTROL setup: the fourteen rules are where the controls cut them (missing: ${missing.join(', ') || 'none'})`);
  const cutFile = (tag, ...cs) => MUTCS.write('src/channel-store.js', cs.reduce((s, [from, to]) => editAnchor(s, from, to, "src/channel-store.js"), src), tag);
  const cut = (tag, ...cs) => require(cutFile(tag, ...cs));
  const c1 = await quietRun(cut('qs-inrow', KEEP, HEAL, HEAL2), 'c-inrow', true);
  // lane mirror-green-channels (the Actions mirror, 2.369.204): the rewrite is witnessed by its BYTES (the tenth pass's
  // stamp in the file), never by the inode number. An ext4 /tmp (the runner's) hands a freed inode to the next tmp file:
  // the ten tmp + rename writes alternate between TWO numbers and the tenth lands on the first again (measured on ext4:
  // 8783115, 8783114, … 8783114 = i0), so `!sameFile` read "never rewritten" there; tmpfs (this machine's /tmp) never
  // reuses one. (`sameFile` stays the witness of NO write above: no rename, no new inode, on any filesystem.)
  ok(c1.writes === 10 && verdictOf(c1.lastOnDisk), `⑭ CONTROL: the stamp back in the row (kept by the serializer, never healed) — each of the ten quiet passes rewrites the index (${c1.writes} writes, the tenth pass's stamp in the file on disk) — red`, JSON.stringify(c1));
  // B-360d unit 1 (the r2061 chain's fresh read): the journal's compare is the ONE wall a quiet pass meets — cut, each pass
  // makes a journal line, the flush after it writes the index whole, and the line's seq moves the index's actsSeq (a
  // top-level field), so the equal-bytes skip never matches here
  const c2 = await quietRun(cut('qs-nocmp', QUIET), 'c-nocmp', false);
  ok(c2.writes === 10, `⑭ CONTROL: without the journal's compare the same quiet passes write ${c2.writes} times (each makes a journal line; the flush after it writes the index whole) — red`);
  // THE EQUAL-BYTES SKIP, its own scene: an update that reaches the whole map and changes nothing owes a whole write whose
  // bytes equal the last write's — skipped (QUIET IS FREE), ten times; the control cuts the skip
  const wholeQuiet = async (M, tag) => {
    const dir = path.join(ROOT, `qw-${tag}`); fs.mkdirSync(dir, { recursive: true });
    const st = M.createChannelStore({ dir, log: slog });
    await seed(st);
    const f0 = st.index.flushStats(), i0 = ino(st.indexFile);
    for (let p = 0; p < 10; p++) { await st.index.update((v) => { void v.conversations; }); st.index.flush(); }
    const f1 = st.index.flushStats();
    const r = { writes: f1.writes - f0.writes, skipped: (f1.skipped || 0) - (f0.skipped || 0), sameFile: ino(st.indexFile) === i0 };
    st.close();
    return r;
  };
  const wq = await wholeQuiet(S, 'head');
  ok(wq.writes === 0 && wq.skipped >= 10 && verdictOf(wq.sameFile), `⑭ ten updates that reach the whole map and change nothing: ${wq.writes} index writes, ${wq.skipped} skipped as equal bytes, the same file (inode kept)`, JSON.stringify(wq));
  const c3 = await wholeQuiet(cut('qw-noskip', SKIP), 'c-noskip');
  ok(c3.writes === 10, `⑭ CONTROL: without the equal-bytes skip the same ten updates write the index ${c3.writes} times — red`, JSON.stringify(c3));

  // the stamps survive a restart; the side file is not written per stamp — close() writes it
  const restartRun = async (M, tag) => {
    const dir = path.join(ROOT, `qr-${tag}`); fs.mkdirSync(dir, { recursive: true });
    const st = M.createChannelStore({ dir, log: slog });
    await seed(st, 40);
    await quietPass(st, ['c3', 'c7'], T + 1000, false);
    st.stamps.set('a/c9', { lastScanAt: T + 2000 });
    st.index.flush();
    await st.stamps.written();
    const before = fs.existsSync(st.stamps.file), writesBefore = (st.stamps.stats() || {}).writes || 0;   // B-360d: a store with no side file writes one once its journal holds a line
    st.close();
    const logBytes = fs.existsSync(st.stamps.log) ? fs.statSync(st.stamps.log).size : 0;   // the journal, folded by close()'s write
    const re = M.createChannelStore({ dir, log: slog });
    const g = (k) => re.stamps.lane(re.index.peek(k));
    let shape = null;
    try { const j = JSON.parse(fs.readFileSync(re.stamps.file, 'utf8')); shape = JSON.stringify(j.fields) + Object.keys(j.stamps).sort().join(','); } catch { }
    const r = { before, writesBefore, logBytes, c3: g('a/c3').lastPollAt, c7w: g('a/c7').walkStartedAt, c9: g('a/c9').lastScanAt, none: g('a/c5').lastPollAt ?? null, shape };
    re.close();
    return r;
  };
  const rh = await restartRun(S, 'head');
  ok(rh.writesBefore <= 1 && rh.logBytes === 0 && rh.c3 === T + 1000 && rh.c7w === T + 1000 && rh.c9 === T + 2000 && rh.none === null && rh.shape === '["lastPollAt","lastScanAt","walkStartedAt"]a/c3,a/c7,a/c9', '⑭ the stamps survive a restart (lastPollAt, walkStartedAt, lastScanAt read back; an unstamped row stays unstamped); the side file is not written per stamp — close() writes it and folds the journal (0 bytes left)', JSON.stringify(rh));
  const rc = await restartRun(cut('qr-noclose', CLOSE), 'c-noclose');
  ok(rc.c3 === T + 1000 && rc.logBytes > 0, `⑭ CONTROL: close() without the side file's write — the journal is left unfolded (${rc.logBytes} bytes; the stamps read back only by replaying it) — red`, JSON.stringify(rc));
  const rf = await restartRun(cut('qr-nofold', FOLD), 'c-nofold');
  ok(rf.c3 === T + 1000 && rf.logBytes > 0, `⑭ CONTROL: the side file written without the fold — every journal line stays behind it (${rf.logBytes} bytes, replayed again at every start, growing) — red`, JSON.stringify(rf));

  // THE JOURNAL: a process KILLED (SIGKILL, its own) after three passes' stamps and before the side file's first write
  const killRun = async (file, tag, { tear = false } = {}) => {
    const dir = path.join(ROOT, `qk-${tag}`); fs.mkdirSync(dir, { recursive: true });
    const child = `(async () => { const M = require(${JSON.stringify(file)}); const st = M.createChannelStore({ dir: ${JSON.stringify(dir)}, log: { log() {}, info() {}, warn() {}, error() {} } });
      await st.index.update(() => { for (let i = 0; i < 40; i++) st.index.entry('a', 'c' + i).title = 't' + i; }); st.index.flush();
      for (let p = 1; p <= 3; p++) for (let i = 0; i < 40; i++) st.stamps.set('a/c' + i, { lastPollAt: ${T} + p * 1000 + i, walkStartedAt: ${T} + p * 1000 });
      await st.stamps.written(); process.kill(process.pid, 'SIGKILL'); })()`;   // what a kill takes before the writer's answer is polled once more (主开发 r18781)
    const k = spawnSync(process.execPath, ['-e', child], { encoding: 'utf8', timeout: 30e3 });
    if (tear) fs.appendFileSync(path.join(dir, 'poll-stamps.log'), '["a/c39",' + (T + 9000));   // a line the kill cut short
    const M = require(file);
    const n0 = say.length;
    const re = M.createChannelStore({ dir, log: slog });
    const g = (i) => re.stamps.lane(re.index.peek('a/c' + i));
    const r = { signal: k.signal, side: fs.existsSync(re.stamps.file), exact: 0, walk: 0, torn: (re.stamps.stats().journal || {}).torn || 0, said: say.slice(n0).find((w) => /poll-stamps\.log/.test(w)) || '' };
    for (let i = 0; i < 40; i++) { if (g(i).lastPollAt === T + 3000 + i) r.exact++; if (g(i).walkStartedAt === T + 3000) r.walk++; }
    if (tear) {   // the next set after a torn tail starts on its own line, and a second kill keeps it
      re.stamps.set('a/c0', { lastPollAt: T + 7000 }); await re.stamps.written();
      const re2 = M.createChannelStore({ dir, log: slog });
      r.after = re2.stamps.get('a/c0').lastPollAt || null; r.torn2 = (re2.stamps.stats().journal || {}).torn;
      re2.close();
    }
    re.close();
    return r;
  };
  const kh = await killRun(path.join(REPO, 'src/channel-store.js'), 'head');
  ok(kh.signal === 'SIGKILL' && !kh.side && kh.exact === 40 && kh.walk === 40 && kh.torn === 0, `⑭ THE JOURNAL: a process killed (SIGKILL) after three passes' stamps, before the side file's first write — the next start reads all ${kh.exact} of 40 last poll instants back (walkStartedAt ${kh.walk}/40), no side file needed`, JSON.stringify(kh));
  const kt = await killRun(path.join(REPO, 'src/channel-store.js'), 'tear', { tear: true });
  ok(kt.exact === 40 && kt.torn === 1 && gateOf(/1 line\(s\) unreadable/.test(kt.said)) && kt.after === T + 7000 && kt.torn2 === 1, `⑭ …a line the kill cut short is skipped, counted and said ("${kt.said.slice(0, 120)}"), its conversation keeping its older instant; the next stamp after it starts on its own line and survives a second kill`, JSON.stringify(kt));
  const kj = await killRun(cutFile('qk-nojournal', JOURNAL), 'c-nojournal');
  ok(kj.signal === 'SIGKILL' && kj.exact === 0, `⑭ CONTROL: no journal (the side file alone: with no journal line its compaction never comes due, B-360d) — the same kill loses every stamp (${kj.exact} of 40 read back): each row "never polled" after the restart — red`, JSON.stringify(kj));
  const kr = await killRun(cutFile('qk-noreplay', REPLAY), 'c-noreplay');
  ok(kr.exact === 0, `⑭ CONTROL: the journal written but not replayed at the start — ${kr.exact} of 40 read back — red`, JSON.stringify(kr));

  // a legacy row (an index written before this lane) is read, said, and healed: its stamps are in the JOURNAL (one line-up at the load, waited for
  // by `stamps.written()`), and the index is written without them
  const legacyRun = async (M, tag, { kill = false } = {}) => {
    const dir = path.join(ROOT, `ql-${tag}`); fs.mkdirSync(dir, { recursive: true });
    const legacy = { v: 1, updatedAt: T, conversations: {} };
    for (let i = 0; i < 300; i++) legacy.conversations[`a/l${i}`] = { key: `a/l${i}`, id: `l${i}`, adapterId: 'a', title: 'l' + i, lane: { via: 'poll', lastPushAt: null, lastPollAt: T - i * 1000, lastScanAt: null, walkStartedAt: T - i * 1000 - 5, firstSeenByPoll: 0, firstSeenTotal: 0 } };
    fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify(legacy, null, 1));
    const n0 = say.length;
    const st = M.createChannelStore({ dir, log: slog });
    const read = st.stamps.lane(st.index.peek('a/l7')).lastPollAt;
    await st.stamps.written();
    const jl = (() => { try { return fs.readFileSync(st.stamps.log, 'utf8').split('\n').filter(Boolean); } catch { return []; } })();   // BEFORE any index write
    await st.index.update(() => { st.index.entry('a', 'l1').title = 'changed'; });   // one real change: the index is written
    st.index.flush();
    const disk = fs.readFileSync(st.indexFile, 'utf8');
    const r = { read, said: say.slice(n0).some((w) => /poll times taken out of index\.json/.test(w)), stripped: !/lastPollAt|walkStartedAt|lastScanAt/.test(disk), journalFirst: jl.length === 300 && jl.some((l) => l.startsWith(`["a/l7",${T - 7000},`)), side: fs.existsSync(st.stamps.file) };
    if (!kill) st.close();   // kill: the process dies right after that index write (no close)
    const re = M.createChannelStore({ dir, log: slog });
    r.after = re.stamps.lane(re.index.peek('a/l7')).lastPollAt; r.walk = re.stamps.lane(re.index.peek('a/l299')).walkStartedAt;
    re.close();
    return r;
  };
  const lh = await legacyRun(S, 'head', { kill: true });
  ok(lh.read === T - 7000 && gateOf(lh.said) && gateOf(lh.stripped) && gateOf(lh.journalFirst) && lh.after === T - 7000 && lh.walk === T - 299000 - 5, '⑭ a legacy row is read (through stamps.lane()), said once, and healed: its first index write carries no stamp, and the journal, once it has said that it is written, holds all 300 healed stamps', JSON.stringify(lh));
  const lc = await legacyRun(cut('ql-noowed', OWED), 'c-noowed', { kill: true });
  ok(gateOf(lc.stripped) && !lc.after, `⑭ CONTROL: the heal not journaled — the index written without the stamps, killed right after it, the legacy stamps are gone (lastPollAt ${lc.after}) — red`);
  const lc2 = await legacyRun(cut('ql-noheal', HEAL, LOADHEAL), 'c-noheal');
  ok(gateOf(lc2.stripped) && !lc2.after, `⑭ CONTROL: no heal — the legacy stamp reads (${lc2.read}) until the first write drops it from the file, and the restart has none (${lc2.after}) — red`);

  // a stamp for a conversation that LEFT the index leaves with it; a row re-born under its key starts unstamped
  const leftRun = async (M, tag) => {
    const dir = path.join(ROOT, `qx-${tag}`); fs.mkdirSync(dir, { recursive: true });
    const st = M.createChannelStore({ dir, log: slog });
    await seed(st, 20);
    st.stamps.set('a/c4', { lastPollAt: T }); st.stamps.set('a/c5', { lastPollAt: T });
    await st.index.update(() => { const r = st.index.rows(); delete r['a/c4']; delete r['a/c5']; st.index.touch('a/c4'); st.index.touch('a/c5'); });
    await st.index.update(() => { st.index.entry('a', 'c5').title = 'reborn'; });   // re-born before the side file's next write
    st.stamps.flush();
    const side = JSON.parse(fs.readFileSync(st.stamps.file, 'utf8')).stamps;
    const r = { c4: 'a/c4' in side, c5: 'a/c5' in side, reborn: st.stamps.lane(st.index.peek('a/c5')).lastPollAt ?? null };
    st.close();
    return r;
  };
  const xh = await leftRun(S, 'head');
  ok(!xh.c4 && !xh.c5 && xh.reborn === null, '⑭ a stamp for a conversation that left the index leaves the side file with it; a row re-born under the key starts unstamped (due by its own cadence)', JSON.stringify(xh));
  const xp = await leftRun(cut('qx-noprune', PRUNE), 'c-noprune');
  ok(verdictOf(xp.c4), '⑭ CONTROL: no prune — the side file keeps the stamp of a conversation the index no longer holds — red');
  const xb = await leftRun(cut('qx-nobirth', BIRTH), 'c-nobirth');
  ok(xb.reborn === T, `⑭ CONTROL: no birth rule — the re-born row inherits the departed row's stamp (${xb.reborn}) — red`);

  // the side file deleted: the next start SAYS it, by count
  const lostRun = async (M, tag) => {
    const dir = path.join(ROOT, `qd-${tag}`); fs.mkdirSync(dir, { recursive: true });
    const st = M.createChannelStore({ dir, log: slog });
    await seed(st, 30); await quietPass(st, ['c1', 'c2'], T, false); st.close();
    fs.rmSync(st.stamps.file);
    const n0 = say.length;
    const re = M.createChannelStore({ dir, log: slog });
    const r = { line: say.slice(n0).find((w) => /poll-stamps\.json was not read/.test(w)) || '', lost: re.stamps.stats().lostAtLoad };
    re.close();
    return r;
  };
  const dh = await lostRun(S, 'head');
  ok(gateOf(/30 conversation\(s\) carry no last-poll time: each is due at once, and the vendor's budget paces the re-poll/.test(dh.line)) && dh.lost === 30, `⑭ the side file deleted: the next start says it — "${dh.line.slice(0, 170)}"`);
  const dc = await lostRun(cut('qd-nosay', SAID), 'c-nosay');
  ok(!dc.line, '⑭ CONTROL: the line cut — a start that lost every poll time is silent — red');

  // verify r1 (A10): a FOREIGN-shaped side file (another `v`, its columns renamed or gone, entries that are not lists) is
  // never read as "no stamps" in silence — HELD as damaged like every family (B-f276 1b: kept where it is, never set aside), or counted
  const foreignRun = async (M, tag) => {
    const out = {};
    const bodies = { v2: { v: 2, fields: ['pollAt', 'scanAt', 'walkAt'], stamps: { 'a/c1': [T, T, T] } }, nofields: { v: 1, fields: [], stamps: { 'a/c1': [T] } }, entries: { v: 1, fields: ['lastPollAt', 'lastScanAt', 'walkStartedAt'], stamps: { 'a/c1': { lastPollAt: T }, 'a/c2': [T, null, null] } } };
    for (const [name, body] of Object.entries(bodies)) {
      const dir = path.join(ROOT, `qf-${tag}-${name}`); fs.mkdirSync(dir, { recursive: true });
      const st = M.createChannelStore({ dir, log: slog }); await seed(st, 5); st.close();
      fs.writeFileSync(st.stamps.file, JSON.stringify(body));
      const n0 = say.length;
      const re = M.createChannelStore({ dir, log: slog });
      out[name] = { said: say.slice(n0).some((w) => /poll-stamps\.json/.test(w) && /no last-poll time/.test(w)), held: (re.quarantined || []).some((q) => q.file === 'poll-stamps.json' && q.held && q.kind === 'damaged'), aside: fs.readdirSync(dir).some((f) => /^poll-stamps\.json\.(corrupt|damaged)-/.test(f)), c2: (re.stamps.get('a/c2') || {}).lastPollAt || null };
      re.close();
      out[name].kept = fs.readFileSync(st.stamps.file, 'utf8') === JSON.stringify(body);   // after the close: nothing wrote over it
    }
    return out;
  };
  const fh = await foreignRun(S, 'head');
  ok(gateOf(fh.v2.held) && gateOf(fh.v2.kept) && !fh.v2.aside && gateOf(fh.nofields.held) && gateOf(fh.nofields.kept) && !fh.nofields.aside && gateOf(fh.entries.said) && !fh.entries.held && !fh.entries.aside && fh.entries.c2 === T, `⑭ a foreign-shaped poll-stamps.json (v 2 / no columns) is HELD as damaged — kept where it is, never set aside or written over (B-f276 1b); a v1 entry that is not a list is counted, the readable ones kept: ${JSON.stringify(fh)}`);
  const VALID = ["v.v === 1 && Array.isArray(v.fields) && v.fields.includes('lastPollAt') && v.stamps", 'Array.isArray(v.fields) && v.stamps'];
  const UNREAD = ['      if (!Array.isArray(arr)) { unreadStamps++; continue; }\n', '      if (!Array.isArray(arr)) continue;\n'];
  ok(verdictOf([VALID, UNREAD].every(([from]) => src.split(from).length === 2)), '⑭ CONTROL setup: the foreign-shape rules are where the control cuts them');
  const fc = await foreignRun(cut('qf-loose', VALID, UNREAD), 'c-loose');
  ok(!fc.v2.said && !fc.v2.held && !fc.nofields.said && !fc.nofields.held && !fc.entries.said, `⑭ CONTROL: the loose shape check (lane head f469d942) — every one read as "no stamps" in silence, each conversation due at once unsaid — red: ${JSON.stringify(fc)}`);

  // the engine reads the stamps through ONE door (laneOf) and writes them through ONE (store.stamps.set)
  const esrc = engineSource(REPO);
  const census = (s) => ({ past: (s.match(/\blane\??\.(?:lastPollAt|lastScanAt|walkStartedAt)\b|\blane\s*=\s*\{[^}\n]*\b(?:lastPollAt|lastScanAt|walkStartedAt)\s*:/g) || []).length, reads: (s.match(/\blaneOf\(/g) || []).length, writes: (s.match(/\bstore\.stamps\.set\(/g) || []).length });
  const ce = census(esrc);
  ok(ce.past === 0 && ce.reads >= 9 && ce.writes === 2, `⑭ census: src/server/channels-engine.js reads the poll stamps through laneOf() only (${ce.reads} sites) and writes them through store.stamps.set() only (${ce.writes}); ${ce.past} reads / writes on the row`);
  const planted = esrc.replace('const last = Number(laneOf(en).lastPollAt) || 0;', 'const last = Number(en.lane && en.lane.lastPollAt) || 0;');
  ok(planted !== esrc && census(planted).past === 1, '⑭ CONTROL: the base\'s dueList read planted back on the row is counted — red');
  if (verifyEnv !== undefined) process.env.VIBESPACE_CHANNELS_INDEX_VERIFY = verifyEnv;
}

console.log('\n⑮ B-f276 (lane bl-windows, 主开发 r457): a failed READ holds the family — never set aside, never written over, read again');
{
  const src = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf-8');
  const say = [];
  const hlog = { log() {}, info() {}, warn: (...a) => say.push(a.join(' ')), error() {} };
  const RETRY = { firstMs: 5, maxMs: 10 };
  const until = async (fn, ms = 5000) => { const end = Date.now() + ms; for (;;) { const v = fn(); if (v) return v; if (Date.now() > end) return null; await new Promise((r) => setTimeout(r, 5)); } };   // the bound is a failure line, never the wait
  // the read of a family file FAILS: a directory stands where the file is (EISDIR — a read error, never ENOENT)
  const unreadable = (dir, name) => { fs.mkdirSync(path.join(dir, name), { recursive: true }); fs.writeFileSync(path.join(dir, name, 'x'), 'x'); };
  const heal = (dir, name, body) => { fs.rmSync(path.join(dir, name), { recursive: true, force: true }); fs.writeFileSync(path.join(dir, name), JSON.stringify(body)); };
  const aside = (dir, name) => fs.readdirSync(dir).filter((f) => f.startsWith(name + '.corrupt-') || f.startsWith(name + '.damaged-'));   // B-f276 1b: either name — a held read sets nothing aside
  const isHeld = (st, name) => (st.quarantined || []).some((x) => x.file === name && x.held);   // a control that renamed it is never read again: no wait
  const heldRun = async (M, tag) => {
    const r = {};
    // ── the accounts (a small family): held, refused by name, adopted when it reads
    {
      const dir = path.join(ROOT, `h-${tag}-ad`); fs.mkdirSync(dir, { recursive: true });
      unreadable(dir, 'adapters.json');
      const events = [];
      const st = M.createChannelStore({ dir, log: hlog, heldRetry: RETRY });
      st.onHeldRead?.((ev) => events.push(ev));
      let ran = false, refusal = null;
      try { await st.adapters.update(() => { ran = true; }); } catch (e) { refusal = e && e.code; }
      const q = (st.quarantined || []).find((x) => x.file === 'adapters.json') || {};
      r.ad = { blocked: st.adapters.blocked(), held: st.adapters.held ? st.adapters.held() : null, ran, refusal, aside: aside(dir, 'adapters.json'), stillDir: fs.statSync(path.join(dir, 'adapters.json')).isDirectory(), q: { ...q } };
      heal(dir, 'adapters.json', { v: 1, adapters: [{ id: 'a1', kind: 'fake', label: 'One' }] });
      const ev = isHeld(st, 'adapters.json') ? await until(() => events.find((e) => e.file === 'adapters.json')) : null;
      let wrote = null;
      if (ev && ev.state === 'loaded') { await st.adapters.update((a) => { a.adapters[0].label = 'Two'; }); wrote = JSON.parse(fs.readFileSync(path.join(dir, 'adapters.json'), 'utf8')).adapters[0].label; }
      r.ad.after = { ev: ev && ev.state, id: (st.adapters.live().adapters[0] || {}).id, blocked: st.adapters.blocked(), wrote, loadedAt: !!(st.quarantined.find((x) => x.file === 'adapters.json') || {}).loadedAt };
      st.close();
    }
    // ── the index: held, refused by name, the acts journal untouched; when it reads it is SAID, loaded at the next start
    {
      const dir = path.join(ROOT, `h-${tag}-ix`); fs.mkdirSync(dir, { recursive: true });
      const st0 = M.createChannelStore({ dir, log: hlog });
      await st0.index.update((ix) => { ix.conversations['fake/c1'] = { key: 'fake/c1', id: 'c1', adapterId: 'fake', name: 'kept row' }; });
      st0.close();
      const good = fs.readFileSync(path.join(dir, 'index.json'), 'utf8');
      const journal = () => { try { return fs.readFileSync(path.join(dir, 'index-acts.ndjson'), 'utf8'); } catch { return null; } };
      const j0 = journal();
      fs.rmSync(path.join(dir, 'index.json')); unreadable(dir, 'index.json');
      const events = [];
      const st = M.createChannelStore({ dir, log: hlog, heldRetry: RETRY });
      st.onHeldRead?.((ev) => events.push(ev));
      let refusal = null;
      try { await st.index.update((ix) => { ix.conversations['fake/c2'] = { key: 'fake/c2', id: 'c2' }; }); } catch (e) { refusal = e && e.code; }
      const q = (st.quarantined || []).find((x) => x.file === 'index.json') || {};
      r.ix = { blocked: st.index.blocked(), refusal, aside: aside(dir, 'index.json'), q: { ...q }, rows: Object.keys(st.index.live()).length, journalSame: journal() === j0 };
      fs.rmSync(path.join(dir, 'index.json'), { recursive: true, force: true }); fs.writeFileSync(path.join(dir, 'index.json'), good);
      const ev = isHeld(st, 'index.json') ? await until(() => events.find((e) => e.file === 'index.json')) : null;
      r.ix.after = { ev: ev && ev.state, stillHeld: !!st.index.blocked(), rows: Object.keys(st.index.live()).length, readsAt: !!(st.quarantined.find((x) => x.file === 'index.json') || {}).readsAt, said: say.some((w) => /index\.json reads again/.test(w) && /next start of VibeSpace/.test(w)) };
      st.close();
      const st2 = M.createChannelStore({ dir, log: hlog });   // the next start
      r.ix.next = { rows: Object.keys(st2.index.live()), blocked: st2.index.blocked() };
      st2.close();
    }
    // ── the wake-pace ledger: a floor granted DURING the hold is kept over the file's when it reads
    {
      const dir = path.join(ROOT, `h-${tag}-pc`); fs.mkdirSync(dir, { recursive: true });
      unreadable(dir, 'wake-pace.json');
      const events = [];
      const st = M.createChannelStore({ dir, log: hlog, heldRetry: RETRY });
      st.onHeldRead?.((ev) => events.push(ev));
      st.pace.set({ v: 1, pairs: { now: 1 }, senders: { s1: [30] } });
      heal(dir, 'wake-pace.json', { v: 1, pairs: { before: 2 }, senders: { s1: [10, 20] } });
      const ev = isHeld(st, 'wake-pace.json') ? await until(() => events.find((e) => e.file === 'wake-pace.json')) : null;
      st.pace.flush();
      r.pc = { ev: ev && ev.state, live: Object.keys((st.pace.live() || {}).pairs || {}).sort(), s1: (((st.pace.live() || {}).senders || {}).s1 || []).join() };
      st.close();
      r.pc.disk = Object.keys(JSON.parse(fs.readFileSync(path.join(dir, 'wake-pace.json'), 'utf8')).pairs || {}).sort();
    }
    // ── torn bytes (READ, do not parse): HELD as damaged (B-f276 1b, 主开发 r809) — nothing set aside at a start; a person's door sets
    // them aside under a dated name, LISTED among the accounts' copies the key check counts
    {
      const dir = path.join(ROOT, `h-${tag}-torn`); fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'adapters.json'), '{"v":1,"adapters":[{"id":"a1"');
      const st = M.createChannelStore({ dir, log: hlog, heldRetry: RETRY });
      const q = (st.quarantined || []).find((x) => x.file === 'adapters.json') || {};
      const atStart = { aside: aside(dir, 'adapters.json'), kind: q.kind || null, blocked: !!st.adapters.blocked() };
      await until(() => (st.adapters.asideCopies ? st.adapters.asideCopies() : ['n/a']));
      const door = st.startDamagedEmpty ? await st.startDamagedEmpty('adapters.json') : null;
      r.torn = { atStart, door: door && door.state, aside: aside(dir, 'adapters.json'), copies: st.adapters.asideCopies ? st.adapters.asideCopies() : null, blocked: st.adapters.blocked() };
      st.close();
    }
    return r;
  };
  const r = await heldRun(S, 'head');
  console.log(`    facts: accounts ${JSON.stringify({ refusal: r.ad.refusal, aside: r.ad.aside.length, after: r.ad.after })} · index ${JSON.stringify({ refusal: r.ix.refusal, aside: r.ix.aside.length, after: r.ix.after, next: r.ix.next.rows })} · pace ${JSON.stringify(r.pc)}`);
  ok(r.ad.held === true && gateOf(/could not be read/.test(r.ad.blocked || '')) && gateOf(/held/.test(r.ad.blocked || '')) && !r.ad.ran && r.ad.refusal === 'store-blocked' && r.ad.aside.length === 0 && gateOf(r.ad.stillDir) && gateOf(r.ad.q.held) && r.ad.q.lifts === 'by-itself', '⑮ adapters.json unreadable at the open: HELD — nothing set aside (no .corrupt-, the file where it was), a change refused by name (store-blocked, its function never ran), the item says it lifts by itself', JSON.stringify(r.ad));
  ok(r.ad.after.ev === 'loaded' && r.ad.after.id === 'a1' && r.ad.after.blocked === null && r.ad.after.wrote === 'Two' && verdictOf(r.ad.after.loadedAt), '⑮ …it reads again: its records taken in, the hold lifted, a change written again', JSON.stringify(r.ad.after));
  ok(gateOf(/could not be read/.test(r.ix.blocked || '')) && r.ix.refusal === 'store-blocked' && r.ix.aside.length === 0 && gateOf(r.ix.q.held) && r.ix.q.lifts === 'next-start' && r.ix.rows === 0 && verdictOf(r.ix.journalSame), '⑮ index.json unreadable at the open: HELD — nothing set aside, an act refused by name, the acts journal byte-identical (its lines wait for the next start)', JSON.stringify(r.ix));
  ok(r.ix.after.ev === 'reads-again' && gateOf(r.ix.after.stillHeld) && r.ix.after.rows === 0 && gateOf(r.ix.after.readsAt) && verdictOf(r.ix.after.said), '⑮ …it reads again: SAID (loaded at the next start of VibeSpace) — never swapped under the running readers, still held', JSON.stringify(r.ix.after));
  ok(gateOf(r.ix.next.rows.includes('fake/c1')) && !r.ix.next.blocked, '⑮ …the next start loads it: the kept row is there', JSON.stringify(r.ix.next));
  ok(r.pc.ev === 'loaded' && r.pc.live.join() === 'before,now' && r.pc.disk.join() === 'before,now' && r.pc.s1 === '10,20,30', '⑮ wake-pace.json held, then read: the file\'s floors AND the one granted during the hold, in memory and on disk — a sender\'s wake stamps JOINED (none of the file\'s window dropped)', JSON.stringify(r.pc));
  ok(r.torn.atStart.aside.length === 0 && r.torn.atStart.kind === 'damaged' && gateOf(r.torn.atStart.blocked) && r.torn.door === 'pass' && r.torn.aside.length === 1 && gateOf(/\.damaged-/.test(r.torn.aside[0])) && gateOf(Array.isArray(r.torn.copies)) && gateOf(r.torn.copies.includes(r.torn.aside[0])) && r.torn.blocked === null, '⑮ torn adapters.json (read, does not parse): HELD as damaged at the start — nothing set aside; the person\'s door (Start it empty) sets it aside under a dated name, LISTED among the accounts\' copies the key check counts', JSON.stringify(r.torn));
  // CONTROLS: today's rename of a failed read; the ledger taken over (no merge)
  const HOLD = ["    if (st === 'missing') { fam.value = empty(); fam.missing = true; return fam; }\n", "    if (st !== 'data') { fam.value = empty(); fam.missing = true; return fam; }   /* MUTANT: the release — a failed read starts EMPTY */\n"];   // B-f276 1b: the store hold's answer
  const MERGE = ["(v) => { paceSet({ ...v, pairs: unionBy(v.pairs, pc.pairs), senders: unionBy(v.senders, pc.senders) }); }", '(v) => { paceSet(v); }'];
  ok(verdictOf([HOLD, MERGE].every(([from]) => src.split(from).length === 2)), '⑮ CONTROL setup: the hold and the merge are where the controls cut them');
  const mut = (tag, ...cs) => require(MUTCS.write('src/channel-store.js', cs.reduce((t, [from, to]) => editAnchor(t, from, to, "src/channel-store.js"), src), tag));
  const c1 = await heldRun(mut('held-rename', HOLD), 'c-rename');
  ok(c1.ad.ran === true && c1.ad.refusal !== 'store-blocked', '⑮ CONTROL: the hold cut (the release\'s read: a failed read starts EMPTY) — a change RUNS over the accounts nobody read — red', JSON.stringify({ ad: { ran: c1.ad.ran, refusal: c1.ad.refusal } }));
  const c2 = await heldRun(mut('held-nomerge', MERGE), 'c-nomerge');
  ok(c2.pc.live.join() === 'before', '⑮ CONTROL: the ledger taken over at the read — the floor granted during the hold is forgotten — red', JSON.stringify(c2.pc));
}

console.log('\n⑮b B-f276 A2 (主开发 r487): A CLEANUP DELETES ONLY WHAT IT KNOWS IS AN ORPHAN — the walls, a census');
{
  const W = S.HELD_WALLS || {};
  const files = ['src/channel-store.js', 'src/server/channels-engine.js', 'src/server/channels-outbound.js', 'src/server/channels-auth.js', 'src/server/channels-access.js', 'src/server/groups-engine.js'];
  // the CODE is asked, never a comment (the read's nit): comments stripped first
  const text = files.map((f) => fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1')).join('\n');
  const asked = new Map();
  for (const m of text.matchAll(/wallHeld\('([A-Za-z]+)'\)|\bHELD_WALLS\.([A-Za-z]+) &&/g)) { const n = m[1] || m[2]; asked.set(n, (asked.get(n) || 0) + 1); }
  // A3 (r566 #7): the wrapper is DENY BY DEFAULT — a door with no row is refused while paused, an allowed one answers
  {
    const api = S.pauseDoorsOf({ plantedNewDoor: () => 'yes', allowedDoor: () => 'ok' }, { allowedDoor: ['allow', 'sync', 'a test row'] }, { held: () => true, error: () => Object.assign(new Error('paused'), { code: 'store-blocked' }), answer: () => ({}) });
    let threw = null; try { api.plantedNewDoor(); } catch (e) { threw = e && e.code; }
    ok(threw === 'store-blocked' && api.allowedDoor() === 'ok', '⑮b A3: a PLANTED door with no row is refused while paused (deny by default, until someone allows it); an allowed door answers', JSON.stringify({ threw }));
  }
  const rows = Object.keys(W);
  const unasked = rows.filter((n) => !asked.has(n)), twice = rows.filter((n) => (asked.get(n) || 0) > 1), stray = [...asked.keys()].filter((n) => !rows.includes(n));
  console.log(`    walls: ${rows.map((n) => `${n} ← ${W[n].join(', ')}`).join(' · ')}`);
  ok(rows.length >= 7 && !unasked.length && !twice.length && !stray.length, `⑮b THE WALLS: every cleanup that deletes / closes / drops on what a family holds is a row of HELD_WALLS (${rows.length}) and asks it ITSELF exactly once — none unasked, none asked twice, none asked without a row`, JSON.stringify({ unasked, twice, stray }));
  // the wall holds while its family is held, and lets go once it reads: a held outbox keeps a waiting card's folder
  const dir = path.join(ROOT, 'wall-files'); fs.mkdirSync(path.join(dir, 'outbox-files', 'p-x-1'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'outbox-files', 'p-x-1', 'a.txt'), 'kept');
  fs.mkdirSync(path.join(dir, 'outbox.json')); fs.writeFileSync(path.join(dir, 'outbox.json', 'x'), 'x');
  const st = S.createChannelStore({ dir, log: { log() {}, info() {}, warn() {}, error() {} }, heldRetry: { firstMs: 5, maxMs: 10 } });
  const heldNow = st.wallHeld('filesSweep');
  st.close();
  ok(heldNow === true && verdictOf(fs.existsSync(path.join(dir, 'outbox-files', 'p-x-1', 'a.txt'))), '⑮b a held outbox: the files sweep\'s wall is up (wallHeld) — the waiting card\'s folder is there', JSON.stringify({ heldNow }));
  // trim: only a MISSING message log is «no log» — a failed read trims nothing (unknown is never an orphan)
  const d2 = path.join(ROOT, 'wall-trim'); const st2 = S.createChannelStore({ dir: d2, log: { log() {}, info() {}, warn() {}, error() {} } });
  const lp = path.join(d2, 'msgs', 'fake', 'c1.ndjson'); fs.mkdirSync(lp, { recursive: true });   // the log's read fails (EISDIR)
  const t = st2.trim('fake', 'c1');
  st2.close();
  ok(gateOf(t) && t.unread === true && t.removed === 0, '⑮b trim: a message log whose read FAILED trims nothing and keeps its side log (only ENOENT is «no log»)', JSON.stringify(t));
}

console.log('\n⑩ the patched copies never touch the tree');
for (const r of copiesCensus(MUTCS.files, MUTCS.dir, REPO, { minCopies: 5 })) ok(verdictOf(r.pass), '⑩ ' + r.name + (r.pass ? '' : ' — ' + r.detail));

console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
