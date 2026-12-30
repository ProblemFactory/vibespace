#!/usr/bin/env node
// A CONVERSATION'S MESSAGE GROUPS GO ON WITH IT (row B-3a0a, 主开发 r16993 / r17016, lane bl-tests-a; ⑦: row B-f2a0, r17367). A conversation that a resume brings back under another id was in
// none of its message groups: it heard no report, its own post was refused as not a member's, and a message that named it with a wake went to the id it had,
// where it could start the old conversation again.
//   ① what a person meets after such a change, over the real store, the real groups' engine and the real delivery: it hears, it posts, and nothing is owed to
//     the id it had
//   ② what stays: a fork, an original that runs on, a new id somebody holds; and a fork that has not sent its first message is no living original
//   ③ what goes: the row with its mode and its place, who made and who invited, the direct group, an archived group, an awaited answer, the pace; no line is
//     written, nobody is woken, nothing is billed; its own old messages are no news to it, and it can take one back
//   ④ both ids in one group: one row, each message reported once
//   ⑤ which process speaks: the old id is opened again while an answer of the first process is still out
//   ⑥ a second change, a change back, and many
//   ⑦ a file that could not be read at the change: the row goes on when it reads, by the verdict of the change, whoever opened either id since
//   ⑧ a change while a message is being written; a wake that waited for the old id, and what becomes of that promise
//   ⑨ the lines that join the parts
// Run: node scripts/test-groups-follow-conversation.mjs   (in-process: a scratch data folder a scene, no network, no program started)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { sweepLanding, spellWatch, closingLog } from './lib/park-landing.mjs';   // 主开发 r10825: whoever moves the delivery's clock by hand waits for its park's landing through the one helper

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), at = (f) => path.join(ROOT, f), text = (f) => fs.readFileSync(at(f), 'utf8');
const { ok, report } = checker({ log: closingLog }), WD = armWatchdog({ capMs: 60e3 }), part = (t) => { console.log(t); WD.section(t.slice(0, 1)); };
const GE = 'src/server/groups-engine.js', PG = 'src/channel-groups.js', TW = 'src/server/task-groups-wiring.js', CF = 'src/copied-from.js';
const { createChannelStore } = require(at('src/channel-store.js')), DELIVER = require(at('src/server/conversation-deliver.js'));
const base = scratch('groups-follow-conversation'); fs.rmSync(base, { recursive: true, force: true }); fs.mkdirSync(base, { recursive: true }); process.on('exit', () => { try { fs.rmSync(base, { recursive: true, force: true }); } catch { } });

// a RED copy: the named file with its lines cut; one of the pure rules or of the verdict is loaded under a fresh copy of the file that asks it
const MC = mutantCopies('groups-follow-conversation', ROOT);
const cut = (f, tag, ...pairs) => MC.load(f, pairs.reduce((t, [a, b]) => anchored(t, a, b, tag), text(f)), tag);
const under = (f, own, load) => { const was = [f, load].map((x) => [at(x), require.cache[at(x)]]); try { require.cache[at(f)] = { id: at(f), filename: at(f), loaded: true, exports: own, children: [], paths: [] }; delete require.cache[at(load)]; return require(at(load)); } finally { for (const [k, m] of was) if (m) require.cache[k] = m; else delete require.cache[k]; } };

// …and the verdict, which the hook asks for at the change itself, not as it is loaded: the hook's copy asks the verdict's copy
const hookAsks = (tag, ...pairs) => cut(TW, `${tag}-hook`, ["require('../copied-from.js').followVerdict(", `require(${JSON.stringify(MC.write(CF, pairs.reduce((t, [a, b]) => anchored(t, a, b, tag), text(CF)), tag))}).followVerdict(`]);

const A = 'aaaaaaaa-1111-4000-8000-000000000001', B = 'bbbbbbbb-2222-4000-8000-000000000002', C = 'cccccccc-3333-4000-8000-000000000003';   // A goes on as B; C is another conversation, which stays
const N = 'dddddddd-4444-4000-8000-000000000004', idOf = (i) => `eeeeeeee-5555-4000-8000-0000000000${String(i).padStart(2, '0')}`;
const T0 = Date.now() - 3600e3;

/** the delivery's place where a leg says what the delivery answers, and when: what it was handed (`sent`), its answer (`says`) and the engine's own ears (`on`) */
const ladder = () => {
  const on = {}, sent = [], l = { on, sent, says: { ok: true, lane: 'socket' }, emitPeerCard() { }, queuedEntries: () => [], owedEntries: () => [], flush() { }, endedEntries: () => [],
    deliverToConversation: async (cid, words, o) => { sent.push({ to: cid, words, mark: o.wakeMark }); return l.says; } };
  for (const k of ['Carried', 'HandedBack', 'QueuedTaken', 'QueuedDropped', 'TurnStarted', 'QueuedFileState']) l[`on${k}`] = (f) => { on[k] = f; };
  return l;
};
/** a clock the leg moves by hand, for the delivery's waiting wakes: `to(ms, w)` goes on by `ms` and runs what is due then, until nothing is due and the delivery says that no attempt is out any more (one on its way is out of `parked` already) */
const hands = () => {
  let t = Date.now(), n = 0; const due = new Map();
  return { now: () => t, setTimeout: (fn, ms) => { due.set(++n, [t + ms, fn]); return n; }, clearTimeout: (id) => { due.delete(id); },
    to: async (ms, w) => { t += ms; for (let more = true; more;) { for (const [id, [when, fn]] of [...due]) if (when <= t) { due.delete(id); fn(); } await w.landed(); await new Promise((r) => setImmediate(r)); more = w.deliver.retryInFlightCount() > 0 || [...due.values()].some(([when]) => when <= t); } await w.settled(); } };
};
/** an instance: the real store and the real engine over one data folder, and the real delivery unless a leg brings its own. Whoever runs is in `runs`; a post to one
 *  that runs is written down (`posts`), and what is owed to one that does not is read from the delivery (`owed`): the hub's line of resumes would start it */
function world(tag, { ge = require(at(GE)), deliver: own = null, dir = null, held = false, clock = null } = {}) {
  const dataDir = dir || path.join(base, tag); fs.mkdirSync(dataDir, { recursive: true });
  const store = createChannelStore({ dir: path.join(dataDir, 'channels'), ...(held ? { heldRetry: { firstMs: 5, maxMs: 10 }, log: { info() { }, log() { }, warn() { } } } : {}) }), runs = new Map(), posts = [], billed = [], cards = [], logs = [], journal = [], spellOpen = spellWatch(logs);
  const run = (cid, name, more = {}) => runs.set(`w-${name}`, { backend: 'claude', backendSessionId: cid, claudeSessionId: cid, name, mode: 'chat', ...more });
  run(A, 'alpha'); run(C, 'gamma'); const out = { gate: null };
  const deliver = own || DELIVER.create({
    dataDir, retryClock: clock, log: (...a) => logs.push(a.join(' ')), activeSessions: runs, serverSetting: () => undefined, emitPeerCard: (cid, card) => { cards.push({ ...card, member: cid }); }, noteSpend() { }, releaseSpend() { },
    peerMsg: { findPeer: (cid) => ([...runs.values()].some((s) => s.claudeSessionId === cid) ? { name: cid, socketPath: '/dev/null' } : null), postToPeer: async (peer, words) => { posts.push({ to: peer.name, words }); await out.gate; return { ok: true }; }, postChannelEvent: async () => ({ ok: false }) },
    authorizeSpend: (q) => { billed.push(q.cid); return { ok: true, identity: { key: 'slot-1' } }; },
  });
  let t = T0; const ids = require(at('src/server/id-changes-store.js')).create({ dataDir, log() { } });   // row B-f2a0: the list of the changed ids, as the hub has it
  const roster = () => [...runs.values()].filter((s) => !s._forkRequested).map((s) => ({ cid: s.backendSessionId, name: s.name, groups: ['tg1'], reachability: null }));
  const eng = ge.create({ store, deliver, idChanges: ids, broadcast() { }, now: () => (t += 1000), roster, log: { info() { }, warn: (l) => { journal.push(String(l)); }, log() { } } });
  const rows = (gid) => (store.groups.live().groups[gid] || { members: [] }).members;
  return { eng, store, deliver, ids, runs, posts, billed, cards, journal, run, out, dataDir, rows, row: (gid, cid) => rows(gid).find((m) => m.member === cid) || null,
    members: (gid) => rows(gid).map((m) => ({ [A]: 'A', [B]: 'B', [C]: 'C', [N]: 'N' }[m.member] || m.member)).join(' '),
    heard: (cid) => eng.reportsForTurn(cid).text, owed: (cid) => deliver.endedEntries(cid).length, parked: (cid) => deliver.owedEntries(cid, 'groups').length, read: async (gid) => (await eng.readPage({ by: C, group: gid })).records,
    turn: async (cid) => { const r = eng.reportsForTurn(cid); await eng.commitReports(cid, r.marks); return r.text; },
    logs: () => { const out = []; const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (/\.(nd)?jsonl?$/.test(e.name) && !/^(groups|wake-pace|dispatch-ledger|index|poll-stamps|adapters)\./.test(e.name) && !/audit/.test(f)) out.push(fs.readFileSync(f, 'utf8')); } }; walk(path.join(dataDir, 'channels')); return out.join('\n'); },
    settled: () => store.groups.update(() => store.groups.unchanged), landed: () => sweepLanding(deliver, path.join(dataDir, 'msg-retry.json'), spellOpen, { what: 'the clock' }),
    close: () => { try { deliver.flush(); } catch { } store.close(); ids.stop(); require(at('src/store-writer.js')).storeWriter().flushSync([path.join(dataDir, 'id-changes.json')]); } };
}
/** the change as the hub hears it: the session has its new id already, then THE ONE hook is told. `said` goes on growing: a held file is judged again later */
const change = (w, { copy = true, WIRE = require(at(TW)), from = A, to = B, grants = { followIds: () => ({ ok: true, moved: [] }) } } = {}) => {
  const session = [...w.runs.values()].find((s) => s.claudeSessionId === from && !s._forkRequested), said = []; Object.assign(session, { backendSessionId: to, claudeSessionId: to });
  WIRE.followIdChange({ session, oldId: from, newId: to, copy }, { activeSessions: w.runs, changes: w.ids, keyOf: (_s, id) => `claude:${id}`, log: (l) => said.push(l), grants,
    messageGroups: w.eng.conversationMoved ? (a, b) => w.eng.conversationMoved(a, b) : null });
  return said;
};
const group = async (w, members = [C]) => { const g = await w.eng.create({ by: A, name: 'one group', members, quiet: true }); return g.ok ? g.group.id : `not made: ${g.code}`; };
const say = (w, gid, from, words, more = {}) => w.eng.post({ group: gid, from, text: words, ...more });
/** what a leg waits for: a fact, not a time */
const comes = async (fact) => { for (const end = Date.now() + 5000; !fact() && Date.now() < end;) await new Promise((r) => setTimeout(r, 5)); };
const nameOf = (id) => ({ [A]: 'A', [B]: 'B', [C]: 'C', [N]: 'N' }[id] || id);
/** the pace's answer to a wake that a leg holds back */
const slow = () => ({ reason: 'one a minute', rule: 'floor', why: 'the leg holds it back', retryInMs: 60e3 });

part('① what a person meets');
{
  const w = world('met'), gid = await group(w);
  const before = await say(w, gid, C, 'a first message'), heardBefore = w.heard(A);
  ok(before.ok === true && heardBefore.includes('a first message') && w.heard(B) === '', 'before the change: the conversation hears its group under the id it has', { gid, before: before.code, heardBefore });
  const said = change(w), quiet = await say(w, gid, C, 'a second message');
  ok(quiet.ok === true && w.heard(B).includes('a second message'), 'after the change: a message to the group is in the report of its next turn', { heard: w.heard(B), said });
  const own = await say(w, gid, B, 'its own answer');
  ok(own.ok === true, 'its own post is taken: it is a member', { code: own.code, error: own.error });
  const named = await say(w, gid, C, '@alpha come, please');
  ok(named.ok === true && w.owed(A) === 0 && w.posts.some((p) => p.to === B && p.words.includes('come, please')), 'a message that names it wakes the conversation that runs, and nothing is owed to the id it had (the line of resumes would start the old one)', { code: named.code, owedToTheOld: w.owed(A), posts: w.posts.map((p) => p.to) });
  w.close();
}

part('② what stays');
{
  const scene = async (tag, before, { copy = true, WIRE } = {}) => { const w = world(tag), gid = await group(w); before(w); const said = change(w, { copy, WIRE }); await w.settled(); const r = `${w.members(gid)}: ${(/nothing moved: (.*)/.exec(said[0]) || [])[1] || (/[0-9]+ message groups?/.exec(said[0]) || [])[0] || said[0]}`; w.close(); return r; };
  const beside = (w) => w.run(A, 'original'), holds = (w) => w.run(B, 'other'), waits = (w) => w.run(A, 'fork', { _forkRequested: true, _forkSourceId: A, forkedFrom: [] });
  const fork = await scene('fork', () => { }, { copy: false }), copy = await scene('copy', () => { });
  ok(fork === 'A C: a fork is a new conversation' && copy === 'B C: 1 message group', 'a fork is a new conversation: it is in no group by that (the control: the same change, said to be a copy, moves the row and the journal counts it)', { fork, copy });
  const lives = await scene('original-lives', beside), held = await scene('new-id-held', holds);
  ok(lives === 'A C: the original still runs on this hub' && held === 'A C: another live conversation holds its new id', 'an original that runs on here keeps its place, and so it is where another live conversation holds the new id', { lives, held });
  const loose = (tag) => cut(TW, tag, ["activeSessions, { waits: require('../claude-lock-capture.js').liveForkPending });", 'activeSessions, { waits: () => true });']);
  const livesRed = await scene('red-original-lives', beside, { WIRE: loose('red-original-lives') }), heldRed = await scene('red-new-id-held', holds, { WIRE: loose('red-new-id-held') });
  ok(livesRed === 'B C: 1 message group' && heldRed === 'B C: 1 message group', 'RED (a verdict that looks at nobody): the running original loses its groups to its copy', { livesRed, heldRed });
  const waiting = await scene('fork-waits', waits), old = hookAsks('red-fork-waits', ['s && s !== session && !waits(s)', 's && s !== session']), waitingRed = await scene('red-fork-waits', waits, { WIRE: old });
  ok(waiting === 'B C: 1 message group', 'a fork that has not sent its first message shows its source\'s id and is no living original: beside it a real copy takes its groups along', waiting);
  ok(waitingRed === 'A C: the original still runs on this hub', 'RED (the verdict that counts it as the original): the copy is in no group', waitingRed);
  // the same verdict moves the grants: what a list gives goes to the conversation that goes on and to nobody else, and whoever a list leaves out stays out, a fork that waits too
  const GM = require(at('src/grant-model.js')), CD = require(at('src/server/connection-door.js')), [given, but] = ['cn-0000000000a1', 'cn-0000000000a2'], who = [{ kind: 'conversation', key: A }];
  const GS = 'src/server/grants-store.js', rights = (tag, WIRE) => {
    const w = world(tag), g = require(at(GS)).create({ dataDir: w.dataDir, idChanges: w.ids }), facts = CD.create({ activeSessions: w.runs, getStore: () => null, getGrants: () => null });
    const set = g.setMany([{ door: 'connection', resource: given, to: who, except: [] }, { door: 'connection', resource: but, to: [{ kind: 'everyone' }], except: who }], 'user');
    const may = (id) => [given, but].map((r) => (GM.admits(g.rowsFor('connection', r), facts.factsOf(w.runs.get(id), id)).ok ? 'in' : 'out')).join('/');
    waits(w); const before = [may('w-alpha'), may('w-fork'), may('w-gamma')].join(' '); change(w, { WIRE, grants: g });
    const after = [may('w-alpha'), may('w-fork'), may('w-gamma')].join(' '); w.run(A, 'reopened'); const again = may('w-reopened'); w.close(); return { set: set.ok, before, after, again };
  };
  const kept = rights('rights'), keptRed = rights('red-rights', cut(TW, 'red-rights', ["const forkWaits = v.go && !!require('../claude-lock-capture.js').forkWaitingOn(activeSessions, e.oldId);", 'const forkWaits = false;']));
  ok(kept.set === true && kept.before === 'in/out out/out out/in' && kept.after === kept.before && kept.again === 'out/out', 'the grants before and after the change: given by name, it has it under its new id; left out by name, it stays out and so does the fork that waits; the old id, opened again, holds nothing', kept);
  ok(keptRed.after === 'in/out out/in out/in', 'RED (a move that asks for no waiting fork): the fork comes in where its source is left out', keptRed);
}

part('③ what goes');
{
  const scene = async (tag, ge) => {
    const w = world(tag, { ge }), gid = await group(w); w.run(N, 'delta');
    await w.eng.invite({ by: A, group: gid, members: [N], quiet: true });
    const old = await w.eng.create({ by: C, name: 'archived', members: [A], quiet: true }), oldId = old.group.id; await w.eng.archive({ by: C, group: oldId });
    await say(w, gid, C, 'heard long ago'); await w.turn(A);
    await w.eng.setNotify({ by: A, group: gid, notify: 'mention' });
    const pair = await w.eng.sendToAgent({ from: A, to: C, text: 'its own words, unread by gamma' });
    const asked = await say(w, gid, A, 'its own question', { awaitReply: true });
    await say(w, gid, C, 'not for anybody'); await say(w, gid, C, '@alpha for it, before the change', { mayWake: w.eng.pacerFor(C) });   // a mention: a wake, which the running conversation takes at once
    await w.settled();
    const g = () => w.store.groups.live().groups[gid], pace = () => Object.entries(w.store.pace.live().pairs).map(([k, v]) => [k.split('|').map((x) => ({ [A]: 'A', [B]: 'B', [C]: 'C' }[x] || x)).join('→'), v]);
    const was = { row: JSON.stringify(w.row(gid, A)), pace: JSON.stringify(pace()), logs: w.logs(), posts: w.posts.length, billed: w.billed.length, lastAt: g().lastAt };
    const said = change(w); await w.settled();
    return { w, gid, oldId, pid: pair.group.id, was, said, g, pace, awaitId: asked.message.vendorId, ownPair: pair.message };
  };
  const s = await scene('all'), { w, gid, pid, was, g } = s;
  const row = { ...w.row(gid, B) }, names = { was: row.was, wasAt: row.wasAt }; delete row.was; delete row.wasAt;
  ok(JSON.stringify({ ...row, member: A }) === was.row && row.notify === 'mention' && JSON.stringify(names) === JSON.stringify({ was: [A], wasAt: [was.lastAt] }), 'the row goes with all it holds, its mode and its place in the reports with it, and keeps the id it had with the last place of the group at which that id meant it', { row, was: was.row, names });
  ok(g().createdBy === B && w.row(gid, N).invitedBy === B && g().awaits[s.awaitId].by === B && w.members(s.oldId) === 'C B' && /, 3 message groups$/.test(s.said[0]), 'who made the group, who invited, who waits for an answer, an archived group\'s row: all name it as it is called now, and the one journal line counts its groups', { by: g().createdBy, awaits: g().awaits, archived: w.members(s.oldId), said: s.said });
  const pair = w.eng.findPair(B, C);
  ok(!!pair && pair.id === pid && w.eng.findPair(A, C) === null, 'the direct group of the two is the same one', { pair: pair && pair.id, pid });
  ok(was.logs.includes('its own question') && w.logs() === was.logs && w.posts.length === was.posts && w.billed.length === was.billed && w.owed(A) === 0 && w.owed(B) === 0, 'no line is written, nobody is woken, nothing is billed or owed', { posts: w.posts.length - was.posts, billed: w.billed.length - was.billed });
  ok(was.pace.includes('"C→A"') && JSON.stringify(s.pace()) === was.pace.replaceAll('A', 'B'), 'the pace\'s times go with it: whoever woke it a moment ago waits as long as before', { was: was.pace, now: s.pace() });
  const mode = w.heard(B); await w.eng.setNotify({ by: B, group: gid, notify: 'next-turn' }); await w.eng.setNotify({ by: B, group: pid, notify: 'next-turn' });
  await say(w, gid, C, 'after the change'); const heard = w.heard(B), other = (await w.read(gid));
  ok(mode === '' && heard.includes('after the change') && !heard.includes('its own') && !heard.includes('heard long ago'), 'its next report hands over what is new alone: nothing it was handed before, and none of its own words', { mode, heard });
  ok(other.some((r) => r.text === 'its own question' && r.author.id === B) && !other.some((r) => r.author.id === A), 'and to the others its earlier messages are its own as before: the same member wrote them', other.map((r) => `${r.author.id} ${r.text}`));
  const back = await w.eng.takeBack({ by: B, to: pid });
  ok(back.ok === true && back.messages.length === 1 && back.messages[0].of.every((x) => x.state === 'taken-back') && !w.heard(C).includes('unread by gamma'), 'it can take back what it said under the id it had, while nobody has read it', back);
  w.close();
  const plain = await scene('red-own-news', cut(GE, 'red-own-news', ['    return G.recordsNow(g, out);   // B-3a0a', '    return out;   // B-3a0a'], ['ids, list: G.recordsNow(g, RC.foldClears(e.recs, g && g.cleared)) };', 'ids, list: RC.foldClears(e.recs, g && g.cleared) };']));
  await plain.w.eng.setNotify({ by: B, group: plain.gid, notify: 'next-turn' }); await say(plain.w, plain.gid, C, 'after the change'); await plain.w.eng.setNotify({ by: B, group: plain.pid, notify: 'next-turn' });
  ok(plain.w.heard(B).includes('its own words'), 'RED (the records read with the ids that stand in them): its own words come to it as another\'s', plain.w.heard(B)); plain.w.close();
  const floor = await scene('red-pace', cut(GE, 'red-pace', ['if (next) store.pace.set(next);', '']));
  ok(JSON.stringify(floor.pace()) === floor.was.pace, 'RED (the pace left where it was): its times stand under an id nobody wakes any more', floor.pace()); floor.w.close();
}

{
  // a message that was taken back before the change stays taken back, and who took it back is named as it is called now
  const taken = async (tag, ge) => {
    const w = world(tag, { ge }), gid = await group(w), m = await say(w, gid, C, 'never mind'), own = await say(w, gid, A, 'its own slip'), by = async (from, id) => (await w.eng.takeBack({ by: from, to: gid, ids: [id] })).messages[0].of.map((x) => x.state).join(' ');
    const states = `${await by(C, m.message.vendorId)}, ${await by(A, own.message.vendorId)}`; change(w); await w.settled(); await say(w, gid, C, 'a word that stands'); const heard = w.heard(B), marks = w.store.groups.live().groups[gid].takenBack;
    const o = `${states}; ${heard.includes('a word that stands') ? 'hears the other' : 'hears nothing'}${heard.includes('never mind') ? ' and what was taken back' : ''}; its own by ${nameOf(marks[own.message.vendorId].by)}`; w.close(); return o;
  };
  const back = await taken('taken-back'), backRed = await taken('red-taken-back', under(PG, cut(PG, 'red-taken-back', ['if (t && t.of && Object.prototype.hasOwnProperty.call(t.of, from)) {', 'if (!t) {']), GE)), byRed = await taken('red-taken-by', under(PG, cut(PG, 'red-taken-by', ["    put(t, 'by');\n", '']), GE));
  ok(back === 'taken-back, taken-back; hears the other; its own by B', 'a message its sender took back before the change is not handed over after it, and what the conversation itself took back stays its own', back);
  ok(backRed === 'taken-back, taken-back; hears the other and what was taken back; its own by B' && byRed.endsWith('its own by A'), 'RED (the marks left under the old id: the words that were taken back come with the next report; who took back: an id nobody has)', { backRed, byRed });
  // it may clear its own earlier words, and whoever opened its old id again may not: the real rule is asked, by the id the writer has now
  const RC = require(at('src/record-clear.js')), cleared = async (tag, ge) => {
    const w = world(tag, { ge }), gid = await group(w), one = await say(w, gid, A, 'the first line'), two = await say(w, gid, A, 'the second line'); change(w); await w.settled(); w.run(A, 'reopened');
    const ask = async (id, m) => { const r = await w.eng.clearMessages({ group: gid, ids: [m.message.vendorId], by: id, allow: (record) => RC.clearVerdict({ kind: 'group-message', caller: { role: 'agent', keys: [`claude:${id}`], conversationId: id }, record }) }); return r.cleared.length ? 'cleared' : r.refused.map((x) => x.code).join(' ') || r.code; };
    const o = `it: ${await ask(B, one)}; the old id opened again: ${await ask(A, two)}`; w.close(); return o;
  };
  const clear = await cleared('cleared'), clearRed = await cleared('red-cleared', cut(GE, 'red-cleared', ['const [rec] = G.recordsNow(g, [found.get(vid)]);', 'const rec = found.get(vid);']));
  ok(clear === 'it: cleared; the old id opened again: not_yours' && clearRed === 'it: not_yours; the old id opened again: cleared', 'who may clear a line is asked by the id its writer has now (RED: it may not clear its own, and whoever opened the old id again may)', { clear, clearRed });
  // the pace of a wake that waits: whoever asked for it goes on under another id, has woken the same one a moment ago elsewhere, and may not wake it twice in the pace's one stretch
  const paced = async (tag, ge) => {
    const clock = hands(), w = world(tag, { ge, clock }), one = await group(w), two = await group(w); await say(w, one, A, '@gamma held back', { mayWake: slow }); change(w); await w.settled();
    await say(w, two, B, '@gamma at once', { mayWake: w.eng.pacerFor(B) }); const first = w.posts.length; await clock.to(61e3, w); const o = `${first} sent, then ${w.posts.length}; ${w.parked(C)} waits; stamped by ${[...new Set(Object.keys(w.store.pace.live().pairs).map((k) => nameOf(k.split('|')[0])))].join(' ')}`; w.close(); return o;
  };
  const pace = await paced('paced-sender'), paceRed = await paced('red-paced-sender', cut(GE, 'red-paced-sender', ['pacerFor(e && e.meta ? nowOf(e.meta.gid, sender, e.meta.at) : sender)', 'pacerFor(sender)']));
  ok(pace === '1 sent, then 1; 1 waits; stamped by B' && paceRed === '1 sent, then 2; 0 waits; stamped by B A', 'a wake it asked for before the change waits by the pace of the id it has now, as its times moved there (RED: judged by an empty list, two paid turns inside one stretch)', { pace, paceRed });
}

part('④ both ids in one group');
{
  /** `m1` was handed to the old id; `m2` to nobody; the new id came in, `m3` was handed to it (or not: `fresh`; or to both: `both`); then the change, then `m4` */
  const scene = async (tag, { ge, fresh = false, both = false } = {}) => {
    const w = world(tag, { ge }), gid = await group(w); w.run(B, 'beta');
    await say(w, gid, C, 'm1'); await w.turn(A); if (!both) await say(w, gid, C, 'm2');
    await w.eng.invite({ by: C, group: gid, members: [B], quiet: true });
    const direct = await w.eng.sendToAgent({ from: A, to: B, text: 'to the other one' });
    await say(w, gid, C, 'm3'); if (!fresh) await w.turn(B); if (both) await w.turn(A); await w.eng.setNotify({ by: B, group: gid, notify: 'always' });
    w.runs.delete('w-beta'); const said = change(w); await w.settled();
    const mode = w.row(gid, B).notify, drawn = w.eng.get(gid), of = async (t) => { const r = (await w.read(gid)).find((x) => x.text === t); return r ? require(at(PG)).deliveryOf(drawn, r).map((d) => d.state).join(' ') : null; };
    const states = both ? null : (await Promise.all(['m1', 'm2', 'm3'].map(of))).join(', ');
    await w.eng.setNotify({ by: B, group: gid, notify: 'next-turn' }); await say(w, gid, C, 'm4'); const first = await w.turn(B), then = await w.turn(B), hears = (t) => ['m1', 'm2', 'm3', 'm4'].filter((x) => t.includes(x)).join(' ');
    const r = { members: w.members(gid), mode, states, first: hears(first), then: hears(then), direct: w.store.groups.live().groups[direct.group.id].archivedAt ? 'archived' : 'open', said: said[0], text: first }; w.close(); return r;
  };
  const one = await scene('two-rows'), fresh = await scene('two-rows-fresh', { fresh: true }), both = await scene('two-rows-both', { both: true });
  ok(one.members === 'C B' && one.mode === 'always' && one.direct === 'archived', 'one row, the new id\'s, with the mode it chose; the direct group of the two is archived (its log stays)', one);
  ok(one.first === 'm2 m4' && one.then === '' && one.states === 'handed, waiting, handed', 'what lies between the two places is reported once: the one message neither was handed, never one of them again; and the page says of each what is so', one);
  ok(fresh.first === 'm2 m3 m4' && fresh.then === '' && both.first === 'm4' && both.then === '', 'the same where the new one was handed nothing yet (all of it, once), and where both were handed the same (nothing again)', { fresh, both });
  const placed = under(PG, cut(PG, 'red-own-place', ['row.reportedUpTo = upTo;', 'row.reportedUpTo = Math.max(upTo, ...had.map((x) => x[1]));']), GE), twice = under(PG, cut(PG, 'red-twice', ['if (had.length) row.had = had; else delete row.had;', '']), GE);
  const dropped = await scene('red-own-place', { ge: placed }), again = await scene('red-twice', { ge: twice });
  ok(dropped.first === 'm4' && again.first === 'm2 m3 m4', 'RED (the new row\'s place alone: the stretch between is dropped; the old one\'s alone: a message comes twice)', { dropped: dropped.first, again: again.first });
  // …and a row that was two becomes two again
  const twoAgain = (M, joinedAt, reportedUpTo) => { const g = { id: 'g', createdAt: 1, lastAt: 90, members: [{ member: B, joinedAt: 10, reportedUpTo: 20, had: [[40, 50]] }, { member: N, joinedAt, reportedUpTo }] }; M.memberGoesOn(g, B, N); const m = g.members[0]; return `${g.members.length} ${m.joinedAt} ${m.reportedUpTo} ${JSON.stringify(m.had || [])}`; };
  const apart = twoAgain(require(at(PG)), 71, 80), joined = twoAgain(require(at(PG)), 21, 45), apartRed = twoAgain(cut(PG, 'red-had-lost', ['Number(x.reportedUpTo) || 0)], ...hadOf(x)])', 'Number(x.reportedUpTo) || 0)]])']), 71, 80);
  const across = [[75, 45], [75, 72]].map(([at2, since]) => require(at(PG)).hadAlready({ had: [[40, 50], [70, 80]] }, at2, since)).join(' ');
  ok(across === 'false true', 'what was handed in part was not handed: a wake for all from one stretch into the next still stands', across);
  ok(apart === '1 10 20 [[40,50],[70,80]]' && joined === '1 10 50 []' && apartRed === '1 10 20 [[70,80]]', 'a second time: each stretch one of them was handed stays named, and stretches that touch are one place (RED: the earlier one is forgotten, and comes twice)', { apart, joined, apartRed });
}

{
  /** …and where one of the two is there for what names it alone (`names`): its place has passed lines that nobody was handed. Two lines name nobody, one names the one, one the other (its wake is held back) */
  const passed = async (tag, { ge, names = A } = {}) => {
    const w = world(tag, { ge }); w.run(B, 'beta'); const gid = await group(w, [C, B]); await w.eng.setNotify({ by: names, group: gid, notify: 'mention' });
    await say(w, gid, C, 'plain-one'); if (names === B) await say(w, gid, C, '@alpha for-the-other', { mayWake: slow }); await say(w, gid, C, names === A ? '@alpha for-the-one' : '@beta for-the-one'); await say(w, gid, C, 'plain-two'); w.runs.delete('w-beta'); change(w); await w.settled();
    const waits = w.parked(A), first = await w.turn(B), then = await w.turn(B), hears = (t) => ['plain-one', 'for-the-other', 'for-the-one', 'plain-two'].filter((x) => t.includes(x)).join(' ') || 'nothing', o = `${hears(first)}, then ${hears(then)}; ${waits} waits, ${w.parked(A)} after`; w.close(); return o;
  };
  const deaf = cut(GE, 'red-unheard', [', unheardOf(g, from, to))).map((g) => g.id)', ')).map((g) => g.id)']), old = [await passed('names-old'), await passed('red-names-old', { ge: deaf })], now = [await passed('names-new', { names: B }), await passed('red-names-new', { names: B, ge: deaf })];
  ok(old[0] === 'plain-one plain-two, then nothing; 0 waits, 0 after' && now[0] === 'for-the-other, then nothing; 1 waits, 0 after', 'one of the two was there for what names it alone: what its place had passed unheard is reported, once, and a wake for it still waits until then', { old, now });
  ok(old[1].startsWith('plain-two, then nothing') && now[1] === 'nothing, then nothing; 0 waits, 0 after', 'RED (its place taken for a report: a line nobody was handed is never told, and the wake for it counts as kept)', { old, now });
  // …in a long group: what neither was handed waits, all of it, and the row keeps few stretches
  const long = async (tag, ge) => {
    const w = world(tag, { ge }); w.run(B, 'beta'); const gid = await group(w, [C, B]); await w.eng.setNotify({ by: A, group: gid, notify: 'mention' }); for (let i = 0; i < 53; i++) { await say(w, gid, C, 'a plain line'); await say(w, gid, C, '@alpha a word', { mayWake: slow }); }
    await w.turn(A); const plain = (await w.read(gid)).filter((r) => r.text === 'a plain line').map((r) => Number(r.at)); w.runs.delete('w-beta'); change(w); await w.settled(); const m = w.row(gid, B), o = { read: plain.length > 20, lost: plain.filter((t) => t <= m.reportedUpTo || require(at(PG)).hadAlready(m, t)).length, stretches: (m.had || []).length }; w.close(); return o;
  };
  const many = await long('names-long'), manyRed = await long('red-names-long', cut(GE, 'red-names-long', ['while (out.length > 50) {', 'while (!out) {']));
  ok(many.read && many.lost === 0 && many.stretches === 50 && manyRed.lost === 0 && manyRed.stretches === 53, 'fifty stretches at most are kept on the row, and no message is lost by that (RED: the row grows with the group)', { many, manyRed });
}

part('⑤ which process speaks');
{
  /** the first process has a wake in its queue when the id changes; the old id is then opened again, invited again, and has a wake in its queue too. Both answer late */
  const scene = async (tag, ge) => {
    const l = ladder(), w = world(tag, { ge, deliver: l }), gid = await group(w); l.says = { ok: true, queued: true, since: T0 }; await w.eng.sendToAgent({ from: A, to: C, text: 'to gamma alone' });
    await say(w, gid, C, '@alpha the first'); const m1 = l.sent.at(-1).mark;
    change(w); await w.settled(); w.run(A, 'again');
    const alone = w.heard(A), refused = await say(w, gid, A, 'who am I');
    await w.eng.invite({ by: C, group: gid, members: [A], quiet: true }); await say(w, gid, C, '@again the second'); const m2 = l.sent.at(-1);
    const state = () => [B, A].map((id) => { const m = w.row(gid, id); return `${id === B ? 'B' : 'A'} ${m ? (m.queued || []).filter((q) => q.state === 'queued').length : 'gone'} waiting, ${m && Number(m.reportedUpTo) >= m1.upTo ? (Number(m.reportedUpTo) >= m2.mark.upTo ? 'both' : 'first') : 'none'}`; }).join('; ');
    const out = state(); await l.on.Carried(A, { mark: m1 }); await w.settled(); const one = state(); await l.on.Carried(A, { mark: m2.mark }); await w.settled(); const two = state();
    const until = w.row(gid, B).wasAt[0], as = [w.eng.standsAs([{ id: B, until: Infinity }, { id: A, until }]), w.eng.standsAs([{ id: N, until: Infinity }, { id: A, until }]), w.eng.standsAs([{ id: A, until: Infinity }]), ...[[gid], ['gamma'], [gid, A]].map(([ref, id]) => w.eng.standsAs([{ id: id || N, until }, ...(id ? [] : [{ id: B, until: Infinity }])], ref))].map((id) => ({ [A]: 'A', [B]: 'B' }[id] || String(id))).join(' ');
    const r = { alone, refused: refused.code, to: m2.to === A, out, one, two, as }; w.close(); return r;
  };
  const r = await scene('both-speak');
  ok(r.alone === '' && r.refused === 'not-found', 'the old id opened again is another conversation: it hears nothing of the group and is no member of it by the id it has', r);
  ok(r.to === true && r.out === 'B 1 waiting, first; A 1 waiting, both', 'invited again, it has a row of its own and a wake of its own, while the first process has not answered yet', r);
  ok(r.one === 'B 0 waiting, first; A 1 waiting, both' && r.two === 'B 0 waiting, first; A 0 waiting, both', 'each late answer comes under the same id and settles the row of the process it was handed to: the first one\'s the row that went on, the second one\'s its own', r);
  ok(r.as === 'B null A B B null', 'whoever speaks for one of them (a job, by its owner\'s ids and until when each was its name) speaks as the row that is its own, asked of one group, of the direct one with an agent or of any: never as the one that opened the old id again', r.as);
  // …and a group from before this rule names the earlier id still: one that opens it again speaks for itself there
  const earlier = async (tag, ge) => {
    const w = world(tag, { ge }), gid = await group(w); Object.assign(w.runs.get('w-alpha'), { backendSessionId: B, claudeSessionId: B });
    const ids = [{ id: B, until: Infinity }, { id: A, until: w.row(gid, A).joinedAt }], as = () => ({ [A]: 'the earlier id', [B]: 'the present one' }[w.eng.standsAs(ids, gid)] || 'nobody'), alone = as(); w.run(A, 'again'); const o = `${alone}, then ${as()}`; w.close(); return o;
  };
  const e = await earlier('earlier'), eRed = await earlier('red-earlier', cut(GE, 'red-earlier', ['(until === Infinity || !sessionOf(id)) && ', '']));
  ok(e === 'the earlier id, then nobody' && eRed === 'the earlier id, then the earlier id', 'in a group from before this rule a job speaks by the earlier id, while no other conversation runs under it (RED: it would write there under the name of that other one)', { e, eRed });
  // …and where that one has stopped again: its row is not the conversation's own, though nobody runs under the id
  const stopped = async (tag, ge) => {
    const w = world(tag, { ge }), gid = await group(w); change(w); await w.settled(); const ids = [{ id: B, until: Infinity }, { id: A, until: w.row(gid, B).wasAt[0] }];
    w.run(A, 'again'); await w.eng.invite({ by: C, group: gid, members: [A], quiet: true }); w.runs.delete('w-again'); const both = nameOf(w.eng.standsAs(ids, gid)); await w.eng.leave({ by: B, group: gid }); const o = `${both}, then ${nameOf(w.eng.standsAs(ids, gid)) || 'nobody'}; members ${w.members(gid)}`; w.close(); return o;
  };
  const st = await stopped('stopped-again'), stRed = await stopped('red-stopped-again', cut(GE, 'red-stopped-again', ['return !!m && m.joinedAt <= until; }', 'return !!m; }']));
  ok(st === 'B, then nobody; members C A' && stRed === 'B, then A; members C A', 'whoever opened the old id again was invited and has stopped, and the conversation itself has left the group: its job has no place there (RED: it writes as that other one)', { st, stRed });
  const idAlone = await scene('red-id-alone', under(PG, cut(PG, 'red-id-alone', ['if (Number(at) <= to) return member;', 'return member;']), GE)), nowAlone = await scene('red-now-alone', under(PG, cut(PG, 'red-now-alone', ['const memberNow = (group, id, at) => nowIn(earlierIds(group), id, at);', 'const memberNow = (group, id) => id;']), GE));
  ok(idAlone.to === false && nowAlone.one.includes('B 1 waiting'), 'RED (the id alone: words for the one that opened the old id again wake the one that went on; the id as it stands today: the first answer settles nothing of the row it was for)', { idAlone, nowAlone });
}

part('⑥ a second change, a change back');
{
  const l = ladder(), w = world('again', { deliver: l }), gid = await group(w); l.says = { ok: true, queued: true, since: T0 };
  const marks = []; for (const [id, next] of [[A, B], [B, N], [N, A], [A, null]]) { await say(w, gid, id, `said as ${marks.length + 1}`); await say(w, gid, C, '@alpha a wake'); marks.push([id, l.sent.at(-1).mark]); if (next) { change(w, { from: id, to: next }); await w.settled(); } }
  const row = w.row(gid, A), said = (await w.read(gid)).filter((r) => /^said as/.test(r.text));
  ok(w.members(gid) === 'A C' && JSON.stringify(row.was) === JSON.stringify([A, B, N]) && row.wasAt.every((x, i) => i === 0 || x > row.wasAt[i - 1]), 'three changes, the last one back to the first id: one row, its earlier ids in order, each with the place it stood for', { members: w.members(gid), was: row.was, wasAt: row.wasAt });
  ok(said.length === 4 && said.every((r) => r.author.id === A), 'what it said in each stretch is its own', said.map((r) => r.author.id));
  const left = () => (w.row(gid, A).queued || []).filter((q) => q.state === 'queued').length, steps = [left()]; for (const [id, mark] of marks) { await l.on.Carried(id, { mark }); await w.settled(); steps.push(left()); }
  ok(steps.join(' ') === '4 3 2 1 0', 'and a late answer of each stretch, under the id of its time, settles that stretch', steps);
  let cur = A; for (let i = 0; i < 12; i++) { await say(w, gid, cur, `m${i}`); change(w, { from: cur, to: idOf(i) }); await w.settled(); cur = idOf(i); }
  ok(w.row(gid, cur).was.length === 8 && w.rows(gid).length === 2 && w.row(gid, cur).was.at(-1) === idOf(10), 'after many changes the row keeps the eight newest of its earlier ids', w.row(gid, cur).was);
  w.close();
}

part('⑦ a file that could not be read at the change');
{
  const scene = async (tag, { before = () => { }, twice = false, ge } = {}) => {
    const one = world(tag), gid = await group(one); await say(one, gid, C, 'waits for it'); one.close();
    const file = path.join(one.dataDir, 'channels', 'groups.json'), bytes = fs.readFileSync(file, 'utf8'); fs.rmSync(file); fs.mkdirSync(file); fs.writeFileSync(path.join(file, 'x'), 'x');
    const w = world(tag, { ge, dir: one.dataDir, held: true }), said = change(w), first = said[0]; if (twice) change(w, { from: B, to: N }); before(w);
    let read = false; w.store.whenRead(['groups.json'], () => { read = true; }); fs.rmSync(file, { recursive: true }); fs.writeFileSync(file, bytes); for (const end = Date.now() + 5000; !read && Date.now() < end;) await new Promise((r) => setTimeout(r, 5));   // (the store's own clock holds no process open)
    await w.settled();
    const r = { first: (/not moved: (.*)/.exec(first) || [])[1] || first, then: said.slice(1).map((x) => x.replace(/^.*(copy|fork): /, '')).join(' | '), members: w.members(gid), heard: w.heard(B).includes('waits for it') }, own = await w.eng.create({ by: A, name: 'since', members: [C], quiet: true }); r.since = own.ok ? w.members(own.group.id) : own.code; w.close(); return r;
  };
  const plain = await scene('held'), two = await scene('held-twice', { twice: true });
  ok(plain.first.includes('message groups (held, move when they read)') && plain.then === 'once the message groups read again, moved 1 message group' && plain.members === 'B C' && plain.heard, 'held at the change: the journal says so, the row moves once when the file reads, and what waited is in the next report', plain);
  ok(two.members === 'N C', 'two changes while it was held: both are made then, in their order', two);
  // …and what the journal says of the first of them counts by the ids of before it: there and back again, the second one takes along a group that has the other id alone
  const counted = async (tag, ge) => {
    const one = world(tag); one.run(B, 'beta'); await group(one); await one.eng.create({ by: C, name: 'of the other id', members: [B], quiet: true }); one.close(); const file = path.join(one.dataDir, 'channels', 'groups.json'), bytes = fs.readFileSync(file, 'utf8'); fs.rmSync(file); fs.mkdirSync(file); fs.writeFileSync(path.join(file, 'x'), 'x');
    const w = world(tag, { ge, dir: one.dataDir, held: true }), first = change(w); change(w, { from: B, to: A }); fs.rmSync(file, { recursive: true }); fs.writeFileSync(file, bytes); await comes(() => first.length > 1); await w.settled(); const o = `${first.slice(1).map((x) => x.replace(/^.*(copy|fork): /, '')).join(' | ')}; ${Object.keys(w.store.groups.live().groups).map((id) => w.members(id)).sort().join(', ')}`; w.close(); return o;
  };
  const cn = await counted('held-counted'), cnRed = await counted('red-held-counted', cut(GE, 'red-held-counted', ['due.slice(0, upTo).reduceRight(', 'due.reduceRight(']));
  ok(cn === 'once the message groups read again, moved 1 message group; A C, C A' && cnRed === 'once the message groups read again, moved 2 message groups; A C, C A', 'there and back again while it was held: the first change is said with the one group it moved (RED, counted by what came after it too: with a group that never had that id)', { cn, cnRed });
  // …and a wake of a group goes on with the conversation in the very turn the file reads: the group has it under the first id still, two changes back
  const wakeGoes = async (tag, ge) => {
    const one = world(tag), gid = await group(one); one.close(); const file = path.join(one.dataDir, 'channels', 'groups.json'), bytes = fs.readFileSync(file, 'utf8'); fs.rmSync(file); fs.mkdirSync(file); fs.writeFileSync(path.join(file, 'x'), 'x');
    let goes = null, then = null; const l = Object.assign(ladder(), { registerOwedWake: (_kind, how) => { goes = how.goes; } }), w = world(tag, { ge, dir: one.dataDir, held: true, deliver: l }), wake = { cid: A, meta: { gid } }; change(w); change(w, { from: B, to: N }); w.store.whenRead(['groups.json'], () => { then = goes(N, wake); });
    fs.rmSync(file, { recursive: true }); fs.writeFileSync(file, bytes); await comes(() => then !== null); await w.settled(); const o = `${then}, then ${goes(N, wake)}; ${w.members(gid)}`; w.close(); return o;
  };
  const wg = await wakeGoes('held-wake'), wgRed = await wakeGoes('red-held-wake', cut(GE, 'red-held-wake', ['if (was.includes(c.to)) was.push(c.from);', 'if (c.to === to) was.push(c.from);']));
  ok(wg === 'true, then true; N C' && wgRed === 'false, then true; N C', 'two changes while it was held, and a wake of that group waits for the first id: asked in the turn of the read, it goes on with the conversation to its last one (RED, one change looked back: the group is said not to have it, and the wake stays under an id that nobody has)', { wg, wgRed });
  // what the file has under the earlier id is of before the change (主开发 r17367): whoever opened either id since is another conversation, or this very one, resumed; nobody is asked again
  const alive = (w) => w.run(A, 'again'), holds = (w) => w.run(B, 'other'), resumed = (w) => { w.runs.delete('w-alpha'); w.run(B, 'alpha, resumed'); }, a = await scene('held-alive', { before: alive }), h = await scene('held-new-id', { before: holds }), b = await scene('held-resumed', { before: resumed });
  ok([a, h, b].every((r) => r.members === 'B C' && r.heard && r.then === plain.then) && a.since === 'A C', 'by then the old id is opened again, or somebody holds the new one, or the conversation itself was stopped and resumed: the groups are the new id\'s, and the old one, opened again, has what it was given since', { a, h, b });
  const aRed = await scene('red-held-alive', { before: alive, ge: cut(GE, 'red-held-alive', ['ids.follow(gr, (c) => goesOn(gr, c.from, c.to), {', 'ids.follow(gr, (c) => (live().some((s) => s.cid === c.from) ? 0 : goesOn(gr, c.from, c.to)), {']) });
  ok(aRed.members === 'A C' && !aRed.heard, 'RED (asked again at the read whether the old id lives): the conversation that went on is in none of its groups, and whoever opened the old id has them', aRed);
}

{
  /** the hub starts anew with a wake in the queue of a program: `before`: the id changed before that start, and the ladder's file names the old one; else it changes after it, and the ladder
   *  knows nothing of that wake any more */
  const scene = async (tag, before, ge) => {
    const l1 = ladder(), one = world(tag, { ge, deliver: l1 }), gid = await group(one); l1.says = { ok: true, queued: true, since: T0 }; await say(one, gid, C, '@alpha behind its turn'); const mark = l1.sent.at(-1).mark; if (before) change(one); await one.settled(); one.close();
    const l = Object.assign(ladder(), before ? { queuedEntries: () => [{ cid: A, mark }] } : {}), w = world(tag, { ge, deliver: l, dir: one.dataDir }), left = () => (w.row(gid, B).queued || []).filter((q) => q.state === 'queued').length;
    if (before) Object.assign(w.runs.get('w-alpha'), { backendSessionId: B, claudeSessionId: B }); else change(w); await w.settled();
    const start = left(); l.on.TurnStarted(B); await w.settled(); await w.settled(); const turn = left(); await l.on.Carried(A, { mark }); await w.settled(); await w.settled(); const o = `${start} ${turn} ${left()}`; w.close(); return o;
  };
  const r = await scene('restart', true), rRed = await scene('red-restart', true, cut(GE, 'red-restart', ['|${nowOf(e.mark.gid, e.cid, e.mark.upTo)}|', '|${e.cid}|']));
  ok(r === '1 1 0' && rRed === '1 0 0', 'the hub starts anew after the change, with a wake in the program\'s queue under the old id: it waits there until that program says it took it (RED: the next turn counts it as read, and nobody has read it)', { r, rRed });
  const o = await scene('restart-orphan', false), oRed = await scene('red-restart-orphan', false, cut(GE, 'red-restart-orphan', ['if (orphanQueued.has(from)) {', 'if (!orphanQueued) {']));
  ok(o === '1 0 0' && oRed.startsWith('1 1 '), 'and a wake of before that start of which no queue knows any more counts as read at the next turn, also where the id changes in between (RED: it waits for good)', { o, oRed });
}

part('⑧ a change while something is out');
{
  const scene = async (tag, ge) => {
    const w = world(tag, { ge }), gid = await group(w), append = w.store.appendRecords; let go; const gate = new Promise((r) => { go = r; });
    w.store.appendRecords = async (...a) => { w.store.appendRecords = append; await gate; return append(...a); };
    const first = say(w, gid, A, 'said just before'), said = change(w), own = say(w, gid, B, 'said just after'); go();
    const r = { first: (await first).ok, own: (await own).code || 'taken', members: w.members(gid), by: (await w.read(gid)).filter((x) => /^said just/.test(x.text)).map((x) => (x.author.id === B ? 'B' : 'A')).join(' '), said: said[0] }; w.close(); return r;
  };
  const r = await scene('while-written'), red = await scene('red-no-wait', cut(GE, 'red-no-wait', ['{ while (moving) await moving; return fn(...a); };', '{ return fn(...a); };']));
  ok(r.first === true && r.own === 'taken' && r.members === 'B C' && r.by === 'B B', 'a message is being written when the id changes: it lands, the row goes on behind it, and what the conversation says next waits for that and is taken', r);
  ok(red.own !== 'taken', 'RED (a door that does not wait for the change): its next words are refused, as not a member\'s', red);
  // …a turn that began with its report before the change and is over after it: the commonest of all. `sent`: the report went; else it did not fit, or the turn never started
  const turn = async (tag, sent, ge) => {
    const w = world(tag, { ge }), gid = await group(w), m = await say(w, gid, C, 'read at its start'), rep = w.eng.reportsForTurn(A), ask = async () => { const b = await w.eng.takeBack({ by: C, to: gid, ids: [m.message.vendorId] }); return b.ok ? b.messages[0].of.map((x) => x.why || x.state).join(' ') : b.code; };
    change(w); await w.settled(); const meanwhile = await ask(); if (sent) await w.eng.commitReports(A, rep.marks); else w.eng.reportsNotSent(A, rep.marks);
    const o = `${rep.text.includes('read at its start')} ${meanwhile}, then ${w.heard(B) === '' ? 'read' : 'unread'}; the card: ${w.cards.map((c) => nameOf(c.member)).join(' ') || 'none'}`; w.close(); return o;
  };
  const lost = async (tag, ge) => { const w = world(tag, { ge }), gid = await group(w), m = await say(w, gid, C, 'not sent after all'), rep = w.eng.reportsForTurn(A); change(w); await w.settled(); w.eng.reportsNotSent(A, rep.marks); const b = await w.eng.takeBack({ by: C, to: gid, ids: [m.message.vendorId] }); w.close(); return b.messages[0].of.map((x) => x.why || x.state).join(' '); };
  const CARDS = ['    if (cards.length) cid = nowOf(cards[0].group.id, cid, cards[0].group.at);', '    ;'], t1 = await turn('turn-over', true), tRed = [await turn('red-turn-way', true, cut(GE, 'red-turn-way', ['if (xs[0] && xs[0].member === from) {', 'if (!xs) {'])), await turn('red-turn-read', true, cut(GE, 'red-turn-read', ['      const m = rowAt(g, member, upTo);\n      // the hand-over CLOCK', '      const m = G.memberOf(g, member);\n      // the hand-over CLOCK'], CARDS)), await turn('red-turn-card', true, cut(GE, 'red-turn-card', CARDS))];
  ok(t1 === 'true on-its-way, then read; the card: B', 'a report was composed as its turn began, the id changed, and the turn is over after that: its words are read once, their card stands in the conversation that goes on, and they cannot be taken back meanwhile', t1);
  ok(tRed[0] === 'true taken-back, then read; the card: B' && tRed[1] === 'true on-its-way, then unread; the card: A' && tRed[2] === 'true on-its-way, then read; the card: A', 'RED (what is on its way left under the old id: the sender hears that it took back what is being read; the end told to the old id: the words come twice; the card in a window nobody has)', tRed);
  const l1 = await lost('turn-lost'), lRed = await lost('red-turn-lost', cut(GE, 'red-turn-lost', ["(onWay.get(gid + '|' + nowOf(gid, member, upTo)) || []).filter((x) => x.turn", "(onWay.get(gid + '|' + member) || []).filter((x) => x.turn"]));
  ok(l1 === 'taken-back' && lRed === 'on-its-way', 'a report that did not go is on its way no more, also where the id changed in between (RED: its sender can take nothing back for as long as the hub runs)', { l1, lRed });
  // …a message that names it: the id changes while its line is being written, or while another one of those it names is being woken, or before a wake that somebody made ready goes out
  const names = async (tag, how, ge) => {
    const w = world(tag, { ge }); w.run(N, 'delta'); const g = await w.eng.create({ by: C, name: 'one group', members: [N, A], quiet: true }), gid = g.group.id, append = w.store.appendRecords; let go; const gate = new Promise((r) => { go = r; });
    if (how === 'written') { w.store.appendRecords = async (...a) => { w.store.appendRecords = append; await gate; return append(...a); }; const p = say(w, gid, C, '@alpha come'); change(w); go(); await p; }
    if (how === 'between') { w.out.gate = gate; const p = say(w, gid, C, '@delta @alpha come'); await comes(() => w.posts.length); change(w); await w.settled(); go(); await p; }
    if (how === 'ready') { const m = await say(w, gid, C, 'come'); change(w); await w.settled(); await w.eng.wake(gid, A, m.message, 'dispatch'); }
    await w.settled(); const o = `${w.posts.map((x) => nameOf(x.to)).join(' ') || 'nobody'} woken, ${w.owed(A)} owed to the old id`; w.close(); return o;
  };
  const NAMES = 'm = G.memberNow(g, c, rec.at); [rec] = G.recordsNow(g, [rec]);', nm = [await names('names-written', 'written'), await names('names-between', 'between'), await names('names-ready', 'ready')];
  const nmRed = [await names('red-names-written', 'written', cut(GE, 'red-names-written', [NAMES, 'm = G.memberNow(g, c, rec.at);'])), await names('red-names-between', 'between', cut(GE, 'red-names-between', [NAMES, 'm = c; [rec] = G.recordsNow(g, [rec]);'])), await names('red-names-ready', 'ready', cut(GE, 'red-names-ready', ['[rec] = G.recordsNow(g, [rec]); member = G.memberNow(g, member, rec.at);', '[rec] = G.recordsNow(g, [rec]);']))];
  ok(nm[0] === 'B woken, 0 owed to the old id' && nm[1] === 'N B woken, 0 owed to the old id' && nm[2] === nm[0], 'the id changes between a message and the wake it makes: one wake, to the conversation that goes on, and none to the id it had', nm);
  ok(nmRed[0] === 'nobody woken, 0 owed to the old id' && nmRed[1] === 'N woken, 0 owed to the old id' && nmRed[2] === nmRed[0], 'RED (whom it names, and who is woken, by the ids of the post: nobody is)', nmRed);
  // a wake its sender's pace held back waits under the id the conversation had: the report of the one that goes on carries its words, and that wake is owed no more
  const parked = async (tag, ge) => { const w = world(tag, { ge }), gid = await group(w); await say(w, gid, C, '@alpha a wake held back', { mayWake: slow }); const was = w.parked(A); change(w); await w.settled(); const heard = (await w.turn(B)).includes('a wake held back'); await w.settled(); const o = `${was} ${heard} ${w.parked(A) + w.parked(B)}`; w.close(); return o; };
  const p = await parked('parked'), pRed = await parked('red-parked', cut(GE, 'red-parked', ['for (const member of idsOf(g, who)) {', 'for (const member of [who]) {']));
  ok(p === '1 true 0' && pRed === '1 true 1', 'a wake that waited for it under the old id: the report carries the words, and the wake is owed no more (RED: asked under the new id alone, it stays, and a later turn is paid for words that were read)', { p, pRed });
  // …and where its time comes before any report: it goes to the conversation that goes on, once, whether nobody answers at the old id or another conversation does
  const due = async (tag, { ge, opened = null, stopped = false } = {}) => {
    const clock = hands(), w = world(tag, { ge, clock }), gid = await group(w), who = (id) => ({ [A]: 'A', [B]: 'B' }[id] || id); await say(w, gid, C, '@alpha a wake held back', { mayWake: slow }); change(w); await w.settled(); if (opened) w.run(A, 'reopened', opened); if (stopped) w.runs.delete('w-alpha');
    await clock.to(61e3, w); const between = `${w.parked(A)} ${w.parked(B)}`; await clock.to(2e3, w);
    const o = `${between}; to ${w.posts.filter((x) => x.words.includes('a wake held back')).map((x) => who(x.to)).join(' ') || 'nobody'}; paid for ${w.billed.map(who).join(' ') || 'nobody'}; told ${w.deliver.stashEntries(C).length}; left ${w.parked(A) + w.parked(B)}; ${w.heard(B) === '' ? 'read' : 'unread'}`; w.close(); return o;
  };
  const terminal = { backend: 'codex', claudeSessionId: null, mode: 'terminal', pty: {} }, d = await due('due'), dOpened = await due('due-opened', { opened: {} }), dTerminal = await due('due-terminal', { opened: terminal }), dStopped = await due('due-stopped', { stopped: true }), there = await due('red-to-the-old-id', { opened: {}, ge: cut(GE, 'red-to-the-old-id', ["    if (cid !== parkedAs) return { fall: 'it goes on under another id since', fallDetail: { why: 'id-changed' } };", '']) }), fell = await due('red-fell', { ge: cut(GE, 'red-fell', ['cid !== parkedAs ? askedUnder(gid, cid, e, extra) : null;', 'null;']) });
  const deaf = await due('red-terminal', { opened: terminal, ge: cut(GE, 'red-terminal', ["['not-running', 'not-reachable', ...G.LIVE_FALLS].includes(why)", "why === 'not-running'"]) });
  ok(d === '0 1; to B; paid for B; told 0; left 0; read' && dOpened === d && dTerminal === d, 'its time comes: it is asked for again under the new id and wakes the conversation that goes on, one turn; whoever opened the old id is handed nothing, also one in a terminal that takes no message, and the sender is told of no failure', { d, dOpened, dTerminal });
  ok(dStopped === fell && deaf === fell, '…and where the one that goes on does not run either, the sender hears it, once (RED: what whoever opened the old id can take decides about it: nobody is woken)', { dStopped, deaf });
  ok(there === '0 0; to A; paid for A; told 0; left 0; read' && fell === '0 0; to nobody; paid for nobody; told 1; left 0; unread', 'RED (the words go where the wake was asked for: another conversation gets a paid turn with them, and they count as read; the fall is taken as it comes: nobody is woken, and the sender hears that it does not run)', { there, fell });
  // …and two promises under one id: the first conversation's, and one for whoever opened the old id again and was invited
  const both = async (tag, ge) => {
    const clock = hands(), w = world(tag, { ge, clock }), gid = await group(w), said = (id) => w.posts.filter((x) => x.to === id).map((x) => ['for the first', 'for the second'].filter((t) => x.words.includes(t)).join(' + ')).join(', ') || 'nothing'; await say(w, gid, C, '@alpha for the first', { mayWake: slow }); change(w); await w.settled();
    w.run(A, 'reopened'); await w.eng.invite({ by: C, group: gid, members: [A], quiet: true }); await say(w, gid, C, '@reopened for the second', { mayWake: slow }); const waits = w.parked(A);
    await clock.to(61e3, w); await clock.to(2e3, w); const o = `${waits} wait; B: ${said(B)}; A: ${said(A)}`; w.close(); return o;
  };
  const two = await both('two-promises'), oneKey = await both('red-one-promise', cut(GE, 'red-one-promise', ['producer: OWED, key: parkKey(gid, member), spendReason:', 'producer: OWED, key: gid, spendReason:']));
  ok(two === '2 wait; B: for the first + for the second; A: for the second' && oneKey.startsWith('1 wait; B: nothing'), 'whoever opened the old id again and was invited has a promise of its own beside the first conversation\'s: each is woken, with what it has not read of the group (RED: one entry for the two, and the first is never woken)', { two, oneKey });
  // …where the first conversation leaves meanwhile: the reports of whoever opened its old id again keep no promise made to it, and what its sender hears is about the one that left
  const gone = async (tag, { ge, turnFirst = false, opened = true } = {}) => {
    const clock = hands(), w = world(tag, { ge, clock }), gid = await group(w); await say(w, gid, C, '@alpha for the first', { mayWake: slow }); change(w); await w.settled();
    if (opened) { w.run(A, 'reopened'); await w.eng.invite({ by: C, group: gid, members: [A], quiet: true }); await say(w, gid, C, 'a plain word'); }
    const turn = () => opened && w.turn(A), leave = () => w.eng.leave({ by: B, group: gid }); for (const f of turnFirst ? [turn, leave] : [leave, turn]) await f(); await w.settled();
    await clock.to(61e3, w); const told = w.deliver.stashEntries(C).map((x) => { const t = /wake of (.+?) in .* was NOT sent \(([a-z-]+)\)/.exec(x.text) || []; return `${t[1]} ${t[2]}${x.text.includes('it will not reach them') ? '' : ', reaches'}`; });
    const o = `${w.posts.length} sent, told of ${told.join(' and ') || 'nothing'}`; w.close(); return o;
  };
  const JOINED = 'if (!m || Number(m.joinedAt) > Number(at)) return { fall:', left = [await gone('left'), await gone('left-later', { turnFirst: true })], leftRed = [await gone('red-left', { ge: cut(GE, 'red-left', [' && Number(m.joinedAt) <= Number(e.meta.at)', '']) }), await gone('red-left-later', { turnFirst: true, ge: cut(GE, 'red-left-later', [JOINED, 'if (!m) return { fall:']) })];
  ok(left.every((x) => x === '0 sent, told of alpha left') && leftRed.every((x) => x === '0 sent, told of nothing'), 'it left before its wake came due: its sender hears that nobody was woken, whatever whoever opened its old id again has read since (RED: that one\'s report counts as the promise kept, and nobody hears anything)', { left, leftRed });
  const LEAVER = ['left = g && !its ? leaverOf(g, parkedAs, at) || (row && { id: cid }) : null;', 'left = null;'], alone = await gone('left-alone', { opened: false }), named = [await gone('red-left-name', { ge: cut(GE, 'red-left-name', LEAVER) }), await gone('red-left-alone', { opened: false, ge: cut(GE, 'red-left-alone', LEAVER) })];
  ok(alone === '0 sent, told of alpha left' && named[0] === '0 sent, told of reopened left' && named[1] === `0 sent, told of ${A.slice(0, 8)} not-running`, 'the sender hears of the one that left, by its name, also where nobody answers at the old id (RED, the line of its leaving not asked: it hears that the one that came in later has left; that an id it does not know is not running)', { alone, named });
  // …where it left and was invited again before its id changed, it is one that left, for a wake promised before
  const came = async (tag, ge) => {
    const clock = hands(), w = world(tag, { ge, clock }), gid = await group(w); await say(w, gid, C, '@alpha for the first', { mayWake: slow }); await w.eng.leave({ by: A, group: gid }); await w.eng.invite({ by: C, group: gid, members: [A], quiet: true }); change(w); await w.settled();
    await clock.to(61e3, w); const o = `${w.posts.length} sent, told of ${w.deliver.stashEntries(C).map((x) => (/wake of (.+?) in .* was NOT sent \(([a-z-]+)\)/.exec(x.text) || []).slice(1).join(' ')).join(' and ') || 'nothing'}`; w.close(); return o;
  };
  const cameBack = await came('came-back'), cameRed = await came('red-came-back', cut(GE, 'red-came-back', [' || (row && { id: cid }) : null;', ' : null;']));
  ok(cameBack === '0 sent, told of alpha left' && cameRed === '0 sent, told of alpha not-running', 'it left and was invited again before its id changed: the sender hears that it left the group (RED: that it does not run, and it runs)', { cameBack, cameRed });
  // …and where the other row had read those words in a turn of its own, the promise is kept
  const rode = async (tag, ge) => {
    const clock = hands(), w = world(tag, { ge, clock }); w.run(B, 'beta'); const gid = await group(w, [C, B]); await say(w, gid, C, '@alpha a wake held back', { mayWake: slow }); await w.turn(B); w.runs.delete('w-beta'); change(w); await w.settled();
    const waits = w.parked(A); await clock.to(61e3, w); const o = `${waits} waits; ${w.posts.length} sent, ${w.deliver.stashEntries(C).length} told`; w.close(); return o;
  };
  const kept = await rode('rode-as-the-other'), keptRed = await rode('red-rode', cut(GE, 'red-rode', ['for (const gid of moved) settleOwed(gid, to);', '']));
  ok(kept === '0 waits; 0 sent, 0 told' && keptRed === '1 waits; 0 sent, 1 told', 'a wake for words that the other row had read: it is owed no more, and nobody hears of a failure (RED: its sender hears that they will not be read)', { kept, keptRed });
  // …and the one that is left under the id has one entry still, for all that is owed to it
  const keys = async (tag, ge) => {
    const clock = hands(), w = world(tag, { ge, clock }), gid = await group(w); await say(w, gid, C, '@alpha for the first', { mayWake: slow }); change(w); await w.settled();
    w.run(A, 'reopened'); await w.eng.invite({ by: C, group: gid, members: [A], quiet: true }); await say(w, gid, C, '@reopened one word', { mayWake: slow }); await w.eng.leave({ by: B, group: gid }); await say(w, gid, C, '@reopened and another', { mayWake: slow });
    const waits = w.parked(A); await clock.to(61e3, w); const words = w.posts.map((x) => x.words).join('\n'), o = `${waits} wait; ${w.posts.length} sent, one word ${words.split('one word').length - 1}, and another ${words.split('and another').length - 1}; ${w.deliver.stashEntries(C).length} told`; w.close(); return o;
  };
  const k = await keys('one-entry'), kRed = await keys('red-one-entry', cut(GE, 'red-one-entry', ['return its ? its.key : `${gid}|${m.joinedAt}`;', 'return gid;']));
  ok(k === '2 wait; 1 sent, one word 1, and another 1; 1 told' && kRed.endsWith('0 told'), 'two wakes for it, the second after the first conversation left: one entry of its own, one turn with each message once, and the promise to the one that left is told for itself (RED: the second joins that promise, which nobody hears of any more)', { k, kRed });
  // …and what an older VibeSpace left waiting under the group's name alone is one entry with what comes behind it
  const older = async (tag, ge) => {
    const w = world(tag, { ge, clock: hands() }), gid = await group(w); await say(w, gid, C, 'a word before'); const at1 = Number((await w.read(gid)).find((r) => r.text === 'a word before').at);
    w.deliver.parkOwedWake(A, { producer: 'groups', key: gid, retryInMs: 60e3, spendReason: 'peer-message', kind: 'peer', sender: C, reason: 'floor', text: 'a wake held back', meta: { gid, at: at1, fromAt: at1, why: 'mention', awaitAt: null, vids: [] } });
    const n = w.parked(A); await say(w, gid, C, '@alpha and another', { mayWake: slow }); const o = `${n} ${w.parked(A)}`; w.close(); return o;
  };
  const old = await older('older-entry'), oldRed = await older('red-older-entry', cut(GE, 'red-older-entry', ['return its ? its.key : ', 'return ']));
  ok(old === '1 1' && oldRed === '1 2', 'a wake left waiting by an older VibeSpace and one of now: one entry (RED: two, and two paid turns)', { old, oldRed });
  // …and a row that was two was handed some of the words a wake waits with: they are carried no more, and nobody hears that they were not read
  const some = async (tag, by, had, ge, stopped = false) => {
    const clock = hands(), w = world(tag, { ge, clock }); w.run(N, 'delta'); const gid = await group(w, [C, N]), at2 = [];
    for (const [i, from] of by.entries()) { await say(w, gid, from, `@alpha part ${i + 1}`, { mayWake: slow }); at2.push(Number((await w.read(gid)).find((r) => r.text.includes(`part ${i + 1}`)).at)); }
    await w.store.groups.update((gr) => { gr.groups[gid].members.find((m) => m.member === A).had = had.map((i) => [at2[i - 1] - 1, at2[i - 1]]); });
    if (stopped) w.runs.delete('w-alpha'); await clock.to(61e3, w); const words = w.posts.map((x) => x.words).join('\n'), card = w.cards.find((c) => c && c.group);
    const o = `${at2.map((_, i) => i + 1).filter((i) => words.includes(`part ${i}`)).join(' ') || 'nothing'}, the card of ${card ? at2.indexOf(Number(card.group.at)) + 1 : 'none'}; told ${[C, N].map((id) => w.deliver.stashEntries(id).length).join(' ')}`; w.close(); return o;
  };
  const unheard = cut(GE, 'red-heard', ['!by.has(id) && hadBy.has(id) && !leftBy.has(id)', 'false']), two2 = await some('some', [N, C], [2]), all2 = await some('some-all', [C, C], [1, 2]), mid = await some('some-between', [C, C, C], [1, 3]);
  const twoRed = await some('red-some', [N, C], [2], unheard), allRed = await some('red-some-all', [C, C], [1, 2], unheard), cardRed = await some('red-card', [N, C], [2], cut(GE, 'red-card', [' && !G.hadAlready(m, Number(r.at))) || shown', ') || shown'])), midRed = await some('red-between', [C, C, C], [1, 3], cut(GE, 'red-between', ['if (G.hadAlready(m, Number(at), Number(e.meta.fromAt ?? at))) return null;', 'if ([(e.meta.fromAt ?? at), at].every((x) => G.hadAlready(m, Number(x)))) return null;']));
  ok(two2 === '1, the card of 1; told 0 0' && all2 === 'nothing, the card of none; told 0 0' && mid === '2, the card of 2; told 0 0', 'a wake for several messages, some handed to it as the other row: it carries the rest, under a card of the rest, and none where all were handed; no sender hears of a failure', { two2, all2, mid });
  ok(twoRed.endsWith('told 1 0') && allRed.endsWith('told 1 0') && cardRed.startsWith('1, the card of 2') && midRed.startsWith('nothing'), 'RED (who was handed it not asked: a sender hears that its message will not be read; the card: of a message read long ago; the first and the last asked alone: what lies between wakes nobody)', { twoRed, allRed, cardRed, midRed });
  const deafTo = cut(GE, 'red-fall-heard', ['if (its && its.had) {', 'if (!g) {']), sOne = await some('fall-some', [N, C], [2], undefined, true), sAll = await some('fall-all', [C, C], [1, 2], undefined, true), sRed = [await some('red-fall-some', [N, C], [2], deafTo, true), await some('red-fall-all', [C, C], [1, 2], deafTo, true)];
  ok(sOne === 'nothing, the card of none; told 0 1' && sAll === 'nothing, the card of none; told 0 0' && sRed[0].endsWith('told 1 1') && sRed[1].endsWith('told 1 0'), '…and where it does not run when the time comes: only the sender whose message it was not handed hears so (RED: the other one too)', { sOne, sAll, sRed });
  // …and where it cannot be asked for again at all, the sender hears that it was not sent, and the journal names the fault by its code, never by its words
  const fault = async (tag, ge) => {
    const clock = hands(), w = world(tag, { ge, clock }), gid = await group(w); await say(w, gid, C, '@alpha a wake held back', { mayWake: slow }); change(w); await w.settled(); w.deliver.parkOwedWake = () => { throw Object.assign(new Error('the words of a fault'), { code: 'EIO' }); };
    await clock.to(61e3, w); const line = w.journal.find((l) => l.includes('could not be asked for again')) || ''; const o = `${w.posts.length} sent, ${w.deliver.stashEntries(C).length} told;${line.split('under its new id:')[1] || ' no line'}`; w.close(); return o;
  };
  const flt = await fault('fault'), fltRed = await fault('red-fault', cut(GE, 'red-fault', ["could not be asked for again under its new id: ${(err && (err.code || err.name)) || 'an error'}", 'could not be asked for again under its new id: ${(err && err.message) || err}']));
  ok(flt === '0 sent, 1 told; EIO' && fltRed === '0 sent, 1 told; the words of a fault', 'a fault as it is asked for again: its sender hears that nobody was woken, and the journal has the fault\'s code (RED: its words)', { flt, fltRed });
  // …and where neither can be woken, the cause is that of the one that goes on
  const cause = async (tag, ge) => {
    const clock = hands(), w = world(tag, { ge, clock }), gid = await group(w); await say(w, gid, C, '@alpha a wake held back', { mayWake: slow }); change(w); await w.settled(); w.run(A, 'reopened', terminal); w.runs.delete('w-alpha');
    await clock.to(61e3, w); const t = w.deliver.stashEntries(C).map((x) => x.text).join(' | '); w.close(); return (/ was NOT sent \(([a-z-]+)\)/.exec(t) || [])[1] || t;
  };
  const why = await cause('cause'), whyRed = await cause('red-cause', cut(GE, 'red-cause', ['if (asked) extra = {', 'if (!g) extra = {']));
  ok(why === 'not-running' && whyRed === 'terminal', 'the one that goes on has stopped, and a terminal opened the old id again: the sender hears that it does not run (RED: that it runs in a terminal)', { why, whyRed });
  // …and a wake on its way as the id changes: what it hands over is owed no more, under whichever id that waits
  const flight = async (tag, ge, queued = false) => {
    const w = world(tag, { ge }), gid = await group(w); await say(w, gid, C, '@alpha held back', { mayWake: slow }); let go; w.out.gate = new Promise((r) => { go = r; });
    if (queued) w.deliver.deliverToConversation = async (cid, words) => { w.posts.push({ to: cid, words }); await w.out.gate; return { ok: true, queued: true, since: T0 }; };
    const p = say(w, gid, C, '@alpha and one that goes'); for (const end = Date.now() + 5000; !w.posts.length && Date.now() < end;) await new Promise((r) => setTimeout(r, 5));
    change(w); await w.settled(); const twice = w.heard(B) === '' ? '' : ', and in a turn of its own meanwhile'; go(); await p; await w.settled(); const o = `${w.posts.length} ${w.parked(A)} ${w.heard(B) === '' ? 'read' : 'unread'}${twice}`; w.close(); return o;
  };
  const f = await flight('in-flight'), fRed = await flight('red-in-flight', cut(GE, 'red-in-flight', ['    member = nowOf(gid, member, upTo);   // B-3a0a: it went out under the id it had\n', '']));
  ok(f === '1 0 read' && fRed === '1 1 read', 'a wake on its way as the id changes: its words are read, and the wake that waited for them under the old id is owed no more (RED: it stays, and its sender hears later that they never came)', { f, fRed });
  const wire = await flight('red-on-the-wire', cut(GE, 'red-on-the-wire', ["if (G.wasOf(m).some(([id]) => flights.has(g.id + '|' + id))) continue;", '']));
  ok(wire === '1 0 read, and in a turn of its own meanwhile', 'RED (a report asked for while that wake is on the wire): the same words twice', wire);
  const q = await flight('in-queue', undefined, true), qRed = await flight('red-in-queue', cut(GE, 'red-in-queue', ['settleOwed(gid, nowOf(gid, member, upTo));', 'settleOwed(gid, member);']), true);
  ok(q === '1 0 read' && qRed === '1 1 read', 'the same where its program put that wake behind the running turn', { q, qRed });
  // a frame its process handed back, asked back by its sender after the change: the delivery holds it under the old id
  const back = async (tag, ge) => {
    const l = ladder(), w = world(tag, { ge, deliver: l }), gid = await group(w); l.says = { ok: true, queued: true, since: T0 }; l.takeQueued = async (cid) => (cid === A ? { done: true } : { no: 'not-known' });
    const m = await say(w, gid, C, '@alpha never mind'); await l.on.HandedBack(A, { mark: l.sent.at(-1).mark }); await w.settled(); change(w); await w.settled(); const r = await w.eng.takeBack({ by: C, to: gid, ids: [m.message.vendorId] }); w.close(); return r.ok ? r.messages[0].of.map((x) => x.state).join(' ') : r.code;
  };
  const b = await back('asked-back'), bRed = await back('red-asked-back', cut(GE, 'red-asked-back', ['? idsOf(getGroup(gid), f.member) : [];', '? [f.member] : [];']));
  ok(b === 'taken-back' && bRed === 'too-late', 'a wake that came back unread is asked back under the id it was handed to (RED: under the new one nobody knows it, and the sender hears that it is too late)', { b, bRed });
  // its own next words are no answer to its own question, also where the id changes while they are on their way
  const own = async (tag, ge) => {
    const l = ladder(), w = world(tag, { ge, deliver: l }), gid = await group(w); let go; const gate = new Promise((r) => { go = r; }), q = await say(w, gid, A, 'a question', { awaitReply: true });
    l.deliverToConversation = async () => { await gate; return l.says; }; const more = say(w, gid, A, '@gamma and one thing more'); await w.settled(); change(w); await w.settled(); go(); await more; await w.settled();
    const e = w.store.groups.live().groups[gid].awaits[q.message.vendorId], r = `${e.by === B ? 'B' : 'A'} ${Number.isFinite(e.answeredAt) ? 'answered' : 'waits'}`; w.close(); return r;
  };
  const o = await own('own-words'), oRed = await own('red-own-words', cut(GE, 'red-own-words', ['const from = rec.author && rec.author.id && nowOf(gid, rec.author.id, rec.at);', 'const from = rec.author && rec.author.id;']));
  ok(o === 'B waits' && oRed === 'B answered', 'a question it asked goes on waiting for somebody else\'s answer (RED: its own next words, by the id they were sent under, answer it)', { o, oRed });
}

{
  /** a brief sent with a compaction before it, while the ceiling could not be asked: the compaction is owed to the end of that hold. Its sender goes on under another id meanwhile. `read`: the
   *  worker has read the brief in a turn of its own by then */
  const DISPATCH = 'src/server/worker-dispatch.js', SG = require(at('src/server/spend-guard.js')), HELD = require(at('src/spend-authorizer.js')).HELD_WHYS[0];
  const owed = async (tag, read, WD = require(at(DISPATCH))) => {
    const w = world(tag), typed = [], said = [], by = []; let refuse = HELD; w.run(C, 'gamma', { _turnState: 'idle', pty: { write() { } } });
    const d = WD.create({ activeSessions: w.runs, getGroups: () => w.eng, getSendUserInput: () => (_wid, words, o) => { typed.push(words); by.push(`${nameOf(o.by.cid)} ${o.by.name}`); return { ok: true }; }, authorizeSpend: () => (refuse ? { ok: false, why: refuse, detail: refuse } : { ok: true, identity: { key: 'slot-1' }, hold: 'h' }), noteSpend() { }, releaseSpend() { }, log: (...a) => said.push(a.join(' ')), waitMs: 1, awaitEnd: async () => ({ ended: true, ms: 1 }) });
    await d.dispatch({ from: A, target: { cid: C, name: 'gamma' }, text: 'the brief', compactFirst: true, mayWake: w.eng.pacerFor(A) }); const n = d._owedCompactions.size; if (read) await w.turn(C); change(w); await w.settled(); refuse = null; SG.noteGateFree([HELD]);
    await comes(() => said.some((l) => l.includes('the owed compaction ends'))); await w.settled(); const o = `${n} owed; typed ${typed.join(' ') || 'nothing'}${by.length ? ` by ${by.join(' ')}` : ''}; ${w.posts.length} woken; stamped by ${[...new Set(Object.keys(w.store.pace.live().pairs).map((k) => nameOf(k.split('|')[0])))].join(' ') || 'nobody'}`; d.close(); w.close(); return o;
  };
  const read = await owed('brief-read', true), readRed = await owed('red-brief-read', true, cut(DISPATCH, 'red-brief-read', ["ge && o.gid && typeof ge.get === 'function' ? ge.get(o.gid) : null;", 'ge ? ge.findPair(o.from, o.to) : null;']));
  ok(read === '1 owed; typed nothing; 0 woken; stamped by nobody' && readRed.includes('typed /compact'), 'a brief whose compaction was owed has been read by the time the hold ends, and its sender goes on under another id: nothing is compacted for it (RED, the two asked for by the ids of before: a paid compaction for words that were read)', { read, readRed });
  const waits = await owed('brief-waits', false), waitsRed = await owed('red-brief-waits', false, cut(DISPATCH, 'red-brief-waits', ['const from = pair && o.rec ? memberNow(pair, o.from, Number(o.rec.at)) : o.from;', 'const from = o.from;']));
  ok(waits === '1 owed; typed /compact by B alpha; 1 woken; stamped by B' && waitsRed.endsWith('stamped by A') && !waitsRed.includes('alpha'), 'one that nobody has read yet: compacted and woken once, by the name and the pace of the conversation that goes on (RED: by an id nobody has, and by an empty pace)', { waits, waitsRed });
}

part('⑨ the lines');
{
  // from the one place that tells an id's change to the group's row, over the real wiring; what is not here is the hub's own line that hands the engine over (the pin below)
  const wired = async (tag, WIRE = require(at(TW))) => {
    const w = world(tag), gid = await group(w), IDS = require(at(CF)), OPS = require(at('src/server/conversation-ops.js')), LIST = require(at('src/server/id-changes-store.js')), said = [], warn = console.warn, none = () => null; let there = ''; LIST.install(w.ids);
    try {
      console.warn = (...l) => { said.push(l.join(' ')); };
      WIRE.createStore({ app: { locals: {} }, wss: { clients: new Set() }, WS_OPEN: 1, activeSessions: w.runs, grants: require(at('src/server/grants-store.js')).create({ dataDir: w.dataDir, idChanges: w.ids }), persistenceRouter: { readUserState: () => ({}) }, serverSetting: () => undefined, sessionStatusKey: () => '', dataDir: w.dataDir, exitProxy: none, channelsWiring: none, sessionStatus: none, mounts: none });
      OPS.provide({ groupsFollow: (from, to) => w.eng.conversationMoved(from, to) });
      const session = Object.assign(w.runs.get('w-alpha'), { backendSessionId: B, claudeSessionId: B }); IDS.idAdopted(session, A, B, 'copy'); await new Promise((r) => setImmediate(r)); there = w.members(gid); await w.settled();   // (`there`: before any other write, which takes the change along too)
    } finally { console.warn = warn; IDS.onIdChange(null); OPS.provide({ groupsFollow: undefined }); LIST.install(null); }
    const o = `${there}; ${(/, ([0-9]+ message groups?)/.exec(said.join('\n')) || [])[1] || 'no group counted'}`; w.close(); return o;
  };
  const real = await wired('wired'), realRed = await wired('red-wired', cut(TW, 'red-wired', ["messageGroups: (from, to) => require('./conversation-ops.js').callOp('groupsFollow', from, to),", '']));
  ok(real === 'B C; 1 message group' && realRed === 'A C; no group counted', 'the one place that tells an id\'s change, the real wiring, the seam, the engine, the store: the row goes on, and the journal counts it (RED: a wiring that names no message groups)', { real, realRed });
  ok(text('src/agent-routes.js').includes('groupsFollow: (from, to) => { const ge = groupsEngine(); return ge ? ge.conversationMoved(from, to) : null; }'), 'the hub hands over the engine it runs, by that seam');
  for (const r of copiesCensus(MC.files, MC.dir, ROOT, { minCopies: 57, label: 'groups-follow ' })) ok(r.pass, r.name, r.detail);
}
report();
