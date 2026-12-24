#!/usr/bin/env node
// WHAT WAITS FOR A CONVERSATION GOES ON WITH IT TO ITS NEW ID (row B-8893's second part, 主开发 r17058). A resume may give a conversation another id. Its groups, grants, status, To-do and jobs move with
// it; the messages that waited for it, the deliveries tried again and the wakes it is owed stood under the earlier id, where nobody reads them: the strip above its message box said nothing waits.
// THE LAW: they move at the change, by the one hook, asked of the one list of changed ids and by one rule (src/task-membership.js heldFor): by WHEN a thing was filed, so the old id opened again keeps
// what came for it since. A move wakes nobody, posts nothing and drops nothing. What somebody holds stays until that ends. What nobody can place, and everything while the list cannot be read, waits and is said.
//   ① at the change: the list, the strip, the next prompt · ② whose it is by time: a second change, a change back, the old id opened again, a fork · ③ once: a twin, a keyed entry, the drops at the cap, no cap at a move
//   ④ what an answer or a hand-over holds: lost, confirmed, handed back · ⑤ a start, and the list held · ⑥ a change the list does not show, and a clock that went back · ⑦ the park: a first try in the air, one tried again, a paced
//   wake, a wake whose start is late
//   ⑧ the hand-over's marks · ⑨ whoever filed it looks for it by the id it knows · ⑩ the rule by itself, and the hub's wiring
// REAL: the deliverer with its list and its park, the hand-over, the turn's own drain, the Task Groups' store with its one hook of a changed id, the watch of waiting group messages. STAND-INS: the vendor's inbox, the clock,
// the spend gate. The wake owed to an ENDED conversation, with its real start, stands in scripts/test-wake-follows-conversation.mjs ⑧. Each law beside a copy of the product without it.
// Run: node scripts/test-waiting-follows-conversation.mjs
import { scratch, anchored } from './scratch.mjs';   // FIRST after node's own (§113)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { spellLanding, spellWatch } from './lib/park-landing.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), at = (f) => path.join(REPO, f), text = (f) => fs.readFileSync(at(f), 'utf8'), require = createRequire(import.meta.url);
const { ok, report } = checker();
const DL = 'src/server/conversation-deliver.js', WF = 'src/server/waiting-follow.js', TM = 'src/task-membership.js', HO = 'src/server/stash-handover.js', TW = 'src/server/task-groups-wiring.js', WW = 'src/server/wait-watch.js';
const DELIVER = require(at(DL)), SH = require(at(HO)), WIRE = require(at(TW)), WATCH = require(at(WW)), RULE = require(at(TM)), AR = require(at('src/agent-routes.js')), HOLD = require(at('src/server/groups-hold.js')), OPS = require(at('src/server/conversation-ops.js')), SG = require(at('src/server/spend-guard.js'));
const GRANTS = require(at('src/server/grants-store.js')), CF = require(at('src/copied-from.js')), { TaskGroupManager } = require(at('src/task-groups.js'));
const DIR = scratch('waiting-follows'); fs.rmSync(DIR, { recursive: true, force: true }); fs.mkdirSync(DIR, { recursive: true }); process.on('exit', () => { try { fs.rmSync(DIR, { recursive: true, force: true }); } catch { } });
const M = mutantCopies('waiting-follows', REPO), edited = (f, tag, edits) => edits.reduce((t, [a, b]) => anchored(t, a, b, tag), text(f));
/** a copy of one file with a law taken out ([its line, what stands there instead]…); of the mover and of the rule: the deliverer that asks that copy */
const red = (f, tag, ...edits) => M.load(f, edited(f, tag, edits), tag);
const askedOf = (file, tag, ...more) => red(DL, tag, ["require('./waiting-follow.js').create(", `require(${JSON.stringify(file)}).create(`], ...more);
const redMover = (tag, ...edits) => askedOf(M.write(WF, edited(WF, tag, edits), tag), tag);
const redRule = (tag, ...edits) => askedOf(M.write(WF, edited(WF, tag, [["require('../task-membership.js')", `require(${JSON.stringify(M.write(TM, edited(TM, tag, edits), tag))})`]]), tag), tag);
/** the Task Groups' store with one law taken out: of its own file, or of the rules it asks */
const redStore = (tag, ...edits) => red('src/task-groups.js', tag, ...edits).TaskGroupManager, redList = (tag, ...edits) => redStore(tag, ["require('./task-membership.js')", `require(${JSON.stringify(M.write(TM, edited(TM, tag, edits), tag))})`]);
/** the hook of an id change that asks nothing of what waits */
const unasked = (tag) => red(TW, tag, ['const w = waits(true); if (!w)', 'const w = { messages: 0, wakes: 0 }; if (!w)']);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIN = 60e3, T0 = 1_800_000_000_000, MISS = () => ({ ok: false, transient: true, reason: 'the inbox did not answer in time', phase: 'connect' }), GONE = { ok: false, reason: 'nobody listens there', phase: 'connect' };
let seq = 0;
const cidOf = () => `dddddddd-0000-4000-8000-${String(++seq).padStart(12, '0')}`, wordsIn = (t) => (String(t).match(/word-\w+/g) || []).join(' ');

/** the hub's parts over one folder and one clock. B = the conversation written to; NEW, THIRD = the ids it gets. `begun`: this start has not read the list of changed ids yet; `W.unread`: that list is held; `W.answer`: what the
 *  vendor's inbox answers (none: it took the frame); `W.refuse`: why the spend gate refuses; `W.talk`: under which id message groups wait; `from`: another start over the same folder; `DEL`, `hand`, `wire`, `groups`: a copy of that
 *  module with one law taken out */
function world({ DEL = DELIVER, hand = SH, wire = WIRE, groups = TaskGroupManager, begun = null, from = null } = {}) {
  const dir = from ? from.dir : path.join(DIR, `w${++seq}`); fs.mkdirSync(path.join(dir, 'home'), { recursive: true });
  const c = { now: from ? from.c.now : T0, timers: [] }, sessions = new Map(), logs = [], log = (...a) => logs.push(a.join(' ')), quiet = { info: log, warn: log, log };
  const W = { dir, c, sessions, logs, registered: null, B: from ? from.B : cidOf(), NEW: from ? from.NEW : cidOf(), THIRD: from ? from.THIRD : cidOf(), unread: false, answer: null, refuse: null, talk: null, frames: [], asked: 0, spent: 0, events: [], said: [] };
  const clock = { now: () => c.now, setTimeout: (fn, ms) => { const t = { at: c.now + Math.max(0, ms), fn }; c.timers.push(t); return t; }, clearTimeout: (t) => { const i = c.timers.indexOf(t); if (i >= 0) c.timers.splice(i, 1); } };
  const byClock = W.byClock = (fn) => { const real = Date.now, back = () => { Date.now = real; }; let r = null; Date.now = () => c.now; try { r = fn(); } catch (e) { back(); throw e; } if (r && typeof r.then === 'function') return r.finally(back); back(); return r; };   // the hub stamps by its own clock: here, the scene's
  const live = W.live = (id) => ([...sessions.values()].find((s) => s.backendSessionId === id) || null), who = (id) => ({ [W.B]: 'old', [W.NEW]: 'new', [W.THIRD]: 'third' }[id] || id);
  const tasks = W.tasks = from ? from.tasks : new groups({ dataDir: dir, homeDir: path.join(dir, 'home'), onChange: () => { } }), names = HOLD.namesOver({ getTasks: () => tasks, begun });
  HOLD.setHeld(() => W.unread); HOLD.setNames(names);
  const deliver = W.deliver = DEL.create({ dataDir: dir, activeSessions: sessions, serverSetting: () => undefined, retryClock: clock, log, renderBatch: AR.renderMsgStash, getHosts: () => null, getConvIndex: () => null, emitPeerCard: () => true,
    peerMsg: { findPeer: (id) => (live(id) || W.registered === id ? { name: id, socketPath: '/dev/null' } : null), postToPeer: async (peer, words) => { W.frames.push(`${who(peer.name)} ${wordsIn(words)}`); W.raw = words; return W.answer ? W.answer() : { ok: true, phase: 'written' }; }, postChannelEvent: async () => ({ ok: false }) },
    authorizeSpend: () => { W.asked++; return W.refuse ? { ok: false, why: W.refuse, reason: 'it cannot judge now' } : { ok: true, identity: { key: 'slot-1', name: 'Personal' }, hold: { id: `h${++seq}` } }; }, noteSpend() { W.spent++; }, releaseSpend() { } });
  deliver.onStash((ev) => W.events.push(ev));
  const view = W.view = hand.create({ activeSessions: sessions, getDeliver: () => deliver, getJobs: () => null, getGroups: () => (W.talk ? { reportsForTurn: (id) => ({ pending: id === W.talk ? [{}] : [], unread: 0 }) } : null), broadcastSessions() { }, renderMsgStash: AR.renderMsgStash, renderNotifStash: () => '', log: quiet, now: () => c.now, schedule: (fn, ms) => clock.setTimeout(fn, ms), dataDir: dir });
  deliver.setNames(names);
  const spellOpen = spellWatch(logs); W.settle = async () => { for (let i = 0; i < 3; i++) { await deliver.settleRetries(3000); await spellLanding(deliver, path.join(dir, 'msg-retry.json'), null, spellOpen, { what: 'the scene\'s settle' }); await sleep(1); } };
  /** the clock to T0 + ms, each timer at its own time */
  W.at = async (ms) => { for (;;) { c.timers.sort((x, y) => x.at - y.at); const t = c.timers[0]; if (!t || t.at > T0 + ms) break; c.timers.shift(); c.now = Math.max(c.now, t.at); byClock(() => { t.fn(); }); await W.settle(); } c.now = Math.max(c.now, T0 + ms); await W.settle(); };
  /** what comes at the end of this turn of the loop has come */
  W.turn = () => byClock(async () => { for (let i = 0; i < 4; i++) await new Promise((r) => setImmediate(r)); });
  /** a post that is in the air until its answer is given: `go()` starts it → the answer's own door */
  W.inAir = async (go) => { let land = null; W.answer = () => new Promise((f) => { land = f; }); const p = go(); for (let i = 0; i < 400 && !land; i++) await sleep(5); if (!land) throw new Error('NOT FORMED: the post was never in the air'); W.answer = null; return { p, land }; };
  W.open = (id) => { const sid = `s-${++seq}`; sessions.set(sid, { backend: 'claude', claudeSessionId: id, backendSessionId: id, name: 'beta', mode: 'chat', cwd: '/w', createdAt: c.now }); return sid; };
  /** the program of the window `sid` goes on as `to`, and THE ONE hook hears it. `copy: false` = a fork, a conversation of its own */
  W.turnsInto = (sid, to, { copy = true } = {}) => { const s = sessions.get(sid), was = s.backendSessionId; s.claudeSessionId = s.backendSessionId = to; if (CF.noteIdChange(s, was, { forkRequested: !copy }) !== (copy ? 'copy' : 'fork')) throw new Error('the scene: not the change it means');
    return byClock(() => wire.followIdChange({ session: s, oldId: was, newId: to, copy }, { activeSessions: sessions, tasks, grants: GRANTS.forDir(dir), waiting: (change) => OPS.callOp('waitingFollow', change), keyOf: (_s, id) => `claude:${id}`, log: (l) => W.said.push(l) })); };
  /** a person resumes B, whose program goes on as NEW → its window */
  W.resumed = (to = W.NEW, o = {}) => { const sid = W.open(W.B); W.turnsInto(sid, to, o); return sid; };
  W.file = (id, word, o = {}) => byClock(() => deliver.stashFor(id, { source: 'agent', kind: 'notification', fromName: 'Outbox', text: `${word} came`, ...o }));
  /** what waits, by the id it stands under */
  W.where = () => [W.B, W.NEW, W.THIRD].map((id) => [who(id), wordsIn(deliver.stashPeek(id, { memory: true }).map((e) => e.text).join(' '))]).filter(([, w]) => w).map(([n, w]) => `${n}: ${w}`).join(' · ') || 'nothing waits';
  W.parked = () => [W.B, W.NEW, W.THIRD].filter((id) => deliver.retryCount(id)).map((id) => `${who(id)} ${deliver.retryCount(id)}`).join(' · ') || 'none parked';
  /** the strip above the message box of the window that has `id` now */
  W.strip = (id) => { const s = live(id), x = s && view.summaryFor(s); return x ? `${x.count}${x.kept ? ` and ${x.kept} kept` : ''}` : '0'; };
  /** the next prompt of that window: what it is told, and that is taken */
  W.prompt = (id) => wordsIn(byClock(() => AR.drainStashUnderCap(deliver, id, 0, log))) || 'nothing';
  W.held = (id, tag = 'carry') => deliver.claimStash(id, deliver.stashEntries(id), tag);
  W.ring = (id, word) => byClock(() => deliver.deliverToConversation(id, word, { kind: 'notification', fromName: 'Background Work', spendReason: 'job-notification', retry: { producer: 'probe' } }));
  return W;
}

console.log('① at the change');
{
  /** a message and a receipt wait for an ended conversation; a person resumes it, and at its first message it goes on under another id */
  const goes = async (o) => { const W = world(o); await W.turn();   // this start's own first ask is over: what moves now, the hook moves
    W.file(W.B, 'word-one'); W.c.now += 5; W.file(W.B, 'word-two', { source: 'channel-receipt', ref: 'r-2' }); W.c.now = T0 + 10 * MIN; W.resumed(); await W.turn(); const was = W.events.join();
    return { strip: W.strip(W.NEW), told: W.prompt(W.NEW), again: W.prompt(W.NEW), quiet: `${W.frames.length} frames, ${W.asked} asked, ${was === 'stashed' ? 'its own' : was}`, said: W.said.join('\n'), where: W.where() }; };
  const g = await goes(), r = await goes({ wire: unasked('never-asked') });
  ok(g.strip === '2' && g.told === 'word-one word-two' && g.again === 'nothing' && g.where === 'nothing waits', '① the strip of the window that goes on counts what waited for it, and its next message carries it, in its order, once', g);
  ok(g.quiet === '0 frames, 0 asked, its own' && g.said.includes(', 2 waiting messages, 0 deliveries and wakes owed'), '① the move posts nothing, asks nobody to pay and tells no producer anything; the one journal line of the change counts it', { quiet: g.quiet, said: g.said });
  ok(r.strip === '0' && r.told === 'nothing' && !r.said.includes('waiting messages'), '① RED, the hook does not ask (the release): under its new id nothing waits, and nobody tells anyone', r);
}

console.log('② whose it is, by time');
{
  /** the id changes; a person opens the OLD id again, a conversation of its own, and something comes for that one; the first goes on under a third id, and later under the old one again */
  const lives = async (o) => { const W = world(o); W.file(W.B, 'word-one'); W.c.now = T0 + 10 * MIN; const sid = W.resumed(), first = W.where(); W.c.now = T0 + 20 * MIN; const other = W.open(W.B); W.c.now = T0 + 21 * MIN; W.file(W.B, 'word-own'); W.c.now = T0 + 30 * MIN; W.turnsInto(sid, W.THIRD); const two = W.where();
    W.sessions.delete(other); W.c.now = T0 + 40 * MIN; W.turnsInto(sid, W.B); return { first, two, back: W.where() }; };
  const g = await lives(), r = await lives({ DEL: redRule('without-a-time', ['  const since = standsSince(e), mine =', '  const since = 1, mine =']) });
  ok(g.first === 'new: word-one' && g.two === 'old: word-own · third: word-one' && g.back === 'old: word-one word-own', '② a second change takes it along, a change back too, and what came for the old id opened again stays that one\'s', g);
  ok(r.two === 'third: word-one word-own', '② RED, asked without the time it came: what was sent to the old id opened again goes to the other conversation', r);
  /** …the words of an entry may be older than the entry: a producer that gives the time of the words, for a conversation that was opened again since */
  const late = async (o) => { const W = world(o); W.c.now = T0 + 10 * MIN; W.resumed(); W.c.now = T0 + 20 * MIN; const s2 = W.open(W.B); W.file(W.B, 'word-own', { ts: T0 }); W.c.now = T0 + 30 * MIN; W.turnsInto(s2, W.THIRD); return W.where(); };
  const l = await late(), lr = await late({ DEL: red(DL, 'by-the-words-time', ['if (Number(envelope.ts) > 0 || its > now) entry.filedAt = its;', 'if (its > now) entry.filedAt = its;']) });
  ok(l === 'third: word-own' && lr === 'new: word-own', '② it is asked by when it was filed, not by the time of its words (RED: given to the one that left that id before it came)', { told: l, red: lr });
  const forked = async (o) => { const W = world(o); W.file(W.B, 'word-one'); W.c.now = T0 + 10 * MIN; W.resumed(W.NEW, { copy: false }); await W.turn(); return `${W.where()}${W.said.join().includes('a fork is a new conversation') ? ', said' : ''}`; };
  const f = await forked(), fr = await forked({ wire: red(TW, 'a-fork-too', ["const v = require('../copied-from.js').followVerdict(e, activeSessions);", 'const v = { go: true };']) });
  ok(f === 'old: word-one, said' && fr === 'new: word-one', '② a fork is a conversation of its own: nothing goes with it (RED, taken for a copy: its parent\'s messages leave the parent)', { told: f, red: fr });
}

console.log('③ once, and nothing is dropped');
{
  /** one producer told both ids; more waits than a new arrival would leave there */
  const both = async (o) => { const W = world(o); W.file(W.B, 'word-same', { ref: 'r-1' }); W.c.now += 5; W.file(W.NEW, 'word-same', { ref: 'r-1' }); W.c.now += 5; W.file(W.B, 'word-one'); W.c.now = T0 + 10 * MIN; W.resumed(); return W.where(); };
  const b = await both(), br = await both({ DEL: red(DL, 'twice-over', ['const twin = there.find((x) => sameMessage(x, e)), slot = ', 'const twin = null, slot = ']) });
  ok(b === 'new: word-same word-one' && br === 'new: word-same word-same word-one', '③ the same message under both ids is one (RED: it is told twice)', { told: b, red: br });
  const N = 30, full = (o) => { const W = world(o); for (let i = 0; i < N; i++) { W.c.now += 1; W.file(W.B, `word-a${i}`); } for (let i = 0; i < 5; i++) { W.c.now += 1; W.file(W.NEW, `word-b${i}`); } W.c.now = T0 + 10 * MIN; W.resumed(); return W; };
  const W = full(), QUEUE = "stash[to] = [...there.filter((x) => x !== slot), e].sort((a, b) => (Number(a && a.ts) || 0) - (Number(b && b.ts) || 0))", cut = full({ DEL: red(DL, 'a-move-drops', [`${QUEUE};`, `${QUEUE}.slice(-STASH_CAP);`]) });
  ok(cut.deliver.stashCount(cut.NEW) === N, '③ RED, the bound of a new arrival at a move: the oldest are gone, and nobody hears of it', cut.deliver.stashCount(cut.NEW));
  ok(W.deliver.stashCount(W.NEW) === N + 5 && !W.events.includes('evicted') && W.logs.some((l) => l.includes(`${N + 5} entries wait after its messages followed it`)), '③ a move drops nothing at the bound of the list: all wait, and the journal says that there are more than it keeps of new ones', { n: W.deliver.stashCount(W.NEW), events: W.events.filter((x) => x !== 'stashed') });
  /** the line that tells one who waits for a reading: told under the old id, so that the same is not told again under the new one */
  const slot = async (o) => { const S = world(o), put = (id) => S.byClock(() => S.deliver.stashSlot(id, 'wait', { source: 'agent', fromName: 'VibeSpace', text: 'word-wait' }, { set: ['reader'] })).filed; const sid = S.open(S.B), first = put(S.B), told = S.prompt(S.B); S.c.now = T0 + 10 * MIN; S.turnsInto(sid, S.NEW); return `${first} ${told} ${put(S.NEW)}`; };
  const s = await slot(), sr = await slot({ DEL: red(DL, 'slot-left', ['went: (to, at) => slotGoes(cid, slot, to, at)', 'went: () => false']) });
  ok(s === 'true word-wait false' && sr === 'true word-wait true', '③ what a keyed line told last goes along: the same is not told twice (RED: told again under the new id)', { told: s, red: sr });
  /** …with the time it went on, where the clock went back between two changes and the second one led back */
  const slotBack = async (o) => { const S = world(o), put = (id) => S.byClock(() => S.deliver.stashSlot(id, 'wait', { source: 'agent', fromName: 'VibeSpace', text: 'word-wait' }, { set: ['reader'] })).filed; const sid = S.open(S.B); S.c.now = T0 + 60 * MIN; S.turnsInto(sid, S.NEW); S.c.now = T0 + 10 * MIN; const first = put(S.NEW), told = S.prompt(S.NEW); S.c.now += MIN; S.turnsInto(sid, S.B); S.byClock(() => S.deliver.followNames()); return `${first} ${told} ${put(S.B)}`; };
  const sb = await slotBack(), sbr = await slotBack({ DEL: red(DL, 'slot-by-its-old-time', ['{ ...m, namedAt: at };', 'm;']) });
  ok(sb === 'true word-wait false' && sbr === 'true word-wait true', '③ …and stays there at the next ask (RED, by its old time: it goes back to the id just left, and the same is told again)', { told: sb, red: sbr });
  const two = async (o) => { const S = world(o), put = (id, word) => S.byClock(() => S.deliver.stashSlot(id, 'wait', { source: 'agent', fromName: 'VibeSpace', text: word }, { set: [word] })); put(S.B, 'word-early'); S.c.now += 5; put(S.NEW, 'word-late'); S.c.now = T0 + 10 * MIN; S.resumed(); return S.where(); };
  const t = await two(), tr = await two({ DEL: red(DL, 'two-lines', ['slot = !twin && e.slot ? there.find((x) => x && x.slot === e.slot) : null,', 'slot = null,']) }); ok(t === 'new: word-late' && tr === 'new: word-early word-late', '③ …and there is one such line at a conversation: the newer stands (RED: both)', { told: t, red: tr });
  /** …an answer holds that line while the id changes; the watch looks again before it is confirmed, and after */
  const holding = async (o) => { const S = world(o), put = (id) => S.byClock(() => S.deliver.stashSlot(id, 'wait', { source: 'agent', fromName: 'VibeSpace', text: 'word-wait' }, { set: ['reader'] })).filed, sid = S.open(S.B); put(S.B); const told = new Set(S.deliver.stashEntries(S.B)); S.held(S.B);
    S.c.now = T0 + 10 * MIN; S.turnsInto(sid, S.NEW); const during = put(S.NEW); S.c.now = T0 + 11 * MIN; S.byClock(() => S.deliver.drainStash(S.B, told)); await S.turn(); return `${during} ${put(S.NEW)}`; };
  const h = await holding(), h1 = await holding({ DEL: red(DL, 'held-unseen', [' || slotHeldBefore(cid, slot)) return {', ') return {']) }), h2 = await holding({ DEL: red(DL, 'told-by-its-confirming', ['const at = standsSince(e) || Date.now(); (slots', 'const at = Date.now(); (slots']) });
  ok(h === 'false false' && h1.startsWith('true') && h2 === 'false true', '③ …a line an answer holds while the id changes is told once: not filed again under the new id meanwhile, nor after it is confirmed (RED, each: filed again)', { told: h, unseen: h1, by_its_confirming: h2 });
  /** the drops at the cap that nobody was told of, and a line that told them while the id changed */
  const drops = async (o, confirmed) => { const D = world(o); for (let i = 0; i < 31; i++) { D.c.now += 1; D.file(D.B, `word-c${i}`); } const a = D.deliver.droppedOf(D.B).agent, told = { n: a.n, upTo: a.seq || a.n, since: a.since || null }; D.c.now = T0 + 10 * MIN; D.resumed(); if (confirmed) D.deliver.takeDroppedAgent(D.B, told);
    return `${/1 older message was dropped/.test(AR.dropLineFor(D.deliver, D.NEW))} ${((D.deliver.droppedOf(D.NEW) || {}).person || {}).n || 0}`; };
  const d = await drops(), dr = await drops({ DEL: red(DL, 'drops-left', ['went: (to, at) => dropsGo(cid, to, at)', 'went: () => false']) }), dc = await drops({}, true), LATE = 'const cid = told && told.since', dcr = await drops({ DEL: red(DL, 'drops-told-twice', [LATE, 'const cid = false && told.since']) }, true);
  ok(d === 'true 1' && dr === 'false 0', '③ what fell off the list and was told to nobody is told under the new id, to the agent and to the person (RED: to neither)', { told: d, red: dr });
  ok(dc === 'false 1' && dcr === 'true 1', '③ …told under the old id and confirmed after the change: not told again (RED: told twice)', { told: dc, red: dcr });
}

console.log('④ what somebody holds');
{
  /** an answer has told the words and nobody has confirmed it yet; the id changes meanwhile; then that answer is lost */
  const HOLDS = 'if (n) follows.followSoon(); };   // row B-8893: its conversation may have another id since the claim';
  const lost = async (o) => { const W = world(o); await W.turn(); const sid = W.open(W.B); W.file(W.B, 'word-one'); const release = W.held(W.B); W.c.now = T0 + 10 * MIN; W.turnsInto(sid, W.NEW); const during = `${W.strip(W.NEW)} ${W.deliver.claimedCount(W.B)}`; release(); await W.turn(); return `${during} · ${W.strip(W.NEW)} ${W.prompt(W.NEW)}`; };
  const l = await lost(), lr = await lost({ DEL: red(DL, 'claim-ends-in-silence', [HOLDS, '};']) });
  ok(l === '0 1 · 1 word-one' && lr === '0 1 · 0 nothing', '④ it stays with that answer, and goes on when the answer is lost (RED: it waits under the earlier id)', { told: l, red: lr });
  /** …or it is confirmed: at once, or after it was given back and has gone on */
  const confirmed = async (late, o) => { const W = world(o), sid = W.open(W.B); W.file(W.B, 'word-one'); const told = new Set(W.deliver.stashEntries(W.B)), release = W.held(W.B); W.c.now = T0 + 10 * MIN; W.turnsInto(sid, W.NEW); if (late) { release(); await W.turn(); } W.deliver.drainStash(W.B, told); await W.turn(); return W.where(); };
  const FAR = 'const far = only instanceof Set ? ', c = await confirmed(false), cl = await confirmed(true), cr = await confirmed(true, { DEL: red(DL, 'taken-by-the-old-id', [FAR, 'const far = false ? ']) });
  ok(c === 'nothing waits' && cl === 'nothing waits', '④ confirmed, it is told and gone, also where the confirmation comes after it has gone on', { at_once: c, late: cl });
  ok(cr === 'new: word-one', '④ RED, a late confirmation looks under the earlier id alone: the words are told twice', cr);
  /** a hand-over posted the words, the id changed, and the agent hands the frame back under the id it has now */
  const back = async (o) => { const W = world(o), sid = W.open(W.B); W.file(W.B, 'word-one'); W.c.now += 5; W.file(W.B, 'word-two'); const r = await W.byClock(() => W.view.handOver(sid)); W.c.now = T0 + 10 * MIN; W.turnsInto(sid, W.NEW); const n = W.byClock(() => W.view.restoreHandedOver(W.NEW, W.raw)); await W.turn(); return `${r.ok} ${W.frames.join()} ${n} ${W.where()}`; };
  const OF_NOW = ' || nowOf(rec.cid, Number(rec.since) || rec.at) === cid;', h = await back(), hr = await back({ hand: red(HO, 'by-the-id-alone', [OF_NOW, ';']) });
  ok(h === 'true old word-one word-two 2 new: word-one word-two' && hr === 'true old word-one word-two 0 nothing waits', '④ a frame handed back under the new id gives its messages back, each as itself, to the conversation that has it now (RED: nobody knows that frame)', { told: h, red: hr });
  /** …the id changed while that frame was being posted: its record is written after the change */
  const midPost = async (o) => { const W = world(o), sid = W.open(W.B); W.file(W.B, 'word-one'); const { p, land } = await W.inAir(() => W.byClock(() => W.view.handOver(sid))); W.c.now = T0 + 5e3; W.turnsInto(sid, W.NEW); W.c.now = T0 + 6e3; land({ ok: true, phase: 'written' }); const r = await p, n = W.byClock(() => W.view.restoreHandedOver(W.NEW, W.raw)); await W.turn(); return `${r.ok} ${n} ${W.where()}`; };
  const m = await midPost(), mr = await midPost({ hand: red(HO, 'by-its-writing', [OF_NOW, ' || nowOf(rec.cid, rec.at) === cid;']) });
  ok(m === 'true 1 new: word-one' && mr === 'true 0 nothing waits', '④ …also where the id changed while the frame was being posted (RED, asked by when its record was written: nobody knows that frame)', { told: m, red: mr });
}

console.log('⑤ a start, and the list held');
{
  /** the hub ends right after the change, before anything moved, one of the two messages held by an answer; the next start reads the list of changed ids only later */
  const start = async (o) => { let go = null; const A = world({ wire: unasked('ended-there') }), sid = A.open(A.B); A.file(A.B, 'word-one'); A.held(A.B); A.c.now += 5; A.file(A.B, 'word-two'); A.c.now = T0 + 10 * MIN; A.turnsInto(sid, A.NEW); A.deliver.flush();
    A.c.now = T0 + 20 * MIN; const W = world({ ...o, from: A, begun: () => new Promise((r) => { go = r; }) }); W.open(W.NEW); await W.turn(); const early = `${W.strip(W.NEW)} ${W.prompt(W.NEW)}`; go(); await sleep(2); await W.turn(); return `${early} · ${W.strip(W.NEW)} ${W.prompt(W.NEW)}`; };
  const s = await start(), sr = await start({ DEL: redMover('not-at-a-start', ['first(() => follow({ say: true }));', 'first(() => {});']) });
  ok(s === '0 nothing · 2 word-one word-two' && sr === '0 nothing · 0 nothing', '⑤ a start asks once it knows what the conversations are called now: what stood under the earlier id goes on, the one that was held too (RED: it waits there for good)', { told: s, red: sr });
  /** the list of changed ids cannot be read: a person opens the OLD id again, and its next prompt asks for what waits */
  const held = async (o) => { const W = world(o); W.file(W.B, 'word-one'); W.unread = true; W.c.now = T0 + 10 * MIN; const sid = W.resumed(); W.c.now = T0 + 20 * MIN; W.open(W.B); W.c.now = T0 + 21 * MIN; W.file(W.B, 'word-own'); const during = `${W.strip(W.B)}: ${W.prompt(W.B)}`; W.unread = false; HOLD.noteChange(); await W.turn(); return { during, then: W.where(), said: W.said.join(), sid }; };
  const KEEP = 'if (!known) return (e) => { if (own(e)) return false; owed = true; return true; };', h = await held(), hr = await held({ DEL: redMover('drained-to-a-guess', [KEEP, 'if (!known) return () => false;']) }), hs = await held({ DEL: redMover('its-own-kept-too', [KEEP, 'if (!known) return () => { owed = true; return true; };']) });
  ok(h.during === '1 and 1 kept: word-own' && h.then === 'new: word-one' && h.said.includes('not moved: waiting messages and owed wakes'), '⑤ while nobody can say whose it is it waits, the strip says so and the journal too; what came for the run that has that id now is handed over; the list read again, the rest goes on', h);
  ok(hr.during === '2: word-one word-own' && hs.during === '0 and 2 kept: nothing', '⑤ RED, both: handed to whoever has the id; and nothing handed over at all, not even its own', { guess: hr.during, all: hs.during });
}

console.log('⑥ a change the list does not show, and a clock that went back');
{
  /** an update learned from the records that the id changed, not when: until then nobody can say whose a message was */
  const learned = async (o) => { const W = world(o); W.file(W.B, 'word-one'); RULE.laterMove(W.tasks._state.later = W.tasks._state.later || {}, `claude:${W.B}`, `claude:${W.NEW}`, T0 - 60 * MIN, T0 + 5 * MIN); W.byClock(() => W.deliver.followNames()); W.c.now = T0 + 10 * MIN; W.open(W.B); W.open(W.NEW); W.file(W.B, 'word-own'); const told = `${W.where()} · ${W.strip(W.B)} · ${W.prompt(W.B)} · ${W.strip(W.NEW)}`; W.byClock(() => W.deliver.followNames()); return `${told} · said ${W.logs.filter((l) => l.includes('1 thing that waits for a conversation: ')).length}`; };
  const g = await learned(), r = await learned({ DEL: redRule('maybe-is-itself', ['return byTime.maybe.some((x) => x !== cid) ? null : { id: cid, at: since };', 'return { id: cid, at: since };']) });
  ok(g === 'old: word-one word-own · 1 and 1 kept · word-own · 0 · said 1', '⑥ it stays where it is, is given to neither, the strip counts it as one nobody can judge, and the journal says it once; what came since is handed over', g);
  ok(r === 'old: word-one word-own · 2 · word-one word-own · 0 · said 0', '⑥ RED, «maybe» read as «still itself»: whoever has that id now is told it', r);
  /** the clock goes back by most of an hour: a message, and a delivery to be tried again, are dated after the change that comes next */
  const back = async (o) => { const W = world(o); W.open(W.B); W.answer = MISS; W.c.now = T0 + 60 * MIN; W.file(W.B, 'word-one'); await W.ring(W.B, 'word-ring'); W.sessions.clear(); W.c.now = T0 + 10 * MIN; W.resumed(); return `${W.where()} · ${W.parked()}`; };
  const LED = 'return before && before.id === x.w.cid ? led : to;', b = await back(), br = await back({ DEL: redMover('by-its-date-alone', [LED, 'return to;']) });
  ok(b === 'new: word-one · new 1' && br === 'old: word-one · old 1', '⑥ what stands under an id in the moment it changes was filed before that, whatever the clock said: it goes on (RED: it stays for good)', { told: b, red: br });
  /** …and it goes back after the change: whoever opened the old id again keeps its own, filed before the clock went back or after it, at every later ask, also once its session has ended; and at ITS change it goes on with that one */
  const own = async (o, before) => { const W = world(o); W.c.now = T0 + 60 * MIN; W.resumed(); if (!before) W.c.now = T0 + 30 * MIN; const other = W.open(W.B); W.c.now += 3 * MIN; W.file(W.B, 'word-own'); if (before) W.c.now = T0; const ask = () => W.byClock(() => W.deliver.followNames()); ask(); const s = W.sessions.get(other); W.sessions.delete(other); W.c.now += MIN; ask(); ask(); const kept = W.where(); W.sessions.set(other, s); W.c.now += MIN; W.turnsInto(other, W.THIRD); return `${kept} then ${W.where()}`; };
  const n = [await own({}, false), await own({}, true)], ANEW = ['if (did === null) placed.add(w.e);', 'if (did === null) { placed.add(w.e); if (standsSince(w.e) > Date.now()) w.e.filedAt = Date.now(); }'];
  const nr = [await own({ DEL: redMover('by-the-clock-alone', ['return x ? x.at : now;', 'return now;']) }, false), await own({ DEL: redMover('dated-anew', ANEW) }, true)];
  ok(n.every((x) => x === 'old: word-own then third: word-own'), '⑥ …and what came for the old id opened again is that one\'s, filed before the clock went back or after it, at every ask', n);
  ok(nr.every((x) => x === 'new: word-own then new: word-own'), '⑥ RED, dated by the clock alone at the filing, and dated anew at an ask: given to the one that left that id', nr);
  /** …it goes back between two changes of ONE conversation, which ends where it began: what came before the clock went back, and after it */
  const round = async (o) => { const W = world(o), sid = W.open(W.B); W.c.now = T0 + 60 * MIN; W.turnsInto(sid, W.NEW); W.file(W.NEW, 'word-one'); W.c.now = T0 + 10 * MIN; W.file(W.NEW, 'word-two'); W.c.now += MIN; W.turnsInto(sid, W.B); W.byClock(() => W.deliver.followNames()); return W.where(); };
  const ro = await round(), ror = [await round({ DEL: redMover('leads-on', [LED, 'return to;']) }), await round({ DEL: redMover('there-by-the-clock', ['at: stamp(change.to, Number(change.at)) }', 'at: Number(change.at) }']) })];
  ok(ro === 'old: word-two word-one' && ror.every((x) => x.startsWith('new: ')), '⑥ …all of it goes back with it, where that change led, and stays there at the next ask (RED, both, where the list is followed by its clock: to the id it has just left, at once; at the next ask)', { told: ro, red: ror });
  /** …it goes back again, to the id the list has it at already, by a later time: a change the list takes for told */
  const thrice = async (o) => { const W = world(o), sid = W.open(W.B); W.c.now = T0 + 60 * MIN; W.turnsInto(sid, W.NEW); W.c.now = T0 + 10 * MIN; W.turnsInto(sid, W.B); W.c.now += MIN; W.file(W.B, 'word-one'); W.c.now += MIN; W.turnsInto(sid, W.NEW); W.byClock(() => W.deliver.followNames()); return W.where(); };
  const th = await thrice(), thr = await thrice({ DEL: redMover('by-the-list-alone', [LED, 'return to;']) });
  ok(th === 'new: word-one' && thr === 'old: word-one', '⑥ …and where the list has not kept that change at all, it goes where the hook says (RED, by the list alone: it stays under an id nobody has)', { told: th, red: thr });
  /** …what an earlier change should have taken along, and somebody held till now, goes with that one, also where the old id changes again in the very turn it is given back */
  const owed = async (o) => { const W = world(o); W.file(W.B, 'word-one'); const lost = W.held(W.B); W.c.now = T0 + MIN; W.resumed(); W.c.now += MIN; const other = W.open(W.B); W.c.now += MIN; W.file(W.B, 'word-own'); W.c.now += MIN; lost(); W.turnsInto(other, W.THIRD); return W.where(); };
  const ow = await owed(), owr = await owed({ DEL: redMover('all-with-the-last', ['before && before.id === x.w.cid ?', 'before ?']) });
  ok(ow === 'new: word-one · third: word-own' && owr === 'third: word-one word-own', '⑥ …what had gone on before a change already is not that one\'s to take (RED: the words of the one that left go along with the other)', { told: ow, red: owr });
  /** …and it stands before the latest time a change learned from the records can have come: what is filed now came after it all the same */
  const early = async (o) => { const W = world(o); RULE.laterMove(W.tasks._state.later = W.tasks._state.later || {}, `claude:${W.B}`, `claude:${W.NEW}`, T0 - 60 * MIN, T0 + 5 * MIN); W.c.now = T0 + MIN; W.file(W.B, 'word-own'); W.c.now = T0 + 10 * MIN; W.open(W.B); return `${W.strip(W.B)}: ${W.prompt(W.B)}`; };
  const ea = await early(), ear = await early({ groups: redList('behind-its-earliest', ['(x[2] || x[1]) + 1', 'x[1] + 1']) });
  ok(ea === '1: word-own' && ear === '0 and 1 kept: nothing', '⑥ …behind that latest time too (RED, behind the earliest: nobody can say whose it is, and it waits for good)', { told: ea, red: ear });
  /** …and it goes on with that one at its change, by its own date */
  const next = async (o) => { const W = world(o); RULE.laterMove(W.tasks._state.later = W.tasks._state.later || {}, `claude:${W.B}`, `claude:${W.NEW}`, T0 - 60 * MIN, T0 + 5 * MIN); W.c.now = T0 + MIN; const sid = W.open(W.B); W.file(W.B, 'word-own'); W.c.now = T0 + 2 * MIN; W.turnsInto(sid, W.THIRD); W.byClock(() => W.deliver.followNames()); return W.where(); };
  const ne = await next(), ner = await next({ DEL: redMover('dated-by-the-change', ['heldFor(w.cid, w.e, {', 'heldFor(w.cid, leaves(w.cid, change) && standsSince(w.e) > Number(change.at) ? { namedAt: Number(change.at) } : w.e, {']) });
  ok(ne === 'third: word-own' && ner === 'old: word-own', '⑥ …and goes on with it when that one gets another id (RED, dated anew by that change: nobody can say whose it is, and it stays for good)', { told: ne, red: ner });
}

console.log('⑦ the park');
{
  /** the FIRST try is in the air when the id changes, and misses after it: whoever sent it files it then, or the park does (the inbox still registered under the earlier id), or its conversation is owed a wake */
  const first = async (how, o) => { const W = world(o), sid = W.open(W.B), { p, land } = await W.inAir(() => W.ring(W.B, 'word-first')); W.c.now = T0 + 5e3; W.turnsInto(sid, W.NEW); if (how === 'parked') W.registered = W.B; W.c.now = T0 + 6e3; land(how === 'parked' ? MISS() : GONE); const r = await p;
    if (how === 'filed') W.file(W.B, 'word-first', { text: 'word-first' }); if (how === 'owed') W.byClock(() => W.deliver.parkEndedWake(W.B, { producer: 'jobs', spendReason: 'job-notification', kind: 'notification', fromName: 'Background Work', reason: 'done', meta: { jobId: 'jb-1' } })); await W.turn(); return `${r.parked === true} · ${W.where()} · ${W.parked()}`; };
  const filed = await first('filed'), kept = await first('parked'), owed = await first('owed'), MISSED = 'if (tried && !follows.stays(cid, tried.wall)) { entry.filedAt = tried.wall; follows.followSoon(); }';
  const filedR = await first('filed', { DEL: red(DL, 'dated-by-its-miss', [MISSED, '']) }), keptR = await first('parked', { DEL: red(DL, 'parked-by-its-miss', ['filedAt: Number(opts.since) || follows.stamp(cid, now), firstAt', 'filedAt: now, firstAt']) }), owedR = await first('owed', { DEL: red(DL, 'owed-by-its-miss', ['filedAt: tried ? tried.at : follows.stamp(cid, now), firstAt', 'filedAt: now, firstAt']) });
  ok(filed === 'false · new: word-first · none parked' && kept === 'true · nothing waits · new 1' && owed === 'false · nothing waits · new 1', '⑦ a first try that misses after the change is dated by when it began: filed by its sender, parked, or a wake owed, it goes on with the conversation', { filed, kept, owed });
  ok(filedR === 'false · old: word-first · none parked' && keptR === 'true · nothing waits · old 1' && owedR === 'false · nothing waits · old 1', '⑦ RED, each dated by its miss: it waits under the earlier id for good', { filedR, keptR, owedR });
  /** …while somebody has opened the old id again: a try to that one, of the same words, misses in the same moment; and it is owed a wake of its own already */
  const both = async (o) => { const W = world(o), lands = [], sid = W.open(W.B), real = Date.now; W.answer = () => new Promise((f) => lands.push(f)); Date.now = () => W.c.now;   // (one scene's clock over both tries: byClock gives the clock back at the end of each)
    const send = async () => { await W.deliver.deliverToConversation(W.B, 'word-first', { kind: 'notification', fromName: 'Background Work', spendReason: 'job-notification' }); W.file(W.B, 'word-first', { text: 'word-first' }); }, up = async (k) => { for (let i = 0; i < 400 && lands.length < k; i++) await sleep(5); if (lands.length < k) throw new Error('NOT FORMED: two posts in the air'); };
    try { const one = send(); await up(1); W.c.now = T0 + 5e3; W.turnsInto(sid, W.NEW); W.c.now = T0 + 6e3; W.open(W.B); W.c.now = T0 + 7e3; const two = send(); await up(2); W.c.now = T0 + 8e3; for (const f of lands) f(GONE); await Promise.all([one, two]); await W.turn(); return W.where(); } finally { Date.now = real; } };
  const bo = await both(), bor = await both({ DEL: red(DL, 'the-first-miss-for-all', ['!x.by.has(by) && is(x)', 'is(x)']) });
  ok(bo === 'old: word-first · new: word-first' && bor === 'new: word-first word-first', '⑦ …two tries that miss in one moment, one from before the change and one to whoever opened the old id again: each is dated by its own (RED: both go to the one that left)', { told: bo, red: bor });
  const owes = (W) => W.byClock(() => W.deliver.parkEndedWake(W.B, { producer: 'jobs', spendReason: 'job-notification', kind: 'notification', fromName: 'Background Work', reason: 'done', meta: { jobId: 'jb-1' } }));
  /** what is due now is asked; and a change of B learned from the records, some time in the hour before T0 or the five minutes after */
  const due = async (W) => { for (let i = 0; i < 4; i++) { for (const t of W.c.timers.splice(0)) W.byClock(() => { t.fn(); }); await sleep(2); } }, learned = (W) => RULE.laterMove(W.tasks._state.later = W.tasks._state.later || {}, `claude:${W.B}`, `claude:${W.NEW}`, T0 - 60 * MIN, T0 + 5 * MIN);
  const beside = async (o) => { const W = world(o), sid = W.open(W.B), { p, land } = await W.inAir(() => W.ring(W.B, 'word-first')); W.c.now = T0 + 5e3; W.turnsInto(sid, W.NEW); W.c.now = T0 + 6e3; owes(W); W.c.now = T0 + 8e3; land(GONE); await p; owes(W); await W.turn(); return W.parked(); };
  const be = await beside(), ber = await beside({ DEL: red(DL, 'rides-any-wake', ['went = !!tried && (its === null ? beganOf(cid) > tried.at : its !== String(cid));', 'went = false;']) });
  ok(be === 'old 1 · new 1' && ber === 'old 1', '⑦ …the wake such a try is owed rides none of whoever has that id now: each conversation is owed its own (RED: one wake, for the wrong one)', { told: be, red: ber });
  /** …two tries that miss in one moment, one from before the change, whose sender is owed no wake or which the park keeps, and one to whoever opened the old id again, which has ended too and is owed one */
  const lends = async (parks, o) => { const W = world(o), lands = [], sid = W.open(W.B), real = Date.now; W.answer = () => new Promise((f) => lands.push(f)); Date.now = () => W.c.now;
    const send = (word, fromName, more) => W.deliver.deliverToConversation(W.B, word, { kind: 'notification', fromName, spendReason: 'job-notification', ...more }), up = async (k) => { for (let i = 0; i < 400 && lands.length < k; i++) await sleep(5); if (lands.length < k) throw new Error('NOT FORMED: two posts in the air'); };
    try { const one = parks ? send('word-a', 'Background Work', { retry: { producer: 'probe' } }) : send('word-a', 'Outbox'); await up(1); W.c.now = T0 + 5e3; W.turnsInto(sid, W.NEW); W.c.now = T0 + 6e3; const other = W.open(W.B); W.c.now = T0 + 7e3; const two = send('word-b', 'Background Work').then(() => { W.registered = null; owes(W); }); await up(2);
      W.sessions.delete(other); W.c.now = T0 + 8e3; if (parks) W.registered = W.B; lands[0](parks ? MISS() : GONE); lands[1](GONE); await Promise.all([one, two]); W.answer = null; await W.turn(); return W.parked(); } finally { Date.now = real; } };
  const WHO = 'x.ended && x.from === String(fromName || \'\')', le = [await lends(false), await lends(true)], ler = [await lends(false, { DEL: red(DL, 'any-senders-date', [WHO, 'x.ended']) }), await lends(true, { DEL: red(DL, 'a-parked-tries-date', [WHO, 'x.from === String(fromName || \'\')']) })];
  ok(le.join(' | ') === 'old 1 | old 1 · new 1' && ler.join(' | ') === 'new 1 | new 2', '⑦ …a wake is dated by its own sender\'s try, one that found nobody (RED, by any, and by one the park keeps: the wake of the one that has ended goes to the one that left that id)', { told: le, red: ler });
  /** …and while the list of changed ids cannot be read: somebody has opened the old id again and runs, and a try from before that finds nobody */
  const unsaid = async (o) => { const W = world(o), sid = W.open(W.B), { p, land } = await W.inAir(() => W.ring(W.B, 'word-first')); W.unread = true; W.c.now = T0 + 5e3; W.turnsInto(sid, W.NEW); W.c.now = T0 + 6e3; W.open(W.B); W.c.now = T0 + 7e3; land(GONE); await p; owes(W); const waits = W.parked(); W.unread = false; HOLD.noteChange(); await W.turn(); return `${waits}, then ${W.parked()}`; };
  const un = await unsaid(), unr = await unsaid({ DEL: red(DL, 'whoever-runs-there', ['its === null ? beganOf(cid) > tried.at :', 'its === null ? false :']) });
  ok(un === 'old 1, then new 1' && unr === 'none parked, then none parked', '⑦ …then it is owed by itself, and goes on once the list is read (RED: «it runs», said of somebody else, and nobody is owed anything)', { told: un, red: unr });
  /** a wake stands in the resume line when its conversation goes on, by a person's hand; the old id opened again ends too, and is written to */
  const line = async (o) => { const W = world(o), at = []; W.deliver.registerEndedWake((id, e) => new Promise((f) => at.push({ id, e, f }))); const NOTHING = { outcome: 'refused', code: 'nothing_waiting', why: 'nothing is waiting for it any more' };
    owes(W); await due(W); if (at.length !== 1) throw new Error('NOT FORMED: the first wake was never in the line'); W.c.now = T0 + 5e3; W.resumed(); W.c.now = T0 + 6e3; W.sessions.delete(W.open(W.B)); W.c.now = T0 + 7e3; owes(W); const n = W.deliver.endedEntries(W.B).length; W.c.now = T0 + 8e3; await due(W); const during = at.length;
    at[0].f(NOTHING); await W.turn(); W.c.now = T0 + MIN; await due(W); const last = at.length > 1 ? (at[1].id === W.B ? 'old' : 'new') : 'none'; for (const x of at) x.f(NOTHING); await W.turn(); return `${n} owed · ${during} in the line · then ${last}`; };
  const li = await line(), lir = await line({ DEL: red(DL, 'rides-what-stands-there', ['.find((x) => isEnded(x) && owedHere(cid, x)), live', '.find((x) => isEnded(x)), live']) }), lim = await line({ DEL: red(DL, 'two-starts-at-once', ['if ((retry[cid] || []).some((x) => isEnded(x) && x.inflight)) {', 'if (false) {']) });
  ok(li === '2 owed · 1 in the line · then old' && lir === '1 owed · 1 in the line · then none' && lim === '2 owed · 2 in the line · then old', '⑦ …whoever has that id now is owed a wake of its own, whose start comes once the first one has answered (RED: it rides the wake of the one that left; and both start at once, where the hand-over refuses the second)', { told: li, rides: lir, both: lim });
  /** …two that stand there before either has started: of one of them nobody can say whose it is */
  const apart = async (o) => { const W = world(o), at = []; W.deliver.registerEndedWake((id, e) => new Promise((f) => at.push(f))); owes(W); learned(W); W.byClock(() => W.deliver.followNames()); W.c.now = T0 + 10 * MIN; owes(W); const n = W.deliver.endedEntries(W.B).length; await due(W); const left = `${n} owed, ${W.deliver.endedEntries(W.B).length} with ${at.length} in the line`; for (const f of at) f({ outcome: 'delivered' }); await W.turn(); return left; };
  const ap = await apart(), apr = await apart({ DEL: red(DL, 'all-ride-the-first', ['twins = owedHere(cid, e) ? ends.filter((x) => x !== e && owedHere(cid, x)) : [];', 'twins = ends.filter((x) => x !== e);']) });
  ok(ap === '2 owed, 2 with 1 in the line' && apr === '2 owed, 1 with 1 in the line', '⑦ …nor does one ride the other at its turn (RED: two wakes are one, for one conversation)', { told: ap, red: apr });
  /** …before this start has read that list: a try from before the change finds nobody, somebody has opened the old id again, and the wake's turn comes */
  const yet = async (o) => { let go = null; const W = world({ ...o, begun: () => new Promise((f) => { go = f; }) }), sid = W.open(W.B), { p, land } = await W.inAir(() => W.ring(W.B, 'word-first')); W.c.now = T0 + 5e3; W.turnsInto(sid, W.NEW); W.c.now = T0 + 6e3; W.open(W.B); W.c.now = T0 + 7e3; land(GONE); await p; owes(W); await W.at(20e3); const waits = W.parked(); go(); await sleep(2); await W.turn(); return `${waits}, then ${W.parked()}`; };
  const SAY = ['if (!kept(e)) endEnded(e,', 'if (true) endEnded(e,'], ye = await yet(), yer = await yet({ DEL: red(DL, 'ended-wakes-unasked', SAY) });
  ok(ye === 'old 1, then new 1' && yer === 'none parked, then none parked', '⑦ …it waits also where the list is only not read yet (RED: ended at its turn with «it runs again», said of somebody else)', { told: ye, red: yer });
  /** …and where it is a program outside the hub's own windows that has that id */
  const outside = async (o) => { let go = null; const W = world({ ...o, begun: () => new Promise((f) => { go = f; }) }); owes(W); W.registered = W.B; await W.at(20e3); const waits = W.parked(); go(); await sleep(2); await W.turn(); await W.at(2 * MIN); return `${waits}, then ${W.parked()}`; };
  const ou = await outside(), our = await outside({ DEL: red(DL, 'its-own-windows-alone', SAY) });
  ok(ou === 'old 1, then none parked' && our === 'none parked, then none parked', '⑦ …seen by the hub among the programs of this machine as well: it waits for the list, and ends with «it runs again» once that says it is the same one (RED: ended before anybody could know)', { told: ou, red: our });
  /** …the names are known, somebody runs under the old id when the wake's turn comes, and nobody can say whose the wake is */
  const said = async (o) => { const W = world(o); owes(W); learned(W); W.byClock(() => W.deliver.followNames()); W.c.now = T0 + 10 * MIN; W.open(W.B); await due(W); await W.turn(); return `${W.parked()} · ${(W.deliver.endedAnswerOf(W.B) || {}).code || 'no refusal'}`; };
  const sa = await said(), sar = await said({ DEL: red(DL, 'runs-said-of-another', SAY) });
  ok(sa === 'none parked · id_not_shown' && sar === 'none parked · no refusal', '⑦ …it is refused by name (RED: «it runs again», said of somebody else)', { told: sa, red: sar });
  /** a wake has resumed its conversation, which goes on under another id; somebody opens the old id again before the frame leaves */
  const hand = async (o) => { const W = world(o); let got = null; W.deliver.registerEndedWake(async (id, e) => { await sleep(1); const sid = W.open(W.B); W.deliver.markEndedResumed(id, { id: e.id, sessionId: sid }); W.c.now += 5e3; W.turnsInto(sid, W.NEW); W.c.now += 1e3; W.open(W.B); got = await W.byClock(() => W.deliver.markEndedPosting(id)); return { outcome: 'delivered' }; }); owes(W); await due(W); for (let i = 0; i < 400 && got === null; i++) await sleep(5); await W.turn(); return String(got); };
  const ha = await hand(), har = await hand({ DEL: red(DL, 'whoever-has-the-id', ['s = on && on !== String(cid) ? its : localSessionFor(cid);', 's = localSessionFor(cid);']) });
  ok(ha === 'true' && har === 'another-hand', '⑦ …the last door before its frame looks at the session it resumed (RED, at whoever has the old id now: «it runs by another hand», and the words are left to that one\'s turn)', { told: ha, red: har });
  /** a try waits for the spend ledger's own write; its conversation goes on meanwhile, and somebody opens the old id again */
  const waited = async (unread, o) => { const W = world(o), sid = W.open(W.B), was = SG.whenLedgerLands; let land = null; SG.whenLedgerLands = () => new Promise((f) => { land = () => f(true); }); W.refuse = 'ledger-unwritten';
    try { const p = W.byClock(() => W.deliver.deliverToConversation(W.B, 'word-first', { kind: 'notification', fromName: 'Background Work', spendReason: 'job-notification' })); for (let i = 0; i < 400 && !land; i++) await sleep(5); if (!land) throw new Error('NOT FORMED: it never waited for the ledger'); W.c.now = T0 + 5e3; W.turnsInto(sid, W.NEW); W.c.now = T0 + 6e3; W.open(W.B); W.unread = unread; W.refuse = null; land();
      const r = await p; if (!r.ok) W.file(W.B, 'word-first', { text: 'word-first' }); W.unread = false; HOLD.noteChange(); await W.turn(); return `${W.frames.join(', ') || 'no frame'} · ${W.where()}`; } finally { SG.whenLedgerLands = was; } };
  const OFNOW = 'cid : follows.nameNow(cid, opts.since);', wa = [await waited(false), await waited(true)], war = [await waited(false, { DEL: red(DL, 'by-the-id-it-had', [OFNOW, 'cid : cid;']) }), await waited(true, { DEL: red(DL, 'to-a-guess', [OFNOW, 'cid : follows.nameNow(cid, opts.since) || cid;']) })];
  ok(wa.join(' | ') === 'new word-first · nothing waits | no frame · new: word-first', '⑦ a try that waited for the spend ledger goes to the conversation its words are for; where nobody can say which that is, it is refused, and what its sender files goes on', wa);
  ok(war.every((x) => x === 'old word-first · nothing waits'), '⑦ RED, both: the words are posted to whoever has that id now, and paid', war);
  /** …one that arrives after the change: the half minute between two posts is the conversation's */
  const floor = async (o) => { const W = world(o), sid = W.open(W.B), { p, land } = await W.inAir(() => W.ring(W.B, 'word-first')); W.c.now = T0 + 5e3; W.turnsInto(sid, W.NEW); W.c.now = T0 + 6e3; land({ ok: true, phase: 'written' }); await p; W.answer = MISS; await W.ring(W.NEW, 'word-ring'); W.answer = null; W.c.now = T0 + 9e3; await W.byClock(() => W.deliver.noteTurnEnd(W.sessions.get(sid))); await W.settle(); const soon = W.frames.length; await W.at(5 * MIN); return `${soon} then ${W.frames.length}`; };
  const fl = await floor(), flr = await floor({ DEL: red(DL, 'floor-stays', ['if (to && to !== String(cid)) lastPostAt.set(to,', 'if (false) lastPostAt.set(to,']) });
  ok(fl === '2 then 3' && flr === '3 then 3', '⑦ …and one that arrives counts for the pause between two posts under the new id too (RED: the next is posted three seconds later)', { told: fl, red: flr });
  /** …and whoever opened the old id again, and was written to meanwhile, keeps its own pause */
  const pause = async (o) => { const W = world(o), sid = W.open(W.B), { p, land } = await W.inAir(() => W.ring(W.B, 'word-first')); W.c.now = T0 + 5e3; W.turnsInto(sid, W.NEW); const other = W.open(W.B); W.c.now = T0 + 6e3; land({ ok: true, phase: 'written' }); await p; W.answer = MISS; await W.ring(W.B, 'word-ring'); W.answer = null; W.c.now = T0 + 9e3; await W.byClock(() => W.deliver.noteTurnEnd(W.sessions.get(other))); await W.settle(); return W.frames.length; };
  const pa = await pause(), par = await pause({ DEL: red(DL, 'floor-taken-away', ['if (to && to !== String(cid)) lastPostAt.set(to,', 'if (to && to !== String(cid)) lastPostAt.delete(cid), lastPostAt.set(to,']) });
  ok(pa === 2 && par === 3, '⑦ …and the one that has the old id now keeps that pause as well (RED: the next is posted there three seconds later)', { told: pa, red: par });
  /** a delivery that missed is tried again; the id changes in between */
  const again = async (o) => { const W = world(o), sid = W.open(W.B); W.answer = MISS; const r = await W.ring(W.B, 'word-ring'); W.c.now = T0 + 5e3; W.turnsInto(sid, W.NEW); const waits = W.parked(); W.answer = null; await W.at(10 * MIN); return { told: `${r.parked} ${waits} · ${W.frames.join(', ')} · asked ${W.asked}, counted ${W.spent} · ${W.where()}`, said: W.said.join() }; };
  const PARK = "is: 'wakes', went: (to, at) => parkGoes(e, to, at)", g = await again(), r = await again({ DEL: red(DL, 'park-stays', [PARK, "is: 'wakes', went: () => false"]) });
  ok(g.told === 'true new 1 · old word-ring, new word-ring · asked 1, counted 1 · nothing waits' && g.said.includes('0 waiting messages, 1 deliveries and wakes owed'), '⑦ a delivery to be tried again reaches the conversation under its new id: one frame there, paid once', g);
  ok(r.told.startsWith('true old 1 · old word-ring · '), '⑦ RED, the park keeps the id: it finds nobody there, and is never posted', r);
  /** …the try is in the air when the id changes: its answer comes after */
  const air = async (answer, o) => { const W = world(o), sid = W.open(W.B); W.answer = MISS; await W.ring(W.B, 'word-ring'); let land = null; W.answer = () => new Promise((f) => { land = f; }); const turn = W.deliver.noteTurnEnd(W.sessions.get(sid)); for (let i = 0; i < 400 && !land; i++) await sleep(5); if (!land) throw new Error('NOT FORMED: the second try was never in the air');
    W.c.now = T0 + 5e3; W.turnsInto(sid, W.NEW); const during = W.parked(); W.answer = null; land(answer); await turn; await W.at(10 * MIN); return `${during} · ${W.frames.join(', ')} · ${W.where()}`; };
  const HERE = 'function stillHere(cid, entries) {\n', a = await air(GONE), ar = await air(GONE, { DEL: red(DL, 'fell-where-it-stood', [HERE, `${HERE}    if (cid) return entries;\n`]) }), al = await air({ ok: true, phase: 'written' });
  ok(a === 'old 1 · old word-ring, old word-ring, new word-ring · nothing waits', '⑦ a try in the air is left to its answer: nobody there, so it is tried where the conversation is now', a);
  ok(!ar.includes('new word-ring'), '⑦ RED, a post that found nobody falls at once: never posted to the one that runs', ar);
  ok(al === 'old 1 · old word-ring, old word-ring · nothing waits', '⑦ …and one that arrives has arrived: nothing goes on, nothing is posted twice', al);
  /** a wake its producer held for the pace; the producer says whether what it wakes for goes on with the conversation */
  const paced = async (follows, o) => { const W = world(o), sid = W.open(W.B), asked = []; W.deliver.registerOwedWake('talk', { render: (id) => { asked.push(id === W.NEW ? 'new' : id === W.B ? 'old' : id); return { text: 'word-owed', kind: 'peer', landed() { }, release() { } }; }, fell: () => ({ taken: true }), merge: (x) => x, ...(follows === null ? {} : { goes: () => follows }) });
    const p = W.byClock(() => W.deliver.parkOwedWake(W.B, { producer: 'talk', key: 'g-1', retryInMs: 2 * MIN, sender: 'x', meta: { gid: 'g-1' } })); W.c.now = T0 + 5e3; W.turnsInto(sid, W.NEW); const waits = W.parked(); await W.at(10 * MIN); return `${p && p.parked} ${waits} · ${asked.join() || 'not asked'} · ${W.frames.join(', ') || 'no frame'}`; };
  const p = await paced(null), yes = await paced(true), no = await paced(false), nr = await paced(false, { DEL: red(DL, 'nobody-asked', ['if (ps.length && !goes.some(Boolean)) return null;', '']) });
  ok(p === 'true new 1 · new · new word-owed' && yes === p, '⑦ a wake held for the pace is owed to the id of now, once, and its producer is asked for that one\'s words', { none: p, yes });
  ok(no.startsWith('true old 1 · ') && no.endsWith('no frame') && nr.startsWith('true new 1 · '), '⑦ …unless its producer says that what it wakes for still stands under the earlier id (RED: it goes along all the same)', { told: no, red: nr });
  /** what stood in the file at a start, under an id its conversation left before */
  const file = async (o) => { const A = world({ wire: unasked('ended-there-too') }), sid = A.open(A.B); A.answer = MISS; await A.ring(A.B, 'word-ring'); await A.settle(); A.c.now = T0 + 5e3; A.turnsInto(sid, A.NEW); A.deliver.closeRetries(); A.deliver.flush(); const W = world({ ...o, from: A }); W.open(W.NEW); await sleep(2); await W.turn(); const waits = W.parked(); await W.at(10 * MIN); return `${waits} · ${W.frames.join(', ') || 'no frame'}`; };
  const f = await file(), START = 'file-not-asked';   // a start asks twice: once the names are known, and as each kind of owed wake is registered; the copy does neither
  const fr = await file({ DEL: askedOf(M.write(WF, edited(WF, START, [['first(() => follow({ say: true }));', 'first(() => {});']]), START), START, ['owedProducers.set(producer, hooks); scheduleRetry(); follows.followSoon(); }', 'owedProducers.set(producer, hooks); scheduleRetry(); }']) }); ok(f === 'new 1 · new word-ring' && fr === 'old 1 · no frame', '⑦ a start finds it in its file under the earlier id, and it goes on from there (RED: it is posted to nobody)', { told: f, red: fr });
  /** the hub ended between two files: the list has it already, under the new id; the park has it still, under the earlier one, and tries it before the names are known */
  const twice = async (o) => { const A = world({ wire: unasked('ended-between') }), sid = A.open(A.B); A.answer = MISS; const r = await A.ring(A.B, 'word-ring'); await A.settle(); A.c.now = T0 + 5e3; A.turnsInto(sid, A.NEW); A.deliver.closeRetries(); A.deliver.flush(); let go = null; const W = world({ ...o, from: A, begun: () => new Promise((f2) => { go = f2; }) });
    W.file(W.NEW, 'word-ring', { parkId: r.id }); W.open(W.NEW); await W.at(2 * MIN); go(); await sleep(2); await W.turn(); await W.at(10 * MIN); return `${W.where()} · ${W.frames.join(', ') || 'no frame'}`; };
  const tw = await twice(), twr = await twice({ DEL: red(DL, 'one-queue-looked-in', ['const sids = new Set(Object.keys(stash).filter((c) => isConvName(c) && Array.isArray(stash[c])).flatMap((c) => stash[c].map((x) => x && x.sid)).filter(Boolean));', 'const sids = new Set((stash[cid] || []).map((x) => x && x.sid).filter(Boolean));']) });
  ok(tw === 'new: word-ring · no frame' && twr === 'new: word-ring · new word-ring', '⑦ …one the list has already, under whatever id, is told by the list alone (RED: posted as well)', { told: tw, red: twr });
  /** whoever is owed a wake takes the message back by the id it was sent to; and a wake whose start has not answered in its time is found by the id of now */
  const taken = async (o) => { const W = world(o), sid = W.open(W.B); W.deliver.registerOwedWake('talk', { render: () => ({ text: 'word-owed', kind: 'peer', landed() { }, release() { } }), fell: () => ({ taken: true }), merge: (x) => x }); W.byClock(() => W.deliver.parkOwedWake(W.B, { producer: 'talk', key: 'g-1', retryInMs: 2 * MIN, sender: 'x', meta: { gid: 'g-1' } })); W.c.now = T0 + 5e3; W.turnsInto(sid, W.NEW); return `${W.parked()}, ${W.byClock(() => W.deliver.withdrawOwed(W.B, 'talk', () => 'end'))} taken back, ${W.parked()}`; };
  const tk = await taken(), tkr = await taken({ DEL: red(DL, 'taken-by-its-queue', ['...Object.keys(retry).filter((c) => c !== cid).flatMap((c) => retry[c].filter((x) => x && x.filedFor === cid))]', ']']) });
  const late = async (o, old = false) => { const W = world(o); W.deliver.registerEndedWake(async () => ({ outcome: 'failed', code: 'start_bound', why: 'its start did not answer in time' })); W.byClock(() => W.deliver.parkEndedWake(W.B, { producer: 'jobs', spendReason: 'job-notification', kind: 'notification', fromName: 'Background Work', reason: 'done', meta: { jobId: 'jb-1' } })); await W.at(10); const waits = W.parked(); W.c.now = T0 + 5e3; W.resumed(); return `${waits}, ${W.byClock(() => W.deliver.withdrawOwed(old ? W.B : W.NEW, 'jobs', () => 'end'))} taken back`; };
  const lt = await late(), ltr = await late({ DEL: red(DL, 'late-by-its-id', ['lateOf(c).filter((e) => stillOf(c, e, cid)));\n  const noteLate', 'lateOf(c).filter(() => c === cid));\n  const noteLate']) }), lo = await late({}, true), lor = await late({ DEL: red(DL, 'late-by-the-id-of-now', ['new Set([...lateOf(cid), ...lateFor(cid)])', 'lateFor(cid)']) }, true);
  ok(tk === 'new 1, 1 taken back, none parked' && tkr === 'new 1, 0 taken back, new 1', '⑦ a message taken back by the id it was sent to ends the wake that has gone on (RED: it is not found)', { told: tk, red: tkr });
  ok(lt === 'none parked, 1 taken back' && ltr === 'none parked, 0 taken back' && lo === lt && lor === ltr, '⑦ …and a start that has not answered in its time is found under the id of now, and under the one it was sent to (RED, each: it hands over what was taken back)', { told: [lt, lo], red: [ltr, lor] });
}

console.log('⑧ the hand-over\'s marks');
{
  /** a prompt could not carry what waits: a hand-over stands ready for the end of that turn, and the id changes in it */
  const armed = async (o) => { const W = world(o), sid = W.open(W.B); W.file(W.B, 'word-one'); const a = W.deliver.armStashHandover(W.B, 'inline-cap'); W.c.now = T0 + 5e3; W.turnsInto(sid, W.NEW); await W.byClock(() => W.deliver.noteTurnEnd(W.sessions.get(sid))); await W.at(5 * MIN); return `${a} · ${W.frames.join(', ') || 'no frame'} · ${W.where()}`; };
  const ARMED = 'armedHandover.delete(cid); if (!armedHandover.has(to)) armedHandover.set(to, { ...a, namedAt: at }); return true;', a = await armed(), ar = await armed({ DEL: red(DL, 'armed-stays', [ARMED, 'return false;']) });
  ok(a === 'true · new word-one · nothing waits' && ar === 'true · no frame · new: word-one', '⑧ a hand-over that stands ready goes on with it (RED: at the turn\'s end nobody finds it, and the words wait for a prompt)', { told: a, red: ar });
  /** …also at a change back while the clock has gone back between the two, and the names are asked once more before that turn ends */
  const armedBack = async (o) => { const W = world(o), sid = W.open(W.B); W.c.now = T0 + 60 * MIN; W.turnsInto(sid, W.NEW); W.c.now = T0 + 10 * MIN; W.file(W.NEW, 'word-one'); W.deliver.armStashHandover(W.NEW, 'inline-cap'); W.c.now += MIN; W.turnsInto(sid, W.B); W.byClock(() => W.deliver.followNames()); await W.byClock(() => W.deliver.noteTurnEnd(W.sessions.get(sid))); await W.at(15 * MIN); return `${W.frames.join(', ') || 'no frame'} · ${W.where()}`; };
  const ab = await armedBack(), abr = await armedBack({ DEL: red(DL, 'armed-by-its-old-time', ['armedHandover.set(to, { ...a, namedAt: at });', 'armedHandover.set(to, a);']) });
  ok(ab === 'old word-one · nothing waits' && abr === 'no frame · old: word-one', '⑧ …and stays there (RED, by its first time alone: led on to the id that was just left)', { told: ab, red: abr });
  /** a hand-over passed by a word that an answer holds, and looks again in half a minute; the id changes, and that answer is lost */
  const looks = async (o, after = 0) => { const W = world(o), sid = W.open(W.B); W.file(W.B, 'word-one'); const release = W.held(W.B); W.c.now += 5; W.file(W.B, 'word-two'); W.deliver.armStashHandover(W.B, 'inline-cap'); await W.byClock(() => W.deliver.noteTurnEnd(W.sessions.get(sid))); W.c.now += 5e3; W.turnsInto(sid, W.NEW); if (after) await W.at(after); release(); await W.turn(); await W.at(5 * MIN); return `${W.frames.join(', ')} · ${W.where()}`; };
  const l = await looks(), lr = await looks({ hand: red(HO, 'marks-stay', ['went: (to) => marksGo(cid, to)', 'went: () => false']) });
  ok(l === 'old word-two, new word-one · nothing waits' && lr === 'old word-two · new: word-one', '⑧ what it looks again for goes on with it (RED: it looks under the earlier id, and never comes back)', { told: l, red: lr });
  const la = await looks({}, 2 * MIN), lar = await looks({ hand: red(HO, 'forgets-what-is-held', ['for (const e of set) if (heldBefore(e, w)) still.push(e);', '']) }, 2 * MIN);
  ok(la === l && lar === 'old word-two · new: word-one', '⑧ …also where a look finds the word still held under the earlier id (RED: that look forgets it)', { told: la, red: lar });
  /** …and where a newer word goes out under the new id while that one is still held under the earlier */
  const newer = async (o) => { const W = world(o), sid = W.open(W.B); W.file(W.B, 'word-one'); const release = W.held(W.B); W.c.now += 5; W.file(W.B, 'word-two'); W.deliver.armStashHandover(W.B, 'inline-cap'); await W.byClock(() => W.deliver.noteTurnEnd(W.sessions.get(sid))); W.c.now += 5e3; W.turnsInto(sid, W.NEW); W.file(W.NEW, 'word-three'); W.deliver.armStashHandover(W.NEW, 'inline-cap'); await W.byClock(() => W.deliver.noteTurnEnd(W.sessions.get(sid))); await W.at(2 * MIN); release(); await W.turn(); await W.at(6 * MIN); return `${W.frames.join(', ')} · ${W.where()}`; };
  const ne = await newer(), ner = await newer({ hand: red(HO, 'only-what-it-passed-by', ['if (!passed.includes(e) && (e.ho === id || !heldBefore(e, w))) set.delete(e);', 'if (!passed.includes(e)) set.delete(e);']) });
  ok(ne === 'old word-two, new word-three, new word-one · nothing waits' && ner === 'old word-two, new word-three · new: word-one', '⑧ …and where a newer word went out under the new id meanwhile (RED: that frame forgets the one it could not see)', { told: ne, red: ner });
  /** a hand-over is on its way when the id changes: it carries a word it had passed by before, and passes by one an answer still holds; its frame is handed back */
  const again = async (o) => { const W = world(o), sid = W.open(W.B); W.file(W.B, 'word-one'); const lost = W.held(W.B); W.c.now += 5; W.file(W.B, 'word-kept'); W.held(W.B); W.c.now += 5; W.file(W.B, 'word-two'); W.deliver.armStashHandover(W.B, 'inline-cap'); await W.byClock(() => W.deliver.noteTurnEnd(W.sessions.get(sid))); lost(); W.c.now += 5e3;
    const { p, land } = await W.inAir(() => W.byClock(() => W.view.handOver(sid))); W.c.now += 1e3; W.turnsInto(sid, W.NEW); W.c.now += 1e3; land({ ok: true, phase: 'written' }); const r = await p, n = W.byClock(() => W.view.restoreHandedOver(W.NEW, W.raw)); await W.turn(); await W.at(5 * MIN); return `${r.ok} ${n} · ${W.frames.join(', ')}`; };
  const ag = await again(), agr = [await again({ hand: red(HO, 'told-by-the-earlier-id', ['stillLeft(nowOf(cid, prep.at), prep.passed || [], id);', 'stillLeft(cid, prep.passed || [], id);']) }), await again({ hand: red(HO, 'held-by-itself', ['(e.ho === id || !heldBefore(e, w))', '!heldBefore(e, w)']) })];
  ok(ag === 'true 1 · old word-two, old word-one' && agr.every((x) => x === `${ag}, new word-one`), '⑧ …and a word it has carried is told, under whatever id it went out: handed back, it waits for a prompt (RED, asked of the earlier id, and with its own claim taken for somebody else\'s: it is posted again by itself, and paid)', { told: ag, red: agr });
  /** an ended conversation is resumed for what waits: the program goes on under another id while the hand-over's frame is on its way, or before it, when somebody has opened the old id again already */
  const resumedFor = async (o) => { const W = world(o); W.file(W.B, 'word-kept'); const lost = W.held(W.B); W.c.now += 5; W.file(W.B, 'word-one'); const claimed = W.byClock(() => W.view.claimForWake(W.B)), sid = W.open(W.B), { p, land } = await W.inAir(() => W.byClock(() => W.view.handOverWake(W.B, claimed, { reason: 'job-notification' })));
    W.c.now += 5e3; W.turnsInto(sid, W.NEW); land({ ok: true, phase: 'written' }); const r = await p; lost(); await W.turn(); await W.at(5 * MIN); return `${r.ok} · ${W.frames.join(', ')} · ${W.where()}`; };
  const rf = await resumedFor(), rfr = await resumedFor({ hand: red(HO, 'comes-back-to-the-old', ['|| nowOf(of, began);', '|| of;']) });
  ok(rf === 'true · old word-one, new word-kept · nothing waits' && rfr === 'true · old word-one · new: word-kept', '⑧ what the frame of a resumed conversation passed by is come back for under the id it has now (RED: nobody comes back for it)', { told: rf, red: rfr });
  const before = async (how, o) => { const W = world(o), words = how === 'words' || how === 'unread'; if (words) W.file(W.B, 'word-one'); else W.talk = W.B; const claimed = W.byClock(() => W.view.claimForWake(W.B, { bare: !words })), sid = W.open(W.B); W.c.now += 5e3; W.turnsInto(sid, W.NEW); if (how === 'talk' || how === 'late') W.talk = how === 'talk' ? W.NEW : 'nobody'; W.c.now += 1e3; W.open(W.B); if (how === 'late') W.file(W.NEW, 'word-late'); W.unread = how === 'unread';
    const r = await W.byClock(() => W.view.handOverWake(W.B, claimed, { reason: words ? 'job-notification' : 'peer-message', lead: 'word-lead', ...(how === 'unread' ? { sessionId: sid } : {}) })); return `${r.code || r.ok} · ${W.frames.join(', ') || 'no frame'} · ${W.where()}`; };
  const HOW = ['words', 'talk', 'late'], bf = []; for (const h of HOW) bf.push(await before(h));
  const bfr = [await before('words', { hand: red(HO, 'posts-to-the-old', ['const to = here(), starts', 'const to = of, starts']) }), await before('talk', { hand: red(HO, 'asks-the-old', ['groupsWaitingFor(here()) === 0', 'groupsWaitingFor(cid) === 0']) }), await before('late', { hand: red(HO, 'claims-of-the-old', ['of = here(); began = stampOf(of);', 'began = stampOf(of);']) })];
  ok(bf.join(' | ') === 'true · new word-one · nothing waits | true · new word-lead · nothing waits | true · new word-late · nothing waits', '⑧ …and a frame that leaves after the change goes to the one that was resumed: with the words claimed for it, for its message groups, and with what came for it meanwhile', bf);
  const bu = [await before('unread'), await before('still')], bur = [await before('unread', { hand: red(HO, 'asks-the-list-alone', ['(sessionId && activeSessions && addressableId(activeSessions.get(String(sessionId)))) || nowOf(of, began)', 'nowOf(of, began)']) }), await before('still', { hand: red(HO, 'nothing-waits-there', ['of !== cid && groupsWaitingFor(cid) > 0', 'false']) })];
  ok(bu.join(' | ') === 'true · new word-one · nothing waits | waits_under_earlier_id · no frame · nothing waits', '⑧ …also where the list of changed ids cannot be read by then: the session that was resumed says what it is called; and where its message group still knows it by the earlier id, that is said', bu);
  ok(bur.join(' | ') === 'true · old word-one · nothing waits | nothing_waiting · no frame · nothing waits', '⑧ RED, by the list alone: the words go to whoever has the old id; and «nothing waits», said of a message that does', bur);
  ok(bfr.join(' | ') === 'true · old word-one · nothing waits | nothing_waiting · no frame · nothing waits | nothing_waiting · no frame · new: word-late', '⑧ RED, each by the earlier id: the words go to whoever has it now; its groups wait unread; what came for it waits for a prompt', bfr);
}

console.log('⑨ whoever filed it');
{
  /** a producer takes back what it filed, and reads whether it still waits, by the id it filed it under; then the watch of waiting group messages, whose list names one conversation by both ids */
  const filed = async (o) => { const W = world(o); W.file(W.B, 'word-run', { ref: 'p-1' }); W.file(W.B, 'word-one'); W.c.now = T0 + 10 * MIN; W.resumed(); W.deliver.flush(); const kept = W.deliver.stashOnDisk(W.B, 'p-1'), look = W.deliver.stashPeek(W.B, { filed: true }).filter((e) => e.ref === 'p-1').length, mine = W.deliver.stashEntries(W.B, { filed: true }).filter((e) => e.ref === 'p-1'); W.deliver.drainStash(W.B, new Set(mine)); W.deliver.flush(); return `${look} ${kept} ${W.deliver.stashOnDisk(W.B, 'p-1')} ${W.where()}`; };
  const g = await filed(), r = await filed({ DEL: red(DL, 'nobody-finds-it', ['const id = String(cid); return [...(stash[id] || []), ', 'const id = String(cid); return [...(stash[id] || [])]; return [']) }), rd = await filed({ DEL: red(DL, 'not-seen-on-disk', ['for (const id of e.filedFor && e.filedFor !== c ? [c, e.filedFor] : [c])', 'for (const id of [c])']) });
  ok(g === '1 true false new: word-one' && r === '0 true true new: word-run word-one' && rd === '1 false false new: word-one', '⑨ it is found, seen on disk and taken back by the id it was filed under (RED, the queue: read as handed over, and never taken back; RED, the file: read as never written)', { told: g, red: r, disk: rd });
  const watch = async (mod, unread) => { const W = world(); W.c.now = T0 + 10 * MIN; W.resumed(); const reader = W.open(cidOf()); Object.assign(W.sessions.get(reader), { _isStreaming: true, name: 'reader' }); W.unread = unread; W.c.now = T0 + 300 * MIN;
    const w = mod.create({ activeSessions: W.sessions, getDeliver: () => W.deliver, getGroups: () => ({ endedOf: () => false, readWaiting: async (id) => ({ reads: 1, groups: id === W.sessions.get(reader).backendSessionId ? [{ oldest: T0, n: 3, senders: { [W.B]: { oldest: T0, n: 1 }, [W.NEW]: { oldest: T0 + 20 * MIN, n: 2 } } }] : [] }) }), getUserTodos: () => null, sessionKeyOf: (_s, id) => id, now: () => W.c.now, log() { } });
    const x = await W.byClock(() => w.sweep()); return `${x.senders} told, ${W.deliver.stashCount(W.B)} old, ${W.deliver.stashCount(W.NEW)} new`; };
  const w = await watch(WATCH, false), wu = await watch(WATCH, true), wr = await watch(red(WW, 'by-the-name-of-then', ['const id = named[i].id, list', 'const id = x.sender, list']), false);
  ok(w === '1 told, 0 old, 1 new' && wu === '0 told, 0 old, 0 new' && wr === '2 told, 1 old, 1 new', '⑨ one whose messages wait to be read is told so once, under the id it has now, and not while nobody can say which that is (RED: a line under each id)', { told: w, unread: wu, red: wr });
}

console.log('⑩ the rule, and the wiring');
{
  const S = RULE.standsSince, id = `rt-${(T0 + 7).toString(36)}-ab-1`;
  ok([S(null), S({ ts: 5, filedAt: 9, namedAt: 12 }), S({ ts: 5, filedAt: 9 }), S({ ts: T0 + 9, firstAt: T0 + 30, id }), S({ sid: `p-${id}`, ts: T0 + 90 }), S({ ts: 'soon' })].join() === `0,12,9,${T0 + 7},${T0 + 7},0`, '⑩ a thing stands there since its last move, else since it was filed; one of an earlier version by the earliest time it says itself', [S({ ts: T0 + 9, firstAt: T0 + 30, id })]);
  const H = RULE.heldFor('a', { filedAt: 5 }), whose = (l) => { const x = H.whose(l); return x ? `${x.id}@${x.at}` : 'nobody can say'; };
  ok(JSON.stringify(H.asks) === '[{"id":"a","at":5,"kept":true}]' && [whose([{ id: 'b', at: 8 }]), whose([{ id: 'a', at: 5, maybe: ['a', 'b'] }]), whose([{ id: 'a', at: 5, maybe: ['a'] }])].join(' · ') === 'b@8 · nobody can say · a@5' && JSON.stringify(RULE.heldFor('a', {}).asks) === `[{"id":"a","at":${Number.MAX_SAFE_INTEGER},"kept":true,"upTo":true}]`, '⑩ the one rule: whose it is by that time, shown; with no time at all, only where that id never changed', { asks: H.asks });
  const has = (f, line) => text(f).split(line).length === 2, wired = [has('src/server/mounts-plugins-wiring.js', "if (deliver && typeof deliver.setNames === 'function') deliver.setNames(openedNamesNow);"), has(TW, "waiting: (change) => require('./conversation-ops.js').callOp('waitingFollow', change),"), has(TW, '${jobWords(j)}${waitWords(waits())}`; });'), has('src/server/groups-engine.js', 'goes: (to, e) => { const g = getGroup(e.meta && e.meta.gid); return !!(g && G.memberOf(g, to)); }'),
    has('src/server/delivery-wake.js', 'sessionId: r.sessionId, ...(inbox.remote ?'), has('src/server/apps-engine.js', 'deliver.stashEntries(p.by.conversation, { filed: true })'), has('src/server/channels-outbound.js', 'deliver.stashPeek(toldAt(q), { filed: true })')];
  ok(wired.every(Boolean), '⑩ (by the text) the hub hands the deliverer the one reader of the changed ids, the hook of an id change asks it, also at the lift of the Task Groups\' list, a group\'s wake follows its member, a start names the session it resumed to the hand-over, and the two who look back at what they filed look by the id they filed it under', wired);
}
report();
