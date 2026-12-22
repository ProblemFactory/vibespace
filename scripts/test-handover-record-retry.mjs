#!/usr/bin/env node
// test-handover-record-retry — B-574d (主开发 r6910 / r6915, then r15056; lane lg-store-writes). THE HAND-OVER MEMORY's OWN WRITE IS THE
// STORE WRITER's. data/stash-handover.json (the memory of delivered hand-overs) was written in place on the loop at each act, then (U3a) by a
// clock of the module's own after a failure. Now src/server/stash-handover.js persistDelivered HANDS it ('stash-handover.write', the
// writer's answer lane): the loop never writes it, a failed write is said once a spell and written again by the WRITER, the heal and the
// stop each said once, a held memory writes nothing, and a hand-over's wait for its record's landing is bounded.
// FAST, in-process: the REAL modules over scratch folders; msg-stash.json and stash-handover.json are written by the stand-in thread of
// scripts/fixtures/store-stand-writer.cjs (the REAL writeJob), their placed refusals and holds that thread's; a main-thread rename onto
// either is counted, and refused too while its refusal is placed (the red copies write in place); every red copy carries its witness
// (主开发 r5135 law 1).
// ONE WAIT HERE IS THE THING JUDGED (主开发 r15718): R1's — the writer's own clock writes a failed record again, by itself. Its least is that
// clock's first step after a failure, one second (src/store-pace.js RETRY_FLOOR_MS); R1's red stands beside it in the same second. Every other
// leg that needs the writer's NEXT try asks for it at once (`nextTry`: the writer's own flush of that one file, which reads no backoff).
//   R1 a failed record write: said once; storage back, the writer lands it by itself, the heal said once.
//      RED: the release's write (in place, a warn line, no retry: still not on disk once its storage is back, and the writer holds no write of it)
//   R2 two failed writes: ONE spell line. RED: said at each failure
//   R3 the loop writes the memory itself 0 times over a hand-over, a restore and a clear; what lands is 0600 over an older 0644 file.
//      RED: the release's write in place — on the loop at each act
//   R4 the record held by its storage past the hand-over's bound (0.1 s here, 3 s in the hub): the hand-over answers delivered, said once
//      with what it costs, and the record lands by itself after. RED: an unbounded wait — the hand-over waits the whole held write
//   R5 the stop with a failure open: said once with what it costs, however often the view is closed; the hand-over names the failed write as failed
//   R6 a HELD memory (its file unreadable at the start): nothing written over it, nothing said of a failure, the hand-over never waits
//   R7 (主开发 r6960) a frame's originals restored while BOTH writes are refused; the memory's refusal lifted, the writer lands the owed marks
//      while the list still refuses; a new process on the same folder puts each original back once, its start's line counting three.
//      RED: the release's failed write (no retry): nothing put back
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
import { roomyDoors } from './lib/door-budget.mjs';   // r15177: the deliverer's doors read a landing inside 500 ms — room on a loaded machine

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const ROOT = scratchDir('hrr');
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* gone */ } });
const DP = 'src/server/conversation-deliver.js', SP = 'src/server/stash-handover.js';
const DELIVER = require(path.join(REPO, DP)), SH = require(path.join(REPO, SP));
const AR = require(path.join(REPO, 'src/agent-routes.js')), JM_MODEL = require(path.join(REPO, 'src/job-model.js'));
const asModule = (rel, code) => { const abs = path.join(REPO, rel); const m = new Module(abs, null); m.filename = abs; m.paths = Module._nodeModulePaths(path.dirname(abs)); m._compile(code, abs); return m.exports; };
const copyOf = (rel, edits, name) => { let code = fs.readFileSync(path.join(REPO, rel), 'utf8'); for (const [a, b] of edits) code = anchored(code, a, b, name); return asModule(rel, code); };
const PLANTS = new Map();
globalThis.__hrrPlant = (n) => { PLANTS.set(n, (PLANTS.get(n) || 0) + 1); };
const MARK = (n) => `globalThis.__hrrPlant && globalThis.__hrrPlant(${JSON.stringify(n)}); `;
const redIf = (inForce, witness, cond, words, detail) => { if (inForce) return ok(cond, words, detail); console.log(`NOTE ⊘ SKIP: ${words} — NOT JUDGED: its plant was not read (${witness}; 主开发 r5135 law 1)`); return true; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** a FACT waited for (a landing, a word said), never a margin: bounded, and the bound answers false — the leg then says what is missing */
const until = async (fact, boundMs = 8000) => { const end = Date.now() + boundMs; for (;;) { if (fact()) return true; if (Date.now() >= end) return false; await sleep(5); } };

// THE PLACED FAULTS: FAIL names a file whose write is refused (EIO) — on the stand-in thread, and at a main-thread rename (what a red copy
// writes in place); every main-thread rename onto one of the two files is counted (R3: the loop's own writes)
const STASH = 'msg-stash.json', MEMO = 'stash-handover.json';
const SWM = require(path.join(REPO, 'src/store-writer.js'));
const STAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs')).make(path.join(ROOT, 'stand'));
const FAIL = new (class extends Set { add(b) { STAND.failOn(b, true); return super.add(b); } delete(b) { STAND.failOn(b, false); return super.delete(b); } })();
const RENAMES = new Map();
{ const rn = fs.renameSync;
  fs.renameSync = function (from, to, ...a) { const b = path.basename(String(to)); RENAMES.set(b, (RENAMES.get(b) || 0) + 1); if (FAIL.has(b)) throw Object.assign(new Error('a placed EIO at the rename'), { code: 'EIO' }); return rn.call(this, from, to, ...a); }; }

const T0 = Date.UTC(2026, 11, 1, 9, 0);   // made up
const cidOf = (n) => `cccccccc-0000-4000-8000-${String(n).padStart(12, '0')}`;
let seq = 0;
/** one process: the REAL delivery + the hand-over view over ONE store writer (as the hub's one shared writer) */
function rig({ S = SH, dir = null, claimLandMs = undefined } = {}) {
  const dataDir = dir || path.join(ROOT, `w-${++seq}`); fs.mkdirSync(dataDir, { recursive: true });
  const sessions = new Map(), live = new Set(), posts = [], said = [];
  const writer = roomyDoors(SWM.create({ workerPath: STAND.path, log: { warn: () => { }, log: () => { }, error: () => { } } }), STAND);
  const deliver = DELIVER.create({ writer,
    dataDir, activeSessions: sessions, serverSetting: () => undefined, retryClock: { now: () => T0, setTimeout: () => ({}), clearTimeout: () => { } }, log: () => { }, renderBatch: AR.renderMsgStash,
    peerMsg: { findPeer: (cid) => (live.has(cid) ? { name: cid, socketPath: '/dev/null', pid: process.pid } : null), postToPeer: async (peer, text) => { posts.push({ cid: peer.name, text }); return { ok: true, phase: 'written' }; }, postChannelEvent: async () => ({ ok: false }) },
    getHosts: () => null, getConvIndex: () => null, emitPeerCard: () => true,
    authorizeSpend: () => ({ ok: true, identity: { key: 'slot-1', name: 'Personal' }, hold: { id: 'h1' } }), noteSpend: () => { }, releaseSpend: () => { },
  });
  const words = { log: (...a) => said.push('L ' + a.join(' ')), warn: (...a) => said.push('W ' + a.join(' ')) };
  const view = S.create({ activeSessions: sessions, getDeliver: () => deliver, getJobs: () => null, getGroups: () => null, broadcastSessions: () => { }, renderMsgStash: AR.renderMsgStash, renderNotifStash: JM_MODEL.renderNotifStash, debounceMs: 5, log: words, now: () => T0, dataDir, writer, ...(claimLandMs != null ? { claimLandMs } : {}) });
  const goLive = (cid) => { live.add(cid); sessions.set('w-' + cid, { claudeSessionId: cid, backendSessionId: cid, mode: 'chat', backend: 'claude', name: 'live', _isStreaming: false }); };
  const memo = path.join(dataDir, MEMO);
  /** the writer's next try of the memory, asked now: true = there was one to make (a red copy that writes in place never handed the writer any) */
  const nextTry = () => { const owed = writer.pending(memo); writer.flushSync([memo]); return owed; };
  return { deliver, view, posts, said, goLive, dataDir, owed: () => writer.pending(memo), nextTry, kill: () => { try { writer.stop(); } catch { } } };
}
/** a hand-over of `count` messages on a live conversation — its record of delivery is the write under test. → {cid, frame, h} */
const handOver = async (r, n, count = 1) => {
  const cid = cidOf(n);
  for (let i = 0; i < count; i++) r.deliver.stashFor(cid, { source: 'agent', kind: 'peer', fromName: 'a made-up peer', text: `a made-up original ${n}-${i}` });
  r.goLive(cid);
  const h = await r.view.handOver('w-' + cid);
  if (!h || !h.ok) throw new Error('the hand-over did not post: ' + JSON.stringify(h).slice(0, 160));
  await r.deliver.whenStashOnDisk({ timeoutMs: 5000 });   // its drain handed — landed before a placed refusal of the list
  return { cid, h, frame: r.posts[r.posts.length - 1].text };
};
const backIn = (r, cid, n) => [0, 1, 2].map((i) => r.deliver.stashEntries(cid).filter((e) => e && String(e.text || '').includes(`a made-up original ${n}-${i}`)).length);
const putBackLine = (r) => r.said.find((l) => /restore.* landed in the list/.test(l)) || '';
const memoOf = (dir) => { try { return JSON.parse(fs.readFileSync(path.join(dir, MEMO), 'utf8')); } catch { return {}; } };
const records = (dir) => Object.keys(memoOf(dir)).length;
const owing = (dir) => Object.values(memoOf(dir)).filter((x) => x && x.msgOwed && x.msg && x.msg.length === 3).length;
const count = (r, re) => r.said.filter((l) => re.test(l)).length;
const spells = (r) => count(r, /the memory of delivered hand-overs could not be saved to disk \(EIO\)/);
const heals = (r) => count(r, /the memory of delivered hand-overs is on disk again/);
const stops = (r) => count(r, /the stop came while the memory/);

// the writer's road, word for word (the red copies plant the release's in-place form back)
const HAND = "    SW().dirty(file, { name: 'stash-handover.write', produce: memProduce, onWritten: memWritten, mode: 0o600, rank: 0, urgent: true, answers: true });\n    return true;";
const IN_PLACE = (n) => "    " + MARK(n) + "try { fs.writeFileSync(file + '.tmp', memProduce(), { mode: 0o600 }); fs.renameSync(file + '.tmp', file); return true; } catch (e) { log.warn?.(`[stash] the hand-over memory was not persisted: ${(e && e.message) || e}`); return false; }";
const ONCE = "    if (!memFailing) {\n      memFailing = { at: now(), n: 0, code };\n";
const BOUND = "    try { ok = await whenMemoryOnDisk({ timeoutMs: claimLandMs }); } catch { ok = false; }";
const COUNT_U3 = "if (back.length) { const c0 = typeof d.stashCount === 'function' ? d.stashCount(rec.cid) : null; const k = d.restoreStash(rec.cid, back, { keptBy: 'handover' }); n += c0 != null ? Math.max(0, d.stashCount(rec.cid) - c0) : k; }";

console.log('R1 a failed record write is written again by the store writer');
{
  const failed = async (r) => { const { h } = await handOver(r, 1); return { ok: !!h.ok, disk: records(r.dataDir), spell: spells(r) }; };
  // the red copy first: its write failed BEFORE the product's, so once the writer's own retry has landed the product's (its floor 1 s) the red's
  // storage has been back as long, and one wait judges the two
  PLANTS.clear();
  const x = rig({ S: copyOf(SP, [[HAND, IN_PLACE('R1')]], 'the release write') }), r = rig();
  let r1 = null, r1x = null;
  try {
    FAIL.add(MEMO); try { r1x = await failed(x); r1 = await failed(r); } finally { FAIL.delete(MEMO); }
    const landed = await until(() => records(r.dataDir) === 1); await until(() => heals(r) > 0, 2000);
    r1 = { ...r1, landed, after: records(r.dataDir), heal: heals(r) }; r1x = { ...r1x, beside: landed, after: records(x.dataDir), owed: x.owed() };
  } finally { x.kill(); r.kill(); }
  ok(r1.ok && r1.disk === 0 && r1.spell === 1 && r1.after === 1 && r1.heal === 1, `R1 A FAILED RECORD WRITE: the hand-over answers delivered (${r1.ok}), said once (${r1.spell}); storage back, the writer lands it by itself (${r1.after} record on disk), the heal said once (${r1.heal})`, r1);
  redIf((PLANTS.get('R1') || 0) > 0, `the copy's write ran ${PLANTS.get('R1') || 0} time(s)`, r1x.beside && r1x.after === 0 && !r1x.owed, 'R1 RED CONTROL (the release\'s failed write: in place, a warn line, no retry): still NOT on disk when the writer\'s own retry beside it has landed, its storage back as long; the writer holds no write of it', r1x);
}

console.log('R2 a spell of failures is said once');
{
  const run = async (S) => {
    const r = rig({ S });
    try {
      FAIL.add(MEMO);
      try { await handOver(r, 2); await until(() => spells(r) >= 1); r.nextTry(); await until(() => (r.view.memoryHealth().failures >= 2) || spells(r) >= 2); } finally { FAIL.delete(MEMO); }   // the act's write and the writer's next try, asked now (its own clock's is R1's)
      const m = r.view.memoryHealth();
      return { spell: spells(r), failures: m.failures, durable: m.durable, error: m.error };
    } finally { r.kill(); }
  };
  const r2 = await run(SH);
  ok(r2.spell === 1 && r2.failures >= 2 && r2.durable === false && r2.error === 'EIO', `R2 TWO FAILED WRITES (the act's and the writer's next try): ONE spell line (${r2.spell}); the health counts ${r2.failures}, not durable (${r2.error}) — read only`, r2);
  PLANTS.clear();
  const r2x = await run(copyOf(SP, [[ONCE, "    if (" + MARK('R2').replace('; ', ' || ') + "true) {\n      memFailing = { at: now(), n: 0, code };\n"]], 'said at each failure'));
  redIf((PLANTS.get('R2') || 0) > 0, `the copy's spell ran ${PLANTS.get('R2') || 0} time(s)`, r2x.spell >= 2, 'R2 RED CONTROL (said at each failure): two spell lines for one spell', r2x);
}

console.log('R3 the loop writes the memory itself at no act; what lands is 0600');
{
  const run = async (S) => {
    const dir = path.join(ROOT, `mode-${++seq}`); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, MEMO), '{}', { mode: 0o644 }); fs.chmodSync(path.join(dir, MEMO), 0o644);
    const r = rig({ S, dir });
    try {
      RENAMES.clear();
      const { cid, frame } = await handOver(r, 3, 3), press = RENAMES.get(MEMO) || 0;
      const k = r.view.restoreHandedOver(cid, frame, { kind: null }), restore = (RENAMES.get(MEMO) || 0) - press;
      r.deliver.redactStash((e) => (String((e && e.text) || '').includes('hand-over') ? { text: 'x' } : null), {}); const all = RENAMES.get(MEMO) || 0;
      await r.view.whenMemoryOnDisk({ timeoutMs: 5000 });
      return { k, press, restore, all, records: records(dir), mode: (fs.statSync(path.join(dir, MEMO)).mode & 0o777).toString(8) };
    } finally { r.kill(); }
  };
  const r3 = await run(SH);
  ok(r3.k === 3 && r3.press === 0 && r3.restore === 0 && r3.all === 0 && r3.records === 1 && r3.mode === '600', `R3 THE LOOP's OWN WRITES OF THE MEMORY: a hand-over ${r3.press}, its frame's restore ${r3.restore}, ${r3.all} in all — each handed to the writer, landed (${r3.records} record), ${r3.mode} over an older 644 file`, r3);
  PLANTS.clear();
  const r3x = await run(copyOf(SP, [[HAND, IN_PLACE('R3')]], 'the release in place'));
  redIf((PLANTS.get('R3') || 0) > 0, `the copy's write ran ${PLANTS.get('R3') || 0} time(s)`, r3x.press === 1 && r3x.restore >= 1, `R3 RED CONTROL (the release's write in place): on the loop at the hand-over (${r3x.press}) and at the restore (${r3x.restore})`, r3x);
}

console.log('R4 the hand-over\'s wait for its record is bounded');
{
  const run = async (S, bound) => {
    const r = rig({ S, claimLandMs: 100 });
    try {
      STAND.clearApplied(MEMO); STAND.holdUntil(MEMO);   // PLACED: the record's write held by its storage until this leg removes the hold
      const p = handOver(r, 4, 3); let done = null; p.then((x) => { done = x; }, (e) => { done = { h: { ok: false, error: String(e && e.message) } }; });
      await until(() => !!done || STAND.applied(MEMO).includes('hold')); const answered = await until(() => !!done, bound);   // the bound runs from the hold: the write has reached its storage
      const at = { answered, held: STAND.applied(MEMO).includes('hold'), disk: records(r.dataDir), left: r.deliver.stashEntries(cidOf(4)).length };
      STAND.unhold(MEMO); await p; const landed = await until(() => records(r.dataDir) === 1);
      return { ...at, ok: !!(done && done.h && done.h.ok), landed, said: count(r, /the record of hand-over \S+ is not on disk within 0\.1 s — held in memory, written by itself/) };
    } finally { STAND.unhold(MEMO); r.kill(); }
  };
  const r4 = await run(SH, 8000);
  ok(r4.answered && r4.held && r4.disk === 0 && r4.left === 0 && r4.ok && r4.landed && r4.said === 1, `R4 THE BOUND: the record still held by its storage (${r4.held}, ${r4.disk} on disk), the hand-over answers delivered and the list lets go (${r4.left} left), said once (${r4.said}); the record lands by itself after (${r4.landed})`, r4);
  PLANTS.clear();
  const r4x = await run(copyOf(SP, [[BOUND, "    try { " + MARK('R4') + "ok = await whenMemoryOnDisk({ timeoutMs: 1e9 }); } catch { ok = false; }"]], 'an unbounded wait'), 400);
  redIf((PLANTS.get('R4') || 0) > 0, `the copy's wait ran ${PLANTS.get('R4') || 0} time(s)`, !r4x.answered && r4x.held && r4x.left === 3 && r4x.said === 0, 'R4 RED CONTROL (an unbounded wait): four bounds later the hand-over still has no answer, nothing said', r4x);
}

console.log('R5 the stop with a failure open');
{
  const r = rig();
  FAIL.add(MEMO);
  let r5 = null;
  try { await handOver(r, 5); r.view.close(); r.view.close(); r5 = { stop: stops(r), failed: count(r, /the record of hand-over \S+ could not be written \(\w+\) — held in memory/), late: count(r, /the record of hand-over \S+ is not on disk within/), line: (r.said.find((l) => /the stop came while/.test(l)) || '').slice(0, 260) }; } finally { r.kill(); FAIL.delete(MEMO); }
  ok(r5.failed === 1 && r5.late === 0, `R5 A FAILED WRITE IS SAID AS FAILED (${r5.failed}), never as late (${r5.late})`, r5);
  ok(r5.stop === 1 && /1 record lost with this stop unless its last write lands/.test(r5.line), `R5 THE STOP WITH A FAILURE OPEN: said once with what it costs (${r5.stop}, the view closed twice)`, r5);
}

console.log('R6 a held memory writes nothing, says no failure, and holds no hand-over');
{
  const dir = path.join(ROOT, `held-${++seq}`); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, MEMO), '{}');
  const f = path.resolve(path.join(dir, MEMO)), real = fs.readFileSync; let n = 0;
  fs.readFileSync = function (p, ...a) { if (typeof p === 'string' && path.resolve(p) === f && n < 1) { n++; throw Object.assign(new Error('a placed EIO at the read'), { code: 'EIO' }); } return real.call(this, p, ...a); };
  let r = null; try { r = rig({ dir }); } finally { fs.readFileSync = real; }
  try {
    const held = !!r.view.memoryHeld();
    const { h } = await handOver(r, 6);
    const onDisk = await r.view.whenMemoryOnDisk({ timeoutMs: 200 });
    const r6 = { held, ok: h.ok, onDisk, spell: spells(r), late: count(r, /the record of hand-over \S+ (is not on disk within|could not be written)/), bytes: fs.readFileSync(path.join(dir, MEMO), 'utf8') };
    ok(r6.held && r6.ok && r6.onDisk === false && r6.spell === 0 && r6.late === 0 && r6.bytes === '{}', `R6 A HELD MEMORY (unreadable at the start: ${r6.held}): the hand-over delivered (${r6.ok}), nothing written over the file, no failure said (${r6.spell} + ${r6.late})`, r6);
  } finally { r.kill(); }
}

console.log('R7 the owed marks land while the list still refuses — a kill then: the originals come back once');
{
  const run = async (S, red) => {
    let tried = false; const r = rig({ S }), { cid, frame } = await handOver(r, 9, 3);
    await r.view.whenMemoryOnDisk({ timeoutMs: 5000 });
    FAIL.add(STASH); FAIL.add(MEMO);
    let k = 0, failed = false;
    try { k = r.view.restoreHandedOver(cid, frame, { kind: null }); failed = await until(() => (red ? count(r, /was not persisted/) : r.view.memoryHealth().failures) > 0); } finally { FAIL.delete(MEMO); }   // both refused at the restore; then the memory's refusal lifted
    tried = r.nextTry(); if (tried) await until(() => owing(r.dataDir) === 1);   // the writer's next try, the list still refusing (asked now: its own clock's is R1's); the red copy handed the writer nothing, so there is none to make
    r.kill(); FAIL.delete(STASH);   // the KILL first: the first process's writer never lands the list after it
    const owedOnDisk = owing(r.dataDir);
    const r2 = rig({ dir: r.dataDir });
    try { await until(() => backIn(r2, cid, 9).every((x) => x > 0), red ? 100 : 2000); return { k, failed, tried, owedOnDisk, back: backIn(r2, cid, 9), line: putBackLine(r2) }; } finally { r2.kill(); }
  };
  const r7 = await run(SH, false);
  ok(r7.k === 3 && r7.failed && r7.tried && r7.owedOnDisk === 1 && r7.back.join() === '1,1,1' && /— 3 messages put back/.test(r7.line), `R7 BOTH WRITES REFUSED AT THE RESTORE: the writer carried the owed marks to disk while the list still refused (${r7.owedOnDisk} record owing three); after a kill each original is back ONCE (${r7.back.join(',')}) — «${(r7.line.match(/— \d+ messages? put back/) || [''])[0]}»`, r7);
  PLANTS.clear();
  const r7x = await run(copyOf(SP, [[HAND, IN_PLACE('R7')]], 'the release write'), true);
  redIf((PLANTS.get('R7') || 0) > 0, `the copy's failed write ran ${PLANTS.get('R7') || 0} time(s)`, r7x.failed && !r7x.tried && r7x.owedOnDisk === 0 && r7x.back.join() === '0,0,0', 'R7 RED CONTROL (the release\'s failed write, never retried): the owed marks never reach the disk — after a kill NOTHING is put back', r7x);
}

console.log('R8 the start\'s line counts what was really pushed');
{
  const run = async (S) => {
    const r = rig({ S }), { cid, frame } = await handOver(r, 11, 3);
    FAIL.add(STASH); try { r.view.restoreHandedOver(cid, frame, { kind: null }); await until(() => owing(r.dataDir) === 1); } finally { r.kill(); FAIL.delete(STASH); }   // the record owes three, on disk; the KILL before the refusal goes
    const rec = Object.values(memoOf(r.dataDir)).find((x) => x && x.msgOwed);
    const one = rec && rec.msg && rec.msg[0];
    fs.writeFileSync(path.join(r.dataDir, STASH), JSON.stringify({ [cid]: [one] }));   // the list already holds ONE of the owed ids
    const r2 = rig({ S, dir: r.dataDir });
    try { await until(() => !!putBackLine(r2)); return { held: !!one && !!one.sid, back: backIn(r2, cid, 11), line: putBackLine(r2) }; } finally { r2.kill(); }
  };
  const r8 = await run(SH);
  ok(r8.held && r8.back.join() === '1,1,1' && /— 2 messages put back/.test(r8.line), `R8 THE LIST ALREADY HOLDS ONE OWED ID: each original once (${r8.back.join(',')}) and the line counts what was pushed — «${(r8.line.match(/— \d+ messages? put back/) || [''])[0]}»`, r8);
  PLANTS.clear();
  const r8x = await run(copyOf(SP, [[COUNT_U3, "if (back.length) { " + MARK('R8') + "n += d.restoreStash(rec.cid, back); }"]], 'the count of what was handed'));
  redIf((PLANTS.get('R8') || 0) > 0, `the copy's count ran ${PLANTS.get('R8') || 0} time(s)`, /— 3 messages put back/.test(r8x.line), 'R8 RED CONTROL (the count of what was handed): the line says three though the list took two', r8x);
}

report();
