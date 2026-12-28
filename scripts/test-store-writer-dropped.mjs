#!/usr/bin/env node
// test-store-writer-dropped — r12547 F1 (主开发 r12585 / r12590 / r12594): A MADE JOB ALWAYS ENDS IN ITS STORE'S HEARING. FAST, in
// process, over the REAL store writer on a stand-in thread (scripts/fixtures/store-stand-writer.cjs):
//   A THE WRITER'S FOUR ROADS that ended a made job with nobody told — now each calls dropped() (src/store-writer.js): the store owed
//     again and onWritten(false, EDROPPED) once with its road and whether it was POSTED; nothing counted as failed. ITS WAITERS (r12608)
//     keep the base's end — the re-made landing: TRUE with the FILE holding the bytes; their own bound: «queued» WITH the road; a store
//     that keeps no copy hears false at the drop.
//     A1 a synchronous flush that made a job and found its lane held (not posted) · A2 a parked job at a flush's bound (not posted) ·
//     A3 a whole write's thread lost — before its rename, and AFTER it (maybe landed: the re-made twin gives ONE result) · A5 a store
//     that keeps NO COPY (noCopy) is said «not kept», never owed again · A6 a flush asked during the exit names what it leaves ·
//     A7 THE ONE PLACE STAYS THE ONE: every statement of the writer where a made job leaves its lane is a row here with the end it
//     meets — a fifth road is red BY NAME. Each road's RED: the writer with that road's call taken away (no hearing; the next ask of a
//     producer that cleared its own mark answers null; the waiter hears TRUE over a file that holds nothing — the hunt's bug).
//   (r12667) M1 the channel store's clean stop across the exit's answer; A4 the sidelined thread lost; A8 a second change before a re-make;
//     A9 a drop after a drop (one line an episode); A10 a waiter across a drop then a failure; A11 a person's act not slowed (R4).
//   THE CENSUSES: test-store-writer-dropped-census (every producer, every hook at a drop, every reader of the flush's answer). The hooks'
//     legs: test-store-writer-dropped-hooks and -doors (the shared world: scripts/lib/store-dropped-world.mjs).
// Run: node scripts/test-store-writer-dropped.mjs
import fs from 'node:fs';
import path from 'node:path';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { world } from './lib/store-dropped-world.mjs';
const { require, REPO, MUT, SWm, STAND, T, sleep, waitFor, onDisk, writers, writerOf, inflight, kindOne, heldLane, asShared, srcOf, droppedSaid, cutLine, close } = world('store-dropped');
const { ok, report } = checker();
const PART = { at: Date.now() };
const partSaid = (name) => { const now = Date.now(); console.log(`    · ${name} took ${now - PART.at} ms`); PART.at = now; };

const SW_SRC = fs.readFileSync(path.join(REPO, 'src/store-writer.js'), 'utf8');
const redCopy = (tag, from, to) => MUT.load('src/store-writer.js', anchored(SW_SRC, from, to, tag), tag);

// ── A1 · a synchronous flush made the job and its lane was held by another store's write: NOT POSTED ──────────────────────────────
console.log('A1 a flush that made a job and found its lane held (not posted)');
const sceneHeld = async (SWmod, tag, { noCopy = false } = {}) => {
  const { W, S, dir, said } = writerOf(SWmod, tag);
  const X = path.join(dir, 'x.json'), Y = path.join(dir, 'y.json');
  S.holdUntil('x.json'); W.dirty(X, { name: 'x.write', makeDir: true, produce: () => '{"x":1}\n' }); W.durable(X).catch(() => { });
  await waitFor(() => inflight(W, X), 5000, 'the other store\'s write held on the lane');
  const y = kindOne(W, Y, 'y.write', { noCopy }); y.change('{"y":1}\n');
  let early = 'unanswered'; const earlyP = W.durable(Y, { timeoutMs: 5000, answer: (v) => { early = v; } });
  const r = W.flushSync([Y], { budgetMs: 80 });
  const at = { heard: y.heard.slice(), early, pending: W.pending(Y), left: (r.left || []).some((x) => x.file === Y), onDisk: onDisk(Y), why: W.whyNotDurable(Y) };
  // r12608 (3): a caller whose OWN bound passes while the lane is still held reads «queued» WITH the road
  let bound = 'unanswered'; W.durable(Y, { timeoutMs: 60, answer: (v) => { bound = v; } });
  await sleep(150);
  at.bound = bound; at.boundWhy = W.whyNotDurable(Y);
  S.unhold('x.json');
  let later = null;
  if (noCopy) { await W.durable(X, { timeoutMs: 3000 }); await sleep(60); later = W.whyNotDurable(Y); }   // nothing writes that version again: no waiter is asked of it
  else later = await W.durable(Y, { timeoutMs: 3000 });
  const earlyEnd = await earlyP;   // the waiter asked BEFORE the drop: its end
  await sleep(20);
  const after = { later, earlyEnd, onDisk: onDisk(Y), makes: y.makes, heard: y.heard.slice(), said: said.filter((l) => /y\.write: .*(?:not posted|not known landed|not kept)/.test(l)) };
  return { at, after };
};
{ const r = await sceneHeld(SWm, 'a1');
  ok(r.at.heard.length === 1 && r.at.heard[0].ok === false && r.at.heard[0].code === 'EDROPPED' && r.at.heard[0].road === 'its lane was held' && r.at.heard[0].posted === false && r.at.early === 'unanswered' && r.at.pending === true && r.at.left === true && r.at.onDisk === null && !!r.at.why && r.at.why.why === 'queued' && r.at.why.dropped === 'its lane was held',
    'A1 the store HEARS the drop at once — onWritten(false, EDROPPED) once, «its lane was held», not posted; it stays owed; its waiter is NOT answered at the drop (主开发 r12608: it keeps the end the base gave it)', r.at);
  ok(r.at.bound === false && !!r.at.boundWhy && r.at.boundWhy.why === 'queued' && r.at.boundWhy.dropped === 'its lane was held',
    'A1 a caller whose own bound passes while the lane is still held hears false and reads «queued» WITH the road (r12608 (3))', { bound: r.at.bound, why: r.at.boundWhy });
  ok(r.after.earlyEnd === true && r.after.later === true && r.after.onDisk === '{"y":1}\n' && r.after.makes === 2 && r.after.said.length === 1 && /a write it made was not posted \(its lane was held\) — kept in memory, written again by itself/.test(r.after.said[0]) && !/\//.test(r.after.said[0].replace('y.write', '')),
    'A1 …once the lane frees, the store makes its bytes AGAIN (its hook owed them) and they land: the waiter hears TRUE and the FILE holds the bytes; ONE journal line by its code name, no path', r.after); }
{ const RED = redCopy('a1-red', "dropped(s, since, 'its lane was held');", 's.dirty = true; s.dirtySince = since;');
  const r = await sceneHeld(RED, 'a1r');
  ok(r.at.heard.length === 0 && r.after.earlyEnd === true && r.after.later === true && r.after.onDisk === null,
    'A1 RED — the base road (dirty only, nobody told): the store never hears; its producer, its mark cleared at the making, answers null at the next ask; the waiter hears TRUE over a FILE that holds nothing (the old fault)', { at: r.at, after: r.after }); }

// ── A2 · a job PARKED for a busy lane, dropped at a flush's bound: NOT POSTED ──────────────────────────────────────────────────────
console.log('A2 a parked job at a flush\'s bound (not posted)');
const sceneParked = async (SWmod, tag) => {
  const { W, S, dir } = writerOf(SWmod, tag);
  const X = path.join(dir, 'x.ndjson'), Y = path.join(dir, 'y.ndjson');
  // X: an append held in flight on the APPEND lane; Y: a new store (its lane guessed whole) whose bytes are an append — picked by the
  // whole lane, its job is PARKED for the busy append lane
  S.holdUntil('x.ndjson'); W.dirty(X, { name: 'x.append', makeDir: true, produce: () => ({ append: 'x\n' }) }); W.durable(X).catch(() => { });
  await waitFor(() => inflight(W, X), 5000, 'the append lane held');
  const y = kindOne(W, Y, 'y.append', { append: true }); y.change('y1\n');
  W.durable(Y, { timeoutMs: 5000 }).catch(() => { });
  await waitFor(() => y.makes === 1, 5000, 'the append made (and parked behind the held lane)');
  const parked = W.pending(Y) && onDisk(Y) === null;   // made once, owed, nothing on disk: its job waits on the held append lane
  let early = 'unanswered'; const earlyP = W.durable(Y, { timeoutMs: 5000, answer: (v) => { early = v; } });
  W.flushSync(null, { budgetMs: 80 });
  const at = { parked, heard: y.heard.slice(), early, pending: W.pending(Y), onDisk: onDisk(Y) };
  S.unhold('x.ndjson');
  const later = await W.durable(Y, { timeoutMs: 3000 });
  const earlyEnd = await earlyP;
  await sleep(20);
  return { at, after: { later, earlyEnd, onDisk: onDisk(Y), makes: y.makes } };
};
{ const r = await sceneParked(SWm, 'a2');
  ok(r.at.heard.length === 1 && r.at.heard[0].code === 'EDROPPED' && r.at.heard[0].road === 'the bound was spent while it waited' && r.at.heard[0].posted === false && r.at.early === 'unanswered' && r.at.pending === true && r.at.parked === true,
    'A2 a PARKED job dropped at the flush\'s bound — the store hears EDROPPED once (not posted), owed again; its waiter not answered at the drop', r.at);
  ok(r.after.earlyEnd === true && r.after.later === true && r.after.onDisk === 'y1\n' && r.after.makes === 2, 'A2 …made again and appended ONCE when the lane frees: the waiter hears TRUE and the FILE holds the line', r.after); }
{ const RED = redCopy('a2-red', "dropped(j.s, j.since, 'the bound was spent while it waited');", 'j.s.dirty = true; j.s.dirtySince = j.since;');
  const r = await sceneParked(RED, 'a2r');
  ok(r.at.heard.length === 0 && r.after.earlyEnd === true && r.after.later === true && r.after.onDisk === null, 'A2 RED — the base road: never told; the line is never appended and the waiter hears TRUE over a FILE that holds nothing', { at: r.at, after: r.after }); }

// ── A3 · a WHOLE write's thread lost — before its rename, and after it (MAYBE LANDED): POSTED ───────────────────────────────────────
console.log('A3 a whole write lost with its thread (posted — not known landed)');
const sceneLost = async (SWmod, tag, after) => {
  const { W, S, dir } = writerOf(SWmod, tag);
  const Y = path.join(dir, 'y.json');
  if (after) S.dieAfter('y.json'); else S.die('y.json');
  const y = kindOne(W, Y, 'y.write'); y.change('{"y":1}\n');
  let first = 'unanswered'; const firstP = W.durable(Y, { timeoutMs: 5000, answer: (v) => { first = v; } });
  await waitFor(() => y.heard.length >= 1 || (first !== 'unanswered'), 5000, 'the thread lost');
  const at = { heard: y.heard.slice(), first };
  const later = await W.durable(Y, { timeoutMs: 3000 });
  const firstEnd = await firstP;
  await sleep(20);
  return { at, after: { later, firstEnd, onDisk: onDisk(Y), makes: y.makes, heard: y.heard.slice() } };
};
{ const r = await sceneLost(SWm, 'a3', false);
  ok(!!r.at.heard[0] && r.at.heard[0].code === 'EDROPPED' && r.at.heard[0].road === 'its thread was lost' && r.at.heard[0].posted === true && /not known landed/.test(r.at.heard[0].words || '') && r.at.first === 'unanswered',
    'A3 its thread lost BEFORE the rename — the store hears EDROPPED, POSTED («not known landed»); its waiter not answered at the loss', r.at);
  ok(r.after.firstEnd === true && r.after.later === true && r.after.onDisk === '{"y":1}\n' && r.after.makes === 2, 'A3 …the restarted thread writes the bytes made again: the waiter hears TRUE and the FILE holds them', r.after); }
{ const r = await sceneLost(SWm, 'a3b', true);
  ok(!!r.at.heard[0] && r.at.heard[0].code === 'EDROPPED' && r.at.heard[0].posted === true && r.after.firstEnd === true && r.after.later === true && r.after.onDisk === '{"y":1}\n' && r.after.makes === 2,
    'A3 its thread lost AFTER the rename (MAYBE LANDED) — told «not known landed»; the twin made again lands over it: ONE result on disk', { at: r.at, after: r.after }); }
{ const RED = redCopy('a3-red', "dropped(s, f.since, 'its thread was lost', { posted: true });", '{ if (!s.dirty) { s.dirty = true; s.dirtySince = f.since; } }');
  const r = await sceneLost(RED, 'a3r', false);
  ok(r.at.heard.length === 0 && r.after.firstEnd === true && r.after.later === true && r.after.onDisk === null, 'A3 RED — the base road: never told; the bytes are never written again and the waiter hears TRUE over a FILE that holds nothing', { at: r.at, after: r.after }); }

// ── A5 · a store that keeps NO COPY of what it hands: «not kept», never owed again ───────────────────────────────────────────────────
console.log('A5 a store that keeps no copy (noCopy)');
{ const r = await sceneHeld(SWm, 'a5', { noCopy: true });
  ok(r.at.heard.length === 1 && r.at.heard[0].code === 'EDROPPED' && r.at.heard[0].noCopy === true && /not kept: this store keeps no copy/.test(r.at.heard[0].words || '') && r.at.early === false && r.at.pending === false && !!r.at.why && r.at.why.why === 'not-kept',
    'A5 a noCopy store\'s dropped job is said NOT KEPT (its hearing and its notDurable), never «written again by itself»; it is not owed again and its waiter hears FALSE at the drop (nothing writes it again — r12608)', r.at);
  ok(r.at.bound === false && !!r.at.boundWhy && r.at.boundWhy.why === 'not-kept' && r.at.boundWhy.dropped === 'its lane was held', 'A5 …a waiter asked AFTER the drop hears false at once, «not kept» with the road — never «queued» for a version nothing writes', { bound: r.at.bound, why: r.at.boundWhy });
  ok(r.after.onDisk === null && r.after.makes === 1 && !!r.after.later && r.after.later.why === 'not-kept' && r.after.said.length === 1 && /not kept: this store keeps no copy of what it hands/.test(r.after.said[0]),
    'A5 …the lane freed, NOTHING is made again (one making), nothing on disk, still «not kept»; its journal line says so', r.after); }

// ── A6 · 8 (a) + 主开发 r12667 M1: a flush asked during the exit — OWED, never failed: `left` the base's (EMPTY), the owed NAMED in `owed` ─
console.log('A6 a flush asked during the exit: left empty (nothing failed), the owed named in owed');
const sceneExit = (SWmod, tag) => { const { W, dir } = writerOf(SWmod, tag); const Y = path.join(dir, 'y.json'), Z = path.join(dir, 'z.json');
  W.dirty(Y, { name: 'y.write', makeDir: true, produce: () => '{"y":1}\n' }); W.beginExit(); const r = W.flushSync([Y, Z]);
  const of = (xs) => (xs || []).map((x) => ({ file: path.basename(x.file), deferred: !!x.deferred, why: x.why }));
  return { deferred: !!r.deferred, left: of(r.left), owed: of(r.owed) }; };
{ const r = sceneExit(SWm, 'a6');
  ok(r.deferred === true && r.left.length === 0 && r.owed.length === 1 && r.owed[0].file === 'y.json' && r.owed[0].deferred === true && /the hub is stopping/.test(r.owed[0].why),
    'A6 the exit\'s answer: `left` EMPTY (no reader reads a failure in it — r12667 M1), the owed file NAMED in `owed` (deferred, its words), a clean one is not', r); }
{ const RED = redCopy('a6-red', "if (exiting && !exited && names) { const owed = []; for (const f of names) if (pending(f)) {", "if (exiting && !exited && names) { const owed = left; for (const f of names) if (pending(f)) {");
  const r = sceneExit(RED, 'a6r');
  ok(r.deferred === true && r.left.length === 1, 'A6 RED — F1\'s first form (the owed named IN left): a reader that takes any entry of left for «not written» reads a failure', r); }

// ── M1 · THE CHANNEL STORE's CLEAN STOP (主开发 r12667): closed between the exit's start and its flush — a journal line owed, a ledger touch
//    owed: no throw, no failure line, the close runs to its end and the exit's flush writes the ledger's touch. RED: TODAY's READ (F1's named
//    left, the store's flush reading any entry of it for «not written») — the close throws at the index and the touch is lost ─────────────
console.log('M1 the channel store\'s clean stop: owed at the exit, never failed');
const CSm = require(path.join(REPO, 'src/channel-store.js'));
const sceneClose = async (SWmod, CSmod, tag) => { const ctx = writerOf(SWmod, tag); const { W, dir } = ctx;
  const warns = []; let t0 = 2e12;
  // 主开发 r14755 (3) — the train's hosted run 50803377467 (fast 1/2, Node 24, load 5.5 → 6.9), red at its first try: the store's OPEN
  // writes its first, empty index.json at once (src/channel-store.js firstWriteIfNew: a synchronous flush bounded by the writer's sync
  // span, 200 ms on this suite's writer) and said truly that it was not written yet — the SETUP's word, read by this leg as the close's.
  // The setup takes a placed span far from any machine's write time (5 s, its synchronous flushes only; the writer's own span is back
  // before the exit begins) and the scene is judged only where it FORMED — nothing said «not written» before the exit began; else the
  // leg and its red say NOT FORMED by name and are reds (r14566: a leg that judged nothing never reads as passed)
  const fs0 = W.flushSync; W.flushSync = (names, o = {}) => fs0(names, { budgetMs: 5000, ...o });
  let st, before = null, usedOf = () => null;
  try {
    st = CSmod.createChannelStore({ dir: path.join(dir, 'ch'), now: () => (t0 += 1000), log: { log() { }, info() { }, error() { }, warn: (...x) => warns.push(x.map(String).join(' ')) }, writer: W });
    await st.attachmentPut('acc', 'conv-m1', 'att-1', { data: Buffer.alloc(64, 97), mime: 'image/png', msg: 'm1' }, { budgetBytes: 1e9 });
    const lru = path.join(dir, 'ch', 'attachments', 'acc', 'lru.json');
    usedOf = () => { try { const l = JSON.parse(fs.readFileSync(lru, 'utf8')); return Object.values(l.items || {}).map((x) => x.usedAt)[0] || null; } catch { return null; } };
    before = usedOf();   // the ledger's own coalesced save has not come: nothing of it on disk before the close
    await st.index.update(() => { st.index.entry('acc', 'c-m1', { create: true }); });   // a journal line owed (its debounce not past)
    st.attachmentGet('acc', 'conv-m1', 'att-1', 'm1');   // a ledger touch owed (coalesced: it reaches the writer only at the close)
  } finally { W.flushSync = fs0; }
  const setupSaid = warns.filter((w) => /not written/.test(w));   // the setup's own «not written» words: the scene did not form
  W.beginExit();
  let threw = null; try { st.close(); } catch (e) { threw = (e && e.message) || String(e); }
  // F1's tiny follow (主开发 r12716 (1)): the closed store's durable ask during the exit answers false (owed, not on disk) and says WHY — the
  // exit's flush only deferred it (`deferred()`), so its readers say no failure
  let durableAtExit = null, deferredAtExit = null; try { durableAtExit = await st.index.durable(); deferredAtExit = typeof st.index.deferred === 'function' ? st.index.deferred() : null; } catch (e) { durableAtExit = 'threw'; }
  W.exitFlush();
  return { formed: setupSaid.length === 0, setupSaid, threw, failed: warns.filter((w) => /not written/.test(w)), before, after: usedOf(), durableAtExit, deferredAtExit };
};
const M1_NOT_FORMED = ' — NOT FORMED: the scene\'s setup said «not written» before the exit began (its store\'s open or its first writes did not land inside their placed span), so the close was never judged (主开发 r14755: a red by its name)';
{ const r = await sceneClose(SWm, CSm, 'm1');
  const M1W = 'M1 a channel store closed between the exit\'s start and its flush (a journal line and a ledger touch owed): NO throw, NO «not written» line, the close ran to its end — the exit\'s flush WROTE the attachment ledger; its durable ask meanwhile answered false and SAID it was deferred (deferred(): true — no reader\'s «failed»)';
  if (!r.formed) ok(false, M1W + M1_NOT_FORMED, r);
  else ok(r.threw === null && r.failed.length === 0 && r.before === null && r.after !== null && r.durableAtExit === false && r.deferredAtExit === true, M1W, r);
  const OLD_W = redCopy('m1-red-w', "if (exiting && !exited && names) { const owed = []; for (const f of names) if (pending(f)) {", "if (exiting && !exited && names) { const owed = left; for (const f of names) if (pending(f)) {");
  const CS_SRC = srcOf('src/channel-store.js');
  const OLD_CS = MUT.load('src/channel-store.js', anchored(CS_SRC, "    if (r && r.deferred) { flushDeferred = true; return false; }", '', 'm1-red-cs'), 'm1-red-cs');
  const q = await sceneClose(OLD_W, OLD_CS, 'm1r');
  const M1R = 'M1 RED — TODAY\'s READ (F1\'s named left, the store\'s flush taking an entry of it for «not written»): the close THROWS at the index and the ledger\'s touch never reaches the writer (lost at a clean stop); deferred() never says the deferral (its readers would say «failed»)';
  if (!q.formed) ok(false, M1R + M1_NOT_FORMED, q);
  else ok(q.threw !== null && q.after === null && q.deferredAtExit !== true, M1R, q); }

// ── A7 · THE ONE PLACE STAYS THE ONE (r12585 (3)): every exit of a made job from a lane, by name ────────────────────────────────────
console.log('A7 every statement where a made job leaves a lane meets the landing, fail, dropped — or is named here');
// [a unique piece of its line, the end it meets]
const EXITS = [
  ["l.worker = null; l.S = null; l.inflight = null; l.posted = 0; l.heldBy = null;", 'sideline(): the job moves WHOLE to its sidelined thread — that thread\'s answer or end meets finish / fail / dropped', [/sideAnswer\(l, side, m\)/, /sideEnded\(l, side\)/]],
  ["if (m.ev === 'unlinked') { const f = side.inflight; side.inflight = null; sideOver(l, side);", 'a sidelined unlink answered: no made bytes', [/sideOver\(l, side\)/]],
  ["if (m.ev !== 'written') return;\n    const f = side.inflight; side.inflight = null;", 'a sidelined thread\'s answer: finish / fail', [/\bfinish\(|\bfail\(/]],
  ["catch { side.inflight = null; say(`[store-write] ${storeWordOf(s)}: its sidelined thread could not take the unlink", 'an unlink a gone sidelined thread could not take: no made bytes (said)', [/say\(/]],
  ["    side.inflight = null;\n    const s = stores.get(f.name), failed = Atomics.load(S, 2) === 2", 'a sidelined job settled through its cells at the exit: finish / fail', [/\bfinish\(|\bfail\(/]],
  ["catch { side.inflight = null; say(`[store-write] ${storeWordOf(s)}: at the exit its sidelined thread", 'an unlink at the exit a gone sidelined thread could not take: no made bytes (said)', [/say\(/]],
  ["  function sideEnded(l, side) {\n    const f = side.inflight; side.inflight = null;", 'a sidelined thread that ended: fail (an append) / DROPPED «its sidelined thread was lost» (posted)', [/fail\(s0, f\.since/, /dropped\(s0, f\.since, 'its sidelined thread was lost', \{ posted: true \}\)/]],
  ["  function requeueInflight(l) {\n    const f = l.inflight; l.inflight = null; l.feed = null;", 'a lane\'s thread lost: fail (an append) / DROPPED «its thread was lost» (posted) / a removal handed again', [/fail\(s, f\.since/, /dropped\(s, f\.since, 'its thread was lost', \{ posted: true \}\)/]],
  ["catch (e) { l.inflight = null; l.posted--; settleRemoval(r,", 'a removal its thread could not take: the removal\'s own answer', [/settleRemoval\(r,/]],
  ["    l.inflight = null;\n    settleRemoval(r, Atomics.load(l.S, 2) === 2", 'a removal settled through its cells: the removal\'s own answer', [/settleRemoval\(r,/]],
  ["while (l.parked.length && folderHeld(l.parked[0].s)) { const j = l.parked.shift(); folderRefused(", 'a parked job of a refused folder: folderRefused (onWritten(false, EFOLDER))', [/folderRefused\(j\.s/]],
  ["{ l.parked.shift(); post(l, j.s, j.p, j.since, j.cls); return; }", 'a parked job handed to its lane: post', [/post\(l, j\.s, j\.p/]],
  ["catch (e) { l.inflight = null; l.posted--; fail(s, since, e); }", 'a job its thread could not take: fail', [/fail\(s, since, e\)/]],
  ["if (l.inflight && l.inflight.id === f.msg.id) { l.inflight = null; l.posted--; } fail(f.s, f.since, e);", 'a piece its thread could not take: fail', [/fail\(f\.s, f\.since, e\)/]],
  ["if (m.ev === 'unlinked') { const f = l.inflight; l.inflight = null; if (f.removal)", 'an unlink answered: no made bytes (a removal: its own answer)', [/settleRemoval\(f\.removal/]],
  ["if (m.ev !== 'written') return;\n    const f = l.inflight; l.inflight = null;", 'a thread\'s answer: finish / fail', [/\bfinish\(|\bfail\(/]],
  ["catch { l.inflight = null; l.posted--; stores.delete(s.file); schedule(); }", 'an unlink its thread could not take: no made bytes', [/stores\.delete\(s\.file\)/]],
  ["waitSaidOf(f0, now() - w0, waitedBy, true, asked);\n    const f = l.inflight; l.inflight = null;", 'a job settled through its cells (a synchronous flush): finish / fail', [/\bfinish\(|\bfail\(/]],
  ["return 'unposted';", 'a synchronous flush\'s made job, its lane held at the bound: DROPPED «its lane was held» (not posted)', [{ file: /else if \(r === 'unposted'\) \{[^\n]*dropped\(s, since, 'its lane was held'\)/ }]],
  ["          l.parked.splice(l.parked.indexOf(j), 1);\n          if (land(j.s, j.p, j.since)) moved = true;", 'a parked job in a pass of the exit: land() (its lane, or made and parked there again; never dropped)', [{ file: /if \(stuck\.has\(l\) \|\| !free\(l\)\) \{ l\.parked\.push\(\{ s, p, since/ }]],
  ["      l.parked.splice(l.parked.indexOf(j), 1);\n      if (held.has(l)", 'a parked job in a synchronous flush: land() (post / DROPPED «its lane was held») / DROPPED «the bound was spent while it waited» (not posted)', [/dropped\(j\.s, j\.since, 'the bound was spent while it waited'\)/, /land\(j\.s, j\.p, j\.since\)/]],
  // r12667 (smalls): THE WRITER's OWN END — a suite's stop or the process's end lets go of what is in flight; nobody is told by name (EXEMPT)
  ["function stop() { stopped = true;", 'EXEMPT: the writer\'s own end (stop): a suite\'s or the process\'s; its lanes\' jobs are let go, nobody told — never a road of a live writer', [/w && w\.terminate\(\)/]],
];
const exitLines = (src) => src.split('\n').map((l, i) => ({ l, i })).filter(({ l }) => /\binflight = null\b|\.parked\.(?:splice|shift)\(|return 'unposted'|function stop\(\) \{/.test(l));
const exitFindings = (src) => {
  const found = exitLines(src), bad = [];
  const owners = found.map(({ l, i }) => EXITS.filter(([piece]) => { const at = src.indexOf(piece); if (at < 0) return false; const line0 = src.slice(0, at).split('\n').length - 1; const span = piece.split('\n').length; return i >= line0 && i < line0 + span; }));
  found.forEach(({ l, i }, k) => { if (owners[k].length !== 1) bad.push(`line ${i + 1} «${l.trim().slice(0, 90)}» — ${owners[k].length ? 'named twice' : 'A MADE JOB LEAVES ITS LANE HERE, NAMED BY NO ROW (the landing, fail, dropped?)'}`); });
  for (const [piece] of EXITS) { const n = src.split(piece).length - 1; if (n !== 1) bad.push(`row «${piece.trim().slice(0, 60)}» found ${n} times`); }
  // r12667 R6: A ROW PINS THE END ITS PLACE MEETS — each end read near its piece (or, an end in another function, in the file): a removed call red
  for (const [piece, , ends = []] of EXITS) { const at = src.indexOf(piece); if (at < 0) continue; const near = src.slice(Math.max(0, at - 600), at + piece.length + 1500);
    for (const e of ends) { const re = e instanceof RegExp ? e : e.file; const hay = e instanceof RegExp ? near : src; if (!re.test(hay)) bad.push(`row «${piece.trim().slice(0, 60)}» — ITS END IS GONE (${re.source.slice(0, 60)})`); } }
  return { n: found.length, bad };
};
{ const f = exitFindings(SW_SRC);
  ok(f.bad.length === 0 && f.n === EXITS.length, `A7 every one of the writer's ${f.n} exits of a job from a lane is a row with the end it meets (${EXITS.length} rows)`, f.bad.join(' · '));
  const planted = anchored(SW_SRC, '  function goMain(l, why) {', "  function goMain(l, why) {\n    if (l.inflight && l.inflight.name === '-never-') l.inflight = null;   // a fifth road, planted", 'a7-planted');
  const g = exitFindings(planted);
  ok(g.bad.some((b) => /NAMED BY NO ROW/.test(b)), 'A7 RED — a planted fifth exit (a job taken off its lane by a line no row names) is red BY NAME', g.bad.join(' · '));
  const cut = anchored(SW_SRC, "dropped(s, f.since, 'its thread was lost', { posted: true });", "{ if (!s.dirty) { s.dirty = true; s.dirtySince = f.since; } }", 'a7-end-cut');
  const h = exitFindings(cut);
  ok(h.bad.some((b) => /ITS END IS GONE/.test(b) && /requeueInflight/.test(b)), 'A7 RED (r12667 R6) — the lost thread\'s DROP CALL taken away at its place: the row stands but ITS END IS GONE, red by name', h.bad.join(' · ')); }


// ── A4 · (r12667 R6) THE SIDELINED THREAD LOST: a store on the answer lane held past the sideline's second, sidelined by another answer
//    store's flush, then its thread ends after its rename (maybe landed): the store HEARS it (posted), the twin made again lands ────────
console.log('A4 the sidelined thread lost (posted)');
const sceneSide = async (SWmod, tag) => { const { W, S, dir } = writerOf(SWmod, tag);
  const H = path.join(dir, 'hung.json'), D = path.join(dir, 'door.json');
  const h = kindOne(W, H, 'hung.write'); W.dirty(H, { answers: true, urgent: true });   // the answer lane from its first write
  S.holdUntil('hung.json'); S.dieAfter('hung.json'); h.change('{"h":1}\n');
  await waitFor(() => inflight(W, H) && S.applied('hung.json').includes('hold'), 5000, 'the answer lane\'s write held');
  await sleep(1150);   // past SIDELINE_AFTER_MS (1 s): the next answer store's flush sidelines the held thread
  W.dirty(D, { name: 'door.write', makeDir: true, answers: true, urgent: true, produce: () => '{"d":1}\n' });
  W.flushSync([D], { budgetMs: 30000 });   // it returns at its landing, on a thread started for it (r15353: half a second was the machine's to miss)
  S.unhold('hung.json');   // the sidelined thread writes, then ENDS before its answer (maybe landed)
  await waitFor(() => h.heard.length >= 1, 5000, 'the sidelined thread\'s end heard');
  const later = await W.durable(H, { timeoutMs: 3000 });
  return { heard: h.heard.slice(0, 1), later, onDisk: onDisk(H), door: onDisk(D), makes: h.makes };
};
{ const r = await sceneSide(SWm, 'a4');
  ok(r.door === '{"d":1}\n' && r.heard.length === 1 && r.heard[0].code === 'EDROPPED' && r.heard[0].road === 'its sidelined thread was lost' && r.heard[0].posted === true && r.later === true && r.onDisk === '{"h":1}\n' && r.makes === 2,
    'A4 a store sidelined on the answer lane whose thread ENDED after its rename: heard EDROPPED «its sidelined thread was lost», POSTED; the twin made again landed — ONE result on disk', r); }

// ── A8 · (r12667 R6) A THREAD LOST AFTER ITS RENAME, A SECOND CHANGE BEFORE THE RE-MAKE: older bytes never over newer ────────────────────
console.log('A8 lost after the rename, a second change before the re-make');
{ const { W, S, dir } = writerOf(SWm, 'a8'); const Y = path.join(dir, 'y.json');
  S.dieAfter('y.json');
  const y = kindOne(W, Y, 'y.write');
  const hear0 = y.hand; let changed = false;
  y.change('{"y":1}\n');
  await waitFor(() => y.heard.length >= 1, 5000, 'the loss heard');
  if (!changed) { changed = true; y.change('{"y":2}\n'); }   // the second change, in the turn the loss is heard — before the re-make
  const later = await W.durable(Y, { timeoutMs: 3000 });
  await sleep(30);
  ok(y.heard[0].posted === true && later === true && onDisk(Y) === '{"y":2}\n', 'A8 the thread lost AFTER its rename (y:1 maybe on disk), a second change before the re-make: the FILE holds y:2 — older bytes never over newer', { heard: y.heard, disk: onDisk(Y), makes: y.makes }); void hear0; }

// ── A9 · (r12667 R6, R5) A DROP AFTER A DROP UNDER A LONG HOLD — one line, the producer not in a tight loop; a landing, then a new episode ─
console.log('A9 a drop after a drop: one line an episode, no tight loop');
{ const ctx = writerOf(SWm, 'a9'); const { W, dir, said } = ctx; const Y = path.join(dir, 'y.json');
  let L = await heldLane(ctx);
  const y = kindOne(W, Y, 'y.write'); y.change('{"y":1}\n');
  L.drop(Y); await sleep(150); L.drop(Y); await sleep(150);
  const ep1 = { lines: said.filter((l) => /y\.write: a write it made was not posted/.test(l)).length, makes: y.makes };
  await L.release(); await W.durable(Y, { timeoutMs: 3000 });
  L = await heldLane(ctx); y.change('{"y":2}\n'); L.drop(Y);
  const ep2 = { lines: said.filter((l) => /y\.write: a write it made was not posted/.test(l)).length };
  await L.release(); await W.durable(Y, { timeoutMs: 3000 });
  ok(ep1.lines === 1 && ep1.makes === 2 && ep2.lines === 2 && onDisk(Y) === '{"y":2}\n',
    'A9 two drops under one long hold: ONE line (an episode), the producer made only by each flush (2 — never a tight loop); after a landing a new episode is said again (R5); the file holds the last', { ep1, ep2 }); }

// ── A10 · (r12667 R6) A WAITER ACROSS A DROP, THEN A REAL FAILURE: false, failed ─────────────────────────────────────────────────────────
console.log('A10 a waiter across a drop, then a real failure');
{ const ctx = writerOf(SWm, 'a10'); const { W, S, dir } = ctx; const Y = path.join(dir, 'y.json');
  const L = await heldLane(ctx);
  const y = kindOne(W, Y, 'y.write'); y.change('{"y":1}\n');
  let ans = 'unanswered'; const p = W.durable(Y, { timeoutMs: 5000, answer: (v) => { ans = v; } });
  L.drop(Y);
  const atDrop = ans;
  S.failOn('y.json', true);
  await L.release();
  const end = await p; const why = W.whyNotDurable(Y);
  S.failOn('y.json', false);
  ok(atDrop === 'unanswered' && end === false && !!why && why.why === 'failed', 'A10 a waiter not answered at the drop hears FALSE at the re-made write\'s real failure (failed, not queued)', { atDrop, end, why }); }

// ── A11 · (r12667 R4) A PERSON's ACT ACROSS A DROP IS NOT SLOWED: a paced store (a long debounce), a waiter standing — the re-made write is
//    the next one once the lane frees. RED: dropped() without the urgency line — the re-made write waits its pace, the waiter's bound passes ─
console.log('A11 a person\'s act across a drop is not slowed');
const sceneUrgent = async (SWmod, tag, boundMs) => {   // boundMs: the green's far from any machine's write time and under the pace of 60 s, the red's short (it is waited out)
  const ctx = writerOf(SWmod, tag); const { W, dir } = ctx; const Y = path.join(dir, 'y.json');
  const L = await heldLane(ctx);
  let owed = null; W.dirty(Y, { name: 'y.write', makeDir: true, debounceMs: 60000, produce: () => owed });
  owed = '{"y":1}\n';
  const p = W.durable(Y, { timeoutMs: boundMs });   // a person's act: its waiter (urgent)
  L.drop(Y);
  await L.release();
  return { landed: await p, disk: onDisk(Y) };
};
{ const r = await sceneUrgent(SWm, 'a11', 20000);
  ok(r.landed === true && r.disk === '{"y":1}\n', 'A11 a paced store (60 s debounce) whose waiter stands across a drop: the re-made write is the NEXT one — landed within the waiter\'s bound, long before its pace', r);
  const RED = redCopy('a11-red', "    if (!s.noCopy && s.waiters.length) { if (!s.urgent) s.urgentSince = now(); s.urgent = true; actRank(s); }", '    void 0;');
  const q = await sceneUrgent(RED, 'a11r', 1500);
  ok(q.landed === false, 'A11 RED — dropped() without the urgency line: the re-made write waits its pace and the waiter\'s bound passes («queued»)', q); }

partSaid('part A (the writer\'s roads)');


close(ok, { minCopies: 4 });
report();
