#!/usr/bin/env node
// test-channel-att-ledger — B-f276 family, the per-account channel files (主开发 r3183 / r3188): channels/attachments/<account>/lru.json
// IS REBUILT FROM THE FOLDER. The ledger decides the account's size bound (the eviction sums it) and the card's footprint; the release
// read any failure as «nothing stored» and the next put wrote it over — every file it counted orphaned, never evicted again. The
// unreadable ledger is made by a PLACED refusal of the read call; a real store over a temp folder; made-up bytes only.
//   ① THE REFUSED READ: rebuilt from the folder at its first use — every cached file counted again, none removed, saved once.
//      RED: no rebuild (the release's: nothing counted).
//   ② THE LOST LEDGER WITH A FULL FOLDER (the release's case): a ledger not there, and one an earlier version wrote over (one item):
//      rebuilt once, every file counted. RED: the earlier version's ledger taken as it is.
//   ③ TWO PUTS DURING THE REBUILD (held by a placed stall on one meta read): admitted and counted in memory, the ledger NOT saved,
//      NOTHING evicted; at the landing merged and saved once. RED: the eviction during the rebuild (a file removed meanwhile).
//   ④ THE EVICTION AFTER IT: a put past the bound evicts the oldest files the folder holds, down to the bound. RED: the folder's files
//      not merged in (the old files never evicted).
//   ⑤ A META THAT DOES NOT PARSE: counted by its file's own size, said once, never removed by the rebuild. RED: a rebuild that skips it.
//   r3279 (round wocvcprg2's follow): ④ shows least-recently-used order (a hit keeps an old file, a newer unhit one goes); ③ a red for
//   «not saved while rebuilding»;
//   ⑥ A FOLDER THAT CANNOT BE LISTED (a conversation's, the account's): the walk is UNFINISHED — what could be read counted, nothing
//      evicted, saved without its mark, said ONCE, walked again only after its wait — and a later walk lists it whole. RED: a
//      conversation's failing listing skipped silently (saved as the truth, its files never counted).
//   ⑦ A FILE ADMITTED DURING THE REBUILD AND FOUND IN THE FOLDER: counted once. RED: the walk's key without its conversation.
//   ⑧ A CLOSE DURING A REBUILD saves it unfinished; the next store rebuilds it and counts every file. RED: a close that saves it as the
//      truth (its missed files orphaned).
//   ② also: an earlier version's ledger with an entry whose file is gone — a whole walk is the truth, the entry leaves. RED: kept.
//   ⑩ (B-0248 row 5, 主开发 r3322) THE SAVE OFF THE LOOP: a hit and the ledger's coalesced flush under a placed slow rename on the
//      main thread (the tree's hold, src/loop-hold.js HOLD_MS): no synchronous write call there, the loop keeps turning, and the
//      ledger lands on disk through the store writer's thread. RED: the release's save (its folder and write on the main thread).
//   ⑪ A STOP's FLUSH WRITES WHAT IS OWED: a hit's stamp (owed to the 5 s coalesced flush) and the store closed at once — on disk.
//      RED: a close that does not flush the ledger.
//   ⑨ «FORGET ITS DATA» DURING A REBUILD, then the account ADDED AGAIN (B-92fc: a forgotten account writes nothing until then): the
//      next put rebuilds at once and whole, the forgotten walk still held (and it lands nothing). RED: a forget that leaves the
//      rebuild in flight (the next put waits on the forgotten walk).
//   ⑨b (line 743's should) THE FORGOTTEN WALK LANDS WHILE THE NEXT REBUILD IS HELD, a put admitted to that next rebuild after its
//      listing: the put is counted at the next landing. RED: a landing that drops the admitted set before its identity check.
//   ⑥b (line 743's should) A FILE THAT COULD NOT BE ASKED (its meta and its stat answer EIO) in an earlier version's ledger: the walk
//      is UNFINISHED and the entry kept. RED: the stat's failure read as «gone» (a whole walk prunes it).
//   ②b (line 743's should) AN EARLIER VERSION's LEDGER WHOSE FILES ARE ALL GONE: the whole walk prunes every entry and the ledger is
//      saved (v 2, empty) once. RED: a landing that saves only a ledger with entries (the dead v 1 walked at every start).
//   ⑫ (line 877's required follow, 主开发 r3958) A LEDGER WRITE IN FLIGHT ACROSS «FORGET ITS DATA»: the write held on the writer's
//      thread (the stand-in thread's hold, 400 ms) before its temp is opened, the purge during it — after the purge has
//      answered, the account's attachments folder is not there and done holds. RED: the settle that waits only for the own folder.
//   ⑫b (its round's should) A LEDGER WRITE STILL OWED at the purge, and a late read of the removed account: the writer holds
//      nothing of it after the purge, and no byte of it is written. REDs: the purge without its forget (the writer still holds the
//      write); without its forget and lruBytes' guard (the ledger written again, the folder back).
//   ⑬ (主开发 r12632, the eviction's own unit after F3) THE EVICTION MEETS A PUT OF ITS OWN VICTIM: (a) a put after the judging waits
//      for the victim's unlinks — the fresh file and its entry stand; (b) a victim whose put is in flight is skipped. REDs: the
//      release's eviction (the fresh file unlinked, the fresh entry dropped); the hand alone with no skip and no identity check.
//   ⑭ (主开发 r15020, the ledger's bound, lane lg-providers) THE RUNNING TOTAL: a put's turn and the row's count read it, never a walk.
//      (a) EXACT ON EVERY ROAD — the store's read, a put, a put that replaces an entry, the eviction, the landing's merge and its
//      prune, a hit admitted during a held rebuild on both reads: after each, the running total equals a walk of the entries
//      (attachmentLedgerTotals). REDs: one copy a road, that road forgetting the total. (b) NEVER TRUSTED TO DELETE: on the copy whose
//      prune forgets it (the total 999 bytes high), a put past a bound only the drift crosses walks the entries first, removes
//      nothing, sets the total and says so once. RED: the eviction judging the running total (kept files deleted). (c) A TOTAL NOT
//      KNOWN (the read's copy): the row's count reads the walk, as before. A ledger PAST 50 000 ENTRIES is said once, at the put that
//      passes it (RED: never said), and never of an earlier version's ledger still owed its walk — judged at the landing, after the
//      prune (RED: said before it, a false crossing). (d) THE SAVED FILE holds `v` and `items` alone. RED: the replacer dropped.
// Run: node scripts/test-channel-att-ledger.mjs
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
const M = mutantCopies('att-ledger', REPO);
const { ok, report } = checker();
const quiet = { log() {}, info() {}, warn() {}, error() {} };
const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'att-ledger-'));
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
const LH = require(path.join(REPO, 'src/loop-hold.js'));   // ⑩: the tree's own hold (HOLD_MS) — placed, and judged against
// the loop's turns while `fn` runs: the longest gap between two 5 ms ticks (test-jobs-gc-off-loop's probe)
async function loopGap(fn) {
  let last = Date.now(), max = 0;
  const t = setInterval(() => { const x = Date.now(); max = Math.max(max, x - last); last = x; }, 5);
  try { await fn(); } finally { clearInterval(t); }
  return Math.max(max, Date.now() - last);
}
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

// ═══ ① THE REFUSED READ ═══
console.log('① the ledger\'s read refused (EIO placed): rebuilt from the folder, every file counted, none removed');
async function refusedLeg(mod, tag) {
  const dir = tmp(tag);
  const before = await seed(dir);
  const lf = ledgerOf(dir);
  const eio = () => Object.assign(new Error('EIO: placed'), { code: 'EIO' });
  fs.readFileSync = function (q, ...x) { if (path.resolve(String(q)) === lf) throw eio(); return R0.call(this, q, ...x); };
  fs.promises.readFile = async function (q, ...x) { if (path.resolve(String(q)) === lf) throw eio(); return P0.call(this, q, ...x); };
  const o = open(mod, dir);
  let u;
  try { o.st.attachmentUsage(ACC); u = await settled(o.st); o.st.lruFlush(); } finally { restore(); }   // the landing's save rides the ledger's coalesced flush
  await o.w.durable(lf);   // B-0248 row 5: owed to the store writer — on disk once it landed
  let led = null; try { led = JSON.parse(R0.call(fs, lf, 'utf8')); } catch { }
  shut(o);
  return { before: before.length, files: u.files, bytes: u.bytes, after: filesOf(dir).length, saved: !!(led && Object.keys(led.items || {}).length === N) };
}
{
  const r = await refusedLeg(CS, 'refused');
  ok(r.before === N && r.files === N && r.bytes === N * SIZE && r.after === N && r.saved, `① the ledger's read refused (EIO placed): REBUILT from the folder — ${r.files} of ${N} files counted (${r.bytes} bytes), none removed (${r.after} on disk), the ledger saved once with every file (${r.saved})`, r);
  const START = '      lruUnfinished.set(adapterId, { tries: 0, retryAt: 0, said: false, why }); lruStartRebuild(adapterId, why);';
  await redOf(START, async () => {
    const rn = await refusedLeg(M.load('src/channel-store.js', anchored(SRC, START, '      void why;', 'no rebuild (the release\'s)'), 'no-rebuild'), 'refused-red');
    ok(rn.files === 0, `① RED CONTROL: no rebuild — the unread ledger counts nothing (${rn.files} files) and the next put would write it over — the leg above would go red`, rn);
  });
}

// ═══ ② THE LOST LEDGER WITH A FULL FOLDER ═══
console.log('② a ledger not there, and one an earlier version wrote over: rebuilt once, every file counted');
async function lostLeg(mod, tag, how) {
  const dir = tmp(tag);
  await seed(dir);
  const lf = ledgerOf(dir);
  if (how === 'gone') fs.unlinkSync(lf);
  else { const led = JSON.parse(R0.call(fs, lf, 'utf8')); const k = Object.keys(led.items)[0]; fs.writeFileSync(lf, JSON.stringify({ v: 1, items: { [k]: led.items[k], [`${CONV}/ghost`]: { bytes: 999, usedAt: 1 } } })); }   // the release's written-over ledger: one item, and one whose file is gone
  const o = open(mod, dir);
  o.st.attachmentUsage(ACC);
  const u = await settled(o.st);
  shut(o);
  return { files: u.files, after: filesOf(dir).length };
}
{
  const r1 = await lostLeg(CS, 'lost-gone', 'gone'), r2 = await lostLeg(CS, 'lost-over', 'over');
  ok(r1.files === N && r1.after === N && r2.files === N && r2.after === N, `② the ledger NOT THERE beside ${N} cached files: ${r1.files} counted; WRITTEN OVER by an earlier version (one item and one with no file, no v 2): ${r2.files} counted, the entry with no file gone (the folder is the truth) — both rebuilt from the folder at the first use, none removed`, { r1, r2 });
  const VER = '    if (!good || Number(v.v) !== LRU_V) {';
  await redOf(VER, async () => {
    const rv = await lostLeg(M.load('src/channel-store.js', anchored(SRC, VER, '    if (!good) {', 'an earlier version\'s ledger taken as it is'), 'no-version'), 'lost-over-red', 'over');
    ok(rv.files === 2, `② RED CONTROL: an earlier version's written-over ledger taken as it is — ${rv.files} entries counted (one of ${N} files and one with no file), the rest orphaned for good — the leg above would go red`, rv);
  });
  const PRUNE = '      for (const k of Object.keys(l.items)) if (!r.found[k] && !admitted.has(k)) { lruDrop(l, k); pruned++; }';
  await redOf(PRUNE, async () => {
    const rp = await lostLeg(M.load('src/channel-store.js', anchored(SRC, PRUNE, '', 'an entry with no file kept'), 'no-prune'), 'lost-prune-red', 'over');
    ok(rp.files === N + 1, `② RED CONTROL: a whole walk that keeps an entry with no file — ${rp.files} counted for ${N} files on disk (a size the folder does not hold) — the leg above would go red`, rp);
  });
}

// ═══ ③ + ④ PUTS DURING THE REBUILD, THE EVICTION AFTER IT ═══
console.log('③ two puts during the rebuild: counted in memory, not saved, nothing evicted · ④ the eviction after it');
async function duringLeg(mod, tag) {
  const dir = tmp(tag);
  const seeded = await seed(dir);
  const lf = ledgerOf(dir);
  fs.unlinkSync(lf);   // the release's case: the ledger gone, the folder full
  const stalled = path.join(dir, 'attachments', ACC, CONV, seeded[0]) + '.json';
  let release = null, hit = false;
  const gate = new Promise((z) => { release = z; });
  fs.promises.readFile = async function (q, ...x) { if (path.resolve(String(q)) === stalled && !hit) { hit = true; await gate; } return P0.call(this, q, ...x); };   // THE REBUILD HELD at one meta (placed)
  const o = open(mod, dir);
  let r;
  try {
    o.st.attachmentUsage(ACC);   // its first use: the rebuild starts
    for (let k = 0; k < 100 && !hit; k++) await turns(10);
    const budget = SIZE + 100;   // one file's room: a second put would evict the first
    await o.st.attachmentPut(ACC, CONV, 'new-1', { data: Buffer.alloc(SIZE, 120), mime: 'image/png', msg: 'n1' }, { budgetBytes: budget });
    await o.st.attachmentPut(ACC, CONV, 'new-2', { data: Buffer.alloc(SIZE, 121), mime: 'image/png', msg: 'n2' }, { budgetBytes: budget });
    const mid = o.st.attachmentUsage(ACC);
    await o.w.durable(lf);   // a save owed meanwhile would have landed by now (B-0248 row 5: the writer's thread writes it)
    const during = { counted: mid.files, ledger: fs.existsSync(lf), onDisk: filesOf(dir).length };
    release();
    const u = await settled(o.st);
    o.st.lruFlush();   // the landing's save (the ledger's coalesced flush)
    await o.w.durable(lf);
    let led = null; try { led = JSON.parse(R0.call(fs, lf, 'utf8')); } catch { }
    const landed = { files: u.files, saved: led ? Object.keys(led.items || {}).length : 0 };
    // ④ THE EVICTION AFTER IT: a put past a bound of three files evicts the least recently used down to it (the folder's files included):
    // an old file HIT now stays, a newer file nobody drew since goes
    o.st.attachmentGet(ACC, CONV, 'att-2', 'm2');
    await o.st.attachmentPut(ACC, CONV, 'new-3', { data: Buffer.alloc(SIZE, 122), mime: 'image/png', msg: 'n3' }, { budgetBytes: 3 * SIZE + 100 });
    const after = filesOf(dir);
    const old = seeded.filter((x) => x !== blob('att-2', 'm2'));
    r = { hit, during, landed, after: after.length, oldGone: old.every((x) => !after.includes(x)), lru: after.includes(blob('att-2', 'm2')) && after.includes(blob('new-2', 'n2')) && !after.includes(blob('new-1', 'n1')) };
  } finally { restore(); release(); shut(o); }
  return r;
}
{
  const r = await duringLeg(CS, 'during');
  ok(r.hit && r.during.counted === 2 && !r.during.ledger && r.during.onDisk === N + 2 && r.landed.files === N + 2 && r.landed.saved === N + 2, `③ two puts while the rebuild was held (${r.hit}): admitted and counted in memory (${r.during.counted}), the ledger NOT saved (on disk: ${r.during.ledger}), NOTHING evicted (${r.during.onDisk} files on disk past a one-file bound); at the landing merged (${r.landed.files}) and saved once (${r.landed.saved})`, r);
  ok(r.after === 3 && r.oldGone && r.lru, `④ after it, a put past a three-file bound evicts in least-recently-used order, the folder's files included, down to the bound (${r.after} left; the old files gone: ${r.oldGone}; the old file hit now kept, the newer unhit one gone: ${r.lru})`, r);
  const SAVEG = '    if (lruRebuilding.has(adapterId) && !closed) { lruDirty.add(adapterId); return; }';
  await redOf(SAVEG, async () => {
    const rs = await duringLeg(M.load('src/channel-store.js', anchored(SRC, SAVEG, '', 'a ledger saved while it is rebuilt'), 'save-during'), 'save-red');
    ok(rs.during.ledger, `③ RED CONTROL: a ledger saved while it is rebuilt — a put writes the partial count to disk (on disk: ${rs.during.ledger}) — the leg above would go red`, rs);
  });
  const GUARD = '    if (total > budgetBytes && !lruRebuilding.has(adapterId) && !lruUnfinished.has(adapterId)) {';
  await redOf(GUARD, async () => {
    const rg = await duringLeg(M.load('src/channel-store.js', anchored(SRC, GUARD, '    if (total > budgetBytes) {', 'the eviction during the rebuild'), 'evict-during'), 'during-red');   // stale-pins: kept (the red control restores the release's eviction)
    ok(rg.during.onDisk < N + 2, `③ RED CONTROL: an eviction during the rebuild — a file removed from a part of the truth (${rg.during.onDisk} of ${N + 2} on disk) — the leg above would go red`, rg);
  });
  const MERGE = '      for (const [k, x] of Object.entries(r.found)) if (!l.items[k]) { l.items[k] = x; added++; }';
  await redOf(MERGE, async () => {
    const rm = await duringLeg(M.load('src/channel-store.js', anchored(SRC, MERGE, '', 'the folder\'s files not merged in'), 'no-merge'), 'merge-red');
    ok(!rm.oldGone, `④ RED CONTROL: the folder's files not merged in — the old files are never evicted (the oldest gone: ${rm.oldGone}) — the leg above would go red`, rm);
  });
}

// ═══ ⑤ A META THAT DOES NOT PARSE ═══
console.log('⑤ a meta that does not parse: counted by its file\'s own size, said once, never removed');
async function badMetaLeg(mod, tag) {
  const dir = tmp(tag), warns = [];
  const seeded = await seed(dir);
  fs.unlinkSync(ledgerOf(dir));
  fs.writeFileSync(path.join(dir, 'attachments', ACC, CONV, seeded[2]) + '.json', '{"bytes": 10');   // torn
  const o = open(mod, dir, warns);
  o.st.attachmentUsage(ACC);
  const u = await settled(o.st);
  o.st.attachmentUsage(ACC);
  shut(o);
  return { files: u.files, bytes: u.bytes, said: warns.filter((l) => /meta that is missing or does not parse/.test(l)).length, kept: filesOf(dir).includes(seeded[2]) };
}
{
  const r = await badMetaLeg(CS, 'badmeta');
  ok(r.files === N && r.bytes === N * SIZE && r.said === 1 && r.kept, `⑤ a meta that does not parse: counted by its file's own size (${r.files} files, ${r.bytes} bytes), said once (${r.said}), never removed (${r.kept})`, r);
  const STAT = "        try { const st = await fs.promises.stat(f); if (st.isFile()) { found[`${c}/${nm}`] = { bytes: st.size, usedAt: Math.round(st.mtimeMs) || 0 }; bad++; } } catch (e) { if (!e || e.code !== 'ENOENT') failed = failed || (e && e.code) || 'error'; }";
  await redOf(STAT, async () => {
    const rs = await badMetaLeg(M.load('src/channel-store.js', anchored(SRC, STAT, '', 'a rebuild that skips a meta that does not parse'), 'skip-bad'), 'badmeta-red');
    ok(rs.files === N - 1, `⑤ RED CONTROL: a rebuild that skips the meta that does not parse — ${rs.files} of ${N} counted (its file orphaned) — the leg above would go red`, rs);
  });
}

// ═══ ⑥ A FOLDER THAT CANNOT BE LISTED ═══
console.log('⑥ a folder that cannot be listed: unfinished — counted what could be read, nothing evicted, said once, walked again after its wait');
async function listLeg(mod, tag, which) {
  const dir = tmp(tag), warns = [];
  await seed(dir);
  { const o = open(CS, dir, [], 1e12 + 1e6); for (let i = 0; i < 2; i++) await o.st.attachmentPut(ACC, 'c2', `two-${i}`, { data: Buffer.alloc(SIZE, 50 + i), mime: 'image/png', msg: `t${i}` }, { budgetBytes: 1e9 }); await settled(o.st); o.st.lruFlush(); shut(o); }
  const lf = ledgerOf(dir);
  fs.unlinkSync(lf);   // the release's case: the ledger gone, two conversations' folders full
  const target = which === 'root' ? path.join(dir, 'attachments', ACC) : path.join(dir, 'attachments', ACC, 'c2');
  const D0 = fs.promises.readdir; let lists = 0, failing = true;
  fs.promises.readdir = async function (q, ...x) { if (path.resolve(String(q)) === target) { lists++; if (failing) throw Object.assign(new Error('EIO: placed'), { code: 'EIO' }); } return D0.call(this, q, ...x); };
  const clock = { t: 2e12 };
  const w = SW.create({ log: quiet }), st = mod.createChannelStore({ dir, now: () => (clock.t += 1), log: { log() {}, info() {}, warn: (x) => warns.push(String(x)), error() {} }, writer: w });
  let r;
  try {
    st.attachmentUsage(ACC); const u1 = await settled(st);
    for (let k = 0; k < 5; k++) st.attachmentUsage(ACC);   // later uses before its wait: no new walk
    await st.attachmentPut(ACC, CONV, 'over', { data: Buffer.alloc(SIZE, 99), mime: 'image/png', msg: 'o' }, { budgetBytes: SIZE + 100 });   // past a one-file bound
    st.lruFlush(); await w.durable(lf);
    let led = null; try { led = JSON.parse(R0.call(fs, lf, 'utf8')); } catch { }
    const both = () => filesOf(dir).length + fs.readdirSync(path.join(dir, 'attachments', ACC, 'c2')).filter((x) => !x.endsWith('.json') && !x.includes('.tmp-')).length;   // the two conversations' cached files
    const mid = { counted: u1.files, lists, onDisk: both(), v: led ? led.v : null, said: warns.filter((l) => /could not be rebuilt whole/.test(l)).length };
    failing = false; clock.t += 31e3;   // the storage answers again, and the wait has passed
    st.attachmentUsage(ACC); const u2 = await settled(st); st.lruFlush(); await w.durable(lf);
    let led2 = null; try { led2 = JSON.parse(R0.call(fs, lf, 'utf8')); } catch { }
    r = { mid, whole: u2.files, v2: led2 ? led2.v : null, saidAfter: warns.filter((l) => /could not be rebuilt whole/.test(l)).length };
  } finally { fs.promises.readdir = D0; try { st.close(); } catch { } try { w.stop(); } catch { } }
  return r;
}
for (const which of ['conv', 'root']) {
  const r = await listLeg(CS, `list-${which}`, which);
  const want = which === 'conv' ? N : 0;   // the conversation's folder that failed holds 2 of the N + 2 files; the root holds them all
  ok(r.mid.counted === want && r.mid.lists === 1 && r.mid.onDisk === N + 3 && r.mid.v !== 2 && r.mid.said === 1 && r.whole === N + 3 && r.v2 === 2 && r.saidAfter === 1, `⑥ ${which === 'conv' ? 'a conversation\'s folder' : 'the account\'s folder'} could not be listed (EIO placed): UNFINISHED — ${r.mid.counted} counted, listed once in six uses (${r.mid.lists}), nothing evicted past a one-file bound (${r.mid.onDisk} on disk), saved without its mark (v ${r.mid.v}), said once (${r.mid.said}); after its wait a walk lists it whole (${r.whole} counted, v ${r.v2})`, r);
}
{
  const SKIP = "      try { names = await fs.promises.readdir(path.join(root, c)); } catch (e) { if (!e || e.code !== 'ENOENT') failed = failed || (e && e.code) || 'error'; continue; }";
  await redOf(SKIP, async () => {
    const rs = await listLeg(M.load('src/channel-store.js', anchored(SRC, SKIP, '      try { names = await fs.promises.readdir(path.join(root, c)); } catch { continue; }', 'a failing listing skipped silently (the commit\'s)'), 'skip-list'), 'list-red', 'conv');   // stale-pins: kept (the red control restores the commit's silent skip)
    ok(rs.mid.v === 2, `⑥ RED CONTROL: a conversation's failing listing skipped silently — the walk saved as the truth (v ${rs.mid.v}) without that folder's files — the leg above would go red`, rs);
  });
}

// ═══ ⑦ ADMITTED DURING THE REBUILD AND FOUND IN THE FOLDER ═══
console.log('⑦ a file admitted during the rebuild and found in the folder: counted once');
async function onceLeg(mod, tag) {
  const dir = tmp(tag);
  const seeded = await seed(dir);
  fs.unlinkSync(ledgerOf(dir));
  const stalled = path.join(dir, 'attachments', ACC, CONV, seeded[0]) + '.json';
  let release = null, hit = false;
  const gate = new Promise((z) => { release = z; });
  fs.promises.readFile = async function (q, ...x) { if (path.resolve(String(q)) === stalled && !hit) { hit = true; await gate; } return P0.call(this, q, ...x); };
  const o = open(mod, dir);
  let r;
  try {
    o.st.attachmentUsage(ACC);
    for (let k = 0; k < 100 && !hit; k++) await turns(10);
    await o.st.attachmentPut(ACC, CONV, 'att-3', { data: Buffer.alloc(SIZE, 100), mime: 'image/png', msg: 'm3' }, { budgetBytes: 1e9 });   // the same file again: in the folder AND admitted
    release();
    const u = await settled(o.st);
    r = { hit, files: u.files, bytes: u.bytes };
  } finally { restore(); release(); shut(o); }
  return r;
}
{
  const r = await onceLeg(CS, 'once');
  ok(r.hit && r.files === N && r.bytes === N * SIZE, `⑦ a file admitted during the held rebuild and found in the folder is counted ONCE (${r.files} of ${N} files, ${r.bytes} bytes)`, r);
  const KEY = '        if (meta && typeof meta === \'object\' && Number.isFinite(Number(meta.bytes))) { found[`${c}/${nm}`] = { bytes: Number(meta.bytes), usedAt: Number(meta.at) || 0 }; return; }';
  await redOf(KEY, async () => {
    const rk = await onceLeg(M.load('src/channel-store.js', anchored(SRC, KEY, '        if (meta && typeof meta === \'object\' && Number.isFinite(Number(meta.bytes))) { found[nm] = { bytes: Number(meta.bytes), usedAt: Number(meta.at) || 0 }; return; }', 'the walk\'s key without its conversation'), 'key-cut'), 'once-red');
    ok(rk.files !== N, `⑦ RED CONTROL: the walk's key without its conversation — the admitted file counted twice (${rk.files} of ${N}) — the leg above would go red`, rk);
  });
}

// ═══ ⑧ A CLOSE DURING A REBUILD ═══
console.log('⑧ a close during a rebuild saves it unfinished; the next store rebuilds it and counts every file');
async function closeLeg(mod, tag) {
  const dir = tmp(tag);
  const seeded = await seed(dir);
  const lf = ledgerOf(dir);
  fs.unlinkSync(lf);
  const stalled = path.join(dir, 'attachments', ACC, CONV, seeded[0]) + '.json';
  let release = null, hit = false;
  const gate = new Promise((z) => { release = z; });
  fs.promises.readFile = async function (q, ...x) { if (path.resolve(String(q)) === stalled && !hit) { hit = true; await gate; } return P0.call(this, q, ...x); };
  const o = open(mod, dir);
  let r;
  try {
    o.st.attachmentUsage(ACC);
    for (let k = 0; k < 100 && !hit; k++) await turns(10);
    await o.st.attachmentPut(ACC, CONV, 'late', { data: Buffer.alloc(SIZE, 110), mime: 'image/png', msg: 'l' }, { budgetBytes: 1e9 });
    shut(o);   // THE CLOSE, the rebuild still held
    let led = null; try { led = JSON.parse(R0.call(fs, lf, 'utf8')); } catch { }
    release(); restore();
    const o2 = open(mod, dir);
    o2.st.attachmentUsage(ACC); const u = await settled(o2.st);
    shut(o2);
    r = { hit, v: led ? led.v : null, kept: led ? Object.keys(led.items || {}).length : 0, files: u.files };
  } finally { restore(); release(); }
  return r;
}
{
  const r = await closeLeg(CS, 'close');
  ok(r.hit && r.v === 1 && r.kept === 1 && r.files === N + 1, `⑧ a close during a held rebuild saved it UNFINISHED (v ${r.v}, the put kept: ${r.kept}); the next store rebuilt it and counts every file (${r.files} of ${N + 1})`, r);
  const MARK = '    l.v = lruUnfinished.has(adapterId) ? 1 : LRU_V;';
  await redOf(MARK, async () => {
    const rm = await closeLeg(M.load('src/channel-store.js', anchored(SRC, MARK, '    l.v = LRU_V;', 'a close that saves it as the truth'), 'close-truth'), 'close-red');
    ok(rm.v === 2 && rm.files === 1, `⑧ RED CONTROL: a close that saves a rebuild in flight as the truth (v ${rm.v}) — the next store takes it as it is and counts ${rm.files} of ${N + 1} (the rest orphaned) — the leg above would go red`, rm);
  });
}

// ═══ ⑨ «FORGET ITS DATA» DURING A REBUILD ═══
console.log('⑨ the account forgotten during a held rebuild: the next put rebuilds at once, and the old walk lands nothing');
// B-92fc (the train's line 582): a forgotten account writes nothing until the same id is added again — its gone mark ends then
async function readd(st) { if (typeof st.joinedOf !== 'function') return; await st.adapters.update((a) => { a.adapters.push({ id: ACC, kind: 'fake', label: 'Fake', enabled: true }); }); await st.joinedOf(ACC); }
async function purgeLeg(mod, tag, waitMs = 2000) {
  const dir = tmp(tag);
  const seeded = await seed(dir);
  fs.unlinkSync(ledgerOf(dir));
  const stalled = path.join(dir, 'attachments', ACC, CONV, seeded[0]) + '.json';
  let release = null, hit = false;
  const gate = new Promise((z) => { release = z; });
  fs.promises.readFile = async function (q, ...x) { if (path.resolve(String(q)) === stalled && !hit) { hit = true; await gate; } return P0.call(this, q, ...x); };
  const o = open(mod, dir);
  let r;
  try {
    o.st.attachmentUsage(ACC);
    for (let k = 0; k < 100 && !hit; k++) await turns(10);
    await o.st.purgeAccount(ACC);   // «Forget its data» (its marks set at once, the rebuild's among them; its folders removed off the loop) — the rebuild still held
    await readd(o.st);   // the train's B-92fc law: a forgotten account writes nothing until it is ADDED AGAIN
    await o.st.attachmentPut(ACC, CONV, 'p1', { data: Buffer.alloc(SIZE, 70), mime: 'image/png', msg: 'q1' }, { budgetBytes: 1e9 });
    // THE NEXT PUT REBUILDS AT ONCE: its own walk settles while the forgotten one is still held (never waits on it)
    const atOnce = await Promise.race([o.st.attachmentLedgerSettled(ACC).then(() => true), turns(waitMs).then(() => false)]);
    release();
    const u = await settled(o.st);
    for (let k = 0; k < 5; k++) await turns(10);   // the old walk lands too
    await o.st.attachmentPut(ACC, CONV, 'p2', { data: Buffer.alloc(SIZE, 71), mime: 'image/png', msg: 'q2' }, { budgetBytes: SIZE + 100 });
    r = { hit, atOnce, files: u.files, onDisk: filesOf(dir).length, after: o.st.attachmentUsage(ACC).files };
  } finally { restore(); release(); shut(o); }
  return r;
}
{
  const r = await purgeLeg(CS, 'purge');
  ok(r.hit && r.atOnce && r.files === 1 && r.onDisk === 1 && r.after === 1, `⑨ the account forgotten while its rebuild was held: the next put's ledger rebuilt AT ONCE, the forgotten walk still held (${r.atOnce}), and whole (${r.files} counted, nothing of the forgotten folder), so a put past a one-file bound evicts again (${r.onDisk} on disk, ${r.after} counted)`, r);
  const CLEAR = '    lruRebuilding.delete(adapterId); lruUnfinished.delete(adapterId); lruAdmitted.delete(adapterId);';
  await redOf(CLEAR, async () => {
    const rc = await purgeLeg(M.load('src/channel-store.js', anchored(SRC, CLEAR, '', 'a forget that leaves the rebuild in flight'), 'purge-keeps'), 'purge-red', 300);   // its mutant waits on a walk held until the release: a short bound
    ok(rc.atOnce === false, `⑨ RED CONTROL: «Forget its data» leaves the rebuild in flight — the next put's ledger waits on the forgotten walk (settled while the forgotten walk is held: ${rc.atOnce}), unfinished until a later use walks again — the leg above would go red`, rc);
  });
}

// ═══ ⑨b THE FORGOTTEN WALK LEAVES THE NEXT REBUILD's ADMITTED SET ALONE ═══
console.log('⑨b the forgotten walk lands while the next rebuild is held: a put admitted to that rebuild is counted');
async function admittedLeg(mod, tag) {
  const dir = tmp(tag);
  const seeded = await seed(dir);
  fs.unlinkSync(ledgerOf(dir));
  const first = path.join(dir, 'attachments', ACC, CONV, seeded[0]) + '.json', second = path.join(dir, 'attachments', ACC, CONV, blob('p1', 'q1')) + '.json';
  let rel1 = () => {}, rel2 = () => {}, hit1 = false, hit2 = false;
  const g1 = new Promise((z) => { rel1 = z; }), g2 = new Promise((z) => { rel2 = z; });
  fs.promises.readFile = async function (q, ...x) { const p = path.resolve(String(q)); if (p === first && !hit1) { hit1 = true; await g1; } else if (p === second && !hit2) { hit2 = true; await g2; } return P0.call(this, q, ...x); };
  const o = open(mod, dir);
  let r;
  try {
    o.st.attachmentUsage(ACC);   // the FIRST walk, held at a meta
    for (let k = 0; k < 100 && !hit1; k++) await turns(10);
    await o.st.purgeAccount(ACC);
    await readd(o.st);
    await o.st.attachmentPut(ACC, CONV, 'p1', { data: Buffer.alloc(SIZE, 80), mime: 'image/png', msg: 'q1' }, { budgetBytes: 1e9 });   // the SECOND walk starts, held at p1's meta
    for (let k = 0; k < 100 && !hit2; k++) await turns(10);
    await o.st.attachmentPut(ACC, CONV, 'p3', { data: Buffer.alloc(SIZE, 81), mime: 'image/png', msg: 'q3' }, { budgetBytes: 1e9 });   // admitted to the second rebuild, after its listing
    rel1();   // the forgotten walk lands now, the second still held
    for (let k = 0; k < 5; k++) await turns(10);
    rel2();
    const u = await settled(o.st);
    r = { hit1, hit2, files: u.files };
  } finally { restore(); rel1(); rel2(); shut(o); }
  return r;
}
{
  const r = await admittedLeg(CS, 'admitted');
  ok(r.hit1 && r.hit2 && r.files === 2, `⑨b the forgotten walk landed while the next rebuild was held: the put admitted to that rebuild after its listing is counted at its landing (${r.files} of 2: p1 and p3)`, r);
  const IDC = '      if (lruRebuilding.get(adapterId) !== p) return;';
  await redOf(IDC, async () => {
    const rn = await admittedLeg(M.load('src/channel-store.js', anchored(SRC, IDC, '      lruAdmitted.delete(adapterId);\n      if (lruRebuilding.get(adapterId) !== p) return;', 'a landing that drops the admitted set before its identity check'), 'admitted-cut'), 'admitted-red');
    ok(rn.files === 1, `⑨b RED CONTROL: a landing that drops the admitted set before its identity check — the forgotten walk takes the next rebuild's set, and the put admitted to it is pruned (${rn.files} of 2) — the leg above would go red`, rn);
  });
}

// ═══ ⑥b A FILE THAT COULD NOT BE ASKED ═══
console.log('⑥b a file whose meta and stat answer EIO, in an earlier version\'s ledger: the walk unfinished, the entry kept');
async function statLeg(mod, tag) {
  const dir = tmp(tag);
  const seeded = await seed(dir);
  const lf = ledgerOf(dir), led = JSON.parse(R0.call(fs, lf, 'utf8'));
  led.v = 1; fs.writeFileSync(lf, JSON.stringify(led));   // an earlier version's ledger: rebuilt, every entry there
  const X = path.join(dir, 'attachments', ACC, CONV, seeded[2]), S0 = fs.promises.stat;
  const eio = () => Object.assign(new Error('EIO: placed'), { code: 'EIO' });
  fs.promises.readFile = async function (q, ...x) { if (path.resolve(String(q)) === X + '.json') throw eio(); return P0.call(this, q, ...x); };
  fs.promises.stat = async function (q, ...x) { if (path.resolve(String(q)) === X) throw eio(); return S0.call(this, q, ...x); };
  const o = open(mod, dir);
  let r;
  try {
    o.st.attachmentUsage(ACC); const u = await settled(o.st);
    restore(); fs.promises.stat = S0;
    o.st.lruFlush(); await o.w.durable(lf);
    let l2 = null; try { l2 = JSON.parse(R0.call(fs, lf, 'utf8')); } catch { }
    r = { files: u.files, v: l2 ? l2.v : null };
  } finally { restore(); fs.promises.stat = S0; shut(o); }
  return r;
}
{
  const r = await statLeg(CS, 'stat-eio');
  ok(r.files === N && r.v === 1, `⑥b a file whose meta and stat answer EIO: the walk UNFINISHED — its entry kept (${r.files} of ${N} counted), the ledger saved without its mark (v ${r.v})`, r);
  const STATC = "} catch (e) { if (!e || e.code !== 'ENOENT') failed = failed || (e && e.code) || 'error'; }   // line 743's should";
  await redOf(STATC, async () => {
    const rn = await statLeg(M.load('src/channel-store.js', anchored(SRC, STATC, "} catch { /* gone meanwhile */ }   // line 743's should", 'a stat\'s failure read as gone (the commit\'s)'), 'stat-gone'), 'stat-red');
    ok(rn.files === N - 1 && rn.v === 2, `⑥b RED CONTROL: a stat's failure read as «gone» — the whole walk prunes a file still there (${rn.files} of ${N}, v ${rn.v}) — the leg above would go red`, rn);
  });
}

// ═══ ②b AN EARLIER VERSION's LEDGER WHOSE FILES ARE ALL GONE ═══
console.log('②b an earlier version\'s ledger whose files are all gone: every entry pruned, the ledger saved once (v 2, empty)');
async function allGoneLeg(mod, tag) {
  const dir = tmp(tag);
  await seed(dir);
  const lf = ledgerOf(dir), led = JSON.parse(R0.call(fs, lf, 'utf8'));
  fs.rmSync(path.join(dir, 'attachments', ACC, CONV), { recursive: true, force: true });
  led.v = 1; fs.writeFileSync(lf, JSON.stringify(led));
  const o = open(mod, dir);
  o.st.attachmentUsage(ACC); const u = await settled(o.st);
  o.st.lruFlush(); await o.w.durable(lf);
  let l2 = null; try { l2 = JSON.parse(R0.call(fs, lf, 'utf8')); } catch { }
  shut(o);
  return { files: u.files, v: l2 ? l2.v : null, kept: l2 && l2.items ? Object.keys(l2.items).length : -1 };
}
{
  const r = await allGoneLeg(CS, 'all-gone');
  ok(r.files === 0 && r.v === 2 && r.kept === 0, `②b an earlier version's ledger whose ${N} files are all gone: every entry pruned (${r.files} counted) and the ledger saved once (v ${r.v}, ${r.kept} entries)`, r);
  const DIRTY = '      if (Object.keys(l.items).length || pruned) { lruDirty.add(adapterId); lruTouch(adapterId); }';
  await redOf(DIRTY, async () => {
    const rn = await allGoneLeg(M.load('src/channel-store.js', anchored(SRC, DIRTY, '      if (Object.keys(l.items).length) { lruDirty.add(adapterId); lruTouch(adapterId); }', 'a landing that saves only a ledger with entries'), 'save-nonempty'), 'all-gone-red');   // stale-pins: kept (the red control restores the commit's condition)
    ok(rn.v === 1 && rn.kept === N, `②b RED CONTROL: a landing that saves only a ledger with entries — the dead v ${rn.v} ledger stays with its ${rn.kept} entries, walked again at every start — the leg above would go red`, rn);
  });
}


// ═══ ⑩ THE SAVE OFF THE LOOP ═══
console.log('⑩ the ledger\'s save under a placed slow rename: no synchronous write on the loop, the ledger on disk through the writer');
async function offLoopLeg(mod, tag) {
  const dir = tmp(tag);
  await seed(dir);
  const lf = ledgerOf(dir), under = path.join(dir, 'attachments');
  const o = open(mod, dir);
  const SYNCW = ['renameSync', 'writeFileSync', 'mkdirSync', 'chmodSync'], orig = {}, seen = [];
  const I = new Int32Array(new SharedArrayBuffer(4));
  let r;
  try {
    o.st.attachmentUsage(ACC); await settled(o.st);
    for (const k of SYNCW) { orig[k] = fs[k]; fs[k] = function (...a) { const p = path.resolve(String(a[0] || '')); if (p.startsWith(under)) { seen.push(`${k}(${path.basename(p)})`); if (k === 'renameSync') Atomics.wait(I, 0, 0, LH.HOLD_MS); } return orig[k].apply(this, a); }; }
    let gap;
    try { gap = await loopGap(async () => { o.st.attachmentGet(ACC, CONV, 'att-1', 'm1'); o.st.lruFlush(); await o.w.durable(lf); }); } finally { for (const k of SYNCW) fs[k] = orig[k]; }
    let led = null; try { led = JSON.parse(R0.call(fs, lf, 'utf8')); } catch { }
    const hit = led && led.items ? led.items[`${CONV}/${blob('att-1', 'm1')}`] : null;
    r = { gap, seen, v: led ? led.v : null, hitAt: hit ? hit.usedAt : 0 };
  } finally { shut(o); }
  return r;
}
{
  const r = await offLoopLeg(CS, 'offloop');
  ok(r.seen.length === 0 && r.gap < LH.HOLD_MS && r.v === 2 && r.hitAt > 0, `⑩ a hit and the ledger's flush under a placed slow rename (the tree's hold, ${LH.HOLD_MS} ms): ${r.seen.length} synchronous write calls on the loop${r.seen.length ? ' (' + r.seen.join(' ') + ')' : ''}, its longest gap ${r.gap} ms, under the hold; the ledger on disk through the writer (v ${r.v}, the hit's stamp ${r.hitAt > 0})`, r);
  const OWE = "    owe(file, { name: 'channels-lru.write', produce: () => lruBytes(adapterId), mode: 0o600, makeDir: true });";
  await redOf(OWE, async () => {
    const rn = await offLoopLeg(M.load('src/channel-store.js', anchored(SRC, OWE, "    fs.mkdirSync(path.join(attRoot, safeSeg(adapterId)), { recursive: true, mode: 0o700 });\n    const l0 = lruCache.get(adapterId); l0.v = lruUnfinished.has(adapterId) ? 1 : LRU_V;\n    writeJsonAtomic(lruFile(adapterId), l0, { mode: 0o600 });", 'the release\'s save on the loop'), 'save-on-loop'), 'offloop-red');
    ok(rn.seen.some((x) => /^renameSync/.test(x)) && rn.gap >= LH.HOLD_MS * 0.8, `⑩ RED CONTROL: the release's save — ${rn.seen.length} synchronous write calls on the loop (${rn.seen.join(' ')}), the loop held ${rn.gap} ms by the placed rename — the leg above would go red`, rn);
  });
}

// ═══ ⑪ A STOP's FLUSH ═══
console.log('⑪ a hit\'s stamp owed to the coalesced flush, the store closed at once: the ledger on disk holds it');
async function stopLeg(mod, tag) {
  const dir = tmp(tag);
  await seed(dir);
  const lf = ledgerOf(dir), key = `${CONV}/${blob('att-1', 'm1')}`;
  const o = open(mod, dir);
  o.st.attachmentUsage(ACC); await settled(o.st);
  const before = JSON.parse(R0.call(fs, lf, 'utf8')).items[key].usedAt;
  o.st.attachmentGet(ACC, CONV, 'att-1', 'm1');   // a hit: its stamp owed to the 5 s coalesced flush, not written yet
  const owed = JSON.parse(R0.call(fs, lf, 'utf8')).items[key].usedAt === before;
  shut(o);   // THE STOP at once
  let after = before; try { after = JSON.parse(R0.call(fs, lf, 'utf8')).items[key].usedAt; } catch { }
  return { owed, moved: after > before };
}
{
  const r = await stopLeg(CS, 'stop');
  ok(r.owed && r.moved, `⑪ a hit's stamp owed to the coalesced flush (not on disk yet: ${r.owed}), the store closed at once: the ledger on disk holds it (${r.moved})`, r);
  // THE PREMISE of both controls (line 877's round, lens three): this store owed no ledger write before the hit, so lruFile is not in
  // the close's flush list — the stamp can reach the disk only through close's lruFlush → lruSave → owe → writeNow (closed)
  const CLOSEF = '    lruFlush();\n';
  await redOf(CLOSEF, async () => {
    const rn = await stopLeg(M.load('src/channel-store.js', anchored(SRC, CLOSEF, '', 'a close that does not flush the ledger'), 'close-noflush'), 'stop-red');
    ok(!rn.moved, `⑪ RED CONTROL: a close that does not flush the ledger — the owed stamp is lost (on disk moved: ${rn.moved}) — the leg above would go red`, rn);
  });
  const NOWW = '    if (closed) writeNow(file);\n';
  await redOf(NOWW, async () => {
    const rw = await stopLeg(M.load('src/channel-store.js', anchored(SRC, NOWW, '', 'an owe after close that does not write now'), 'owe-nonow'), 'stop-red2');
    ok(!rw.moved, `⑪ RED CONTROL (line 877's round, lens one): an owe after close that hands the write and returns (no writeNow) — the stamp is lost when the writer stops (on disk moved: ${rw.moved}) — the leg above would go red`, rw);
  });
}

// ═══ ⑫ A LEDGER WRITE IN FLIGHT ACROSS «FORGET ITS DATA» (line 877's required follow, 主开发 r3958) ═══
console.log('⑫ a ledger write held in flight across «Forget its data»: after the purge answers, the attachments folder is not there and done holds');
const STAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs'));
// the write's hold: longer than a purge that does not wait for it takes (a few ms here), so the red control's purge answers
// before the held write lands; the leg's own purge waits it out
const FLIGHT_MS = 400;
async function flightLeg(mod, tag) {
  const dir = tmp(tag);
  await seed(dir);
  const lf = ledgerOf(dir), af = path.join(dir, 'attachments', ACC);
  const S = STAND.make(dir + '-stand');
  let t = 2e12; const w = SW.create({ log: quiet, workerPath: S.path });
  const st = mod.createChannelStore({ dir, now: () => (t += 1000), log: quiet, writer: w });
  let r;
  try {
    st.attachmentUsage(ACC); await settled(st);
    S.hold('lru.json', FLIGHT_MS);   // the ledger's write held on the writer's thread BEFORE its temp is opened
    st.attachmentGet(ACC, CONV, 'att-1', 'm1'); st.lruFlush(); w.durable(lf);   // a hit's stamp owed, asked now
    let taken = false;
    for (let k = 0; k < 200 && !(taken = w.stats().some((x) => x.inflight && x.file === lf)); k++) await turns(10);   // the write in flight, held
    const ans = await st.purgeAccount(ACC);   // «Forget its data» while it flies
    const atAnswer = fs.existsSync(af);
    S.unhold('lru.json');
    for (let k = 0; k < 300 && w.stats().some((x) => x.inflight); k++) await turns(10);   // the held write landed and its file was unlinked
    await turns(50);
    r = { taken, done: !!(ans && ans.done), files: ans && ans.files, atAnswer, after: fs.existsSync(af), ledger: fs.existsSync(lf) };
  } finally { try { st.close(); } catch { } try { w.stop(); } catch { } }
  return r;
}
{
  const r = await flightLeg(CS, 'flight');
  ok(r.taken && r.done && !r.atAnswer && !r.after && !r.ledger, `⑫ a ledger write held in flight (${r.taken}) across «Forget its data»: the purge answered done (${r.done}, files ${JSON.stringify(r.files)}), the account's attachments folder not there at the answer (${!r.atAnswer}) nor after the held write ended (${!r.after}), no ledger (${!r.ledger})`, r);
  const SETTLE = "    const roots = [own, folders.files].map((q) => q + path.sep);\n    const flying = () => { try { return W().stats().some((x) => x.inflight && roots.some((q) => String(x.file || '').startsWith(q))); } catch { return false; } };\n";
  await redOf(SETTLE, async () => {
    const rs = await flightLeg(M.load('src/channel-store.js', anchored(SRC, SETTLE, "    const flying = () => { try { return W().stats().some((x) => x.inflight && String(x.file || '').startsWith(own + path.sep)); } catch { return false; } };\n", 'the settle of the own folder alone'), 'settle-own'), 'flight-red');   // stale-pins: kept (the red control restores the release's settle line)
    ok(rs.taken && rs.done && rs.after, `⑫ RED CONTROL: the settle that waits only for the own folder — the purge answered done (${rs.done}) and the held write made the removed account's attachments folder again after it (${rs.after}) — the leg above would go red`, rs);
  });
}

// ═══ ⑫b A LEDGER WRITE STILL OWED AT THE PURGE (line 877's round, lens three: the forget and lruBytes' guard, each with a red) ═══
console.log('⑫b a ledger write still owed at «Forget its data», then a late read of the removed account: the writer holds nothing of it, no byte written');
async function owedLeg(mod, tag) {
  const dir = tmp(tag);
  await seed(dir);
  const lf = ledgerOf(dir), af = path.join(dir, 'attachments', ACC);
  const o = open(mod, dir);
  let r;
  try {
    o.st.attachmentUsage(ACC); await settled(o.st);
    o.st.attachmentGet(ACC, CONV, 'att-1', 'm1'); o.st.lruFlush();   // the stamp OWED to the writer (paced: not taken yet)
    const owed = o.w.pending(lf);
    const pp = o.st.purgeAccount(ACC);   // its marks and forgets are set synchronously, before any wait
    o.st.attachmentUsage(ACC);   // a late read of the removed account at once: its ledger's cache made again (empty), before the writer's pace
    const ans = await pp;
    const held = o.w.pending(lf);   // what the writer still holds of the ledger once the purge answered
    o.w.durable(lf);   // the ledger's write asked NOW (urgent): what the writer still holds of it is taken at once, never after its pace
    for (let k = 0; k < 200 && o.w.pending(lf); k++) await turns(10);   // past the writer's pace
    await turns(50);
    r = { owed, done: !!(ans && ans.done), held, after: fs.existsSync(af), ledger: fs.existsSync(lf) };
  } finally { shut(o); }
  return r;
}
{
  const r = await owedLeg(CS, 'owed');
  ok(r.owed && r.done && !r.held && !r.after && !r.ledger, `⑫b a ledger write still owed (${r.owed}) at «Forget its data», then a late read: the writer holds nothing of it after the purge (${!r.held}), no folder (${!r.after}) and no ledger (${!r.ledger}) after its pace`, r);
  const FORGET = "    try { W().forget(lruFile(adapterId)); } catch { }   // B-0248 row 5: the ledger's owed write too\n";
  const GUARD = "  function lruBytes(adapterId) {\n    if (goneAccounts.has(adapterId)) return null;\n";
  await redOf(FORGET, async () => {
    const rf = await owedLeg(M.load('src/channel-store.js', anchored(SRC, FORGET, '', 'a purge that forgets no ledger write'), 'purge-noforget'), 'owed-red1');
    ok(rf.held === true, `⑫b RED CONTROL: the purge without its forget of the ledger — the writer still holds the removed account's ledger write after the purge (${rf.held}; lruBytes' guard then makes it write nothing: folder ${rf.after}) — the leg above would go red`, rf);
    const rg = await owedLeg(M.load('src/channel-store.js', anchored(anchored(SRC, FORGET, '', 'no forget'), GUARD, '  function lruBytes(adapterId) {\n', 'no guard'), 'purge-noforget-noguard'), 'owed-red2');
    ok(rg.after === true || rg.ledger === true, `⑫b RED CONTROL: without the forget AND lruBytes' guard — the removed account's ledger written again after the purge (folder ${rg.after}, ledger ${rg.ledger}) — the leg above would go red`, rg);
  });
}

// ═══ ⑬ THE EVICTION MEETS A PUT OF ITS OWN VICTIM (主开发 r12632: the eviction's own unit, after F3) ═══
console.log('⑬ the eviction meets a put of its own victim: a put after the judging waits for the victim\'s unlinks; a victim whose put is in flight is skipped — the fresh file and its entry stand');
{
  const U0 = fs.promises.unlink, RN0 = fs.promises.rename;
  const putAt = (o, att, byte, budget) => o.st.attachmentPut(ACC, CONV, att, { data: Buffer.alloc(SIZE, byte), mime: 'image/png', msg: `m-${att}` }, { budgetBytes: budget });
  const outOf = async (o, dir, vFile, rN, extra) => ({ ...extra, evictedOld: ((rN && rN.evicted) || []).some((k) => k.endsWith('/' + path.basename(vFile))), stands: fs.existsSync(vFile) && fs.readFileSync(vFile)[0] === 99, known: await o.st.attachmentKnownAsync(ACC, CONV, 'old', 'm-old') });
  // (a) the victim's first unlink held (the eviction judged it); the victim put again meanwhile; released
  async function afterJudging(mod) {
    const dir = tmp('evict-a'), o = open(mod, dir);
    try {
      await putAt(o, 'old', 97, 1e9);
      const vFile = path.join(dir, 'attachments', ACC, CONV, filesOf(dir)[0]);
      let release = null, held = false;
      fs.promises.unlink = function (p, ...a) { if (String(p) === vFile && !held) { held = true; return new Promise((res, rej) => { release = () => U0.call(fs.promises, p, ...a).then(res, rej); }); } return U0.call(this, p, ...a); };
      const pN = putAt(o, 'new', 98, SIZE + 100);   // past the bound: «old» is the victim
      for (let i = 0; i < 400 && !held; i++) await turns(5);
      const pR = putAt(o, 'old', 99, 1e9);   // the victim put again, after the judging
      const early = await Promise.race([pR.then(() => true, () => true), turns(100).then(() => false)]);   // a put that does not wait lands while the unlink is held
      if (release) release();
      const [rN] = await Promise.all([pN, pR]);
      return await outOf(o, dir, vFile, rN, { held, early });
    } finally { fs.promises.unlink = U0; try { o.st.close(); } catch { } try { o.w.stop(); } catch { } }
  }
  // (b) the victim's put IN FLIGHT (its blob's rename held) when another put's eviction judges; released
  async function putInFlight(mod) {
    const dir = tmp('evict-b'), o = open(mod, dir);
    try {
      await putAt(o, 'old', 97, 1e9);
      const vFile = path.join(dir, 'attachments', ACC, CONV, filesOf(dir)[0]);
      let release = null, held = false;
      fs.promises.rename = function (from, to, ...a) { if (String(to) === vFile && !held) { held = true; return new Promise((res, rej) => { release = () => RN0.call(fs.promises, from, to, ...a).then(res, rej); }); } return RN0.call(this, from, to, ...a); };
      const pR = putAt(o, 'old', 99, 1e9);
      for (let i = 0; i < 400 && !held; i++) await turns(5);
      const pN = putAt(o, 'new', 98, SIZE + 100);   // past the bound: «old» is the only one it may take
      const nFirst = await Promise.race([pN.then((r) => r || {}, () => ({})), turns(100).then(() => null)]);
      if (release) release();
      const [rN] = await Promise.all([pN, pR]);
      return await outOf(o, dir, vFile, rN, { held, skipped: !!nFirst && !((nFirst.evicted || []).length) });
    } finally { fs.promises.rename = RN0; try { o.st.close(); } catch { } try { o.w.stop(); } catch { } }
  }
  const a = await afterJudging(CS);
  ok(a.held && !a.early && a.evictedOld && a.stands && a.known, `⑬ (a) the victim put again AFTER the eviction judged it (its unlink held: ${a.held}): the put waits for the victim's hand (it did not land meanwhile: ${!a.early}), the eviction takes the old entry, the fresh file stands (${a.stands}) and the ledger knows it (${a.known})`, a);
  const b = await putInFlight(CS);
  ok(b.held && b.skipped && !b.evictedOld && b.stands && b.known, `⑬ (b) a victim whose put is IN FLIGHT (its rename held: ${b.held}) is skipped by the eviction (${b.skipped}); the put lands, its file stands (${b.stands}) and the ledger knows it (${b.known})`, b);
  const NEW_EV = [
    '        const hid = `${adapterId}/${k}`;',
    '        if (attHands.has(hid) || l.items[k] !== x) continue;   // its put (or another eviction) in flight, or its entry changed since the judging',
    '        const took = await attHand(hid, async () => {',
    '          if (l.items[k] !== x) return false;',
    '          const f = path.join(attRoot, safeSeg(adapterId), k);',
    '          try { await fs.promises.unlink(f); } catch {}',
    "          try { await fs.promises.unlink(f + '.json'); } catch {}",
    '          if (l.items[k] !== x) return false;   // the entry judged is the one dropped (nothing else holds the key meanwhile)',
    '          lruDrop(l, k);   // r15020: the running total with it',
    '          return true;',
    '        });',
    '        if (!took) continue;',
    '        total -= Number(x.bytes) || 0;',
    '        evicted.push(k);',
  ].join('\n');
  const OLD_EV = [
    '        const f = path.join(attRoot, safeSeg(adapterId), k);',
    '        try { await fs.promises.unlink(f); } catch {}',
    "        try { await fs.promises.unlink(f + '.json'); } catch {}",
    '        total -= Number(x.bytes) || 0;',
    '        delete l.items[k];',
    '        evicted.push(k);',
  ].join('\n');
  const REL = M.load('src/channel-store.js', anchored(SRC, NEW_EV, OLD_EV, 'the release\'s eviction (no hand, no identity)'), 'evict-release');
  const ar = await afterJudging(REL);
  ok(ar.held && ar.early && !ar.stands && !ar.known, `⑬ RED CONTROL (the release's eviction): the put lands while the victim's unlink is held (${ar.early}); the unlink then removes the FRESH file (stands ${ar.stands}) and the delete its FRESH entry (known ${ar.known}) — (a) above is red on it`, ar);
  const NOSKIP = M.load('src/channel-store.js', anchored(anchored(anchored(SRC,
    '        if (attHands.has(hid) || l.items[k] !== x) continue;   // its put (or another eviction) in flight, or its entry changed since the judging\n', '', 'no skip'),
    '          if (l.items[k] !== x) return false;\n          const f = path.join', '          const f = path.join', 'no identity before the unlinks'),
    '          if (l.items[k] !== x) return false;   // the entry judged is the one dropped (nothing else holds the key meanwhile)\n', '', 'no identity at the delete'), 'evict-noskip');
  const br = await putInFlight(NOSKIP);
  ok(br.held && !br.stands && !br.known, `⑬ RED CONTROL (no skip and no identity — the hand alone): the eviction waits out the put, then unlinks its FRESH file (stands ${br.stands}) and drops its FRESH entry (known ${br.known}) — (b) above is red on it`, br);
}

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
