#!/usr/bin/env node
// A WAKE OWED TO A CONVERSATION THAT GOES ON UNDER ANOTHER ID NEVER STARTS THE EARLIER ONE AGAIN (row B-8893, 主开发 r16958 / r16961 / r16963). A resume as a copy gives a conversation another id.
// The record of how it ended stands under the old id, and the create knows a live session by the id it has now: a message with a wake, sent to the name the message group still calls it by, started
// the old one beside it, a billed turn nobody typed, with the words of somebody who meant the one that runs.
// THE LAW: at the turn a wake is started, and once more right before the create, the start asks whether a session here carries on the conversation whose end is on record, and then what that one is called
// now, BY WHEN THE RUN THAT ENDED BEGAN (by its end, where a clock set back makes that the earlier of the two). Another id's: nothing starts, and the ended row says so, also with nothing waiting under
// the old id, until a session stands under that id again. Not known now: it stays owed. Not shown: nothing starts, said as that.
//   ① the id changes while the wake waits for the spend gate, over the four steps of the fault · ② what is sent, or done, after the change · ③ the old id's own: no change, a fork, opened again since
//   ④ the list not read, a change it does not show, a list that dropped changes · ⑤ the change comes between the ask and the create · ⑥ a copy the list never heard of, whose window still runs
//   ⑦ the words a person reads, and the hub's wiring · ⑧ the same with what waits moved at the change (the row's second part, src/server/waiting-follow.js): the wake is owed to the id of now, and that one is started
//   ⑩ a wake that waits because a program VibeSpace does not know runs its conversation (row B-de11): the change of id, an archive, the vendor's error, the bill, the name its sender reads (its pace and its row: scripts/test-unpressed-start.mjs ⑥)
//   ⑪ the conversation before a clear (row B-8656): its window lives on with another one, and nothing that waits for it starts it, no job and no schedule with the person's permission either, whatever an earlier end left on record
// ① to ⑦ stand without that mover: they are what the start itself says of a wake that could not go along (a group's, whose member stands under the earlier id still; one the list never heard of).
// REAL: the deliverer and its park, the hand-over with its ended rows, the resume line, the start, the reopen, the message groups, the kept records, the Task Groups' store with its one hook of a changed
// id, and the create's own guard. STAND-INS: the vendor's program and its inbox, the clock, the spend gate, who is on the roster, the account and its limit, the conversation list, and the jobs engine:
// a job's own words move with a changed id (record 4980), so a job's wake is asked here with something else waiting under the old one. Each law of this row beside a copy of the product without it
// (that a fork moves nothing is the verdict's own, src/copied-from.js: its red copies stand in scripts/test-grants-store.mjs and scripts/test-vault-own-after-copy.mjs).
// Run: node scripts/test-wake-follows-conversation.mjs
import { scratch, anchored } from './scratch.mjs';   // FIRST after node's own (§113)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { spellLanding, spellWatch } from './lib/park-landing.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), at = (f) => path.join(REPO, f), text = (f) => fs.readFileSync(at(f), 'utf8'), require = createRequire(import.meta.url);
const { ok, report } = checker();
const DELIVER = require(at('src/server/conversation-deliver.js')), SH = require(at('src/server/stash-handover.js')), RL = require(at('src/server/resume-line.js')), DWO = require(at('src/server/delivery-wake.js')), IR = require(at('src/server/inbox-reopen.js')), GE = require(at('src/server/groups-engine.js'));
const LINE = require(at('src/server/cleared-line.js')), AR = require(at('src/agent-routes.js')), BR = require(at('src/server/boot-restore.js')), WC = require(at('src/ws-create.js')), SG = require(at('src/server/spend-guard.js')), HOLD = require(at('src/server/groups-hold.js')), WIRE = require(at('src/server/task-groups-wiring.js')), OPS = require(at('src/server/conversation-ops.js'));
const GRANTS = require(at('src/server/grants-store.js')), TM = require(at('src/task-membership.js')), { TaskGroupManager } = require(at('src/task-groups.js')), { createChannelStore } = require(at('src/channel-store.js')), CF = require(at('src/copied-from.js'));
const DIR = scratch('wake-follows'); fs.rmSync(DIR, { recursive: true, force: true }); fs.mkdirSync(DIR, { recursive: true }); process.on('exit', () => { try { fs.rmSync(DIR, { recursive: true, force: true }); } catch { } });
const M = mutantCopies('wake-follows', REPO), DW_REL = 'src/server/delivery-wake.js', DW_SRC = text(DW_REL), DL_REL = 'src/server/conversation-deliver.js';
/** the start with one law taken out ([its line, what stands there instead]…) */
const red = (tag, ...edits) => M.load(DW_REL, edits.reduce((t, [a, b]) => anchored(t, a, b, tag), DW_SRC), tag);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIN = 60e3, T0 = 1_800_000_000_000, GATE = 'ledger-held-elsewhere', GOOD = { type: 'result', subtype: 'success', is_error: false };
let seq = 0;
const cidOf = () => `cccccccc-0000-4000-8000-${String(++seq).padStart(12, '0')}`;

/** the hub's parts over one folder and one clock. A = who writes, runs; B = who is written to, ended by a restart; NEW = the id a resume as a copy gives it.
 *  `began`: when B's run began; `W.gate`: the spend gate cannot judge; `W.unread`: the Task Groups' store is held; `begun`: this start has not finished reading it; `W.looking`: what happens while the reopen looks the conversation
 *  up, `W.keeping`: …while it reads the record, the last it waits for before the create; `W.fault`: the ask for the names throws it; `wake`, `deliver`, `hand`, `road` (the reopen), `wire` (the hook of a change): a copy of that
 *  module with one law taken out. `W.stranger`: a program that VibeSpace does not know runs it, so the create refuses a start that nobody pressed, and `W.refused` keeps which was asked for; `W.archived`: a person put it away; `W.paid`: what is held of turns nobody typed and was not given back, and what was counted. `goes`: what waits goes along with a change, as in the hub (⑧); `groups`: so do the message groups, and `ge`: a copy of their engine (⑨); `left`: B did not end, a 'chat' or a 'terminal' went on from it with NEW; `older`: behind an end, by a 'restart' or by a 'person', that is on record still; `W.granted`: a person lets its jobs wake it; `since`: whoever says whether it was left since (⑪) */
async function world({ wake = DWO, deliver: DEL = DELIVER, hand = SH, road = IR, wire = WIRE, ge = GE, goes = false, groups = false, ended = 'restart', begun = null, dated = true, began = T0 - 60 * MIN, left = null, older = null, since: SINCE = LINE.leftSince } = {}) {
  const dir = path.join(DIR, `w${++seq}`), at2 = (f) => path.join(dir, f); for (const f of ['home', 'meta', 'buffers', 'sockets']) fs.mkdirSync(at2(f), { recursive: true });
  const A = cidOf(), B = cidOf(), NEW = cidOf(), c = { now: T0, timers: [] }, sessions = new Map(), logs = [], log = (...a) => logs.push(a.join(' ')), quiet = { info: log, warn: log, log };
  const W = { A, B, NEW, c, sessions, logs, gate: null, unread: false, starts: [], frames: [], ends: [], asked: 0, reads: 0, looking: null, keeping: null, fault: null, names: 0, stranger: false, refused: [], archived: false, paid: { held: 0, counted: 0 } };
  const retryClock = { now: () => c.now, setTimeout: (fn, ms) => { const t = { at: c.now + Math.max(0, ms), fn }; c.timers.push(t); return t; }, clearTimeout: (t) => { const i = c.timers.indexOf(t); if (i >= 0) c.timers.splice(i, 1); } };
  const runs = (id) => [...sessions.entries()].find(([, s]) => s.claudeSessionId === id) || null, open = (id, sid = `s-${++seq}`) => { sessions.set(sid, { backend: 'claude', claudeSessionId: id, backendSessionId: id, name: 'beta', mode: 'chat', cwd: '/w', createdAt: c.now }); return sid; };
  open(A, 's-writer');
  // the Task Groups' store: its list of changed ids, and the ONE hook a change goes through
  const tasks = new TaskGroupManager({ dataDir: dir, homeDir: at2('home'), onChange: () => { } }), names = HOLD.namesOver({ getTasks: () => tasks, begun }); HOLD.setHeld(() => W.unread);
  // how it ended: the hub's kept records
  const br = BR.create({ rootDir: dir, PORT: 0, BUFFERS_DIR: at2('buffers'), META_DIR: at2('meta'), SOCKETS_DIR: at2('sockets'), DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '', activeSessions: sessions, sessionCounterRef: { value: 0 }, attachToDtach() { }, setupSessionPty() { }, readSessionMeta: () => ({}),
    writeSessionMeta() { }, deleteSessionMeta() { }, broadcastToSession() { }, broadcastActiveSessions() { }, refreshWebuiPids() { }, sbNoteServerOp() { }, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => null, note() { } });
  const FACTS = { goalStated: true, goalStatus: null, queueRead: true, queueCount: 0, mode: 'chat', folder: '/w' }, sock = () => `cw-${++seq}-1793600000000`;
  const byClock = (fn) => { const real = Date.now, back = () => { Date.now = real; }; let r = null; Date.now = () => c.now; try { r = fn(); } catch (e) { back(); throw e; } if (r && typeof r.then === 'function') return r.finally(back); back(); return r; };   // the hub stamps a change, and an end, with its own time: here, the scene's
  /** the run of `id` that began at `since` ends; `dated: false`: its record does not say when it began (an earlier version's) */
  W.ends_ = async (id, since, how = ended) => { const meta = { backend: 'claude', claudeSessionId: id, backendSessionId: id, name: 'beta', mode: 'chat', cwd: '/w', webuiSessionId: `s-${++seq}`, ...(dated ? { createdAt: since } : {}) };
    const kept = await byClock(() => (how === 'error' ? br.keepExitedAfterError(sock(), { ...meta, sockName: sock(), host: null }, `s-${seq}`, { error: 'overloaded', code: 1, at: 1 }) : br.keepEnded(sock(), meta, { kind: how === 'person' ? 'person' : 'restart' }, FACTS)));
    if (!kept || kept.stoppedAt !== c.now) throw new Error(`NOT FORMED: the record of how the run of ${id} ended ${kept ? 'does not carry the scene\'s time' : 'is not on disk'}`); };
  W.marked = async () => !!(((await br.keptRecordOf(`claude:${B}`)) || {}).meta || {}).afterError?.startedAt;
  W.kept = async (id) => !!(await br.keptRecordOf(`claude:${id}`)); W.consume = (id) => br.consumeKeptOf(runs(id)[1], GOOD); W.listed = async () => (await br.stoppedSessions()).map((r) => r.backendSessionId);
  if (!left || older) await W.ends_(B, began, older || ended);
  /** the window of B goes on with NEW */
  W.clears = (mode = 'chat', more = {}) => sessions.set('s-went-on', { backend: 'claude', claudeSessionId: NEW, backendSessionId: NEW, name: 'beta', mode, cwd: '/w', createdAt: began, _letGoThreads: [B], _letGoAt: c.now + 1, ...more }); if (left) W.clears(left);
  // the ladder, its park, the hand-over, the message groups
  const deliver = W.deliver = DEL.create({ dataDir: dir, activeSessions: sessions, serverSetting: () => undefined, retryClock, log, renderBatch: AR.renderMsgStash, getHosts: () => null, getConvIndex: () => null, emitPeerCard: () => true,
    peerMsg: { findPeer: (id) => (runs(id) ? { name: id, socketPath: '/dev/null' } : null), postToPeer: async (peer, words) => { W.frames.push({ id: peer.name, words }); return { ok: true, phase: 'written' }; }, postChannelEvent: async () => ({ ok: false }) },
    authorizeSpend: () => { W.paid.held++; return { ok: true, identity: { key: 'slot-1', name: 'Personal' }, hold: { id: `h${++seq}` } }; }, noteSpend() { W.paid.counted++; }, releaseSpend() { W.paid.held--; } });
  deliver.onRetry((ev, id, _e, x) => { if (ev === 'wake') W.ends.push(`${id === B ? 'old' : id === NEW ? 'new' : id} ${x.outcome}${x.code ? ' ' + x.code : ''}`); });
  const eng = W.eng = ge.create({ store: createChannelStore({ dir: at2('channels'), log: quiet }), deliver, broadcast() { }, now: () => c.now, paceClock: () => c.now, roster: () => [{ cid: A, name: 'alpha', groups: ['tg1'], reachability: null }, { cid: B, name: 'beta', groups: ['tg1'], reachability: null }], groupSetting: () => 'none', log: quiet });
  const view = hand.create({ activeSessions: sessions, getDeliver: () => deliver, getJobs: () => null, getGroups: () => eng, broadcastSessions() { }, renderMsgStash: AR.renderMsgStash, renderNotifStash: () => '', debounceMs: 5, log: quiet, now: () => c.now, dataDir: dir });
  // the one line, and the start on it: the record read by its own reader, the create asked at its own door
  const line = RL.createResumeLine({ start: (e) => e.payload.run(e), log });
  const opens = async (data, _by, { ws }) => { const id = data.resumeId; let past = false;
    const create = WC.createWsCreateHandler({ ctx: { activeSessions: sessions, adapterRegistry: { get: () => ({}) } }, noConvoRef: { map: { get() { past = true; throw new Error('past the guard: more than this scene has'); } } }, crashLoopRef: { map: new Map() } });
    try { await create(ws, { backend: 'claude', resume: true, resumeId: id, reqId: data.reqId }, new Map()); } catch { /* past its guard */ }
    if (past && W.stranger) { W.refused.push(id === B ? 'old' : id === NEW ? 'new' : id); ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: 'still_runs_there', message: 'a program that VibeSpace does not know runs this conversation (process 4321)' })); return; }
    if (past) { W.starts.push(id === B ? 'old' : id === NEW ? 'new' : id); ws.send(JSON.stringify({ type: 'created', sessionId: open(id) })); } };
  const { reopen } = road.create({ getOpenConversation: () => opens, activeSessions: sessions, keptOf: async (key) => { const r = await br.keptRecordOf(key), now = W.keeping; W.keeping = null; if (now) now(); return r; }, log, discover: async () => { await sleep(0); const now = W.looking; W.looking = null; if (now) now(); return { cwd: '/w', name: 'beta' }; } });
  const inbox = DWO.inboxOfOver({ deliver: () => deliver, activeSessions: sessions, isSocket: () => false, registryIds: () => new Set([...sessions.values()].map((s) => s.claudeSessionId)) });
  const factsOf = RL.factsReaderOver({ buffersDir: at2('buffers'), road: { kept: br.keptRecordOf }, readJson: async () => ({ goal: null, mode: 'chat', queue: [], queueReadAt: T0 }) });
  const orch = wake.create({ resumeLine: line, getStashHandover: () => view, now: () => c.now, sleep: () => Promise.resolve(), log, identityOf: () => ({ key: 'slot-1', name: 'Personal' }), quotaVerdictFor: () => ({ usable: true }), usageCacheKeyFor: () => 'k-1', jobGrantOf: () => ({ granted: W.granted === true, by: null }),
    spendGuard: { authorize: (o) => { W.asked++; if (!o || o.hold !== false) W.paid.held++; return W.gate ? { ok: false, why: W.gate, detail: 'another process holds it' } : { ok: true }; } },
    seams: { namesNow: (list) => { W.names++; if (W.fault) throw W.fault; return names.owners(list); }, keyOf: (id) => ({ sessionKey: `claude:${id}` }), factsOf: (key) => { W.reads++; return factsOf(key); }, isArchived: () => W.archived, rowOf: () => ({ headless: true, resumeContinues: left ? 'nothing' : 'goal' }), reopen, noteResumed() { },
      sessionStands: (key) => !!runs(key.slice(key.indexOf(':') + 1)), goesOnHere: wake.goesOnHereOver({ activeSessions: sessions }), leftSince: (key, at) => SINCE(key, at, sessions.values()), markAfterErrorStart: br.markAfterErrorStart,
      markPosting: (id) => deliver.markEndedPosting(id), markResumed: (id, f) => deliver.markEndedResumed(id, f), noteLateWake: (id, e, a) => deliver.noteLateWake(id, e, a), inboxOf: inbox } });
  deliver.registerEndedWake(Object.assign((id, e) => orch.onEndedWake(id, e), { caseOf: (id) => orch.owedCaseOf(id) }));   // (as the wiring has it: row B-bb2e)
  const spellOpen = spellWatch(logs), settle = async () => { for (let i = 0; i < 4; i++) { await deliver.settleRetries(3000); await spellLanding(deliver, at2('msg-retry.json'), null, spellOpen, { what: 'the wake scene\'s settle' }); await sleep(2); } };
  /** the clock to T0 + ms, each timer at its own time */
  W.at = async (ms) => { for (;;) { c.timers.sort((x, y) => x.at - y.at); const t = c.timers[0]; if (!t || t.at > T0 + ms) break; c.timers.shift(); c.now = Math.max(c.now, t.at); t.fn(); await settle(); } c.now = T0 + ms; await settle(); };
  /** the program of the window `sid` goes on as `to`: the session keeps what it was copied from, and THE ONE hook hears it. `copy: false` = a fork, a conversation of its own */
  W.opens = open; W.turnsInto = (sid, to, { copy = true, by = wire } = {}) => { const s = sessions.get(sid), was = s.backendSessionId; s.claudeSessionId = s.backendSessionId = to; if (CF.noteIdChange(s, was, { forkRequested: !copy }) !== (copy ? 'copy' : 'fork')) throw new Error('the scene: not the change it means');
    return byClock(() => by.followIdChange({ session: s, oldId: was, newId: to, copy }, { activeSessions: sessions, tasks, grants: GRANTS.forDir(dir), ...(goes ? { waiting: (change) => OPS.callOp('waitingFollow', change) } : {}), ...(groups ? { messageGroups: (was2, now2) => eng.conversationMoved(was2, now2) } : {}), keyOf: (_s, id) => `claude:${id}`, log() { } })); };
  HOLD.setNames(goes ? names : null); if (goes) deliver.setNames(names);
  /** a person resumes the old id, its program goes on as `to`, and its window is opened once more under that id: a window opened again keeps no earlier ids, so the list alone tells (⑥: a window that still runs) */
  W.resumed = (to = NEW, o = {}) => { const sid = open(B), v = W.turnsInto(sid, to, o); sessions.delete(sid); open(to); return v; };
  /** a restart ends the run of the window `sid` */
  W.stops = async (sid) => { const { backendSessionId: id, createdAt } = sessions.get(sid); sessions.delete(sid); await W.ends_(id, createdAt, 'restart'); };
  /** the message group of the two, and a message with a wake in it: to the member it calls by the old id */
  W.first = (o = {}) => eng.sendToAgent({ from: A, to: 'beta', text: 'please pick up the review', wake: true, ...o });
  W.again = () => eng.post({ group: eng.listFor(A)[0].id, from: A, text: 'and the tests, please', wake: true });
  /** the old id opened again by a person, a conversation of its own from here on; a restart ends that run */
  W.openedAgain = () => W.stops(open(B));
  /** a person answers an item of the OLD conversation: the page's own road, the reopen */
  W.reply = () => reopen({ sessionKey: `claude:${B}`, cwd: '/w' }, { by: 'a person' }); W.byKey = () => reopen({ sessionKey: `claude:${B}`, cwd: '/w' }, { by: 'a key', judged: { permission: 'default' }, byKey: true });   // …or an automation key's resume
  /** a background job's wake, with a receipt of the Outbox waiting under the same id (it waits for the next turn, and asks for none) */
  W.result = (job = { jobId: 'jb-1', jobName: 'nightly', wake: 'result' }, reason = 'done') => { byClock(() => deliver.stashFor(B, { source: 'agent', kind: 'notification', fromName: 'Outbox', text: 'the reply you drafted was sent' })); return deliver.parkEndedWake(B, { producer: 'jobs', spendReason: 'job-notification', kind: 'notification', fromName: `Background Work · ${job.jobName}`, reason, meta: job }); };
  W.reminds = () => W.result({ jobId: 'jb-2', jobName: 'every morning', wake: 'reminder' }, 'its time');   // …and a schedule's
  W.says = () => (view.waitsBefore(sessions.get('s-went-on')) || []).map((x) => `${x.id === B ? 'old' : x.id} ${x.n}`).join() || 'nothing';   // what the window that went on says of the one before
  W.waits = () => `${deliver.stashEntries(B).length} waiting, ${deliver.claimedCount(B)} claimed`; W.row = (id = B) => { const w = view.waitingAll()[id]; return w ? `${w.n} ${w.code}` : 'nothing'; }; W.hears = () => deliver.stashPeek(A).map((x) => x.text);
  /** the gate that could not judge can again: every wake that waits for it is asked once more */
  W.lift = async (ms) => { await W.at(ms); W.gate = null; SG.noteGateFree([GATE], c.now); await sleep(0); await W.at(ms + 1); };
  W.owed = () => deliver.endedEntries(B).length + (goes ? deliver.endedEntries(NEW).length : 0); W.answer = () => { const a = deliver.endedAnswerOf(B); return a ? a.code : null; }; W.laterMap = () => (tasks._state.later = tasks._state.later || {});
  /** what became of it: the programs started, who was handed a frame, how the wake ended, how many still wait */
  W.told = () => `starts: ${W.starts.join() || 'none'} · frames: ${W.frames.map((f) => (f.id === B ? 'old' : f.id === NEW ? 'new' : f.id)).join() || 'none'} · ${W.ends.join(', ') || 'no end'} · owed ${W.owed()}`;
  return W;
}
const NOTHING = 'starts: none · frames: none · old refused id_changed · owed 0', STARTED = 'starts: old · frames: old · old delivered · owed 0', OWED = 'starts: none · frames: none · no end · owed 1', AGAIN = NOTHING.replace(' · owed', ', old refused id_changed · owed');
const WHEN = 'at: since, kept: true', ASKED = '    { const went = wentOn(cid, key, facts); if (went) return went; }', LAST = ', still: (at) => { went = wentOn(cid, key, at && facts ? { ...facts, hostId: at.hostId } : facts);', UNSAID = ', still: (at) => { went = null;', byNow = (() => { let copy = null; return () => (copy = copy || red('by-the-hour-of-the-ask', [WHEN, 'at: Number.MAX_SAFE_INTEGER, kept: true'])); })();

console.log('① the id changes while the wake waits');
{
  /** a message with a wake to a conversation a restart ended, which the spend gate cannot judge yet; a person resumes it, it goes on under another id and ends a turn well; the gate judges again */
  const scene = async (o) => { const W = await world(o); W.gate = GATE; const sent = await W.first(); await W.at(10); const waits = W.told(), v = W.resumed().verdict; await W.at(MIN); const took = await W.consume(W.NEW), asked = W.asked; await W.lift(2 * MIN); return { W, waits, told: (sent.refused || []).find((x) => x.member === W.B) || {}, v, took, asked: W.asked - asked }; };
  const g = await scene();
  ok(g.told.parked === true && g.waits === OWED && g.v.go === true && g.took === null && await g.W.kept(g.W.B) === true && (await g.W.listed()).includes(g.W.B),
    '① (the scene) the wake is owed and waits for the spend gate; a resume gave its conversation another id, and a good turn of it took no record with it: how the OLD id ended is on record still', { sent: g.told, waits: g.waits, v: g.v, took: g.took });
  ok(g.W.told() === NOTHING && g.asked === 0, '① at its turn nothing starts and nobody is asked to pay: the earlier one is not started beside the one that goes on', { told: g.W.told(), asked: g.asked });
  ok(g.W.row() === '0 id_changed' && g.told.reason === 'a restart ended the conversation — it is resumed and gets this as a turn; should somebody resume it under another id before that, write to the one that goes on', '① the ended row says why, with nothing waiting under its id (the words are in the message group); the sender was told how it had ended, and of what came between', { row: g.W.row(), reason: g.told.reason });
  const r = await scene({ wake: red('never-asked', [ASKED, '    '], [LAST, UNSAID]) }), n = await scene({ wake: byNow() });
  ok(r.W.told() === STARTED && r.W.sessions.size === 3, '① RED, nobody asks (the release): the record under the old id lets it start, the create\'s guard sees no session of that id, and a second program runs and is handed the words', { told: r.W.told(), sessions: r.W.sessions.size });
  ok(n.W.told() === STARTED, '① RED, asked by the hour of the ask: no change since then, so the old one starts', n.W.told());
  const HSRC = text('src/server/stash-handover.js'), q = await scene({ hand: M.load('src/server/stash-handover.js', anchored(HSRC, 'if (!n && !(a && SAID_ALONE.has(a.code))) continue;', 'if (!n) continue;', 'row-by-count'), 'row-by-count') });
  ok(q.W.told() === NOTHING && q.W.row() === 'nothing', '① RED, a row only where something is counted: nothing started, and nobody is told', { told: q.W.told(), row: q.W.row() });
  /** the ended row after a fork of the old one stood here for a while (it shows that id until its first message), and after a person opened the old one itself, sent nothing and closed it; the page asks for the rows all along */
  const looked = (W) => { const f = W.opens(W.B); Object.assign(W.sessions.get(f), { _forkRequested: true, _forkSourceId: W.B, forkedFrom: [W.B] }); const l = [W.row()]; W.sessions.delete(f); l.push(W.row()); const s = W.opens(W.B); l.push(W.row()); W.sessions.delete(s); l.push(W.row()); return l.join(' · '); };
  const GO = 'if (localSessionFor(cid)) clearEndedAnswer(cid); else out.push(cid);', kept = await scene({ deliver: M.load(DL_REL, anchored(text(DL_REL), GO, 'out.push(cid);', 'said-for-good'), 'said-for-good') }), a = looked(g.W), ar = looked(kept.W);
  ok(a === 'nothing · 0 id_changed · nothing · nothing' && ar === 'nothing · 0 id_changed · nothing · 0 id_changed', '① the sentence goes once a session of its own stands under the old id again, not only with its next turn, and not for a fork that shows that id (RED, never taken away: it is said of a run that a person opened and closed)', { rows: a, red: ar });
}

console.log('② after the change');
{
  const later = async (o) => { const W = await world(o); W.gate = GATE; await W.first(); await W.at(10); W.resumed(); await W.lift(MIN); const before = W.told(); await W.at(5 * MIN); await W.again(); const owed = W.owed(); await W.at(6 * MIN); return { W, before, owed }; };
  const g = await later(), r = await later({ wake: byNow() });
  ok(g.before === NOTHING && g.owed === 1 && g.W.told() === AGAIN, '② a message sent minutes later, to the member the group still calls by the old id: it means the one that goes on, and the old one is not started for it', { before: g.before, owed: g.owed, told: g.W.told() });
  ok(r.before === STARTED, '② RED, asked by the hour of the ask: the old one starts, and hears the second message as well', { before: r.before, told: r.W.told() });
  // …and a wake that waited: each lift of a hold moves its first time forward by the wait, past the change; another delivery rides it
  const waited = async (o) => { const W = await world(o); W.gate = GATE; W.result(); await W.at(10); W.resumed(); await W.at(MIN); await W.first(); const one = W.owed(); await W.lift(30 * MIN); return { W, one }; };
  const { W, one } = await waited(), own = ', { ...facts, run: null, stoppedAt: Number(entry.firstAt) })', wr = await waited({ wake: red('by-the-wakes-own-time', [ASKED, ASKED.replace(', facts)', own)], [LAST, `, still: (at) => { went = wentOn(cid, key${own};`]) });
  ok(wr.one === 1 && wr.W.told() === STARTED, '② RED, asked by the wake\'s own first time, which the lift moved past the change: the old one starts', { one: wr.one, told: wr.W.told() });
  ok(one === 1 && W.told() === NOTHING && W.waits() === '1 waiting, 0 claimed' && W.row() === '1 id_changed', '② a job\'s wake from before the change, and a message from after it on the same wake, half an hour behind the spend gate: nothing starts, and what waited under the old id waits there', { one, told: W.told(), waits: W.waits(), row: W.row() });
}

console.log('③ what is the old id\'s own');
{
  const W = await world(); await W.first(); await W.at(10); const plain = W.told();
  ok(plain === STARTED && /a message with a wake/.test(W.frames[0].words) && W.row() === 'nothing', '③ no change: the ended conversation is started and told who woke it, as ever', { plain, words: (W.frames[0] || {}).words, row: W.row() });
  const f = await world(); f.gate = GATE; await f.first(); await f.at(10); const v = f.resumed(f.NEW, { copy: false }).verdict; await f.lift(MIN);
  ok(v.go === false && f.told() === STARTED, '③ a fork is a conversation of its own: the one it was made from is started for what it is owed', { v, told: f.told() });
  /** after the other went on, a person opens the old id again; a restart ends that run too, and the group that has had its name all along writes to it */
  const own = async (o) => { const w = await world(o); w.gate = GATE; await w.first(); await w.at(10); w.resumed(); await w.lift(MIN); const before = w.told(); await w.at(5 * MIN); await w.openedAgain(); await w.at(6 * MIN); await w.again(); await w.at(7 * MIN); return { w, before }; };
  const OWN = STARTED.replace('old delivered', 'old refused id_changed, old delivered'), o = await own(), or = await own({ wake: red('by-the-id-alone', [WHEN, 'at: 0, kept: true']) });
  ok(o.before === NOTHING && o.w.told() === OWN && o.w.row() === 'nothing', '③ the old id opened again since is a conversation of its own, and is started for a message to it', { before: o.before, told: o.w.told(), row: o.w.row() });
  ok(or.w.told() === AGAIN, '③ RED, asked without a time: it is never started again, whoever writes to it', or.w.told());
  /** the next start of the hub writes down that a restart ended the run; a person was quicker, by a moment */
  const quicker = async (o) => { const w = await world(o); w.c.now = T0 - 5; w.resumed(); w.c.now = T0; await w.first(); await w.at(10); return w.told(); };
  const s = await quicker(), sr = await quicker({ wake: red('by-the-end-alone', [WHEN, 'at: ended || began, kept: true']) });
  ok(s === NOTHING && sr === STARTED, '③ the id changed before the record of the end was written: asked by when that run BEGAN, the change is seen (RED, by its END alone: the old one starts)', { told: s, red: sr });
  const d = await own({ dated: false }), dr = await own({ dated: false, wake: red('no-end-either', ['ended = Number(facts.stoppedAt) || 0;', 'ended = 0;']) });
  ok(d.before === NOTHING && d.w.told() === OWN, '③ a record that does not say when its run began is asked by when it ended: the same answers', { before: d.before, told: d.w.told() });
  ok(dr.w.told() === AGAIN, '③ RED, without that second time: never started again', dr.w.told());
  /** the machine's clock was set back while the run went on: its record says it ended before it began */
  const back = async (o) => { const w = await world({ began: T0 + 30 * MIN, ...o }); w.gate = GATE; await w.first(); await w.at(10); w.resumed(); await w.lift(MIN); return w.told(); };
  const b = await back(), br = await back({ wake: red('by-the-beginning-alone', [WHEN, 'at: began || ended, kept: true']) });
  ok(b === NOTHING && br === STARTED, '③ a clock set back in that run: asked by the earlier of the two times, so a change since is still seen (RED, by its beginning alone: the old one starts)', { told: b, red: br });
}

console.log('④ what the list cannot say');
{
  /** the store of the Task Groups is held (its file could not be read) for three minutes, in which the id changes or does not */
  const held = async (o, change) => { const W = await world(o); W.unread = true; W.result(); await W.at(10); if (change) W.resumed(); await W.at(3 * MIN); const waits = `${W.told()} ${W.row()}`, reads = W.reads; W.unread = false; await W.at(5 * MIN); return { W, waits, reads }; };
  const kept = await held(), moved = await held({}, true), DSRC = text(DL_REL), line = await held({ deliver: M.load(DL_REL, anchored(DSRC, "&& require('./groups-hold.js').held()) return {", '&& false) return {', 'asked-each-minute'), 'asked-each-minute') });
  ok(kept.waits === `${OWED} 1 null` && kept.reads === 0 && kept.W.told() === STARTED && moved.waits === kept.waits && moved.W.told() === NOTHING, '④ while the Task Groups\' list cannot be read the wake stays owed and takes no place in the line; read again, it starts the conversation if nothing changed and starts nothing if it did', { kept: [kept.waits, kept.reads, kept.W.told()], moved: [moved.waits, moved.W.told()] });
  ok(line.waits === kept.waits && line.reads >= 3, '④ RED, the park not asking it: nothing starts either, and the wake goes to the line each minute', { waits: line.waits, reads: line.reads });
  const OWN = "!resumed && require('./groups-hold.js')", ASKS = "require('./groups-hold.js')", spent = (d) => [null, 's-writer', 's-gone'].map((sessionId) => d.deliver.heldWhyOf({ held: { why: 'ended' }, ...(sessionId ? { resumedAs: { sessionId } } : {}) }));
  const h = await world(), hr = await world({ deliver: M.load(DL_REL, anchored(DSRC, OWN, ASKS, 'resumed-waits-too'), 'resumed-waits-too') }), hg = await world({ deliver: M.load(DL_REL, anchored(DSRC, OWN, `!e.resumedAs && ${ASKS}`, 'gone-goes-too'), 'gone-goes-too') }); h.unread = hr.unread = hg.unread = true;
  ok([h, hr, hg].map(spent).map((l) => l.map((x) => Number(/Task Group list/.test(String(x)))).join('')).join() === '101,111,100', '④ a wake that has resumed its conversation already does not wait for that list while that session runs, for the hand-over is that session\'s; gone since, it waits as any other (RED, both: it waits all the same; it goes to the line, to be told there that nobody knows)', { green: spent(h), red: [spent(hr), spent(hg)] }); h.unread = hr.unread = hg.unread = false;
  /** …and at this hub's own start, before that list is read */
  const early = async (o) => { let go = null; const W = await world({ ...o, begun: () => new Promise((r) => { go = r; }) }); await W.first(); await W.at(10); const waits = W.told(); go(); await sleep(0); await W.at(3 * MIN); return { W, waits }; };
  const NOT_READ = "    if (!called || !called.id) return {", e = await early(), er = await early({ wake: red('unread-is-no-change', [NOT_READ, `    if (!called || !called.id) return null;\n${NOT_READ}`]) });
  ok(e.waits === OWED && e.W.told() === STARTED, '④ before this start has read the list: owed as well, and started once it is read', { waits: e.waits, told: e.W.told() });
  ok(er.waits === STARTED, '④ RED, not read taken for not changed: it is started before anybody could know', er.waits);
  /** the ask itself throws: said once in the journal, by the error's code; asked again each minute; said once more where it throws again after it had answered */
  const broken = async (o) => { const W = await world(o), E = Object.assign(new Error('words of the disk'), { code: 'EIO' }), told = () => W.logs.filter((x) => /called now could not be asked \(EIO\)/.test(x)).length; W.gate = GATE; W.fault = E; await W.first(); await W.at(3 * MIN); const n = [told()], asks = W.names, waits = W.told();
    W.fault = null; await W.at(5 * MIN); W.fault = E; await W.lift(6 * MIN); n.push(told()); W.fault = null; await W.at(8 * MIN); return { n: n.join(), asks, waits, told: W.told(), words: W.logs.some((x) => /words of the disk/.test(x)) }; };
  const SAY = 'if (!namesFailed) log(', b = await broken(), bs = await broken({ wake: red('thrown-in-silence', [SAY, 'if (false) log(']) }), be = await broken({ wake: red('thrown-each-minute', [SAY, 'log(']) });
  ok(b.n === '1,2' && b.asks >= 3 && b.waits === OWED && b.told === STARTED && b.words === false, '④ an ask that throws: the wake stays owed, the journal says it once by its code and once more after it had answered, and the conversation is started when it answers', b);
  ok(bs.n === '0,0' && be.n.split(',')[0] === String(be.asks), '④ RED, both: in silence it reads as a list still being read, for good; said at each ask it fills the journal', { silent: bs.n, each: [be.n, be.asks] });
  /** a change an update learned from the records: that it happened is known, not when: before the run that ended began, or after */
  const learned = async (o) => { const W = await world(o); TM.laterMove(W.laterMap(), `claude:${W.B}`, `claude:${W.NEW}`, T0 - 120 * MIN, T0 - 1); await W.first(); await W.at(10); const first = W.told(), row = W.row(); await W.at(5 * MIN); await W.openedAgain(); await W.again(); await W.at(6 * MIN); return { W, first, row }; };
  const NOT_SHOWN = NOTHING.replace('id_changed', 'id_not_shown'), ASK = 'called.maybe ? !called.maybe.some((x) => x !== id) : called.id === id', l = await learned(), lr = await learned({ wake: red('maybe-is-itself', [ASK, 'called.maybe ? true : called.id === id']) });
  ok(l.first === NOT_SHOWN && l.row === '0 id_not_shown', '④ a change the list knows of without its time: neither is started, and the row says that it is not shown', { first: l.first, row: l.row });
  ok(l.W.told() === STARTED.replace('old delivered', 'old refused id_not_shown, old delivered'), '④ …and what the row advises helps: resumed by a person, it is itself from then on, and is started for what is sent to it', l.W.told());
  ok(lr.first === STARTED, '④ RED, «maybe» read as «still itself»: the old one is started', lr.first);
  /** the old id was opened again before that update, beside its copy, and THAT run ended: the update reads both sessions' records, and the latest time the change can have had is the beginning of this very run */
  const beside = async (o) => { const W = await world(o), l2 = TM.laterSeed({}, [{ key: `claude:${W.B}`, at: T0 - 60 * MIN, was: [] }, { key: `claude:${W.NEW}`, at: T0 - 120 * MIN, was: [W.B] }]); Object.assign(W.laterMap(), l2.map); await W.first(); await W.at(10); return { learned: l2.moved, told: W.told() }; };
  const q = await beside(), qr = await beside({ wake: red('from-its-beginning-on', ['? began + 1 : ended;', '? began : ended;']) });
  ok(q.learned === true && q.told === STARTED && qr.told === NOT_SHOWN, '④ the old id\'s own next run, whose beginning is the latest time that change can have had: it is started (RED, asked from that moment on, not after it: refused at every wake)', { green: q, red: qr });
  /** so many changes since that the list keeps the oldest no more: it says «maybe» of every id, and names no other */
  const dropped = async (o) => { const W = await world(o), m = W.laterMap(); for (let i = 0; i <= TM.LATER_MAX; i++) TM.laterMove(m, `claude:x${i}`, `claude:y${i}`, T0 - 50 * MIN + i); const n = TM.laterBound(m); await W.first(); await W.at(10); return { W, n }; };
  const d = await dropped(), dr = await dropped({ wake: red('maybe-is-another', [ASK, 'called.maybe ? false : called.id === id']) });
  ok(d.n === 1 && d.W.told() === STARTED, '④ a list too long to keep every change, with nothing that says THIS conversation changed: it is started, as ever', { dropped: d.n, told: d.W.told() });
  ok(dr.W.told().startsWith('starts: none'), '④ RED, every «maybe» held for a change: no ended conversation is started any more once the list is full', dr.W.told());
}

console.log('⑤ between the ask and the create');
{
  // the reopen looks the conversation up before it asks the create: seconds, in which a person may resume it. Ended by the vendor's error, so its one start is marked first
  const scene = async (o) => { const W = await world({ ended: 'error', ...o }); W.looking = () => { W.crossed = true; W.resumed(); }; W.result(); await W.at(10); return { W, marked: await W.marked() }; };
  const g = await scene(), AFTER = '    if (went) { await unmark(r); sh.releaseWake(cid, claim); return went; }';
  ok(g.W.crossed === true && g.W.told() === NOTHING, '⑤ the id changes while the start\'s own reopen looks the conversation up: no create is asked, and nothing starts', g.W.told());
  ok(g.W.waits() === '1 waiting, 0 claimed' && g.marked === false, '⑤ what waited is given back, and the mark of its one start is taken back: nothing was started', { waits: g.W.waits(), marked: g.marked });
  const once = await scene({ wake: red('asked-once', [LAST, UNSAID]) }), claimed = await scene({ wake: red('claim-kept', [AFTER, AFTER.replace(' sh.releaseWake(cid, claim);', '')]) }), marked = await scene({ wake: red('mark-kept', [AFTER, AFTER.replace(' await unmark(r);', '')]) });
  ok(once.W.crossed === true && once.W.told() === STARTED, '⑤ RED, asked at its turn alone: the old one starts', once.W.told());
  ok(claimed.W.waits() === '1 waiting, 1 claimed', '⑤ RED, the claim kept: what waited is held for a hand-over that never comes', claimed.W.waits());
  ok(marked.marked === true, '⑤ RED, the mark kept: its one start is spent on nothing', marked.marked);
  // …the list becomes unreadable in those seconds: nobody can say any more, so nothing starts, what was taken for the start is given back, and the wake is owed still
  const unread = async (o) => { const W = await world({ ended: 'error', ...o }); W.looking = () => { W.crossed = true; W.unread = true; }; W.result(); await W.at(10); const first = `${W.told()} · ${W.waits()} · ${await W.marked()}`; W.unread = false; await W.at(3 * MIN); return { W, first }; };
  const u = await unread(), ur = await unread({ wake: red('not-known-is-a-go', [LAST, `${LAST} if (went && went.code === 'names_unread') went = null;`]) });
  ok(u.W.crossed === true && u.first === `${OWED} · 1 waiting, 0 claimed · false` && u.W.told() === STARTED, '⑤ the list is held while the reopen looks the conversation up: not known is no go, the claim and the mark are given back and the wake stays owed; read again, it starts it', { first: u.first, told: u.W.told() });
  ok(ur.W.crossed === true && ur.first.startsWith(STARTED), '⑤ RED, not known taken for a go at the last ask: it starts while nobody can say whose the id is', ur.first);
  // …and the last thing the reopen waits for is the record of how it ended: a change in that very wait is seen as well
  const STILL = "    { const no = typeof still === 'function' ? still({ hostId: spec.data.hostId || null }) : null; if (no) return { ...no, ofAsker: true }; }", EARLY = STILL.replace('{ hostId: spec.data.hostId || null }', ''), BEFORE = '    let kept = null; try { kept = ((await keptOf(key)) || {}).meta || null; }', RSRC = text('src/server/inbox-reopen.js');
  const last = async (o) => { const W = await world(o); W.keeping = () => { W.crossed = true; W.resumed(); }; await W.first(); await W.at(10); return W; };
  const z = await last(), zr = await last({ road: M.load('src/server/inbox-reopen.js', anchored(anchored(RSRC, STILL, '', 'asked-too-early'), BEFORE, `${EARLY}\n${BEFORE}`, 'asked-too-early'), 'asked-too-early') });
  ok(z.crossed === true && z.told() === NOTHING && zr.crossed === true && zr.told() === STARTED, '⑤ the id changes in the last wait before the create: nothing starts (RED, asked before that wait: the old one starts)', { told: z.told(), red: zr.told() });
  // a person answers an item of the earlier conversation in those very seconds: that joins the start on its way, whose refusal is the delivery's alone
  const reply = async (o, press = 'reply') => { const W = await world(o); let said = null; W.looking = () => { said = W[press](); W.resumed(); }; await W.first(); await W.at(10); const r = await said; return { W, r }; };
  const JOIN = 'r && (r.ofAsker || [require(', p = await reply(), pr = await reply({ road: M.load('src/server/inbox-reopen.js', anchored(text('src/server/inbox-reopen.js'), JOIN, 'r && ([require(', 'joined-refusal'), 'joined-refusal') });
  ok(p.r && p.r.ok === true && p.W.told() === 'starts: old · frames: none · old refused id_changed · owed 0', '⑤ …and a person who opens the earlier one just then opens it: the delivery starts nothing, the press does', { said: p.r, told: p.W.told() });
  ok(pr.r && pr.r.ok === false && pr.r.code === 'id_changed' && pr.W.starts.length === 0, '⑤ RED, the refusal shared: a person\'s own press is refused for the delivery', { said: pr.r, told: pr.W.told() });
  const KJOIN = 'r && r.ofAsker ? reopen(item, { by, accountId, judged, byKey, still, leave }) : r && r.ok', k = await reply({}, 'byKey'), kr = await reply({ road: M.load('src/server/inbox-reopen.js', anchored(text('src/server/inbox-reopen.js'), KJOIN, 'r && r.ok', 'joined-key-refusal'), 'joined-key-refusal') }, 'byKey');
  ok(k.r && k.r.ok === true && k.W.starts.join() === 'old' && kr.r && kr.r.ok === false && kr.r.code === 'id_changed', '⑤ …and so does an automation key\'s resume that joined it (RED beside it: refused for the delivery)', { said: k.r, starts: k.W.starts, red: kr.r });
}

console.log('⑥ a copy the list never heard of');
{
  /** a person opens the ended conversation again and, before its first message, makes a fork of it: until ITS first message the fork shows the id of what it was made from. In between the window's own
   *  first message gives it another id. Until row B-3a0a the one verdict (`THEN`) took the fork for the living original, and no store heard of the copy: such a window may run on over the update. Then the
   *  fork has its own id */
  const THEN = M.load('src/server/task-groups-wiring.js', anchored(text('src/server/task-groups-wiring.js'), "activeSessions, { waits: require('../claude-lock-capture.js').liveForkPending });", 'activeSessions, { });', 'the-verdict-of-then'), 'the-verdict-of-then');
  const unheard = async (o, by = THEN) => { const W = await world(o); await W.at(MIN); const sid = W.opens(W.B), fork = W.opens(W.B); Object.assign(W.sessions.get(fork), { _forkRequested: true, _forkSourceId: W.B, forkedFrom: [W.B] });
    const v = W.turnsInto(sid, W.NEW, { by }).verdict; W.turnsInto(fork, cidOf(), { copy: false }); await W.at(2 * MIN); await W.first(); await W.at(3 * MIN); return { W, v, sid }; };
  const HERE = "    if (typeof seams.goesOnHere === 'function' && seams.goesOnHere(key, ended)) return another;\n", alone = { wake: red('the-list-alone', [HERE, '']) }, g = await unheard(), r = await unheard(alone), h = await unheard(alone, WIRE);
  ok(g.v.why === 'original lives' && g.W.told() === NOTHING && g.W.row() === '0 id_changed', '⑥ the list has no word of it, but the window that goes on says what it was copied from: the earlier one is not started beside it', { v: g.v, told: g.W.told(), row: g.W.row() });
  ok(r.v.why === 'original lives' && r.W.told() === STARTED && r.W.sessions.has(r.sid), '⑥ RED, the list asked alone: the earlier one starts beside the window that goes on', { v: r.v, told: r.W.told() });
  ok(h.v.go === true && h.W.told() === NOTHING, '⑥ …of a copy made since that row the list hears, whatever fork waits, and alone it is enough', { v: h.v, told: h.W.told() });
  // …and what is the old id's own is started also while that window runs: opened again since, or the one the copy was made beside
  const again = async (o) => { const { W } = await unheard(o); await W.at(5 * MIN); await W.openedAgain(); await W.at(6 * MIN); await W.again(); await W.at(7 * MIN); return W.told(); };
  const a = await again(), ar = await again({ wake: red('whenever-it-was-opened', ['Number(s.createdAt) >= (Number(endedAt) || 0)', 'true']) }), SINCE = STARTED.replace('old delivered', 'old refused id_changed, old delivered');
  ok(a === SINCE && ar === AGAIN, '⑥ the old id opened again since, and ended after that window was opened: it is started (RED, whenever the window was opened: never again)', { told: a, red: ar });
  const beside = async (o) => { const W = await world(o); await W.at(MIN); const first = W.opens(W.B); await W.at(2 * MIN); const v = W.turnsInto(W.opens(W.B), W.NEW).verdict; await W.at(3 * MIN); await W.stops(first); await W.first(); await W.at(4 * MIN); return { v, told: W.told() }; };
  const b = await beside(), br = await beside({ wake: red('by-the-beginning', ['seams.goesOnHere(key, ended)', 'seams.goesOnHere(key, began)']) });
  ok(b.v.why === 'original lives' && b.told === STARTED && br.told === NOTHING, '⑥ a copy opened while the original ran on (the create\'s own guard refuses that order; the start does not lean on it): the original, ended later, is started (RED, by when its run began: taken for the one the copy carries on)', { v: b.v, told: b.told, red: br.told });
  // …which of the sessions here is such a one, asked by itself: of the same program, under another id by now, and the earlier id stands among those it was copied from, with its program's name or without
  const S = (o) => ({ backend: 'claude', backendSessionId: 'now', copiedFrom: ['old'], createdAt: 5, ...o }), LIST = [S({}), S({ copiedFrom: ['older', 'claude:old'] }), S({ backend: 'codex' }), S({ backendSessionId: 'old' }), S({ copiedFrom: ['other'] }), S({ copiedFrom: null }), S({ createdAt: 3 })];
  const which = (D) => LIST.map((s) => Number(D.goesOnHereOver({ activeSessions: new Map([['s', s]]), addressableId: (x) => x.backendSessionId })('claude:old', 4))).join(''), w = which(DWO), wr = [['any-program', "(s.backend || 'claude') !== k.slice(0, i) || ", ''], ['its-own-id', ' && bare(own) !== id', ''], ['as-written', "typeof x === 'string' && bare(x) === id", 'x === id']].map(([tag, a, b2]) => which(red(tag, [a, b2])));
  ok(w === '1100000' && wr.join() === '1110000,1101000,1000000', '⑥ only a session of the same program that runs under another id by now, was copied from that one and was opened after it had ended (RED, each left unasked: another program\'s; one that shows that id itself; not one that keeps it with its program\'s name)', { w, red: wr });
}

console.log('⑦ the words, and the wiring');
{
  const G = await import(pathToFileURL(at('src/lib/wake-grant-rows.js')).href), said = ['id_changed', 'id_not_shown'].map((code) => G.refusalWords(code)), other = G.refusalWords('a code nobody wrote'), zh = text('src/lib/i18n-zh.js'), ja = text('src/lib/i18n-ja.js');
  ok(new Set([...said, other]).size === 3 && [...said, 'not resumed for what was sent to it: {why}'].every((s) => zh.includes(`  ${JSON.stringify(s)}: `) && ja.includes(`  ${JSON.stringify(s)}: `)), '⑦ the two reasons have words of their own, in the three languages', { said, other });
  ok(G.waitingWords({ n: 0, code: 'id_changed' }, null) === `not resumed for what was sent to it: ${said[0]}` && G.waitingWords({ n: 1, code: 'id_not_shown' }, null) === `1 notice is waiting — not resumed: ${said[1]}` && G.waitingWords({ n: 0, code: null }, null) === '', '⑦ the ended row draws them with a count and without one; with neither it draws nothing', [G.waitingWords({ n: 0, code: 'id_changed' }, null), G.waitingWords({ n: 1, code: 'id_not_shown' }, null)]);
  const WSRC = text('src/server/mounts-plugins-wiring.js'), S = text('server.js'), has = (src, line) => src.split(line).length === 2;
  const B = text('src/server/boot-restore.js'), wired = [B.split('      copiedFrom: Array.isArray(meta.copiedFrom) ? meta.copiedFrom.slice() : null,').length === 4, has(WSRC, "const openedNamesNow = require('./groups-hold.js').namesOver({ getTasks, begun: whenRoadsKnown });"), has(WSRC, 'const deliveryWakeSeams = { namesNow: (list) => openedNamesNow.owners(list),'), has(WSRC, "  goesOnHere: require('./delivery-wake.js').goesOnHereOver({ activeSessions }),"), has(WSRC, "reopen: (item, o) => (typeof resumeRoad.reopen === 'function' ? reopenRoads(item, o) :"), has(WSRC, ' : resumeRoad.reopen(item, o));'), has(S, 'if (resumeRoad) Object.assign(resumeRoad, { reopen: (item, o) => inboxReopen.reopen(item, o), kept: keptRecordOf });')];
  ok(wired.every(Boolean), '⑦ (by the text) the hub hands the start its one reader of the changed ids, which answers once this start has read them, the reopen is handed the start\'s last ask, and all three roads of a restart (this machine\'s, one reached by ssh, the device agent\'s own, which no start takes yet) keep what a session was copied from', wired);
}

console.log('⑧ with what waits moved at the change');
{
  const still = { goes: false }, all = (W) => `${W.told()} · ${W.waits()} · new: ${W.deliver.stashEntries(W.NEW).length} waiting`;
  /** a job's wake waits for the spend gate, a receipt beside it; a person resumes the conversation, whose program goes on as NEW, and a restart ends that run as well; the gate judges again */
  const ends = async (o) => { const W = await world(o); W.gate = GATE; W.result(); await W.at(10); const sid = W.opens(W.B); W.turnsInto(sid, W.NEW); await W.at(MIN); await W.stops(sid); await W.lift(2 * MIN); return W; };
  const g = await ends({ goes: true }), gt = all(g), gw = (g.frames[0] || {}).words || '', r = await ends(still), rt = all(r);
  ok(gt === 'starts: new · frames: new · new delivered · owed 0 · 0 waiting, 0 claimed · new: 0 waiting' && gw.includes('the reply you drafted was sent') && g.asked === 2, '⑧ where the conversation of now does not run, the wake is owed to it, once: it is started under its present id, through the gate, and told what waited; the earlier one is not started', { told: gt, asked: g.asked, words: gw });
  ok(rt === `${NOTHING} · 1 waiting, 0 claimed · new: 0 waiting`, '⑧ RED, the change asks nothing of what waits: nobody is started, and the words wait under an id nobody opens', rt);
  /** …and one that runs: the same answer as where its id had not changed */
  const runs = async (o, copy = true) => { const W = await world(o); W.gate = GATE; W.result(); await W.at(10); const sid = W.opens(W.B); if (copy) W.turnsInto(sid, W.NEW); await W.lift(2 * MIN); return all(W); };
  const n = await runs({ goes: true }), same = await runs({ goes: true }, false), nr = await runs(still);
  ok(n === 'starts: none · frames: none · new running · owed 0 · 0 waiting, 0 claimed · new: 1 waiting' && same === 'starts: none · frames: none · old running · owed 0 · 1 waiting, 0 claimed · new: 0 waiting', '⑧ where the conversation of now runs, its wake ends as one whose id did not change does: it runs again, its next turn carries the words, and they wait under the id it has', { told: n, same });
  ok(nr === `${NOTHING} · 1 waiting, 0 claimed · new: 0 waiting`, '⑧ RED, the change asks nothing: whoever sent it is told that nothing is started, and that next turn has nothing to carry', nr);
  /** the id changes while the wake's own start looks the conversation up: a person resumes it, and its window stands open under the id it goes on as */
  const crossed = async (o) => { const W = await world(o); W.looking = () => { W.crossed = true; W.resumed(); }; W.result(); await W.at(10); await W.at(MIN); return W; };
  const ANEW = "&& follows.follow({ say: true }) && (!inPark(e) || e.cid !== cid)) {", c = await crossed({ goes: true }), cr = await crossed({ goes: true, deliver: M.load(DL_REL, anchored(text(DL_REL), ANEW, '&& false) {', 'refused-is-its-end'), 'refused-is-its-end') });
  ok(c.crossed === true && all(c) === 'starts: none · frames: none · new running · owed 0 · 0 waiting, 0 claimed · new: 1 waiting', '⑧ the id changes in the middle of the wake\'s own start: that start gives back what it held and starts nothing, and the wake is asked anew for the id of now', all(c));
  ok(cr.crossed === true && all(cr) === `${NOTHING} · 0 waiting, 0 claimed · new: 1 waiting`, '⑧ RED, the refusal of that start taken for the wake\'s end: its words go along, and whoever sent it hears that nothing was started', all(cr));
  /** a message nobody can place (a change learned from the records, not when) stays under the old id for good; the one that has that id now has ended, and is owed a wake whose own words are gone by then */
  const bare = async (o) => { const W = await world({ ...o, goes: true }); W.deliver.stashFor(W.B, { source: 'agent', kind: 'notification', fromName: 'Outbox', text: 'the reply you drafted was sent' }); TM.laterMove(W.laterMap(), `claude:${W.B}`, `claude:${W.NEW}`, 1, T0 - 1); W.deliver.followNames(); await W.at(5 * MIN); await W.openedAgain();
    W.deliver.parkEndedWake(W.B, { producer: 'jobs', spendReason: 'job-notification', kind: 'notification', fromName: 'Background Work · nightly', reason: 'done', meta: { jobId: 'jb-1' } }); await W.at(6 * MIN); await W.at(20 * MIN); return `${W.told()} · ${W.deliver.stashKeptCount(W.B)} kept`; };
  const b = await bare(), br = await bare({ deliver: M.load(DL_REL, anchored(text(DL_REL), ' && !(lifts && follows.notShown(e))', '', 'waits-for-what-stays'), 'waits-for-what-stays') });
  ok(b === 'starts: none · frames: none · old refused nothing_waiting · owed 0 · 1 kept', '⑧ a wake does not wait for a message that stays for good because nobody can place it: with nothing of its own left it ends, and that message is kept', b);
  ok(br === 'starts: none · frames: none · no end · owed 1 · 1 kept', '⑧ RED, that message counted among those a read can still free: the wake is asked again every minute, and nobody is ever told', br);
}

console.log('⑨ a message group\'s own wake, which two roads take along');
{
  // the move of what waits (row B-8893) takes it at the change, once its group says that the conversation goes on; where the list of changed ids cannot say whose it is, the group's own word brings it there when it comes due (row B-3a0a)
  const GSRC = text('src/server/groups-engine.js'), TSRC = text('src/server/task-groups-wiring.js'), GE_REL = 'src/server/groups-engine.js', PACED = { mayWake: () => ({ reason: 'one a minute', rule: 'floor', why: 'the scene holds it back', retryInMs: MIN }) };
  const engine = (tag, ...edits) => ({ ge: M.load(GE_REL, edits.reduce((t, [a, b]) => anchored(t, a, b, tag), GSRC), tag) });
  const LEAVING = ['(was.slice(1).includes(e.cid) ? was.slice(1) : [to]).some((id) => !!G.memberOf(g, id))', '!!G.memberOf(g, to)'], ASKED_ANEW = ['its && cid !== parkedAs ? askedUnder(gid, cid, e, extra) : null;', 'null;'], UNPLACED = ["['not-running', 'not-reachable', ...G.LIVE_FALLS]", "['not-running', ...G.LIVE_FALLS]"];
  const under = (W) => [W.B, W.NEW].map((id) => W.deliver.owedEntries(id, 'groups').length).join('/'), frames = (W) => W.frames.map((f) => `${f.id === W.B ? 'old' : f.id === W.NEW ? 'new' : f.id}${f.words.includes('please pick up the review') ? '' : ' (without the words)'}`).join() || 'none';
  /** a message with a wake waits for the pace; the conversation it is for goes on under another id, and somebody opens the earlier one again at once; then the minute is over, and four more pass. `before`: what else the list knows by then; `held`: the list cannot be read at the change, nor for three minutes after it */
  const scene = async (o = {}, { before = null, held = false } = {}) => {
    const W = await world({ goes: true, groups: true, ...o }), sid = W.opens(W.B), sent = await W.first(PACED); await W.at(10e3); const was = under(W); if (before) before(W); W.unread = held;
    const v = W.turnsInto(sid, W.NEW), at = under(W); W.opens(W.B); await W.at(30e3); const soon = under(W);
    if (held) { await W.at(3 * MIN); W.unread = false; } const meanwhile = frames(W); await W.at(8 * MIN);
    const parked = ((sent.refused || []).find((x) => x.member === W.B) || {}).parked === true, row = W.eng.listFor(W.NEW).length === 1 && W.eng.listFor(W.B).length === 0;
    return { formed: parked && v.verdict.go === true && row, at: `${was} → ${at} → ${soon}`, meanwhile, frames: frames(W), left: under(W), starts: W.starts.length };
  };
  const one = (r, at) => r.formed && r.at === at && r.frames === 'new' && r.left === '0/0' && r.starts === 0, none = (r) => r.formed && r.frames === 'none' && r.left === '0/0';
  const g = await scene(), late = 'src/server/task-groups-wiring.js', swap = anchored(anchored(TSRC, '    if (messageGroups) {\n', '    const early = waits(true);\n    if (messageGroups) {\n', 'waits-first'), 'const w = waits(true);', 'const w = early;', 'waits-first');
  const r1 = await scene(engine('group-row-alone', LEAVING)), r2 = await scene({ wire: M.load(late, swap, 'waits-first') });
  ok(one(g, '1/0 → 0/1 → 0/1'), '⑨ both in place: the wake stands under the present id in the very turn of the change, and that conversation is woken once, with the words; whoever opened the earlier id hears nothing', g);
  ok(one(r1, '1/0 → 1/0 → 1/0') && one(r2, '1/0 → 1/0 → 1/0'), '⑨ RED, the group asked by its row alone (its step comes next), or what waits asked before the group: the wake stands under the earlier id until its minute; the group\'s own road brings it to the present one then, once as well', { row: r1, order: r2 });
  const r3 = await scene(engine('neither-road', LEAVING, ASKED_ANEW)); ok(none(r3), '⑨ RED, neither road: nobody is woken', r3);
  const alone = await scene({ goes: false }); ok(one(alone, '1/0 → 1/0 → 1/0'), '⑨ the group\'s own road by itself: once, to the present id', alone);
  const h = await scene({}, { held: true }); ok(one(h, '1/0 → 1/0 → 1/0') && h.meanwhile === 'none', '⑨ the list cannot be read at the change: the wake waits under the earlier id and nobody is woken; read again, once, to the present id', h);
  /** the conversation was ended, and the gate cannot judge yet: resumed by a person it goes on under another id, and a restart ends that run as well; the gate judges again */
  const over = async (o) => { const W = await world({ goes: true, groups: true, ...o }); W.gate = GATE; await W.first(); await W.at(10); const sid = W.opens(W.B); W.turnsInto(sid, W.NEW); await W.at(MIN); await W.stops(sid); await W.lift(2 * MIN); return W.told(); };
  const e = await over(), er = await over({ groups: false });
  ok(e === 'starts: new · frames: new · new delivered · owed 0' && er === NOTHING, '⑨ a wake a message group is owed by an ended conversation goes along as well, and starts the one of now (RED, the group not told of the change: nothing starts)', { told: e, red: er });
  /** an update learned from the records that the earlier id changed once, and not when: before the wake was asked for, or after */
  const learned = { before: (W) => { if (!TM.laterMove(W.laterMap(), `claude:${W.B}`, `claude:${cidOf()}`, T0 - 120 * MIN, T0 + 5e3)) throw new Error('NOT FORMED: the list did not take the change'); } };
  const u = await scene({}, learned), ur = await scene(engine('unplaced-is-its-end', UNPLACED), learned);
  ok(one(u, '1/0 → 1/0 → 1/0'), '⑨ the list cannot say whose the wake is: the group can, by the place its member came in at, and that conversation is woken once', u);
  ok(none(ur), '⑨ RED, that fall taken for its end: nobody is woken', ur);
}

console.log('⑩ a wake that waits, for a program VibeSpace does not know runs its conversation');
{
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), WAITS = '0 still_runs_there', NAMED = 'The conversation your message was to wake (beta) was not started: a program that VibeSpace does not know runs it, or may, and a wake ends no program. Your message is kept for its next turn. VibeSpace looks again by itself from time to time.';
  /** a message with a wake to a conversation a restart ended; its start is refused beside that program. A person brings it back a moment later, it goes on under another id, and a restart ends that run at once; the wake is due again, and then that program is gone */
  const moves = async (o) => { const W = await world({ goes: true, groups: true, ...o }); W.stranger = true; await W.first(); await W.at(10); const was = [W.row(), W.row(W.NEW)]; await W.at(2 * MIN); const sid = W.opens(W.B); W.turnsInto(sid, W.NEW); await W.stops(sid); const at = [W.row(), W.row(W.NEW)];
    await W.at(8 * MIN); const refused = W.refused.join(), hears = W.hears(), paid = { ...W.paid }; W.stranger = false; await W.at(60 * MIN); return { was, at, refused, hears, paid, told: W.told(), then: { ...W.paid } }; };
  const g = await moves(), SEEN = (r) => [r.was, r.at, r.refused], GONE_ON = 'starts: new · frames: new · new delivered · owed 0';
  ok(same(SEEN(g), [[WAITS, 'nothing'], ['nothing', WAITS], 'old,new']) && same(g.hears, [NAMED]) && g.told === GONE_ON, '⑩ its conversation goes on under another id: what waits goes along with why it waits and with who was told, so the row of now says it, the one who wrote hears it once, by the name the group calls that member, and once that program is gone the conversation of now is started', g);
  const bare = await moves({ deliver: M.load(DL_REL, anchored(text(DL_REL), 'standsNow(e, from, at); e.cid = to;', 'standsNow(e, from, at); e.cid = to; delete e.outside; delete e.outsideTold;', 'it-goes-without-its-reason'), 'it-goes-without-its-reason') });
  ok(same(bare.at, ['nothing', 'nothing']) && same(bare.hears, [NAMED, NAMED]), '⑩ RED, it goes along without them: the row of now says nothing until the next refusal, and the one who wrote hears the same a second time', { at: bare.at, hears: bare.hears.length });
  const unnamed = await moves({ ge: M.load('src/server/groups-engine.js', anchored(text('src/server/groups-engine.js'), ', memberName: displayName(g, member) }', ' }', 'its name is left out'), 'its-name-left-out') });
  ok(same(unnamed.hears, [NAMED.replace(' (beta)', '')]), '⑩ RED, the group hands no name on: whoever wrote to two cannot tell which of them was not started', unnamed.hears);
  // the bill: nothing is held and nothing counted for a start that was refused, however often it is asked for
  const HOLDS = await moves({ wake: red('it-holds-a-turn', ['identity, hold: false, owed: true', 'identity, owed: true']) });
  ok(same(g.paid, { held: 0, counted: 0 }) && g.then.counted === 1 && HOLDS.paid.held > 0, '⑩ two starts were refused, and no turn is held or counted for either; the one that went is counted once (RED: a turn is held for each that nobody gives back)', { refused: g.paid, then: g.then, red: HOLDS.paid });
  /** a person archives it while the wake waits */
  const away = async (o) => { const W = await world(o); W.stranger = true; await W.first(); await W.at(10); const was = W.row(); W.archived = true; await W.at(60 * MIN); return [was, W.refused.length, W.told(), W.row()]; };
  const a = await away(), ar = await away({ wake: red('archived-or-not', ['archived: seams.isArchived(key) }', 'archived: false }'], ['    const archived = seams.isArchived(key);\n', '    const archived = false;\n']) });
  ok(a[0] === WAITS && a[1] === 1 && a[2].endsWith('old refused archived · owed 0') && a[3] !== WAITS && ar[1] > 1, '⑩ archived while its wake waits: no start is asked for any more, the wake ends as that, and the row speaks of no program (RED, nobody asks whether it is archived: a start again and again)', { a, ar });
  /** ended by the vendor's error, it has ONE start: a refusal beside that program is none */
  const once = async (o) => { const W = await world({ ended: 'error', ...o }); W.stranger = true; W.result(); await W.at(10); const first = [W.refused.length, await W.marked(), W.waits()]; W.stranger = false; await W.at(8 * MIN); return [...first, W.told()]; };
  const UNMARK = "if (r && r.ok === false && (r.code === STILL_RUNS || r.look === true)) { await unmark(r);", e = await once(), er = await once({ wake: red('its-one-start-is-spent', [UNMARK, UNMARK.replace(' await unmark(r);', '')]) });
  ok(same(e, [1, false, '1 waiting, 0 claimed', STARTED]) && er[1] === true && er[3].startsWith('starts: none'), '⑩ ended by the vendor\'s error: the mark of its one start is taken back with that refusal, so the start that follows is still its one (RED, the mark kept: that one is refused as the second, and nothing carries the words)', { e, er });
}
console.log('⑪ the conversation before a clear');
{
  /** its window went on without it; a `result` of its job is there or its schedule `reminds`, with something else waiting beside it, or another agent writes to it with a wake (`first`) → what became of it, its own row, and what the window that went on says of it */
  const G = await import(pathToFileURL(at('src/lib/wake-grant-rows.js')).href), CL = 'src/server/cleared-line.js', UNASKED = '    { const gone = leftNow(); if (gone) return gone; }', AGAIN_ASKED = ' went ||= leftNow();';
  const scene = async (left, { granted = true, by = 'result', ...o } = {}) => { const W = await world({ left, ...o }); W.granted = granted; const sent = await W[by](); await W.at(10); return { told: W.told(), row: W.row(), says: W.says(), why: (W.deliver.endedAnswerOf(W.B) || {}).why || '', sent, asked: W.asked, held: W.paid.held }; };
  const NOT = (code) => `starts: none · frames: none · old refused ${code} · owed 0`, unasked = red('nobody-asks-whether-it-was-left', [UNASKED, '    '], [AGAIN_ASKED, '']), quiet = (x, code, n = 1) => x.told === NOT(code) && x.asked === 0 && x.held === 0 && x.row === (n ? `${n} ${code}` : 'nothing') && x.says === (n ? `old ${n}` : 'nothing');
  const WHY = { cleared: 'a person cleared this conversation; what waits for it is there when somebody opens it', went_on: 'its terminal went on with another conversation; what waits for it is there when somebody opens it' };
  // no record of an end: its window lives on
  const j = await scene('chat'), s = await scene('chat', { by: 'reminds' }), jr = await scene('chat', { wake: unasked }), sr = await scene('chat', { by: 'reminds', wake: unasked });
  ok(quiet(j, 'cleared') && quiet(s, 'cleared') && j.why === WHY.cleared && s.why === WHY.cleared, '⑪ a job of it is done, or its schedule comes round, and a person lets that one wake it: nothing starts and nobody is asked to pay; what waits stays with it, its row says how much and why, and the window that went on says the same number', { j, s });
  ok(jr.told === NOT('ended_unknown') && sr.told === NOT('ended_unknown') && jr.row === '1 ended_unknown', '⑪ RED, nobody asks whether it was left: nothing starts, for no end is on record, and its row and the job\'s journal say only that nobody knows how it ended', { j: jr, s: sr.told });
  // an end from before is on record still: it was opened again, and cleared before a turn of it ended well
  for (const [older, how] of [['person', 'a person had ended it'], ['restart', 'a restart had ended it']]) {
    const x = { j: await scene('chat', { older }), s: await scene('chat', { older, by: 'reminds' }) }, r = { j: await scene('chat', { older, wake: unasked }), s: await scene('chat', { older, by: 'reminds', wake: unasked }) };
    ok(quiet(x.j, 'cleared') && quiet(x.s, 'cleared'), `⑪ …and where ${how} before, which is on record still: the same, for the job and for the schedule`, x);
    ok(r.j.told === STARTED && r.s.told === STARTED && r.j.says === 'nothing', `⑪ RED, nobody asks whether it was left (${how}): the record of that earlier end lets it start, and a conversation that a person cleared takes a turn`, r);
  }
  // another agent's message with a wake
  const p = await scene('chat', { older: 'restart', by: 'first' }), pr = await scene('chat', { older: 'restart', by: 'first', wake: unasked }), said = ((p.sent.refused || [])[0] || {}).reason || '';
  ok(quiet(p, 'cleared', 0) && said === 'a person cleared the conversation — nothing starts it, and this is there when somebody opens it' && pr.told === STARTED, '⑪ another agent writes to it with a wake: nothing starts, and the sender was told that, and no other case; the words are in the message group, so neither row counts them (RED, nobody asks: that message starts it)', { p, said, red: pr.told });
  // a terminal
  const t = await scene('terminal'), t2 = await scene('terminal', { older: 'restart', by: 'reminds' }), tr = await scene('terminal', { older: 'restart', by: 'reminds', wake: unasked });
  ok(quiet(t, 'went_on') && t.why === WHY.went_on && quiet(t2, 'went_on') && tr.told === STARTED, '⑪ one that its terminal went on from: the same, in words that hold for more than a clear (RED, nobody asks: the record of an earlier end starts it)', { t, t2: t2.told, red: tr.told });
  // which of the two was later
  const times = async ({ at: moment = {}, again = false, ...o } = {}) => { const W = await world({ older: 'restart', ...o }); W.granted = true; W.clears('chat', moment); await W.at(MIN); if (again) await W.openedAgain(); W.result(); await W.at(MIN + 10); return W.told(); }, copy = (tag, a, b) => M.load(CL, anchored(text(CL), a, b, tag), tag).leftSince;
  const lt = await times({ again: true }), ltr = await times({ again: true, since: copy('no-time-compared', '!(ended > 0) || !(at > 0) || at > ended', 'true') }), un = await times({ at: { _letGoAt: null } }), unr = await times({ at: { _letGoAt: null }, since: copy('not-known-is-earlier', '!(ended > 0) || !(at > 0) || at > ended', 'at > ended') });
  ok(lt === STARTED && ltr === NOT('cleared'), '⑪ opened again since, and ended by a restart behind the clear: that end counts, as for any other (RED, the times are not compared: it is never started again)', { lt, ltr });
  ok(un === NOT('cleared') && unr === STARTED, '⑪ when it was left is not known: it counts as left since (RED, as left before: it starts)', { un, unr });
  // it is opened and cleared in the seconds of the start
  const late = async (o) => { const W = await world(o); W.granted = true; W.looking = () => { W.c.now += 5; W.clears(); }; W.result(); await W.at(10); return { told: W.told(), waits: W.waits() }; }, l = await late(), lr = await late({ wake: red('not-asked-again', [AGAIN_ASKED, '']) });
  ok(l.told === NOT('cleared') && l.waits === '1 waiting, 0 claimed' && lr.told === STARTED, '⑪ opened by a person and cleared while the start looks it up: asked once more right before the create, and what was taken for it is given back (RED, not asked again: it starts)', { l, red: lr });
  // the words a person reads, in three languages
  const tongues = ['zh', 'ja'].map((x) => text(`src/lib/i18n-${x}.js`)); ok(Object.entries(WHY).every(([code, w]) => G.refusalWords(code) === w && tongues.every((x) => x.split(`\n  ${JSON.stringify(w)}: `).length === 2)) && G.waitingWords({ n: 2, code: 'cleared' }, null) === `2 notices are waiting — not resumed: ${WHY.cleared}`, '⑪ its row says it in those words, in three languages', G.waitingWords({ n: 2, code: 'cleared' }, null));
  ok(text('src/server/mounts-plugins-wiring.js').split("\n  leftSince: (key, ended) => require('./cleared-line.js').leftSince(key, ended, activeSessions ? activeSessions.values() : []),").length === 2, '⑪ (by the text) and the hub\'s start asks it of the windows that stand and of the kept lines', true);
}
report();
