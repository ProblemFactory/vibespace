#!/usr/bin/env node
// test-list-answers — B-574d U5 (主开发 r6989, lane lg-store-writes). THE LIST's ANSWERS ARE TRUE AT EVERY DOOR (the chain's second law,
// r6888: «what a producer is told is true»). msg-stash.json (the messages waiting for a conversation) is written synchronously by each door
// that changes it; stashFor already answers what its write did (stored, «not on disk» with its why). Four doors answered the same whatever
// the write did — now each answers what it did, beside the field its readers already read (an older reader behaves as on the release):
//   L1 stashSlot (wait-watch's one waiting entry a sender): {filed} alone → {filed, stored, why}.  RED: the release's answer («filed» alone)
//   L2 wait-watch's count says BOTH numbers (on disk, in memory only) and never a sum read as «delivered» — `senders` stays as at the release.
//      RED: the release's count (one number; nothing said)
//   L3 the ladder's fell-at-once answer (the park full of held wakes): «its words are in the stash», stashed: true — now with the list's own
//      answer to the fall (stored, storeWhy; «in memory only, not on disk yet»).  RED: the release's answer (stashed: true alone)
//   L4 the restore's 'unwritten' words on the HAND-OVER road: «lost if VibeSpace restarts» — the record keeps the originals too. A frame just
//      handed back (r15056: the record's own write is HANDED, not landed yet): «the hand-over memory holds them too and is being written»,
//      kept: 'handover-handed'; a start's put-back (the owed marks read FROM the disk): «keeps them on disk, owed», kept: 'handover'.
//      RED: the release's restore (lost)
//   L5 the held memory's echo keep: «kept as itself» whatever stashFor answered — now «in memory only, not on disk yet» when it did not land.
//      RED: the release's words
// FAST, in-process: the REAL modules over scratch folders; a placed EIO at the list's rename is a write that fails; every red copy carries
// its witness (主开发 r5135 law 1).
// Run: node scripts/test-list-answers.mjs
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
const ROOT = scratchDir('lans');
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* gone */ } });
const DP = 'src/server/conversation-deliver.js', SP = 'src/server/stash-handover.js', WP = 'src/server/wait-watch.js';
const DELIVER = require(path.join(REPO, DP)), SH = require(path.join(REPO, SP)), WATCH = require(path.join(REPO, WP));
const AR = require(path.join(REPO, 'src/agent-routes.js')), JM_MODEL = require(path.join(REPO, 'src/job-model.js'));
const asModule = (rel, code) => { const abs = path.join(REPO, rel); const m = new Module(abs, null); m.filename = abs; m.paths = Module._nodeModulePaths(path.dirname(abs)); m._compile(code, abs); return m.exports; };
const copyOf = (rel, edits, name) => { let code = fs.readFileSync(path.join(REPO, rel), 'utf8'); for (const [a, b] of edits) code = anchored(code, a, b, name); return asModule(rel, code); };
const PLANTS = new Map();
globalThis.__lansPlant = (n) => { PLANTS.set(n, (PLANTS.get(n) || 0) + 1); };
const MARK = (n) => `globalThis.__lansPlant && globalThis.__lansPlant(${JSON.stringify(n)}); `;
const redIf = (inForce, witness, cond, words, detail) => { if (inForce) return ok(cond, words, detail); console.log(`NOTE ⊘ SKIP: ${words} — NOT JUDGED: its plant was not read (${witness}; 主开发 r5135 law 1)`); return true; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// U3b (主开发 r7856 / r7888): msg-stash.json is the store writer's — its placed refusal is its thread's (the stand-in thread of
// scripts/fixtures/store-stand-writer.cjs, the REAL writeJob); the hand-over memory's too (r15056)
const STASH = 'msg-stash.json', MEMO = 'stash-handover.json';
const SWM = require(path.join(REPO, 'src/store-writer.js'));
const STAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs')).make(path.join(ROOT, 'stand'));
const FAIL = new (class extends Set { add(b) { STAND.failOn(b, true); return super.add(b); } delete(b) { STAND.failOn(b, false); return super.delete(b); } })();
const cidOf = (n) => `dddddddd-0000-4000-8000-${String(n).padStart(12, '0')}`;
let seq = 0;
/** one process: the REAL delivery + the hand-over view over a scratch folder; `refuse` = the spend gate's held answer */
function rig({ D = DELIVER, S = SH, dir = null } = {}) {
  const dataDir = dir || path.join(ROOT, `w-${++seq}`); fs.mkdirSync(dataDir, { recursive: true });
  const sessions = new Map(), live = new Set(), posts = [], said = [], events = [];
  const R = { refuse: null };
  const writer = roomyDoors(SWM.create({ workerPath: STAND.path, log: { warn: () => { }, log: () => { }, error: () => { } } }), STAND);
  const deliver = D.create({ writer,
    dataDir, activeSessions: sessions, serverSetting: () => undefined, retryClock: { now: () => Date.now(), setTimeout: () => ({}), clearTimeout: () => { } }, log: (...a) => said.push(a.join(' ')), renderBatch: AR.renderMsgStash,
    peerMsg: { findPeer: (cid) => (live.has(cid) ? { name: cid, socketPath: '/dev/null', pid: process.pid } : null), postToPeer: async (peer, text) => { posts.push({ cid: peer.name, text }); return { ok: true, phase: 'written' }; }, postChannelEvent: async () => ({ ok: false }) },
    getHosts: () => null, getConvIndex: () => null, emitPeerCard: () => true,
    authorizeSpend: () => (R.refuse ? { ok: false, why: R.refuse } : { ok: true, identity: { key: 'slot-1', name: 'Personal' }, hold: { id: 'h1' } }), noteSpend: () => { }, releaseSpend: () => { },
  });
  deliver.onStash((ev, cid, entries, extra) => events.push({ ev, cid, n: (entries || []).length, extra: extra || {} }));
  const view = S.create({ activeSessions: sessions, getDeliver: () => deliver, getJobs: () => null, getGroups: () => null, broadcastSessions: () => { }, renderMsgStash: AR.renderMsgStash, renderNotifStash: JM_MODEL.renderNotifStash, debounceMs: 5, log: { log: (...a) => said.push(a.join(' ')), warn: (...a) => said.push(a.join(' ')) }, now: () => Date.now(), dataDir, writer });
  const goLive = (cid) => { live.add(cid); sessions.set('w-' + cid, { claudeSessionId: cid, backendSessionId: cid, mode: 'chat', backend: 'claude', name: 'live', _isStreaming: false }); };
  return Object.assign(R, { deliver, view, posts, said, events, goLive, dataDir, kill: () => { try { writer.stop(); } catch { } } });
}
const handOver3 = async (r, n) => { const cid = cidOf(n); for (let i = 0; i < 3; i++) r.deliver.stashFor(cid, { source: 'agent', kind: 'peer', fromName: 'a made-up peer', text: `a made-up original ${n}-${i}` }); r.goLive(cid); const h = await r.view.handOver('w-' + cid); if (!h || !h.ok) throw new Error('the hand-over did not post'); await r.deliver.whenStashOnDisk({ timeoutMs: 5000 }); /* U3b: its drain handed — landed before a placed refusal */ return { cid, frame: r.posts[r.posts.length - 1].text }; };

// the U5 lines, word for word (the red copies plant the release's answer back)
const SLOT_U5 = "    const stored = writeStashNow('msg-stash.json: a keyed slot'); stashChanged(cid);\n    return { filed: true, removed: false, stored, ...(stored ? {} : { why: notOnDiskWhy() }) };   // U5 (r6989): what the write did — «filed» alone said it whatever the write did\n";
const COUNT_U5 = "if (r.filed) { senders++; if (r.stored === false) memOnly++; } }";
const SAY_U5 = "      if (memOnly) say(`[wait-watch] the waiting entries filed this sweep: ${senders - memOnly} on disk, ${memOnly} in memory only (the list's write did not land) — none of them delivered yet`);\n";
const FELL_U5 = "            const fa = fellAnswer.get(e), memOnly = !!(fa && fa.stored === false);   // U5 (r6989): the list's own answer to the fall\n";
const RESTORE_U5 = "k += d.restoreStash(rec.cid, copy, handed ? { keptBy: 'handover-handed', first: file } : {});";   // r7045 (1): «on disk» only once the record's owed marks landed; r15056: handed here, so said as handed
const FALLWHY_U5 = "            const fallWhy = memOnly ? (!retryHeld && !parkFailing ? notOnDiskWhy({ parkKeeps: true }) : fa.why) : null;\n";
const ECHO_U5 = "until it reads${st && st.stored === false ? ` — in memory only, not on disk yet (${st.why || 'the list did not land it'})` : ''}`);";

console.log('L1 the slot\'s answer says what its write did');
{
  const run = (D) => { const r = rig({ D }), A = cidOf(1), B = cidOf(2); const okA = r.deliver.stashSlot(A, 'waiting', { text: 'a made-up waiting entry' }, { set: [B] }); FAIL.add(STASH); let noB = null; try { noB = r.deliver.stashSlot(B, 'waiting', { text: 'a made-up waiting entry' }, { set: [A] }); } finally { FAIL.delete(STASH); } return { okA, noB }; };
  const l1 = run(DELIVER);
  ok(l1.okA.filed === true && l1.okA.stored === true && l1.noB.filed === true && l1.noB.stored === false && /could not be saved to disk/.test(String(l1.noB.why)), `L1 THE SLOT: landed — filed, stored (${l1.okA.stored}); refused — filed, stored ${l1.noB.stored}, «${String(l1.noB.why).slice(0, 48)}…»`, l1);
  PLANTS.clear();
  const l1x = run(copyOf(DP, [[SLOT_U5, "    " + MARK('L1') + "writeStashNow(); stashChanged(cid);\n    return { filed: true, removed: false };\n"]], 'the release slot'));
  redIf((PLANTS.get('L1') || 0) > 0, `the copy's slot ran ${PLANTS.get('L1') || 0} time(s)`, l1x.noB.filed === true && l1x.noB.stored === undefined, 'L1 RED CONTROL (the release\'s answer): «filed» alone, whatever the write did', l1x);
}

console.log('L2 wait-watch\'s count says both numbers');
{
  const run = async (W) => {
    const X = cidOf(3), S1 = cidOf(4), S2 = cidOf(5), t0 = Date.now(), said = [];
    const sessions = new Map([['w-x', { claudeSessionId: X, backend: 'claude', mode: 'chat', name: 'xray', _isStreaming: true, _turnStateSeen: true, _turnOpenedAt: t0 - 2 * 3600e3 }]]);
    const old = t0 - 2 * 3600e3;
    const groups = { readWaiting: async () => ({ reads: 1, groups: [{ oldest: old, n: 2, senders: { [S1]: { oldest: old, n: 1 }, [S2]: { oldest: old, n: 1 } } }] }), endedOf: () => false };
    const deliver = { stashSlot: (sender) => (sender === S2 ? { filed: true, removed: false, stored: false, why: 'a placed refusal' } : { filed: true, removed: false, stored: true }), slotHolders: () => [] };
    const ut = { snapshot: () => ({ open: [], resolved: [] }), setStatus: () => { }, add: () => null };
    const w = W.create({ activeSessions: sessions, getDeliver: () => deliver, getGroups: () => groups, getUserTodos: () => ut, sessionKeyOf: (s, id) => 'webui:' + id, now: () => Date.now(), log: { log: (l) => said.push(l), info: (l) => said.push(l) } });
    const r = await w.sweep();
    return { senders: r && r.senders, onDisk: r && r.onDisk, memOnly: r && r.memOnly, line: said.find((l) => /waiting entries filed this sweep/.test(l)) || '' };
  };
  const l2 = await run(WATCH);
  ok(l2.senders === 2 && l2.onDisk === 1 && l2.memOnly === 1 && /1 on disk, 1 in memory only/.test(l2.line) && /none of them delivered yet/.test(l2.line) && !/\b2 (senders )?(told|delivered)\b/.test(l2.line), `L2 WAIT-WATCH's COUNT: «senders» ${l2.senders} as at the release, and its two parts — on disk ${l2.onDisk}, in memory only ${l2.memOnly}; said «${l2.line.slice(l2.line.indexOf(':') + 2, l2.line.indexOf(':') + 60)}…», never a sum read as delivered`, l2);
  PLANTS.clear();
  const l2x = await run(copyOf(WP, [[COUNT_U5, "if (r.filed) { " + MARK('L2') + "senders++; } }"], [SAY_U5, '']], 'the release count'));
  redIf((PLANTS.get('L2') || 0) > 0, `the copy's count ran ${PLANTS.get('L2') || 0} time(s)`, l2x.senders === 2 && l2x.memOnly === 0 && l2x.line === '', 'L2 RED CONTROL (the release\'s count): one number — both senders counted filed, the one in memory only not told apart, nothing said', l2x);
}

console.log('L3 the fell-at-once answer carries the list\'s own answer to the fall');
{
  const run = async (D) => {
    const r = rig({ D }), C = cidOf(6); let held = false;
    r.deliver.registerOwedWake('hold-test', { render: (cid) => ({ text: 'a held wake for ' + cid.slice(0, 8), kind: 'peer', fromName: 'Tester' }), held: () => held });
    r.goLive(C);   // a wake parks only for a conversation it could fire into (wakeBlock): reachable
    for (let k = 0; k < 30; k++) r.deliver.parkOwedWake(C, { producer: 'hold-test', key: 'k' + k, retryInMs: 60_000, sender: 'ffffffff-0000-4000-8000-0000000000f0', reason: 'paced' });
    const parked0 = r.deliver.retryCount(C);   // the scene's premise: the park full (thirty owed wakes)
    held = true; r.refuse = 'ledger-held-elsewhere';
    FAIL.add(STASH); let a = null;
    try { a = await r.deliver.deliverToConversation(C, 'a made-up message whose wake meets a full park', { kind: 'peer', fromName: 'a made-up peer', retry: { producer: 'a-made-up-producer' } }); } finally { FAIL.delete(STASH); }
    return { parked0, fell: a && a.fell, stashed: a && a.stashed, stored: a && a.stored, storeWhy: a && a.storeWhy, reason: String((a && a.reason) || '') };
  };
  const l3 = await run(DELIVER);
  ok(l3.parked0 === 30 && l3.fell === true && l3.stashed === true && l3.stored === false && /the retry park keeps it on disk until the list lands/.test(String(l3.storeWhy)) && /the retry park keeps it on disk/.test(l3.reason) && !/\blost\b/.test(l3.reason.replace('never loses', '')) && (l3.reason.match(/in memory only/g) || []).length <= 1, `L3 THE FELL-AT-ONCE ANSWER: fell, stashed (as at the release) AND stored ${l3.stored} with its why; the reason «…${l3.reason.slice(l3.reason.indexOf('stash'), l3.reason.indexOf('stash') + 48)}…»`, l3);
  PLANTS.clear();
  const l3x = await run(copyOf(DP, [[FELL_U5, "            const fa = (" + MARK('L3').replace('; ', '') + ", undefined), memOnly = false;\n"]], 'the release fell answer'));
  redIf((PLANTS.get('L3') || 0) > 0, `the copy's answer ran ${PLANTS.get('L3') || 0} time(s)`, l3x.parked0 === 30 && l3x.fell === true && l3x.stashed === true && l3x.stored === undefined && !/retry park keeps it/.test(l3x.reason), 'L3 RED CONTROL (the release\'s answer): «in the stash», stashed: true alone — though the list never took it to disk', l3x);
  PLANTS.clear();   // r7045 (2): the list's own «lost» words on the park's road
  const l3y = await run(copyOf(DP, [[FALLWHY_U5, "            const fallWhy = memOnly ? (" + MARK('L3y').replace('; ', '') + ", fa.why) : null;\n"]], 'the list\'s words on the park\'s road'));
  redIf((PLANTS.get('L3y') || 0) > 0, `the copy's words ran ${PLANTS.get('L3y') || 0} time(s)`, l3y.stored === false && /lost if VibeSpace restarts/.test(l3y.reason), 'L3 RED CONTROL (r7045 (2): the list\'s own words on the park\'s road): «lost if VibeSpace restarts» about a message the retry park still keeps on disk', l3y);
}

console.log('L4 the restore\'s «unwritten» words on the hand-over road');
{
  const run = async (S) => {
    const r = rig({ S }), { cid, frame } = await handOver3(r, 7);
    r.events.length = 0;
    FAIL.add(STASH); try { r.view.restoreHandedOver(cid, frame, { kind: null }); } finally { FAIL.delete(STASH); }
    const u = r.events.find((x) => x.ev === 'unwritten') || null;
    return { found: !!u, kept: u && u.extra.kept, why: String((u && u.extra.why) || '') };
  };
  const l4 = await run(SH);
  ok(l4.found && l4.kept === 'handover-handed' && /the hand-over memory holds them too and is being written; they are lost only if VibeSpace ends before either lands/.test(l4.why) && !/lost if VibeSpace restarts|on disk/.test(l4.why), `L4 THE RESTORE, THE LIST REFUSED: the «unwritten» event says who holds them («${l4.why.slice(0, 100)}…»), kept: ${l4.kept}`, l4);
  {   // a start's put-back: the record's owed marks came FROM the disk — «on disk» is true there
    const r = rig(), { cid, frame } = await handOver3(r, 13);
    FAIL.add(STASH); let r2 = null;
    try {
      r.view.restoreHandedOver(cid, frame, { kind: null }); const landed = await r.view.whenMemoryOnDisk({ timeoutMs: 5000 }); r.kill();
      r2 = rig({ dir: r.dataDir }); for (let i = 0; i < 400 && !r2.events.some((x) => x.ev === 'unwritten'); i++) await sleep(5);
      const u = r2.events.find((x) => x.ev === 'unwritten') || null, l4s = { landed, found: !!u, kept: u && u.extra.kept, why: String((u && u.extra.why) || ''), n: u && u.n };
      ok(l4s.landed && l4s.found && l4s.kept === 'handover' && l4s.n === 3 && /the hand-over memory keeps them on disk, owed, until the list lands/.test(l4s.why), `L4 …A START's PUT-BACK, THE LIST STILL REFUSED: three owed by the record on disk — «${l4s.why.slice(0, 100)}…», kept: ${l4s.kept}`, l4s);
    } finally { if (r2) r2.kill(); FAIL.delete(STASH); }
  }
  PLANTS.clear();
  const l4x = await run(copyOf(SP, [[RESTORE_U5, MARK('L4') + "k += d.restoreStash(rec.cid, copy);"]], 'the release restore words'));
  redIf((PLANTS.get('L4') || 0) > 0, `the copy's restore ran ${PLANTS.get('L4') || 0} time(s)`, l4x.found && !l4x.kept && /lost if VibeSpace restarts/.test(l4x.why), 'L4 RED CONTROL (the release\'s restore): «lost if VibeSpace restarts» — though the record keeps the originals on disk', l4x);
}

console.log('L4b both files refuse at the restore — «kept on disk» is never said (r7045 (1))');
{
  const run = async (S) => {
    const r = rig({ S }), { cid, frame } = await handOver3(r, 12);
    r.events.length = 0;
    FAIL.add(STASH); FAIL.add(MEMO); try { r.view.restoreHandedOver(cid, frame, { kind: null }); } finally { FAIL.delete(STASH); FAIL.delete(MEMO); }
    const u = r.events.find((x) => x.ev === 'unwritten') || null;
    return { found: !!u, kept: u && u.extra.kept, why: String((u && u.extra.why) || '') };
  };
  const l4b = await run(SH);
  ok(l4b.found && l4b.kept === 'handover-handed' && /lost only if VibeSpace ends before either lands/.test(l4b.why) && !/on disk/.test(l4b.why), `L4b BOTH WRITES REFUSED (a full data folder): neither file holds them yet and the «unwritten» event says what that costs («…${l4b.why.slice(-64)}») — never «kept on disk»`, l4b);
  PLANTS.clear();
  const l4bx = await run(copyOf(SP, [[RESTORE_U5, MARK('L4b') + "k += d.restoreStash(rec.cid, copy, { keptBy: 'handover' });"]], 'U5\'s first form: kept always'));
  redIf((PLANTS.get('L4b') || 0) > 0, `the copy's restore ran ${PLANTS.get('L4b') || 0} time(s)`, l4bx.kept === 'handover' && /keeps them on disk/.test(l4bx.why), 'L4b RED CONTROL (U5\'s first form: kept always): «the hand-over memory keeps them on disk» though neither file holds them', l4bx);
}

console.log('L5 the held memory\'s echo keep says what the list answered');
{
  const run = async (S) => {
    const r1 = rig(), { cid, frame } = await handOver3(r1, 8);   // a real frame naming a real hand-over
    const dir = path.join(ROOT, `held-${++seq}`); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, MEMO), '{}');
    const f = path.resolve(path.join(dir, MEMO)), real = fs.readFileSync; let n = 0;
    fs.readFileSync = function (p, ...a) { if (typeof p === 'string' && path.resolve(p) === f && n < 1) { n++; throw Object.assign(new Error('a placed EIO at the read'), { code: 'EIO' }); } return real.call(this, p, ...a); };
    let r2 = null; try { r2 = rig({ S, dir }); } finally { fs.readFileSync = real; }
    FAIL.add(STASH); let k = 0; try { k = r2.view.restoreHandedOver(cid, frame, { kind: null }); } finally { FAIL.delete(STASH); }
    return { held: !!r2.view.memoryHeld(), k, line: r2.said.find((l) => /kept as itself/.test(l)) || '' };
  };
  const l5 = await run(SH);
  ok(l5.held && l5.k === 1 && /kept as itself, not handed out, until it reads — in memory only, not on disk yet/.test(l5.line), `L5 THE HELD ECHO KEEP, THE LIST REFUSED: answered ${l5.k} as at the release; said «…${l5.line.slice(l5.line.indexOf('kept as itself'), l5.line.indexOf('kept as itself') + 80)}…»`, l5);
  PLANTS.clear();
  const l5x = await run(copyOf(SP, [[ECHO_U5, "until it reads`); " + MARK('L5')]], 'the release echo words'));
  redIf((PLANTS.get('L5') || 0) > 0, `the copy's echo keep ran ${PLANTS.get('L5') || 0} time(s)`, l5x.k === 1 && /kept as itself/.test(l5x.line) && !/in memory only/.test(l5x.line), 'L5 RED CONTROL (the release\'s words): «kept as itself» — though the list never took it to disk', l5x);
}

report();
