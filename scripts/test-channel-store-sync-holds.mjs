#!/usr/bin/env node
// test-channel-store-sync-holds — B-360d, 主开发 r1360 (the owner's hub's loop-hold digest, 2026-11-21): two synchronous
// file calls of the Channels store held the hub's loop on the data folder's network share — a mkdir at a vendor search
// (searchMemoWrite ← memoKeep ← vendorSearch: 3 holds) and an open at ingest (attachmentGet ← persistHeldBodies: 2).
// In-process, a real createChannelStore over a temp folder with its own store writer; the main thread's synchronous fs
// calls are COUNTED during each door (the writer's thread is another realm — its mkdir / temp / rename are not counted).
//   ① the vendor-search memo and its twin, the change feed's miss memo: written for an account whose directory does not
//      exist yet — 0 synchronous calls; read back at once (the memo held in memory); on disk through the writer (its thread
//      makes the directory, 0700; the file 0600, the release's bytes). RED: the release's door (mkdir + atomic write).
//   ② a drop while the memo's write is owed: the file is gone after the writer settles, and a new store reads nothing.
//   ③ ingest's question, attachmentGetAsync: the same answer as attachmentGet (a stored body, a missing one), 0
//      synchronous calls (the meta, the bytes' stat, the account's LRU ledger at its first use). RED: a body that asks the
//      synchronous one. ④ the engine's held-bodies road asks the async one.
//   ⑤ B-574d (主开发 r5680, lane nl-journals): the store's six replaces — the message log's retention trim, older-history prepend and
//      a record's rewrite, the side log's trim (the synchronous door, src/fd-close.js renameSynced), an attachment's and a picture's
//      bytes and records (the async door, renameSyncedAsync) — a refused sync fails the write, the old file stands byte for byte, no
//      temp of it left, a new store reads all of it; its witness: the site's temp reached, a gate a site (r5834 (2): an unreached site
//      is red, never a skip). RED: the release's unsynced rename at one site of each door and at the record's async site, by the same pin.
//      ⑤e a purge inside the async door's wait answers null (RED: its catch removed). ⑤b the growth compaction bounded by the bytes it
//      kept; ⑤c never past the read window (RED: the threshold uncapped; the groups' budget blind to the place lines); ⑤d paced, one a
//      second (RED: unpaced) — r5834 (1)/(3).
// Run: node scripts/test-channel-store-sync-holds.mjs
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import './scratch.mjs';   // §113's order (主开发 r1845): the first import after node's own
import { checker } from './lib/check.mjs';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const CS = require(path.join(REPO, 'src/channel-store.js'));
const SW = require(path.join(REPO, 'src/store-writer.js'));
const M = mutantCopies('store-sync-holds', REPO);
const { ok, report } = checker();
const quiet = { log() {}, info() {}, warn() {}, error() {} };
const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'store-sync-holds-'));
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });   // its read: a leg that throws leaves no folder
const SRC = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf8');
const ENGSRC = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
const up = setInterval(() => { }, 1000);   // a hub is up whatever a store waits for: a memo's drop waits for the writer's removal, whose thread and whose wait hold no process up
let n = 0;
const tmp = (tag) => { const d = path.join(ROOT, `${tag}-${n++}`); fs.mkdirSync(d, { recursive: true }); return d; };
// THE COUNT: every synchronous fs call made on this thread while `fn` runs (its promise included)
const SYNC = Object.keys(fs).filter((k) => /Sync$/.test(k) && typeof fs[k] === 'function');
async function syncCalls(fn) {
  const seen = [], orig = {};
  for (const k of SYNC) { orig[k] = fs[k]; fs[k] = function (...a) { seen.push(`${k}(${typeof a[0] === 'string' ? path.basename(a[0]) : ''})`); return orig[k].apply(this, a); }; }
  let r;
  try { r = await fn(); } finally { for (const k of SYNC) fs[k] = orig[k]; }
  return { r, seen };
}
const mode = (f) => fs.statSync(f).mode & 0o777;

// ═══ ① + ② THE TWO MEMOS ═══
console.log('① the vendor-search memo and the feed-miss memo, owed to the writer · ② a drop with its write owed');
async function memoLeg(mod, tag) {
  const dir = tmp(tag), w = SW.create({ log: quiet });
  const st = mod.createChannelStore({ dir, log: quiet, writer: w });
  const memo = { v: 1, identity: { id: 'u-1' }, entries: [{ q: 'invoice', at: 1 }] }, miss = { v: 1, rows: [{ key: 'k1', at: 2 }] };
  const c = await syncCalls(() => { st.searchMemoWrite('gmail', memo); st.feedMissWrite('gmail', miss); });
  const readNow = JSON.stringify(st.searchMemoRead('gmail')) === JSON.stringify(memo) && JSON.stringify(st.feedMissRead('gmail')) === JSON.stringify(miss);
  const f1 = path.join(dir, 'gmail', 'search-memo.json'), f2 = path.join(dir, 'gmail', 'feed-misses.json');
  await w.durable(f1); await w.durable(f2);
  let onDisk = false, modes = null;
  try { onDisk = JSON.stringify(JSON.parse(fs.readFileSync(f1, 'utf8'))) === JSON.stringify(memo) && JSON.stringify(JSON.parse(fs.readFileSync(f2, 'utf8'))) === JSON.stringify(miss); modes = [mode(path.dirname(f1)), mode(f1), mode(f2)]; } catch { }
  // ② a drop while a newer write is owed: the file is gone and a new store reads nothing
  st.searchMemoWrite('gmail', { ...memo, entries: [] });
  await st.searchMemoDrop('gmail');
  await w.durable(f1);
  for (let k = 0; k < 20 && w.pending(f1); k++) await new Promise((z) => setTimeout(z, 25));
  const goneNow = !fs.existsSync(f1) && st.searchMemoRead('gmail') === null;
  try { st.close(); } catch { } try { w.stop(); } catch { }
  const w3 = SW.create({ log: quiet }), st2 = CS.createChannelStore({ dir, log: quiet, writer: w3 }); const after = st2.searchMemoRead('gmail'); try { st2.close(); } catch { } try { w3.stop(); } catch { }
  return { sync: c.seen, readNow, onDisk, modes, gone: goneNow && after === null };
}
{
  const r = await memoLeg(CS, 'memo');
  ok(r.sync.length === 0 && r.readNow && r.onDisk, `① both memos written for an account with no directory yet: ${r.sync.length} synchronous calls on the main thread${r.sync.length ? ' (' + r.sync.join(' ') + ')' : ''}; read back at once (${r.readNow}); on disk through the writer (${r.onDisk})`, r);
  ok(JSON.stringify(r.modes) === JSON.stringify([0o700, 0o600, 0o600]), `① the account's directory made by the writer's thread is 0700, the memos 0600 (${(r.modes || []).map((m) => m.toString(8)).join(' ')})`, r.modes);
  ok(r.gone, '② a memo dropped while its newer write was owed: the file is gone, the store reads nothing, and a new store reads nothing', r);
  // ② IN FLIGHT (its read M6): a write's rename lands AFTER the drop's unlink and before the writer's own unlink — a read then
  // answers null (the drop's tombstone), never the dropped memo; a new memo replaces the tombstone
  const inFlight = async (mod, tag) => {
    const dir = tmp(tag), w = SW.create({ log: quiet }), st = mod.createChannelStore({ dir, log: quiet, writer: w });
    const f1 = path.join(dir, 'gmail', 'search-memo.json');
    st.searchMemoWrite('gmail', { v: 1, identity: { id: 'u-1' }, entries: [{ q: 'old', at: 1 }] }); await w.durable(f1);
    await st.searchMemoDrop('gmail');
    fs.mkdirSync(path.dirname(f1), { recursive: true }); fs.writeFileSync(f1, JSON.stringify({ v: 1, identity: { id: 'u-1' }, entries: [{ q: 'old', at: 1 }] }));   // the in-flight rename, landed late
    const read1 = st.searchMemoRead('gmail');
    st.searchMemoWrite('gmail', { v: 1, identity: { id: 'u-2' }, entries: [] });
    const read2 = st.searchMemoRead('gmail');
    try { st.close(); } catch { } try { w.stop(); } catch { }
    return { read1, read2: read2 && read2.identity && read2.identity.id };
  };
  const fl = await inFlight(CS, 'inflight');
  ok(fl.read1 === null && fl.read2 === 'u-2', `② a dropped memo whose write's rename landed after the unlink: read ${JSON.stringify(fl.read1)} (the tombstone); a new memo replaces it (${fl.read2})`, fl);
  const TM = M.load('src/channel-store.js', anchored(SRC, "  const memoForget = (file) => { memoHeld.set(file, null); try { W().forget(file); } catch { } };", "  const memoForget = (file) => { memoHeld.delete(file); try { W().forget(file); } catch { } };", 'a drop without its tombstone'), 'no-tombstone');
  const flr = await inFlight(TM, 'inflight-red');
  ok(flr.read1 !== null, `② RED CONTROL: a drop without its tombstone — the late rename's memo read back (${JSON.stringify(flr.read1 && flr.read1.entries)}) — the leg above would go red`, flr);
  const MS = M.load('src/channel-store.js', anchored(SRC, "    owe(file, { name: 'channels-search-memo.write', produce: memoBytes(file), mode: 0o600, makeDir: true });", "    fs.mkdirSync(path.join(dir, safeSeg(adapterId)), { recursive: true, mode: 0o700 });\n    writeJsonAtomic(file, obj, { mode: 0o600 });", 'the release\'s memo door'), 'memo-sync');
  const red = await memoLeg(MS, 'memo-red');
  ok(red.sync.some((x) => /^mkdirSync/.test(x)) && red.sync.some((x) => /^renameSync/.test(x)), `① RED CONTROL: the release's search-memo door — ${red.sync.length} synchronous calls on the main thread (${red.sync.join(' ')}) — the leg above would go red`, red.sync);
  // 主开发 r2557 (3): the feed's miss door, a red of its OWN (the release's form: the folder and an atomic write on the main thread)
  const FMS = M.load('src/channel-store.js', anchored(SRC, "    owe(file, { name: 'channels-feed-miss.write', produce: memoBytes(file), mode: 0o600, makeDir: true });", "    fs.mkdirSync(path.join(dir, safeSeg(adapterId)), { recursive: true, mode: 0o700 });\n    writeJsonAtomic(file, obj, { mode: 0o600 });", 'the release\'s feed-miss door'), 'feed-sync');
  const fred = await memoLeg(FMS, 'feed-red');
  ok(fred.sync.some((x) => /^renameSync\(feed-misses\.json/.test(x)), `① RED CONTROL: the release's feed-miss door — ${fred.sync.length} synchronous calls on the main thread (${fred.sync.join(' ')}) — the leg above would go red`, fred.sync);
  // 主开发 r2557 (3): THE FOLDER IS MADE OFF THE MAIN THREAD — the main thread's mkdirSync of the account's folder counted across the
  // door AND its landing (the writer's thread is another realm): none, and the folder is there once the write landed
  const dirLeg = async (mod, tag) => {
    const dir = tmp(tag), w = SW.create({ log: quiet }), st = mod.createChannelStore({ dir, log: quiet, writer: w });
    const f1 = path.join(dir, 'acct2', 'search-memo.json');
    const c = await syncCalls(async () => { st.searchMemoWrite('acct2', { v: 1, entries: [] }); await w.durable(f1); });
    const made = fs.existsSync(path.dirname(f1));
    try { st.close(); } catch { } try { w.stop(); } catch { }
    return { mk: c.seen.filter((x) => x === 'mkdirSync(acct2)').length, made };
  };
  const dl = await dirLeg(CS, 'dir');
  ok(dl.mk === 0 && dl.made, `① the account's folder is made by the writer's thread: ${dl.mk} mkdirSync of it on the main thread across the door and its landing; the folder there (${dl.made})`, dl);
  const DM = M.load('src/channel-store.js', anchored(SRC, "    memoHeld.set(file, obj);\n    owe(file, { name: 'channels-search-memo.write'", "    memoHeld.set(file, obj);\n    fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });\n    owe(file, { name: 'channels-search-memo.write'", 'the folder made on the main thread'), 'dir-main');
  const dlr = await dirLeg(DM, 'dir-red');
  ok(dlr.mk >= 1, `① RED CONTROL: the door that makes the folder on the main thread — ${dlr.mk} mkdirSync — the leg above would go red`, dlr);
}

// ═══ ③ + ④ INGEST'S QUESTION ═══
console.log('③ attachmentGetAsync: the same answer, no synchronous call · ④ the held-bodies road asks it');
async function attLeg(mod, tag) {
  const dir = tmp(tag), w = SW.create({ log: quiet });
  const st = mod.createChannelStore({ dir, log: quiet, writer: w });
  await st.attachmentPut('gmail', 'thr_1', 'part:1', { msg: 'm1', data: Buffer.from('<p>a formatted body</p>'), mime: 'text/html' });
  try { st.close(); } catch { } try { w.stop(); } catch { }
  const w2 = SW.create({ log: quiet }), st2 = mod.createChannelStore({ dir, log: quiet, writer: w2 });   // a fresh process: the LRU ledger not read yet
  const c = await syncCalls(async () => [await st2.attachmentGetAsync('gmail', 'thr_1', 'part:1', 'm1'), await st2.attachmentGetAsync('gmail', 'thr_1', 'part:2', 'm1')]);
  const [hit, miss] = c.r;
  const want = st2.attachmentGet('gmail', 'thr_1', 'part:1', 'm1'), wantMiss = st2.attachmentGet('gmail', 'thr_1', 'part:2', 'm1');
  try { st2.close(); } catch { } try { w2.stop(); } catch { }
  return { sync: c.seen, same: !!hit && !!want && hit.file === want.file && JSON.stringify(hit.meta) === JSON.stringify(want.meta) && miss === null && wantMiss === null };
}
{
  const r = await attLeg(CS, 'att');
  ok(r.sync.length === 0 && r.same, `③ attachmentGetAsync: the answer attachmentGet gives (a stored body, a missing one: ${r.same}), ${r.sync.length} synchronous calls on the main thread${r.sync.length ? ' (' + r.sync.join(' ') + ')' : ''} — the account's LRU ledger read at its first use included`, r);
  const MA = M.load('src/channel-store.js', anchored(SRC, '  async function attachmentGetAsync(adapterId, convId, attId, msg = null) {', '  async function attachmentGetAsync(adapterId, convId, attId, msg = null) {\n    return attachmentGet(adapterId, convId, attId, msg);', 'the synchronous question behind an async name'), 'att-sync');
  const red = await attLeg(MA, 'att-red');
  ok(red.sync.some((x) => /^readFileSync/.test(x)), `③ RED CONTROL: a body that asks the synchronous attachmentGet — ${red.sync.length} synchronous calls (${red.sync.join(' ')}) — the leg above would go red`, red.sync);
  // ③ THE LRU EFFECT (its read): a hit through the async road refreshes the entry's usedAt in the account's ledger, as the
  // synchronous one does
  const lruLeg = async (mod, tag) => {
    const dir = tmp(tag), T1 = Date.UTC(2026, 10, 21, 10, 0, 0), T2 = T1 + 3600e3;
    { const w = SW.create({ log: quiet }), st = mod.createChannelStore({ dir, log: quiet, writer: w, now: () => T1 });
      await st.attachmentPut('gmail', 'thr_1', 'part:1', { msg: 'm1', data: Buffer.from('<p>body</p>'), mime: 'text/html' }); try { st.close(); } catch { } try { w.stop(); } catch { } }
    const w = SW.create({ log: quiet }), st = mod.createChannelStore({ dir, log: quiet, writer: w, now: () => T2 });
    await st.attachmentGetAsync('gmail', 'thr_1', 'part:1', 'm1');
    try { st.close(); } catch { } try { w.stop(); } catch { }
    let used = null; try { used = Object.values(JSON.parse(fs.readFileSync(path.join(dir, 'attachments', 'gmail', 'lru.json'), 'utf8')).items).map((x) => x.usedAt)[0]; } catch { }
    return { refreshed: used === T2, used };
  };
  const lr = await lruLeg(CS, 'lru');
  ok(lr.refreshed, `③ the async road's hit refreshes the LRU entry (usedAt ${lr.used})`, lr);
  const LM = M.load('src/channel-store.js', anchored(SRC, "    const hit = l.items[`${safeSeg(convId)}/${attSlot(attId, msg)}`];\n    if (hit) { hit.usedAt = now(); lruTouch(adapterId); }", "    const hit = l.items[`${safeSeg(convId)}/${attSlot(attId, msg)}`];\n    void hit;", 'the async hit touches no LRU'), 'no-lru');
  const lrr = await lruLeg(LM, 'lru-red');
  ok(!lrr.refreshed, `③ RED CONTROL: an async hit that touches no LRU entry — usedAt stays ${lrr.used} — the leg above would go red`, lrr);
  // 主开发 r2557 (3): the async question for a meta whose BYTES are missing (null, as attachmentGet), and two questions at once on a
  // fresh store (the same answers as attachmentGet)
  const edgeLeg = async (mod, tag) => {
    const dir = tmp(tag);
    { const w = SW.create({ log: quiet }), st = mod.createChannelStore({ dir, log: quiet, writer: w });
      await st.attachmentPut('gmail', 'thr_1', 'part:1', { msg: 'm1', data: Buffer.from('one'), mime: 'text/plain' });
      const b = await st.attachmentPut('gmail', 'thr_1', 'part:2', { msg: 'm1', data: Buffer.from('two'), mime: 'text/plain' });
      try { st.close(); } catch { } try { w.stop(); } catch { }
      fs.rmSync(b.file, { force: true }); }   // part:2 keeps its meta; its bytes are gone
    const w = SW.create({ log: quiet }), st = mod.createChannelStore({ dir, log: quiet, writer: w });
    const both = await Promise.all([st.attachmentGetAsync('gmail', 'thr_1', 'part:1', 'm1'), st.attachmentGetAsync('gmail', 'thr_1', 'part:1', 'm1')]);
    const gone = await st.attachmentGetAsync('gmail', 'thr_1', 'part:2', 'm1');
    const want = st.attachmentGet('gmail', 'thr_1', 'part:1', 'm1'), wantGone = st.attachmentGet('gmail', 'thr_1', 'part:2', 'm1');
    try { st.close(); } catch { } try { w.stop(); } catch { }
    return { same: !!want && both.every((x) => x && x.file === want.file && JSON.stringify(x.meta) === JSON.stringify(want.meta)), gone, wantGone };
  };
  const eg = await edgeLeg(CS, 'edges');
  ok(eg.same && eg.gone === null && eg.wantGone === null, `③ two async questions at once answer as attachmentGet (${eg.same}); a meta whose bytes are gone answers null on both roads (${JSON.stringify(eg.gone)} / ${JSON.stringify(eg.wantGone)})`, eg);
  const BG = M.load('src/channel-store.js', anchored(SRC, '    try { await fs.promises.stat(file); } catch { return null; }', '    void 0;', 'the async question blind to missing bytes'), 'bytes-blind');
  const egr = await edgeLeg(BG, 'edges-red');
  ok(egr.gone !== null, '③ RED CONTROL: the async question that does not look for the bytes — a meta whose bytes are gone answered — the leg above would go red', egr);
  // 主开发 r2557 (2): a PURGE during the async question's wait (inside the ledger's read) — no answer, no touch, and the purged
  // account's attachments folder is NOT made again (its ledger never put back)
  const purgeLeg = async (mod, tag) => {
    const dir = tmp(tag);
    { const w = SW.create({ log: quiet }), st = mod.createChannelStore({ dir, log: quiet, writer: w });
      await st.attachmentPut('gmail', 'thr_1', 'part:1', { msg: 'm1', data: Buffer.from('body'), mime: 'text/plain' }); try { st.close(); } catch { } try { w.stop(); } catch { } }
    const w = SW.create({ log: quiet }), st = mod.createChannelStore({ dir, log: quiet, writer: w });
    const r0 = fs.promises.readFile; let purged = false, purgeP = null;
    fs.promises.readFile = async function (f, ...x) { const out = await r0.call(this, f, ...x); if (!purged && path.basename(String(f)) === 'lru.json') { purged = true; purgeP = st.purgeAccount('gmail'); } return out; };
    let ans; try { ans = await st.attachmentGetAsync('gmail', 'thr_1', 'part:1', 'm1'); } finally { fs.promises.readFile = r0; }
    await purgeP;   // B-92fc: the purge is off the loop now — its removals awaited before the folder is judged
    try { st.close(); } catch { } try { w.stop(); } catch { }
    return { purged, ans, remade: fs.existsSync(path.join(dir, 'attachments', 'gmail')) };
  };
  const pg = await purgeLeg(CS, 'purge');
  ok(pg.purged && pg.ans === null && !pg.remade, `⑤ a purge during the async question's ledger read: answer ${JSON.stringify(pg.ans)}; the purged account's attachments folder made again: ${pg.remade}`, pg);
  const PM = M.load('src/channel-store.js', anchored(anchored(SRC, "    if ((purgeSeq.get(adapterId) || 0) !== ep) return null;   // 主开发 r2557 (2): the account was purged during the read", "    void 0;   // 主开发 r2557 (2): the account was purged during the read", 'the ledger put back'), "    if (!l || (purgeSeq.get(adapterId) || 0) !== ep) return null;   // 主开发 r2557 (2): purged during the wait", "    if (!l) return null;   // 主开发 r2557 (2): purged during the wait", 'the answer across a purge'), 'purge-blind');
  const pgr = await purgeLeg(PM, 'purge-red');
  // B-92fc: the ledger's save refuses for a gone account now (a second defence), so this red judges what ITS cut does: the
  // question ANSWERS a purged account (the write's own defence is ⑥'s)
  ok(pgr.purged && pgr.ans !== null, `⑤ RED CONTROL: the async road blind to a purge during its wait — it answered the purged account (${pgr.ans ? 'a body' : 'nothing'}; its folder made again: ${pgr.remade}) — the leg above would go red`, pgr);
  // 主开发 r2819 (line 510's small): THE ROAD — ingest's held-bodies pass reads the async question's «nothing» as «not kept yet» and
  // asks attachmentPut next: for an account purged meanwhile that write refuses — no folder, no body, no ledger come back
  const roadLeg = async (mod, tag) => {
    const dir = tmp(tag);
    { const w = SW.create({ log: quiet }), st = mod.createChannelStore({ dir, log: quiet, writer: w });
      await st.attachmentPut('gmail', 'thr_1', 'part:1', { msg: 'm1', data: Buffer.from('body'), mime: 'text/plain' }); try { st.close(); } catch { } try { w.stop(); } catch { } }
    const w = SW.create({ log: quiet }), st = mod.createChannelStore({ dir, log: quiet, writer: w });
    const r0 = fs.promises.readFile; let purged = false, purgeP = null;
    fs.promises.readFile = async function (f, ...x) { const out = await r0.call(this, f, ...x); if (!purged && path.basename(String(f)) === 'lru.json') { purged = true; purgeP = st.purgeAccount('gmail'); } return out; };
    let asked = 'unasked', put = 'unasked';
    try { asked = await st.attachmentGetAsync('gmail', 'thr_1', 'part:1', 'm1'); } finally { fs.promises.readFile = r0; }
    await purgeP;   // B-92fc: the purge (off the loop now) ends first — the engine's write then lands AFTER it, as a late writer's does
    if (!asked) put = await st.attachmentPut('gmail', 'thr_1', 'part:1', { msg: 'm1', data: Buffer.from('body'), mime: 'text/plain' });   // the engine's next step (persistHeldBodies)
    try { st.close(); } catch { } try { w.stop(); } catch { }
    return { purged, asked, put: put && put.file ? 'written' : put, back: fs.existsSync(path.join(dir, 'attachments', 'gmail')) };
  };
  const rd = await roadLeg(CS, 'road');
  ok(rd.purged && rd.asked === null && rd.put === null && !rd.back, `⑥ the held-bodies road across a purge: the question answered ${JSON.stringify(rd.asked)}, the write that follows refused (${JSON.stringify(rd.put)}); the purged account's attachments folder back: ${rd.back}`, rd);
  const RB = M.load('src/channel-store.js', anchored(anchored(SRC, "    if (goneAccounts.has(adapterId)) return null;\n    const buf = Buffer.isBuffer(data) ? data : Buffer.from(data || '');\n    const d = attDir(adapterId, convId);", "    const buf = Buffer.isBuffer(data) ? data : Buffer.from(data || '');\n    const d = attDir(adapterId, convId);", 'the write blind to a gone account at its start'), "const gone = async () => { if (!goneAccounts.has(adapterId)) return false; lruCache.delete(adapterId);", "const gone = async () => { if (true) return false; lruCache.delete(adapterId);", 'the write blind to a gone account after its waits'), 'put-blind');
  const rdr = await roadLeg(RB, 'road-red');
  ok(rdr.purged && rdr.back, `⑥ RED CONTROL: a write blind to a gone account — the purged account's folder and the body back (${rdr.put}) — the leg above would go red`, rdr);
  const i = ENGSRC.indexOf('  async function persistHeldBodies('), body = i < 0 ? '' : ENGSRC.slice(i, ENGSRC.indexOf('\n  }\n', i));
  ok(body.includes('await store.attachmentGetAsync(rec.id, convId, a.id, r.vendorId)') && !body.includes('store.attachmentGet('), '④ the engine\'s held-bodies road (persistHeldBodies, at ingest) asks attachmentGetAsync, never the synchronous attachmentGet');
}

console.log('⑤ B-574d (主开发 r5680 / r5834, lane nl-journals): the store\'s six replaces are SYNCED before they take their name — a refused sync fails the write, the old file stands whole, a new store reads all of it; RED: the release\'s unsynced rename · the side log\'s growth compaction: bounded by what it kept, below the read window, paced');
{
  const R = require(path.join(REPO, 'src/channel-record.js'));
  const T0 = Date.now(), day = 86400e3, PACE = CS.REWRITE_PACE_MS;
  const rec = (conv, i, at) => ({ id: `a:${conv}:v${i}`, adapterId: 'a', convId: conv, vendorId: `v${i}`, at: at || T0 - (100 - i) * 1000, author: { id: 'u', name: 'U', isSelf: false, isBot: false }, text: `m${i}`, mentions: [], attachments: [], replyTo: null, threadKey: null, raw: {} });
  const dl = (msg, at, key = 'THUMBSUP') => R.validateSide({ k: 'rx', msg, at, form: 'delta', op: 'add', key, actor: { id: 'ou_a' }, src: 'event' }).side;
  const placesOf = (n) => { const id = (ch, i) => `${ch.repeat(480)}-${i}`; return Array.from({ length: n }, (_, i) => R.validateSide({ k: 'pl', msg: `m${i}`, at: T0 + i, src: 'event', threadKey: id('t', i), root: id('r', i) }).side); };
  const EIO = () => Object.assign(new Error('EIO: i/o error, fsync (placed)'), { code: 'EIO' });
  // THE PLANT: the sync of a site's temp refused (EIO), on both roads (the synchronous door's fsyncSync, the async door's FileHandle
  // sync). Its WITNESS `reached`: the site's temp was opened or renamed — the door opens it (fs.openSync / fs.promises.open), the
  // release's form renames it (fs.renameSync / fs.promises.rename). A site whose temp is NOT reached is RED by its own gate (r5834 (2))
  const refuseSync = (isTmp) => {
    const fds = new Set(), real = { o: fs.openSync, f: fs.fsyncSync, po: fs.promises.open, r: fs.renameSync, pr: fs.promises.rename }, w = { asked: 0, reached: 0 };
    fs.openSync = function (p, ...a) { const fd = real.o.call(this, p, ...a); if (typeof p === 'string' && isTmp(p)) { fds.add(fd); w.reached++; } return fd; };
    fs.fsyncSync = function (fd, ...a) { if (fds.has(fd)) { w.asked++; throw EIO(); } return real.f.call(this, fd, ...a); };
    fs.promises.open = async function (p, ...a) { const fh = await real.po.call(this, p, ...a); if (typeof p === 'string' && isTmp(p)) { w.reached++; fh.sync = async () => { w.asked++; throw EIO(); }; } return fh; };
    fs.renameSync = function (a0, ...a) { if (typeof a0 === 'string' && isTmp(a0)) w.reached++; return real.r.call(this, a0, ...a); };
    fs.promises.rename = async function (a0, ...a) { if (typeof a0 === 'string' && isTmp(a0)) w.reached++; return real.pr.call(this, a0, ...a); };
    w.restore = () => { fs.openSync = real.o; fs.fsyncSync = real.f; fs.promises.open = real.po; fs.renameSync = real.r; fs.promises.rename = real.pr; };
    return w;
  };
  const tmpOf = (file) => (p) => p.startsWith(file + '.tmp-');
  const bytesOf = (f) => { try { return fs.readFileSync(f); } catch { return null; } };
  const ownTemps = (file) => { try { return fs.readdirSync(path.dirname(file)).filter((n) => n.startsWith(path.basename(file) + '.tmp-')); } catch { return []; } };
  const refused = async (dir, file, act, readBack) => {
    const before = bytesOf(file), w = refuseSync(tmpOf(file));
    let code = null;
    try { await act(); } catch (e) { code = (e && e.code) || 'threw'; } finally { w.restore(); }
    const after = bytesOf(file), temps = ownTemps(file);
    const w2 = SW.create({ log: quiet }), st2 = CS.createChannelStore({ dir, log: quiet, writer: w2 });
    let back = null; try { back = await readBack(st2); } finally { try { st2.close(); } catch { } try { w2.stop(); } catch { } }
    return { reached: w.reached, asked: w.asked, code, same: !!before && !!after && before.equals(after), temps, back };
  };
  // THE PIN, one for every site: its temp reached, the sync asked and refused, the write failed by name, the old bytes stand, no temp left
  const pin = (x) => !!x && x.reached >= 1 && x.asked >= 1 && x.code === 'EIO' && x.same && !x.temps.length;
  const logLegs = async (mod, tag) => {
    const dir = tmp(tag), w = SW.create({ log: quiet }), st = mod.createChannelStore({ dir, log: quiet, writer: w });
    const old = Array.from({ length: 3 }, (_, i) => rec('c', i, T0 - (200 - i) * day)), recent = Array.from({ length: 3 }, (_, i) => rec('c', 10 + i));
    await st.appendRecords('a', 'c', [...old, ...recent]);
    await st.appendSide('a', 'c', [dl('v10', T0), dl('v11', T0 + 1)]);
    const lp = st.logPath('a', 'c'), sp = st.sidePath('a', 'c'), sideN = st.readSide('a', 'c').length;
    const tail = async (s) => s.readTail('a', 'c', { limit: 99 }).map((r) => r.vendorId).sort().join(',');
    const ALL = [...old, ...recent].map((r) => r.vendorId).sort().join(',');
    const trim = await refused(dir, lp, () => st.trim('a', 'c'), tail);
    const prep = await refused(dir, lp, () => st.prependRecords('a', 'c', [{ ...rec('c', 0, T0 - 300 * day), vendorId: 'v-older', id: 'a:c:v-older' }]), tail);
    const rew = await refused(dir, lp, () => st.rewriteRecords('a', 'c', ['v10'], (r) => ({ ...r, text: 'cleared' })), async (s) => (s.readTail('a', 'c', { limit: 99 }).find((r) => r.vendorId === 'v10') || {}).text);
    const side = await refused(dir, sp, () => st.trimSide('a', 'c', { liveIds: new Set() }), async (s) => s.readSide('a', 'c').length);
    const modeOf = (f) => { try { return fs.statSync(f).mode & 0o777; } catch { return null; } };
    st.trim('a', 'c');   // a trim that lands: the log keeps the appends' own mode (r5834 (7))
    const logMode = modeOf(lp);
    try { st.close(); } catch { } try { w.stop(); } catch { }
    return { ALL, sideN, trim, prep, rew, side, logMode };
  };
  const putLegs = async (mod, tag) => {
    const dir = tmp(tag), w = SW.create({ log: quiet }), st = mod.createChannelStore({ dir, log: quiet, writer: w });
    const A = Buffer.alloc(4096, 1), B = Buffer.alloc(4096, 2);
    const first = await st.attachmentPut('a', 'c', 'att-1', { data: A, name: 'a.bin', mime: 'application/octet-stream' });
    const af = first && first.file;
    const att = af ? await refused(dir, af, () => st.attachmentPut('a', 'c', 'att-1', { data: B, name: 'a.bin', mime: 'application/octet-stream' }), async (s) => { const g = await s.attachmentGetAsync('a', 'c', 'att-1'); return g && g.file ? bytesOf(g.file).equals(A) : null; }) : null;
    const attMeta = af ? await refused(dir, af + '.json', () => st.attachmentPut('a', 'c', 'att-1', { data: A, name: 'renamed.bin', mime: 'application/octet-stream' }), async () => JSON.parse(bytesOf(af + '.json')).name) : null;
    const av = await st.avatarPut('a', 'u-1', { data: A, mime: 'image/png' });
    const vf = av && av.file;
    const avatar = vf ? await refused(dir, vf, () => st.avatarPut('a', 'u-1', { data: B, mime: 'image/png' }), async () => bytesOf(vf).equals(A)) : null;
    const avMeta = vf ? await refused(dir, vf + '.json', () => st.avatarPut('a', 'u-1', { data: A, mime: 'image/webp' }), async () => JSON.parse(bytesOf(vf + '.json')).mime) : null;
    try { st.close(); } catch { } try { w.stop(); } catch { }
    return { att, attMeta, avatar, avMeta };
  };
  const lg = await logLegs(CS, 'synced-log'), pt = await putLegs(CS, 'synced-put');
  const sites = { trim: lg.trim, prep: lg.prep, rew: lg.rew, side: lg.side, att: pt.att, attMeta: pt.attMeta, avatar: pt.avatar, avMeta: pt.avMeta };
  for (const [k, x] of Object.entries(sites)) ok(!!x && x.reached >= 1, `⑤ ${k}: the site's temp is reached (its gate — a site that no longer writes a temp is red here, never a skip)`, x);
  ok(pin(lg.trim) && lg.trim.back === lg.ALL && pin(lg.prep) && lg.prep.back === lg.ALL, '⑤ the message log\'s retention trim and older-history prepend: the sync refused ⇒ the write fails (EIO thrown), the log byte for byte as before, no temp of it left, and a NEW store reads every record', { trim: lg.trim, prep: lg.prep });
  ok(pin(lg.rew) && lg.rew.back === 'm10' && pin(lg.side) && lg.sideN >= 1 && lg.side.back === lg.sideN, '⑤ …a record\'s rewrite (a person\'s Clear) and the side log\'s trim the same: the old bytes stand, the new store reads them', { rew: lg.rew, side: lg.side });
  ok(pin(pt.att) && pt.att.back === true && pin(pt.attMeta) && pt.attMeta.back === 'a.bin', '⑤ an attachment\'s bytes and its record (the async door, off the loop): the sync refused ⇒ the put rejects (EIO), the stored bytes and record stand, no temp of them left', { att: pt.att, attMeta: pt.attMeta });
  ok(pin(pt.avatar) && pt.avatar.back === true && pin(pt.avMeta) && pt.avMeta.back === 'image/png', '⑤ …a picture\'s bytes and its record the same', { avatar: pt.avatar, avMeta: pt.avMeta });
  ok(lg.logMode === 0o600, `⑤ a synchronous rewrite keeps the appends' own file mode (0600: ${lg.logMode !== null ? lg.logMode.toString(8) : 'none'})`, lg.logMode);
  // RED CONTROLS: the release's form at one site of each door and at the record's async site — the temp renamed with NO sync asked. The
  // SAME pin, on a mutant whose site is reached: red there (an unreached site is red by its own gate)
  const RL = M.load('src/channel-store.js', anchored(SRC, "    FC.renameSynced(tmp, fp, keep.length ? keep.join('\\n') + '\\n' : '', { mode: 0o600, where: '[channels] a message log (the retention trim)', say: saySync });", "    fs.writeFileSync(tmp, keep.length ? keep.join('\\n') + '\\n' : '');\n    fs.renameSync(tmp, fp);", 'the release\'s trim: unsynced'), 'unsynced-trim');
  const rl = await logLegs(RL, 'unsynced-log');
  ok(rl.trim.reached >= 1 && !pin(rl.trim) && rl.trim.asked === 0 && !rl.trim.same, 'RED CONTROL (the release\'s retention trim: its temp renamed unsynced) — the pin is red there: the trim LANDS, no sync asked', rl.trim);
  const RP = M.load('src/channel-store.js', anchored(SRC, "    try { await FC.renameSyncedAsync(tmp, file, buf, { mode: 0o600, where: '[channels] an attachment', say: saySync }); } catch (e) { if (await gone()) return null; throw e; }", "    await fs.promises.writeFile(tmp, buf, { mode: 0o600 });\n    await fs.promises.rename(tmp, file);", 'the release\'s attachment bytes: unsynced'), 'unsynced-att');
  const rp = await putLegs(RP, 'unsynced-put');
  ok(!!rp.att && rp.att.reached >= 1 && !pin(rp.att) && rp.att.asked === 0 && !rp.att.same, 'RED CONTROL (the release\'s attachment bytes: renamed unsynced) — the pin is red there: the put LANDS, no sync asked', rp.att);
  const RM = M.load('src/channel-store.js', anchored(SRC, "    try { await FC.renameSyncedAsync(`${file}.json.tmp-${process.pid}-${++attSeq}`, file + '.json', JSON.stringify(meta, RUNTIME_KEYS, 1), { mode: 0o600, where: '[channels] an attachment\\'s record', say: saySync }); } catch (e) { if (await gone()) return null; throw e; }", "    { const t = `${file}.json.tmp-${process.pid}-${++attSeq}`; await fs.promises.writeFile(t, JSON.stringify(meta, RUNTIME_KEYS, 1), { mode: 0o600 }); await fs.promises.rename(t, file + '.json'); }", 'the attachment\'s record: unsynced'), 'unsynced-att-meta');
  const rm = await putLegs(RM, 'unsynced-put-meta');
  ok(!!rm.attMeta && rm.attMeta.reached >= 1 && !pin(rm.attMeta) && rm.attMeta.asked === 0 && !rm.attMeta.same, 'RED CONTROL (the attachment\'s RECORD renamed unsynced — the async door\'s second road) — the pin is red there', rm.attMeta);

  // ⑤e A PURGE INSIDE THE ASYNC DOOR's WAIT (r5834 (5)): the attachment's rename held, the account purged meanwhile — the put answers null
  // (never a rejection) and nothing of it is left. RED: the door's catch removed — the put rejects (the rename finds no temp)
  const purgeInWait = async (mod, tag) => {
    const dir = tmp(tag), w = SW.create({ log: quiet }), st = mod.createChannelStore({ dir, log: quiet, writer: w });
    const realR = fs.promises.rename; let release = null, held = false;
    const gate = new Promise((z) => { release = z; });
    fs.promises.rename = async function (a0, ...a) { if (!held && typeof a0 === 'string' && a0.includes(`${path.sep}attachments${path.sep}`) && a0.includes('.tmp-') && !a0.includes('.json.tmp-')) { held = true; await gate; } return realR.call(this, a0, ...a); };
    let answer = 'pending', code = null, purgedFirst = false;
    try {
      const put = st.attachmentPut('slack-p', 'c', 'att-9', { data: Buffer.alloc(4096, 3), name: 'p.bin', mime: 'application/octet-stream' }).then((v) => { answer = v; }, (e) => { answer = 'rejected'; code = (e && e.code) || 'threw'; });
      for (let i = 0; i < 400 && !held; i++) await new Promise((z) => setTimeout(z, 5));
      const purged = await Promise.race([st.purgeAccount('slack-p').then(() => true, () => true), new Promise((z) => setTimeout(() => z(false), 5000))]);
      purgedFirst = purged === true;
      release(); await put;
    } finally { fs.promises.rename = realR; }
    const left = (() => { try { return fs.readdirSync(path.join(dir, 'attachments', 'slack-p'), { recursive: true }); } catch { return []; } })();
    try { st.close(); } catch { } try { w.stop(); } catch { }
    return { held, purgedFirst, answer, code, left };
  };
  const pw = await purgeInWait(CS, 'purge-wait');
  ok(pw.held && pw.purgedFirst, '⑤e PLANT: the attachment\'s rename was held and the purge landed inside that wait (its gate)', pw);
  ok(pw.answer === null && pw.code === null && !pw.left.length, '⑤e a purge that lands inside the async door\'s wait: the put answers null (never a rejection), nothing of it is left', pw);
  const PW = M.load('src/channel-store.js', anchored(SRC, "    try { await FC.renameSyncedAsync(tmp, file, buf, { mode: 0o600, where: '[channels] an attachment', say: saySync }); } catch (e) { if (await gone()) return null; throw e; }", "    await FC.renameSyncedAsync(tmp, file, buf, { mode: 0o600, where: '[channels] an attachment', say: saySync });", 'the door\'s purge catch removed'), 'purge-wait-red');
  const pwr = await purgeInWait(PW, 'purge-wait-red');
  ok(pwr.held && pwr.purgedFirst && pwr.answer === 'rejected', 'RED CONTROL (the door without its purge catch) — the put REJECTS when a purge lands inside its wait: the leg above is red there', pwr);

  // ⑤b THE GROWTH COMPACTION's BOUND: a thread's place lines are never forgotten, so a compacted side log can stay past SIDE_COMPACT_BYTES — it
  // is compacted again only SIDE_KEEP_BYTES of appends past the bytes it kept (capped below the read window), never at every append. The
  // plant goes through the product's own road (appendSide); the store's clock steps one pace a call (each compaction is paced)
  const growth = async (mod, tag) => {
    let clock = T0;
    const dir = tmp(tag), w = SW.create({ log: quiet }), st = mod.createChannelStore({ dir, log: quiet, writer: w, now: () => clock });
    await st.appendRecords('a', 'c', [rec('c', 1)]);
    const sp = st.sidePath('a', 'c'), real = fs.renameSync; let rewrites = 0;
    fs.renameSync = function (a0, b0, ...a) { if (String(b0) === sp) rewrites++; return real.call(this, a0, b0, ...a); };
    const sizes = [];
    try {
      clock += PACE; await st.appendSide('a', 'c', [...placesOf(1150), dl('v1', T0), dl('v1', T0 + 1, 'HEART')]);   // past the bound: the first compaction
      sizes.push(fs.statSync(sp).size);
      for (let k = 0; k < 3; k++) { clock += PACE; await st.appendSide('a', 'c', [dl('v1', T0 + 10 + k, `K${k}a`), dl('v1', T0 + 20 + k, `K${k}b`)]); sizes.push(fs.statSync(sp).size); }
    } finally { fs.renameSync = real; try { st.close(); } catch { } try { w.stop(); } catch { } }
    return { rewrites, sizes, over: sizes[0] > CS.SIDE_COMPACT_BYTES };
  };
  const gb = await growth(CS, 'side-growth');
  ok(gb.over && gb.rewrites >= 1, '⑤b PLANT: the side log stands past its bound after its first compaction (its gate)', gb);
  ok(gb.rewrites === 1, '⑤b a side log its place lines keep past SIDE_COMPACT_BYTES: ONE compaction, then none for the next appends (SIDE_KEEP_BYTES away from what it kept)', gb);
  const GB = M.load('src/channel-store.js', anchored(SRC, " && !(keptAt !== undefined && size < Math.min(keptAt + SIDE_KEEP_BYTES, SIDE_WINDOW_CAP))", '', 'the compaction unbounded by what it kept'), 'side-growth-unbounded');
  const gr = await growth(GB, 'side-growth-red');
  ok(gr.over && gr.rewrites >= 3, 'RED CONTROL (the compaction unbounded by what it kept — the release\'s rule): every append past the bound rewrites the side log again', gr);

  // ⑤c THE READ WINDOW's EDGE (r5834 (3)): place lines alone past the window's cap — the log is compacted before any kept group can fall outside
  // every reader's window (the threshold capped, the groups' budget leaving the place lines their room): it never passes SIDE_READ_BYTES.
  // RED (i): the threshold uncapped; RED (ii): the groups' budget blind to the place lines
  const edge = async (mod, tag) => {
    let clock = T0;
    const dir = tmp(tag), w = SW.create({ log: quiet }), st = mod.createChannelStore({ dir, log: quiet, writer: w, now: () => clock });
    await st.appendRecords('a', 'c', [rec('c', 1)]);
    const sp = st.sidePath('a', 'c'), real = fs.renameSync; let rewrites = 0, max = 0, after0 = 0;
    fs.renameSync = function (a0, b0, ...a) { if (String(b0) === sp) rewrites++; return real.call(this, a0, b0, ...a); };
    try {
      clock += PACE; await st.appendSide('a', 'c', [...placesOf(1750), dl('v1', T0), dl('v1', T0 + 1, 'HEART')]);   // ~1.67 MB of place lines: past the cap, and with a blind budget's half MiB of groups past the window
      after0 = fs.statSync(sp).size; max = after0;
      // ~1.2 MiB of new groups, TWO batches a second: the second's compaction is put off by the pace (owed), so what the last compaction
      // KEPT must leave a batch's room under the window — a compaction reads only the window, so its own output never passes it
      for (let k = 0; k < 24; k++) { if (k % 2 === 0) clock += PACE; await st.appendSide('a', 'c', Array.from({ length: 300 }, (_, j) => dl(`v${100 + k * 300 + j}`, T0 + 100 + k * 1000 + j))); max = Math.max(max, fs.statSync(sp).size); }
    } finally { fs.renameSync = real; try { st.close(); } catch { } try { w.stop(); } catch { } }
    return { rewrites, after0, max, cap: CS.SIDE_WINDOW_CAP, window: CS.SIDE_READ_BYTES };
  };
  const ed = await edge(CS, 'side-edge');
  ok(ed.after0 > CS.SIDE_WINDOW_CAP && ed.rewrites >= 2, '⑤c PLANT: the place lines alone stand past the window\'s cap and the appends reach the compaction (its gate)', ed);
  ok(ed.max <= CS.SIDE_READ_BYTES, `⑤c at the read window's edge: the side log never passes SIDE_READ_BYTES (${(ed.max / 1048576).toFixed(2)} of ${(CS.SIDE_READ_BYTES / 1048576).toFixed(2)} MiB) — no kept group outside every reader's window`, ed);
  const EU = M.load('src/channel-store.js', anchored(SRC, 'size < Math.min(keptAt + SIDE_KEEP_BYTES, SIDE_WINDOW_CAP))', 'size < keptAt + SIDE_KEEP_BYTES)', 'the threshold uncapped'), 'side-edge-uncapped');
  const eu = await edge(EU, 'side-edge-uncapped');
  ok(eu.after0 > CS.SIDE_WINDOW_CAP && eu.max > CS.SIDE_READ_BYTES, 'RED CONTROL (i) (the threshold uncapped): the log passes the read window before it compacts again', eu);
  const EB = M.load('src/channel-store.js', anchored(SRC, '    const budget = Math.min(SIDE_KEEP_BYTES, Math.max(0, SIDE_WINDOW_CAP - placeLines.reduce((n, t) => n + Buffer.byteLength(t) + 1, 0)));', '    const budget = SIDE_KEEP_BYTES;', 'the groups\' budget blind to the place lines'), 'side-edge-budget');
  const eb = await edge(EB, 'side-edge-budget');
  ok(eb.after0 > CS.SIDE_WINDOW_CAP && eb.max > CS.SIDE_READ_BYTES, 'RED CONTROL (ii) (the groups\' budget blind to the place lines): a compaction keeps groups past the read window', eb);

  // ⑤d THE PACE (r5834 (1)): two conversations past the bound inside one second — ONE compaction, the other OWED; the next second it takes the
  // pace. RED: the compaction unpaced — two synced rewrites in a row
  const paced = async (mod, tag) => {
    let clock = T0;
    const dir = tmp(tag), w = SW.create({ log: quiet }), st = mod.createChannelStore({ dir, log: quiet, writer: w, now: () => clock });
    await st.appendRecords('a', 'c1', [rec('c1', 1)]); await st.appendRecords('a', 'c2', [rec('c2', 1)]);
    const sp1 = st.sidePath('a', 'c1'), sp2 = st.sidePath('a', 'c2'), real = fs.renameSync, rw = { c1: 0, c2: 0 };
    fs.renameSync = function (a0, b0, ...a) { if (String(b0) === sp1) rw.c1++; if (String(b0) === sp2) rw.c2++; return real.call(this, a0, b0, ...a); };
    let first = null, second = null;
    try {
      clock += PACE;
      await st.appendSide('a', 'c1', [...placesOf(1150), dl('v1', T0), dl('v1', T0 + 1, 'HEART')]);
      await st.appendSide('a', 'c2', [...placesOf(1150), dl('v1', T0), dl('v1', T0 + 1, 'HEART')]);
      first = { ...rw };
      clock += PACE;
      await st.appendSide('a', 'c2', [dl('v1', T0 + 5, 'NEXT')]);
      second = { ...rw };
    } finally { fs.renameSync = real; try { st.close(); } catch { } try { w.stop(); } catch { } }
    return { first, second };
  };
  const pc = await paced(CS, 'side-pace');
  ok(pc.first.c1 === 1 && pc.first.c2 === 0 && pc.second.c2 === 1, '⑤d two side logs past the bound inside one second: ONE synced compaction (the pace), the other owed — and the next second it takes the pace', pc);
  const UP = M.load('src/channel-store.js', anchored(SRC, ', SIDE_WINDOW_CAP)) && rewriteTake()) {', ', SIDE_WINDOW_CAP))) {', 'the growth compaction unpaced'), 'side-pace-red');
  const pr = await paced(UP, 'side-pace-red');
  ok(pr.first.c1 === 1 && pr.first.c2 === 1, 'RED CONTROL (the growth compaction unpaced): two synced rewrites in the same second — the leg above is red there', pr);
}
// ⑥ A START DOES NOT WRITE WHAT IT ONLY READ (主开发 r5920; lane lg-store-writes' find). The index's first write of a life compares the bytes
// it would write (made with the time it read) with a PRINT of the bytes the start read: equal ⇒ nothing is written, `updatedAt` rides only a
// real change. A second life whose one act is a whole touch that changes nothing writes 0 times (RED: the release — once, the whole index
// with a fresh time); one changed row writes once; a read that FAILED (torn bytes: the family held) writes nothing, as today
console.log('⑥ a start does not write what it only read');
{
  const N6 = 40;
  const seed = async (tag) => {
    const dir = tmp(tag), w = SW.create({ log: quiet }), st = CS.createChannelStore({ dir, log: quiet, writer: w });
    await st.index.update(() => { for (let i = 0; i < N6; i++) st.index.entry('acct', `t${i}`, { create: true }); });
    st.index.flush();   // row B-f37d A1 (f): the stop no longer folds the journal — the seed's index.json holds every row, as the release's stop left it
    st.close(); w.stop();
    return dir;
  };
  // a SECOND LIFE over the seeded folder: its one act, the write that act owes waited for, then its close (the close's flush too)
  const life = async (mod, dir, act) => {
    const file = path.join(dir, 'index.json'), before = fs.readFileSync(file);
    const w = SW.create({ log: quiet }), st = mod.createChannelStore({ dir, log: quiet, writer: w });
    let stats = null, held = false, threw = null;
    try {
      held = !!st.index.blocked();
      try { await act(st); } catch (e) { threw = (e && e.code) || String(e); }
      try { await st.index.durable(); } catch (e) { threw = threw || (e && e.code) || String(e); }
    } finally { try { st.close(); } catch { } stats = st.index.flushStats(); try { w.stop(); } catch { } }
    let after = null; try { after = fs.readFileSync(file); } catch { after = null; }   // a held family's torn file may be set aside by its hold (as today)
    const fam = (() => { try { const f = CS.readIndexFamily(dir); return f && f.conversations && f.conversations['acct/t1'] ? f.conversations['acct/t1'].title || null : null; } catch { return null; } })();   // row B-f37d A1: index + journal
    return { writes: stats.writes, readSkips: stats.readSkips, skipped: stats.skipped, same: !!after && before.equals(after), gone: !after, held, threw, fam, text: after ? after.toString('utf8') : '' };
  };
  const quietAct = (st) => st.index.update((ix) => { void Object.keys(ix.conversations).length; });   // it reaches the whole map: a whole touch, nothing changed
  const oneRow = (st) => st.index.update(() => { st.index.entry('acct', 't1').title = 'one changed row'; });
  const facts = (x) => x && { writes: x.writes, readSkips: x.readSkips, skipped: x.skipped, same: x.same, gone: x.gone, held: x.held, threw: x.threw };
  const q = await life(CS, await seed('start-quiet'), quietAct);
  ok(q.readSkips === 1, '⑥ PLANT: the second life\'s whole touch reached the index\'s first write, and it was judged against what the start read (its gate)', facts(q));
  ok(q.writes === 0 && q.same && !q.threw, '⑥ a start whose one act changed nothing WRITES NOTHING: the index stands byte for byte (its time too) — a start does not write what it only read', facts(q));
  const R6 = M.load('src/channel-store.js', anchored(SRC, "    if (readPrint && sameAsRead(top)) { flushStats.skipped++; return null; }   // 主开发 r5920: the first write of a life, equal to what the start read\n", '', 'the first write blind to what the start read'), 'start-writes-red');
  const qr = await life(R6, await seed('start-quiet-red'), quietAct);
  ok(qr.writes === 1 && !qr.same, 'RED CONTROL (the release\'s first write): the same quiet start rewrites the whole index once, with a fresh time', facts(qr));
  const c = await life(CS, await seed('start-one-row'), oneRow);
  ok(c.writes === 0 && c.same && c.fam === 'one changed row' && !c.threw, '⑥ a start with ONE changed row: the change is on disk in its journal line — index + journal (row B-f37d A1 (f): the stop writes no index for a line the journal holds) — index.json byte for byte', { ...facts(c), fam: c.fam });
  const tornDir = await seed('start-unread'), tf = path.join(tornDir, 'index.json'), good = fs.readFileSync(tf);
  fs.writeFileSync(tf, good.subarray(0, good.length >> 1));   // a write cut short (a power cut): the index's start read FAILS
  const u = await life(CS, tornDir, quietAct);
  ok(u.held && u.writes === 0 && (u.same || u.gone), '⑥ a start whose index read FAILED keeps its hold as today and writes nothing — «unread» is never «missing»', facts(u));
}
fs.rmSync(ROOT, { recursive: true, force: true });
clearInterval(up);
report();
