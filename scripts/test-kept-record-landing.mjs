#!/usr/bin/env node
// test-kept-record-landing — r12547 F5's smalls (主开发 r12785): A CHANGE IS ANSWERED BY ITS OWN LANDING. FAST, in process: the REAL
// boot-restore over a scratch data folder, the REAL store writer on a stand-in thread (scripts/fixtures/store-stand-writer.cjs) whose
// write of the kept file is HELD by a fact the leg places — never a clock. Every leg reads THE FILE after every write settled.
//   H1 (h1, THE MONEY LAW) a start mark asked while a NEWER exit record of the same conversation is being written, its bytes not landed
//      when that record lands and wins the meeting — its own record REMOVED as the LOSER (nothing to carry): the mark's caller hears FALSE by name (EKEPTGONE: a resume forgone, said) — never a
//      start permitted while no disk holds its mark; the loser's file gone, the winner's file holds no mark. RED: the removal without the
//      refusal — the forget answers the mark's caller TRUE (the release's own road had this hole: its whole-copy mark met the same forget).
//   T1 (r12821) a step riding a change refused because its RECORD WAS REMOVED still RUNS: at a start a meeting's newer winner carries the
//      earlier record's count (its carry held), and the winner is CONSUMED before the carry lands — the carry refused, its step (the
//      LOSER's removal) runs as at the base: the loser's file is gone (never read back with its old count and account). RED: the step
//      skipped for every refused change.
//   L3 (r12821 T3) the landed mark, THEN the removal: the mark's caller heard true; the winner records the run the mark permitted —
//      its count the loser's plus one. (No red: no line of this unit decides it — named NOT PROVEN in the line.)
//   H7 (h7) a change handed while EARLIER bytes fly is answered only at the landing that HOLDS it: the move's caller is not answered at the
//      mark's landing, then hears true at its own; the FILE holds both. RED: a hand-in that does not ask a new write while bytes fly — the
//      move's caller hears TRUE at the mark's landing, and the FILE never holds the move.
// Run: node scripts/test-kept-record-landing.mjs
import fs from 'node:fs';
import path from 'node:path';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { world } from './lib/store-dropped-world.mjs';
const { require, REPO, MUT, SWm, sleep, waitFor, onDisk, writerOf, inflight, removalsHeard, asShared, srcOf, close } = world('kept-record-landing');
const removals = removalsHeard();
const RAN = { type: 'result', subtype: 'success', is_error: false };
const { ok, report } = checker();
const BR_REL = 'src/server/boot-restore.js', BR_SRC = srcOf(BR_REL);
const BR = require(path.join(REPO, BR_REL));
// the product's own lines HEARD while a scene runs — ONE depth for every act at once
const REAL_CONSOLE = { log: console.log, warn: console.warn }; let hush = 0; let heard = [];
const quietly = async (fn) => { if (hush++ === 0) { console.log = (...a) => heard.push(a.map(String).join(' ')); console.warn = (...a) => heard.push(a.map(String).join(' ')); } try { return await fn(); } finally { if (--hush === 0) { console.log = REAL_CONSOLE.log; console.warn = REAL_CONSOLE.warn; } } };
const CID = 'c1c2c3d4-0000-4000-8000-0000000000c7', KEY = `antigravity:${CID}`;
const ERR = { error: 'NOT_FOUND (code 404): Requested entity was not found.', code: 3, at: 1 };
const hub = (BRm, d) => {
  const META = path.join(d, 'meta'), BUF = path.join(d, 'buffers'), SOCK = path.join(d, 'sockets');
  for (const x of [META, BUF, SOCK]) fs.mkdirSync(x, { recursive: true });
  const br = BRm.create({ rootDir: d, PORT: 0, BUFFERS_DIR: BUF, META_DIR: META, SOCKETS_DIR: SOCK, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '', activeSessions: new Map(), sessionCounterRef: { value: 0 }, attachToDtach: () => { }, setupSessionPty: () => { },
    readSessionMeta: () => ({}), writeSessionMeta: () => { }, deleteSessionMeta: () => { }, broadcastToSession: () => { }, broadcastActiveSessions: () => { }, refreshWebuiPids: () => { }, sbNoteServerOp: () => { }, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => null, note: () => { } });
  return { br, META };
};
const sessionOf = (n) => ({ backend: 'antigravity', backendSessionId: CID, mode: 'chat', cwd: '/w/proj', host: null, name: 'f5l', sockName: `cw-${n}-1794100000000` });
const fileRec = (f) => { try { return JSON.parse(onDisk(f)); } catch { return null; } };
const marked = (r) => !!(r && r.afterError && r.afterError.startedAt);
/** a hub over this scene's writer, the conversation's exit record LANDED (the seed on THIS scene's writer) */
const seeded = async (BRm, ctx, n) => { const h = hub(BRm, path.join(ctx.dir, 'hub')), s = sessionOf(n), file = path.join(h.META, s.sockName + '.json.stopped');
  await quietly(() => h.br.keepExitedAfterError(s.sockName, s, `sess-l${n}`, ERR));
  return { h, s, file, base: path.basename(file) }; };

// ── H1 · the money law ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('H1 a start mark not landed when its record is removed as the LOSER of a meeting: refused by name, never a start on no disk');
const sceneLoser = (BRm, tag) => { const ctx = writerOf(SWm, tag); return asShared(ctx.W, () => quietly(async () => {
  heard = [];
  const A = await seeded(BRm, ctx, 1);
  const B = sessionOf(2), fileB = path.join(A.h.META, B.sockName + '.json.stopped');
  ctx.S.holdUntil(path.basename(fileB)); ctx.S.holdUntil(A.base);   // the winner's write, and then the mark's, held on the thread
  const pB = A.h.br.keepExitedAfterError(B.sockName, B, 'sess-l2', ERR);   // a NEWER exit record of the same conversation: its write flies
  await waitFor(() => inflight(ctx.W, fileB), 5000, 'the newer record\'s write in flight');
  const pMark = A.h.br.markAfterErrorStart(KEY, true);   // the wake's start mark on the record memory holds (the older) — queued behind it
  await waitFor(() => ctx.W.pending(A.file), 3000, 'the mark owed');
  ctx.S.unhold(path.basename(fileB));   // the newer lands: the meeting — it wins, the older record is REMOVED (nothing to carry) while the mark has not landed
  await pB;
  await sleep(40);
  ctx.S.unhold(A.base);
  const markHeard = await pMark;
  await waitFor(() => !ctx.W.pending(A.file) && !inflight(ctx.W, A.file), 5000, 'the old file settled');
  await sleep(80); await removals.ended();
  return { markHeard, loser: fs.existsSync(A.file), winner: fileRec(fileB), said: heard.filter((l) => /start mark could not be written \(EKEPTGONE\)/.test(l)).length };
})); };
{ const r = await sceneLoser(BR, 'h1');
  ok(r.markHeard === false && r.said === 1 && r.loser === false && !!r.winner && !marked(r.winner),
    'H1 the start mark had not landed when its record was REMOVED as the loser of a meeting: its caller heard EXACTLY FALSE (主开发 r12822: a mark answers true or false, never a word), said by name (EKEPTGONE — a resume forgone; the line says its record was removed meanwhile) — never a start permitted while no disk holds the mark; the loser\'s file gone, the winner\'s holds no mark', { markHeard: r.markHeard, said: r.said, loser: r.loser, winnerMarked: marked(r.winner) });
  const NOREFUSE = MUT.load(BR_REL, anchored(BR_SRC, "  const q = keptOwed.get(file); if (q) for (const c of q.changes) if (!c.whole) keptRefuse(c, 'EKEPTGONE');\n", '', 'landing-norefuse'), 'landing-norefuse');
  const q = await sceneLoser(NOREFUSE, 'h1-red');
  ok(q.markHeard === true && q.loser === false && !marked(q.winner), 'H1 RED — the removal without the refusal (the release\'s own road: its whole-copy mark met the same forget): the mark\'s caller heard TRUE while NO disk holds the mark — a start permitted on nothing', q); }

// ── T1 · a removed record's refused carry: its step still runs ─────────────────────────────────────────────────────────────────
console.log('T1 a carry refused because its winner was removed: its step (the loser\'s removal) still runs');
const BASE = { backend: 'antigravity', backendSessionId: CID, mode: 'chat', cwd: '/w/proj', host: null, name: 'f5l', createdAt: '2026-12-01T00:00:00.000Z' };
const T0 = Date.parse('2026-12-10T00:00:00.000Z');
const exitRec = (count, at, extra = {}) => ({ ...BASE, status: 'stopped', stoppedAt: at, stopReason: 'exited-after-error', afterError: { error: 'NOT_FOUND', code: '3', count, ...extra } });
const EARLY = 'cw-3-1794100000003', NEWER = 'cw-4-1794100000004';
const sceneCarryGone = (BRm, tag) => { const ctx = writerOf(SWm, tag); return asShared(ctx.W, () => quietly(async () => {
  heard = [];
  const h = hub(BRm, path.join(ctx.dir, 'hub')), fileOf = (s) => path.join(h.META, s + '.json.stopped');
  fs.writeFileSync(fileOf(EARLY), JSON.stringify(exitRec(2, T0))); fs.writeFileSync(fileOf(NEWER), JSON.stringify(exitRec(1, T0 + 60000, { dead: true })));
  ctx.S.holdUntil(path.basename(fileOf(NEWER)));   // the winner's carried copy held on the thread
  const real = fs.promises.readdir, META = path.resolve(h.META);
  fs.promises.readdir = function (d, ...a) { return path.resolve(String(d)) === META ? Promise.resolve([EARLY, NEWER].map((s) => s + '.json.stopped')) : real.call(this, d, ...a); };
  try { await h.br.keptRecordOf(KEY); } finally { fs.promises.readdir = real; }   // a START: the earlier read first, the newer arrives and wins, carrying 3
  await waitFor(() => inflight(ctx.W, fileOf(NEWER)), 5000, 'the carry in flight');
  const consumed = await h.br.consumeKeptOf({ backend: 'antigravity', backendSessionId: CID }, RAN);   // a turn that ended well consumes the WINNER before its carry lands
  ctx.S.unhold(path.basename(fileOf(NEWER)));
  await waitFor(() => !ctx.W.pending(fileOf(NEWER)) && !inflight(ctx.W, fileOf(NEWER)), 5000, 'the winner\'s file settled');
  await sleep(120); await removals.ended();
  return { consumed: consumed === NEWER, loser: fs.existsSync(fileOf(EARLY)), winner: fs.existsSync(fileOf(NEWER)) };
})); };
{ const r = await sceneCarryGone(BR, 't1');
  ok(r.consumed && r.loser === false && r.winner === false,
    'T1 the winner of a meeting was CONSUMED before its carry landed: the carry refused (its record removed) and its STEP RAN, as at the base — the loser\'s file is gone (never read back at the next start with its old count and account); the winner\'s gone with its owner', r);
  const SKIP = MUT.load(BR_REL, anchored(BR_SRC, '() => (c.refused && !c.gone ? undefined : step())', '() => (c.refused ? undefined : step())', 'landing-skip'), 'landing-skip');
  const q = await sceneCarryGone(SKIP, 't1-red');
  ok(q.consumed && q.loser === true, 'T1 RED — the step skipped for every refused change: the LOSER\'s file stays, in no map of this life — the next start reads it back with its old count and its old account', q); }

// ── L3 · the landed mark, then the removal ───────────────────────────────────────────────────────────────────────────────────────
console.log('L3 the landed mark then the removal: the winner\'s count is the loser\'s plus one');
{ const ctx = writerOf(SWm, 'l3'); const r = await asShared(ctx.W, () => quietly(async () => {
    heard = [];
    const A = await seeded(BR, ctx, 5);
    const markHeard = await A.h.br.markAfterErrorStart(KEY, true);   // the mark LANDS
    const B = sessionOf(6), fileB = path.join(A.h.META, B.sockName + '.json.stopped');
    await A.h.br.keepExitedAfterError(B.sockName, B, 'sess-l6', ERR);   // then a newer exit record wins the meeting; the older record is removed
    await waitFor(() => [A.file, fileB].every((f) => !ctx.W.pending(f) && !inflight(ctx.W, f)), 5000, 'every write of the two files settled');
    await sleep(80); await removals.ended();
    const w = fileRec(fileB);
    return { markHeard, loser: fs.existsSync(A.file), count: w && w.afterError ? w.afterError.count : null };
  }));
  ok(r.markHeard === true && r.loser === false && r.count === 2, 'L3 the mark LANDED, then its record was removed as the loser: its caller heard true, and the winner records the run the mark permitted — its count the loser\'s (1) plus one', r); }

// ── H7 · a change is answered only at the landing that holds it ──────────────────────────────────────────────────────────────────
console.log('H7 a change handed while earlier bytes fly is answered only at its own landing');
const sceneOwnLanding = (BRm, tag) => { const ctx = writerOf(SWm, tag); return asShared(ctx.W, () => quietly(async () => {
  heard = [];
  const A = await seeded(BRm, ctx, 7);
  ctx.S.holdSeq(A.base, [250, 400]);   // the mark's bytes held 0.25 s, the next write of the file 0.4 s
  const pMark = A.h.br.markAfterErrorStart(KEY, true);
  await waitFor(() => inflight(ctx.W, A.file) && ctx.S.applied(A.base).includes('hold'), 5000, 'the mark\'s write held');
  let moveHeard = null; const pMove = A.h.br.followHolder(KEY, 'acct-h7').then((v) => { moveHeard = v; return v; });   // handed while the mark's bytes fly
  const markHeard = await pMark;   // the mark's own landing
  await sleep(40);
  const atMarkLanding = moveHeard;   // the move must NOT be answered by bytes that do not hold it
  const moveEnd = await Promise.race([pMove, sleep(3000).then(() => 'unanswered')]);
  await waitFor(() => !ctx.W.pending(A.file) && !inflight(ctx.W, A.file), 3000, 'the file settled');
  const f = fileRec(A.file);
  return { markHeard, atMarkLanding, moveEnd, marked: marked(f), account: (f && f.accountId) || null };
})); };
{ const r = await sceneOwnLanding(BR, 'h7');
  ok(r.markHeard === true && r.atMarkLanding === null && r.moveEnd === true && r.marked && r.account === 'acct-h7',
    'H7 the move handed while the mark\'s bytes flew was NOT answered at the mark\'s landing (bytes that do not hold it), then heard TRUE at its own; the FILE holds the mark AND the account', r);
  const NODIRTY = MUT.load(BR_REL, anchored(BR_SRC, "  W.dirty(file, { name: 'kept-copy.write',", "  if (!q.made) W.dirty(file, { name: 'kept-copy.write',", 'landing-nodirty'), 'landing-nodirty');
  const q = await sceneOwnLanding(NODIRTY, 'h7-red');
  ok(q.atMarkLanding === true && q.account === null, 'H7 RED — a hand-in that asks no new write while bytes fly: the move\'s caller heard TRUE at the MARK\'s landing, and the FILE never holds the move', q); }

close(ok, { minCopies: 3 });
report();
