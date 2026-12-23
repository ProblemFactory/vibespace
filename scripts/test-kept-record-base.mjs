#!/usr/bin/env node
// test-kept-record-base — r12547 F5's follow (主开发 r12750 M1): AN APPLY IS LAID OVER A RECORD, NEVER OVER NOTHING. FAST, in process: the
// REAL boot-restore over a scratch data folder, the REAL store writer on a stand-in thread (scripts/fixtures/store-stand-writer.cjs). A
// START reads two kept records of ONE conversation from disk — the order the meta folder's listing hands loadKept is placed by a stand-in
// for that one folder's readdir — and the meeting's winner carries the other's count, a change laid over ITS record. Every leg reads THE
// FILE after every write settled, and memory beside it.
//   R1 road (a): the dead run's record (its facts unread) in the map, the earlier exit record (count 1) read after it — the exit record wins
//      and carries «count not known»: the FILE holds the WHOLE exit record with it; the dead run's file goes once it landed.
//      RED (the tip): a stub of one field over the conversation's file — memory holds the record, the file does not.
//   R2 road (b): two exit records at a start, the EARLIER read first — the newer (the dead run's) arrives and wins: its count 3 carried
//      from the earlier's 2, laid over its own record (the carry's own closure laid twice through keepCopy: memory already holds it) — the
//      FILE holds the whole record; the earlier file goes. RED (the tip): the stub.
//   R3 road (b), the NEWER first: the same FILE (the tip held this order — its winner was already the map's).
//   R4 an apply handed over NOTHING (the meeting's order cut back to the tip's): refused BY NAME at its hand-in — nothing reaches the
//      writer, nothing written (the file as on disk), the earlier record stays (no step rode a refused carry).
//   R5 THE PRODUCER JUDGES THE BASE (the hand-in refusal cut too): a chain with no record under it is refused by name before anything is
//      laid — the module's line, every act's own answer false, nothing written, the queue ends, FINAL for the writer (r12785 (h3): no
//      failure line, no backoff). RED: the producer's judge cut as well — the tip: the stub written.
//   R6 (主开发 r12750 s5, the ⑦ of test-kept-record-acts made red-able) a DROP of a carry's bytes (made by a flush at its bound, not posted)
//      — an act whose failure PRINTS: no «not written yet» for a drop; the bytes made again land. RED: the hook's early return at
//      EDROPPED cut — the line printed.
//   P1 (主开发 r12757 (p1)) THE WRITE-AGAIN ROAD WITH A CHANGE STILL OWED: an end's record withdrawn while its bytes fly (its bound passed)
//      and a move pressed meanwhile — P1a: the move lays over the conversation's PRIOR record (read from disk by its own read): the FILE
//      holds that record with the move's account, never the ended record. P1b (the queue's base taken once at its start, as the tip
//      took it): nothing under the move — refused THERE (its caller false) and the file REMOVED in the same step: the folder holds no
//      record its caller was told was not kept. RED: the rest left to its next make — the withdrawn ended record stays on disk.
//      THE ORDER IS THE SCENE'S, NEVER THE CLOCK'S: the end's bound begins once the move's change stands in the file's queue. With a bound that
//      ran from the end's own ask, a machine whose read of the kept records took longer than it (seen at load 33) withdrew the end first and
//      the move opened a queue of its own over the prior record — another scene, red for its own reason. P1b plants that slow read.
//   R7 (s1) A LANDING IS ITS OWN QUEUE's: the mark's old job lands after its record was consumed, while a NEW queue (an exit record again)
//      stands for the same file — the new queue is left as it stood (no landing recorded for it). RED: the landing taken against
//      whatever queue stands.
//   ⑥ THE CENSUS (moved here from test-kept-record-acts by the fast tier's ten seconds): one writer of a kept record — `kept-copy.write`
//      handed in keepCopy only, no other write of a `.json.stopped` file in src/ or server.js, EIGHT keepCopy calls, each a CHANGE; (s2) the
//      store declares `memory` and boot-restore asks NO owed() of a kept file. REDS: a planted copy; a planted owed() asker.
// Run: node scripts/test-kept-record-base.mjs
import fs from 'node:fs';
import path from 'node:path';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { world } from './lib/store-dropped-world.mjs';
const { require, REPO, MUT, SWm, STAND, T, writers, sleep, waitFor, onDisk, writerOf, inflight, heldLane, removalsHeard, asShared, srcOf, droppedSaid, close } = world('kept-record-base');
const removals = removalsHeard();
const { ok, report } = checker();
const BR_REL = 'src/server/boot-restore.js', BR_SRC = srcOf(BR_REL);
const BR = require(path.join(REPO, BR_REL));
// the product's own lines HEARD (never printed) while an act runs — ONE depth for every act at once (two acts overlap)
const REAL_CONSOLE = { log: console.log, warn: console.warn }; let hush = 0; let heard = [];
const quietly = async (fn) => { if (hush++ === 0) { console.log = (...a) => heard.push(a.map(String).join(' ')); console.warn = (...a) => heard.push(a.map(String).join(' ')); } try { return await fn(); } finally { if (--hush === 0) { console.log = REAL_CONSOLE.log; console.warn = REAL_CONSOLE.warn; } } };
const PART = { at: Date.now() };
const partSaid = (name) => { const now = Date.now(); console.log(`    · ${name} took ${now - PART.at} ms`); PART.at = now; };
const CID = 'b1b2c3d4-0000-4000-8000-0000000000b5', KEY = `antigravity:${CID}`;
const ERR = { error: 'NOT_FOUND (code 404): Requested entity was not found.', code: 3, at: 1 };
const RAN = { type: 'result', subtype: 'success', is_error: false };
const BASE = { backend: 'antigravity', backendSessionId: CID, mode: 'chat', cwd: '/w/proj', host: null, name: 'f5b', createdAt: '2026-12-01T00:00:00.000Z' };
const T0 = Date.parse('2026-12-10T00:00:00.000Z');
const exitRec = (count, at, extra = {}) => ({ ...BASE, status: 'stopped', stoppedAt: at, stopReason: 'exited-after-error', afterError: { error: 'NOT_FOUND', code: '3', count, ...extra } });
const deadRec = (at) => ({ ...BASE, status: 'stopped', stoppedAt: at, stopReason: BR.STOP_DEAD_SOCKET, deadFacts: 'unread' });
/** the REAL boot-restore over a scratch data folder (as test-kept-record-acts' hub) */
const hub = (BRm, d) => {
  const META = path.join(d, 'meta'), BUF = path.join(d, 'buffers'), SOCK = path.join(d, 'sockets');
  for (const x of [META, BUF, SOCK]) fs.mkdirSync(x, { recursive: true });
  const br = BRm.create({ rootDir: d, PORT: 0, BUFFERS_DIR: BUF, META_DIR: META, SOCKETS_DIR: SOCK, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '', activeSessions: new Map(), sessionCounterRef: { value: 0 }, attachToDtach: () => { }, setupSessionPty: () => { },
    readSessionMeta: () => ({}), writeSessionMeta: () => { }, deleteSessionMeta: () => { }, broadcastToSession: () => { }, broadcastActiveSessions: () => { }, refreshWebuiPids: () => { }, sbNoteServerOp: () => { }, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => null, note: () => { } });
  return { br, META };
};
const fileRec = (f) => { try { return JSON.parse(onDisk(f)); } catch { return null; } };
const whole = (r) => !!r && r.stopReason === 'exited-after-error' && r.backendSessionId === CID;
/** A START over two kept records on disk, read in `order` (the meta folder's listing handed to loadKept by a stand-in for THAT folder only),
 *  inside this scene's writer; `before(ctx, h)` runs ahead of the read (a held lane); `slowRemoval`: every removal answered that late (ms).
 *  → the files after every write settled and every removal was answered, and memory */
const start = (BRm, tag, recs, order, { before = null, between = null, slowRemoval = 0 } = {}) => { const ctx = writerOf(SWm, tag); return asShared(ctx.W, () => quietly(async () => {   // the WHOLE scene heard: a refusal is said after the read returns
  heard = []; removals.late(slowRemoval);
  const h = hub(BRm, path.join(ctx.dir, 'hub'));
  const fileOf = (sock) => path.join(h.META, sock + '.json.stopped');
  for (const [sock, rec] of Object.entries(recs)) fs.writeFileSync(fileOf(sock), JSON.stringify(rec));
  const pre = before ? await before(ctx, h, fileOf) : null;
  const real = fs.promises.readdir, META = path.resolve(h.META);
  fs.promises.readdir = function (d, ...a) { return path.resolve(String(d)) === META ? Promise.resolve(order.map((s) => s + '.json.stopped')) : real.call(this, d, ...a); };
  try { await quietly(() => h.br.keptRecordOf(KEY)); } finally { fs.promises.readdir = real; }
  const mid = between ? await between(ctx, h, fileOf, pre) : null;
  const files = order.map(fileOf);
  await waitFor(() => files.every((f) => !ctx.W.pending(f) && !inflight(ctx.W, f)), 5000, 'every write of the two files settled');
  await sleep(80);   // a window: nothing more is written or refused in it
  await removals.ended(); removals.late(0);   // the loser's removal rides the landing's step and is answered in its own time, never the clock's
  const m = ((await h.br.keptRecordOf(KEY)) || {}).meta || null;
  const out = {};
  for (const sock of order) out[sock] = fileRec(fileOf(sock));
  return { files: out, mem: m, heard: heard.slice(), said: ctx.said.slice(), mid, queue: (sock) => h.br.keptQueueOf(fileOf(sock)) };
})); };
const memEq = (r, sock) => !!r.mem && JSON.stringify(r.mem) === JSON.stringify(r.files[sock]);

// THE TIP's ROADS, cut back into copies of the product (each anchor met once)
const MEET_NEW = '    keptStopped.set(k, won);\n    dropLoser(carryAfterError(won, was.meta), sockFile, was.sockFile);\n';
const MEET_TIP = '    dropLoser(carryAfterError(won, was.meta), sockFile, was.sockFile);\n    keptStopped.set(k, won);\n';
const HAND = '  if (!whole && !isKeptRecord(q.base) && !q.changes.some((c) => c.whole)) {';
const JUDGE = '  if (!isKeptRecord(q.base) && !q.changes[0].whole) {';
const cutMeet = (src) => anchored(src, MEET_NEW, MEET_TIP, 'base-meet-tip');
const cutHand = (src) => anchored(src, HAND, '  if (false) {', 'base-hand-cut');
const cutJudge = (src) => anchored(src, JUDGE, '  if (false) {', 'base-judge-cut');
const TIP = MUT.load(BR_REL, cutJudge(cutHand(cutMeet(BR_SRC))), 'base-tip');

// ── R1 · road (a) ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('R1 road (a): the dead run\'s record (facts unread) in the map, the earlier exit record read after it');
const ROAD_A = { 'cw-1-1794000000001': deadRec(T0 + 60000), 'cw-2-1794000000002': exitRec(1, T0) };
const A_ORDER = ['cw-1-1794000000001', 'cw-2-1794000000002'], A_WIN = 'cw-2-1794000000002', A_LOSE = 'cw-1-1794000000001';
{ const r = await start(BR, 'r1', ROAD_A, A_ORDER, { slowRemoval: 160 });   // twice the window: the scene waits for the removal, not for a time
  const f = r.files[A_WIN];
  ok(whole(f) && f.afterError.count === null && f.afterError.unreadAfter === true && r.files[A_LOSE] === null && memEq(r, A_WIN),
    'R1 road (a): the exit record won and carried «count not known» (the dead run\'s facts unread) — the FILE holds the WHOLE exit record with it, the dead run\'s file went once it landed, memory equals the file', { file: f, loser: r.files[A_LOSE] });
  const q = await start(TIP, 'r1-tip', ROAD_A, A_ORDER);
  const g = q.files[A_WIN];
  ok(!!g && !whole(g) && !!g.afterError && g.afterError.unreadAfter === true && !memEq(q, A_WIN),
    'R1 RED (the tip: the carry asked before its winner was the map\'s, the producer judging the result) — a STUB of one field over the conversation\'s file: no conversation, no reason; memory holds the record, the file does not — at the next start it is gone', { file: g, mem: q.mem && q.mem.stopReason }); }

// ── R2 · R3 · road (b), both orders ───────────────────────────────────────────────────────────────────────────────────────────────
partSaid('the part before');
console.log('R2 · R3 road (b): two exit records of one conversation at a start, in both orders');
const ROAD_B = { 'cw-3-1794000000003': exitRec(2, T0), 'cw-4-1794000000004': exitRec(1, T0 + 60000, { dead: true }) };
const B_WIN = 'cw-4-1794000000004', B_LOSE = 'cw-3-1794000000003';
for (const [order, name] of [[[B_LOSE, B_WIN], 'R2 the EARLIER read first (the newer arrives and wins)'], [[B_WIN, B_LOSE], 'R3 the NEWER read first']]) {
  const r = await start(BR, name.slice(0, 2).toLowerCase(), ROAD_B, order);
  const f = r.files[B_WIN];
  ok(whole(f) && f.afterError.count === 3 && f.afterError.carried === true && f.afterError.dead === true && r.files[B_LOSE] === null && memEq(r, B_WIN),
    `${name}: the newer carried the earlier's count — 3 from 2, laid over ITS own record (memory already held it: the carry's closure laid twice equals once) — the FILE holds the whole record, the earlier file went, memory equals the file`, { file: f, loser: r.files[B_LOSE] });
  const q = await start(TIP, name.slice(0, 2).toLowerCase() + '-tip', ROAD_B, order);
  const g = q.files[B_WIN];
  if (order[0] === B_LOSE) ok(!!g && !whole(g) && !!g.afterError && g.afterError.count === 3 && !memEq(q, B_WIN), 'R2 RED (the tip) — the STUB over the newer\'s file (its count alone): the record gone at the next start', { file: g });
  else ok(whole(g) && g.afterError.count === 3, 'R3 …the tip held this order (its winner was already the map\'s when its carry was asked) — the same file', { file: g });
}

// ── R4 · the hand-in refusal ─────────────────────────────────────────────────────────────────────────────────────────────────────
partSaid('the part before');
console.log('R4 an apply handed over nothing: refused by name at its hand-in');
{ const MEET_ONLY = MUT.load(BR_REL, cutMeet(BR_SRC), 'base-meet-only');
  const r = await start(MEET_ONLY, 'r4', ROAD_B, [B_LOSE, B_WIN]);
  const f = r.files[B_WIN], q = r.queue(B_WIN);
  ok(JSON.stringify(f) === JSON.stringify(ROAD_B[B_WIN]) && whole(r.files[B_LOSE]) && r.heard.some((l) => /could not be written \(EKEPTNONE\) — the earlier record stays/.test(l)) && q.owed === 0 && !r.said.some((l) => /kept-copy\.write/.test(l)),
    'R4 the carry handed where NO record stands (the meeting\'s order cut back): REFUSED BY NAME at its hand-in («could not be written (EKEPTNONE)» — by its code, r12757 (p2)) — nothing reached the writer (no line of it), nothing written (the newer\'s file as on disk), the earlier record stays (no step rode the refused carry), no queue kept', { file: f && f.afterError, loser: !!r.files[B_LOSE], heard: r.heard.filter((l) => /could not be written/.test(l)), q }); }

// ── R5 · the producer judges the base ────────────────────────────────────────────────────────────────────────────────────────────
partSaid('the part before');
console.log('R5 the producer judges the base: a chain with no record under it refused before anything is laid');
{ const NO_HAND = MUT.load(BR_REL, cutHand(cutMeet(BR_SRC)), 'base-no-hand');
  const r = await start(NO_HAND, 'r5', ROAD_B, [B_LOSE, B_WIN], { between: async (ctx, h, fileOf) => { await waitFor(() => heard.some((l) => /refused — no record under them \(EKEPTNONE\): nothing written/.test(l)), 5000, 'the producer\'s refusal'); await sleep(30); return { pendingAfter: ctx.W.pending(fileOf(B_WIN)) }; } });
  const f = r.files[B_WIN], q = r.queue(B_WIN);
  ok(JSON.stringify(f) === JSON.stringify(ROAD_B[B_WIN]) && !r.said.some((l) => /kept-copy\.write not written/.test(l)) && r.mid.pendingAfter === false && r.heard.some((l) => /refused — no record under them \(EKEPTNONE\): nothing written/.test(l)) && r.heard.some((l) => /is not written yet \(EKEPTNONE\)/.test(l)) && q.owed === 0,
    'R5 with the hand-in refusal cut as well, the PRODUCER refuses the chain BEFORE anything is laid (no record under it, no whole at its head): the module\'s line names it, the carry\'s owner told once, NOTHING WRITTEN (the newer\'s file as on disk), the queue ENDED — and the refusal is FINAL for the writer (主开发 r12785 (h3)): no failure line, no «retrying» for a queue that is gone, no backoff left for the file', { file: f && f.afterError, said: r.said.filter((l) => /EKEPTNONE/.test(l)).length, heard: r.heard.filter((l) => /EKEPTNONE/.test(l)), q, earlierAfter: !!r.files[B_LOSE] });
  // r12821 T3 (2): its RED — the producer's refusal through the writer's FAILURE road (as at 0a054fd20): «not written … retrying» for a
  // queue that is gone, the file still owed after the refusal (a failure counted; the file's next act would wait a backoff)
  const THROWS = MUT.load(BR_REL, anchored(cutHand(cutMeet(BR_SRC)), JUDGE, "  if (!isKeptRecord(q.base) && !q.changes[0].whole) throw keptNone('no record under the chain and no whole at its head');\n  if (false) {", 'base-h3-throws'), 'base-h3-throws');
  const p = await start(THROWS, 'r5-red', ROAD_B, [B_LOSE, B_WIN], { between: async (ctx, h, fileOf) => { await waitFor(() => ctx.said.some((l) => /kept-copy\.write not written \(EKEPTNONE/.test(l)), 5000, 'the writer\'s failure line'); return { pendingAfter: ctx.W.pending(fileOf(B_WIN)) }; } });
  ok(p.said.some((l) => /kept-copy\.write not written \(EKEPTNONE; attempt 1\) — kept in memory, retrying/.test(l)) && p.mid.pendingAfter === true, 'R5 RED — the refusal through the writer\'s failure road (0a054fd20\'s): «not written (EKEPTNONE) — kept in memory, retrying» for a queue that is gone, the file still owed after it', { said: p.said.filter((l) => /EKEPTNONE/.test(l)), pendingAfter: p.mid.pendingAfter }); }

// ── R6 · a drop of a carry's bytes: an act that PRINTS ───────────────────────────────────────────────────────────────────────────
partSaid('the part before');
console.log('R6 a drop of a carry\'s bytes — an act whose failure prints says nothing for a drop');
const sceneDrop = (BRm, tag) => start(BRm, tag, ROAD_B, [B_WIN, B_LOSE], {
  before: async (ctx) => heldLane(ctx),   // another store's write holds the whole-write lane: the carry's job is not made yet
  between: async (ctx, h, fileOf, L) => {
    await waitFor(() => ctx.W.pending(fileOf(B_WIN)), 3000, 'the carry owed');
    await quietly(async () => { L.drop(fileOf(B_WIN)); await sleep(30); });   // the carry's bytes MADE by a synchronous flush and given up at its bound: DROPPED (F1)
    const dropped = droppedSaid(ctx, 'kept-copy.write');
    await L.release();
    return { dropped };
  } });
{ const r = await sceneDrop(BR, 'r6');
  const f = r.files[B_WIN];
  ok(r.mid.dropped === true && !r.heard.some((l) => /not written yet/.test(l)) && whole(f) && f.afterError.count === 3 && r.files[B_LOSE] === null,
    'R6 the carry\'s bytes made and DROPPED (the writer\'s drop line its witness) — its owner, whose failure PRINTS («not written yet»), said nothing for the drop; the bytes made again landed (count 3), the earlier file went', { dropped: r.mid.dropped, heard: r.heard.filter((l) => /not written/.test(l)), count: f && f.afterError && f.afterError.count });
  const NO_DROP = MUT.load(BR_REL, anchored(BR_SRC, "  if (err && err.code === 'EDROPPED') return;   // r12547 F1 (主开发 r12659 (4))", '  // (cut)', 'base-drop-cut'), 'base-drop-cut');
  const q = await sceneDrop(NO_DROP, 'r6-red');
  ok(q.mid.dropped === true && q.heard.filter((l) => /not written yet \(EDROPPED\)/.test(l)).length === 1, 'R6 RED — the hook\'s early return at EDROPPED cut: the drop is said as a failure («not written yet (EDROPPED)»)', q.heard.filter((l) => /not written/.test(l))); }

// ── P1 · the write-again road with a change still owed ──────────────────────────────────────────────────────────────────────────────
partSaid('the part before');
console.log('P1 the write-again road with a change still owed: an end withdrawn in flight, a move pressed meanwhile');
const BOUND = 150;   // ms
/** a writer whose durable bound is SHORT (an end's bound passes while its bytes are held) — as writerOf's, on its own stand-in thread */
const shortWriter = (tag) => { const dir = path.join(T, tag); fs.mkdirSync(dir, { recursive: true }); const S = STAND.make(path.join(dir, 'ctl')); const said = [];
  const W = SWm.create({ log: { warn: (m) => said.push(String(m)), log() { }, error() { }, info() { } }, workerPath: S.path, durableMs: BOUND, graceMs: 600 }); writers.push(W); return { W, S, dir, said }; };
const sceneWithdrawn = (BRm, tag, { slowRead = 0 } = {}) => { const ctx = shortWriter(tag); return asShared(ctx.W, () => quietly(async () => {
  heard = [];
  const h = hub(BRm, path.join(ctx.dir, 'hub')), sock = 'cw-8-1794000000008', file = path.join(h.META, sock + '.json.stopped'), base = path.basename(file);
  fs.writeFileSync(file, JSON.stringify(exitRec(1, T0)));   // the conversation's record a PRIOR life kept for this socket — on disk, not read yet
  ctx.S.holdUntil(base);
  // the end's wait is asked of the writer when the move asks its own (or ended without one): the end's bound first, the move's right after it, both the writer's real ones
  const asked = ctx.W.durable; let waits = 0, join = null; const joined = new Promise((r) => { join = r; });
  ctx.W.durable = (f, o) => { if (f !== file) return asked(f, o); if (++waits === 1) return joined.then(() => asked(f, o)); join(); return Promise.resolve().then(() => asked(f, o)); };
  const readdir = fs.promises.readdir;   // the move's read of the kept records, `slowRead` ms late
  fs.promises.readdir = async function (d, ...a) { if (path.resolve(String(d)) === path.resolve(h.META)) await sleep(slowRead); return readdir.call(this, d, ...a); };
  const pEnd = h.br.keepEnded(sock, { ...BASE, sockName: sock }, { kind: 'person', actorId: null, name: null });   // an END's record: its bytes held in flight
  await waitFor(() => inflight(ctx.W, file) && ctx.S.applied(base).includes('hold'), 5000, 'the end\'s record in flight');
  const pMove = h.br.followHolder(KEY, 'acct-p1').finally(() => { fs.promises.readdir = readdir; join(); });   // the move pressed while the end's record flies (its read of the kept records finds the prior one)
  const ended = await pEnd;   // the end's bound passed: «kept nothing» — its change WITHDRAWN while its bytes fly
  const moved = await pMove;
  ctx.S.unhold(base);
  await waitFor(() => !ctx.W.pending(file) && !inflight(ctx.W, file), 5000, 'every write of the file settled');
  await sleep(80); await removals.ended();
  const m = ((await h.br.keptRecordOf(KEY)) || {}).meta || null, f = fileRec(file);
  return { ended: ended === null, waits, moved, present: fs.existsSync(file), stopReason: f && f.stopReason, account: (f && f.accountId) || null, memAccount: (m && m.accountId) || null, refused: heard.filter((l) => /EKEPTNONE/.test(l)).length };
})); };
{ const r = await sceneWithdrawn(BR, 'p1a');
  ok(r.ended && r.waits === 2 && r.present && r.stopReason === 'exited-after-error' && r.account === 'acct-p1' && r.memAccount === 'acct-p1',
    'P1a an END\'s record withdrawn while its bytes flew (its bound passed: «kept nothing») and a move pressed meanwhile: the move laid over the conversation\'s PRIOR record (a record stood under it) — the FILE holds that record with the move\'s account, never the ended record; memory the same', r);
  const ONCE = (src) => anchored(anchored(src, '  if (!q) { q = { base: null, changes: [], made: 0, rec: null }; keptOwed.set(file, q); }\n', '  if (!q) { const e0 = keptEntryOf(file); q = { base: keptOnDisk.has(file) ? keptOnDisk.get(file) : e0 ? e0.meta : null, changes: [], made: 0, rec: null }; keptOwed.set(file, q); }\n', 'base-once-start'),
    '  if (!isKeptRecord(q.base)) { const landed = keptOnDisk.get(file), e = keptEntryOf(file); q.base = isKeptRecord(landed) ? landed : e && isKeptRecord(e.meta) ? e.meta : null; }\n', '', 'base-once-refresh');
  const B_ONCE = MUT.load(BR_REL, ONCE(BR_SRC), 'base-once');
  const q = await sceneWithdrawn(B_ONCE, 'p1b', { slowRead: 2 * BOUND });
  ok(q.ended && q.waits === 2 && q.moved === false && q.present === false && q.refused >= 1,
    'P1b (the move\'s read twice as long as the end\'s bound) the queue\'s base taken ONCE at its start (as the tip took it): nothing stood under the move — refused THERE by name (its caller heard false) and the file REMOVED in the same step: the folder holds no record its caller was told was not kept', q);
  const B_REST = MUT.load(BR_REL, anchored(ONCE(BR_SRC), '        if (!isKeptRecord(q.base)) { const w = q.changes.findIndex((x) => x.whole); for (const x of (w < 0 ? q.changes.splice(0) : q.changes.splice(0, w))) { keptRefuse(x); refused++; } }\n', '', 'base-rest-cut'), 'base-rest-cut');
  const p = await sceneWithdrawn(B_REST, 'p1b-red');
  ok(p.ended && p.waits === 2 && p.present === true && p.stopReason === 'ended', 'P1b RED — the rest left to its next make (47d0c2ed4\'s road): refused there, the queue ends — and the WITHDRAWN ended record stays on disk for the next start to read', p); }

// ── R7 · a landing is its own queue's ─────────────────────────────────────────────────────────────────────────────────────────────
partSaid('the part before');
console.log('R7 a landing is its own queue\'s: an old job lands while a new queue stands for the same file');
const sceneOwn = (BRm, tag) => { const ctx = writerOf(SWm, tag); return asShared(ctx.W, () => quietly(async () => {
  heard = [];
  const h = hub(BRm, path.join(ctx.dir, 'hub')), sock = 'cw-7-1794000000007';
  const s = { backend: 'antigravity', backendSessionId: CID, mode: 'chat', cwd: '/w/proj', host: null, name: 'f5b', sockName: sock };
  const file = path.join(h.META, sock + '.json.stopped'), base = path.basename(file);
  await quietly(() => h.br.keepExitedAfterError(sock, s, 'sess-b7', ERR));   // the seed lands on THIS scene's writer
  ctx.S.holdSeq(base, [400, 900]);   // the mark's job held 0.4 s, the next job of the file 0.9 s
  const pMark = quietly(() => h.br.markAfterErrorStart(KEY, true));
  await waitFor(() => inflight(ctx.W, file) && ctx.S.applied(base).includes('hold'), 5000, 'the mark\'s write held');
  const consumed = await quietly(() => h.br.consumeKeptOf({ backend: 'antigravity', backendSessionId: CID }, RAN));   // the record leaves (its maps emptied, the writer's forget)
  const pAgain = quietly(() => h.br.keepExitedAfterError(sock, s, 'sess-b7b', ERR));   // a NEW queue for the same file
  await waitFor(() => ctx.S.applied(base).filter((x) => x === 'hold').length >= 2, 5000, 'the old job landed and the new one reached the thread');
  const atNew = h.br.keptQueueOf(file);
  await Promise.all([pMark.catch(() => null), pAgain.catch(() => null)]);
  await sleep(30);
  return { consumed: consumed === sock, atNew, after: fileRec(file) };
})); };
{ const r = await sceneOwn(BR, 'r7');
  ok(r.consumed && r.atNew.owed === 1 && r.atNew.landed === false && whole(r.after) && !(r.after.afterError && r.after.afterError.startedAt),
    'R7 the mark\'s OLD job landed after its record was consumed, while a NEW queue (an exit record again) stood for the same file: the landing was the old queue\'s and IGNORED — the new queue as it stood (one change owed, no landing recorded for it); its own record then landed (no mark)', r);
  const NO_TOKEN = MUT.load(BR_REL, anchored(BR_SRC, '  const q = keptMaking.get(file); keptMaking.delete(file);\n  if (!q || keptOwed.get(file) !== q) return;\n', '  keptMaking.delete(file); const q = keptOwed.get(file);\n  if (!q) return;\n', 'base-token-cut'), 'base-token-cut');
  const q = await sceneOwn(NO_TOKEN, 'r7-red');
  ok(q.consumed && q.atNew.landed === true, 'R7 RED — the landing taken against whatever queue stands: the OLD job\'s landing recorded for the NEW queue (its base set to nothing, a landing it never made)', q.atNew); }

// ── ⑥ THE CENSUS ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
partSaid('the part before');
console.log('⑥ the census: one writer of a kept record, every act a change, no owed() of a kept file');
const listJs = (dir, out = []) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { if (e.name === 'node_modules' || e.name.startsWith('.')) continue; const f = path.join(dir, e.name); if (e.isDirectory()) listJs(f, out); else if (/\.c?js$/.test(e.name)) out.push(f); } return out; };
const acorn = require('acorn');
const keptCensus = (texts) => {
  const bad = [];
  for (const [rel, src] of texts) {
    const sites = (src.match(/name: 'kept-copy\.write'/g) || []).length;
    if (sites && (rel !== BR_REL || sites !== 1)) bad.push(`${rel}: ${sites} hand-off(s) of kept-copy.write (one, in keepCopy, meant)`);
    src.split('\n').forEach((l, i) => { if (/\b(?:writeFile|writeFileSync|rename|renameSync|copyFile|copyFileSync|appendFile|appendFileSync)\(/.test(l) && /\.json\.stopped|\.stopped['`"]/.test(l)) bad.push(`${rel}:${i + 1}: a write of a kept record outside keepCopy — «${l.trim().slice(0, 100)}»`); });
    // r12750 s2: NO owed() door is asked of a kept file (its producer records what its bytes in flight hold) — boot-restore asks none, and
    // no other file asks one of a `.json.stopped` path
    src.split('\n').forEach((l, i) => { if (/\.owed\(/.test(l) && (rel === BR_REL || /\.json\.stopped|keptFile\(/.test(l))) bad.push(`${rel}:${i + 1}: an owed() asked of a kept file — «${l.trim().slice(0, 100)}»`); });
  }
  const br = texts.get(BR_REL) || '';
  if (!/name: 'kept-copy\.write', debounceMs: 0, rank: 0, memory: true,/.test(br)) bad.push(`${BR_REL}: kept-copy.write does not declare memory (its producer keeps what its bytes hold)`);
  let ast = null; try { ast = acorn.parse(br, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true, allowHashBang: true }); } catch { bad.push(`${BR_REL}: does not parse`); }
  const decl = new Map(); const calls = [];
  const walk = (n) => { if (!n || typeof n.type !== 'string') return; if (n.type === 'VariableDeclarator' && n.id && n.id.type === 'Identifier') decl.set(n.id.name, n.init); if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === 'keepCopy') calls.push(n); for (const k in n) { const v = n[k]; if (k === 'type') continue; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v); } };
  if (ast) walk(ast);
  const isChange = (a) => !!a && a.type === 'ObjectExpression' && a.properties.some((p) => p.key && (p.key.name === 'whole' || p.key.name === 'apply'));
  for (const c of calls) { const a = c.arguments[1]; const ok2 = isChange(a) || (a && a.type === 'Identifier' && isChange(decl.get(a.name))); if (!ok2) bad.push(`${BR_REL}:${br.slice(0, c.start).split('\n').length}: keepCopy handed «${br.slice(a ? a.start : c.start, a ? a.end : c.end).slice(0, 60)}» — not a change ({ apply } / { whole })`); }
  return { bad, calls: calls.length };
};
const TEXTS = new Map([...listJs(path.join(REPO, 'src')), path.join(REPO, 'server.js')].filter((f) => fs.existsSync(f)).map((f) => [path.relative(REPO, f), fs.readFileSync(f, 'utf8')]));
{ const r = keptCensus(TEXTS);
  ok(r.bad.length === 0 && r.calls === 8, `⑥ ONE WRITER of a kept record: kept-copy.write handed in keepCopy only (it declares memory), no other write of a .json.stopped file in src/ or server.js, no owed() asked of a kept file, and every one of the ${r.calls} keepCopy calls (EIGHT pinned) hands a CHANGE`, r.bad);
  const planted = new Map(TEXTS); planted.set(BR_REL, anchored(BR_SRC, 'keepCopy(file, { apply: (m) => ({ ...m, accountId: acct }) }', 'keepCopy(file, next', 'base-census-plant'));
  const p = keptCensus(planted);
  ok(p.bad.some((b) => /not a change/.test(b)), '⑥ RED (planted in a copy\'s text): a keepCopy handed a COPY of the record (the move\'s next) is red by name', p.bad);
  const asker = new Map(TEXTS); asker.set(BR_REL, anchored(BR_SRC, '  if (!q || !q.changes.length) return null;\n  keptMaking.set(file, q);', '  if (!q || !q.changes.length) return null;\n  void storeWriter().owed(file);\n  keptMaking.set(file, q);', 'base-census-owed'));
  const a = keptCensus(asker);
  ok(a.bad.some((b) => /an owed\(\) asked of a kept file/.test(b)), '⑥ RED (r12750 s2, planted): a NEW asker of the owed() door on a kept file is red by name', a.bad); }

partSaid('⑥');
close(ok, { minCopies: 8 });
report();
