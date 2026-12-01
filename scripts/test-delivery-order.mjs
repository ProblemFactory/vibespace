#!/usr/bin/env node
// test-delivery-order — B-574d U1 (主开发 r6888, lane lg-store-writes). THE ORDER BETWEEN THE DELIVERY'S THREE FILES: a copy leaves its
// file only on the LANDING of the file that took it. msg-stash.json (the messages waiting for a conversation's next turn),
// msg-retry.json (the retry park) and stash-handover.json (the memory of delivered hand-overs) hand entries to each other; their writes
// are synchronous on the loop and stay so in this unit. Two moves let a copy go before the file that took it had landed it — a write of
// the list that fails or is held then left the message in NEITHER file, lost at a restart:
//   · a park entry that FALLS to the list (src/server/conversation-deliver.js fellRetry): the park's copy now leaves only on the list's
//     landing (deliver.whenStashLanded);
//   · a hand-over frame that came back: its originals RESTORED to the list (src/server/stash-handover.js restoreHandedOver): the record
//     keeps them, owed (msgOwed, on disk), until the list lands; a start puts back what a record still owes (putBackMsgOwed), and the
//     list never takes one twice (restoreStash skips an entry whose id it holds).
// THE TWO LAWS (r6888): a message is never lost for a write handed and not yet landed (a kill re-delivers: a duplicate at worst); what a
// producer is told stays true. FAST, in-process: the REAL modules over scratch folders; a placed refusal of a file's rename stands for a
// write that fails; a KILL is a new process's modules over the same folder; every red copy carries its witness (主开发 r5135 law 1).
//   O1 a park entry falls while the list's write fails: the park's FILE keeps it; killed then, the next start delivers it once.
//      RED: the release's fall (the park's copy leaves at once): in neither file, lost
//   O2 …and the list's later landing lets the park's copy go: on disk once, in the list only
//   O3 the list lands at once: the fall as at the release (in the list, out of the park)
//   O4 (r6893) a fall while the list is HELD (its file unreadable): the park keeps its copy until the LIFT, whose write lands it.
//      RED (r6934): the release's fall in the held case — in neither file until the lift
//   H1 a frame's originals restored while the list's write fails: the record keeps them, owed, on disk; killed then, the next start
//      puts them back once. RED: the release's restore (the record emptied at once): lost
//   H2 the other landing order: the list lands, the record's release write fails, a kill: the start's put-back finds each original
//      already in the list — none twice. RED: the release's restore by object identity alone (each twice)
//   H3 (r6893) a LATER hand-over delivered the restored originals from memory (the list still refused), then a kill: the start's
//      put-back skips each (its id stands in that later record, not restored). RED: the put-back without that skip (each again)
// SAID, NOT A LEG: a fallen park entry gets a NEW id in the list, so the list landed + the park's leave not yet + a kill = twice (the
// release's own window); an original a turn's own injection took from memory before a kill comes a second time (a duplicate, said)
// Run: node scripts/test-delivery-order.mjs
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

// THE PLACED REFUSAL: a rename onto one of these files throws EIO (the write that fails); nothing else of the file system is touched
const FAIL = new Set();
{ const rn = fs.renameSync; fs.renameSync = function (from, to, ...a) { if (FAIL.has(path.basename(String(to)))) throw Object.assign(new Error('a placed EIO at the rename'), { code: 'EIO' }); return rn.call(this, from, to, ...a); }; }
const STASH = 'msg-stash.json', PARK = 'msg-retry.json', MEMO = 'stash-handover.json';

const T0 = Date.UTC(2026, 10, 30, 12, 0);   // made up
const cidOf = (n) => `bbbbbbbb-0000-4000-8000-${String(n).padStart(12, '0')}`;
let seq = 0;
const dirOf = (tag) => { const d = path.join(ROOT, `${tag}-${++seq}`); fs.mkdirSync(d, { recursive: true }); return d; };
/** one process's delivery over `dataDir` (the REAL modules, or copies): the list, the park and the hand-over memory */
function rig(dataDir, { D = DELIVER, S = SH } = {}) {
  const c = { now: T0 };
  const retryClock = { now: () => c.now, setTimeout: () => ({}), clearTimeout: () => { } };
  const sessions = new Map(), live = new Set(), posts = [], logs = [], said = [];
  const deliver = D.create({
    dataDir, activeSessions: sessions, serverSetting: () => undefined, retryClock, log: (...a) => logs.push(a.join(' ')), renderBatch: AR.renderMsgStash,
    peerMsg: { findPeer: (cid) => (live.has(cid) ? { name: cid, socketPath: '/dev/null', pid: process.pid } : null), postToPeer: async (peer, text) => { posts.push({ cid: peer.name, text }); return { ok: true, phase: 'written' }; }, postChannelEvent: async () => ({ ok: false }) },
    getHosts: () => null, getConvIndex: () => null, emitPeerCard: () => true,
    authorizeSpend: () => ({ ok: true, identity: { key: 'slot-1', name: 'Personal' }, hold: { id: 'h1' } }), noteSpend: () => { }, releaseSpend: () => { },
  });
  const view = S.create({ activeSessions: sessions, getDeliver: () => deliver, getJobs: () => null, getGroups: () => null, broadcastSessions: () => { }, renderMsgStash: AR.renderMsgStash, renderNotifStash: JM_MODEL.renderNotifStash, debounceMs: 5, log: { log: (...a) => said.push(a.join(' ')), warn: (...a) => said.push(a.join(' ')) }, now: () => c.now, dataDir });
  deliver.registerFrameRestorer((cid, text, meta) => view.restoreHandedOver(cid, text, meta));
  const goLive = (cid) => { live.add(cid); const s = { claudeSessionId: cid, backendSessionId: cid, mode: 'chat', backend: 'claude', name: 'live', _isStreaming: false }; sessions.set('w-' + cid, s); return s; };
  return { deliver, view, posts, logs, said, goLive, c };
}
const readJson = (dir, f) => { try { return JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { return null; } };
/** how many entries of a store FILE (by conversation) carry `needle` in their text */
const onDisk = (dir, f, cid, needle) => { const j = readJson(dir, f); const q = j && Array.isArray(j[cid]) ? j[cid] : []; return q.filter((e) => e && String(e.text || '').includes(needle)).length; };
const inList = (r, cid, needle) => r.deliver.stashEntries(cid).filter((e) => e && String(e.text || '').includes(needle)).length;

/** a park entry that was being posted when the last process stopped: handed to the list at the first sweep (may-have-landed) */
const NEEDLE_P = 'a made-up notice that may have landed';
const plantPark = (dir, cid) => fs.writeFileSync(path.join(dir, PARK), JSON.stringify({ [cid]: [{ id: 'rt-order-1', cid, text: NEEDLE_P, fromName: 'Background Work · job', kind: 'notification', spendReason: 'job-notification', producer: 'test', inflight: true, firstAt: T0, attempts: [{ at: T0, reason: 'posted' }], nextAt: T0, retries: 0 }] }));
/** the start's read of `file` fails once (EIO): the list is HELD (unread) until its read again */
const placeRead = (file) => { const f = path.resolve(file), real = fs.readFileSync; let n = 0; fs.readFileSync = function (p, ...a) { if (typeof p === 'string' && path.resolve(p) === f && n < 1) { n++; throw Object.assign(new Error('a placed EIO at the read'), { code: 'EIO' }); } return real.call(this, p, ...a); }; return { restore: () => { fs.readFileSync = real; } }; };
const sweep = async (r, cid) => { const s = r.goLive(cid); await r.deliver.noteTurnEnd(s); await sleep(10); };

// the U1 lines, word for word, and the release's (the red copies plant them back, their witness marked)
const FALL_U1 = " if (!(st && st.stored === true)) riders.push((step) => { whenStashLanded(() => step()); }); }   // U1 (r6888): not on disk yet (a failed or held write) — the park keeps its copy until the list lands";
const RESTORE_U1 = "{ const copy = rec.msg; rec.msgOwed = true; const marked = persistDelivered(); k += d.restoreStash(cid, copy, marked ? { keptBy: 'handover' } : {}); keepMsgUntilLanded(rec, copy, d); }";   // U5: the restore names its road (law 9)
const SKIP_F = "back = copy.filter((m) => !(m && m.sid && later.has(m.sid)));";
const DEDUP_U1 = "      if (!q.includes(e) && !q.some((x) => x && x !== e && x.sid && x.sid === e.sid)) q.push(e);";

console.log('O1 a park entry falls while the list\'s write fails — the park keeps its copy; a kill then delivers it once');
{
  const run = async (D, tag) => {
    const dir = dirOf(tag), C = cidOf(1); plantPark(dir, C);
    FAIL.add(STASH); let r1 = null;
    try { r1 = rig(dir, { D }); await sweep(r1, C); } finally { FAIL.delete(STASH); }
    const before = { park: onDisk(dir, PARK, C, NEEDLE_P), list: onDisk(dir, STASH, C, NEEDLE_P), parkMem: r1.deliver.retryCount(C) };
    const r2 = rig(dir); await sweep(r2, C);   // the KILL: a new process over the same folder
    return { ...before, after: inList(r2, C, NEEDLE_P), afterDisk: onDisk(dir, STASH, C, NEEDLE_P) };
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
  await sleep(20);
  const o2 = { heldBefore: held, park: onDisk(dir, PARK, C, NEEDLE_P), list: onDisk(dir, STASH, C, NEEDLE_P) };
  ok(o2.heldBefore === 1 && o2.park === 0 && o2.list === 1, `O2 THE LIST's LATER LANDING: the park's file held the copy until then (${o2.heldBefore}), then let it go (${o2.park}); on disk once, in the list (${o2.list})`, o2);
}

console.log('O3 the list lands at once — the fall as at the release');
{
  const dir = dirOf('o3'), C = cidOf(4); plantPark(dir, C);
  const r = rig(dir); await sweep(r, C);
  const o3 = { park: onDisk(dir, PARK, C, NEEDLE_P), list: onDisk(dir, STASH, C, NEEDLE_P) };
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
    await r.deliver.stashReadAgain(); await sleep(20);
    return { ...before, liftedHeld: !!r.deliver.stashHeld(), park2: onDisk(dir, PARK, C, NEEDLE_P), list2: onDisk(dir, STASH, C, NEEDLE_P) };
  };
  const o4 = await run(DELIVER, 'o4');
  ok(o4.held && o4.park === 1 && o4.list === 0 && !o4.liftedHeld && o4.park2 === 0 && o4.list2 === 1, `O4 THE FALL, THE LIST HELD (unreadable at the start: ${o4.held}): the park's file keeps the copy (${o4.park}), the list's lacks it (${o4.list}); at the LIFT the list lands it (${o4.list2}) and the park lets it go (${o4.park2})`, o4);
  PLANTS.clear();
  const o4x = await run(copyOf(DP, [[FALL_U1, ' ' + MARK('O4') + '}']], 'the release fall, held'), 'o4x');   // r6934 (2)
  redIf((PLANTS.get('O4') || 0) > 0, `the copy's fall ran ${PLANTS.get('O4') || 0} time(s)`, o4x.held && o4x.park === 0 && o4x.list === 0, 'O4 RED CONTROL (the release\'s fall while the list is held): the park\'s copy leaves at once — in NEITHER file until the lift (a kill then: lost)', o4x);
}

/** a hand-over of three on a live conversation, then its frame handed back (a Stop dropped it): the restore of its originals */
const handOverAndEcho = async (r, cid, { failStash = false } = {}) => {
  for (let i = 0; i < 3; i++) r.deliver.stashFor(cid, { source: 'agent', kind: 'peer', fromName: 'a made-up peer', text: `a made-up original ${i}` });
  r.goLive(cid);
  const h = await r.view.handOver('w-' + cid);
  if (!h || !h.ok || !r.posts.length) throw new Error('the hand-over did not post: ' + JSON.stringify(h).slice(0, 200));
  const frame = r.posts[r.posts.length - 1].text;
  if (failStash) FAIL.add(STASH);
  let k = 0; try { k = r.view.restoreHandedOver(cid, frame, { kind: null }); } finally { if (failStash) FAIL.delete(STASH); }
  return { k, frame };
};
const memo = (dir) => { const j = readJson(dir, MEMO) || {}; const recs = Object.values(j).filter((x) => x && typeof x === 'object'); return { owed: recs.filter((x) => x.msgOwed).length, msg: recs.reduce((a, x) => a + (Array.isArray(x.msg) ? x.msg.length : 0), 0) }; };
const originals = (r, cid) => [0, 1, 2].map((i) => inList(r, cid, `a made-up original ${i}`));

console.log('H1 a frame\'s originals restored while the list\'s write fails — the record keeps them, owed; a kill puts them back once');
{
  const run = async (S, tag) => {
    const dir = dirOf(tag), Y = cidOf(5);
    const r1 = rig(dir, { S }); const e = await handOverAndEcho(r1, Y, { failStash: true });
    const m = memo(dir), listDisk = [0, 1, 2].map((i) => onDisk(dir, STASH, Y, `a made-up original ${i}`)).reduce((a, b) => a + b, 0);
    const r2 = rig(dir); await sleep(40);   // the KILL: the next start (its put-back runs on its first turns)
    const words = r2.said.find((l) => /restore.* landed in the list/.test(l)) || '';
    return { k: e.k, memoOwed: m.owed, memoMsg: m.msg, listDisk, after: originals(r2, Y), words };
  };
  const h1 = await run(SH, 'h1');
  ok(h1.k === 3 && h1.memoOwed === 1 && h1.memoMsg === 3 && h1.listDisk === 0 && h1.after.join() === '1,1,1' && /— 3 messages put back \(none/.test(h1.words) && /may come a second time/.test(h1.words), `H1 THE RESTORE, THE LIST REFUSED: the record keeps the three originals on disk, owed (${h1.memoOwed} record, ${h1.memoMsg} messages; the list's file ${h1.listDisk}); killed, the next start puts each back ONCE (${h1.after.join(',')})`, h1);
  PLANTS.clear();
  const h1x = await run(copyOf(SP, [[RESTORE_U1, '{ ' + MARK('H1') + 'k += d.restoreStash(cid, rec.msg); rec.msg = []; }']], 'the release restore'), 'h1x');
  redIf((PLANTS.get('H1') || 0) > 0, `the copy's restore ran ${PLANTS.get('H1') || 0} time(s)`, h1x.memoMsg === 0 && h1x.listDisk === 0 && h1x.after.join() === '0,0,0', 'H1 RED CONTROL (the release\'s restore: the record emptied at once): the originals in NEITHER file — lost at the kill', h1x);
}

console.log('H2 the other order — the list lands, the record\'s release write fails, a kill: none twice');
{
  const run = async (D, tag) => {
    const dir = dirOf(tag), Y = cidOf(6), X = cidOf(7);
    const r1 = rig(dir); await handOverAndEcho(r1, Y, { failStash: true });
    FAIL.add(MEMO);
    try { r1.deliver.stashFor(X, { source: 'agent', kind: 'peer', fromName: 'a made-up peer', text: 'a made-up message that makes the list land' }); await sleep(20); } finally { FAIL.delete(MEMO); }
    const m = memo(dir), listDisk = [0, 1, 2].map((i) => onDisk(dir, STASH, Y, `a made-up original ${i}`)).reduce((a, b) => a + b, 0);
    const r2 = rig(dir, { D }); await sleep(40);   // the KILL between the two landings
    return { memoOwed: m.owed, listDisk, after: originals(r2, Y), afterDisk: [0, 1, 2].map((i) => onDisk(dir, STASH, Y, `a made-up original ${i}`)) };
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
    FAIL.add(STASH); let h = null;   // the list still refuses: a second hand-over takes the restored originals from memory
    try { r1.c.now += 60e3; h = await r1.view.handOver('w-' + Y); } finally { FAIL.delete(STASH); }
    const m = memo(dir);
    const r2 = rig(dir, { S }); await sleep(40);   // the KILL
    const words = r2.said.find((l) => /restore.* landed in the list/.test(l)) || '';
    return { second: !!(h && h.ok), posts: r1.posts.length, memoOwed: m.owed, after: originals(r2, Y), words };
  };
  const h3 = await run(SH, 'h3');
  ok(h3.second && h3.posts === 2 && h3.memoOwed === 1 && h3.after.join() === '0,0,0' && /— 0 messages put back \(none the list already holds\), 3 not/.test(h3.words) && !/second time/.test(h3.words), `H3 A LATER HAND-OVER DELIVERED THEM (${h3.posts} frames posted; the first record still owes: ${h3.memoOwed}): the start's put-back skips each (${h3.after.join(',')} back in the list)`, h3);
  PLANTS.clear();
  const h3x = await run(copyOf(SP, [[SKIP_F, "back = (" + MARK('H3').replace('; ', '') + ", copy);"]], 'the put-back without the skip'), 'h3x');
  redIf((PLANTS.get('H3') || 0) > 0, `the copy's put-back ran ${PLANTS.get('H3') || 0} time(s)`, h3x.after.join() === '1,1,1', 'H3 RED CONTROL (the put-back without the skip): each original delivered by the later hand-over comes back AGAIN', h3x);
}

report();
