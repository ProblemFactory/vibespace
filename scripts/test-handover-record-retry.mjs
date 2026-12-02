#!/usr/bin/env node
// test-handover-record-retry — B-574d U3a (主开发 r6910 / r6915, lane lg-store-writes). THE HAND-OVER RECORD's OWN WRITE HEALS ON ITS OWN
// CLOCK. src/server/stash-handover.js persistDelivered writes data/stash-handover.json (the memory of delivered hand-overs) synchronously at
// each act; the release's failed write was ONE warn line with no retry — the next unrelated act was its only heal. Now: said once a spell,
// written again on its own clock (the module's `schedule`), slower against storage that holds the loop past the loop recorder's bound
// (doubled, capped, back to the start at the heal), counted in the loop's hour line under its own name, never in the same loop turn as the
// list's own write while that fails too (the list first), the heal and the stop each said once, a held memory writing nothing.
// FAST, in-process: the REAL modules over scratch folders; a placed refusal (and a placed stall) of the record's own write; the clock is
// the module's injected `schedule` (captured, run by hand); every red copy carries its witness (主开发 r5135 law 1).
//   R1 a failed record write: said once, a retry armed at 30 s; storage back, the retry lands it, the heal said once.
//      RED: the release's write (no retry: still not on disk once its storage is back)
//   R2 three failed retries: ONE spell line. RED: said at each try
//   R3 storage that answers SLOWLY (a stall placed in the write, past the suite's bound): the pace doubles a slow retry at a time, capped;
//      back to 30 s after the heal; each retry counted in the hour's counts. RED: the fixed pace planted back
//   R4 the list's write fails too: the record's retry waits for the list's next attempt and writes ONE TURN after it.
//      RED: the retry writing at its own tick — in the list's turn, before it
//   R5 the stop with a failure open: said once with what it costs; the clock writes nothing after it
//   R6 a HELD memory (its file unreadable at the start): nothing written, no clock armed, nothing said of a failure
//   R7 (主开发 r6960, the leg this unit exists for) a frame's originals restored while BOTH writes are refused; the record's refusal lifted
//      and its retry run from the captured clock (one turn after the list's next attempt); a new process on the same folder puts each
//      original back once, its start's line counting three. RED: the release's failed write (no retry): nothing put back
//   R8 the count of what was really pushed: the list already holds one of the owed ids at the start — the line says two.
//      RED: the count of what was handed (three)
// Run: node scripts/test-handover-record-retry.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import Module, { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const ROOT = scratchDir('hrr');
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* gone */ } });
const DP = 'src/server/conversation-deliver.js', SP = 'src/server/stash-handover.js';
const DELIVER = require(path.join(REPO, DP)), SH = require(path.join(REPO, SP)), LC = require(path.join(REPO, 'src/server/loop-counts.js'));
const AR = require(path.join(REPO, 'src/agent-routes.js')), JM_MODEL = require(path.join(REPO, 'src/job-model.js'));
const asModule = (rel, code) => { const abs = path.join(REPO, rel); const m = new Module(abs, null); m.filename = abs; m.paths = Module._nodeModulePaths(path.dirname(abs)); m._compile(code, abs); return m.exports; };
const copyOf = (rel, edits, name) => { let code = fs.readFileSync(path.join(REPO, rel), 'utf8'); for (const [a, b] of edits) code = anchored(code, a, b, name); return asModule(rel, code); };
const PLANTS = new Map();
globalThis.__hrrPlant = (n) => { PLANTS.set(n, (PLANTS.get(n) || 0) + 1); };
const MARK = (n) => `globalThis.__hrrPlant && globalThis.__hrrPlant(${JSON.stringify(n)}); `;
const redIf = (inForce, witness, cond, words, detail) => { if (inForce) return ok(cond, words, detail); console.log(`NOTE ⊘ SKIP: ${words} — NOT JUDGED: its plant was not read (${witness}; 主开发 r5135 law 1)`); return true; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// THE PLACED FAULTS: a rename onto one of FAIL throws EIO; the record's temp write stalls STALL_MS first when SLOW is set; every rename
// attempt of the two files is written down with the loop TURN it ran in (a setImmediate ticker counts the turns)
// U3b (主开发 r7856 / r7888): msg-stash.json is the STORE WRITER's — written on its own thread (the stand-in thread of
// scripts/fixtures/store-stand-writer.cjs, the REAL writeJob), its placed refusal that thread's; the LIST's ATTEMPT is written down in the
// loop turn its answer reaches the main thread (the writer's settle: the deliver's own «persist failed» line) — the record's rename as before
const STASH = 'msg-stash.json', MEMO = 'stash-handover.json';
const SWM = require(path.join(REPO, 'src/store-writer.js'));
const STAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs')).make(path.join(ROOT, 'stand'));
const FAIL = new (class extends Set { add(b) { if (b === STASH) STAND.failOn(STASH, true); return super.add(b); } delete(b) { if (b === STASH) STAND.failOn(STASH, false); return super.delete(b); } })(); let SLOW = 0;
const SAB = new Int32Array(new SharedArrayBuffer(4));
let turn = 0, ticking = false; const tick = () => { turn++; if (ticking) setImmediate(tick); };
const ATTEMPTS = [];
{ const rn = fs.renameSync, wf = fs.writeFileSync;
  fs.renameSync = function (from, to, ...a) { const b = path.basename(String(to)); if (b === MEMO) ATTEMPTS.push({ file: b, turn }); if (FAIL.has(b) && b !== STASH) throw Object.assign(new Error('a placed EIO at the rename'), { code: 'EIO' }); return rn.call(this, from, to, ...a); };
  fs.writeFileSync = function (p, ...a) { if (SLOW && path.basename(String(p)) === MEMO + '.tmp') Atomics.wait(SAB, 0, 0, SLOW); return wf.call(this, p, ...a); }; }

const T0 = Date.UTC(2026, 11, 1, 9, 0);   // made up
const cidOf = (n) => `cccccccc-0000-4000-8000-${String(n).padStart(12, '0')}`;
let seq = 0;
/** one process: the REAL delivery + the hand-over view; the view's clock is CAPTURED (a retry is run by hand); 0-ms steps run as they come */
function rig({ S = SH, holdBoundMs = null, dir = null } = {}) {
  const dataDir = dir || path.join(ROOT, `w-${++seq}`); fs.mkdirSync(dataDir, { recursive: true });
  const sessions = new Map(), live = new Set(), posts = [], said = [];
  const writer = SWM.create({ workerPath: STAND.path, log: { warn: () => { }, log: () => { }, error: () => { } } });
  const deliver = DELIVER.create({ writer,
    dataDir, activeSessions: sessions, serverSetting: () => undefined, retryClock: { now: () => T0, setTimeout: () => ({}), clearTimeout: () => { } }, log: (...a) => { if (/stash persist failed/.test(a.join(' '))) ATTEMPTS.push({ file: STASH, turn }); }, renderBatch: AR.renderMsgStash,
    peerMsg: { findPeer: (cid) => (live.has(cid) ? { name: cid, socketPath: '/dev/null', pid: process.pid } : null), postToPeer: async (peer, text) => { posts.push({ cid: peer.name, text }); return { ok: true, phase: 'written' }; }, postChannelEvent: async () => ({ ok: false }) },
    getHosts: () => null, getConvIndex: () => null, emitPeerCard: () => true,
    authorizeSpend: () => ({ ok: true, identity: { key: 'slot-1', name: 'Personal' }, hold: { id: 'h1' } }), noteSpend: () => { }, releaseSpend: () => { },
  });
  const clock = [];
  const schedule = (fn, ms) => { if (!ms) { const t = setTimeout(fn, 0); return t; } const t = { fn, ms }; clock.push(t); return t; };
  const words = { log: (...a) => said.push('L ' + a.join(' ')), warn: (...a) => said.push('W ' + a.join(' ')) };
  const view = S.create({ activeSessions: sessions, getDeliver: () => deliver, getJobs: () => null, getGroups: () => null, broadcastSessions: () => { }, renderMsgStash: AR.renderMsgStash, renderNotifStash: JM_MODEL.renderNotifStash, debounceMs: 5, log: words, now: () => T0, dataDir, schedule, ...(holdBoundMs != null ? { holdBoundMs } : {}) });
  const goLive = (cid) => { live.add(cid); sessions.set('w-' + cid, { claudeSessionId: cid, backendSessionId: cid, mode: 'chat', backend: 'claude', name: 'live', _isStreaming: false }); };
  /** the next retry the record's clock armed (its delay), run by hand */
  const runRetry = () => { const t = clock.shift(); if (!t) return null; t.fn(); return t.ms; };
  return { deliver, view, posts, said, clock, goLive, runRetry, dataDir, kill: () => { try { writer.stop(); } catch { } } };
}
/** a hand-over of one message on a live conversation — its record of delivery is the write under test */
const handOver = async (r, n) => { const cid = cidOf(n); r.deliver.stashFor(cid, { source: 'agent', kind: 'peer', fromName: 'a made-up peer', text: `a made-up message ${n}` }); r.goLive(cid); const h = await r.view.handOver('w-' + cid); if (!h || !h.ok) throw new Error('the hand-over did not post: ' + JSON.stringify(h).slice(0, 160)); return cid; };
/** a hand-over of THREE on a live conversation and its posted frame — then the frame handed back is restored by `echo()` */
const handOver3 = async (r, n) => { const cid = cidOf(n); for (let i = 0; i < 3; i++) r.deliver.stashFor(cid, { source: 'agent', kind: 'peer', fromName: 'a made-up peer', text: `a made-up original ${n}-${i}` }); r.goLive(cid); const h = await r.view.handOver('w-' + cid); if (!h || !h.ok) throw new Error('the hand-over did not post: ' + JSON.stringify(h).slice(0, 160)); await r.deliver.whenStashOnDisk({ timeoutMs: 5000 }); /* U3b: its drain handed — landed before a placed refusal */ return { cid, frame: r.posts[r.posts.length - 1].text }; };
const backIn = (r, cid, n) => [0, 1, 2].map((i) => r.deliver.stashEntries(cid).filter((e) => e && String(e.text || '').includes(`a made-up original ${n}-${i}`)).length);
const putBackLine = (r) => r.said.find((l) => /restore.* landed in the list/.test(l)) || '';
const records = (dir) => { try { return Object.keys(JSON.parse(fs.readFileSync(path.join(dir, MEMO), 'utf8'))).length; } catch { return 0; } };
const spells = (r) => r.said.filter((l) => /could not be saved to disk/.test(l)).length;
const heals = (r) => r.said.filter((l) => /is on disk again/.test(l)).length;
const stops = (r) => r.said.filter((l) => /the stop came while the memory/.test(l)).length;

// the U3a lines, word for word (the red copies plant the release's form back)
const CATCH_U3 = "    catch (e) { memFailed(e); return false; }\n";
const ONCE_U3 = "    if (!memFailing) {\n      memFailing = { at: now(), n: 0, code };\n";
const PACE_U3 = "    if (held > HOLD_BOUND_MS) memRetryEvery = Math.min(memRetryEvery * 2, MEM_RETRY_CAP_MS);   // slow storage: not asked again at the same pace\n";
const COUNT_U3 = "if (back.length) { const c0 = typeof d.stashCount === 'function' ? d.stashCount(rec.cid) : null; const k = d.restoreStash(rec.cid, back, { keptBy: 'handover' }); n += c0 != null ? Math.max(0, d.stashCount(rec.cid) - c0) : k; }";
const FIRST_U3 = "    if (h && h.error && !h.held && !h.owed && typeof d.afterStashWrite === 'function') { d.afterStashWrite(() => { if (!closed && memFailing) memRetryWrite(); }); return; }   // the list first, while ITS last write FAILED (r6960: not a write merely owed; a held list writes nothing: no wait)\n";

console.log('R1 a failed record write heals on its own clock');
{
  const run = async (S, tag) => {
    const r = rig({ S });
    FAIL.add(MEMO); try { await handOver(r, 1); } finally { FAIL.delete(MEMO); }
    const before = { disk: records(r.dataDir), spell: spells(r), armed: r.clock.map((t) => t.ms) };
    const ran = r.runRetry();
    return { ...before, ran, after: records(r.dataDir), heal: heals(r), left: r.clock.length, tag };
  };
  const r1 = await run(SH, 'r1');
  ok(r1.disk === 0 && r1.spell === 1 && r1.armed.join() === '30000' && r1.ran === 30000 && r1.after === 1 && r1.heal === 1 && r1.left === 0, `R1 A FAILED RECORD WRITE: said once (${r1.spell}), a retry armed at ${r1.armed.join()} ms; storage back, the retry lands it (${r1.after} record on disk), the heal said once (${r1.heal}), no clock left`, r1);
  PLANTS.clear();
  const r1x = await run(copyOf(SP, [[CATCH_U3, "    catch (e) { " + MARK('R1') + "log.warn?.(`[stash] the hand-over memory was not persisted: ${(e && e.message) || e}`); return false; }\n"]], 'the release write'), 'r1x');
  redIf((PLANTS.get('R1') || 0) > 0, `the copy's failed write ran ${PLANTS.get('R1') || 0} time(s)`, r1x.armed.length === 0 && r1x.after === 0, 'R1 RED CONTROL (the release\'s failed write: a warn line, no retry): nothing armed — still NOT on disk once its storage is back', r1x);
}

console.log('R2 a spell of failures is said once');
{
  const run = async (S) => {
    const r = rig({ S });
    FAIL.add(MEMO);
    try { await handOver(r, 2); r.runRetry(); r.runRetry(); r.runRetry(); } finally { FAIL.delete(MEMO); }
    return { spell: spells(r), failures: r.view.memoryHealth().failures, durable: r.view.memoryHealth().durable };
  };
  const r2 = await run(SH);
  ok(r2.spell === 1 && r2.failures === 4 && r2.durable === false, `R2 FOUR FAILED WRITES (the act's and three retries): ONE spell line (${r2.spell}); the health counts ${r2.failures}, not durable — read only`, r2);
  PLANTS.clear();
  const r2x = await run(copyOf(SP, [[ONCE_U3, "    if (" + MARK('R2').replace('; ', ' || ') + "true) {\n      memFailing = { at: now(), n: 0, code };\n"]], 'said at each try'));
  redIf((PLANTS.get('R2') || 0) > 0, `the copy's spell ran ${PLANTS.get('R2') || 0} time(s)`, r2x.spell === 4, 'R2 RED CONTROL (said at each try): four spell lines for one spell', r2x);
}

console.log('R3 storage that answers slowly is not asked again at the same pace');
{
  const run = async (S) => {
    const r = rig({ S, holdBoundMs: 40 });
    const c0 = LC.peek();
    FAIL.add(MEMO); SLOW = 60; const pace = [];
    try { await handOver(r, 3); for (let i = 0; i < 6; i++) pace.push(r.runRetry()); } finally { SLOW = 0; }
    const capped = r.clock[0] && r.clock[0].ms;
    FAIL.delete(MEMO); pace.push(r.runRetry());   // storage back: the heal
    const healedLeft = r.clock.length;
    FAIL.add(MEMO); try { await handOver(r, 4); } finally { FAIL.delete(MEMO); }   // a new spell starts at the start
    const c1 = LC.peek();
    return { pace, capped, healedLeft, again: r.clock.map((t) => t.ms), retries: c1.handoverRetries - c0.handoverRetries, max: c1.handoverRetryMaxMs };
  };
  const r3 = await run(SH);
  ok(r3.pace.slice(0, 6).join() === '30000,60000,120000,240000,480000,480000' && r3.capped === 480000 && r3.healedLeft === 0 && r3.again.join() === '30000' && r3.retries === 7 && r3.max >= 60, `R3 SLOW STORAGE (a ${60} ms stall placed in the write, past a ${40} ms bound): the pace ${r3.pace.slice(0, 6).join(' → ')} ms (capped at ${r3.capped}); healed, no clock left; the next spell starts at ${r3.again.join()}; ${r3.retries} retries counted, the longest ${Math.round(r3.max)} ms`, r3);
  PLANTS.clear();
  const r3x = await run(copyOf(SP, [[PACE_U3, "    " + MARK('R3') + "\n"]], 'the fixed pace'));
  redIf((PLANTS.get('R3') || 0) > 0, `the copy's pace line ran ${PLANTS.get('R3') || 0} time(s)`, r3x.pace.slice(0, 6).every((ms) => ms === 30000), 'R3 RED CONTROL (the fixed pace planted back): slow storage asked again every 30 s, however long each try held the loop', r3x);
}

console.log('R4 the list goes first — never the same loop turn');
{
  const run = async (S) => {
    const r = rig({ S });
    FAIL.add(MEMO); try { await handOver(r, 5); } finally { /* the record stays failing */ }
    FAIL.add(STASH);
    r.deliver.stashFor(cidOf(6), { source: 'agent', kind: 'peer', fromName: 'a made-up peer', text: 'a made-up message whose write fails' });   // the list's write fails too
    await sleep(5);   // resume from a timer: the turn ticker (check phase) then counts every turn after this one
    ATTEMPTS.length = 0; ticking = true; setImmediate(tick);
    try {
      r.runRetry();   // the record's retry tick, while the list fails
      r.deliver.stashFor(cidOf(7), { source: 'agent', kind: 'peer', fromName: 'a made-up peer', text: 'a second made-up message' });   // the list's next attempt, the same turn
      await sleep(30);
    } finally { ticking = false; FAIL.delete(STASH); FAIL.delete(MEMO); }
    const list = ATTEMPTS.find((a) => a.file === STASH), memo = ATTEMPTS.find((a) => a.file === MEMO);
    return { listTurn: list ? list.turn : null, memoTurn: memo ? memo.turn : null, order: ATTEMPTS.map((a) => a.file.replace('.json', '')).join(' → ') };
  };
  const r4 = await run(SH);
  ok(r4.listTurn !== null && r4.memoTurn !== null && r4.memoTurn > r4.listTurn && r4.order.startsWith('msg-stash'), `R4 BOTH FAILING: the list's attempt first (turn ${r4.listTurn}), the record's retry one turn after it (turn ${r4.memoTurn}) — ${r4.order}`, r4);
  PLANTS.clear();
  const r4x = await run(copyOf(SP, [[FIRST_U3, "    " + MARK('R4') + "\n"]], 'the retry at its own tick'));
  redIf((PLANTS.get('R4') || 0) > 0, `the copy's tick ran ${PLANTS.get('R4') || 0} time(s)`, r4x.memoTurn !== null && r4x.memoTurn === r4x.listTurn && r4x.order.startsWith('stash-handover'), 'R4 RED CONTROL (the retry writing at its own tick): the record\'s write and the list\'s in ONE turn, the record first', r4x);
}

console.log('R5 the stop with a failure open');
{
  const r = rig();
  FAIL.add(MEMO);
  try { await handOver(r, 7); r.view.close(); const n0 = ATTEMPTS.length; r.runRetry(); var after = ATTEMPTS.length - n0; } finally { FAIL.delete(MEMO); }
  const r5 = { stop: stops(r), afterClose: after };
  ok(r5.stop === 1 && r5.afterClose === 0, `R5 THE STOP WITH A FAILURE OPEN: said once with what it costs (${r5.stop}); the clock writes nothing after it (${r5.afterClose})`, r5);
}

console.log('R6 a held memory writes nothing and arms no clock');
{
  const dir = path.join(ROOT, `held-${++seq}`); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, MEMO), '{}');
  const f = path.resolve(path.join(dir, MEMO)), real = fs.readFileSync; let n = 0;
  fs.readFileSync = function (p, ...a) { if (typeof p === 'string' && path.resolve(p) === f && n < 1) { n++; throw Object.assign(new Error('a placed EIO at the read'), { code: 'EIO' }); } return real.call(this, p, ...a); };
  let r = null; try { r = rig({ dir }); } finally { fs.readFileSync = real; }
  const held = !!r.view.memoryHeld();
  await handOver(r, 8);
  const r6 = { held, clock: r.clock.length, spell: spells(r), bytes: fs.readFileSync(path.join(dir, MEMO), 'utf8') };
  ok(r6.held && r6.clock === 0 && r6.spell === 0 && r6.bytes === '{}', `R6 A HELD MEMORY (unreadable at the start: ${r6.held}): nothing written over its file, no clock armed (${r6.clock}), no failure said (${r6.spell})`, r6);
}

console.log('R7 the record heals on its clock while the list still refuses — a kill then: the originals come back once');
{
  const run = async (S, tag) => {
    const r = rig({ S }), { cid, frame } = await handOver3(r, 9);
    FAIL.add(STASH); FAIL.add(MEMO);
    let k = 0; try { k = r.view.restoreHandedOver(cid, frame, { kind: null }); } finally { FAIL.delete(MEMO); }   // both refused at the restore; the record's refusal lifted
    const armed = r.clock.map((t) => t.ms);
    await sleep(5);
    r.runRetry();   // the record's retry, from the captured clock — the list's last write failed, so it waits for the list's next attempt
    r.deliver.stashFor(cidOf(10), { source: 'agent', kind: 'peer', fromName: 'a made-up peer', text: 'a made-up message whose write fails' });
    await sleep(30);
    r.kill(); FAIL.delete(STASH);   // the KILL first: the first process's writer never lands its retry after it
    let owedOnDisk = 0; try { owedOnDisk = Object.values(JSON.parse(fs.readFileSync(path.join(r.dataDir, MEMO), 'utf8'))).filter((x) => x && x.msgOwed && x.msg && x.msg.length === 3).length; } catch { owedOnDisk = 0; }
    const r2 = rig({ dir: r.dataDir }); await sleep(40);   // the KILL: a new process over the same folder
    return { k, armed, owedOnDisk, back: backIn(r2, cid, 9), line: putBackLine(r2) };
  };
  const r7 = await run(SH, 'r7');
  ok(r7.k === 3 && r7.armed.join() === '30000' && r7.owedOnDisk === 1 && r7.back.join() === '1,1,1' && /— 3 messages put back/.test(r7.line), `R7 BOTH WRITES REFUSED AT THE RESTORE: the record's retry (armed at ${r7.armed.join()} ms) carried the owed marks to disk while the list still refused (${r7.owedOnDisk} record owing three); after a kill each original is back ONCE (${r7.back.join(',')}) — «${(r7.line.match(/— \d+ messages? put back/) || [''])[0]}»`, r7);
  PLANTS.clear();
  const r7x = await run(copyOf(SP, [[CATCH_U3, "    catch (e) { " + MARK('R7') + "log.warn?.(`[stash] the hand-over memory was not persisted: ${(e && e.message) || e}`); return false; }\n"]], 'the release write'), 'r7x');
  redIf((PLANTS.get('R7') || 0) > 0, `the copy's failed write ran ${PLANTS.get('R7') || 0} time(s)`, r7x.owedOnDisk === 0 && r7x.back.join() === '0,0,0', 'R7 RED CONTROL (the release\'s failed write, never retried): the owed marks never reach the disk — after a kill NOTHING is put back', r7x);
}

console.log('R8 the start\'s line counts what was really pushed');
{
  const run = async (S, tag) => {
    const r = rig({ S }), { cid, frame } = await handOver3(r, 11);
    FAIL.add(STASH); try { r.view.restoreHandedOver(cid, frame, { kind: null }); } finally { r.kill(); FAIL.delete(STASH); }   // the record owes three, on disk; the KILL before the refusal goes
    const rec = Object.values(JSON.parse(fs.readFileSync(path.join(r.dataDir, MEMO), 'utf8'))).find((x) => x && x.msgOwed);
    const one = rec && rec.msg && rec.msg[0];
    fs.writeFileSync(path.join(r.dataDir, STASH), JSON.stringify({ [cid]: [one] }));   // the list already holds ONE of the owed ids
    const r2 = rig({ S, dir: r.dataDir }); await sleep(40);
    return { held: !!one && !!one.sid, back: backIn(r2, cid, 11), line: putBackLine(r2) };
  };
  const r8 = await run(SH, 'r8');
  ok(r8.held && r8.back.join() === '1,1,1' && /— 2 messages put back/.test(r8.line), `R8 THE LIST ALREADY HOLDS ONE OWED ID: each original once (${r8.back.join(',')}) and the line counts what was pushed — «${(r8.line.match(/— \d+ messages? put back/) || [''])[0]}»`, r8);
  PLANTS.clear();
  const r8x = await run(copyOf(SP, [[COUNT_U3, "if (back.length) { " + MARK('R8') + "n += d.restoreStash(rec.cid, back); }"]], 'the count of what was handed'), 'r8x');
  redIf((PLANTS.get('R8') || 0) > 0, `the copy's count ran ${PLANTS.get('R8') || 0} time(s)`, /— 3 messages put back/.test(r8x.line), 'R8 RED CONTROL (the count of what was handed): the line says three though the list took two', r8x);
}

report();
