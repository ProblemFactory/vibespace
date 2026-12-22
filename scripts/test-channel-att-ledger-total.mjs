#!/usr/bin/env node
// test-channel-att-ledger-total — the attachment ledger's RUNNING TOTAL (主开发 r15020 / r15028, lane lg-providers): leg ⑭ of
// test-channel-att-ledger, moved here VERBATIM with that suite's own scene helpers by the ten-second rule of a fast row (主开发 r14146):
// with it the suite read 10035 ms in a gate and 11601 ms as a run of one on a busy machine. Made-up bytes over a temp folder, the real store.
//   ⑭ (主开发 r15020, the ledger's bound, lane lg-providers) THE RUNNING TOTAL: a put's turn and the row's count read it, never a walk.
//      (a) EXACT ON EVERY ROAD — the store's read, a put, a put that replaces an entry, the eviction, the landing's merge and its
//      prune, a hit admitted during a held rebuild on both reads: after each, the running total equals a walk of the entries
//      (attachmentLedgerTotals). REDs: one copy a road, that road forgetting the total. (b) NEVER TRUSTED TO DELETE: on the copy whose
//      prune forgets it (the total 999 bytes high), a put past a bound only the drift crosses walks the entries first, removes
//      nothing, sets the total and says so once. RED: the eviction judging the running total (kept files deleted). (c) A TOTAL NOT
//      KNOWN (the read's copy): the row's count reads the walk, as before. A ledger PAST 50 000 ENTRIES is said once, at the put that
//      passes it (RED: never said), and never of an earlier version's ledger still owed its walk — judged at the landing, after the
//      prune (RED: said before it, a false crossing). (d) THE SAVED FILE holds `v` and `items` alone. RED: the replacer dropped.
// Run: node scripts/test-channel-att-ledger-total.mjs
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import './scratch.mjs';   // §113's order: the first import after node's own
import { checker } from './lib/check.mjs';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import crypto from 'node:crypto';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const CS = require(path.join(REPO, 'src/channel-store.js'));
const SW = require(path.join(REPO, 'src/store-writer.js'));
const SRC = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf8');
const M = mutantCopies('att-ledger-total', REPO);
const { ok, report } = checker();
const quiet = { log() {}, info() {}, warn() {}, error() {} };
const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'att-ledger-total-'));
let n = 0;
const tmp = (tag) => { const d = path.join(ROOT, `${tag}-${n++}`); fs.mkdirSync(d, { recursive: true }); return d; };
const turns = (ms) => new Promise((z) => setTimeout(z, ms));
const ACC = 'acct', CONV = 'c1', SIZE = 10240, N = 6;
const R0 = fs.readFileSync, P0 = fs.promises.readFile;
const restore = () => { fs.readFileSync = R0; fs.promises.readFile = P0; };
const ledgerOf = (dir) => path.join(dir, 'attachments', ACC, 'lru.json');
const filesOf = (dir) => { try { return fs.readdirSync(path.join(dir, 'attachments', ACC, CONV)).filter((x) => !x.endsWith('.json') && !x.includes('.tmp-')); } catch { return []; } };
// each store's clock: the seed's files are older than anything a later store admits (the eviction's order is the files' age)
const open = (mod, dir, warns = [], start = 2e12) => { let t = start; const w = SW.create({ log: quiet }); return { w, st: mod.createChannelStore({ dir, now: () => (t += 1000), log: { log() {}, info() {}, warn: (x) => warns.push(String(x)), error() {} }, writer: w }) }; };
const blob = (att, msg) => crypto.createHash('sha1').update(`${msg}\n${att}`).digest('hex');   // a cached file's name (the store's attSlot)
const shut = (o) => { try { o.st.close(); } catch { } try { o.w.stop(); } catch { } };
const redOf = (from, run) => (SRC.includes(from) ? run() : (ok(false, `RED CONTROL: its anchor is not in this tree (${from.slice(0, 60)}…)`), null));
/** N cached files of the account, written through a store (its ledger saved), then the store closed */
async function seed(dir) {
  const o = open(CS, dir, [], 1e12);
  for (let i = 0; i < N; i++) await o.st.attachmentPut(ACC, CONV, `att-${i}`, { data: Buffer.alloc(SIZE, 97 + i), mime: 'image/png', msg: `m${i}` }, { budgetBytes: 1e9 });
  await settled(o.st);   // a first use's rebuild (an empty folder) landed
  o.st.lruFlush();   // …and its ledger saved
  shut(o);
  return filesOf(dir);
}
/** the account's usage once its rebuild (if any) landed (the release's store has no rebuild to wait for) */
async function settled(st) { if (typeof st.attachmentLedgerSettled === 'function') await st.attachmentLedgerSettled(ACC); return st.attachmentUsage(ACC); }

// ═══ ⑭ THE RUNNING TOTAL (主开发 r15020, the ledger's bound) ═══
console.log('⑭ r15020: the running total equals a walk of the entries after every road; the eviction walks before it removes; a total not known reads the walk; a ledger past 50 000 entries is said once');
{
  const TPL = tmp('total-seed');
  const seededT = await seed(TPL);
  const copyOf = (tag) => { const d = tmp(tag); fs.cpSync(TPL, d, { recursive: true }); return d; };   // one seed, copied (no put's fsyncs a road)
  const T = (st) => st.attachmentLedgerTotals(ACC);
  const same = (t) => !!(t && t.running && t.running.bytes === t.walked.bytes && t.running.files === t.walked.files);
  const W = (t) => (t && t.walked ? `${t.walked.files}/${t.walked.bytes}` : '?'), Rn = (t) => (t && t.running ? `${t.running.files}/${t.running.bytes}` : 'not known');
  const pic = (fill, k = 1) => ({ data: Buffer.alloc(SIZE * k, fill), mime: 'image/png' });
  const FREE = { budgetBytes: 1e12 };
  const withGhost = (d) => { const lf = ledgerOf(d), led = JSON.parse(R0.call(fs, lf, 'utf8')); led.v = 1; led.items[`${CONV}/ghost`] = { bytes: 999, usedAt: 1 }; fs.writeFileSync(lf, JSON.stringify(led)); return d; };   // an earlier version's ledger with an entry whose file is gone
  async function hitLeg(mod, tag, how) {
    const d = copyOf(tag);
    fs.unlinkSync(ledgerOf(d));
    const stalled = path.join(d, 'attachments', ACC, CONV, seededT.find((x) => x !== blob('att-1', 'm1'))) + '.json';
    let release = null, hit = false;
    const gate = new Promise((z) => { release = z; });
    fs.promises.readFile = async function (q, ...x) { if (path.resolve(String(q)) === stalled && !hit) { hit = true; await gate; } return P0.call(this, q, ...x); };   // THE REBUILD HELD at one meta (placed)
    const o = open(mod, d);
    try {
      o.st.attachmentUsage(ACC);
      for (let k = 0; k < 100 && !hit; k++) await turns(10);
      if (how === 'sync') o.st.attachmentGet(ACC, CONV, 'att-1', 'm1'); else await o.st.attachmentGetAsync(ACC, CONV, 'att-1', 'm1');
      return { ...T(o.st), held: hit };
    } finally { restore(); release(); await settled(o.st); shut(o); }
  }
  // each road alone, over a fresh copy of the seeded folder (the store's own read of its ledger first)
  const ROADS = {
    async read(mod, tag) { const o = open(mod, copyOf(tag)); try { const usage = o.st.attachmentUsage(ACC); return { ...T(o.st), usage }; } finally { shut(o); } },
    async put(mod, tag) { const o = open(mod, copyOf(tag)); try { o.st.attachmentUsage(ACC); await o.st.attachmentPut(ACC, CONV, 'p-new', { ...pic(1), msg: 'pn' }, FREE); return T(o.st); } finally { shut(o); } },
    async replace(mod, tag) { const o = open(mod, copyOf(tag)); try { o.st.attachmentUsage(ACC); await o.st.attachmentPut(ACC, CONV, 'att-0', { ...pic(2, 3), msg: 'm0' }, FREE); return T(o.st); } finally { shut(o); } },
    async evict(mod, tag) { const d = copyOf(tag), o = open(mod, d); try { o.st.attachmentUsage(ACC); const r = await o.st.attachmentPut(ACC, CONV, 'p-ev', { ...pic(3), msg: 'pe' }, { budgetBytes: 3 * SIZE + 100 }); return { ...T(o.st), evicted: r.evicted.length, onDisk: filesOf(d).length }; } finally { shut(o); } },
    async merge(mod, tag) { const d = copyOf(tag); fs.unlinkSync(ledgerOf(d)); const o = open(mod, d); try { o.st.attachmentUsage(ACC); await settled(o.st); return T(o.st); } finally { shut(o); } },
    async prune(mod, tag) { const o = open(mod, withGhost(copyOf(tag))); try { o.st.attachmentUsage(ACC); await settled(o.st); return T(o.st); } finally { shut(o); } },
    hitSync: (mod, tag) => hitLeg(mod, tag, 'sync'),
    hitAsync: (mod, tag) => hitLeg(mod, tag, 'async'),
  };
  const real = {};
  for (const k of Object.keys(ROADS)) real[k] = await ROADS[k](CS, `total-${k}`);
  const shape = real.read.walked.files === N && real.put.walked.files === N + 1 && real.replace.walked.files === N && real.replace.walked.bytes === (N + 2) * SIZE
    && real.evict.onDisk === 3 && real.evict.walked.files === 3 && real.merge.walked.files === N && real.prune.walked.files === N
    && real.hitSync.held && real.hitSync.walked.files === 1 && real.hitAsync.held && real.hitAsync.walked.files === 1;
  ok(shape && Object.values(real).every(same), `⑭ (a) THE RUNNING TOTAL EQUALS A WALK OF THE ENTRIES after every road (running = walked, files/bytes): ${Object.keys(real).map((k) => `${k} ${Rn(real[k])} = ${W(real[k])}`).join(' · ')}`, real);
  ok(real.read.usage.files === N && real.read.usage.bytes === N * SIZE, `⑭ the row's count reads the running total (${real.read.usage.files} files, ${real.read.usage.bytes} bytes)`, real.read.usage);
  const RED_ROADS = [
    ['read', '    lruCache.set(adapterId, lruKnow(l));   // r15020: the running total set once, from the read', '    lruCache.set(adapterId, l);'],
    ['put', '    lruSet(adapterId, l0, key, { bytes: buf.length, usedAt: now() });   // r15020: a replace takes the old size out', '    l0.items[key] = { bytes: buf.length, usedAt: now() };'],
    ['replace', '    l._bytes += lruBytesOf(x) - (had ? lruBytesOf(was) : 0);', '    l._bytes += lruBytesOf(x);'],
    ['evict', '          lruDrop(l, k);   // r15020: the running total with it', '          delete l.items[k];'],
    ['merge', '      lruKnow(l);   // r15020: the landing sets the running total once, after the merge (an unfinished walk returns below)\n', ''],
    ['prune', '{ lruDrop(l, k); pruned++; }', '{ delete l.items[k]; pruned++; }'],
    ['hitSync', '{ lruSet(adapterId, l, k, { bytes: Number(meta.bytes), usedAt: now() });', '{ l.items[k] = { bytes: Number(meta.bytes), usedAt: now() };'],
    ['hitAsync', '{ lruSet(adapterId, l, `${safeSeg(convId)}/${attSlot(attId, msg)}`, { bytes: Number(meta.bytes), usedAt: now() });', '{ l.items[`${safeSeg(convId)}/${attSlot(attId, msg)}`] = { bytes: Number(meta.bytes), usedAt: now() };'],
  ];
  const copies = {};
  for (const [road, from, to] of RED_ROADS) {
    await redOf(from, async () => {
      copies[road] = M.load('src/channel-store.js', anchored(SRC, from, to, `the ${road} road forgotten`), `total-no-${road}`);
      const r = await ROADS[road](copies[road], `total-red-${road}`);
      ok(!same(r), `⑭ RED CONTROL (the ${road} road forgetting the total): running ${Rn(r)} against the entries' ${W(r)} — (a) above would go red`, r);
      if (road === 'read') ok(r.running === null && r.usage.files === r.walked.files && r.usage.bytes === r.walked.bytes, `⑭ (c) A TOTAL NOT KNOWN (that copy's read sets none) is never taken as known: the row's count reads a walk, as before (${r.usage.files} files, ${r.usage.bytes} bytes), never nought`, r);
    });
  }
  // THE FILE HOLDS THE LEDGER's TWO OWN FIELDS (r15028 (1)): the running total lives in memory alone — a saved one would be read back as known
  async function savedLeg(mod, tag) {
    const d = copyOf(tag), lf = ledgerOf(d), o = open(mod, d);
    try {
      o.st.attachmentUsage(ACC);
      await o.st.attachmentPut(ACC, CONV, 'p-saved', { ...pic(7), msg: 'ps' }, FREE); o.st.lruFlush(); await o.w.durable(lf);
      const led = JSON.parse(R0.call(fs, lf, 'utf8'));
      return { fields: Object.keys(led).sort().join(','), items: Object.keys(led.items || {}).length, known: !!T(o.st).running };
    } finally { shut(o); }
  }
  const sv = await savedLeg(CS, 'total-saved');
  ok(sv.fields === 'items,v' && sv.items === N + 1 && sv.known, `⑭ a saved ledger holds its two own fields alone (${sv.fields}; ${sv.items} entries) while the total is known in memory (${sv.known})`, sv);
  const REPL = "    return JSON.stringify(l, RUNTIME_KEYS, 1);   // writeJsonAtomic's own bytes";
  await redOf(REPL, async () => {
    const rv = await savedLeg(M.load('src/channel-store.js', anchored(SRC, REPL, '    return JSON.stringify(l, null, 1);', 'the replacer dropped'), 'total-no-replacer'), 'total-saved-red');
    ok(rv.items === N + 1 && rv.fields !== 'items,v', `⑭ RED CONTROL (the replacer dropped): the saved ledger holds ${rv.fields} — the leg above would go red`, rv);
  });
  // (b) THE EVICTION NEVER TRUSTS IT: on the copy whose prune forgets the total (999 bytes high), a put past a bound the drift alone crosses
  async function driftLeg(mod, tag) {
    const d = withGhost(copyOf(tag)), warns = [];
    const o = open(mod, d, warns);
    try {
      o.st.attachmentUsage(ACC); await settled(o.st);
      const before = T(o.st);
      const r = await o.st.attachmentPut(ACC, CONV, 'p-drift', { ...pic(4), msg: 'pd' }, { budgetBytes: (N + 1) * SIZE + 500 });
      return { before, after: T(o.st), evicted: r.evicted.length, onDisk: filesOf(d).length, said: warns.filter((x) => /running total .* differed from its entries/.test(x)).length };
    } finally { shut(o); }
  }
  if (copies.prune) {
    const rb = await driftLeg(copies.prune, 'total-drift');
    ok(!same(rb.before) && rb.before.running && rb.before.running.bytes === rb.before.walked.bytes + 999 && rb.evicted === 0 && rb.onDisk === N + 1 && same(rb.after) && rb.said === 1, `⑭ (b) A DRIFTED TOTAL NEVER DELETES (the copy whose prune forgets it: running ${Rn(rb.before)} against ${W(rb.before)}): a put past a bound only the drift crosses walks the entries first, removes nothing (${rb.evicted} evicted, ${rb.onDisk} files on disk), sets the total to the walk (${Rn(rb.after)} = ${W(rb.after)}) and says so once (${rb.said})`, rb);
    const TRUST = '      total = truth.bytes;   // r15020 (b): the eviction judges the walk, never the running total';
    await redOf(TRUST, async () => {
      const rt = await driftLeg(M.load('src/channel-store.js', anchored(anchored(SRC, RED_ROADS[5][1], RED_ROADS[5][2], 'the prune road forgotten'), TRUST, '', 'the eviction judging the running total'), 'total-trust'), 'total-trust-red');
      ok(rt.evicted >= 1 && rt.onDisk < N + 1, `⑭ RED CONTROL (the eviction judging the running total): the drift deletes kept files the entries never asked for (${rt.evicted} evicted, ${rt.onDisk} on disk) — (b) above would go red`, rt);
    });
  } else ok(false, '⑭ (b): the copy whose prune forgets the total was not made');
  // A LEDGER PAST 50 000 ENTRIES (r15020 (2)): said once, by the account, at the put that passes it — not at 50 000, not again
  const bigLedger = (d, v, n) => {   // `n` entries with no file on disk (a version-2 ledger is taken as it is; an earlier version's is rebuilt)
    const items = {};
    for (let i = 0; i < n; i++) items[`${CONV}/${i.toString(16).padStart(40, '0')}`] = { bytes: 100, usedAt: 1 };
    fs.mkdirSync(path.join(d, 'attachments', ACC), { recursive: true });
    fs.writeFileSync(ledgerOf(d), JSON.stringify({ v, items }));
  };
  const saidOf = (warns) => warns.filter((x) => /attachment ledger holds \d+ entries, past 50000/.test(x));
  async function bigLeg(mod, tag) {
    const d = tmp(tag), warns = [];
    bigLedger(d, 2, 50000);
    const o = open(mod, d, warns);
    const said = () => saidOf(warns);
    try {
      o.st.attachmentUsage(ACC); const atRead = said().length;
      await o.st.attachmentPut(ACC, CONV, 'big-1', { ...pic(5), msg: 'b1' }, FREE); const atPass = said().length;
      await o.st.attachmentPut(ACC, CONV, 'big-2', { ...pic(6), msg: 'b2' }, FREE);
      return { atRead, atPass, after: said().length, line: said()[0] || null };
    } finally { shut(o); }
  }
  const rg = await bigLeg(CS, 'total-big');
  ok(rg.atRead === 0 && rg.atPass === 1 && rg.after === 1 && /holds 50001 entries/.test(rg.line || '') && /segments/.test(rg.line || '') && rg.line.includes(ACC), `⑭ a ledger of 50 000 entries is not said at its read (${rg.atRead}); the put that passes it says so once, by the account, naming the count and the cure (${rg.atPass}, then ${rg.after}): «${rg.line}»`, rg);
  // r15028 (3): AN OLD LEDGER MOSTLY WITHOUT FILES spends no line — 50 001 entries with no file on disk, taken back by the landing's prune
  async function falseLeg(mod, tag) {
    const d = copyOf(tag), warns = [];
    bigLedger(d, 1, 50001);
    const o = open(mod, d, warns);
    try { o.st.attachmentUsage(ACC); await settled(o.st); return { said: saidOf(warns).length, files: T(o.st).walked.files }; } finally { shut(o); }
  }
  const rf = await falseLeg(CS, 'total-false');
  ok(rf.said === 0 && rf.files === N, `⑭ an earlier version's ledger of 50 001 entries over ${rf.files} files: the size is judged after the landing's prune — not said (${rf.said})`, rf);
  const OWED = ' || lruUnfinished.has(adapterId)) return;\n    lruBigSaid.add(adapterId);';
  await redOf(OWED, async () => {
    const rr = await falseLeg(M.load('src/channel-store.js', anchored(SRC, OWED, ') return;\n    lruBigSaid.add(adapterId);', 'the size said before the prune'), 'total-false-said'), 'total-false-red');
    ok(rr.said === 1 && rr.files === N, `⑭ RED CONTROL (the size said of a ledger still owed its walk): the account's one line spent on a false crossing (${rr.said} said, ${rr.files} files) — the leg above would go red`, rr);
  });
  // … and a rebuilt ledger truly past the size IS said at its landing — on a copy whose size is N - 1 entries (no folder of fifty thousand files)
  const SIZE_AT = '  const LRU_SAY_ENTRIES = 50000;', LANDED = '      lruSaySize(adapterId, l);   // r15028 (3): after the prune, on the folder\'s truth\n';
  const small = (src) => anchored(src, SIZE_AT, `  const LRU_SAY_ENTRIES = ${N - 1};`, 'a small size');
  async function landedLeg(mod, tag) {
    const o0 = [], o = open(mod, withGhost(copyOf(tag)), o0);
    try { o.st.attachmentUsage(ACC); const atRead = o0.filter((x) => /attachment ledger holds/.test(x)).length; await settled(o.st); return { atRead, lines: o0.filter((x) => /attachment ledger holds/.test(x)) }; } finally { shut(o); }
  }
  await redOf(LANDED, async () => {
    const rl = await landedLeg(M.load('src/channel-store.js', small(SRC), 'total-small'), 'total-landed');
    ok(rl.atRead === 0 && rl.lines.length === 1 && rl.lines[0].includes(`holds ${N} entries`), `⑭ a rebuilt ledger past the size (a copy whose size is ${N - 1}) is not said at the read (${rl.atRead}) and once at the landing, with the count after the prune: «${rl.lines[0]}»`, rl);
    const rq = await landedLeg(M.load('src/channel-store.js', anchored(small(SRC), LANDED, '', 'the landing never asks'), 'total-small-quiet'), 'total-landed-red');
    ok(rq.lines.length === 0, `⑭ RED CONTROL (the landing never asks): ${rq.lines.length} lines for a rebuilt ledger past the size — the leg above would go red`, rq);
  });
  const SAY = '    if (!(l._files > LRU_SAY_ENTRIES) || lruBigSaid.has(adapterId) || lruUnfinished.has(adapterId)) return;';
  await redOf(SAY, async () => {
    const rs = await bigLeg(M.load('src/channel-store.js', anchored(SRC, SAY, '    return;', 'the size never said'), 'total-big-quiet'), 'total-big-red');
    ok(rs.atPass === 0 && rs.after === 0, `⑭ RED CONTROL (the size never said): ${rs.after} lines past 50 000 entries — the leg above would go red`, rs);
  });
}

fs.rmSync(ROOT, { recursive: true, force: true });
report();
