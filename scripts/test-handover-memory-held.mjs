#!/usr/bin/env node
// test-handover-memory-held — r3003 (c) (主开发, lane hub-loop-stalls): data/stash-handover.json (a delivered hand-over's originals,
// kept 24 h for a frame the wrapper hands back) UNDER THE STORE-READ LAW (src/store-read-hold.js), through the REAL
// src/server/stash-handover.js and src/server/conversation-deliver.js over a scratch data folder of this suite's own (made-up
// messages). The unreadable file is a PLACED refusal of the read call (fs.readFileSync answers EIO for that one path, the next read
// only), never a mount, never a mode change; torn bytes are bytes written whole that do not parse. No vendor call; nothing else.
// Each law: its leg, and the RED (the release's line put back in a copy) where a line can be put back.
// §10 (主开发 r16128): a hand-over's frame that was SENT AND NEVER ANSWERED FOR — the job notices it carried are posted by no road again by itself.
import { scratch, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import './lib/door-budget.mjs';   // r15177: the deliverer's doors read a landing inside 500 ms — room on a loaded machine
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const CD = require(path.join(REPO, 'src/server/conversation-deliver.js'));
const SH = require(path.join(REPO, 'src/server/stash-handover.js'));
const { JobManager } = require(path.join(REPO, 'src/jobs.js'));
const { renderMsgStash } = require(path.join(REPO, 'src/agent-routes.js'));
const JMODEL = require(path.join(REPO, 'src/job-model.js')), { renderNotifStash } = JMODEL;
const { CLEARED_TEXT } = require(path.join(REPO, 'src/record-clear.js'));
const HW = require(path.join(REPO, 'src/stash-summary.js'));
const { heldText } = await import(path.join(REPO, 'src/lib/jobs-layout.js'));
const M = mutantCopies('handover-memory-held', REPO);
const SRC = fs.readFileSync(path.join(REPO, 'src/server/stash-handover.js'), 'utf8');
const EIO = () => Object.assign(new Error('EIO: i/o error, read (placed)'), { code: 'EIO' });
/** a PLACED refusal of the next `n` sync reads of `file` (EIO), then real reads */
const placeReads = (file, n = 1) => {
  const f = path.resolve(file), realS = fs.readFileSync; const seen = { sync: 0 };
  fs.readFileSync = function (p, ...a) { if (typeof p === 'string' && path.resolve(p) === f && seen.sync < n) { seen.sync++; throw EIO(); } return realS.call(this, p, ...a); };
  return { seen, restore: () => { fs.readFileSync = realS; } };
};
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let dirN = 0;
const mk = () => { const d = path.join(scratch('handover-memory-held'), 'd' + (++dirN)); fs.mkdirSync(path.join(d, 'session-buffers'), { recursive: true }); return d; };
const CID = 'c0ffee00-0000-4000-8000-0000000000c9';
const FIRST = 'the first hand-over\'s message', SECOND = 'the second hand-over\'s message', THIRD = 'the third hand-over\'s message';
/** one life of the hub: the REAL deliver ladder and hand-over view, wired as server.js wires them (the frame restorer, the redactor) */
const W0 = () => require(path.join(REPO, 'src/store-writer.js')).storeWriter();
const rig = (dir, Mod = SH, jobs = null) => {
  const s = { name: 'Agent One', backend: 'claude', backendSessionId: CID, claudeSessionId: CID, mode: 'chat', _isStreaming: false, buffer: '', sockName: 'cw-w1', socketPath: path.join(dir, 'cw-w1') };
  const sessions = new Map([['w1', s]]);
  const logs = [];
  let view = null;
  const deliver = CD.create({ dataDir: dir, activeSessions: sessions, serverSetting: () => undefined,
    peerMsg: { findPeer: (c) => (c === CID ? { name: 'Agent One', socketPath: '/nowhere' } : null), postToPeer: async () => ({ ok: true }), postChannelEvent: async () => ({ ok: false }) },
    getHosts: () => ({ get: () => null, deviceBounded: async () => ({ peerPost: async () => ({ ok: false, reason: 'no live inbox for this conversation on this machine' }) }) }),
    getConvIndex: () => ({ ownerHost: () => null }),
    authorizeSpend: (req) => ({ ok: true, identity: { key: 'acct', name: 'Work' }, hold: { k: 1 }, reason: req.reason }), noteSpend: () => { }, releaseSpend: () => { },
    onStashChange: () => { view && view.changed(); }, emitPeerCard: () => { }, log: () => { } });
  const jm = jobs || new JobManager({ dataDir: dir, log: () => { }, broadcast: () => { }, onStash: () => { view && view.changed(); } });
  view = Mod.create({ activeSessions: sessions, getDeliver: () => deliver, getJobs: () => jm, broadcastSessions: () => { }, renderMsgStash, renderNotifStash, debounceMs: 10,
    log: { log: (...a) => logs.push(a.join(' ')), warn: (...a) => logs.push(a.join(' ')) }, dataDir: dir });
  deliver.registerFrameRestorer((c, t, m) => view.restoreHandedOver(c, t, m)); deliver.registerRedactor((m, sc) => view.redactDelivered(m, sc));   // server.js's two lines
  const stop = () => { deliver.flush(); jm.shutdown?.(); view.close(); W0().flushSync([path.join(dir, SH.DELIVERED_FILE)]); };   // r3772: the view's stop stops its hold too; r15056: the memory is the store writer's — its last write lands as the hub's exit pass lands it
  return { deliver, jm, view, logs, stop };
};
const fileOf = (dir) => path.join(dir, SH.DELIVERED_FILE);
/** the memory's writes are handed: a leg reads its file once they LANDED (a fact, bounded) */
const landed = async (dir) => { const f = fileOf(dir); if (W0().pending(f)) await W0().durable(f, { timeoutMs: 5000 }); };
const again = async (R, dir) => { const v = await R.view.memoryReadAgain(); await landed(dir); return v; };
/** the first life: one hand-over delivered, its record on disk */
async function firstLife(dir, Mod = SH) {
  const R = rig(dir, Mod);
  R.deliver.stashFor(CID, { source: 'agent', kind: 'peer', fromName: 'Ada', text: FIRST });
  const r1 = await R.view.handOver('w1');
  R.stop();
  return { id: r1 && r1.id, ok: !!(r1 && r1.ok), bytes: fs.readFileSync(fileOf(dir), 'utf8') };
}
/** a life whose ONE read of the hand-over memory is refused (EIO) */
function heldLife(dir, Mod = SH, jobs = null) { const pr = placeReads(fileOf(dir)); let R = null; try { R = rig(dir, Mod, jobs); } finally { pr.restore(); } return { R, seen: pr.seen.sync }; }
const waitFor = async (fn, ms = 3000) => { const end = Date.now() + ms; while (Date.now() < end) { if (fn()) return true; await sleep(20); } return !!fn(); };

console.log('§1 a hand-over memory that could not be read is HELD: nothing is written over it, and it comes back whole');
{
  const d0 = mk(); const f0 = await firstLife(d0);
  const R0 = rig(d0); R0.deliver.stashFor(CID, { source: 'agent', kind: 'peer', fromName: 'Ada', text: SECOND }); const r0 = await R0.view.handOver('w1'); R0.stop();
  ok(f0.ok && r0 && r0.ok && !!(readJson(fileOf(d0)) || {})[f0.id], 'CONTROL: the memory read at the start ⇒ after the next hand-over the first hand-over\'s record is still on disk');
  const d = mk(); const f = await firstLife(d);
  const { R, seen } = heldLife(d);
  R.deliver.stashFor(CID, { source: 'agent', kind: 'peer', fromName: 'Ada', text: SECOND });
  const r2 = await R.view.handOver('w1');
  R.deliver.stashFor(CID, { source: 'agent', kind: 'peer', fromName: 'Ada', text: THIRD });
  const r3 = await R.view.handOver('w1');
  const untouched = fs.readFileSync(fileOf(d), 'utf8') === f.bytes;
  ok(seen === 1 && !!R.view.memoryHeld() && /could not be read/.test(R.view.memoryUnreadWords() || ''), 'HELD: the start\'s one read refused ⇒ the memory is held (its facts and words say so)', R.view.memoryHeld());
  ok(r2 && r2.ok && r3 && r3.ok && untouched, 'HELD: the next two hand-overs are delivered and NOTHING is written over the file (its bytes as they were)', { r2, r3, untouched });
  ok(R.logs.filter((l) => /kept in memory only until it reads/.test(l)).length === 1, 'HELD: TWO hand-overs while held, ONE journal line a hold says the records kept in memory only (a count, no words)', R.logs);
  const lifted = await again(R, d);
  const j = readJson(fileOf(d)) || {};
  ok(lifted === true && !R.view.memoryHeld() && !!j[f.id] && !!j[r2.id] && !!j[r3.id] && Object.keys(j).indexOf(f.id) < Object.keys(j).indexOf(r2.id), 'LIFTED: every record on disk, the file\'s first, memory\'s after it', Object.keys(j));
  R.stop();
  const NOHOLD = M.load('src/server/stash-handover.js', anchored(anchored(SRC, "    if (memHold && !memHold.writable('a write of the hand-over memory')) {   // HELD: never over a file that could not be read\n", '    if (false) {\n', 'persist-over-unread'), "    if (memHeld()) throw Object.assign(new Error('stash-handover.json is held (its read failed) — nothing is written over it until it reads'), { code: 'EHELD' });\n", '', 'persist-over-unread, its bytes'), 'persist-over-unread');
  const dr = mk(); const fr = await firstLife(dr);
  const H = heldLife(dr, NOHOLD); H.R.deliver.stashFor(CID, { source: 'agent', kind: 'peer', fromName: 'Ada', text: SECOND }); await H.R.view.handOver('w1'); H.R.stop();
  ok(!(readJson(fileOf(dr)) || {})[fr.id], 'RED: a save that writes over the unread file ⇒ the first hand-over\'s record is gone (the release\'s loss)');
}

console.log('§2 a restart while held: held again, the file untouched');
{
  const d = mk(); const f = await firstLife(d);
  const a = heldLife(d); a.R.deliver.stashFor(CID, { source: 'agent', kind: 'peer', fromName: 'Ada', text: SECOND }); await a.R.view.handOver('w1'); a.R.stop();
  const b = heldLife(d); b.R.stop();
  ok(!!b.R.view.memoryHeld() && fs.readFileSync(fileOf(d), 'utf8') === f.bytes, 'a restart while still unreadable: held again; its stop leaves the bytes as they were');
}

console.log('§3 THE ECHO while held: a frame naming a hand-over the memory cannot see is KEPT as itself (not handed out), then judged at the lift');
{
  const d = mk(); const f = await firstLife(d);
  const echo = ((readJson(fileOf(d)) || {})[f.id] || {}).text;
  const { R } = heldLife(d);
  const n = R.deliver.restoreFrame(CID, echo, { kind: null });
  const visible = R.deliver.stashEntries(CID).filter((e) => e && e.text === echo).length;
  const onDisk = ((readJson(path.join(d, 'msg-stash.json')) || {})[CID] || []).filter((e) => e && e.about && e.about.handover === f.id).length;
  ok(typeof echo === 'string' && n === 1 && visible === 0 && R.deliver.stashKeptCount(CID) === 1 && onDisk === 1, `HELD: the frame is kept in the stash as itself, on disk, marked — not handed out (kept ${R.deliver.stashKeptCount(CID)}, visible ${visible})`, { n, visible, onDisk });
  await again(R, d);
  const after = R.deliver.stashEntries(CID);
  ok(after.some((e) => e && e.text === FIRST && e.fromName === 'Ada') && !after.some((e) => e && e.about && e.about.handover) && R.deliver.stashKeptCount(CID) === 0, 'LIFTED: the hand-over\'s ORIGINAL is back as itself and the kept frame is gone', after.map((e) => e && e.text));
  ok(!!((readJson(fileOf(d)) || {})[f.id] || {}).restored, 'LIFTED: the record is marked restored (a second echo is never restored twice)');
  R.stop();
  const NOECHO = M.load('src/server/stash-handover.js', anchored(SRC, '    if (!rec && memHeld()) {\n', '    if (false) {\n', 'echo-without-hold'), 'echo-without-hold');
  const dr = mk(); const fr = await firstLife(dr);
  const echoR = ((readJson(fileOf(dr)) || {})[fr.id] || {}).text;
  const H = heldLife(dr, NOECHO);
  ok(H.R.deliver.restoreFrame(CID, echoR, { kind: null }) === 0, 'RED: a restore that cannot see the hold answers 0 — its caller keeps the frame as one notice for good');
  H.R.stop();
}

// r3772's follow — the copies of the tree before it, each a line put back
const KEEP_TWICE = (src) => anchored(src, "        try { if (typeof d.stashPeek === 'function' && d.stashPeek(cid).some(", "        try { if (false && typeof d.stashPeek === 'function' && d.stashPeek(cid).some(", 'second-echo-kept-again');
const HAND_OUT_SECOND = (src) => anchored(anchored(src, '        if (ours && rec.restored) {\n', '        if (false) {\n', 'second-echo-not-handled'), '        } else if (ours) {\n', '        } else if (ours && !rec.restored) {\n', 'restored-goes-as-itself');
const echoOf = (d, id) => ((readJson(fileOf(d)) || {})[id] || {}).text;

console.log('§3b THE SAME FRAME ECHOED TWICE while held (a Stop AND a queue removal both report it): kept once; at the lift the original back ONCE, no frame handed out');
{
  const run = async (Mod = SH) => {
    const d = mk(); const f = await firstLife(d); const echo = echoOf(d, f.id);
    const { R } = heldLife(d, Mod);
    const n1 = R.deliver.restoreFrame(CID, echo, { kind: null }), n2 = R.deliver.restoreFrame(CID, echo, { kind: null });
    const kept = R.deliver.stashKeptCount(CID);
    await again(R, d);
    const after = R.deliver.stashEntries(CID);
    const out = { n1, n2, kept, firsts: after.filter((e) => e && e.text === FIRST).length, frames: after.filter((e) => e && e.text === echo).length };
    R.stop(); return out;
  };
  const g = await run();
  ok(g.n1 === 1 && g.n2 === 1 && g.kept === 1 && g.firsts === 1 && g.frames === 0, `two echoes while held: kept ONCE (${g.kept}); at the lift the original back once (${g.firsts}), no frame handed out (${g.frames})`, g);
  const r = await run(M.load('src/server/stash-handover.js', HAND_OUT_SECOND(KEEP_TWICE(SRC)), 'echo-twice-release'));
  ok(r.kept === 2 && r.firsts === 1 && r.frames === 1, `RED: the unit's tip before the follow — kept twice, the second handed out after the restore: the same message twice (${r.firsts} original + ${r.frames} frame)`, r);
}

console.log('§3c A RESTORE THAT THROWS at the lift: (i) after its messages landed — they are back ONCE, the frame taken out, the job notifications OWED and put back once; (ii) with nothing landed — the frame goes as itself, the record spent on disk, said by a count');
{
  // line 886's small follow (主开发 r3995): THE RESTORE SAYS HOW FAR IT GOT — the leg counts the ORIGINALS too, never only the frames
  const run = async (Mod = SH, { msg = true, throwsOnce = true } = {}) => {
    const d = mk(); const f = await firstLife(d);
    const j = readJson(fileOf(d)); j[f.id].jobs = [{ jobId: 'jb-r1', jobName: 'nightly', text: 'a job result', at: 5 }]; if (!msg) j[f.id].msg = []; fs.writeFileSync(fileOf(d), JSON.stringify(j));
    const echo = j[f.id].text;
    let calls = 0, landedJobs = 0;
    const jobs = { peekNotifs: () => [], restoreNotifs: (c, js) => { calls++; if (!throwsOnce || calls === 1) throw new Error('the jobs store refused (placed)'); landedJobs += js.length; return js.length; }, afterNotifsLanded: () => { }, shutdown: () => { } };
    const { R } = heldLife(d, Mod, jobs);
    R.deliver.restoreFrame(CID, echo, { kind: null });
    await again(R, d); await sleep(30);
    const after = R.deliver.stashEntries(CID);
    const out = { frames: after.filter((e) => e && e.text === echo && !(e.about && e.about.handover)).length, firsts: after.filter((e) => e && e.text === FIRST).length, calls, landedJobs,
      said: R.logs.filter((l) => /1 kept frame whose originals could not all be restored/.test(l)).length, spentOnDisk: !!((readJson(fileOf(d)) || {})[f.id] || {}).restored };
    R.stop(); return out;
  };
  const g = await run();
  ok(g.firsts === 1 && g.frames === 0 && g.calls === 2 && g.landedJobs === 1, `(i) the jobs store throws AFTER the messages landed: the message back ONCE (${g.firsts}), no frame handed out (${g.frames}), the job result OWED and put back once (${g.landedJobs})`, g);
  const PROPAGATES = M.load('src/server/stash-handover.js', anchored(SRC, "      try { k += jm.restoreNotifs(rec.cid, rec.jobs); }\n      catch (e) { if (!(k > 0)) { unmark(); throw e; } jobsThrew = e; }\n", "      k += jm.restoreNotifs(rec.cid, rec.jobs);\n", 'restore-throws-whole'), 'restore-throws-whole');
  const r1 = await run(PROPAGATES);
  ok(r1.firsts === 1 && r1.frames === 1, `RED: the follow's first form (a throw after the messages landed reaches the caller) — the message back AND the frame handed out: the same message twice (${r1.firsts} + ${r1.frames})`, r1);
  const n = await run(SH, { msg: false, throwsOnce: false });
  ok(n.frames === 1 && n.firsts === 0 && n.said === 1 && n.spentOnDisk, `(ii) nothing landed (the jobs store refuses, no messages in the record): the frame goes as itself (${n.frames}), ONE count line, the record spent ON DISK (a restart never restores it again)`, n);
  const OLD = M.load('src/server/stash-handover.js', anchored(SRC, "          try { k = restoreHandedOver(cid, text, { kind: e.kind || null, maybe: !!e.held && e.held.unanswered === true, over: sha ? { id, sha } : null, held: e.held && e.held.capHeld ? e.held : null }); } catch (err) { threw = err; }\n", "          if (typeof d.drainStash === 'function') d.drainStash(cid, new Set([e]));\n          try { k = restoreHandedOver(cid, text, { kind: e.kind || null, maybe: !!e.held && e.held.unanswered === true, over: sha ? { id, sha } : null, held: e.held && e.held.capHeld ? e.held : null }); } catch (err) { threw = err; }\n", 'frame-out-before-restore'), 'frame-out-before-restore');
  const r = await run(OLD, { msg: false, throwsOnce: false });
  ok(r.frames === 0, `RED: the frame taken out BEFORE its originals are restored — a throw with nothing landed leaves it out: the job result lost (${r.frames})`, r);
}

console.log('§3f A FRAME THAT MAY HAVE GONE IN (B-b79a: its program gave no answer): its originals are back, each marked as one of a frame nobody answered for; also where the memory reads only later');
{
  const run = async (Mod, meta, held = false, cleared = false) => {   // `cleared` (B-6b6b): whoever kept the frame has cleared its words, and names it by its digest
    const d = mk(); const f = await firstLife(d);
    const j = readJson(fileOf(d)); j[f.id].jobs = [{ jobId: 'jb-m1', jobName: 'nightly', text: 'a job result', at: 5 }]; if (meta.held) for (const e of j[f.id].msg) e.held = { kind: 'not-reachable', maybeDelivered: true, unanswered: true }; fs.writeFileSync(fileOf(d), JSON.stringify(j));   // (sent once before, and nobody answered)
    let backJobs = [];
    const jobs = { peekNotifs: () => [], restoreNotifs: (c, js) => { backJobs = js; return js.length; }, afterNotifsLanded: () => { }, shutdown: () => { } };
    const R = held ? heldLife(d, Mod, jobs).R : rig(d, Mod, jobs);
    R.deliver.restoreFrame(CID, cleared ? CLEARED_TEXT : j[f.id].text, { kind: null, ...meta, ...(cleared ? { over: cleared === 'another' ? { id: f.id, sha: '0' } : SH.overOf(j[f.id].text) } : {}) });
    if (held) await again(R, d);
    const msgs = R.deliver.stashEntries(CID), said = (e) => (e && e.held && e.held.maybeDelivered === true && e.held.unanswered === true);
    if (meta.held) return R.stop(), msgs.map((e) => `${e.held && e.held.kind}, ${e.held && e.held.capHeld}${said(e) ? ', may be a repeat' : ''}`).join();
    const out = { n: [msgs.length, backJobs.length], marked: [msgs.filter(said).length, backJobs.filter(said).length], line: /\(sent before, no answer came back\)/.test(renderMsgStash(msgs).text) };
    R.stop(); return out;
  };
  const real = await run(SH, { maybe: true }), late = await run(SH, { maybe: true }, true), known = await run(SH, {});
  const UNSAID = M.load('src/server/stash-handover.js', anchored(SRC, '    if (meta && meta.maybe === true) {\n', '    if (false) {\n', 'maybe-unsaid'), 'maybe-unsaid'), red = await run(UNSAID, { maybe: true });
  const FORGOT = M.load('src/server/stash-handover.js', anchored(SRC, 'maybe: !!e.held && e.held.unanswered === true', 'maybe: false', 'maybe-forgot'), 'maybe-forgot'), redLate = await run(FORGOT, { maybe: true }, true);
  const is = (r, marked, line) => JSON.stringify(r) === JSON.stringify({ n: [1, 1], marked, line });
  ok(is(real, [1, 1], true) && is(late, [1, 1], true), 'the message and the job result are back, once, and each says that it was sent before; the same where the frame was kept while the memory could not be read', { real, late });
  ok(is(known, [0, 0], false) && is(red, [0, 0], false) && is(redLate, [0, 0], false), 'CONTROL (it is known that it did not go in): no such word; REDS (not said at the restore; not carried by the kept frame): the same as if it had not gone in, so a wake would post them again', { known, red, redLate });
  const CAP = { held: { kind: 'spend-cap', why: 'cap-lowered', capHeld: true } }, capped = [await run(SH, CAP), await run(SH, CAP, true)], UNHELD = M.load('src/server/stash-handover.js', anchored(SRC, 'if (meta && meta.held) for (const e of rec.msg)', 'if (false) for (const e of rec.msg)', 'cap-unsaid'), 'cap-unsaid'), redCapped = await run(UNHELD, CAP), FORGETS = M.load('src/server/stash-handover.js', anchored(SRC, 'e.held = { ...(e.held || {}), ...meta.held };', 'e.held = { ...meta.held };', 'cap-forgets'), 'cap-forgets'), redForgets = await run(FORGETS, CAP);
  ok(capped.every((x) => x === 'spend-cap, true, may be a repeat') && redCapped === 'not-reachable, undefined, may be a repeat' && redForgets === 'spend-cap, true', 'taken back for a lowered spending cap (B-6b6b): the message is back and is held for that, so the list\'s own bound never pushes it out; the same where the memory reads later; what an earlier send said of it stays; REDS: it says nothing of the cap; it forgets that it may be a repeat', { capped, redCapped, redForgets });
  const wiped = await run(SH, {}, false, true), wipedLate = await run(SH, {}, true, true), other = await run(SH, {}, false, 'another'), UNKNOWN = M.load('src/server/stash-handover.js', anchored(SRC, 'sameFrame(rec, text, sha);', 'sameFrame(rec, text);', 'digest-forgot'), 'digest-forgot'), redWiped = await run(UNKNOWN, {}, true, true);
  ok(is(wiped, [0, 0], false) && is(wipedLate, [0, 0], false), 'a frame whose keeper has cleared its words is known by its digest (B-6b6b): the originals are back, once; the same where it was kept while the memory could not be read', { wiped, wipedLate });
  ok(JSON.stringify(other.n) === '[0,0]' && JSON.stringify(redWiped.n) === '[1,0]', 'CONTROL: another digest restores nothing; RED (the kept frame judged by its words alone): one sentence for both, the job result is not back', { other, redWiped });
}

console.log('§3e THE DOUBLE ECHO IN THE TWO ORDERS NOT YET LEGGED (r3995): one while held and one after the lift; one restored in an earlier life and echoed again while held — the original once, no frame handed out');
{
  const order1 = async (Mod = SH) => {
    const d = mk(); const f = await firstLife(d); const echo = echoOf(d, f.id);
    const { R } = heldLife(d, Mod);
    R.deliver.restoreFrame(CID, echo, { kind: null });
    await again(R, d);
    const n2 = R.deliver.restoreFrame(CID, echo, { kind: null });
    if (!n2) R.deliver.stashFor(CID, { source: 'agent', kind: 'notification', fromName: 'VibeSpace notices', text: echo });   // as the two stdout consumers do with a 0: the frame stashed as itself
    const after = R.deliver.stashEntries(CID);
    const out = { n2, firsts: after.filter((e) => e && e.text === FIRST).length, frames: after.filter((e) => e && e.text === echo).length };
    R.stop(); return out;
  };
  const g1 = await order1();
  ok(g1.firsts === 1 && g1.frames === 0 && g1.n2 > 0, `one echo while held, one after the lift: the original once (${g1.firsts}), no frame (${g1.frames}) — the second answered by the record (${g1.n2})`, g1);
  const r1 = await order1(M.load('src/server/stash-handover.js', anchored(SRC, "    if (rec.restored) { log.log?.(`[stash] ${cid}: hand-over ${m[1]} echoed again — already restored (${rec.restored})`); return rec.restored; }\n", '', 'second-echo-restores-again'), 'second-echo-restores-again'));
  ok(r1.frames === 1, `RED: a restore blind to «already restored» — the second echo answers 0 and the consumer stashes the frame as itself: the words twice (${r1.firsts} original + ${r1.frames} frame)`, r1);
  const order2 = async (Mod = SH) => {
    const d = mk(); const f = await firstLife(d); const echo = echoOf(d, f.id);
    const a = rig(d); a.deliver.restoreFrame(CID, echo, { kind: null }); a.stop();   // an EARLIER LIFE: read, restored, written
    const { R } = heldLife(d, Mod);
    R.deliver.restoreFrame(CID, echo, { kind: null });   // echoed again while this life's memory is unread: kept
    await again(R, d);
    const after = R.deliver.stashEntries(CID);
    const out = { firsts: after.filter((e) => e && e.text === FIRST).length, frames: after.filter((e) => e && e.text === echo).length };
    R.stop(); return out;
  };
  const g2 = await order2();
  ok(g2.firsts === 1 && g2.frames === 0, `restored in an earlier life, echoed again while held: at the lift the record says restored — the kept copy taken out (frames ${g2.frames}), the original once (${g2.firsts})`, g2);
  const r2 = await order2(M.load('src/server/stash-handover.js', HAND_OUT_SECOND(SRC), 'earlier-life-copy-handed-out'));
  ok(r2.frames === 1, `RED: the restored record's copy handed out as itself (${r2.frames})`, r2);
}

console.log('§3d A FRAME FOR A HAND-OVER THE MEMORY DOES NOT KNOW, even after the read: kept while held, then handed out AS ITSELF — its mark dropped on disk too, the wrapper\'s own label');
{
  const LABEL = 'VibeSpace notices · the wrapper\'s label';
  const run = async (Mod = SH) => {
    const d = mk(); const f = await firstLife(d);
    const other = echoOf(d, f.id).split(f.id).join('ho-unknown-1');
    const { R } = heldLife(d, Mod);
    const n = R.deliver.restoreFrame(CID, other, { kind: null, fromName: LABEL });
    await again(R, d);
    const seen = R.deliver.stashEntries(CID).filter((e) => e && e.text === other);
    await R.deliver.whenStashOnDisk({ timeoutMs: 5000 });   // B-574d SET TWO: the lift's dropped mark is handed to the list's writer — its landing first
    const disk = ((readJson(path.join(d, 'msg-stash.json')) || {})[CID] || []).filter((e) => e && e.text === other);
    const out = { n, seen: seen.length, label: seen[0] && seen[0].fromName, marks: seen.filter((e) => e.about && e.about.handover).length, disk: disk.length, diskMarks: disk.filter((e) => e.about && e.about.handover).length };
    R.stop(); return out;
  };
  const g = await run();
  ok(g.n === 1 && g.seen === 1 && g.marks === 0 && g.disk === 1 && g.diskMarks === 0 && g.label === LABEL, 'kept while held; at the lift, not remembered: visible as itself with the wrapper\'s label, its mark gone in memory AND on disk', g);
  const r = await run(M.load('src/server/stash-handover.js', anchored(SRC, '        } else { delete e.about; unmarked++;', "        } else { if (typeof d.drainStash === 'function') d.drainStash(cid, new Set([e])); unmarked++;", 'unknown-frame-drained'), 'unknown-frame-drained'));
  ok(r.seen === 0, `RED: a drain on that road loses the frame (${r.seen})`, r);
}

console.log('§4 a readable start judges an earlier life\'s kept frame (its lift never came)');
{
  const d = mk(); const f = await firstLife(d);
  const echo = ((readJson(fileOf(d)) || {})[f.id] || {}).text;
  const a = heldLife(d); a.R.deliver.restoreFrame(CID, echo, { kind: null }); a.R.stop();
  const R = rig(d);
  const done = await waitFor(() => R.deliver.stashEntries(CID).some((e) => e && e.text === FIRST));
  ok(done && !R.deliver.stashEntries(CID).some((e) => e && e.about && e.about.handover), 'a readable start: the original back as itself, the kept frame gone', R.deliver.stashEntries(CID).map((e) => e && e.text));
  R.stop();
}

console.log('§4b A READABLE START THAT FINDS TWO KEPT COPIES of an earlier life (a tree that kept a second echo): the original back once, no frame handed out');
{
  const run = async (Mod = SH) => {
    const d = mk(); const f = await firstLife(d); const echo = echoOf(d, f.id);
    const a = heldLife(d, M.load('src/server/stash-handover.js', KEEP_TWICE(SRC), 'kept-twice-earlier-life'));
    a.R.deliver.restoreFrame(CID, echo, { kind: null }); a.R.deliver.restoreFrame(CID, echo, { kind: null });
    const kept = a.R.deliver.stashKeptCount(CID); a.R.stop();
    const R = rig(d, Mod);
    await waitFor(() => R.deliver.stashEntries(CID).some((e) => e && e.text === FIRST)); await sleep(50);
    const after = R.deliver.stashEntries(CID);
    const out = { kept, firsts: after.filter((e) => e && e.text === FIRST).length, frames: after.filter((e) => e && e.text === echo).length };
    R.stop(); return out;
  };
  const g = await run();
  ok(g.kept === 2 && g.firsts === 1 && g.frames === 0, `two kept copies at a readable start: the original back once (${g.firsts}), no frame handed out (${g.frames})`, g);
  const r = await run(M.load('src/server/stash-handover.js', HAND_OUT_SECOND(SRC), 'restored-handed-out'));
  ok(r.firsts === 1 && r.frames === 1, `RED: the second copy meets a restored record and is handed out as itself (${r.frames})`, r);
}

console.log('§5 a clear made while held reaches the file\'s record at the lift');
{
  const match = (e) => (e && String(e.text || '').includes(FIRST) ? { text: CLEARED_TEXT } : null);
  const d = mk(); const f = await firstLife(d);
  ok(fs.readFileSync(fileOf(d), 'utf8').includes(FIRST), 'CONTROL: the record on disk carries the words before any clear');
  const { R } = heldLife(d);
  R.view.redactDelivered(match, {});
  await again(R, d);
  ok(!fs.readFileSync(fileOf(d), 'utf8').includes(FIRST), 'a clear made while held: at the lift the file\'s record carries none of its words');
  R.stop();
  const NOCLEAR = M.load('src/server/stash-handover.js', anchored(SRC, '      clearsHeld.push({ match, scope });\n', '', 'clear-not-kept'), 'clear-not-kept');
  const dr = mk(); await firstLife(dr);
  const H = heldLife(dr, NOCLEAR); H.R.view.redactDelivered(match, {}); await again(H.R, dr);
  ok(fs.readFileSync(fileOf(dr), 'utf8').includes(FIRST), 'RED: a clear not kept for the lift ⇒ the file\'s record keeps the cleared words');
  H.R.stop();
}

console.log('§6 a put-back of job notifications the last process left in the file goes back at the lift, never while held');
{
  const d = mk();
  const rec = { cid: CID, msg: [], jobs: [{ jobId: 'jb-held1', jobName: 'nightly', text: 'a job result', at: 5 }], jobsOwed: true, at: Date.now(), text: 'a frame (hand-over ho-x-1)' };
  fs.writeFileSync(fileOf(d), JSON.stringify({ 'ho-x-1': rec }));
  const calls = [];
  const jobs = { peekNotifs: () => [], restoreNotifs: (c, js) => { calls.push([c, js.length]); return js.length; }, afterNotifsLanded: () => { }, shutdown: () => { } };
  const { R } = heldLife(d, SH, jobs);
  await sleep(60);
  const whileHeld = calls.length;
  await again(R, d);
  const put = await waitFor(() => calls.length === 1);
  ok(whileHeld === 0 && put && calls[0][0] === CID && calls[0][1] === 1, `the file's put-back: nothing while held (${whileHeld}), put back ONCE at the lift`, calls);
  R.stop();
}

console.log('§6b the lift puts back ONLY the file\'s put-backs — never memory\'s a second time');
{
  const run = async (Mod = SH) => {
    const d = mk();
    fs.writeFileSync(fileOf(d), JSON.stringify({ 'ho-x-1': { cid: CID, msg: [], jobs: [{ jobId: 'jb-held1', jobName: 'nightly', text: 'a job result', at: 5 }], jobsOwed: true, at: Date.now(), text: 'a frame (hand-over ho-x-1)' } }));
    const calls = [];
    const jobs = { peekNotifs: () => [], restoreNotifs: (c, js) => { calls.push(js.map((n) => n.jobId).join(',')); return js.length; }, afterNotifsLanded: () => { }, shutdown: () => { } };
    const { R } = heldLife(d, Mod, jobs);
    // a record memory made while held whose put-back has not landed (its landing never came in this life)
    R.view._delivered.set('ho-x-2', { cid: CID, msg: [], jobs: [{ jobId: 'jb-mem1', jobName: 'mine', text: 'a result memory keeps', at: 6 }], jobsOwed: true, at: Date.now(), text: 'a frame (hand-over ho-x-2)' });
    await again(R, d);
    await waitFor(() => calls.length >= 1); await sleep(80);
    R.stop(); return calls;
  };
  const g = await run();
  ok(g.length === 1 && g[0] === 'jb-held1', `the file's put-back once, memory's not again (${g.join(' | ')})`, g);
  const r = await run(M.load('src/server/stash-handover.js', anchored(SRC, 'r.jobsOwed && r.jobs.length && (!only || only.has(r))', 'r.jobsOwed && r.jobs.length && (true || only)', 'put-back-every-record'), 'put-back-every-record'));
  ok(r.length === 2, `RED: no «only the file's» filter — memory's record put back at the lift as well (${r.join(' | ')})`, r);
}

console.log('§7 TORN: kept aside once, byte for byte; the memory starts empty and names its copy');
{
  const d = mk(); const TORN = '{"ho-x-1": {"cid": "' + CID + '", "text": "a fr';
  fs.writeFileSync(fileOf(d), TORN);
  const R = rig(d);
  const lifted = await waitFor(() => !R.view.memoryHeld());
  const copies = fs.readdirSync(d).filter((n) => n.startsWith(SH.DELIVERED_FILE + '.corrupt-'));
  const t = R.view.memoryTorn();
  ok(lifted && copies.length === 1 && fs.readFileSync(path.join(d, copies[0]), 'utf8') === TORN && t && t.copy === copies[0], 'TORN: one copy beside the store, byte-equal; the lift names it', { copies, t });
  R.stop();
  fs.writeFileSync(fileOf(d), TORN);
  const R2 = rig(d); await waitFor(() => !R2.view.memoryHeld()); R2.stop();
  ok(fs.readdirSync(d).filter((n) => n.startsWith(SH.DELIVERED_FILE + '.corrupt-')).length === 1, 'the same torn bytes at a later start: no second copy');
}

console.log('§8 production: server.js hands the hand-over its data folder and wires its restorer and redactor to the ONE deliver');
{
  const sv = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
  const call = sv.slice(sv.indexOf("require('./src/server/stash-handover.js').create({"), sv.indexOf("require('./src/server/stash-handover.js').create({") + 3000);
  ok(/dataDir: path\.join\(__dirname/.test(call) && /deliver\.registerFrameRestorer\(\(cid, text, meta\) => stashView\.restoreHandedOver\(cid, text, meta\)\)/.test(sv) && /deliver\.registerRedactor\(\(match, scope\) => stashView\.redactDelivered\(match, scope\)\)/.test(sv),
    'PRODUCTION: the view reads its file from the data folder; the deliver\'s frame restorer and redactor are the view\'s');
}

{
  const sj = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
  const iDeliver = sj.indexOf("const deliver = require('./src/server/conversation-deliver.js').create("), iView = sj.indexOf("const stashView = require('./src/server/stash-handover.js').create("), iListen = sj.indexOf('hub.listen(PORT, HOST'), iRestore = sj.indexOf('restoreSessions();', iListen);
  ok(iDeliver > 0 && iView > iDeliver && iListen > iView && iRestore > iListen && /  if \(file\) \{\n    let read = null;\n    try \{ read = \{ text: fs\.readFileSync\(file, 'utf-8'\) \}; \} catch \(error\) \{ read = \{ error \}; \}/.test(SRC),
    'THE BOOT ORDER (a fast pin, r3772): the hand-over memory is read synchronously at create, after the deliver ladder and before hub.listen; restoreSessions runs inside the listen callback', { iDeliver, iView, iListen, iRestore });
}

console.log('§9 THE STOP STOPS THE HOLD: after close() no read again, no lift, no write');
{
  const run = async (Mod = SH) => {
    const d = mk(); const f = await firstLife(d);
    const { R } = heldLife(d, Mod);
    R.deliver.stashFor(CID, { source: 'agent', kind: 'peer', fromName: 'Ada', text: SECOND }); await R.view.handOver('w1');
    R.view.close();
    const lifted = await again(R, d);
    const out = { lifted, untouched: fs.readFileSync(fileOf(d), 'utf8') === f.bytes };
    R.stop(); return out;
  };
  const g = await run();
  ok(g.lifted === false && g.untouched, 'closed while held: the read again does nothing, nothing is merged or written', g);
  const r = await run(M.load('src/server/stash-handover.js', anchored(SRC, 'armedHeld.clear(); if (memHold) memHold.stop(); }', 'armedHeld.clear(); }', 'stop-leaves-the-hold'), 'stop-leaves-the-hold'));   // stale-pins: kept — the release's stop, put back in the RED's copy
  ok(r.lifted === true && !r.untouched, 'RED: a stop that leaves the hold — a lift after it merges and writes over the file', r);
}

// row B-ae8c's end (主开发 r14803 (3) / r14847): a wake check that throws is said by the error's CODE, else its NAME — never its message
// (a store's error names its file). THE PLANT — a store change arms the owed conversation's wake (changed → its check), and the ladder's
// getter throws a code-less error naming a planted folder inside the check; its RED the line as it stood (a copy)
{
  const PL = '/home/planted-14847', CIDW = 'c0ffee00-0000-4000-8000-0000000014e7';
  const wakeLine = async (Mod) => {
    const said = [];
    const jm = { peekNotifs: () => [], pendingNotifs: new Map([[CIDW, [{ ts: 1 }]]]), wakeOwed: (cid) => (cid === CIDW ? [{ ts: 1 }] : []), readOnly: false };
    // the ladder answers create's own two registrations (a stand-in that takes them), and throws only once armed — inside the wake check
    const d0 = { registerStashGate() { }, onTurnEnd() { } };
    let armed = false;
    const v = Mod.create({ activeSessions: new Map(), getJobs: () => jm, getDeliver: () => { if (armed) throw new Error(`cannot read ${PL}/conversation-deliver.json`); return d0; }, broadcastSessions: () => { },
      renderMsgStash, renderNotifStash, debounceMs: 1, schedule: (fn) => setTimeout(fn, 0), log: { log() { }, warn: (...a) => said.push(a.join(' ')) } });
    armed = true;
    v.changed();
    for (let i = 0; i < 100 && !said.some((m) => /a wake check failed/.test(m)); i++) await sleep(10);
    try { v.close(); } catch { }
    return said.find((m) => /a wake check failed/.test(m)) || '';
  };
  const line = await wakeLine(SH);
  ok(/: a wake check failed — Error$/.test(line) && !line.includes(PL), `r14847: a wake check that throws is said by the error's name (no code here) — never its message, which names a file (${line.slice(0, 100)})`, line);
  const RED = M.load('src/server/stash-handover.js', anchored(SRC, "a wake check failed — ${(e && (e.code || e.name)) || 'error'}", /* stale-pins: kept — the RED copy's text: the line as it stood, gone on purpose */ 'a wake check failed — ${(e && e.message) || e}', 'the wake line as it stood'), 'wake-line-as-was');
  const redLine = await wakeLine(RED);
  ok(redLine.includes(PL), 'RED (a copy: the line as it stood): the error\'s message — the planted folder — in the journal', redLine);
}

console.log('§10 A FRAME SENT AND NEVER ANSWERED FOR may have been read: the job notices it carried start no second turn by themselves — not from a look, a new session, a restart');
{
  const CIDN = 'c0ffee00-0000-4000-8000-000000016128', HOST = 'h-made-up';
  /** one life of the hub over `dir`: the REAL ladder, jobs store and view; the conversation runs on a paired machine, or here (`here`).
   *  `answers`: what each post meets, in order (then it lands). The view's looks are kept and run by the leg, 40 s of its clock between two */
  const life = (dir, { here = false, answers = [], Mod = SH, Jobs = JobManager } = {}) => {
    const W = { posts: 0, frames: [], cards: [], told: [], due: [], at: Date.now(), closed: 0 }, sessions = new Map(); let view = null, n = 0;
    const post = async (text) => { W.posts++; W.frames.push(String(text)); const a = answers.shift() || 'lands'; if (W.during) { const d = W.during; W.during = null; d(); await sleep(15); } return a; };   // `during`: what happens while that frame is out
    const deliver = CD.create({ dataDir: dir, activeSessions: sessions, serverSetting: () => undefined, retryClock: { now: () => W.at, setTimeout: () => ({}), clearTimeout() { } },
      peerMsg: { findPeer: (c) => (here && c === CIDN && !W.gone ? { name: 'Agent One', socketPath: '/nowhere' } : null), postChannelEvent: async () => ({ ok: false }),
        postToPeer: async (_peer, text) => ({ lands: { ok: true, phase: 'written' }, unanswered: { ok: false, reason: 'timeout', phase: 'write', transient: true }, refused: { ok: false, reason: 'write failed: placed', code: 'EPIPE', phase: 'write', transient: true } })[await post(text)] },
      getHosts: () => ({ get: (id) => (id === HOST ? { id: HOST, name: 'the other machine' } : null), deviceBounded: async () => ({ peerPost: async (q) => { const a = await post(q.text); if (a === 'unanswered') throw Object.assign(new Error('the link was lost'), { code: 'link_lost' }); return a === 'lands' ? { ok: true } : { ok: false, reason: 'placed: it did not take it' }; } }) }),
      getConvIndex: () => ({ ownerHost: () => (here ? null : HOST) }), authorizeSpend: (q) => ({ ok: true, identity: { key: 'acct', name: 'Work' }, hold: { k: 1 }, reason: q.reason }), noteSpend: () => { }, releaseSpend: () => { },
      onStashChange: () => { view && view.changed(); }, emitPeerCard: (_c, card) => { W.cards.push(card.text); }, log: () => { } });
    const jm = new Jobs({ dataDir: dir, log: () => { }, broadcast: (_t, p) => { if (p && p.notifsOf) W.told.push(heldText(jm.heldDigest(), { t: (s, q) => s.replace(/\{(\w+)\}/g, (_, k) => q[k]), cid: CIDN })); }, deliverToConversation: (c, text, o) => deliver.deliverToConversation(c, text, o), onStash: () => { view && view.changed(); }, resolveWakeWaiting: () => { W.closed++; } }); jm._loadNotifs();
    view = Mod.create({ activeSessions: sessions, getDeliver: () => deliver, getJobs: () => jm, broadcastSessions: () => { }, renderMsgStash, renderNotifStash, debounceMs: 1, now: () => W.at, schedule: (fn) => { W.due.push(fn); return null; }, wakeBootGraceMs: 0, log: { log: () => { }, warn: () => { } }, dataDir: dir });
    /** a live session of it, idle: a resume, or the hub's start with it */
    W.session = () => { sessions.clear(); const id = 'w' + (++n), s = { name: 'Agent One', backend: 'claude', backendSessionId: CIDN, claudeSessionId: CIDN, mode: 'chat', _isStreaming: false, ...(here ? {} : { host: HOST }) }; sessions.set(id, s); view.summaryFor(s); return id; };
    W.looks = async (k = 3) => { for (let i = 0; i < k; i++) { W.at += 40_000; await sleep(5); for (const fn of W.due.splice(0)) fn(); await waitFor(() => !view.inFlight(CIDN)); await sleep(5); } };
    W.wake = async () => view.handOverWake(CIDN, view.claimForWake(CIDN), { reason: 'job-notification' });
    W.waits = () => jm.peekNotifs(CIDN).length; W.says = () => renderNotifStash(jm.peekNotifs(CIDN)); W.card = () => { const e = jm.peekNotifs(CIDN)[0]; return e ? HW.HELD_WHY[HW.heldKeyOf(e.held)] : null; };
    W.stop = () => { deliver.flush(); jm.shutdown?.(); view.close(); };
    return Object.assign(W, { jm, view });
  };
  const note = (text, ts) => ({ jobId: 'jb-made-up', jobName: 'nightly', text, ts, held: { kind: 'not-running' } });
  /** a job ended while its conversation was not running; `first`: what the first post of its notice meets, by the resumed wake or by the chain's own look */
  const told = async ({ Mod = SH, Jobs = JobManager, here = false, first = 'unanswered', by = 'wake' } = {}) => {
    const dir = mk(), W = life(dir, { here, answers: [first], Mod, Jobs });
    W.jm.pendingNotifs.set(CIDN, [note('the nightly report finished', W.at)]); W.jm._saveNotifs();
    W.session(); const r = by === 'wake' ? await W.wake() : null;
    await W.looks(); const out = { code: r && r.code, looks: W.posts, waits: W.waits(), says: W.says(), card: W.card(), page: W.told.slice(-1)[0] };
    out.disk = out.waits === 1 && await waitFor(() => { const q = (readJson(path.join(dir, 'job-notifications.json')) || {})[CIDN] || []; return q.length === 1 && q[0].held.unanswered === true && q[0].held.maybeDelivered === true && !q[0].ho; }, 1500);   // the FILE, long before this life's stop flushes anything
    W.session(); await W.looks(); out.session = W.posts; W.jm.wakeSettled(CIDN); out.closed = W.closed; W.stop();
    const N = life(dir, { here, Mod }); N.session(); await N.looks(); out.restart = N.posts; out.left = N.waits();
    if (out.left) { N.jm.wakeSettled(CIDN); out.stands = N.closed === 0; N.jm.pendingNotifs.get(CIDN).push(note('a second report finished', N.at)); N.view.changed(); await N.looks(); out.beside = { posts: N.posts, waits: N.waits(), frame: N.frames[0], card: String(N.cards[0]).split('\n')[0], closed: N.closed }; }
    N.stop();
    return out;
  };
  const once = (x) => x.looks === 1 && x.waits === 1 && x.session === 1 && x.restart === 0 && x.left === 1;
  const wake = await told(), look = await told({ by: 'look' }), hereWake = await told({ here: true });
  ok(once(wake) && wake.code === 'unreachable', 'a resumed wake\'s frame a paired machine never answered for: ONE post — the looks after it, a new session and the hub\'s next start post nothing; the notice waits', wake);
  ok(once(look) && once(hereWake), 'the same where the look itself had sent it, and for a write that timed out on this machine', { look, hereWake });
  ok(wake.disk && look.disk && hereWake.disk, 'the mark is in the notices\' own file, and no claim, with the claim\'s release — a hub that dies without a stop keeps it', { wake: wake.disk, look: look.disk, here: hereWake.disk });
  /** a SECOND notice stashed while the first one's frame is out: it rode nothing, so it was surely not sent */
  const second = async (Mod, here = false) => {
    const W = life(mk(), { here, answers: ['unanswered'], Mod });
    W.jm.pendingNotifs.set(CIDN, [note('the nightly report finished', W.at)]); W.jm._saveNotifs();
    W.during = () => { W.jm.pendingNotifs.get(CIDN).push(note('a second report finished', W.at)); W.view.changed(); };
    W.session(); await W.looks(); const out = { posts: W.posts, waits: W.waits(), frame: W.frames[1] || '' }; W.stop();
    return out;
  };
  const both = (x) => x.posts === 2 && x.waits === 0 && /a second report finished/.test(x.frame) && /the nightly report finished/.test(x.frame) && /may have reached you already/.test(x.frame);
  const later = await second(SH), laterHere = await second(SH, true);
  ok(both(later) && both(laterHere), 'a second notice that came WHILE that frame was out is posted by the next look — once, and it carries the first with the word of a repeat', { later, laterHere });
  const deaf = await second(M.load('src/server/stash-handover.js', anchored(SRC, "quiet(cid, 'refused', handed); if (owedOf(cid).some((n) => (Number(n && n.ts) || 0) > handed)) next = [0, null]; return; }", "quiet(cid, 'refused'); return; }", 'quiet-at-the-newest-owed'), 'quiet-at-the-newest-owed'));
  ok(deaf.posts === 1 && deaf.waits === 2, 'RED (the release): quiet at the newest notice OWED at that moment — the second one waits for a prompt, though nothing ever carried it', deaf);
  ok(/no answer came back/.test(wake.says) && /may have reached you already/.test(wake.says) && !/server stopped/.test(wake.says) && /no answer came back/.test(wake.card || ''), 'what the agent is told of it, and the card, say that it may be a repeat, by its own cause (no server stopped)', wake);
  ok([wake, look, hereWake].every((w) => /^1 notification held — it was sent and no answer came back, so the agent may have it already;/.test(w.page || '')), 'the page hears of it in a frame of its own and says it too, never «delivered when it next resumes»', { wake: wake.page, look: look.page, here: hereWake.page });
  /** what the page says of notices waiting in `by` = {conversation: [each one's own mark]} (newest last), over all of them and for one */
  const says = (by, Mod = JMODEL) => { const d = Mod.heldDigest(new Map(Object.entries(by).map(([c, marks]) => [c, marks.map((m, i) => { const n = note('a report', 1000 + i); return m ? { ...n, held: { ...n.held, maybeDelivered: true, unanswered: true } } : n; })]))), t = (s, q) => s.replace(/\{(\w+)\}/g, (_, k) => q[k]); return { all: heldText(d, { t }), a: heldText(d, { t, cid: 'a' }) }; };
  const REST = 'the conversation was not running; delivered when it next resumes or with its next prompt', ONE = ' · 1 of them was sent and no answer came back, so the agent may have it already; that one goes with the conversation’s next prompt or a hand-over';
  const newest = says({ a: [0, 0, 1] }), oldest = says({ a: [1, 0, 0] }), five = says({ a: [1], b: [0], c: [0], d: [0], e: [0] }), two = says({ a: [1, 0, 1] }), whole = says({ a: [1, 1] });
  ok([newest.a, newest.all, oldest.a, oldest.all].every((s) => s === `3 notifications held — ${REST}${ONE}`) && five.all === `5 notifications held — ${REST}${ONE}` && /^1 notification held — it was sent /.test(five.a),
    'one such notice among others — the newest or the oldest, in one conversation or in one of five: the line says of each what is true of it', { newest, oldest, five });
  ok(/ · 2 of them were sent and no answer came back, so the agent may have them already; those go /.test(two.a) && /^2 notifications held — they were sent and no answer came back, so the agent may have them already; they go [^·]*$/.test(whole.all), 'two of three by their number; where every one of them was sent, that sentence alone', { two, whole });
  const blind = says({ a: [0, 0, 1], b: [0] }, M.load('src/job-model.js', anchored(fs.readFileSync(path.join(REPO, 'src/job-model.js'), 'utf8'), "mark = h.unanswered === true && h.kind !== 'groups-unread', k =", 'mark = false, k =', 'the-mark-no-kind-of-its-own'), 'the-mark-no-kind-of-its-own'));
  ok(blind.a === `3 notifications held — ${REST}`, 'RED: the mark no kind of its own in the digest — one sentence for all three, untrue of the one that was sent', blind);
  const b = wake.beside || {};
  ok(b.posts === 1 && b.waits === 0 && /the nightly report finished/.test(b.frame) && /a second report finished/.test(b.frame) && /may have reached you already/.test(b.frame) && / — they were held until now — some may have reached the agent already$/.test(b.card) && !!HW.handoverFacts(b.card).why, 'a NEWER notice\'s frame carries it, ONE post for the two, and both the frame and the card\'s head keep the word of a repeat', b);
  ok(wake.closed === 0 && look.closed === 0 && wake.stands === true && b.closed === 1, 'For you\'s «notices wait», asked to close, stands while such a notice still waits (after a restart too), and goes when it leaves', { wake, look });
  const ownFirst = async (here) => {   // here: its write times out and the program is gone at the next look (nothing to park it for)
    const F = life(mk(), { here, answers: ['unanswered'] }), job = { id: 'jb-made-up', kind: 'task', name: 'nightly', state: 'done', owner: { conversation: { id: CIDN } }, access: { view: 'all', control: 'session' }, runs: [] };
    if (here) F.during = () => { F.gone = true; };
    F.session(); F.jm.jobs.set(job.id, job); F.jm._notifyOwner(job, { what: 'the nightly report finished' }); await waitFor(() => F.waits() === 1); await F.looks();
    const out = { posts: F.posts, waits: F.waits(), says: F.says(), card: F.card(), short: renderNotifStash(F.jm.peekNotifs(CIDN), { budget: 240 }) }; F.stop();
    return out;
  };
  const own = await ownFirst(false), ownHere = await ownFirst(true), plainShort = renderNotifStash([note('x'.repeat(300), Date.now())], { budget: 240 });
  ok([own, ownHere].every((x) => x.posts === 1 && x.waits === 1 && /may have reached you already/.test(x.says) && !/did not accept/.test(x.says) && /no answer came back/.test(x.card || '')), 'the job\'s own FIRST post, never answered for — by a paired machine, or by a program here that then ended — waits with the same word', { own, ownHere });
  ok(/^<vibespace-jobs-missed-while-away>1 job notification\(s\) arrived/.test(own.short) && /may have reached you already/.test(own.short) && /1 job notification\(s\) arrived/.test(plainShort) && !/reached you/.test(plainShort), 'the short form of a digest with no room says it too, and only then', { short: own.short, plainShort });
  const not = [await told({ first: 'refused' }), await told({ first: 'refused', here: true })];
  ok(not.every((x) => x.looks === 2 && x.waits === 0 && x.session === 2 && x.restart === 0), 'a post that was REFUSED was read by nobody: the chain posts it, once', not);
  const bare = M.load('src/server/stash-handover.js', anchored(SRC, "if (unanswered && jobsText && jm && typeof jm.noteUnanswered === 'function') jm.noteUnanswered(cid, jobs);", '', 'no-mark-on-an-unanswered-frame'), 'no-mark-on-an-unanswered-frame');
  const x = await told({ Mod: bare }), y = await told({ Mod: bare, by: 'look' });
  ok(x.looks === 2 && x.waits === 0 && y.looks === 1 && y.session === 2, 'RED (the release): the chain posts the wake\'s notice again, a second turn nobody typed; its own is posted again for the next session', { x, y });
  const early = M.load('src/jobs.js', anchored(fs.readFileSync(path.join(REPO, 'src/jobs.js'), 'utf8'), 'if ((this.pendingNotifs.get(cid) || []).some((n) => n && n.held && n.held.unanswered === true)) return;', '', 'item-goes-while-it-waits'), 'item-goes-while-it-waits');
  const z = await told({ Jobs: early.JobManager });
  ok(z.closed === 1 && z.waits === 1, 'RED: read as settled, For you\'s item goes while the notice still waits', z);
}

report();
