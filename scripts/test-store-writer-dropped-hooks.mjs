#!/usr/bin/env node
// test-store-writer-dropped-hooks — r12547 F1 (主开发 r12585 / r12594 / r12596 / r12608): THE STORES' HOOKS read EDROPPED as OWED AGAIN
// only. FAST, in process: each module's own write DROPPED BY THE REAL STORE WRITER on a stand-in thread (not placed at the hook) —
// another store's write HELD on the lane, the module's write asked, a synchronous flush makes it and gives up at its bound (NOT POSTED),
// the writer's own journal line its witness; the lane freed, the writer makes the bytes again and they land, read in the FILE.
//   B1 the status map · B2 the For-you list (no failure counted, no gauge line) · B3 store-hold (its producer answers the value NOW at the
//   next ask; no owed rung — r12596 (1)) · B4 kept-seed (the state «not kept» by its conversation, the index never broken) · B5 the decision
//   journal (a line never posted owed again, the offsets KNOWN) · B6 the jobs spill's trim dropped AFTER it landed (posted): let go, not
//   known trimmed, never «could not be trimmed» (r12716 (3)). RED each: the module with its EDROPPED line taken away (anchored).
// The writer's roads and the census: test-store-writer-dropped; the server doors: test-store-writer-dropped-doors.
// Run: node scripts/test-store-writer-dropped-hooks.mjs
import fs from 'node:fs';
import path from 'node:path';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { world } from './lib/store-dropped-world.mjs';
const { require, REPO, MUT, SWm, STAND, T, sleep, waitFor, onDisk, writers, writerOf, inflight, kindOne, heldLane, asShared, srcOf, droppedSaid, cutLine, close } = world('store-dropped-hooks');
const { ok, report } = checker();
const PART = { at: Date.now() };
const partSaid = (name) => { const now = Date.now(); console.log(`    · ${name} took ${now - PART.at} ms`); PART.at = now; };

console.log('B1 the status map (src/session-status.js): a drop is owed again — no failure counted, no gauge line');
const SSM = require(path.join(REPO, 'src/session-status.js'));
const sceneStatus = (SSmod, tag) => { const ctx = writerOf(SWm, tag); const { W, dir } = ctx; return asShared(W, async () => {
  const L = await heldLane(ctx, { answers: true });   // session-status.write answers at once (the writer's ANSWERING): the answer lane
  const errs = []; const M = new SSmod.SessionStatusManager({ dataDir: dir, onChange() { }, onWriteError: (e, f, info) => errs.push({ code: (e && e.code) || null, failures: info && info.failures }) });
  M.setByAgent('conv-b1', { state: 'working', reason: 'the drop leg' });
  await waitFor(() => W.pending(M._file), 3000, 'the status map owed');
  L.drop(M._file);
  const at = { dropped: droppedSaid(ctx, 'session-status.write'), failures: M._writeFailures, errs: errs.slice(), dirty: M._dirty, pending: W.pending(M._file), onDisk: onDisk(M._file) !== null };
  await L.release();
  const landed = await W.durable(M._file, { timeoutMs: 3000 });
  let state = null; try { state = JSON.parse(onDisk(M._file)).statuses['conv-b1'].state; } catch { }
  return { at, after: { landed, state, failures: M._writeFailures, errs: errs.slice() } };
}); };
{ const r = await sceneStatus(SSM, 'b1');
  ok(r.at.dropped === true && r.at.failures === 0 && r.at.errs.length === 0 && r.at.dirty === true && r.at.pending === true && r.at.onDisk === false && r.after.landed === true && r.after.state === 'working' && r.after.failures === 0 && r.after.errs.length === 0,
    'B1 the status map\'s write DROPPED: owed again (dirty), no failure counted, nothing told to the gauge; the lane freed, the whole map is made again and lands (its status on disk)', r);
  const RED = cutLine('src/session-status.js', "        if (e && e.code === 'EDROPPED') return;   // r12547 F1: dropped by the writer, not failed — owed again (the next write makes the whole map from memory); no failure counted, no gauge line\n", 'b1-red');
  const q = await sceneStatus(RED, 'b1r');
  ok(q.at.dropped === true && q.at.failures === 1 && q.at.errs.length === 1 && q.at.errs[0].code === 'EDROPPED', 'B1 RED — without its EDROPPED line the drop is COUNTED a failure and told to the gauge (a «write failed» the storage never had)', q.at); }

console.log('B2 the For-you list (src/user-todos.js): a drop is owed again — no failure counted, no gauge line');
const UTD = require(path.join(REPO, 'src/user-todos.js'));
const sceneTodos = async (UTmod, tag) => { const ctx = writerOf(SWm, tag); const { W, dir } = ctx;
  const L = await heldLane(ctx, { answers: true });   // user-todos.write answers at once (the writer's ANSWERING): the answer lane
  const errs = []; const M = new UTmod.UserTodoManager({ dataDir: dir, onChange() { }, writer: W, expirySweepMs: 0, onWriteError: (e, f, info) => errs.push({ code: (e && e.code) || null, failures: info && info.failures }) });
  M.add('conv-b2', { text: 'the drop leg', origin: 'agent' });
  await waitFor(() => W.pending(M._file), 3000, 'the list owed');
  L.drop(M._file);
  const at = { dropped: droppedSaid(ctx, 'user-todos.write'), failures: M._writeFailures, errs: errs.slice(), dirty: M._dirty, pending: W.pending(M._file), onDisk: onDisk(M._file) !== null };
  await L.release();
  const landed = await W.durable(M._file, { timeoutMs: 3000 });
  let texts = []; try { texts = JSON.parse(onDisk(M._file)).items.map((i) => i.text); } catch { }
  try { M.stop?.(); } catch { } if (M._keepAlive) { clearInterval(M._keepAlive); M._keepAlive = null; }
  return { at, after: { landed, texts, failures: M._writeFailures, errs: errs.slice() } };
};
{ const r = await sceneTodos(UTD, 'b2');
  ok(r.at.dropped === true && r.at.failures === 0 && r.at.errs.length === 0 && r.at.dirty === true && r.at.pending === true && r.at.onDisk === false && r.after.landed === true && r.after.texts.includes('the drop leg') && r.after.failures === 0 && r.after.errs.length === 0,
    'B2 the list\'s write DROPPED: owed again (dirty), no failure counted, nothing told to the gauge; the lane freed, the whole list is made again and lands (its item on disk)', r);
  const RED = cutLine('src/user-todos.js', "        if (e && e.code === 'EDROPPED') return;   // r12547 F1: the writer DROPPED the made write (not failed): owed again — the next write makes the whole list from memory; no failure counted, no gauge line\n", 'b2-red');
  const q = await sceneTodos(RED, 'b2r');
  ok(q.at.dropped === true && q.at.failures === 1 && q.at.errs.length === 1 && q.at.errs[0].code === 'EDROPPED', 'B2 RED — without its EDROPPED line the drop is COUNTED a failure and told to the gauge', q.at); }

console.log('B3 store-hold (src/store-hold.js): its producer answers the store\'s value NOW at the next ask after a drop; no owed rung, no notice');
const HOLDm = require(path.join(REPO, 'src/store-hold.js'));
const sceneHold = async (Hmod, tag) => { const ctx = writerOf(SWm, tag); const { W, dir } = ctx;
  const file = path.join(dir, 'held-value.json'); fs.writeFileSync(file, JSON.stringify({ v: 0 }));
  const warns = [], unsaved = [], told = [];
  const H = Hmod.create({ file, writer: W, log: { warn: (m) => warns.push(String(m)), log() { }, error() { } }, onUnsaved: (x) => unsaved.push(x), onLanded: (v) => told.push(v && v.v) });
  H.readAtStart();
  const L = await heldLane(ctx);
  H.owe({ v: 1 }, { name: 'held-value.write', bytes: (v) => JSON.stringify(v) });
  L.drop(file);
  const at = { dropped: droppedSaid(ctx, 'held-value.write'), owed: H.owed(), warns: warns.filter((w) => /could not be written/.test(w)), unsaved: unsaved.length, inFlight: H.inFlight() && H.inFlight().v, disk: onDisk(file) };
  H.owe({ v: 2 }, { name: 'held-value.write', bytes: (v) => JSON.stringify(v) });   // a newer change while the lane is still held
  await L.release();
  const landed = await W.durable(file, { timeoutMs: 3000 });
  await sleep(20);
  return { at, after: { landed, disk: onDisk(file), told: told.slice(), owed: H.owed(), warns: warns.filter((w) => /could not be written/.test(w)) } };
};
{ const r = await sceneHold(HOLDm, 'b3');
  ok(r.at.dropped === true && r.at.owed === null && r.at.warns.length === 0 && r.at.unsaved === 0 && r.at.inFlight === 1 && r.at.disk === '{"v":0}',
    'B3 a store-hold write DROPPED: no owed rung begun, no «could not be written» line, nothing told unsaved; its producer\'s mark names the value whose bytes did not land (inFlight 1), the file still the old', r.at);
  ok(r.after.landed === true && r.after.disk === '{"v":2}' && JSON.stringify(r.after.told) === '[2]' && r.after.owed === null,
    'B3 …the lane freed, its producer answers the store\'s value NOW (a change made after the drop included): the FILE holds {"v":2}, told landed ONCE as 2 — the dropped 1 never told as landed', r.after);
  const RED = cutLine('src/store-hold.js', "    if (err && err.code === 'EDROPPED') return;   // r12547 F1 (主开发 r12594 (B)): a write the WRITER DROPPED (EDROPPED: not posted, or its thread lost) is written again by itself — no owed rung, no notice\n", 'b3-red');
  const q = await sceneHold(RED, 'b3r');
  ok(q.at.dropped === true && !!q.at.owed && q.at.owed.code === 'EDROPPED' && q.at.warns.length === 1, 'B3 RED — without its EDROPPED line the drop begins the OWED ladder and says «could not be written (EDROPPED)»', q.at); }

console.log('B4 kept-seed (src/kept-seed.js): a kept state that keeps no copy is «not kept» by its conversation; the index owed again — never broken');
const KSm = require(path.join(REPO, 'src/kept-seed.js'));
const NAMEOF = (c) => c.repeat(64);
const stateOf = (name, conv) => { const ab = new ArrayBuffer(32); new Uint8Array(ab).fill(7); return { name, conv, ab, byte: 1, size: 32, hash: 'h', since: Date.now() - 1000, born: 1 }; };
const sceneKept = async (KS, tag) => { const ctx = writerOf(SWm, tag); const { W, dir } = ctx;
  const kd = path.join(dir, 'kept-seeds'); fs.mkdirSync(kd, { recursive: true });
  KS._setDirForTest(kd); KS._setWriterForTest(W);
  const warns = []; const cw = console.warn; console.warn = (m) => warns.push(String(m));
  try {
    const A = NAMEOF('a'), B = NAMEOF('b'), C = NAMEOF('c'), fa = path.join(kd, A), fb = path.join(kd, B), fc = path.join(kd, C), fi = path.join(kd, 'index.json');
    let L = await heldLane(ctx);
    KS.keep([stateOf(A, 'conv-b4-a')]);
    await waitFor(() => W.pending(fa), 3000, 'the state A owed');
    L.drop(fa);   // (1) the STATE's write dropped: its buffer was given up at the making
    await L.release();
    KS.keep([stateOf(B, 'conv-b4-b')]);
    const bLanded = await waitFor(() => onDisk(fb) !== null || warns.some((w) => /not written/.test(w)), 3000, 'state B written or refused').then(() => onDisk(fb) !== null, () => false);
    if (!bLanded) return { a: onDisk(fa) !== null, bLanded, cLanded: null, rows: null, warns: warns.slice() };   // broken at (1): no index follows
    L = await heldLane(ctx);
    await waitFor(() => W.pending(fi), 3000, 'the index owed after B landed');
    L.drop(fi);   // (2) the INDEX's write dropped
    await L.release();
    KS.keep([stateOf(C, 'conv-b4-c')]);
    const cLanded = await waitFor(() => onDisk(fc) !== null || warns.filter((w) => /not written/.test(w)).length > (bLanded ? 0 : 1), 3000, 'state C written or refused').then(() => onDisk(fc) !== null, () => false);
    await W.durable(fi, { timeoutMs: 3000 });
    let idx = {}; try { idx = JSON.parse(onDisk(fi)); } catch { }
    return { droppedState: droppedSaid(ctx, 'kept-seed.write'), droppedIndex: droppedSaid(ctx, 'kept-seed-index.write'), a: onDisk(fa) !== null, bLanded, cLanded, rows: Object.keys(idx.states || idx).filter((k) => /^[0-9a-f]{64}$/.test(k)).map((k) => k[0]).sort().join(''), warns: warns.slice() };
  } finally { console.warn = cw; KS._setWriterForTest(null); }
};
{ const r = await sceneKept(KSm, 'b4');
  const notKept = r.warns.filter((w) => /the kept state of conv-b4-a was not kept \(its lane was held\)/.test(w));
  ok(r.droppedState === true && r.droppedIndex === true && r.a === false && notKept.length === 1 && !notKept[0].includes('/') && !r.warns.some((w) => /could not be written|after a failed write/.test(w)) && r.bLanded === true && r.cLanded === true && r.rows === 'bc',
    'B4 the STATE dropped: «not kept» ONCE by its conversation\'s code id, no path (its next open walks its transcript once), no index row; the INDEX dropped: owed again — NEVER broken: B and C written after, the index holds b and c', r); }
{ const RED = cutLine('src/kept-seed.js', "        if (!ok && err && err.code === 'EDROPPED') { sayOnce('dropped:' + name, `the kept state of ${meta.conv || 'a conversation'} was not kept (${err.road || 'its write was dropped'}) — its next open walks its whole transcript once, as with no kept state`); return; }\n", 'b4-red-state');
  const r = await sceneKept(RED, 'b4r');
  ok(r.bLanded === false && r.warns.some((w) => /could not be written \(EDROPPED\)/.test(w)), 'B4 RED (the state\'s line taken away) — the drop BREAKS kept-seed: «could not be written», no state written again until a restart', r); }
{ const RED = MUT.load('src/kept-seed.js', anchored(srcOf('src/kept-seed.js'), "onWritten: (ok, err) => { if (!ok && err && err.code === 'EDROPPED') return; if (!ok) { fail(", "onWritten: (ok, err) => { if (!ok) { fail(", 'b4-red-index'), 'b4-red-index');
  const r = await sceneKept(RED, 'b4ri');
  ok(r.bLanded === true && r.cLanded === false && r.warns.some((w) => /could not be written \(EDROPPED\)/.test(w)), 'B4 RED (the index\'s line taken away) — the index\'s drop BREAKS kept-seed: C is never written', r); }

console.log('B5 the decision journal (src/server/decision-engine.js): a line never POSTED is owed again with the offsets KNOWN');
const DEm = require(path.join(REPO, 'src/server/decision-engine.js'));
const sceneJournal = async (Dmod, tag) => { const ctx = writerOf(SWm, tag); const { W, dir } = ctx;
  const warns = [];
  const e = Dmod.create({ dataDir: dir, writer: W, now: () => 1_790_000_000_000, tzOffset: () => 0, integrations: { resolveIntegration: () => null }, fetchImpl: () => Promise.reject(new Error('no network in this suite')),
    log: { warn: (m) => warns.push(String(m)), log() { }, error() { }, info() { } }, reserveLandMs: 5000 });
  const j = e.files.journal;
  const first = await e.ledger.journal({ use: 'learn', outcome: 'refused', why: 'line-A' });
  const L = await heldLane(ctx, { append: true });
  const second = e.ledger.journal({ use: 'learn', outcome: 'refused', why: 'line-B' });   // its landing, answered by the writer (not at the drop)
  await waitFor(() => W.pending(j), 3000, 'the journal owed');
  L.drop(j);
  const at = { dropped: droppedSaid(ctx, 'decision-journal.write'), warns: warns.filter((w) => /journal was not written|journal's write is not known written/.test(w)), lines: (onDisk(j) || '').split('\n').filter(Boolean).length };
  await L.release();
  const secondEnd = await second;
  const text = onDisk(j) || '';
  return { first, at, after: { secondEnd, blank: text.includes('\n\n') || text.startsWith('\n'), whys: text.split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l).why; } catch { return '?'; } }), warns: warns.filter((w) => /journal was not written|journal's write is not known written/.test(w)) } };
};
{ const r = await sceneJournal(DEm, 'b5');
  ok(r.first === true && r.at.dropped === true && r.at.warns.length === 0 && r.at.lines === 1 && r.after.secondEnd === true && r.after.blank === false && JSON.stringify(r.after.whys) === '["line-A","line-B"]',
    'B5 the journal\'s line NOT POSTED: owed again, no «not written» line, the offsets KNOWN (no torn lead) — the lane freed, its landing answers the ledger TRUE and the FILE holds line-A then line-B, no blank line', r);
  const RED = cutLine('src/server/decision-engine.js', "    if (!ok && err && err.code === 'EDROPPED' && !err.posted) { jOwed = w.lines.concat(jOwed); return; }\n", 'b5-red');
  const q = await sceneJournal(RED, 'b5r');
  ok(q.at.dropped === true && q.at.warns.length === 1 && q.after.blank === true, 'B5 RED — without its line the drop is read as a FAILED append: «the journal was not written» and the offsets untrusted (the next append leads with a newline: a blank line in the FILE)', q); }

// ── B6 · F1's tiny follow (主开发 r12716 (3)): THE JOBS SPILL's TRIM DROPPED AFTER IT LANDED (its thread lost after the rename — POSTED,
//    not known landed): let go, not known trimmed — no «could not be trimmed» line; the next block's landing reads the size and trims
//    nothing more. RED: the trim kept and made again over the trimmed file — the thread refuses it (ESHRUNK), «could not be trimmed» ─────
console.log('B6 the jobs spill (src/jobs.js): a trim dropped after it landed is let go — never «could not be trimmed»');
const JOBSm = require(path.join(REPO, 'src/jobs.js'));
const sceneTrim = async (JM, tag) => { const ctx = writerOf(SWm, tag); const { W, S, dir } = ctx;
  const lines = [];
  const E = new JM.JobManager({ dataDir: path.join(dir, 'data'), broadcast: () => { }, log: (...a) => lines.push(a.map(String).join(' ')), writer: W });
  const F = path.join(dir, 'spill.jsonl'), row = (i) => JSON.stringify({ i, w: 'x'.repeat(90) }) + '\n';
  fs.writeFileSync(F, Array.from({ length: 6200 }, (_, i) => row(i)).join(''));   // past the 512 KB bound
  const before = fs.statSync(F).size;
  const s = E._spillStore(F); s.size = null;
  S.dieAfter(path.basename(F));   // the trim's rewrite LANDS (renamed), then its thread is lost: a POSTED drop
  E._spillTrimCheck(F, s);
  await waitFor(() => s.steps === 0 && !s.whole && !s.fly && !inflight(W, F), 8000, 'the trim step ended');
  await sleep(60);
  const atDrop = { trimmedOnce: fs.statSync(F).size < before, size: s.size, posted: ctx.said.some((l) => l.includes('jobs-spill') && l.includes('is not known landed (its thread was lost)')) };
  s.q.push(row(99999)); s.ask();   // the next block: its landing asks the bound again
  await waitFor(() => s.steps === 0 && !s.q.length && !s.fly && !inflight(W, F), 8000, 'the next block landed');
  await sleep(60);
  const text = fs.readFileSync(F, 'utf8');
  return { atDrop, before, after: fs.statSync(F).size, endsWithBlock: text.endsWith(row(99999)), sizeKnown: s.size, untrimmed: lines.filter((l) => /could not be trimmed/.test(l)) };
};
{ const r = await sceneTrim(JOBSm, 'b6');
  ok(r.atDrop.posted && r.atDrop.trimmedOnce && r.atDrop.size === null && r.untrimmed.length === 0 && r.endsWithBlock && r.after <= 262144 + 200 && r.sizeKnown === r.after,
    'B6 the spill\'s TRIM dropped after it LANDED (posted — its thread lost after the rename): let go, NOT KNOWN TRIMMED (its size unknown) — no «could not be trimmed» line; the next block landed and its bound read the size: the file trimmed ONCE, the block after it', r);
  const RED = MUT.load('src/jobs.js', anchored(srcOf('src/jobs.js'), "      } else if (f && f.whole && f.whole.rewrite && err && err.code === 'EDROPPED' && err.posted) {", "      } else if (false) {", 'b6-red'), 'b6-red');
  const q = await sceneTrim(RED, 'b6r');
  ok(q.atDrop.posted && q.untrimmed.length === 1 && /ESHRUNK/.test(q.untrimmed[0]), 'B6 RED — the trim kept and MADE AGAIN over the file it already trimmed: the thread refuses it (ESHRUNK) and the journal says «could not be trimmed» of a trim that happened', q); }

partSaid('B1 to B6 (the stores\' hooks)');

close(ok, { minCopies: 7 });
report();
