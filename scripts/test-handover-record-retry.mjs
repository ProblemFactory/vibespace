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
const FAIL = new Set(); let SLOW = 0;
const STASH = 'msg-stash.json', MEMO = 'stash-handover.json';
const SAB = new Int32Array(new SharedArrayBuffer(4));
let turn = 0, ticking = false; const tick = () => { turn++; if (ticking) setImmediate(tick); };
const ATTEMPTS = [];
{ const rn = fs.renameSync, wf = fs.writeFileSync;
  fs.renameSync = function (from, to, ...a) { const b = path.basename(String(to)); if (b === STASH || b === MEMO) ATTEMPTS.push({ file: b, turn }); if (FAIL.has(b)) throw Object.assign(new Error('a placed EIO at the rename'), { code: 'EIO' }); return rn.call(this, from, to, ...a); };
  fs.writeFileSync = function (p, ...a) { if (SLOW && path.basename(String(p)) === MEMO + '.tmp') Atomics.wait(SAB, 0, 0, SLOW); return wf.call(this, p, ...a); }; }

const T0 = Date.UTC(2026, 11, 1, 9, 0);   // made up
const cidOf = (n) => `cccccccc-0000-4000-8000-${String(n).padStart(12, '0')}`;
let seq = 0;
/** one process: the REAL delivery + the hand-over view; the view's clock is CAPTURED (a retry is run by hand); 0-ms steps run as they come */
function rig({ S = SH, holdBoundMs = null, dir = null } = {}) {
  const dataDir = dir || path.join(ROOT, `w-${++seq}`); fs.mkdirSync(dataDir, { recursive: true });
  const sessions = new Map(), live = new Set(), posts = [], said = [];
  const deliver = DELIVER.create({
    dataDir, activeSessions: sessions, serverSetting: () => undefined, retryClock: { now: () => T0, setTimeout: () => ({}), clearTimeout: () => { } }, log: () => { }, renderBatch: AR.renderMsgStash,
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
  return { deliver, view, posts, said, clock, goLive, runRetry, dataDir };
}
/** a hand-over of one message on a live conversation — its record of delivery is the write under test */
const handOver = async (r, n) => { const cid = cidOf(n); r.deliver.stashFor(cid, { source: 'agent', kind: 'peer', fromName: 'a made-up peer', text: `a made-up message ${n}` }); r.goLive(cid); const h = await r.view.handOver('w-' + cid); if (!h || !h.ok) throw new Error('the hand-over did not post: ' + JSON.stringify(h).slice(0, 160)); return cid; };
const records = (dir) => { try { return Object.keys(JSON.parse(fs.readFileSync(path.join(dir, MEMO), 'utf8'))).length; } catch { return 0; } };
const spells = (r) => r.said.filter((l) => /could not be saved to disk/.test(l)).length;
const heals = (r) => r.said.filter((l) => /is on disk again/.test(l)).length;
const stops = (r) => r.said.filter((l) => /the stop came while the memory/.test(l)).length;

// the U3a lines, word for word (the red copies plant the release's form back)
const CATCH_U3 = "    catch (e) { memFailed(e); return false; }\n";
const ONCE_U3 = "    if (!memFailing) {\n      memFailing = { at: now(), n: 0, code };\n";
const PACE_U3 = "    if (held > HOLD_BOUND_MS) memRetryEvery = Math.min(memRetryEvery * 2, MEM_RETRY_CAP_MS);   // slow storage: not asked again at the same pace\n";
const FIRST_U3 = "    if (h && h.error && !h.held && typeof d.afterStashWrite === 'function') { d.afterStashWrite(() => { if (!closed && memFailing) memRetryWrite(); }); return; }   // the list first, while ITS write fails (a held list writes nothing: no wait)\n";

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

report();
