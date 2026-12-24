#!/usr/bin/env node
// test-delivery-order — B-574d U1 (主开发 r6888, lane lg-store-writes). THE ORDER BETWEEN THE DELIVERY'S THREE FILES: a copy leaves its
// file only on the LANDING of the file that took it. msg-stash.json (the messages waiting for a conversation's next turn),
// msg-retry.json (the retry park) and stash-handover.json (the memory of delivered hand-overs) hand entries to each other; their writes
// are the store writer's on every road (B-574d: the list U3b, the park U4, the memory r15056). Two moves let a copy go before the file that took it had landed it — a write of
// the list that fails or is held then left the message in NEITHER file, lost at a restart:
//   · a park entry that FALLS to the list (src/server/conversation-deliver.js fellRetry): the park's copy now leaves only on the list's
//     landing (deliver.whenStashLanded);
//   · a hand-over frame that came back: its originals RESTORED to the list (src/server/stash-handover.js restoreHandedOver): the record
//     keeps them, owed (msgOwed, on disk), until the list lands; a start puts back what a record still owes (putBackMsgOwed), and the
//     list never takes one twice (restoreStash skips an entry whose id it holds).
// THE TWO LAWS (r6888): a message is never lost for a write handed and not yet landed; what a producer is told stays true. (A fallen park
// copy's duplicate at a kill inside the park's write is closed since r9915 / r10072 — O5, O5b; what is left: a copy the list already DRAINED
// inside that window comes back once at every start while the park's write keeps failing — named in the kb, not built.) FAST, in-process: the REAL modules over scratch folders; a placed refusal of a file's rename stands for a
// write that fails; a KILL is a new process's modules over the same folder; every red copy carries its witness (主开发 r5135 law 1).
//   O1 a park entry falls while the list's write fails: the park's FILE keeps it; killed then, the next start delivers it once.
//      RED: the release's fall (the park's copy leaves at once): in neither file, lost
//   O2 …and the list's later landing lets the park's copy go: on disk once, in the list only
//   O3 the list lands at once: the fall as at the release (in the list, out of the park)
//   O4 (r6893) a fall while the list is HELD (its file unreadable): the park keeps its copy until the LIFT, whose write lands it.
//      RED (r6934): the release's fall in the held case — in neither file until the lift
//   O5 (r9915) ONE MESSAGE, ONE DELIVERY: a hub ENDED inside the park's write after the list landed (the copy in both files): the next
//      start's fall again holds it ONCE (the list entry keeps the park's id, p-<id>). RED: the fall without the park id — twice
//   O5b (r10072) …and an entry that fell for an ordinary reason (its conversation not running): the next start, live, posts it NOT AT ALL
//      (the attempt's look at the list takes it). RED: the attempt without its look — posted once and the list's copy too
//   O5c two DIFFERENT park ids of one conversation both fall: both added (an exact id). RED: a match by prefix drops one
//   H1 a frame's originals restored while the list's write fails: the record keeps them, owed, on disk; killed then, the next start
//      puts them back once. RED: the release's restore (the record emptied at once): lost
//   H2 the other landing order: the list lands, the record's release write fails, a kill: the start's put-back finds each original
//      already in the list — none twice. RED: the release's restore by object identity alone (each twice)
//   H3 (r6893) a LATER hand-over delivered the restored originals from memory (the list still refused), then a kill: the start's
//      put-back skips each (its id stands in that later record, not restored). RED: the put-back without that skip (each again)
//   H4 (r15056) …and an EARLIER record that names the original too is no proof of a later delivery: put back once. RED: any unrestored record
//      taken for a later one (never told)
// U3b (主开发 r7856 / r7888): THE DRAIN AND THE HAND-OVER PRESS LEAVE THE LOOP — msg-stash.json is the store writer's on every road (here its
// stand-in thread, the REAL writeJob, a placed hold or refusal of its write that thread's):
//   D1 the loop's own writes: 0 at a drain, 0 at a press — of the list and of the memory of delivered hand-overs.
//      RED: the release's in-place writes of the list — 1 and 2
//   D2 a slow write placed: the press posts only once its claim is ON DISK (the file at the post holds every entry stamped).
//      RED: a post not waiting for its claim — the frame leaves with no stamp on disk
//   D3 the claim's wait is BOUNDED (100 ms here, 3 s in the hub): held past it, the post goes on, said once. RED: an unbounded wait
//   D4 a step waiting on the list's landing (U1's law 4) runs at the landing of the state owed AT ITS CALL — never at an older write
//      still in flight. RED: the next landing, whatever it holds (a copy let go there is in neither file at a kill)
//   D5 (r8169 (4)) a ref'd entry whose write is still IN FLIGHT at its door's bound is KEPT, said «not on disk yet». RED: taken back.
//      The write in flight is a PLACED FACT (主开发 r10680): an earlier write of the list witnessed HELD by the stand-in before the door,
//      the hold standing until the leg removes it — the door's write sits behind it at any load (the bound never races the hold)
// THE JOBS ENGINE BEFORE ITS FIRST READ (B-574d, 主开发 r15082): made at the hub's start, its two files read 1.5 s after it listens; the park and
// the hand-over memory run at once. Until its first read it writes neither jobs.json nor job-notifications.json:
//   J1 a job notice caught mid-post by a kill falls at the next start: both files byte for byte as they were until the read, then the notice
//      joins them. RED: the release's wiring — jobs.json EMPTY, every record gone
//   J2 a hand-over's job notices put back at the start: the same, there once, the memory's copy let go only on that landing. RED: the release's
//      wiring (the other notices lost); the merge without the put-back's own rule (twice when the file held it already)
//   J3 stopped in the window: neither file touched, another's lock left, a create refused by name. RED: the stop that removes a lock it never took
//   J4 a due notice for a live conversation waits for the engine, then is posted once. RED: the park tried before it (a waiting copy, no post)
//   J2 …and one a hand-over claimed before the read, its twin in the file: taken out when delivered, not told again. RED: the merge that keeps the file's twin
//   J5 the lock unreadable: the same hold until its lift, the park's notice posted once then. RED: a read-only engine whose landing waits for
//      nothing (the copy let go too early); the park released by a start that has read nothing (a waiting copy, no post)
//   J4 …and the release of that hold tells the strip of the conversation it let go. RED: a release that tells nobody
//   J6 (r15120) a wake owed to an ENDED conversation merges its producers: a peer's wake that rides one a job opened goes out before the read
//      (its end joins the job's log at that read); a job's alone waits; one that needs to know whether a person lets its job wake it waits
//      too, asked once. RED: the first producer alone (it waits); a permission not read taken for «no» (refused for good); the log's line lost
//   J7 (r15120) the engine's start FAILED before its read: a door that does not ask whether it is ready says it is down and why. RED: «ask again»
// The record of delivery as the proof at a start (D6 to D13, C1, J8, J9): scripts/test-delivery-record.mjs
// SAID, NOT A LEG: a copy the list already DRAINED inside the park's window comes back once at every start while the park's write keeps
// failing (r10072, named in the kb); an original a turn's own injection took from memory before a kill comes a second time (a duplicate, said)
// Run: node scripts/test-delivery-order.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import Module, { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { roomyDoors } from './lib/door-budget.mjs';   // r15177: the deliverer's doors read a landing inside 500 ms — room on a loaded machine

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const ROOT = scratchDir('dlord');
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* gone */ } });
const DP = 'src/server/conversation-deliver.js', SP = 'src/server/stash-handover.js';
const DELIVER = require(path.join(REPO, DP)), SH = require(path.join(REPO, SP));
const AR = require(path.join(REPO, 'src/agent-routes.js')), JM_MODEL = require(path.join(REPO, 'src/job-model.js'));
const asModule = (rel, code) => { const abs = path.join(REPO, rel); const m = new Module(abs, null); m.filename = abs; m.paths = Module._nodeModulePaths(path.dirname(abs)); m._compile(code, abs); return m.exports; };
const copyOf = (rel, edits, name) => { let code = fs.readFileSync(path.join(REPO, rel), 'utf8'); for (const [a, b] of edits) code = anchored(code, a, b, name); return asModule(rel, code); };
const PLANTS = new Map();
globalThis.__dlordPlant = (n) => { PLANTS.set(n, (PLANTS.get(n) || 0) + 1); };
const MARK = (n) => `globalThis.__dlordPlant && globalThis.__dlordPlant(${JSON.stringify(n)}); `;
const redIf = (inForce, witness, cond, words, detail) => { if (inForce) return ok(cond, words, detail); console.log(`NOTE ⊘ SKIP: ${words} — NOT JUDGED: its plant was not read (${witness}; 主开发 r5135 law 1)`); return true; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** a FACT waited for, never a margin: bounded, the bound answers false */
const until = async (fact, boundMs = 8000) => { const end = Date.now() + boundMs; for (;;) { if (fact()) return true; if (Date.now() >= end) return false; await sleep(5); } };

// THE PLACED REFUSAL: a rename onto one of these files throws EIO (the write that fails); nothing else of the file system is touched.
// U3b (主开发 r7856 / r7888), then r15056: the list and the hand-over memory are the STORE WRITER's — written on its own thread (here the
// stand-in thread of scripts/fixtures/store-stand-writer.cjs, running the REAL writeJob): their placed refusal is that thread's (EIO), their
// placed hold too. Every main-thread rename is counted by its file (D1: the loop's own writes)
const STASH = 'msg-stash.json', PARK = 'msg-retry.json', MEMO = 'stash-handover.json';
const SWM = require(path.join(REPO, 'src/store-writer.js'));
const STAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs')).make(path.join(ROOT, 'stand'));
const FAIL = new (class extends Set { add(b) { STAND.failOn(b, true); return super.add(b); } delete(b) { STAND.failOn(b, false); return super.delete(b); } })();
const RENAMES = new Map();
{ const rn = fs.renameSync; fs.renameSync = function (from, to, ...a) { const b = path.basename(String(to)); RENAMES.set(b, (RENAMES.get(b) || 0) + 1); return rn.call(this, from, to, ...a); }; }

const T0 = Date.UTC(2026, 10, 30, 12, 0);   // made up
const cidOf = (n) => `bbbbbbbb-0000-4000-8000-${String(n).padStart(12, '0')}`;
let seq = 0;
const dirOf = (tag) => { const d = path.join(ROOT, `${tag}-${++seq}`); fs.mkdirSync(d, { recursive: true }); return d; };
/** one process's delivery over `dataDir` (the REAL modules, or copies): the list, the park and the hand-over memory */
function rig(dataDir, { D = DELIVER, S = SH, claimLandMs = undefined, doorMs = undefined } = {}) {
  const c = { now: T0 };
  const writer = roomyDoors(SWM.create({ workerPath: STAND.path, log: { warn: () => { }, log: () => { }, error: () => { } } }), STAND);
  if (doorMs) { const f0 = writer.flushSync; writer.flushSync = (names, o) => f0(names, o && o.budgetMs > doorMs ? { ...o, budgetMs: doorMs } : o); }   // doorMs: a door's wait for a landing (the product's 500 ms), short where a leg holds the write past it
  const retryClock = { now: () => c.now, setTimeout: () => ({}), clearTimeout: () => { } };
  const sessions = new Map(), live = new Set(), posts = [], logs = [], said = [];
  const deliver = D.create({
    dataDir, activeSessions: sessions, serverSetting: () => undefined, retryClock, log: (...a) => logs.push(a.join(' ')), renderBatch: AR.renderMsgStash,
    peerMsg: { findPeer: (cid) => (live.has(cid) ? { name: cid, socketPath: '/dev/null', pid: process.pid } : null), postToPeer: async (peer, text) => { posts.push({ cid: peer.name, text, listAtPost: readJson(dataDir, STASH) }); return { ok: true, phase: 'written' }; }, postChannelEvent: async () => ({ ok: false }) },
    getHosts: () => null, getConvIndex: () => null, emitPeerCard: () => true,
    authorizeSpend: () => ({ ok: true, identity: { key: 'slot-1', name: 'Personal' }, hold: { id: 'h1' } }), noteSpend: () => { }, releaseSpend: () => { }, writer,
  });
  const view = S.create({ activeSessions: sessions, getDeliver: () => deliver, getJobs: () => null, getGroups: () => null, broadcastSessions: () => { }, renderMsgStash: AR.renderMsgStash, renderNotifStash: JM_MODEL.renderNotifStash, debounceMs: 5, ...(claimLandMs != null ? { claimLandMs } : {}), writer, handoverLandMs: 100, log: { log: (...a) => said.push(a.join(' ')), warn: (...a) => said.push(a.join(' ')) }, now: () => c.now, dataDir });
  deliver.registerFrameRestorer((cid, text, meta) => view.restoreHandedOver(cid, text, meta));
  const goLive = (cid) => { live.add(cid); const s = { claudeSessionId: cid, backendSessionId: cid, mode: 'chat', backend: 'claude', name: 'live', _isStreaming: false }; sessions.set('w-' + cid, s); return s; };
  return { deliver, view, posts, logs, said, goLive, c, writer, kill: () => { try { writer.stop(); } catch { } } };
}
/** an act that waits for a write its storage refuses: the writer's next try asked at once (its own flush of the list, which reads no backoff),
 *  never waited for at its own pace — one second after a failure, judged once in test-handover-record-retry R1 (主开发 r15718) */
const refusedNow = async (r, dir, act) => { const list = path.join(dir, STASH); let over = false; const p = act.finally(() => { over = true; }); p.catch(() => { }); while (!over) { if (r.writer.pending(list)) r.writer.flushSync([list]); await sleep(2); } return p; };
/** THE KILL of a process: its writer stopped — nothing it still owes lands after (a new rig over the same folder is the next start) */
const kill = (r) => { if (r) r.kill(); };
const readJson = (dir, f) => { try { return JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { return null; } };
/** how many entries of a store FILE (by conversation) carry `needle` in their text */
const onDisk = (dir, f, cid, needle) => { const j = readJson(dir, f); const q = j && Array.isArray(j[cid]) ? j[cid] : []; return q.filter((e) => e && String(e.text || '').includes(needle)).length; };
const inList = (r, cid, needle) => r.deliver.stashEntries(cid).filter((e) => e && String(e.text || '').includes(needle)).length;

/** r9846: the park's copy leaves on its OWN write after the list's landing (since U4 an urgent job on the writer's thread): a leg reads
 *  both files once both LANDED — the list's write, the loop turn its waiters run on, then the park's write — never after a margin */
const landed = async (r) => { await r.deliver.whenStashOnDisk({ timeoutMs: 8000 }); await new Promise((res) => setImmediate(res)); await r.deliver.whenRetryOnDisk({ timeoutMs: 8000 }); };
/** a park entry that was being posted when the last process stopped: handed to the list at the first sweep (may-have-landed) */
const NEEDLE_P = 'a made-up notice that may have landed';
const plantPark = (dir, cid) => fs.writeFileSync(path.join(dir, PARK), JSON.stringify({ [cid]: [{ id: 'rt-order-1', cid, text: NEEDLE_P, fromName: 'Background Work · job', kind: 'notification', spendReason: 'job-notification', producer: 'test', inflight: true, firstAt: T0, attempts: [{ at: T0, reason: 'posted' }], nextAt: T0, retries: 0 }] }));
/** the start's read of `file` fails once (EIO): the list is HELD (unread) until its read again */
const placeRead = (file) => { const f = path.resolve(file), real = fs.readFileSync; let n = 0; fs.readFileSync = function (p, ...a) { if (typeof p === 'string' && path.resolve(p) === f && n < 1) { n++; throw Object.assign(new Error('a placed EIO at the read'), { code: 'EIO' }); } return real.call(this, p, ...a); }; return { restore: () => { fs.readFileSync = real; } }; };
const sweep = async (r, cid) => { const s = r.goLive(cid); await r.deliver.noteTurnEnd(s); await sleep(10); if (typeof r.deliver.whenRetryOnDisk === 'function') await r.deliver.whenRetryOnDisk({ timeoutMs: 5000 }); };   // B-574d U4: the park's moves are handed — a sweep ends on its landing

// the U1 lines, word for word, and the release's (the red copies plant them back, their witness marked)
const FALL_U1 = " if (!(st && st.stored === true)) riders.push((step) => { whenStashLanded(() => step()); }); }   // U1 (r6888): not on disk yet (a failed or held write) — the park keeps its copy until the list lands";
const OWED_B = "    if (toList) rec.msgOwed = true;\n";
const RESTORE_B = "      try { k += d.restoreStash(rec.cid, copy, handed ? { keptBy: 'handover-handed', first: file } : {}); } catch (e) { unmark(); throw e; }";   // U5: the restore names its road (law 9); B-574d: the memory's mark waited for in the same call
const LETGO_B = "      keepMsgUntilLanded(rec, copy, d);   // U1 (r6888): the originals leave this record only on the list's landing\n";
/** the release's restore: the originals to the list, the record emptied at once */
const RELEASE_RESTORE = (n) => [[OWED_B, ''], [RESTORE_B, '      ' + MARK(n) + 'k += d.restoreStash(rec.cid, copy);'], [LETGO_B, '']];
const SKIP_F = "back = copy.filter((m) => !(m && m.sid && later.has(m.sid)));";
const DEDUP_U1 = "      if (!q.includes(e) && !filedUnder(cid).some((x) => x && x !== e && x.sid && x.sid === e.sid)) q.push(e);";

console.log('O1 a park entry falls while the list\'s write fails — the park keeps its copy; a kill then delivers it once');
{
  const run = async (D, tag) => {
    const dir = dirOf(tag), C = cidOf(1); plantPark(dir, C);
    FAIL.add(STASH); let r1 = null, before = null;
    try { r1 = rig(dir, { D }); await sweep(r1, C); before = { park: onDisk(dir, PARK, C, NEEDLE_P), list: onDisk(dir, STASH, C, NEEDLE_P), parkMem: r1.deliver.retryCount(C) }; }
    finally { kill(r1); FAIL.delete(STASH); }   // the KILL first: the first process's writer never lands its retry after it
    const r2 = rig(dir); await sweep(r2, C);   // a new process over the same folder
    const out = { ...before, after: inList(r2, C, NEEDLE_P), afterDisk: onDisk(dir, STASH, C, NEEDLE_P) };
    kill(r2); return out;
  };
  const o1 = await run(DELIVER, 'o1');
  ok(o1.park === 1 && o1.list === 0 && o1.parkMem === 0 && o1.after === 1 && o1.afterDisk === 1, `O1 THE FALL, THE LIST REFUSED: out of the park's memory (${o1.parkMem}) but its FILE keeps it (${o1.park}) while the list's file lacks it (${o1.list}); killed, the next start holds it ONCE (${o1.after} in the list, ${o1.afterDisk} on disk)`, o1);
  PLANTS.clear();
  const o1x = await run(copyOf(DP, [[FALL_U1, ' ' + MARK('O1') + '}']], 'the release fall'), 'o1x');
  redIf((PLANTS.get('O1') || 0) > 0, `the copy's fall ran ${PLANTS.get('O1') || 0} time(s)`, o1x.park === 0 && o1x.list === 0 && o1x.after === 0, 'O1 RED CONTROL (the release\'s fall: the park\'s copy leaves at once): in NEITHER file — lost at the kill', o1x);
}

console.log('O2 the list lands later — the park\'s copy leaves then');
{
  const dir = dirOf('o2'), C = cidOf(2), X = cidOf(3); plantPark(dir, C);
  FAIL.add(STASH); let r = null;
  try { r = rig(dir); await sweep(r, C); } finally { FAIL.delete(STASH); }
  const held = onDisk(dir, PARK, C, NEEDLE_P);
  r.deliver.stashFor(X, { source: 'agent', kind: 'peer', fromName: 'a made-up peer', text: 'a made-up message that makes the list land' });
  await landed(r);   // r9846: the landings as facts (was a 20 ms margin)
  const o2 = { heldBefore: held, park: onDisk(dir, PARK, C, NEEDLE_P), list: onDisk(dir, STASH, C, NEEDLE_P) };
  kill(r);
  ok(o2.heldBefore === 1 && o2.park === 0 && o2.list === 1, `O2 THE LIST's LATER LANDING: the park's file held the copy until then (${o2.heldBefore}), then let it go (${o2.park}); on disk once, in the list (${o2.list})`, o2);
}

console.log('O3 the list lands at once — the fall as at the release');
{
  const dir = dirOf('o3'), C = cidOf(4); plantPark(dir, C);
  const r = rig(dir); await sweep(r, C);
  const o3 = { park: onDisk(dir, PARK, C, NEEDLE_P), list: onDisk(dir, STASH, C, NEEDLE_P) };
  kill(r);
  ok(o3.park === 0 && o3.list === 1, `O3 THE LIST LANDS AT ONCE: in the list's file (${o3.list}), out of the park's (${o3.park})`, o3);
}

console.log('O4 a park entry falls while the list is HELD — the park keeps its copy until the lift lands it');
{
  const run = async (D, tag) => {
    const dir = dirOf(tag), C = cidOf(8); plantPark(dir, C); fs.writeFileSync(path.join(dir, STASH), '{}');
    const pr = placeRead(path.join(dir, STASH)); let r = null;
    try { r = rig(dir, { D }); } finally { pr.restore(); }
    const held = !!r.deliver.stashHeld();
    await sweep(r, C);
    const before = { held, park: onDisk(dir, PARK, C, NEEDLE_P), list: onDisk(dir, STASH, C, NEEDLE_P) };
    await r.deliver.stashReadAgain(); await landed(r);   // r9846: the lift's landing and the park's own write, as facts (was a 20 ms margin)
    const out = { ...before, liftedHeld: !!r.deliver.stashHeld(), park2: onDisk(dir, PARK, C, NEEDLE_P), list2: onDisk(dir, STASH, C, NEEDLE_P) };
    kill(r); return out;
  };
  const o4 = await run(DELIVER, 'o4');
  ok(o4.held && o4.park === 1 && o4.list === 0 && !o4.liftedHeld && o4.park2 === 0 && o4.list2 === 1, `O4 THE FALL, THE LIST HELD (unreadable at the start: ${o4.held}): the park's file keeps the copy (${o4.park}), the list's lacks it (${o4.list}); at the LIFT the list lands it (${o4.list2}) and the park lets it go (${o4.park2})`, o4);
  PLANTS.clear();
  const o4x = await run(copyOf(DP, [[FALL_U1, ' ' + MARK('O4') + '}']], 'the release fall, held'), 'o4x');   // r6934 (2)
  redIf((PLANTS.get('O4') || 0) > 0, `the copy's fall ran ${PLANTS.get('O4') || 0} time(s)`, o4x.held && o4x.park === 0 && o4x.list === 0, 'O4 RED CONTROL (the release\'s fall while the list is held): the park\'s copy leaves at once — in NEITHER file until the lift (a kill then: lost)', o4x);
}

console.log('O5 a hub ended inside the park\'s one write after the list landed (the copy in both files) — the next start holds it ONCE');
{
  // 主开发 r9915: the stall PLACED by the stand-in's own hold file on the park's write (never a signal), the hub ended there (its writer
  // stopped: nothing it owes lands after), the next start over the same folder
  const run = async (D, tag) => {
    const dir = dirOf(tag), C = cidOf(10); plantPark(dir, C);
    const r1 = rig(dir, { D });
    await r1.deliver.whenRetryOnDisk({ timeoutMs: 5000 });   // the start's own park write landed first
    STAND.clearApplied(PARK); STAND.hold(PARK, 60000);   // PLACED: the park's NEXT write held by its storage
    let inWindow = null;
    try {
      const s1 = r1.goLive(C); await r1.deliver.noteTurnEnd(s1);
      await r1.deliver.whenStashOnDisk({ timeoutMs: 5000 });   // the list landed
      for (let k = 0; k < 1000 && !STAND.applied(PARK).includes('hold'); k++) await sleep(5);   // the park's leave reached its storage and is held
      inWindow = { held: STAND.applied(PARK).includes('hold'), list: onDisk(dir, STASH, C, NEEDLE_P), park: onDisk(dir, PARK, C, NEEDLE_P) };
      kill(r1);   // THE HUB ENDED inside the window
    } finally { STAND.unhold(PARK); }
    const r2 = rig(dir, { D }); await sweep(r2, C);
    await r2.deliver.whenStashOnDisk({ timeoutMs: 5000 }); await new Promise((res) => setImmediate(res)); await r2.deliver.whenRetryOnDisk({ timeoutMs: 5000 });
    const out = { ...inWindow, next: inList(r2, C, NEEDLE_P), nextDisk: onDisk(dir, STASH, C, NEEDLE_P), parkAfter: onDisk(dir, PARK, C, NEEDLE_P) };
    kill(r2); return out;
  };
  const o5 = await run(DELIVER, 'o5');
  ok(o5.held && o5.list === 1 && o5.park === 1 && o5.next === 1 && o5.nextDisk === 1 && o5.parkAfter === 0, `O5 ONE MESSAGE, ONE DELIVERY: ended inside the park's write (held: ${o5.held}) with the copy in BOTH files (list ${o5.list}, park ${o5.park}), the next start holds it ONCE (${o5.next} in the list, ${o5.nextDisk} on disk) and the park lets it go (${o5.parkAfter})`, o5);
  const o5x = await run(copyOf(DP, [['ts: e.firstAt, parkId: e.id, stands: e, held:', 'ts: e.firstAt, stands: e, held:']], 'the fall without the park id'), 'o5x');
  ok(o5x.held && o5x.list === 1 && o5x.park === 1 && o5x.next === 2, `O5 RED CONTROL (today's fall: a fresh id in the list): the next start holds it TWICE (${o5x.next}) — delivered twice`, o5x);
}

console.log('O5b an entry that fell for an ordinary reason (its conversation not running), the hub ended inside the park\'s write — the next start, the conversation live, posts it NOT AT ALL');
{
  // 主开发 r10072 (2): not in flight (no may-have-landed mark): the next start would have POSTED it, its list copy riding the next turn
  const NEEDLE_B = 'a made-up notice that fell while its conversation was not running';
  const plantWaiting = (dir, cid) => fs.writeFileSync(path.join(dir, PARK), JSON.stringify({ [cid]: [{ id: 'rt-order-5b', cid, text: NEEDLE_B, fromName: 'Background Work · job', kind: 'notification', spendReason: 'job-notification', producer: 'test', firstAt: T0, attempts: [], nextAt: T0, retries: 0 }] }));
  const run = async (D, tag) => {
    const dir = dirOf(tag), C = cidOf(11); plantWaiting(dir, C);
    const r1 = rig(dir, { D });
    await r1.deliver.whenRetryOnDisk({ timeoutMs: 5000 });
    STAND.clearApplied(PARK); STAND.hold(PARK, 60000);   // PLACED: the park's NEXT write held by its storage
    let inWindow = null;
    try {
      await r1.deliver.noteTurnEnd({ claudeSessionId: C, backendSessionId: C, mode: 'chat', backend: 'claude', name: 'gone', _isStreaming: false });   // no live inbox: it falls «not running»
      await r1.deliver.whenStashOnDisk({ timeoutMs: 5000 });
      for (let k = 0; k < 1000 && !STAND.applied(PARK).includes('hold'); k++) await sleep(5);
      inWindow = { held: STAND.applied(PARK).includes('hold'), list: onDisk(dir, STASH, C, NEEDLE_B), park: onDisk(dir, PARK, C, NEEDLE_B) };
      kill(r1);   // THE HUB ENDED inside the window
    } finally { STAND.unhold(PARK); }
    const r2 = rig(dir, { D }); await sweep(r2, C);   // the conversation LIVE and reachable: its turn end attempts the park
    await r2.deliver.whenStashOnDisk({ timeoutMs: 5000 }); await new Promise((res) => setImmediate(res)); await r2.deliver.whenRetryOnDisk({ timeoutMs: 5000 });
    const out = { ...inWindow, posted: r2.posts.filter((p) => p.cid === C && String(p.text || '').includes(NEEDLE_B)).length, next: inList(r2, C, NEEDLE_B), parkAfter: onDisk(dir, PARK, C, NEEDLE_B) };
    kill(r2); return out;
  };
  const o5b = await run(DELIVER, 'o5b');
  ok(o5b.held && o5b.list === 1 && o5b.park === 1 && o5b.posted === 0 && o5b.next === 1 && o5b.parkAfter === 0, `O5b ONE MESSAGE, ONE DELIVERY ON THE ATTEMPT's ROAD: it fell «not running», the hub ended inside the park's write with the copy in BOTH files (list ${o5b.list}, park ${o5b.park}); the next start with the conversation live posts it ${o5b.posted} times, the list holds it ${o5b.next}, the park lets it go (${o5b.parkAfter})`, o5b);
  const o5bx = await run(copyOf(DP, [['    const tk = takenByList(cid);', '    const tk = 0;']], 'the attempt without its look'), 'o5bx');
  ok(o5bx.held && o5bx.posted === 1 && o5bx.next === 1, `O5b RED CONTROL (the attempt without its look at the list): POSTED ${o5bx.posted} and the list holds ${o5bx.next} — delivered twice`, o5bx);
}

console.log('O5c THE OPPOSITE FAULT: two DIFFERENT park ids of one conversation both fall — both are added');
{
  const NA = 'a made-up notice A that may have landed', NB = 'a made-up notice B that may have landed';
  const plantTwo = (dir, cid) => fs.writeFileSync(path.join(dir, PARK), JSON.stringify({ [cid]: [
    { id: 'rt-order-5c-a', cid, text: NA, fromName: 'Background Work · job', kind: 'notification', spendReason: 'job-notification', producer: 'test', inflight: true, firstAt: T0, attempts: [{ at: T0, reason: 'posted' }], nextAt: T0, retries: 0 },
    { id: 'rt-order-5c-b', cid, text: NB, fromName: 'Background Work · job', kind: 'notification', spendReason: 'job-notification', producer: 'test', inflight: true, firstAt: T0, attempts: [{ at: T0, reason: 'posted' }], nextAt: T0, retries: 0 }] }));
  const run = async (D, tag) => {
    const dir = dirOf(tag), C = cidOf(12); plantTwo(dir, C);
    const r = rig(dir, { D }); await sweep(r, C);
    await r.deliver.whenStashOnDisk({ timeoutMs: 5000 }); await new Promise((res) => setImmediate(res)); await r.deliver.whenRetryOnDisk({ timeoutMs: 5000 });
    const out = { a: inList(r, C, NA), b: inList(r, C, NB), sids: r.deliver.stashEntries(C).map((e) => e && e.sid).filter((x) => /^p-/.test(String(x))).sort() };
    kill(r); return out;
  };
  const o5c = await run(DELIVER, 'o5c');
  ok(o5c.a === 1 && o5c.b === 1 && o5c.sids.join() === 'p-rt-order-5c-a,p-rt-order-5c-b', `O5c two park ids of one conversation both fall: BOTH added (${o5c.a} + ${o5c.b}; ids ${o5c.sids.join(' ')}) — an exact id, never a prefix`, o5c);
  const o5cx = await run(copyOf(DP, [['    if (parkSid && q.some((x) => x && x.sid === parkSid)) {', '    if (parkSid && q.some((x) => x && String(x.sid || \'\').startsWith(\'p-\'))) {']], 'a match by prefix'), 'o5cx');
  ok(o5cx.a + o5cx.b === 1, `O5c RED CONTROL (a match by prefix): the second park id is dropped (${o5cx.a} + ${o5cx.b})`, o5cx);
}

/** a hand-over of three on a live conversation, then its frame handed back (a Stop dropped it): the restore of its originals */
const handOverAndEcho = async (r, cid, { failStash = false, keepFail = false } = {}) => {
  for (let i = 0; i < 3; i++) r.deliver.stashFor(cid, { source: 'agent', kind: 'peer', fromName: 'a made-up peer', text: `a made-up original ${i}` });
  r.goLive(cid);
  const h = await r.view.handOver('w-' + cid);
  if (!h || !h.ok || !r.posts.length) throw new Error('the hand-over did not post: ' + JSON.stringify(h).slice(0, 200));
  const frame = r.posts[r.posts.length - 1].text;
  await r.deliver.whenStashOnDisk({ timeoutMs: 5000 });   // U3b: the hand-over's drain is handed — landed before the placed refusal
  if (failStash) FAIL.add(STASH);
  let k = 0; try { k = r.view.restoreHandedOver(cid, frame, { kind: null }); } finally { if (failStash && !keepFail) FAIL.delete(STASH); }
  if (typeof r.view.whenMemoryOnDisk === 'function') await r.view.whenMemoryOnDisk({ timeoutMs: 5000 });   // r15056: the record's owed marks are handed — landed before a leg reads the file or places the next refusal
  return { k, frame };
};
const memo = (dir) => { const j = readJson(dir, MEMO) || {}; const recs = Object.values(j).filter((x) => x && typeof x === 'object'); return { owed: recs.filter((x) => x.msgOwed).length, msg: recs.reduce((a, x) => a + (Array.isArray(x.msg) ? x.msg.length : 0), 0) }; };
const originals = (r, cid) => [0, 1, 2].map((i) => inList(r, cid, `a made-up original ${i}`));

console.log('H1 a frame\'s originals restored while the list\'s write fails — the record keeps them, owed; a kill puts them back once');
{
  const run = async (S, tag) => {
    const dir = dirOf(tag), Y = cidOf(5);
    const r1 = rig(dir, { S }); let e = null, m = null, listDisk = 0;
    try { e = await handOverAndEcho(r1, Y, { failStash: true, keepFail: true }); m = memo(dir); listDisk = [0, 1, 2].map((i) => onDisk(dir, STASH, Y, `a made-up original ${i}`)).reduce((a, b) => a + b, 0); }
    finally { kill(r1); FAIL.delete(STASH); }   // the KILL, before the refusal goes
    const r2 = rig(dir); await sleep(40);   // the next start (its put-back runs on its first turns)
    const words = r2.said.find((l) => /restore.* landed in the list/.test(l)) || '';
    const out = { k: e.k, memoOwed: m.owed, memoMsg: m.msg, listDisk, after: originals(r2, Y), words };
    kill(r2); return out;
  };
  const h1 = await run(SH, 'h1');
  ok(h1.k === 3 && h1.memoOwed === 1 && h1.memoMsg === 3 && h1.listDisk === 0 && h1.after.join() === '1,1,1' && /— 3 messages put back \(none/.test(h1.words) && /may come a second time/.test(h1.words), `H1 THE RESTORE, THE LIST REFUSED: the record keeps the three originals on disk, owed (${h1.memoOwed} record, ${h1.memoMsg} messages; the list's file ${h1.listDisk}); killed, the next start puts each back ONCE (${h1.after.join(',')})`, h1);
  PLANTS.clear();
  const h1x = await run(copyOf(SP, RELEASE_RESTORE('H1'), 'the release restore'), 'h1x');
  redIf((PLANTS.get('H1') || 0) > 0, `the copy's restore ran ${PLANTS.get('H1') || 0} time(s)`, h1x.memoMsg === 0 && h1x.listDisk === 0 && h1x.after.join() === '0,0,0', 'H1 RED CONTROL (the release\'s restore: the record emptied at once): the originals in NEITHER file — lost at the kill', h1x);
}

console.log('H2 the other order — the list lands, the record\'s release write fails, a kill: none twice');
{
  const run = async (D, tag) => {
    const dir = dirOf(tag), Y = cidOf(6), X = cidOf(7);
    const r1 = rig(dir); await handOverAndEcho(r1, Y, { failStash: true });
    FAIL.add(MEMO);
    try { r1.deliver.stashFor(X, { source: 'agent', kind: 'peer', fromName: 'a made-up peer', text: 'a made-up message that makes the list land' }); await until(() => r1.view.memoryHealth().failures > 0); } finally { kill(r1); FAIL.delete(MEMO); }   // the record's release write refused; the KILL before the refusal goes
    const m = memo(dir), listDisk = [0, 1, 2].map((i) => onDisk(dir, STASH, Y, `a made-up original ${i}`)).reduce((a, b) => a + b, 0);
    const r2 = rig(dir, { D }); await sleep(40);   // a new process: the KILL was between the two landings
    const out = { memoOwed: m.owed, listDisk, after: originals(r2, Y), afterDisk: [0, 1, 2].map((i) => onDisk(dir, STASH, Y, `a made-up original ${i}`)) };
    kill(r2); return out;
  };
  const h2 = await run(DELIVER, 'h2');
  ok(h2.memoOwed === 1 && h2.listDisk === 3 && h2.after.join() === '1,1,1' && h2.afterDisk.join() === '1,1,1', `H2 BOTH FILES HOLD THEM AT THE KILL (the list landed: ${h2.listDisk}; the record still owes: ${h2.memoOwed}): the start's put-back takes none twice (${h2.after.join(',')} in the list, ${h2.afterDisk.join(',')} on disk)`, h2);
  PLANTS.clear();
  const h2x = await run(copyOf(DP, [[DEDUP_U1, '      ' + MARK('H2') + 'if (!q.includes(e)) q.push(e);']], 'the release restore by identity'), 'h2x');
  redIf((PLANTS.get('H2') || 0) > 0, `the copy's restore ran ${PLANTS.get('H2') || 0} time(s)`, h2x.after.join() === '2,2,2', 'H2 RED CONTROL (the release\'s restore by object identity alone): each original TWICE after the kill', h2x);
}

console.log('H3 a later hand-over delivered the restored originals from memory — the start\'s put-back skips them');
{
  const run = async (S, tag) => {
    const dir = dirOf(tag), Y = cidOf(9);
    const r1 = rig(dir, { S }); await handOverAndEcho(r1, Y, { failStash: true });
    FAIL.add(STASH); let h = null, m = null;   // the list still refuses: a second hand-over takes the restored originals from memory
    try { r1.c.now += 60e3; h = await refusedNow(r1, dir, r1.view.handOver('w-' + Y)); m = memo(dir); } finally { kill(r1); FAIL.delete(STASH); }   // the KILL, before the refusal goes
    const r2 = rig(dir, { S }); await sleep(40);
    const words = r2.said.find((l) => /restore.* landed in the list/.test(l)) || '';
    const out = { second: !!(h && h.ok), posts: r1.posts.length, memoOwed: m.owed, after: originals(r2, Y), words };
    kill(r2); return out;
  };
  const h3 = await run(SH, 'h3');
  ok(h3.second && h3.posts === 2 && h3.memoOwed === 1 && h3.after.join() === '0,0,0' && /— 0 messages put back \(none the list already holds\), 3 not/.test(h3.words) && !/second time/.test(h3.words), `H3 A LATER HAND-OVER DELIVERED THEM (${h3.posts} frames posted; the first record still owes: ${h3.memoOwed}): the start's put-back skips each (${h3.after.join(',')} back in the list)`, h3);
  PLANTS.clear();
  const h3x = await run(copyOf(SP, [[SKIP_F, "back = (" + MARK('H3').replace('; ', '') + ", copy);"]], 'the put-back without the skip'), 'h3x');
  redIf((PLANTS.get('H3') || 0) > 0, `the copy's put-back ran ${PLANTS.get('H3') || 0} time(s)`, h3x.after.join() === '1,1,1', 'H3 RED CONTROL (the put-back without the skip): each original delivered by the later hand-over comes back AGAIN', h3x);
}

console.log('H4 an EARLIER hand-over\'s record names the original too (killed before its claim landed: told again, then handed back) — the start puts it back');
{
  const run = async (S, tag) => {
    const dir = dirOf(tag), X = cidOf(49), m = { source: 'agent', kind: 'peer', fromName: 'a made-up peer', text: 'a made-up original told twice', ts: T0, sid: 's-h4' };
    fs.writeFileSync(path.join(dir, STASH), '{}');
    fs.writeFileSync(path.join(dir, MEMO), JSON.stringify({ 'ho-h4-a': { cid: X, at: T0 - 120e3, text: 'a frame (hand-over ho-h4-a)', msg: [m], jobs: [] }, 'ho-h4-b': { cid: X, at: T0 - 60e3, text: 'a frame (hand-over ho-h4-b)', msg: [m], jobs: [], restored: T0 - 30e3, msgOwed: true } }));
    const r = rig(dir, { S }); for (let i = 0; i < 30; i++) await sleep(1); await r.deliver.whenStashOnDisk({ timeoutMs: 5000 });
    const o = { inMemory: inList(r, X, m.text), disk: onDisk(dir, STASH, X, m.text) }; kill(r); return o;
  };
  const h4 = await run(SH, 'h4');
  ok(h4.inMemory === 1 && h4.disk === 1, `H4 what the last hand-over handed back waits again (${h4.inMemory}, on disk ${h4.disk}) — the older record is no proof of a later delivery`, h4);
  PLANTS.clear();
  const h4x = await run(copyOf(SP, [['!r.restored && r.at > rec.at && Array.isArray(r.msg)', `!r.restored && (${MARK('H4').replace(/; $/, '')}, true) && Array.isArray(r.msg)`]], 'any unrestored record is a later one'), 'h4x');
  redIf((PLANTS.get('H4') || 0) > 0, `the ask ran ${PLANTS.get('H4') || 0} time(s)`, h4x.inMemory === 0, `H4 RED CONTROL (any unrestored record taken for a later one): the handed-back original is never told (${h4x.inMemory})`, h4x);
}

// ── U3b (主开发 r7856 / r7888): THE DRAIN AND THE HAND-OVER PRESS LEAVE THE LOOP ─────────────────────────────────────────────
// the U3b lines, word for word (the red copies plant the release's road back, their witness marked)
const HAND_U3B = "    SW().dirty(stashFile, { name: 'msg-stash.write', produce: stashProduce, onWritten: stashWritten, mode: 0o600, rank: 0, urgent: true, answers: true, memory: true });   // memory: its producer keeps the refs of what it made — the owed() door never runs it\n    return true;";
const CLAIM_WAIT_U3B = "      const unsaved = await claimLanded(cid, id, prep);   // U3b: off the loop, bounded — inside the try: a throw past it still releases the claims\n      if (unsaved) return unsaved;   // B-574d SET TWO: a parked entry's claim not on disk — nothing is posted\n";
const CLAIM_BOUND_U3B = "    try { ok = await d.whenStashOnDisk({ timeoutMs: claimLandMs }); } catch { ok = false; }";
const LANDED_U3B = "    SW().afterLanding(stashFile, () => { setImmediate(() => { try { fn(false); } catch (err) { log('[deliver] a step waiting on the list\\'s landing threw:', err && err.message); } }); }, { what: 'a copy leaving its file at the list\\'s landing', timeoutMs: null });";
const stashThree = (r, cid, tag) => { for (let i = 0; i < 3; i++) r.deliver.stashFor(cid, { source: 'agent', kind: 'peer', fromName: 'a made-up peer', text: `a made-up ${tag} ${i}` }); };
const hoOnDisk = (list, cid) => { const q = list && Array.isArray(list[cid]) ? list[cid] : []; return { n: q.length, stamped: q.filter((e) => e && e.ho).length }; };

console.log('D1 the loop writes neither the list nor the memory itself, at a drain or at a press');
{
  const run = async (D, tag) => {
    const dir = dirOf(tag), C = cidOf(21), P = cidOf(22), r = rig(dir, { D });
    try {
      stashThree(r, C, 'drained'); stashThree(r, P, 'pressed'); r.goLive(P);
      RENAMES.clear(); r.deliver.drainStash(C); const drain = RENAMES.get(STASH) || 0;
      RENAMES.clear(); const h = await r.view.handOver('w-' + P); const press = RENAMES.get(STASH) || 0, record = RENAMES.get(MEMO) || 0;
      await r.deliver.whenStashOnDisk({ timeoutMs: 5000 });
      return { drain, press, record, recordOnDisk: Object.keys(readJson(dir, MEMO) || {}).length, posted: !!(h && h.ok), left: [C, P].map((x) => onDisk(dir, STASH, x, 'a made-up')).join(',') };
    } finally { kill(r); }
  };
  const d1 = await run(DELIVER, 'd1');
  ok(d1.drain === 0 && d1.press === 0 && d1.record === 0 && d1.recordOnDisk === 1 && d1.posted && d1.left === '0,0', `D1 THE LOOP's OWN WRITES OF THE LIST: a drain ${d1.drain}, a press ${d1.press} (the claim and the drain handed to the writer's thread, both landed: ${d1.left} left on disk); of the record of delivery ${d1.record}, on disk when the hand-over answers (${d1.recordOnDisk})`, d1);
  PLANTS.clear();
  const d1x = await run(copyOf(DP, [[HAND_U3B, "    " + MARK('D1') + "try { fs.writeFileSync(stashFile + '.tmp', stashProduce(), { mode: 0o600 }); fs.renameSync(stashFile + '.tmp', stashFile); stashWritten(true); } catch (e) { stashWritten(false, e); }\n    return true;"]], 'the release in place'), 'd1x');
  redIf((PLANTS.get('D1') || 0) > 0, `the copy's in-place write ran ${PLANTS.get('D1') || 0} time(s)`, d1x.drain === 1 && d1x.press === 2, `D1 RED CONTROL (the release's in-place writes): a drain ${d1x.drain}, a press ${d1x.press} (the claim and the drain, each a rename on the loop)`, d1x);
}

console.log('D2 the press posts only once its claim is on disk (a slow write of the list placed)');
{
  const run = async (S, tag, red = false) => {
    const dir = dirOf(tag), P = cidOf(23), r = rig(dir, { S });
    try {
      stashThree(r, P, 'claimed'); r.goLive(P);
      STAND.clearApplied(STASH); STAND.holdUntil(STASH);   // PLACED: every write of the list held by its storage (the claim's too) until this leg lets it go
      let h = null; const p = r.view.handOver('w-' + P); p.catch(() => { });
      try { await until(() => STAND.applied(STASH).includes('hold')); await until(() => r.posts.length > 0, red ? 8000 : 60); } finally { STAND.unhold(STASH); }   // the red posts while its claim is held; the product does not, however long: 60 ms of it are looked at
      h = await p;
      const at = r.posts.length ? hoOnDisk(r.posts[r.posts.length - 1].listAtPost, P) : null;
      return { posted: !!(h && h.ok), at, applied: STAND.applied(STASH).filter((x) => x === 'hold').length };
    } finally { kill(r); }
  };
  const d2 = await run(SH, 'd2');
  ok(d2.posted && d2.applied > 0 && d2.at && d2.at.n === 3 && d2.at.stamped === 3, `D2 THE CLAIM BEFORE THE FRAME: at the post the list's FILE held the three entries, each stamped by the hand-over (${d2.at && d2.at.stamped} of ${d2.at && d2.at.n}; the slow write applied ${d2.applied} time(s))`, d2);
  PLANTS.clear();
  const d2x = await run(copyOf(SP, [[CLAIM_WAIT_U3B, "      " + MARK('D2') + "\n"]], 'the post not waiting for its claim'), 'd2x', true);
  redIf((PLANTS.get('D2') || 0) > 0, `the copy's post ran ${PLANTS.get('D2') || 0} time(s)`, d2x.posted && d2x.at && d2x.at.stamped === 0, `D2 RED CONTROL (the post not waiting for its claim): the frame left while the file held no stamp (${d2x.at && d2x.at.stamped} of ${d2x.at && d2x.at.n})`, d2x);
}

console.log('D3 the claim\'s wait is bounded: past it the post goes on, said (a claim held longer than the bound)');
{
  const run = async (S, tag, red = false) => {
    const dir = dirOf(tag), P = cidOf(24), r = rig(dir, { S, claimLandMs: 100 });
    try {
      stashThree(r, P, 'bounded'); r.goLive(P);
      STAND.holdUntil(STASH);   // PLACED: the claim's write held past the bound of 100 ms: until the frame is posted (the red, which waits for the claim: three bounds)
      let h = null; const p = r.view.handOver('w-' + P); p.catch(() => { });
      try { await until(() => r.posts.length > 0, red ? 300 : 8000); } finally { STAND.unhold(STASH); }
      h = await p;
      const at = r.posts.length ? hoOnDisk(r.posts[r.posts.length - 1].listAtPost, P) : null;
      return { posted: !!(h && h.ok), at, said: r.said.filter((l) => /the claim of hand-over \S+ \(3 entries\) is not on disk within 0\.1 s — held in memory, the post goes on/.test(l)).length };
    } finally { kill(r); }
  };
  const d3 = await run(SH, 'd3');
  ok(d3.posted && d3.at && d3.at.stamped === 0 && d3.said === 1, `D3 THE BOUND: the claim still in flight at 0.1 s — the post went on (the file at the post: ${d3.at && d3.at.stamped} stamped), said once (${d3.said})`, d3);
  PLANTS.clear();
  const d3x = await run(copyOf(SP, [[CLAIM_BOUND_U3B, "    try { " + MARK('D3') + "ok = await d.whenStashOnDisk({ timeoutMs: 1e9 }); } catch { ok = false; }"]], 'an unbounded wait'), 'd3x', true);
  redIf((PLANTS.get('D3') || 0) > 0, `the copy's wait ran ${PLANTS.get('D3') || 0} time(s)`, d3x.posted && d3x.at && d3x.at.stamped === 3 && d3x.said === 0, `D3 RED CONTROL (an unbounded wait): the post waited the whole held write (the file at the post: ${d3x.at && d3x.at.stamped} stamped), nothing said`, d3x);
}

console.log('D4 a step waiting on the list\'s landing runs at the landing of the state owed at its call — never at an older write still in flight');
{
  const run = async (D, tag) => {
    const dir = dirOf(tag), C = cidOf(25), Q = cidOf(26), r = rig(dir, { D });
    try {
      stashThree(r, C, 'drained'); stashThree(r, Q, 'kept');
      STAND.clearApplied(STASH); STAND.holdSeq(STASH, [300, 300]);   // PLACED: the next two writes of the list held 300 ms each (the round's should: the red's read never races the second landing)
      r.deliver.drainStash(C);   // an older write, handed: in flight, held
      for (let k = 0; k < 400 && !STAND.applied(STASH).includes('hold'); k++) await sleep(5);
      const rel = r.deliver.claimStash(Q, r.deliver.stashEntries(Q), 'ho-d4');   // a NEWER state owed (handed: waits behind the older)
      const ran = [];
      r.deliver.whenStashLanded((now) => ran.push({ now, file: hoOnDisk(readJson(dir, STASH), Q) }));
      for (let k = 0; k < 600 && !ran.length; k++) await sleep(5);
      STAND.unhold(STASH); rel();
      return { ran: ran.length, at: ran[0] || null, applied: STAND.applied(STASH).filter((x) => x === 'hold').length };
    } finally { kill(r); }
  };
  const d4 = await run(DELIVER, 'd4');
  ok(d4.ran === 1 && d4.applied > 0 && d4.at && d4.at.now === false && d4.at.file.stamped === 3, `D4 THE LANDING OF ITS OWN STATE: the step ran once, after the write that holds the claim (the file then: ${d4.at && d4.at.file.stamped} of 3 stamped) — never at the older write in flight`, d4);
  PLANTS.clear();
  const d4x = await run(copyOf(DP, [[LANDED_U3B, "    " + MARK('D4') + "stashLandWaiters.push(fn);"]], 'the next landing, whatever it holds'), 'd4x');
  redIf((PLANTS.get('D4') || 0) > 0, `the copy's wait ran ${PLANTS.get('D4') || 0} time(s)`, d4x.ran === 1 && d4x.at && d4x.at.file.stamped === 0, `D4 RED CONTROL (the next landing, whatever it holds): the step ran at the older write's landing — the file held no stamp (${d4x.at && d4x.at.file.stamped} of 3): a copy let go there is in neither file at a kill`, d4x);
}

const KEEP_U3B = "    if (!stored && entry.ref && !stashHold.held() && !stashInFlight) {";
console.log('D5 a ref\'d entry whose write is still IN FLIGHT at its door\'s bound is kept and said «not on disk yet» — never taken back (r8169 (4))');
{
  const run = async (D, tag) => {
    const dir = dirOf(tag), C = cidOf(27), r = rig(dir, { D, doorMs: 60 });   // the door behind the hold waits 60 ms of it, not the product's 500
    try {
      r.deliver.stashFor(C, { source: 'agent', kind: 'peer', fromName: 'a made-up peer', text: 'a made-up first entry' });   // lands: no hold yet
      await r.deliver.whenStashOnDisk({ timeoutMs: 8000 });   // its landing, waited for: the hold below is placed after it
      STAND.clearApplied(STASH); STAND.holdUntil(STASH);   // PLACED: the list's next writes held by its storage UNTIL this leg removes the hold
      r.deliver.stashFor(C, { source: 'agent', kind: 'peer', fromName: 'a made-up peer', text: 'a made-up second entry' });   // a write of the list handed (no ref: kept in memory whatever its answer)
      for (let k = 0; k < 1600 && !STAND.applied(STASH).includes('hold'); k++) await sleep(5);   // THE FACT, waited for (bound 8 s): that write is HELD by the storage
      const placed = STAND.applied(STASH).includes('hold');   // the witness read BEFORE the door — never after it, never raced by the bound
      let a = null, threw = null;   // the door: its write sits behind the held one — in flight by a fact, at any load
      try { a = r.deliver.stashFor(C, { source: 'channel-receipt', kind: 'notification', fromName: 'a made-up outbox', text: 'a made-up receipt', ref: 'p-d5' }); } catch (e) { threw = String(e && e.message); }
      const inMemory = r.deliver.stashEntries(C).some((e) => e && e.ref === 'p-d5');
      STAND.unhold(STASH);
      await r.deliver.whenStashOnDisk({ timeoutMs: 8000 });
      return { applied: placed, stored: a ? a.stored : null, kept: !!(a && a.kept), why: (a && a.why) || '', threw, inMemory, onDiskNow: onDisk(dir, STASH, C, 'a made-up receipt') };
    } finally { STAND.unhold(STASH); kill(r); }
  };
  const d5 = await run(DELIVER, 'd5');
  ok(d5.applied && d5.stored === false && d5.kept && /^not on disk yet — the queue's write waits on a slow storage and is written by itself/.test(d5.why) && !d5.threw && d5.inMemory && d5.onDiskNow === 1,
    `D5 THE BOUND, ITS WRITE STILL IN FLIGHT: the receipt kept (in memory ${d5.inMemory}, then on disk ${d5.onDiskNow}), answered KEPT (${d5.kept}) «${d5.why.slice(0, 70)}…»`, d5);
  PLANTS.clear();
  const d5x = await run(copyOf(DP, [[KEEP_U3B, "    " + MARK('D5') + "if (!stored && entry.ref && !stashHold.held()) {"]], 'the take-back at the bound'), 'd5x');
  redIf((PLANTS.get('D5') || 0) > 0, `the copy's take-back ran ${PLANTS.get('D5') || 0} time(s)`, d5x.applied && !!d5x.threw && !d5x.inMemory, `D5 RED CONTROL (267f627f1: taken back at the bound though its bytes were in flight): «${d5x.threw}», gone from memory`, d5x);
}

// ── B-574d: THE JOBS ENGINE BEFORE ITS FIRST READ (主开发 r15082) ──────────────────────────────────────────────────────────────
// The hub makes the engine at its start and reads its two files 1.5 s after it listens (src/server/jobs-wiring.js initAfterListen); the
// delivery's own timers run at once. The REAL wiring, engine, delivery and hand-over memory over files a stopped hub left; the window is
// everything before `starts()`, and what the hub's own stop would write is flushed before the files are read
const JWP = 'src/server/jobs-wiring.js', JP = 'src/jobs.js';
const JW = require(path.join(REPO, JWP)), DWK = require(path.join(REPO, 'src/server/delivery-wake.js')), { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
const JOBS = 'jobs.json', NOTES = 'job-notifications.json', LOCK = 'jobs.lock';
const GATE_A = "deliver.holdRetryProducer('jobs') : () => {};", LATE_A = '    readsLater: true,', JM_A = "const { JobManager } = require('../jobs.js');";
/** the wiring over a red copy of the engine */
const wiringOver = (edits, name) => { globalThis.__dlordJM = copyOf(JP, edits, name); return copyOf(JWP, [[JM_A, 'const { JobManager } = globalThis.__dlordJM;']], name); };
const noApp = { get() { }, post() { }, put() { }, delete() { }, patch() { }, use() { } };
/** `ended` = the conversations that ended, each with its kept record: their wakes go to the REAL resume gate (its reopen counted, then refused) */
const hubRig = (dir, { W = JW, live = [], D = DELIVER, ended = null } = {}) => {
  const logs = [], posts = [], told = [], judged = [], asked = [], sessions = new Map(), log = (...a) => logs.push(a.join(' '));
  for (const cid of live) sessions.set('w-' + cid, { claudeSessionId: cid, backendSessionId: cid, mode: 'chat', backend: 'claude', name: 'live', _isStreaming: false });
  const deliver = D.create({ dataDir: dir, activeSessions: sessions, serverSetting: () => undefined, log, renderBatch: AR.renderMsgStash, onStashChange: (cid) => told.push(cid),
    peerMsg: { findPeer: (cid) => (live.includes(cid) ? { name: cid, socketPath: '/dev/null', pid: process.pid } : null), postToPeer: async (peer, text) => { posts.push({ cid: peer.name, text }); return { ok: true, phase: 'written' }; }, postChannelEvent: async () => ({ ok: false }) },
    getHosts: () => null, getConvIndex: () => null, emitPeerCard: () => true, authorizeSpend: () => ({ ok: true, identity: { key: 'slot-1', name: 'Personal' }, hold: { id: 'h1' } }), noteSpend: () => { }, releaseSpend: () => { } });
  const todos = new UserTodoManager({ dataDir: dir, onChange: () => { } });
  const w = W.create({ app: noApp, dataDir: dir, broadcastAll: () => { }, userTodos: todos, log, serverSetting: () => undefined, taskGroups: null, activeSessions: sessions, deliver });
  const view = SH.create({ activeSessions: sessions, getDeliver: () => deliver, getJobs: () => w.jm, getGroups: () => null, broadcastSessions: () => { }, renderMsgStash: AR.renderMsgStash, renderNotifStash: JM_MODEL.renderNotifStash, debounceMs: 5, log: { log, warn: log }, dataDir: dir });
  const cidIn = (key) => key.slice(key.indexOf(':') + 1);
  const gate = !ended ? null : DWK.create({ resumeLine: { submit: ({ payload }) => ({ ok: true, result: Promise.resolve().then(() => payload.run()) }) }, getStashHandover: () => view, jobGrantOf: (id) => w.jm.wakeGrantOf(id), log,
    spendGuard: { authorize: () => ({ ok: true }) }, identityOf: () => ({ key: 'slot-1', name: 'Personal' }), quotaVerdictFor: () => ({ usable: true }), usageCacheKeyFor: () => 'k-1',
    seams: { keyOf: (cid) => ({ sessionKey: 'claude:' + cid }), isArchived: () => false, rowOf: () => ({ headless: true, resumeContinues: 'goal' }),
      factsOf: async (key) => { judged.push(cidIn(key)); return { goal: 'none', timerMark: null, queue: 0, mode: 'chat', cwd: '/w', hostId: null, kept: true, ...ended[cidIn(key)] }; },
      reopen: async (item) => { asked.push(cidIn(item.sessionKey)); return { ok: false, why: 'a made-up stop' }; } } });
  if (gate) deliver.registerEndedWake((cid, e) => gate.onEndedWake(cid, e));
  return { deliver, jm: w.jm, view, logs, posts, told, judged, asked, todos, starts: () => { w.jm.init(); quiet(w.jm); }, end: () => { quiet(w.jm); deliver.closeRetries(); } };
};
const quiet = (jm) => { for (const t of jm._timers || []) { clearInterval(t); clearTimeout(t); } };
const flushed = () => { SWM.storeWriter().flushSync(); };   // what a stop would still write
const raw = (dir, f) => { try { return fs.readFileSync(path.join(dir, f), 'utf8'); } catch { return null; } };
const PARKED = { parked: true, id: 'rt-order-j1', lane: 'message', ok: false, reason: 'timeout', nextAt: T0, ts: T0 };
const jobRow = (id, name, extra = {}) => ({ id, kind: 'task', name, state: 'done', createdAt: T0, owner: { conversation: { id: cidOf(31) } }, access: { view: 'all', control: 'session' }, runs: [], ...extra });
const noteRow = (jobId, ts, text) => ({ jobId, jobName: jobId, text, ts, urgency: 'low', held: { kind: 'not-running' } });
const plantJobs = (dir, more = {}) => {
  fs.writeFileSync(path.join(dir, JOBS), JSON.stringify([jobRow('jb-kept1', 'kept one', { notifyLog: [PARKED] }), jobRow('jb-kept2', 'kept two'), jobRow('jb-kept3', 'kept three')]));
  fs.writeFileSync(path.join(dir, NOTES), JSON.stringify({ [cidOf(32)]: [noteRow('jb-kept1', T0, 'a made-up result'), noteRow('jb-kept2', T0 + 1, 'another made-up result')], ...more }));
  return { jobs: raw(dir, JOBS), notes: raw(dir, NOTES) };
};
const plantParked = (dir, C, extra = {}) => fs.writeFileSync(path.join(dir, PARK), JSON.stringify({ [C]: [{ id: 'rt-order-j1', cid: C, text: 'a made-up job result', fromName: 'Background Work · kept one', kind: 'notification', spendReason: 'job-notification', producer: 'jobs', meta: { jobId: 'jb-kept1', jobName: 'kept one', ev: { what: 'a made-up job result', at: Date.now() - 5000 } }, firstAt: Date.now() - 5000, attempts: [{ at: Date.now() - 5000, reason: 'timeout' }], nextAt: Date.now() - 4000, retries: 0, ...extra }] }));
const plantOwed = (dir, C) => { const n = noteRow('jb-kept3', T0 + 2, 'a made-up put-back'); fs.writeFileSync(path.join(dir, MEMO), JSON.stringify({ 'ho-x-1': { cid: C, msg: [], jobs: [n], jobsOwed: true, restored: 1, at: Date.now(), text: 'a frame (hand-over ho-x-1)' } })); return n; };
const count = (dir, f) => { const j = readJson(dir, f); return Array.isArray(j) ? j.length : Object.values(j || {}).reduce((a, q) => a + (Array.isArray(q) ? q.length : 0), 0); };
const held = (r) => [...r.jm.pendingNotifs.values()].reduce((a, q) => a + q.length, 0);
const memoOwes = (dir) => { const m = readJson(dir, MEMO); return !!(m && m['ho-x-1'] && m['ho-x-1'].jobsOwed); };
const same = (dir, was) => raw(dir, JOBS) === was.jobs && raw(dir, NOTES) === was.notes;
/** THE WINDOW before the engine reads, by LOOP TURNS, never by a margin: the park's first timer and the memory's put-back are due at 0 ms, and
 *  each step they start is due in a later turn — thirty turns run them all, however slow the machine (a fixed wait was 250 ms, nineteen times) */
const windowTurns = async () => { for (let i = 0; i < 30; i++) await sleep(1); };
const END_MS = 15000, RED_MS = 100;   // the end each leg waits for, a ceiling (a leg goes on the moment it comes; 3 s can end first on a slow runner); a red copy's never comes (what it shows stands before the engine read), so it waits little
const RELEASE_W = (n) => copyOf(JWP, [[GATE_A, `(${MARK(n).replace(/; $/, '')}, () => {}) : () => {};`], [LATE_A, '']], 'the release\'s wiring: an engine that does not know it has read nothing');

console.log('J1 a job notice was being posted when the last server was killed — the next start\'s park and engine: the records and the waiting notices stay, and the notice joins them');
{
  const run = async (W, tag, endMs = END_MS) => {
    const dir = dirOf(tag), C = cidOf(31), was = plantJobs(dir); plantParked(dir, C, { inflight: true });
    const r = hubRig(dir, { W });
    await windowTurns(); flushed();
    const o = { same: same(dir, was), jobs: count(dir, JOBS), notes: count(dir, NOTES), park: count(dir, PARK), windowPosts: r.posts.length };
    r.starts();
    await until(() => count(dir, NOTES) === 3 && count(dir, PARK) === 0, endMs); flushed();
    const line = ((r.jm.jobs.get('jb-kept1') || {}).notifyLog || []).find((l) => l && l.id === 'rt-order-j1');
    Object.assign(o, { heldJobs: r.jm.jobs.size, held: held(r), afterJobs: count(dir, JOBS), afterNotes: count(dir, NOTES), afterPark: count(dir, PARK), closed: !!line && line.nextAt === null, items: r.todos.idsWhere(() => true).length, unreadSaid: r.logs.filter((l) => /could not be read/.test(l)).length });
    r.end(); return o;
  };
  const j1 = await run(JW, 'j1');
  ok(j1.same && j1.park === 1 && j1.windowPosts === 0, `J1 BEFORE THE ENGINE READS: both files byte for byte as the last server left them (${j1.jobs} records, ${j1.notes} notices), the parked notice still in the park (${j1.park})`, j1);
  ok(j1.heldJobs === 3 && j1.held === 3 && j1.afterJobs === 3 && j1.afterNotes === 3 && j1.afterPark === 0 && j1.closed, `J1 AFTER ITS READ: ${j1.heldJobs} records, ${j1.held} notices waiting (the two and the fallen one), on disk ${j1.afterNotes}, the park empty (${j1.afterPark}), the job's own line of that delivery closed (${j1.closed})`, j1);
  ok(j1.items === 0 && j1.unreadSaid === 0, `J1 an ordinary start files nothing in For you (${j1.items}) and says no file could not be read (${j1.unreadSaid})`, j1);
  PLANTS.clear();
  const j1x = await run(RELEASE_W('J1'), 'j1x', RED_MS);
  redIf((PLANTS.get('J1') || 0) > 0, `the release's wiring ran ${PLANTS.get('J1') || 0} time(s)`, !j1x.same && j1x.jobs === 0 && j1x.heldJobs === 0, `J1 RED CONTROL (the release: the engine's three saves never ask whether it has read): jobs.json names ${j1x.jobs} of 3 records in the window and the engine then holds ${j1x.heldJobs}`, j1x);
}

console.log('J2 a hand-over\'s job notices are put back at the start, before the engine reads — the other notices stay, the put-back is there once, its kept copy goes only then');
{
  const run = async (W, tag, { twin = false, endMs = END_MS } = {}) => {
    const dir = dirOf(tag), C = cidOf(33), n = plantOwed(dir, C), was = plantJobs(dir, twin ? { [C]: [n] } : {});
    const r = hubRig(dir, { W });
    await windowTurns(); flushed();
    const o = { same: same(dir, was), owedInWindow: memoOwes(dir) };
    r.starts();
    await until(() => !memoOwes(dir) && count(dir, NOTES) >= 3, endMs); flushed();
    Object.assign(o, { other: r.jm.peekNotifs(cidOf(32)).length, back: r.jm.peekNotifs(C).length, notes: count(dir, NOTES), jobs: count(dir, JOBS), owed: memoOwes(dir) });
    r.end(); return o;
  };
  const j2 = await run(JW, 'j2');
  ok(j2.same && j2.owedInWindow && j2.other === 2 && j2.back === 1 && j2.notes === 3 && !j2.owed, `J2 both files untouched before the read, the memory still holding its copy (${j2.owedInWindow}); after it the other conversation's ${j2.other} wait, the put-back once (${j2.back}), ${j2.notes} on disk, the copy let go`, j2);
  PLANTS.clear();
  const j2x = await run(RELEASE_W('J2'), 'j2x', { endMs: RED_MS });
  redIf((PLANTS.get('J2') || 0) > 0, `the release's wiring ran ${PLANTS.get('J2') || 0} time(s)`, !j2x.same && j2x.other === 0, `J2 RED CONTROL (the release's wiring): the other conversation's notices left: ${j2x.other} of 2`, j2x);
  const j2t = await run(JW, 'j2t', { twin: true });
  ok(j2t.same && j2t.back === 1 && j2t.notes === 3 && !j2t.owed, `J2 the put-back had landed already (the file holds it): there ONCE (${j2t.back}), ${j2t.notes} on disk`, j2t);
  const ONCE_A = '        if (merge && this._putBack) for (let i = list.length - 1; i >= 0; i--) if (mine.some((n) => this._putBack.has(n) && n.jobId === list[i].jobId && n.ts === list[i].ts)) list.splice(i, 1);';
  PLANTS.clear();
  const j2tx = await run(wiringOver([[ONCE_A, '        ' + MARK('J2T')]], 'the merge without the put-back\'s own rule'), 'j2tx', { twin: true });
  redIf((PLANTS.get('J2T') || 0) > 0, `the merge ran ${PLANTS.get('J2T') || 0} time(s)`, j2tx.back === 2, `J2 RED CONTROL (the merge without that rule): the same notice waits ${j2tx.back} times`, j2tx);
  // …claimed by a hand-over BEFORE the read (its post still on the way), its twin in the file: what it then delivers is taken out by the object it claimed
  const claimed = async (W, tag) => {
    const dir = dirOf(tag), C = cidOf(33), n = plantOwed(dir, C); plantJobs(dir, { [C]: [n] });
    const r = hubRig(dir, { W });
    await windowTurns();
    const mine = r.jm.peekNotifs(C), release = r.jm.claimNotifs(C, mine, 'ho-x-2');
    r.starts();
    const took = r.jm.drainNotifs(C, new Set(mine)).length; release(); flushed();
    const o = { claimed: mine.length, took, waits: r.jm.peekNotifs(C).length, notes: count(dir, NOTES) };
    r.end(); return o;
  };
  const j2c = await claimed(JW, 'j2c');
  ok(j2c.claimed === 1 && j2c.took === 1 && j2c.waits === 0 && j2c.notes === 2, `J2 claimed by a hand-over before the read, its twin in the file: taken out once delivered (${j2c.took}), ${j2c.waits} left waiting, ${j2c.notes} on disk (the other conversation's)`, j2c);
  PLANTS.clear();
  const j2cx = await claimed(wiringOver([[ONCE_A, '        ' + MARK('J2C') + 'if (merge && this._putBack) for (let i = mine.length - 1; i >= 0; i--) if (this._putBack.has(mine[i]) && list.some((n) => n.jobId === mine[i].jobId && n.ts === mine[i].ts)) mine.splice(i, 1);']], 'the merge that keeps the file\'s twin'), 'j2cx');
  redIf((PLANTS.get('J2C') || 0) > 0, `the merge ran ${PLANTS.get('J2C') || 0} time(s)`, j2cx.claimed === 1 && j2cx.took === 0 && j2cx.waits === 1, `J2 RED CONTROL (the merge that keeps the file's twin): the hand-over takes out ${j2cx.took} and the notice it delivered waits again (${j2cx.waits})`, j2cx);
}

console.log('J3 the server is stopped before the engine read — nothing written over either file, its lock file left; the engine\'s own doors refuse by name meanwhile');
{
  const run = async (W, tag) => {
    const dir = dirOf(tag), C = cidOf(33), was = plantJobs(dir); plantOwed(dir, C); plantParked(dir, cidOf(31), { inflight: true });
    fs.writeFileSync(path.join(dir, LOCK), JSON.stringify({ pid: 1, starttime: 'another', at: T0 }));
    const r = hubRig(dir, { W });
    await windowTurns();
    const made = r.jm.create({ kind: 'task', name: 'made early', command: 'true' }, { isUser: true });
    const o = { refused: (made && made.error) || null, recordsHeld: r.jm.jobs.size };
    r.end(); r.jm.shutdown(); flushed(); await windowTurns(); flushed();
    Object.assign(o, { same: same(dir, was), owed: memoOwes(dir), park: count(dir, PARK), lock: raw(dir, LOCK) !== null });
    return o;
  };
  const j3 = await run(JW, 'j3');
  ok(j3.same && j3.owed && j3.park === 1 && j3.lock, `J3 STOPPED IN THE WINDOW: both files byte for byte as they were, the memory still owes its copy (${j3.owed}), the park keeps its entry (${j3.park}), another's lock stays (${j3.lock})`, j3);
  ok(/^jobs engine not ready — retry shortly$/.test(j3.refused || '') && j3.recordsHeld === 0, `J3 a job asked for before the read is refused by name, never made beside the unread records: «${j3.refused}»`, j3);
  PLANTS.clear();
  const j3x = await run(wiringOver([['    if (!this._lockOurs) return;   // B-574d: stopped', '    ' + MARK('J3') + '// B-574d: stopped']], 'a stop that removes a lock it never took'), 'j3x');
  redIf((PLANTS.get('J3') || 0) > 0, `the lock's removal ran ${PLANTS.get('J3') || 0} time(s)`, !j3x.lock, `J3 RED CONTROL (the release's stop): another engine's lock is removed (${!j3x.lock})`, j3x);
}

console.log('J4 a job notice due again at the start, its conversation live — it waits for the engine and is then POSTED once, as the release posts it');
{
  const run = async (W, tag, endMs = END_MS, D = DELIVER) => {
    const dir = dirOf(tag), C = cidOf(31), was = plantJobs(dir); plantParked(dir, C);
    const r = hubRig(dir, { W, live: [C], D });
    await windowTurns();
    const o = { windowPosts: r.posts.length, park: count(dir, PARK) }, before = r.told.length;
    r.starts(); o.told = r.told.slice(before).includes(C);   // said inside the release itself, before any post
    await until(() => r.posts.length > 0 && count(dir, PARK) === 0, endMs); flushed();
    const last = ((r.jm.jobs.get('jb-kept1') || {}).notifyLog || []).slice(-1)[0] || {};
    Object.assign(o, { posts: r.posts.filter((p) => p.cid === C && /a made-up job result/.test(p.text)).length, waits: (r.jm.pendingNotifs.get(C) || []).length, afterPark: count(dir, PARK), booked: last.ok === true && last.lane === 'message', jobs: count(dir, JOBS), notes: count(dir, NOTES), wasNotes: Object.keys(JSON.parse(was.notes)).length });
    r.end(); return o;
  };
  const j4 = await run(JW, 'j4');
  ok(j4.windowPosts === 0 && j4.park === 1 && j4.posts === 1 && j4.waits === 0 && j4.afterPark === 0 && j4.booked && j4.jobs === 3 && j4.notes === 2, `J4 no post before the engine read (${j4.windowPosts}), one after it (${j4.posts}), booked on the job's own record (${j4.booked}); no copy left waiting (${j4.waits}), no copy left in the park (${j4.afterPark})`, j4);
  ok(j4.told, `J4 the release tells the strip of the conversation whose entry it let go (${j4.told})`, j4);
  PLANTS.clear();
  const j4s = await run(JW, 'j4s', END_MS, copyOf(DP, [['for (const c of cids) stashChanged(c); scheduleRetry();', MARK('J4S') + 'scheduleRetry();']], 'a release that tells nobody'));
  redIf((PLANTS.get('J4S') || 0) > 0, `the release ran ${PLANTS.get('J4S') || 0} time(s)`, !j4s.told && j4s.posts === 1, `J4 RED CONTROL (a release that tells nobody): posted (${j4s.posts}), the strip not told (${!j4s.told})`, j4s);
  PLANTS.clear();
  const j4x = await run(copyOf(JWP, [[GATE_A, `(${MARK('J4').replace(/; $/, '')}, () => {}) : () => {};`]], 'the park not waiting for the engine'), 'j4x', RED_MS);
  redIf((PLANTS.get('J4') || 0) > 0, `the wiring ran ${PLANTS.get('J4') || 0} time(s)`, j4x.posts === 0 && j4x.waits === 1 && j4x.jobs === 3 && j4x.notes === 3, `J4 RED CONTROL (the park tried before the engine): taken as a waiting copy (${j4x.waits}) and posted ${j4x.posts} times — nothing lost (${j4x.jobs} records, ${j4x.notes} notices), its post is`, j4x);
}

console.log('J5 the engine\'s lock cannot be read at the start — the hold of a start not read yet stands until it is: nothing written, the memory keeps its copy');
{
  const run = async (W, tag, endMs = END_MS) => {
    const dir = dirOf(tag), C = cidOf(33), P = cidOf(31), was = plantJobs(dir); plantOwed(dir, C); plantParked(dir, P); fs.mkdirSync(path.join(dir, LOCK));   // a read of it answers EISDIR
    const r = hubRig(dir, { W, live: [P] });
    await windowTurns(); r.starts(); await windowTurns(); flushed();
    let gone5 = false;   // a frame handed back WHILE the lock is held: its notice put back, the step that lets the memory's copy go asked for
    r.jm.restoreNotifs(C, [noteRow('jb-kept2', T0 + 9, 'a made-up second put-back')]); r.jm.afterNotifsLanded(() => { gone5 = true; }); await windowTurns(); flushed(); await windowTurns();
    const o = { lockHeld: !!r.jm.lockHeldWords(), same: same(dir, was), owed: memoOwes(dir), letGo: gone5, posts: r.posts.length, park: count(dir, PARK), taken: (r.jm.pendingNotifs.get(P) || []).length };
    fs.rmdirSync(path.join(dir, LOCK));
    for (let k = 0; k < 5 && r.jm._lockHold; k++) await r.jm._lockHold.again();   // its own read again, asked now
    await until(() => !memoOwes(dir) && gone5 && count(dir, NOTES) === 4 && r.posts.length > 0 && count(dir, PARK) === 0, endMs); quiet(r.jm); flushed();
    Object.assign(o, { heldAfter: !!r.jm.lockHeldWords(), notes: count(dir, NOTES), jobs: count(dir, JOBS), owedAfter: memoOwes(dir), letGoAfter: gone5, back: r.jm.peekNotifs(C).length, postsAfter: r.posts.filter((p) => p.cid === P).length, parkAfter: count(dir, PARK) });
    r.end(); return o;
  };
  const j5 = await run(JW, 'j5');
  ok(j5.lockHeld && j5.same && j5.owed && !j5.letGo, `J5 WHILE THE LOCK IS HELD: both files untouched, the memory still owes its copy (${j5.owed}); a put-back made meanwhile lets no copy go (${!j5.letGo})`, j5);
  ok(j5.posts === 0 && j5.park === 1 && j5.taken === 0 && j5.postsAfter === 1 && j5.parkAfter === 0, `J5 the park's notice for a live conversation waits for the lift too (${j5.posts} posts, ${j5.park} in the park, ${j5.taken} taken), then is posted once (${j5.postsAfter})`, j5);
  ok(!j5.heldAfter && j5.jobs === 3 && j5.notes === 4 && j5.back === 2 && !j5.owedAfter && j5.letGoAfter, `J5 AT ITS LIFT: ${j5.jobs} records, ${j5.notes} notices on disk, the two put-backs once each (${j5.back}), their copies let go`, j5);
  PLANTS.clear();
  const j5x = await run(wiringOver([['return !!u && (!this.readOnly || u.early === true); }', MARK('J5') + 'return !!u && !this.readOnly; }']], 'a read-only engine waits for nothing'), 'j5x');
  redIf((PLANTS.get('J5') || 0) > 0, `the ask ran ${PLANTS.get('J5') || 0} time(s)`, j5x.lockHeld && j5x.letGo && j5x.same, `J5 RED CONTROL (the release's rule, a read-only engine's landing waits for nothing): the copy is let go (${j5x.letGo}) while the file does not hold the put-back`, j5x);
  PLANTS.clear();
  const j5p = await run(wiringOver([['      if (!(this._unread && this._unread.store && this._unread.store.early)) try { this.d.onInit?.(); }', '      ' + MARK('J5P') + 'try { this.d.onInit?.(); }']], 'the park released by a start that has read nothing'), 'j5p', RED_MS);
  redIf((PLANTS.get('J5P') || 0) > 0, `the start's end ran ${PLANTS.get('J5P') || 0} time(s)`, j5p.lockHeld && j5p.taken === 1 && j5p.postsAfter === 0, `J5 RED CONTROL (the park released by a start that has read nothing): its notice is taken as a waiting copy (${j5p.taken}) and posted ${j5p.postsAfter} times`, j5p);
}

console.log('J6 wakes owed to ENDED conversations at the start — one a job opened and a peer rides goes out before the engine reads; one of a job alone, and one that needs a person\'s permission read, wait for it');
{
  const M = cidOf(35), O = cidOf(31), G = cidOf(36), jobMeta = (id) => ({ jobId: id, jobName: id, wake: 'result' }), peerMeta = { gid: 'g-made-up' };
  const wake = (cid, producers, metas) => ({ id: 'rt-order-w' + cid.slice(-2), cid, text: null, fromName: 'a made-up peer', cardText: null, kind: 'notification', spendReason: 'job-notification', producer: producers[0], producers, key: null, meta: metas[0], metas, senders: [], held: { why: 'ended', reason: 'done' }, charged: null, firstAt: Date.now() - 5000, nextAt: Date.now() - 4000, attempts: [], deliveries: metas.length });
  const RESTARTED = { stopReason: 'dead-socket-at-boot', stoppedAt: T0 - 60e3 }, BY_A_PERSON = { stopReason: 'ended', stoppedAt: T0 - 60e3, endedBy: { kind: 'person', by: 'person' } };
  const run = async (tag, { W = JW, D = DELIVER, red = false } = {}) => {
    const dir = dirOf(tag); plantJobs(dir, { [O]: [noteRow('jb-kept3', T0 + 3, 'a made-up third result')] });
    fs.writeFileSync(path.join(dir, JOBS), JSON.stringify([jobRow('jb-kept1', 'kept one'), jobRow('jb-kept2', 'kept two', { wakesEndedOwner: true, wakeGrantBy: { kind: 'person', by: 'person' } }), jobRow('jb-kept3', 'kept three')]));
    const was = { jobs: raw(dir, JOBS), notes: raw(dir, NOTES) };
    fs.writeFileSync(path.join(dir, PARK), JSON.stringify({ [M]: [wake(M, ['jobs', 'groups'], [jobMeta('jb-kept1'), peerMeta])], [O]: [wake(O, ['jobs'], [jobMeta('jb-kept3')])], [G]: [wake(G, ['jobs', 'groups'], [jobMeta('jb-kept2'), peerMeta])] }));
    const r = hubRig(dir, { W, D, ended: { [M]: RESTARTED, [O]: RESTARTED, [G]: BY_A_PERSON } }), owed = (c) => r.deliver.endedEntries(c).length, n = (list, c) => list.filter((x) => x === c).length;
    await until(() => r.asked.includes(M) && r.judged.includes(G), red ? RED_MS : END_MS); await windowTurns(); flushed();
    const at = () => ({ asked: [M, O, G].map((c) => n(r.asked, c)).join(), judged: [M, O, G].map((c) => n(r.judged, c)).join(), owed: [M, O, G].map(owed).join() });
    const o = { same: same(dir, was), window: at() };
    r.starts(); await until(() => r.asked.includes(O) && r.asked.includes(G) && !owed(O) && !owed(G), red ? RED_MS : END_MS); await windowTurns();
    Object.assign(o, { after: at(), line: ((r.jm.jobs.get('jb-kept1') || {}).notifyLog || []).filter((l) => l && l.lane === 'wake' && /a made-up stop/.test(l.reason || '')).length });
    r.end(); return o;
  };
  const j6 = await run('j6');
  ok(j6.same && j6.window.asked === '1,0,0' && j6.window.owed === '0,1,1', `J6 BEFORE THE ENGINE READS (joined by a peer · a job alone · needs a permission): resumes asked ${j6.window.asked}, still owed ${j6.window.owed}; both files untouched`, j6);
  ok(j6.window.judged === '1,0,1' && j6.after.judged === '1,1,2', `J6 the gate met the one whose permission it could not read once, and again only after the read (${j6.window.judged}, then ${j6.after.judged})`, j6);
  ok(j6.after.asked === '1,1,1' && j6.after.owed === '0,0,0' && j6.line === 1, `J6 AFTER ITS READ: each asked once (${j6.after.asked}), none owed; the first one's end stands in its job's log (${j6.line})`, j6);
  PLANTS.clear();
  const j6x = await run('j6x', { red: true, D: copyOf(DP, [['const ps = producersOf(e); return !ps.length ?', MARK('J6') + 'return notStarted.has(e.producer); const ps = producersOf(e); return !ps.length ?']], 'the first producer alone') });
  redIf((PLANTS.get('J6') || 0) > 0, `the ask ran ${PLANTS.get('J6') || 0} time(s)`, j6x.window.asked === '0,0,0' && j6x.window.owed === '1,1,1', `J6 RED CONTROL (the first producer alone is asked): the peer's wake waits for the jobs engine too (asked ${j6x.window.asked}, owed ${j6x.window.owed})`, j6x);
  PLANTS.clear();
  const j6g = await run('j6g', { red: true, W: wiringOver([['    if (!j && this._unread.store && this._unread.store.early) return', '    ' + MARK('J6G') + 'if (false) return'], ['this.afterRead(() => this._wakeAnswered(cid, id, extra));', '{ ' + MARK('J6L') + 'this._wakeAnswered(cid, id, extra); }']], 'a permission not read is «no», the answer booked at once') });
  redIf((PLANTS.get('J6G') || 0) > 0, `the permission was asked ${PLANTS.get('J6G') || 0} time(s)`, j6g.window.owed === '0,1,0' && j6g.after.asked === '1,1,0', `J6 RED CONTROL (a permission not read taken for «no»): the wake a person allowed is refused for good (owed ${j6g.window.owed}, asked ${j6g.after.asked})`, j6g);
  redIf((PLANTS.get('J6L') || 0) > 0, `the answer was booked ${PLANTS.get('J6L') || 0} time(s)`, j6g.line === 0, `J6 RED CONTROL (the answer booked at once, on an engine with no record): the job's log has no line of it (${j6g.line})`, j6g);
}

console.log('J7 the engine\'s start fails before its read — a door that does not ask whether it is ready says it is down and why, both files untouched');
{
  const run = async (W, tag) => {
    const dir = dirOf(tag), was = plantJobs(dir), r = hubRig(dir, { W }), door = () => (r.jm.tokenHeldAnswer(['jbt', 'made-up'].join('_')) || {}).error || '';
    const o = { before: door(), why: r.jm.heldReason() };
    r.jm._takeLock = () => { throw new Error('a made-up failure of its start'); };   // PLACED: the start ends before it reads
    r.starts(); await windowTurns(); flushed();
    Object.assign(o, { said: door(), whyAfter: r.jm.heldReason(), ready: r.jm.ready, same: same(dir, was) }); r.end(); return o;
  };
  const j7 = await run(JW, 'j7'), AGAIN = /ask again in a moment/, DOWN = /jobs engine down: a made-up failure of its start/;
  ok(AGAIN.test(j7.before) && j7.why === 'its records are not read yet', `J7 before the start: «${j7.before.slice(0, 160)}»`, j7);
  ok(!j7.ready && DOWN.test(j7.said) && !AGAIN.test(j7.said) && DOWN.test(j7.whyAfter) && j7.same, `J7 AFTER A START THAT FAILED: «${j7.said.slice(0, 220)}», the files as they were`, j7);
  PLANTS.clear();
  const j7x = await run(wiringOver([['    if (u && u.early && this.initError) return', '    ' + MARK('J7') + 'if (false) return']], 'the words of a start still under way'), 'j7x');
  redIf((PLANTS.get('J7') || 0) > 0, `the words were asked ${PLANTS.get('J7') || 0} time(s)`, AGAIN.test(j7x.said) && !DOWN.test(j7x.said), `J7 RED CONTROL (the words of a start still under way): «${j7x.said.slice(0, 160)}»`, j7x);
}

report();
