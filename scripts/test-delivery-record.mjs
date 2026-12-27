#!/usr/bin/env node
// test-delivery-record — B-574d (主开发 r15056, lane lg-store-writes): THE RECORD OF DELIVERY LANDS BEFORE WHAT IT CARRIED LEAVES, AND A START READS
// IT AS THE PROOF. A hand-over posts the messages waiting for a conversation, then writes its record (stash-handover.json), then lets the list
// (msg-stash.json) and the jobs' notices (job-notifications.json) drain. Killed between the steps, the next start takes out what the record shows
// delivered and leaves what it does not. FAST, in-process, the sibling of test-delivery-order (its rig, its placed facts): the REAL modules over
// scratch folders, the REAL store writer with its stand-in thread (the REAL writeJob; a placed hold or refusal is that thread's); a KILL is a new
// process's modules over the files as they stand; every red copy carries its witness (主开发 r5135 law 1).
//   D6 the record's write held by its storage after the post: the three waiting messages stay CLAIMED, on disk and in memory, the loop
//      turns, a typed turn's drain takes none, a second press is refused; the record lands, then they leave. RED: the drain not waiting
//   D7 A KILL AT EACH STEP (the files as they stand, a new process over them): the record not landed — the messages wait again, once each;
//      the record landed, the list's and the jobs' drains not — taken out, never told again. RED: the start without the rule (told again).
//      Entries that had no id of their own (an older file's, the wait watch's keyed one) leave with the rest: the claim gives them one. RED:
//      the claim without it — told again
//   D8 the frame handed back WHILE the hand-over waits for its record: the originals wait again, on disk, none lost, not posted again by
//      itself. RED: the drain after the wait whatever came back — in neither file
//   D9 a restore landed in the list, its mark not yet in the record, a kill: the record still names messages that wait and were never told —
//      they STAY (their file holds no claim of it). RED: the rule by the entry's id alone — taken out, lost
//   D10 a frame handed back while the list and the jobs' file could not write their drains (both still hold the claim), a kill: the record's
//      own mark is on disk first — the next start holds each once. RED: the marks written after the stores — read as delivered, taken out, lost
//   D11 the start asks a record older than its 24 h before it forgets it, and takes entries a gate keeps back now. REDS: forgotten first; the
//      gated view — told twice
//   D12 a notice taken from the park: a kill before the park let go lists it once more as «may have landed» (stated); handed back inside the
//      wait it waits once, in one place — also when the park's leave did not land before a kill. RED: put back without the park's id — twice
//   D13 the memory's own file unread at a start: what it shows delivered waits, nothing lost; at its lift it leaves. RED: not asked at the lift
//   C1 the channels engine is told exactly what a hand-over drained, once. RED: not told — the row's «last wake held» would stand
//   J8 (r15056 (6) over this engine) a record shows a job notice delivered, its file still holds that hand-over's claim: taken out when the engine
//      reads, the notice beside it stays. RED: the rule asked at the start alone — told again
//   J9 the notices' file unread at the start, the records read: the told notice leaves at that file's lift. RED: asked at the records' read alone
//   T the doors a hand-over stands on, read as text (moved here from the heavy strip suite, 主开发 r15177). CONTROLS: each pin taken out is named
// Run: node scripts/test-delivery-record.mjs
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
const ROOT = scratchDir('dlrec');
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* gone */ } });
const DP = 'src/server/conversation-deliver.js', SP = 'src/server/stash-handover.js';
const DELIVER = require(path.join(REPO, DP)), SH = require(path.join(REPO, SP));
const AR = require(path.join(REPO, 'src/agent-routes.js')), JM_MODEL = require(path.join(REPO, 'src/job-model.js'));
const { JobManager } = require(path.join(REPO, 'src/jobs.js'));
const asModule = (rel, code) => { const abs = path.join(REPO, rel); const m = new Module(abs, null); m.filename = abs; m.paths = Module._nodeModulePaths(path.dirname(abs)); m._compile(code, abs); return m.exports; };
const copyOf = (rel, edits, name) => { let code = fs.readFileSync(path.join(REPO, rel), 'utf8'); for (const [a, b] of edits) code = anchored(code, a, b, name); return asModule(rel, code); };
const PLANTS = new Map();
globalThis.__dlrecPlant = (n) => { PLANTS.set(n, (PLANTS.get(n) || 0) + 1); };
const MARK = (n) => `globalThis.__dlrecPlant && globalThis.__dlrecPlant(${JSON.stringify(n)}); `;
const redIf = (inForce, witness, cond, words, detail) => { if (inForce) return ok(cond, words, detail); console.log(`NOTE ⊘ SKIP: ${words} — NOT JUDGED: its plant was not read (${witness}; 主开发 r5135 law 1)`); return true; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** a FACT waited for, never a margin: bounded, the bound answers false */
const until = async (fact, boundMs = 8000) => { const end = Date.now() + boundMs; for (;;) { if (fact()) return true; if (Date.now() >= end) return false; await sleep(5); } };

// THE PLACED REFUSAL and THE PLACED HOLD are the store writer's stand-in thread's (scripts/fixtures/store-stand-writer.cjs, the REAL writeJob)
const STASH = 'msg-stash.json', PARK = 'msg-retry.json', MEMO = 'stash-handover.json', JOBS = 'jobs.json', NOTES = 'job-notifications.json';
const SWM = require(path.join(REPO, 'src/store-writer.js'));
const STAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs')).make(path.join(ROOT, 'stand'));
const FAIL = new (class extends Set { add(b) { STAND.failOn(b, true); return super.add(b); } delete(b) { STAND.failOn(b, false); return super.delete(b); } })();

const T0 = Date.UTC(2026, 10, 30, 12, 0);   // made up
const cidOf = (n) => `bbbbbbbb-0000-4000-8000-${String(n).padStart(12, '0')}`;
let seq = 0;
const dirOf = (tag) => { const d = path.join(ROOT, `${tag}-${++seq}`); fs.mkdirSync(d, { recursive: true }); return d; };
/** one process's delivery over `dataDir` (the REAL modules, or copies): the list, the park and the hand-over memory */
function rig(dataDir, { D = DELIVER, S = SH, claimLandMs = undefined, graceMs = undefined, jobs = false, onPost = null, channels = null } = {}) {   // jobs: the REAL jobs store beside them, its notices read as a start reads them; onPost: a fault placed at the instant of the post; channels: a stand-in engine
  const c = { now: T0 };
  const writer = roomyDoors(SWM.create({ workerPath: STAND.path, log: { warn: () => { }, log: () => { }, error: () => { } }, ...(graceMs ? { graceMs } : {}) }), STAND);   // graceMs: the sync bound a third of it
  const retryClock = { now: () => c.now, setTimeout: () => ({}), clearTimeout: () => { } };
  const sessions = new Map(), live = new Set(), posts = [], logs = [], said = [];
  const deliver = D.create({
    dataDir, activeSessions: sessions, serverSetting: () => undefined, retryClock, log: (...a) => logs.push(a.join(' ')), renderBatch: AR.renderMsgStash,
    peerMsg: { findPeer: (cid) => (live.has(cid) ? { name: cid, socketPath: '/dev/null', pid: process.pid } : null), postToPeer: async (peer, text) => { posts.push({ cid: peer.name, text, listAtPost: readJson(dataDir, STASH) }); if (onPost) onPost(); return { ok: true, phase: 'written' }; }, postChannelEvent: async () => ({ ok: false }) },
    getHosts: () => null, getConvIndex: () => null, emitPeerCard: () => true,
    authorizeSpend: () => ({ ok: true, identity: { key: 'slot-1', name: 'Personal' }, hold: { id: 'h1' } }), noteSpend: () => { }, releaseSpend: () => { }, writer,
  });
  const jm = jobs ? new JobManager({ dataDir, writer, log: (...a) => logs.push(a.join(' ')), broadcast: () => { }, notifyUser: () => ({ ok: true }), onStash: () => { }, deliverToConversation: async () => ({ ok: false }), peerReachable: () => false }) : null;
  if (jm) jm._loadNotifs();
  const view = S.create({ activeSessions: sessions, getDeliver: () => deliver, getJobs: () => jm, getGroups: () => null, getChannels: () => channels, broadcastSessions: () => { }, renderMsgStash: AR.renderMsgStash, renderNotifStash: JM_MODEL.renderNotifStash, debounceMs: 5, ...(claimLandMs != null ? { claimLandMs } : {}), writer, handoverLandMs: 100, log: { log: (...a) => said.push(a.join(' ')), warn: (...a) => said.push(a.join(' ')) }, now: () => c.now, dataDir });
  deliver.registerFrameRestorer((cid, text, meta) => view.restoreHandedOver(cid, text, meta));
  const goLive = (cid) => { live.add(cid); const s = { claudeSessionId: cid, backendSessionId: cid, mode: 'chat', backend: 'claude', name: 'live', _isStreaming: false }; sessions.set('w-' + cid, s); return s; };
  return { deliver, view, jm, posts, logs, said, goLive, c, writer, kill: () => { try { writer.stop(); } catch { } } };
}
/** THE KILL of a process: its writer stopped — nothing it still owes lands after (a new rig over the same folder is the next start) */
const kill = (r) => { if (r) r.kill(); };
const readJson = (dir, f) => { try { return JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { return null; } };
const inList = (r, cid, needle) => r.deliver.stashEntries(cid).filter((e) => e && String(e.text || '').includes(needle)).length;
const stashThree = (r, cid, tag) => { for (let i = 0; i < 3; i++) r.deliver.stashFor(cid, { source: 'agent', kind: 'peer', fromName: 'a made-up peer', text: `a made-up ${tag} ${i}` }); };
const hoOnDisk = (list, cid) => { const q = list && Array.isArray(list[cid]) ? list[cid] : []; return { n: q.length, stamped: q.filter((e) => e && e.ho).length }; };
/** r9846: the park's copy leaves on its OWN write after the list's landing (since U4 an urgent job on the writer's thread): a leg reads
 *  both files once both LANDED — the list's write, the loop turn its waiters run on, then the park's write — never after a margin */
const landed = async (r) => { await r.deliver.whenStashOnDisk({ timeoutMs: 8000 }); await new Promise((res) => setImmediate(res)); await r.deliver.whenRetryOnDisk({ timeoutMs: 8000 }); };
/** the start's read of `file` fails once (EIO): the list is HELD (unread) until its read again */
const placeRead = (file) => { const f = path.resolve(file), real = fs.readFileSync; let n = 0; fs.readFileSync = function (p, ...a) { if (typeof p === 'string' && path.resolve(p) === f && n < 1) { n++; throw Object.assign(new Error('a placed EIO at the read'), { code: 'EIO' }); } return real.call(this, p, ...a); }; return { restore: () => { fs.readFileSync = real; } }; };
const sweep = async (r, cid) => { const s = r.goLive(cid); await r.deliver.noteTurnEnd(s); await sleep(10); if (typeof r.deliver.whenRetryOnDisk === 'function') await r.deliver.whenRetryOnDisk({ timeoutMs: 5000 }); };   // B-574d U4: the park's moves are handed — a sweep ends on its landing

// THE HUB'S OWN WIRING of the jobs engine (J8, J9): made at the start, its two files read later — `starts()`
const JW = require(path.join(REPO, 'src/server/jobs-wiring.js')), { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
const noApp = { get() { }, post() { }, put() { }, delete() { }, patch() { }, use() { } };
const hubRig = (dir, { S = SH } = {}) => {
  const logs = [], sessions = new Map(), log = (...a) => logs.push(a.join(' '));
  const deliver = DELIVER.create({ dataDir: dir, activeSessions: sessions, serverSetting: () => undefined, log, renderBatch: AR.renderMsgStash,
    peerMsg: { findPeer: () => null, postToPeer: async () => ({ ok: false }), postChannelEvent: async () => ({ ok: false }) },
    getHosts: () => null, getConvIndex: () => null, emitPeerCard: () => true, authorizeSpend: () => ({ ok: true, identity: { key: 'slot-1', name: 'Personal' }, hold: { id: 'h1' } }), noteSpend: () => { }, releaseSpend: () => { } });
  const todos = new UserTodoManager({ dataDir: dir, onChange: () => { } });
  const w = JW.create({ app: noApp, dataDir: dir, broadcastAll: () => { }, userTodos: todos, log, serverSetting: () => undefined, taskGroups: null, activeSessions: sessions, deliver });
  const view = S.create({ activeSessions: sessions, getDeliver: () => deliver, getJobs: () => w.jm, getGroups: () => null, broadcastSessions: () => { }, renderMsgStash: AR.renderMsgStash, renderNotifStash: JM_MODEL.renderNotifStash, debounceMs: 5, log: { log, warn: log }, dataDir: dir });
  return { jm: w.jm, logs, starts: () => { w.jm.init(); quiet(w.jm); }, end: () => { quiet(w.jm); deliver.closeRetries(); } };
};
const quiet = (jm) => { for (const t of jm._timers || []) { clearInterval(t); clearTimeout(t); } };
const flushed = () => { SWM.storeWriter().flushSync(); };   // what a stop would still write
const raw = (dir, f) => { try { return fs.readFileSync(path.join(dir, f), 'utf8'); } catch { return null; } };
const jobRow = (id, name, extra = {}) => ({ id, kind: 'task', name, state: 'done', createdAt: T0, owner: { conversation: { id: cidOf(31) } }, access: { view: 'all', control: 'session' }, runs: [], ...extra });
const noteRow = (jobId, ts, text) => ({ jobId, jobName: jobId, text, ts, urgency: 'low', held: { kind: 'not-running' } });
const plantJobs = (dir, more = {}) => {
  fs.writeFileSync(path.join(dir, JOBS), JSON.stringify([jobRow('jb-kept1', 'kept one'), jobRow('jb-kept2', 'kept two'), jobRow('jb-kept3', 'kept three')]));
  fs.writeFileSync(path.join(dir, NOTES), JSON.stringify({ [cidOf(32)]: [noteRow('jb-kept1', T0, 'a made-up result'), noteRow('jb-kept2', T0 + 1, 'another made-up result')], ...more }));
  return { jobs: raw(dir, JOBS), notes: raw(dir, NOTES) };
};
const count = (dir, f) => { const j = readJson(dir, f); return Array.isArray(j) ? j.length : Object.values(j || {}).reduce((a, q) => a + (Array.isArray(q) ? q.length : 0), 0); };
const same = (dir, was) => raw(dir, JOBS) === was.jobs && raw(dir, NOTES) === was.notes;
/** the start's own steps, by LOOP TURNS, never by a margin: each is due at 0 ms, and each step it starts in a later turn */
const windowTurns = async () => { for (let i = 0; i < 30; i++) await sleep(1); };
const END_MS = 3000, RED_MS = 100;   // the end each leg waits for; a red copy's never comes (what it shows stands before the engine read), so it waits little

// the lines, word for word (the red copies)
const WAIT_REC = "      if (rec.msg.length || rec.jobs.length) await recordLanded(cid, id);\n";
const BACK_REC = "      const back = !!rec.restored;\n";
const RULE_START = "  if (delivered.size) schedule(() => takeOutAtReads(), 0);\n";
const AT_READS = "    jm.afterRead(last, { notices: true });\n";
const MINT = '{ sidOf(e); e.ho = tag; }';
const PARK_SID = "...(e.id != null && String(e.id) ? { sid: `p-${String(e.id).slice(0, 80)}` } : {}),";
const AT_LIFT = "    takeOutAtReads();   // B-574d: what the file's unrestored records name, before a kept frame gives originals back\n";
const TELL_CHANNELS = "      noteChannelsHandedOver(cid, tookStashed);\n";
const CLAIMED_REC = "    const claimed = (store, cid, id) => Array.isArray(store.releasedAtBoot) && store.releasedAtBoot.some((x) => x && x.cid === cid && Array.isArray(x.ids) && x.ids.includes(id));\n";
/** THE FILES AS THEY STAND: a kill leaves exactly these (every one is whole: written beside and renamed) — a new process starts over the copy,
 *  and the first one goes on over its own folder without touching it */
const cut = (dir, tag) => { const to = dirOf(tag); for (const f of [STASH, PARK, MEMO, NOTES]) { try { fs.copyFileSync(path.join(dir, f), path.join(to, f)); } catch { /* not there */ } } return to; };
const recs = (dir) => Object.values(readJson(dir, MEMO) || {});
const note = (cid, i) => ({ jobId: `jb-order${i}`, jobName: `made-up job ${i}`, text: `a made-up result ${i}`, ts: T0 + i, urgency: 'low', held: { kind: 'not-running' } });
const notesWaiting = (r, cid) => r.jm.peekNotifs(cid).map((n) => n.jobId).sort().join(',');
const takenLine = (r) => r.said.find((l) => /left the waiting lists/.test(l)) || '';

console.log('D6 the record of delivery lands before what it carried leaves the list');
{
  const run = async (S, tag) => {
    const dir = dirOf(tag), P = cidOf(41), r = rig(dir, { S, graceMs: 600 });
    try {
      stashThree(r, P, 'recorded'); const s = r.goLive(P);
      STAND.clearApplied(MEMO); STAND.holdUntil(MEMO);   // PLACED: the record's write held by its storage until this leg lets it go
      let done = null; const p = r.view.handOver('w-' + P); p.then((x) => { done = x; }, (e) => { done = { ok: false, error: String(e && e.message) }; });
      await until(() => r.posts.length === 1 && STAND.applied(MEMO).includes('hold'));   // posted, its record on its way and held
      let turns = 0; for (let i = 0; i < 20; i++) { await new Promise((res) => setImmediate(res)); turns++; }
      const mem = r.deliver.stashEntries(P), second = await r.view.handOver('w-' + P);
      const at = { answered: !!done, turns, inMemory: mem.length, claimed: mem.filter((e) => e && e.ho).length, file: hoOnDisk(readJson(dir, STASH), P), typed: r.deliver.drainStash(P).length, second: second && second.code, records: recs(dir).length };
      STAND.unhold(MEMO); await p; await r.deliver.whenStashOnDisk({ timeoutMs: 5000 });
      return { ...at, ok: !!(done && done.ok), after: r.deliver.stashEntries(P).length, afterDisk: hoOnDisk(readJson(dir, STASH), P).n, afterRecords: recs(dir).length, idle: s._isStreaming === false };
    } finally { STAND.unhold(MEMO); kill(r); }
  };
  const d6 = await run(SH, 'd6');
  ok(!d6.answered && d6.turns === 20 && d6.records === 0 && d6.inMemory === 3 && d6.claimed === 3 && d6.file.n === 3 && d6.file.stamped === 3 && d6.typed === 0 && d6.second === 'in_flight' && d6.ok && d6.after === 0 && d6.afterDisk === 0 && d6.afterRecords === 1,
    `D6 THE RECORD FIRST: posted, its record not on disk (${d6.records}) — the three messages stay claimed (${d6.claimed} in memory, ${d6.file.stamped} in the file), the loop turns, a typed turn takes ${d6.typed}, a second press is «${d6.second}»; the record lands (${d6.afterRecords}) and they leave (${d6.after} in memory, ${d6.afterDisk} on disk)`, d6);
  PLANTS.clear();
  const d6x = await run(copyOf(SP, [[WAIT_REC, '      ' + MARK('D6') + '\n']], 'the drain not waiting for the record'), 'd6x');
  redIf((PLANTS.get('D6') || 0) > 0, `the copy's drain ran ${PLANTS.get('D6') || 0} time(s)`, d6x.records === 0 && d6x.inMemory === 0, `D6 RED CONTROL (the drain not waiting): the messages left the list (${d6x.inMemory}) while no record of them was on disk (${d6x.records})`, d6x);
}

console.log('D7 a kill at each step of a hand-over — with its record on disk nothing is told again, without it nothing is lost');
{
  // three messages and two job notices in one hand-over; the files as they stand at the kill, a new process over them
  const start = async (dir, P, S, tag) => { const r2 = rig(dir, { S, jobs: true }); await until(() => !!takenLine(r2), 200); await sleep(20); const out = { list: [0, 1, 2].map((i) => inList(r2, P, `a made-up cut ${i}`)).join(','), notes: notesWaiting(r2, P), line: takenLine(r2) }; kill(r2); return out; };
  const run = async (S2, tag, { hold }) => {
    const dir = dirOf(tag), P = cidOf(42);
    const r = rig(dir, { jobs: true, graceMs: 600, onPost: () => { for (const f of hold) STAND.holdUntil(f); } });   // PLACED at the post: the claims are on disk already
    let left = null;
    try {
      stashThree(r, P, 'cut'); r.jm.restoreNotifs(P, [note(P, 1), note(P, 2)]); r.goLive(P);
      for (const f of [STASH, MEMO, NOTES]) STAND.clearApplied(f);
      const p = r.view.handOver('w-' + P); p.catch(() => { });
      if (hold.includes(MEMO)) await until(() => STAND.applied(MEMO).includes('hold')); else await p;
      if (!hold.length) { await r.deliver.whenStashOnDisk({ timeoutMs: 5000 }); await r.jm.whenNotifsLanded({ timeoutMs: 5000 }); }   // the leg with nothing held: both drains landed
      left = cut(dir, tag + '-cut');
      for (const f of hold) STAND.unhold(f);
      await p;
    } finally { for (const f of hold) STAND.unhold(f); kill(r); }
    const at = { records: recs(left).length, list: hoOnDisk(readJson(left, STASH), P), notes: ((readJson(left, NOTES) || {})[P] || []).filter((n) => n && n.ho).length };
    return { ...at, next: await start(left, P, S2, tag) };
  };
  const a = await run(SH, 'd7a', { hold: [MEMO] });
  ok(a.records === 0 && a.list.stamped === 3 && a.notes === 2 && a.next.list === '1,1,1' && a.next.notes === 'jb-order1,jb-order2' && !a.next.line, `D7 KILLED BEFORE THE RECORD LANDED (${a.records} on disk; the files hold ${a.list.stamped} messages and ${a.notes} notices, claimed): the next start holds each ONCE (${a.next.list}; ${a.next.notes}) — a repeat at worst, never a loss`, a);
  const b = await run(SH, 'd7b', { hold: [STASH, NOTES] });
  ok(b.records === 1 && b.list.stamped === 3 && b.notes === 2 && b.next.list === '0,0,0' && b.next.notes === '' && /3 messages and 2 job notices/.test(b.next.line), `D7 KILLED WITH THE RECORD ON DISK, THE TWO DRAINS NOT (the files still hold ${b.list.stamped} + ${b.notes}, claimed): the next start takes them out — «${(b.next.line.match(/3 messages[^,]*taken out[^,]*/) || [''])[0]}»`, b);
  const c = await run(SH, 'd7c', { hold: [] });
  ok(c.records === 1 && c.list.n === 0 && c.next.list === '0,0,0' && c.next.notes === '' && !c.next.line, `D7 KILLED AFTER BOTH LANDED: nothing waits (${c.next.list}), nothing said`, c);
  PLANTS.clear();
  const bx = await run(copyOf(SP, [[RULE_START, '  ' + MARK('D7') + '\n']], 'a start without the rule'), 'd7x', { hold: [STASH, NOTES] });
  redIf((PLANTS.get('D7') || 0) > 0, `the copy's start ran ${PLANTS.get('D7') || 0} time(s)`, bx.records === 1 && bx.next.list === '1,1,1' && bx.next.notes === 'jb-order1,jb-order2', `D7 RED CONTROL (a start without the rule): what the record shows delivered waits again (${bx.next.list}; ${bx.next.notes}) — told a second time`, bx);
}
{
  // an older file's entry (no id in it), one filed now, and the wait watch's keyed entry (filed without an id) in one hand-over
  const run = async (D, tag) => {
    const dir = dirOf(tag), P = cidOf(49);
    fs.writeFileSync(path.join(dir, STASH), JSON.stringify({ [P]: [{ source: 'agent', kind: 'peer', fromName: 'a made-up peer', text: 'a made-up bare 0', ts: T0 }] }));
    const r = rig(dir, { D, graceMs: 600, onPost: () => STAND.holdUntil(STASH) });   // PLACED at the post: the claim is on disk already, the drain is not
    let left = null, bare = null, h = null;
    try {
      r.deliver.stashFor(P, { source: 'agent', kind: 'peer', fromName: 'a made-up peer', text: 'a made-up bare 1' });
      r.deliver.stashSlot(P, 'wait-watch', { source: 'agent', fromName: 'VibeSpace', text: 'a made-up bare 2' }, { set: ['a-member'] });
      bare = r.deliver.stashEntries(P).filter((e) => e && !e.sid).length; r.goLive(P);
      h = await r.view.handOver('w-' + P);
      left = cut(dir, tag + '-cut');
    } finally { STAND.unhold(STASH); kill(r); }
    const rec = recs(left)[0] || {}, disk = hoOnDisk(readJson(left, STASH), P);   // the kill's own files, read BEFORE the next start writes over them
    const r2 = rig(left); await until(() => !!takenLine(r2), 200); await sleep(20);
    const out = { ok: !!(h && h.ok), bare, named: (rec.msg || []).filter((m) => m && m.sid).length, disk, next: [0, 1, 2].map((i) => inList(r2, P, `a made-up bare ${i}`)).join(','), line: takenLine(r2) };
    kill(r2); return out;
  };
  const e = await run(DELIVER, 'd7e');
  ok(e.ok && e.bare === 2 && e.named === 3 && e.disk.stamped === 3 && e.next === '0,0,0' && /3 messages and 0 job notices/.test(e.line), `D7 ENTRIES WITH NO ID OF THEIR OWN (${e.bare} of 3: an older file's, the wait watch's): the claim gives each one, the record names all ${e.named}, and killed before the drain the next start takes out all three (${e.next})`, e);
  PLANTS.clear();
  const ex = await run(copyOf(DP, [[MINT, `{ ${MARK('D7e')}e.ho = tag; }`]], 'the claim without the id'), 'd7ex');
  redIf((PLANTS.get('D7e') || 0) > 0, `the copy's claim ran ${PLANTS.get('D7e') || 0} time(s)`, ex.bare === 2 && ex.named === 1 && ex.next === '1,0,1', `D7 RED CONTROL (the claim without the id): the record cannot name two of them, and they wait again (${ex.next}) — told a second time`, ex);
}

console.log('D8 the frame handed back while the hand-over waits for its record — the originals wait again, none lost');
{
  const run = async (S, tag) => {
    const dir = dirOf(tag), P = cidOf(43), r = rig(dir, { S, graceMs: 600 });
    try {
      stashThree(r, P, 'returned'); r.goLive(P);
      STAND.clearApplied(MEMO); STAND.holdUntil(MEMO);
      const p = r.view.handOver('w-' + P);
      await until(() => r.posts.length === 1 && STAND.applied(MEMO).includes('hold'));
      const k = r.view.restoreHandedOver(P, r.posts[0].text, { kind: null });   // the wrapper's ok:false, inside the wait
      STAND.unhold(MEMO); const h = await p;
      const asked = [await r.view.whenMemoryOnDisk({ timeoutMs: 5000 }), await r.deliver.whenStashOnDisk({ timeoutMs: 5000 })];
      await until(() => hoOnDisk(readJson(dir, STASH), P).n === r.deliver.stashEntries(P).length);   // the FACT the cut reads: the list's file holds what waits (a write that failed and is written again answers `asked` false first)
      const owes = () => recs(dir).some((x) => x && x.msgOwed);   // the record still owes the list its messages (a kill now: the next start puts them back from it): waited for, so the cut reads the LIST's word alone
      const letGo = await until(() => !owes());
      const left = cut(dir, tag + '-cut'), disk = hoOnDisk(readJson(left, STASH), P), r2 = rig(left); await sleep(40);   // disk: read before the next start writes over it
      const out = { asked, letGo, k, code: h && h.code, cameBack: !!(h && h.cameBack), okd: !!(h && h.ok), waiting: [0, 1, 2].map((i) => inList(r, P, `a made-up returned ${i}`)).join(','), claimed: r.deliver.claimedCount ? r.deliver.claimedCount(P) : null, disk, next: [0, 1, 2].map((i) => inList(r2, P, `a made-up returned ${i}`)).join(','), posts: r.posts.length };
      kill(r2); return out;
    } finally { STAND.unhold(MEMO); kill(r); }
  };
  const d8 = await run(SH, 'd8');
  ok(d8.k === 3 && d8.letGo && !d8.okd && d8.cameBack && d8.code === 'unreachable' && d8.waiting === '1,1,1' && !d8.claimed && d8.disk.n === 3 && d8.disk.stamped === 0 && d8.next === '1,1,1' && d8.posts === 1, `D8 HANDED BACK INSIDE THE WAIT: answered «${d8.code}», not delivered; the three wait again once each (${d8.waiting}), unclaimed, on disk (${d8.disk.n}), and at the next start (${d8.next}); posted ${d8.posts} time`, d8);
  PLANTS.clear();
  const d8x = await run(copyOf(SP, [[BACK_REC, '      ' + MARK('D8') + 'const back = false;\n']], 'the drain whatever came back'), 'd8x');
  redIf((PLANTS.get('D8') || 0) > 0, `the copy's drain ran ${PLANTS.get('D8') || 0} time(s)`, d8x.k === 3 && d8x.letGo && d8x.waiting === '0,0,0' && d8x.disk.n === 0 && d8x.next === '0,0,0', `D8 RED CONTROL (the drain after the wait whatever came back): in neither place (${d8x.waiting}; next start ${d8x.next}) — lost`, d8x);
}

console.log('D9 a restore landed in the list, its mark not in the record: the start leaves what waits — the record\'s id is not enough');
{
  const run = async (S, tag) => {
    const dir = dirOf(tag), P = cidOf(44), r = rig(dir);
    let left = null, k = 0;
    try {
      stashThree(r, P, 'restored'); r.goLive(P);
      const h = await r.view.handOver('w-' + P); await r.deliver.whenStashOnDisk({ timeoutMs: 5000 });
      FAIL.add(MEMO);   // PLACED: the record's restored mark refused by its storage
      k = r.view.restoreHandedOver(P, r.posts[0].text, { kind: null });
      await until(() => r.view.memoryHealth().failures > 0);
      left = cut(dir, tag + '-cut');
      if (!h || !h.ok) throw new Error('the hand-over did not post');
    } finally { kill(r); FAIL.delete(MEMO); }
    const rec = recs(left)[0] || {}, disk = hoOnDisk(readJson(left, STASH), P);
    const r2 = rig(left, { S }); await sleep(60);
    const out = { k, unrestored: !rec.restored && Array.isArray(rec.msg) && rec.msg.length === 3, disk, next: [0, 1, 2].map((i) => inList(r2, P, `a made-up restored ${i}`)).join(','), line: takenLine(r2) };
    kill(r2); return out;
  };
  const d9 = await run(SH, 'd9');
  ok(d9.k === 3 && d9.unrestored && d9.disk.n === 3 && d9.disk.stamped === 0 && d9.next === '1,1,1' && !d9.line, `D9 A RECORD THAT STILL NAMES WHAT WAITS (three in the list's file, no claim; the record without its mark): the start leaves them (${d9.next})`, d9);
  PLANTS.clear();
  const d9x = await run(copyOf(SP, [[CLAIMED_REC, "    const claimed = () => { " + MARK('D9') + "return true; };\n"]], 'the rule by the id alone'), 'd9x');
  redIf((PLANTS.get('D9') || 0) > 0, `the copy's rule ran ${PLANTS.get('D9') || 0} time(s)`, d9x.unrestored && d9x.next === '0,0,0', `D9 RED CONTROL (the rule by the entry's id alone): taken out though never told (${d9x.next}) — lost`, d9x);
}

console.log('J8 a hand-over\'s record names a job notice the file still holds claimed — the engine reads later than the start: the notice leaves at that read');
{
  const run = async (S, tag, endMs = END_MS) => {
    const dir = dirOf(tag), C = cidOf(45), told = noteRow('jb-kept3', T0 + 3, 'a made-up notice already told'), other = noteRow('jb-kept2', T0 + 4, 'a made-up notice nobody told');
    const was = plantJobs(dir, { [C]: [{ ...told, ho: 'ho-x-2' }, other] });
    fs.writeFileSync(path.join(dir, MEMO), JSON.stringify({ 'ho-x-2': { cid: C, msg: [], jobs: [told], at: Date.now(), text: 'a frame (hand-over ho-x-2)' } }));
    const r = hubRig(dir, { S });
    await windowTurns(); flushed();
    const o = { same: same(dir, was), saidInWindow: r.logs.filter((l) => /left the waiting lists/.test(l)).length };
    r.starts(); await until(() => count(dir, NOTES) === 3, endMs); flushed();
    Object.assign(o, { waits: r.jm.peekNotifs(C).map((n) => n.jobId).join(','), onDisk: count(dir, NOTES), other: r.jm.peekNotifs(cidOf(32)).length, said: r.logs.filter((l) => /left the waiting lists \(ho-x-2\) — 0 messages and 1 job notice /.test(l)).length });
    r.end(); return o;
  };
  const j8 = await run(SH, 'j8');
  ok(j8.same && !j8.saidInWindow && j8.waits === 'jb-kept2' && j8.onDisk === 3 && j8.other === 2 && j8.said === 1, `J8 nothing taken before the engine read; at its read the told notice leaves, the one beside it waits on (${j8.waits}), on disk ${j8.onDisk}, said ${j8.said} time`, j8);
  PLANTS.clear();
  const j8x = await run(copyOf(SP, [[AT_READS, '    ' + MARK('J8') + '\n']], 'the rule asked at the start alone'), 'j8x', RED_MS);
  redIf((PLANTS.get('J8') || 0) > 0, `the copy's start ran ${PLANTS.get('J8') || 0} time(s)`, j8x.waits === 'jb-kept3,jb-kept2' && j8x.said === 0, `J8 RED CONTROL (the rule asked at the start alone, before the engine read): the told notice waits again (${j8x.waits}) — told twice`, j8x);
}

console.log('J9 …the notices\' own file cannot be read at the start, the records can — the told notice leaves at THAT file\'s lift');
{
  const run = async (S, tag, endMs = END_MS) => {
    const dir = dirOf(tag), C = cidOf(45), told = noteRow('jb-kept3', T0 + 3, 'a made-up notice already told'), other = noteRow('jb-kept2', T0 + 4, 'a made-up notice nobody told');
    plantJobs(dir, { [C]: [{ ...told, ho: 'ho-x-2' }, other] });
    fs.writeFileSync(path.join(dir, MEMO), JSON.stringify({ 'ho-x-2': { cid: C, msg: [], jobs: [told], at: Date.now(), text: 'a frame (hand-over ho-x-2)' } }));
    const r = hubRig(dir, { S });
    await windowTurns();
    const eio = placeRead(path.join(dir, NOTES)); try { r.starts(); } finally { eio.restore(); }
    await windowTurns();
    const said = () => r.logs.filter((l) => /left the waiting lists \(ho-x-2\)/.test(l)).length;
    const o = { held: !!r.jm._notifsUnread, records: r.jm.jobs.size, saidWhileHeld: said(), fileThen: count(dir, NOTES) };
    await r.jm._notifsRetry();   // its own read again, asked now
    await until(() => count(dir, NOTES) === 3, endMs); flushed();
    Object.assign(o, { heldAfter: !!r.jm._notifsUnread, waits: r.jm.peekNotifs(C).map((n) => n.jobId).join(','), onDisk: count(dir, NOTES), said: said() });
    r.end(); return o;
  };
  const j9 = await run(SH, 'j9');
  ok(j9.held && j9.records === 3 && !j9.saidWhileHeld && j9.fileThen === 4 && !j9.heldAfter && j9.waits === 'jb-kept2' && j9.onDisk === 3 && j9.said === 1, `J9 the records read, the notices held (${j9.fileThen} in their file, untouched): nothing taken yet; at their lift the told notice leaves, the one beside it waits on (${j9.waits}), said ${j9.said} time`, j9);
  PLANTS.clear();
  const j9x = await run(copyOf(SP, [[AT_READS, '    ' + MARK('J9') + 'jm.afterRead(last);\n']], 'the rule asked at the records\' read alone'), 'j9x', RED_MS);
  redIf((PLANTS.get('J9') || 0) > 0, `the copy's start ran ${PLANTS.get('J9') || 0} time(s)`, j9x.held && j9x.waits === 'jb-kept3,jb-kept2' && j9x.said === 0, `J9 RED CONTROL (the rule asked at the records' read alone): the told notice waits again (${j9x.waits}) — told twice`, j9x);
}

console.log('D10 the frame handed back while neither store could write its drain, then a kill — the record says «handed back» on disk first: none lost, none twice');
{
  const MARKS_FIRST = "    const handed = persistDelivered();   // HELD: false — the release's words\n";
  const run = async (S, tag) => {
    const dir = dirOf(tag), P = cidOf(46), refuse = [STASH, NOTES];
    const r = rig(dir, { S, jobs: true, graceMs: 600, onPost: () => { for (const f of refuse) FAIL.add(f); } });   // PLACED at the post: the claims are on disk already, both drains refused
    let left = null, k = 0, h = null; const passes = [];
    try {
      stashThree(r, P, 'back'); r.jm.restoreNotifs(P, [note(P, 1), note(P, 2)]); r.goLive(P);
      h = await r.view.handOver('w-' + P);   // its record lands
      const flush = r.writer.flushSync; r.writer.flushSync = (names, ...a) => { passes.push((names || []).map((f) => path.basename(f)).join('+')); return flush(names, ...a); };
      k = r.view.restoreHandedOver(P, r.posts[0].text, { kind: null });   // the wrapper's ok:false
      left = cut(dir, tag + '-cut');   // THE KILL, in the same turn
    } finally { kill(r); for (const f of refuse) FAIL.delete(f); }
    const rec = recs(left)[0] || {}, at = { k, passes: passes.slice(0, 2).join(' then '), ok: !!(h && h.ok), marked: !!rec.restored, owes: !!rec.msgOwed && !!rec.jobsOwed, list: hoOnDisk(readJson(left, STASH), P), notes: ((readJson(left, NOTES) || {})[P] || []).filter((n) => n && n.ho).length };
    const r2 = rig(left, { jobs: true }); await windowTurns();
    const out = { ...at, next: [0, 1, 2].map((i) => inList(r2, P, `a made-up back ${i}`)).join(','), nextNotes: notesWaiting(r2, P), line: takenLine(r2) };
    kill(r2); return out;
  };
  const d10 = await run(SH, 'd10');
  ok(d10.passes === `${MEMO} then ${STASH}`, `D10 the memory's mark is written first, in a pass of its own (${d10.passes}): a list whose write hangs keeps it from landing no longer than the writer's sideline does`, d10);
  ok(d10.ok && d10.k === 5 && d10.marked && d10.owes && d10.list.stamped === 3 && d10.notes === 2 && d10.next === '1,1,1' && d10.nextNotes === 'jb-order1,jb-order2' && !d10.line, `D10 HANDED BACK, BOTH FILES STILL HOLDING THE CLAIM (${d10.list.stamped} messages, ${d10.notes} notices): the record on disk says so (${d10.marked}) and owes both; killed, the next start holds each once (${d10.next}; ${d10.nextNotes})`, d10);
  PLANTS.clear();
  const d10x = await run(copyOf(SP, [[MARKS_FIRST, '    ' + MARK('D10') + 'const handed = false;\n']], 'the marks written after the stores'), 'd10x');
  redIf((PLANTS.get('D10') || 0) > 0, `the copy's restore ran ${PLANTS.get('D10') || 0} time(s)`, d10x.k === 5 && !d10x.marked && d10x.next === '0,0,0' && d10x.nextNotes === '', `D10 RED CONTROL (the marks written after the stores): the record on disk reads as delivered and the start takes out what the agent never got (${d10x.next}; «${d10x.nextNotes}») — lost`, d10x);
}

console.log('D11 the record at a start: one older than its day, and entries a gate keeps back now — what was told leaves all the same');
{
  const AGED = '  if (delivered.size) proofAsked = false;\n', RAW = '    const told = Object.keys(stash).filter((c) => isConvName(c) && Array.isArray(stash[c])).flatMap((c) => stash[c].filter((e) => e && !e.ho && e.sid && sids.has(e.sid)));';
  const run = async ({ S = SH, D = DELIVER, tag, at = T0, gate = false, listHeld = false }) => {
    const dir = dirOf(tag), P = cidOf(47), msg = [0, 1, 2].map((i) => ({ source: 'agent', kind: 'peer', fromName: 'a made-up peer', text: `a made-up told ${i}`, ts: T0 + i, sid: `s-told-${i}`, ...(gate ? { about: { made: 'up' } } : {}) }));
    fs.writeFileSync(path.join(dir, STASH), JSON.stringify({ [P]: msg.map((e) => ({ ...e, ho: 'ho-told-1' })) }));
    fs.writeFileSync(path.join(dir, NOTES), JSON.stringify({ [P]: [{ ...note(P, 1), ho: 'ho-told-1' }] }));
    fs.writeFileSync(path.join(dir, MEMO), JSON.stringify({ 'ho-told-1': { cid: P, at, text: 'a frame (hand-over ho-told-1)', msg, jobs: [note(P, 1)] } }));
    const pr = listHeld ? placeRead(path.join(dir, STASH)) : null; let r = null; try { r = rig(dir, { S, D, jobs: true }); } finally { if (pr) pr.restore(); }
    let keep = gate;
    if (gate) r.deliver.registerStashGate((cid, e) => (keep && e && e.about ? { keep: true } : null));   // in force before the start's rule runs
    await windowTurns(); await r.view.whenMemoryOnDisk({ timeoutMs: 5000 });
    const heldThen = !!r.deliver.stashHeld(), recsThen = recs(dir).length;
    if (listHeld) { await r.deliver.stashReadAgain(); await windowTurns(); await r.view.whenMemoryOnDisk({ timeoutMs: 5000 }); }   // the list's own lift
    const line = takenLine(r); keep = false;
    const out = { list: [0, 1, 2].map((i) => inList(r, P, `a made-up told ${i}`)).join(','), notes: notesWaiting(r, P), line, records: recs(dir).length, heldThen, recsThen };
    kill(r); return out;
  };
  const old = await run({ tag: 'd11a', at: T0 - 25 * 3600e3 });
  ok(old.list === '0,0,0' && old.notes === '' && /3 messages and 1 job notice /.test(old.line) && old.records === 0, `D11 A RECORD OF 25 HOURS AGO (the hub was stopped for a day): asked before it is forgotten — what it shows delivered leaves (${old.list}), then the record goes (${old.records} on disk)`, old);
  PLANTS.clear();
  const oldx = await run({ S: copyOf(SP, [[AGED, '  ' + MARK('D11') + '\n']], 'a record forgotten before it is asked'), tag: 'd11ax', at: T0 - 25 * 3600e3 });
  redIf((PLANTS.get('D11') || 0) > 0, `the copy's start ran ${PLANTS.get('D11') || 0} time(s)`, oldx.list === '1,1,1' && oldx.notes === 'jb-order1' && !oldx.line, `D11 RED CONTROL (forgotten before it is asked): what was told waits again (${oldx.list}; ${oldx.notes})`, oldx);
  const lh = await run({ tag: 'd11c', at: T0 - 25 * 3600e3, listHeld: true });
  ok(lh.heldThen && lh.recsThen === 1 && lh.list === '0,0,0' && lh.notes === '', `D11 …AND THE LIST UNREADABLE AT THAT START: the record stays (${lh.recsThen}) until the list reads, what it shows delivered then leaves (${lh.list})`, lh);
  PLANTS.clear();
  const lhx = await run({ S: copyOf(SP, [['(proofAsked && !listHeld())', `(${MARK('D11c').replace(/; $/, '')}, proofAsked)`]], 'a record forgotten while the list is held'), tag: 'd11cx', at: T0 - 25 * 3600e3, listHeld: true });
  redIf((PLANTS.get('D11c') || 0) > 0, `the age was asked ${PLANTS.get('D11c') || 0} time(s)`, lhx.heldThen && lhx.recsThen === 0 && lhx.list === '1,1,1', `D11 RED CONTROL (forgotten while the list is held): what was told waits again at the list's lift (${lhx.list})`, lhx);
  const kept = await run({ tag: 'd11b', gate: true });
  ok(kept.list === '0,0,0' && /3 messages and 1 job notice /.test(kept.line), `D11 ENTRIES A GATE KEEPS BACK AT THE START: taken out of the list itself, none waits once the gate lets go (${kept.list})`, kept);
  PLANTS.clear();
  const keptx = await run({ D: copyOf(DP, [[RAW, '    ' + MARK('D11b') + 'const told = stashEntries(cid).filter((e) => e && !e.ho && e.sid && sids.has(e.sid));\n']], 'the rule through the gated view'), tag: 'd11bx', gate: true });
  redIf((PLANTS.get('D11b') || 0) > 0, `the copy's rule ran ${PLANTS.get('D11b') || 0} time(s)`, keptx.list === '1,1,1', `D11 RED CONTROL (the rule through the gated view): the gate hid them, and they wait again once it lets go (${keptx.list})`, keptx);
}

console.log('D12 a notice a hand-over took from the retry park: killed with the record on disk it comes once more, listed as one that may have landed (the one exception, named in the kb); handed back inside the wait, it waits once and the park lets its copy go');
{
  const PN = 'a made-up parked notice', EVERY = [STASH, PARK];
  const run = async (tag, { back, parkHeld = false, S = SH }) => {   // parkHeld: the park's leave held by its storage at the kill
    const dir = dirOf(tag), P = cidOf(48);
    fs.writeFileSync(path.join(dir, PARK), JSON.stringify({ [P]: [{ id: 'rt-order-2', cid: P, text: PN, fromName: 'Background Work · job', kind: 'notification', spendReason: 'job-notification', producer: 'test', firstAt: T0, attempts: [{ at: T0, reason: 'timeout' }], nextAt: T0 + 3600e3, retries: 0 }] }));
    const hold = back ? [MEMO] : EVERY, r = rig(dir, { S, graceMs: 600, onPost: () => { for (const f of hold) STAND.holdUntil(f); } });
    let left = null, o = null;
    try {
      r.goLive(P); STAND.clearApplied(MEMO);
      const p = r.view.handOver('w-' + P); p.catch(() => { });
      if (back) {
        await until(() => STAND.applied(MEMO).includes('hold'));
        if (parkHeld) { hold.push(PARK); STAND.holdUntil(PARK); }
        const k = r.view.restoreHandedOver(P, r.posts[0].text, { kind: null });
        STAND.unhold(MEMO); const h = await p; if (parkHeld) await r.deliver.whenStashOnDisk({ timeoutMs: 5000 }); else await landed(r); await r.view.whenMemoryOnDisk({ timeoutMs: 5000 });
        o = { k, cameBack: !!(h && h.cameBack), waits: inList(r, P, PN), park: r.deliver.retryCount(P) };
      } else { const h = await p; o = { ok: !!(h && h.ok), records: recs(dir).length }; }
      left = cut(dir, tag + '-cut');
    } finally { for (const f of hold) STAND.unhold(f); kill(r); }
    const claimed = ((readJson(left, PARK) || {})[P] || []).filter((e) => e && e.ho).length;
    const r2 = rig(left); await windowTurns(); await sweep(r2, P);
    Object.assign(o, { claimed, posted: r.posts.length, next: inList(r2, P, PN), nextPosts: r2.posts.length, nextPark: r2.deliver.retryCount(P), said: r2.logs.some((l) => /its frame may have landed/.test(l)) });
    kill(r2); return o;
  };
  const a = await run('d12a', { back: false });
  ok(a.ok && a.records === 1 && a.claimed === 1 && a.posted === 1 && a.next === 1 && a.nextPosts === 0 && a.nextPark === 0 && a.said, `D12 KILLED BEFORE THE PARK LET ITS COPY GO (${a.claimed} claimed there, the record on disk): the next start lists it ONCE as one that may have landed (${a.next}), and posts nothing (${a.nextPosts})`, a);
  const b = await run('d12b', { back: true });
  ok(b.k === 1 && b.cameBack && b.waits === 1 && b.park === 0 && b.claimed === 0 && b.next === 1 && b.nextPosts === 0, `D12 HANDED BACK INSIDE THE WAIT: it waits once (${b.waits}), the park holds no copy (${b.park}); at the next start once (${b.next})`, b);
  const c = await run('d12c', { back: true, parkHeld: true });
  ok(c.k === 1 && c.cameBack && c.waits === 1 && c.claimed === 1 && c.next === 1 && c.nextPosts === 0 && c.nextPark === 0, `D12 …AND KILLED BEFORE THE PARK's LEAVE LANDED (the list holds it, the park's file still ${c.claimed}): one message, one id — it waits once at the next start (${c.next}), the park's copy taken as the list's (${c.nextPark} left)`, c);
  PLANTS.clear();
  const cx = await run('d12cx', { back: true, parkHeld: true, S: copyOf(SP, [[PARK_SID, `...(${MARK('D12c').replace(/; $/, '')}, {}),`]], 'the park\'s copy put back without its id') });
  redIf((PLANTS.get('D12c') || 0) > 0, `the copy's record ran ${PLANTS.get('D12c') || 0} time(s)`, cx.claimed === 1 && cx.next === 2, `D12 RED CONTROL (put back without the park's id): the same message waits ${cx.next} times at the next start`, cx);
}

console.log('D13 the memory of delivered hand-overs cannot be read at a start — what it shows delivered waits (nothing lost), and leaves at the memory\'s lift');
{
  const run = async (S, tag) => {
    const dir = dirOf(tag), P = cidOf(50), msg = [0, 1, 2].map((i) => ({ source: 'agent', kind: 'peer', fromName: 'a made-up peer', text: `a made-up unread ${i}`, ts: T0 + i, sid: `s-unread-${i}` }));
    fs.writeFileSync(path.join(dir, STASH), JSON.stringify({ [P]: [...msg.map((e) => ({ ...e, ho: 'ho-unread-1' })), { source: 'agent', kind: 'peer', fromName: 'a made-up peer', text: 'a made-up unread 3', ts: T0 + 3, sid: 's-unread-3' }] }));
    fs.writeFileSync(path.join(dir, MEMO), JSON.stringify({ 'ho-unread-1': { cid: P, at: T0, text: 'a frame (hand-over ho-unread-1)', msg, jobs: [] } }));
    const waiting = (r) => [0, 1, 2, 3].map((i) => inList(r, P, `a made-up unread ${i}`)).join(',');
    const pr = placeRead(path.join(dir, MEMO)); let r = null; try { r = rig(dir, { S }); } finally { pr.restore(); }
    await windowTurns();
    const o = { held: !!r.view.memoryHeld(), then: waiting(r), saidThen: !!takenLine(r) };
    await r.view.memoryReadAgain(); await windowTurns();   // its own read again, asked now
    Object.assign(o, { heldAfter: !!r.view.memoryHeld(), after: waiting(r), line: takenLine(r) });
    kill(r); return o;
  };
  const d13 = await run(SH, 'd13');
  ok(d13.held && d13.then === '1,1,1,1' && !d13.saidThen && !d13.heldAfter && d13.after === '0,0,0,1' && /3 messages and 0 job notices/.test(d13.line), `D13 THE MEMORY UNREAD: every message waits (${d13.then}), none is taken by a proof nobody read; at the memory's lift the three it shows delivered leave, the one beside them waits on (${d13.after})`, d13);
  PLANTS.clear();
  const d13x = await run(copyOf(SP, [[AT_LIFT, '    ' + MARK('D13') + '\n']], 'the rule not asked at the memory\'s lift'), 'd13x');
  redIf((PLANTS.get('D13') || 0) > 0, `the copy's lift ran ${PLANTS.get('D13') || 0} time(s)`, d13x.held && !d13x.heldAfter && d13x.after === '1,1,1,1' && !d13x.line, `D13 RED CONTROL (not asked at the memory's lift): what was told waits on (${d13x.after}) — told a second time`, d13x);
}

console.log('C1 the channels engine is told exactly what a hand-over drained (a refused wake\'s block that reached the agent clears its row\'s «last wake held»)');
{
  const run = async (S, tag) => {
    const dir = dirOf(tag), P = cidOf(51), told = [], channels = { noteHandedOver: async (cid, took) => { told.push({ cid, texts: (took || []).map((e) => e && e.text).join('|'), wakes: (took || []).filter((e) => e && e.about && e.about.wake).length }); return []; } };
    const r = rig(dir, { S, channels, onPost: () => r.deliver.stashFor(P, { source: 'agent', kind: 'peer', fromName: 'a made-up peer', text: 'a made-up later one' }) });   // it arrives while the hand-over is on its way
    try {
      r.deliver.stashFor(P, { source: 'channel', kind: 'notification', fromName: 'a made-up channel', text: 'a made-up held block', about: { keys: ['made/up'], wake: true } });
      r.deliver.stashFor(P, { source: 'agent', kind: 'peer', fromName: 'a made-up peer', text: 'a made-up peer line' }); r.goLive(P);
      const h = await r.view.handOver('w-' + P); await r.deliver.whenStashOnDisk({ timeoutMs: 5000 });
      return { ok: !!(h && h.ok), calls: told.length, first: told[0] || null, mine: !!told[0] && told[0].cid === P, waits: inList(r, P, 'a made-up later one') };
    } finally { kill(r); }
  };
  const c1 = await run(SH, 'c1');
  ok(c1.ok && c1.calls === 1 && c1.mine && c1.first.texts === 'a made-up held block|a made-up peer line' && c1.first.wakes === 1 && c1.waits === 1, `C1 told ${c1.calls} time, of the two it drained («${c1.first && c1.first.texts}»), never of the one that arrived meanwhile (it waits, ${c1.waits})`, c1);
  PLANTS.clear();
  const c1x = await run(copyOf(SP, [[TELL_CHANNELS, '      ' + MARK('C1') + '\n']], 'the engine not told'), 'c1x');
  redIf((PLANTS.get('C1') || 0) > 0, `the copy's drain ran ${PLANTS.get('C1') || 0} time(s)`, c1x.ok && c1x.calls === 0, `C1 RED CONTROL (the engine not told): ${c1x.calls} calls — the row would go on saying «last wake held»`, c1x);
}

console.log('T the doors a hand-over stands on, read as text (three pins of the heavy strip suite, here since 主开发 r15177: they went stale there and no fast gate saw it)');
{
  const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
  const PINS = [
    [DP, 'claimStash, claimedCount, restoreStash, registerFrameRestorer, restoreFrame, releasedAtBoot, flush', 'the list\'s claim door on the ladder'],
    ['src/jobs.js', 'claimNotifs(cid, entries, id = null) {', 'the job notices\' claim door'],
    [SP, 'releases.push(d.claimStash(cid, shownStashed, id));', 'the hand-over claims the list\'s entries by its id'],
    [SP, 'd.claimRetry(cid, shownParked, id, { handed: true })', 'and the park\'s, by the same id'],
    [SP, 'if (parkClaim) releases.push(parkClaim);', 'the park\'s claim released with the others'],
    [SP, 'releases.push(jm.claimNotifs(cid, jobs, id));', 'and the job notices\''],
    [DP, 'for (const e of mine) { sidOf(e); e.ho = tag; }', 'the claim is the entry\'s own stamp, its own id beside it'],
    [DP, 'if (mine.length && !handStash()) log(', 'handed to the list\'s writer at once, a refusal said'],
    [DP, 'if (took.length) { handStash(); stashChanged(cid); emitStash(\'drained\', cid, took, { by }); }', 'a drain by id is handed at once'],
    [DP, 'delete stash[cid]; handStash(); stashChanged(cid);', 'and a whole one'],
    [SP, 'at: now(), text: vibespaceNoticeText(frame) };', 'the delivered record keeps the frame\'s exact text'],
    [SP, "if (typeof rec.text === 'string') return echoed.trim() === rec.text.trim();", 'a restore asks for that text'],
    [SP, 'if (!sameFrame(rec, echoed, over && over.sha)) {', 'and gives nothing back without it (or without its digest, where the keeper has cleared it)'],
  ];
  const gone = (texts) => PINS.filter(([rel, words]) => !texts(rel).includes(words)).map(([, , why]) => why);
  /** the stop: the door shut, then the hand-overs in flight counted, then waited for → the order, or null */
  const stops = (sv) => { const at = sv.indexOf('function shutdown() {'), b = at < 0 ? '' : sv.slice(at, sv.indexOf('\n}\n', at)); const i = ['stashView.close();', 'n = stashView.inFlightCount();', 'settleInFlight({ stashView, deliver, n, m }).finally(shutdownNow)'].map((w) => b.indexOf(w)); return i.every((x) => x >= 0) && i[0] < i[1] && i[1] < i[2]; };
  const g = gone(read), sv = read('server.js');
  ok(g.length === 0 && stops(sv), `T every store has a claim door and the hand-over claims through each by its id; a claim and a drain are handed at once; the record keeps the frame's exact text, a restore asks for it; the stop shuts the door before it counts (${PINS.length} pins)`, { gone: g, stops: stops(sv) });
  const each = PINS.filter(([rel, words, why]) => { const x = gone((r) => (r === rel ? read(r).split(words).join('/* taken */') : read(r))); return x.length === 1 && x[0] === why; }).length;
  const late = stops(sv.replace('stashView.close(); n = stashView.inFlightCount();', 'n = stashView.inFlightCount(); stashView.close();'));
  ok(each === PINS.length && !late, `T CONTROLS: each pin's words taken out are named, that one alone (${each} of ${PINS.length}); a stop that counts before it shuts the door is ${late ? 'NOT seen' : 'seen'}`, { each, late });
}

report();
