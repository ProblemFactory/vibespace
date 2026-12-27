#!/usr/bin/env node
// test-team-room — THE ROOM OF A TEAM (row B-5418, 主开发 r18281 / r18284, lane bl-design; src/team-room.js, src/channel-groups.js, src/server/groups-engine.js settleRooms, src/server/team-facts.js, src/server/channels-wiring.js).
// In this process, the product's own: the rule, the Task Group store and the channel store on disks of their own, the message groups' engine over them, the hub's wiring. Stood in for: the delivery ladder (it writes down whom it was asked to wake, and what for), a start, the clock.
//   ① who is in it is who is in the team · ② what each member keeps, and what one who left leaves behind · ③ the doors that say no · ④ the end of a team, and its return · ⑤ behind every change, and at the start
//   ⑥ what the members make among themselves is without the person, until the person joins · ⑦ who takes what the person writes to nobody by name · ⑧ a stopped one is started by it
// Run: node scripts/test-team-room.mjs
import { scratchDir, scratchHome, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { REPO, J } from './layout-dup-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url), at = (f) => path.join(REPO, f), load = (f) => require(at(f)), text = (f) => fs.readFileSync(at(f), 'utf8');
const { ok, report } = checker({ log: console.log.bind(console), err: console.error.bind(console) }), say = console.log.bind(console), same = (a, b) => J(a) === J(b);
process.env.HOME = scratchHome('troom-home');
const PF = 'src/team-room.js', CF = 'src/channel-groups.js', GF = 'src/server/groups-engine.js', FF = 'src/server/team-facts.js', WF = 'src/server/channels-wiring.js', SF = 'src/server/room-starts.js', G = load(CF), ROOM = load(PF), GE = load(GF), FACTS = load(FF), CS = load('src/channel-store.js'), ROSTER = load('src/server/roster-pass.js'), STARTS = load(SF), WO = load('src/write-origin.js');
const LOCK = load('src/claude-lock-capture.js'), { TaskGroupManager } = load('src/task-groups.js'), express = require('express');
const M = mutantCopies('team-room', REPO), cut = (f, from, to, name) => M.load(f, anchored(text(f), from, to, name), name);
/** `load` as it is with `own` in the place of the file `f` it asks */
const under = (f, own, asks) => { const was = [f, asks].map((x) => [at(x), require.cache[at(x)]]); try { require.cache[at(f)] = { id: at(f), filename: at(f), loaded: true, exports: own, children: [], paths: [] }; delete require.cache[at(asks)]; return require(at(asks)); } finally { for (const [k, m] of was) if (m) require.cache[k] = m; else delete require.cache[k]; } };
const id = (n) => `${String(n).repeat(8)}-0000-4000-8000-000000000000`, [LEAD, ONE, TWO, OUT, NEXT] = ['a', 'b', 'c', 'd', 'e'].map(id), key = (c) => `claude:${c}`, { OWNER } = G;
const NOON = Date.UTC(2026, 11, 20, 12), QUIET = { info() { }, warn() { }, error() { }, log() { } }, turn = () => new Promise((r) => setImmediate(r)), turns = async (until, n = 400) => { for (let i = 0; i < n && !until(); i++) await new Promise((r) => setTimeout(r, 5)); return until(); };

say('① who is in it');
{
  const team = (more) => ({ id: 'T-1', title: 'Harbour works', away: false, members: [LEAD, ONE], ...more }), make = () => 'g-0000000a', at0 = { at: NOON, make }, who = (g) => g.members.map((m) => m.member);
  const a = ROOM.settled(null, team(), at0), room = a.group;
  ok(same(who(room), [LEAD, ONE]) && room.team === 'T-1' && room.name === 'Harbour works' && room.createdBy === OWNER && G.validateGroup(room).ok && room.members.every((m) => m.joinedAt === NOON && m.notify === G.DEFAULT_NOTIFY && m.invitedBy === null), 'a team gets one room, by its name, with whoever is in it', room);
  ok(ROOM.settled(null, team({ members: [] }), at0) === null && ROOM.settled(null, team({ away: true }), at0) === null && ROOM.settled(null, null, at0) === null, 'a team with nobody in it yet has none, nor one that is put away, nor none at all');
  ok(ROOM.settled(room, team(), at0) === null && ROOM.settled(room, team({ members: [ONE, LEAD, LEAD] }), at0) === null, 'a room that stands as its team has it is not written, in whatever order the team names them');
  const more = ROOM.settled({ ...room, lastAt: NOON + 500 }, team({ members: [LEAD, TWO] }), at0); ok(same(who(more.group), [LEAD, TWO]) && same(more.entered, [TWO]) && same(more.left, [ONE]) && more.group.members[0] === room.members[0], 'one leaves and one comes: the row of whoever stays is the very same');
  ok(more.group.members[1].joinedAt === NOON + 501, 'whoever comes in is there from behind the newest line, also where the clock was set back', more.group.members[1]);
  const back = cut(PF, "const from = Math.max(at, (Number(room.lastAt) || 0) + 1),", 'const from = at,', 'from-the-clock-alone').settled({ ...room, lastAt: NOON + 500 }, team({ members: [LEAD, TWO] }), at0); ok(back.group.members[1].joinedAt <= NOON + 500, 'RED (the clock alone says from when): a clock that was set back hands the newcomer lines of before', back.group.members[1]);
  const crowd = Array.from({ length: 40 }, (_, i) => `m-${i}`), big = ROOM.settled(null, team({ members: crowd }), at0).group; ok(big.members.length === 40 && G.validateGroup(big).ok && !G.validateGroup({ ...big, team: null }).ok && !G.validateGroup({ ...room, team: 7 }).ok && !G.validateGroup({ ...room, pair: [LEAD, ONE] }).ok, 'the room holds as many as the team has, more than any other group may; no direct group is a team\'s');
  const g2 = { ...room, id: 'g-0000000b', team: 'T-2' }, plain = { ...room, id: 'g-0000000c', team: undefined }, all = { a: room, b: g2, c: plain }, due = (teams, P = ROOM) => P.due(all, teams, { at: NOON }).map((x) => `${x.team} ${x.room} ${x.to ? 'team' : 'gone'}`);
  ok(same(due([team(), team({ id: 'T-2' })]), []) && same(due([team({ title: 'Quay' }), team({ id: 'T-3' })]), ['T-1 g-0000000a team', 'T-3 null team', 'T-2 g-0000000b gone']) && ROOM.due({ c: plain }, [], { at: NOON }).length === 0, 'asked over all: the rooms that do not stand as their teams have them, the teams without one, the rooms whose team is gone; a group of nobody\'s team is never among them', due([team({ title: 'Quay' }), team({ id: 'T-3' })]));
}

let made = 0;
/** what a person does on the hub's own page: a press, in a chain of its own (src/write-origin.js) */
const press = (fn) => new Promise((done, not) => setImmediate(() => { Promise.resolve(fn(WO.pressOf({ headers: { 'sec-fetch-site': 'same-origin' } }))).then(done, not); }));
/** the delivery ladder: it writes down whom it was asked to wake, and with what; whoever does not run (`runs`) is not */
const ladder = (runs = () => true) => { const sent = [], turns = [], l = { sent, turns, emitPeerCard() { }, queuedEntries: () => [], owedEntries: () => [], flush() { }, endedEntries: () => [], deliverToConversation: async (cid, words, o) => { if (!runs(cid)) return { ok: false, notRunning: true, reason: 'it does not run' }; sent.push(cid); turns.push({ to: cid, words, for: o && o.spendReason }); return { ok: true, lane: 'socket' }; } }; for (const k of ['Carried', 'HandedBack', 'QueuedTaken', 'QueuedDropped', 'TurnStarted', 'QueuedFileState']) l[`on${k}`] = () => { }; return l; };
/** ONE HUB: the team «Harbour works» with a lead and one member, a third that has no id of its own yet, a fourth conversation outside. `E`: a changed copy of the engine · `wired`: the hub's own wiring (a changed copy, or true)
 *  asks behind each change of a Task Group; without it a leg asks itself (`settle`) · `dir`: a folder of a hub that ended · `x.starts`: every start that was asked for, ended by the leg (`x.runs(conversation)`: it runs and takes messages) */
async function hub({ E = GE, F = FACTS, wired = null, dir = scratchDir(`troom-${++made}`), team = true, held = null } = {}) {
  let wiring = null; const tg = new TaskGroupManager({ dataDir: dir, homeDir: path.join(dir, 'home'), onChange: () => { if (wiring) wiring.rosterChanged(); } });
  const active = new Map(), chat = (cid) => ({ agentToken: `vsst_${cid}`, backend: 'claude', mode: 'chat', claudeSessionId: cid, backendSessionId: cid, name: `name-${cid[0]}`, cwd: dir, clients: new Map(), sockName: `cw-${cid}`, pty: { write() { } } }); for (const c of [LEAD, ONE, TWO, OUT]) active.set(`w-${c[0]}`, chat(c));
  const open = () => { const T = tg.createTeam({ title: 'Harbour works' }).id; for (const k of [key(LEAD), key(ONE), 'webui:w-9']) tg.bind(T, k); tg.setTeamLead(T, key(LEAD)); const W = tg.create({ title: 'Work' }).id; for (const c of [LEAD, ONE, TWO, OUT]) tg.bind(W, key(c)); return T; };
  const x = { dir, tg, active, T: team ? open() : (tg.teams({ all: true })[0] || null), open, lines: [], casts: [], clock: { now: NOON }, unread: false }, log = (...a) => x.lines.push(a.join(' '));
  const keyOf = (s) => { const c = LOCK.addressableId(s); return c ? `${s.backend}:${c}` : null; }, R = ROSTER.sessionRoster({ sessions: () => active, tasks: () => tg, addressableId: LOCK.addressableId, statusKey: keyOf });
  x.starts = []; x.saved = {}; x.live = (cid) => [...active.values()].some((s) => s.backendSessionId === cid); x.stop = (...cids) => { for (const [w, s] of [...active]) if (cids.includes(s.backendSessionId)) active.delete(w); };
  const startMember = (k, name) => new Promise((end) => { x.starts.push({ key: k, name, end }); }); x.runs = async (cid) => { active.set(`w-${cid[0]}`, chat(cid)); x.starts.filter((s) => s.key === key(cid)).pop().end({ ok: true }); };
  const common = { teamOf: R.teamOf, ...F.teamsOver(() => (x.unread ? null : tg)), savedName: (cid) => x.saved[cid] || null, startMember, now: () => (x.clock.now += 1000), deliver: ladder((cid) => x.live(cid)) }; x.ladder = common.deliver;
  if (wired) {
    wiring = (wired === true ? load(WF) : wired).create({ ...common, app: express(), dataDir: dir, liveSessions: R.build, rosterFingerprint: R.fingerprint, readUserState: () => ({}), groupSetting: () => [], sweepGapMs: 0, bcastAll: (m) => x.casts.push(m) });
    try { wiring.channels.stop(); } catch { /* the channels' own round is no part of this */ }
    x.eng = wiring.groups; x.store = wiring.channels.store; x.wiring = wiring;
  } else {
    if (held) held(path.join(dir, 'channels'));
    x.store = CS.createChannelStore({ dir: path.join(dir, 'channels'), log: { ...QUIET, warn: log, error: log, log }, ...(held ? { heldRetry: { firstMs: 5, maxMs: 10 } } : {}) });
    x.eng = E.create({ ...common, store: x.store, broadcast: (m) => x.casts.push(m), roster: R.build, groupSetting: () => 'none', log: { ...QUIET, warn: log, log } });
  }
  x.room = () => Object.values(x.store.groups.live().groups).find((g) => g.team === x.T) || null; x.settle = () => x.eng.settleRooms(); x.row = (c) => { const g = x.room(); return g ? G.memberOf(g, c) : null; }; x.who = () => (x.room() || { members: [] }).members.map((m) => m.member[0]).join('');
  x.post = (from, words) => x.eng.post({ group: x.room().id, from, text: words }); x.press = (words, group = x.room().id) => press((pressed) => x.eng.post({ group, from: OWNER, text: words, pressed })); x.rowsOf = (vid, group = x.room().id) => { const r = x.eng.read({ by: OWNER, group }); return G.deliveryOf(r.group, r.records.find((q) => q.vendorId === vid || q.id === vid), { log: r.records }); }; x.told = async (cid) => { const r = x.eng.reportsForTurn(cid); await x.eng.commitReports(cid, r.marks); return r.text; };
  x.log = () => x.eng.read({ by: OWNER, group: x.room().id }).records.map((r) => `${(r.raw && r.raw.kind) || 'message'} ${r.text}`); return x;
}

say('② what a member keeps, and what one leaves behind');
{
  const x = await hub(), r = await x.settle(), g = x.room();
  ok(r.rooms.length === 1 && x.who() === 'ab' && g.name === 'Harbour works' && x.eng.get(g.id).team === x.T, 'the team\'s room stands, with everybody who has an id of its own', { who: x.who(), r });
  ok(x.eng.list().find((v) => v.id === g.id).unread === 0 && !x.log().length && !x.ladder.sent.length && !(await x.told(LEAD)), 'it opens empty: nothing unread for the person, no line, no turn, nothing told to anybody', { log: x.log(), sent: x.ladder.sent });
  const casts = x.casts.length, again = await x.settle(); ok(!again.rooms.length && x.casts.length === casts, 'asked again with nothing changed it writes nothing and tells no page');
  await x.post(OWNER, 'the quay is flooded'); const heard = await x.told(LEAD), mark = x.row(LEAD).reportedUpTo; x.tg.bind(x.T, key(TWO)); await x.settle();
  ok(/the quay is flooded/.test(heard) && x.who() === 'abc' && x.row(LEAD).reportedUpTo === mark && !(await x.told(LEAD)), 'a member comes in: whoever was there keeps its place, and is told nothing twice', { mark, row: x.row(LEAD) });
  ok(!(await x.told(TWO)) && x.eng.read({ by: TWO, group: g.id }).records.length === 1, 'the newcomer is handed none of the older lines, and may read them');
  await x.post(OWNER, 'pumps at nine'); ok(/pumps at nine/.test(await x.told(TWO)), '…and hears what is said from then on');
  x.tg.unbind(x.T, key(ONE)); await x.settle(); const page = x.eng.read({ by: OWNER, group: g.id }), said = page.records.find((q) => q.text === 'pumps at nine'), line = G.deliveryOf(page.group, said, { log: page.records }).find((d) => d.member === ONE);
  ok(x.who() === 'ac' && x.log().filter((l) => /^leave name-b left$/.test(l)).length === 1 && line && line.state === 'left', 'one is taken out of the team: it is out of the room, the log says so, and a line it never got says that it had left', { log: x.log(), line });
  const no = await x.post(ONE, 'still here?'), look = x.eng.read({ by: ONE, group: g.id }); ok(!no.ok && no.code === 'not-found' && !look.ok, '…and it neither writes there nor reads there', no); x.store.close();
}
{
  const x = await hub(); x.tg.bind(x.T, key(TWO)); await x.settle(); await x.eng.onConversationEnded(TWO); x.tg.unbind(x.T, key(TWO)); await x.settle(); const l = x.log(); ok(x.who() === 'ab' && l.length === 1 && /^ended /.test(l[0]), 'a member whose conversation was archived: its end is said once, not a second time as a leaving', l);
  const twice = await hub({ E: cut(GF, "          if (endedOf(cid)) continue;\n          const name = displayName(was, cid)", "          const name = displayName(was, cid)", 'an-end-is-said-twice') }); twice.tg.bind(twice.T, key(TWO)); await twice.settle(); await twice.eng.onConversationEnded(TWO); twice.tg.unbind(twice.T, key(TWO)); await twice.settle(); ok(twice.log().length === 2, 'RED (the end is not asked): the room says it twice', twice.log()); x.store.close(); twice.store.close();
}
{
  // (the change as the hub makes it: the Task Groups first, the message groups in the same turn; the room is asked about in the next)
  const on = async (x) => { await x.settle(); await x.post(OWNER, 'the quay is flooded'); await x.told(ONE); const mark = x.row(ONE).reportedUpTo; const s = x.active.get('w-b'); s.claudeSessionId = s.backendSessionId = NEXT; x.tg.rekeyConversation(key(ONE), key(NEXT), { at: NOON }).tell(); x.eng.conversationMoved(ONE, NEXT); await x.settle(); return { mark, row: x.row(NEXT), who: x.who(), log: x.log() }; };
  const x = await hub(), r = await on(x); ok(r.who === 'ae' && r.row.reportedUpTo === r.mark && same(r.row.was, [ONE]) && r.log.length === 1, 'a member goes on under another id: the same row with all it holds, nobody left and nobody came', r); x.store.close();
}

{
  const x = await hub(), called = (c) => x.eng.list().find((g) => g.id === x.room().id).members.find((m) => m.member === c).name; await x.settle(); x.active.get('w-b').name = 'the pumps'; await x.settle(); x.stop(LEAD, ONE); await x.settle();
  ok(called(ONE) === 'the pumps' && called(LEAD) === 'name-a', 'one that is stopped keeps the name it had when it ran last', [called(LEAD), called(ONE)]); x.saved[ONE] = 'the big pumps'; await x.settle(); ok(called(ONE) === 'the big pumps' && called(LEAD) === 'name-a', '…and gets the one the person gives it meanwhile', called(ONE));
  const mute = await hub({ E: cut(GF, 'const calledNow = (cid) => {', 'const calledNow = () => null, unused = (cid) => {', 'no-name-is-kept') }); await mute.settle(); mute.stop(ONE); const seen = mute.eng.list().find((g) => g.id === mute.room().id).members.find((m) => m.member === ONE).name; ok(seen === ONE.slice(0, 8), 'RED (the room keeps no name): the person reads eight signs of an id where a name stood', seen); x.store.close(); mute.store.close();
}

say('③ the doors that say no');
{
  const x = await hub(); await x.settle(); const gid = x.room().id, was = J(x.room()), E = x.eng;
  const no = { invite: await E.invite({ by: OWNER, group: gid, members: [OUT] }), byMember: await E.invite({ by: LEAD, group: gid, members: [OUT] }), kick: await E.kick({ by: OWNER, group: gid, member: ONE }), leave: await E.leave({ by: ONE, group: gid }), rename: await E.rename({ by: OWNER, group: gid, name: 'Quay' }), archive: await E.archive({ by: OWNER, group: gid }) };
  ok(Object.values(no).every((r) => !r.ok && r.code === 'team-room' && /is the room of a team/.test(r.error)) && J(x.room()) === was, 'nobody is let in or put out at the room itself, nobody leaves, renames or archives it: each says that the team decides, and nothing moved', no);
  ok(G.ERROR_CODES.includes('team-room') && (await E.setNotify({ by: ONE, group: gid, notify: 'mention' })).ok && x.row(ONE).notify === 'mention', 'how it is woken is still each member\'s own');
  const plain = await E.create({ name: 'quay', by: LEAD, members: [ONE] }), put = await E.invite({ by: LEAD, group: plain.group.id, members: [TWO] }), names = await E.rename({ by: LEAD, group: plain.group.id, name: 'pier' }); ok(plain.ok && put.ok && names.ok && !('team' in plain.group), 'any other group is as it was', { put, names });
  const open = cut(CF, "  { const no = ofTeam(group, WHO_IS_IN); if (no) return no; }\n  if (group.pair)", '  if (group.pair)', 'a-room-takes-guests'), t = open.addMember(x.room(), { member: OUT, by: OWNER, at: NOON }); ok(t.group && t.group.members.length === 3, 'RED (the door does not ask): somebody who is not of the team sits in its room', t.error); x.store.close();
}

say('④ its end, and its return');
{
  const x = await hub(); await x.settle(); await x.post(OWNER, 'the quay is flooded'); await x.told(LEAD); const gid = x.room().id, mark = x.row(LEAD).reportedUpTo;
  x.tg.update(x.T, { title: 'Pier works' }); await x.settle(); ok(x.room().name === 'Pier works' && x.log().length === 1, 'the team gets another name: so does its room, and no line says so', x.log());
  x.tg.update(x.T, { archived: true }); await x.settle(); const shut = await x.post(OWNER, 'anybody?'), read = x.eng.read({ by: OWNER, group: gid });
  ok(x.room().archivedAt && !x.eng.listFor(LEAD).some((g) => g.id === gid) && !shut.ok && read.ok && read.records.length === 1, 'the team is put away: its room is, nobody is told of it any more or writes there, and the person still reads it', { shut, at: x.room().archivedAt });
  x.tg.update(x.T, { archived: false }); await x.settle(); ok(!x.room().archivedAt && x.room().id === gid && x.row(LEAD).reportedUpTo === mark && x.who() === 'ab', 'it comes back: the same room, and everybody in it has the place it had', x.room());
  x.tg.remove(x.T); await x.settle(); ok(x.room().archivedAt && x.eng.read({ by: OWNER, group: gid }).records.length === 1, 'the team is deleted: the room is put away with what was said in it'); x.store.close();
  const y = await hub(); await y.settle(); y.unread = true; const r = await y.settle(); ok(!r.rooms.length && !y.room().archivedAt, 'while the Task Groups are not read no room is touched');
  const blind = await hub({ F: cut(FF, 'const tk = read(); if (!tk) return null;', 'const tk = read(); if (!tk) return [];', 'unread-is-no-team') }); await blind.settle(); blind.unread = true; await blind.settle(); ok(!!blind.room().archivedAt, 'RED (not read reads as «no team»): every room is put away'); y.store.close(); blind.store.close();
}

say('⑤ behind every change, and at the start');
{
  const x = await hub({ wired: true }), first = await turns(() => x.room()); ok(first && x.who() === 'ab', 'a team that was there before the hub had rooms gets its own at the start, empty', x.who());
  x.tg.bind(x.T, key(TWO)); ok(await turns(() => x.who() === 'abc'), 'somebody is taken into the team: the room follows, nobody asks for it', x.who()); await x.post(OWNER, 'the quay is flooded'); await x.told(ONE); const mark = x.row(ONE).reportedUpTo;
  { const s = x.active.get('w-b'); s.claudeSessionId = s.backendSessionId = NEXT; } x.tg.rekeyConversation(key(ONE), key(NEXT), { at: NOON }).tell(); x.eng.conversationMoved(ONE, NEXT); await turns(() => x.row(NEXT)); for (let i = 0; i < 5; i++) await turn();
  ok(x.row(NEXT) && x.row(NEXT).reportedUpTo === mark && !x.log().some((l) => /left/.test(l)), 'a member goes on under another id, through the hub\'s own wiring: its row goes along, whichever store heard of it first', { row: x.row(NEXT), log: x.log() });
  const n = x.casts.filter((m) => m.type === 'channel-groups-updated').length; for (let i = 0; i < 20; i++) x.wiring.rosterChanged(); for (let i = 0; i < 10; i++) await turn(); ok(x.casts.filter((m) => m.type === 'channel-groups-updated').length === n, 'the list of conversations moves twenty times: the room is not written, no page hears of it'); x.wiring.shutdown();
  const soon = await hub({ wired: cut(WF, 'roomsAsked = true; setImmediate(() => { roomsAsked = false; Promise.resolve().then(() => groups.settleRooms())', 'roomsAsked = true; (() => { roomsAsked = false; Promise.resolve(groups.settleRooms())', 'in-the-very-turn') }).catch((e) => e);
  if (soon instanceof Error) ok(false, 'the copy that asks in the very turn could not be made', soon.message);
  else {
    await turns(() => soon.room()); await soon.post(OWNER, 'the quay is flooded'); await soon.told(ONE); const had = soon.row(ONE).reportedUpTo; { const s = soon.active.get('w-b'); s.claudeSessionId = s.backendSessionId = NEXT; } soon.tg.rekeyConversation(key(ONE), key(NEXT), { at: NOON }).tell(); soon.eng.conversationMoved(ONE, NEXT); await turns(() => soon.row(NEXT));
    ok(soon.row(NEXT) && soon.row(NEXT).reportedUpTo !== had, 'RED (asked in the very turn of the change): the old name is put out and the new one let in, and what it was told is forgotten', soon.row(NEXT)); soon.wiring.shutdown();
  }
}
{
  const x = await hub(); await x.settle(); await x.post(OWNER, 'the quay is flooded'); await x.told(LEAD); await x.store.groups.update(() => { }); const was = J(x.room()); x.store.close();
  const y = await hub({ dir: x.dir, team: false }), r = await y.settle(); ok(y.T === x.T && !r.rooms.length && J(y.room()) === was, 'the hub starts again: the room stands as it was, and nothing is written', { r, is: J(y.room()), was }); y.store.close();
  // the groups' file cannot be read at the start (a folder stands in its place), and the team changes meanwhile
  const file = path.join(x.dir, 'channels', 'groups.json'), z = await hub({ dir: x.dir, team: false, held: () => { fs.renameSync(file, `${file}.kept`); fs.mkdirSync(file); } }), shut = await z.settle(); z.tg.bind(z.T, key(TWO)); await z.settle();
  const before = shut.paused === true && fs.statSync(file).isDirectory(); fs.rmdirSync(file); fs.renameSync(`${file}.kept`, file); const after = await turns(() => z.who() === 'abc'); ok(before && after && z.row(LEAD).reportedUpTo === JSON.parse(was).members[0].reportedUpTo, 'the groups\' file cannot be read: nothing is opened in its place, and what changed meanwhile follows once it reads', { shut, who: z.who() }); z.store.close();
}
say('⑥ a group the person is not in');
{
  const x = await hub(), E = x.eng, W = await import(pathToFileURL(at('src/lib/channel-words.js')).href), seen = (gid) => E.list().find((g) => g.id === gid); x.tg.bind(x.T, key(TWO));
  const own = await E.create({ name: 'fields', by: ONE, members: [TWO] }), gid = own.group.id, pair = await E.sendToAgent({ from: LEAD, to: ONE, text: 'the pumps, please' }); await E.post({ group: gid, from: ONE, text: 'nine or ten?' });
  const read = E.read({ by: OWNER, group: gid }); ok(own.group.person === false && seen(gid).unread === 0 && seen(pair.group.id).person === false && seen(pair.group.id).unread === 0 && read.ok && read.records.some((r) => r.text === 'nine or ten?'), 'what the members of one team make among themselves, a direct talk too, counts nothing for the person, who may read it', { own: own.group, pair: seen(pair.group.id) });
  const AR = load('src/agent-routes.js'), told = AR.msgGroupsAnswer(E.listFor(ONE)).find((g) => g.id === gid), made2 = AR.msgGroupOpAnswer('create', own); ok(told.person === false && made2.group.person === false && /personWords\(g\)/.test(text('data/bin/vibespace-msg')), 'an agent hears that the person is not in it, where it makes one and where it lists its own', { told, made2: made2.group });
  const mixed = await E.create({ name: 'quay', by: LEAD, members: [OUT] }), mine = await E.create({ name: 'pier', by: OWNER, members: [ONE, TWO] }); ok(!('person' in mixed.group) && seen(mixed.group.id).unread > 0 && !('person' in mine.group), 'with somebody from outside, or made by the person: a group like any other', { mixed: mixed.group, mine: mine.group });
  const inn = await E.setPerson({ by: OWNER, group: gid, into: true }); await E.post({ group: gid, from: TWO, text: 'ten' }); ok(inn.ok && seen(gid).person === true && seen(gid).unread === 1, 'the person joins: what was said before counts as read, and what comes is counted', seen(gid));
  const out = await E.setPerson({ by: OWNER, group: gid, into: false }); ok(out.ok && seen(gid).unread === 0 && seen(gid).person === false, '…and leaves again'); await E.post({ group: gid, from: OWNER, text: 'make it nine' }); ok(seen(gid).person === true, 'whoever writes in it is in it');
  await E.setPerson({ by: OWNER, group: gid, into: false }); await E.post({ group: gid, from: ONE, text: 'nine it is' }); const brought = await E.setPerson({ by: ONE, group: gid, into: true }); ok(brought.ok && seen(gid).unread === 1, 'a member brings the person in: the one line that says so is new, not all that was said before', seen(gid));
  const no = { out: await E.setPerson({ by: ONE, group: gid, into: false }), stranger: await E.setPerson({ by: OUT, group: gid, into: true }), any: await E.setPerson({ by: OWNER, group: mine.group.id, into: false }), again: await E.setPerson({ by: OWNER, group: gid, into: true }) }; await x.settle(); no.room = await E.setPerson({ by: OWNER, group: x.room().id, into: false });
  ok(no.out.code === 'not-allowed' && no.stranger.code === 'not-found' && no.any.code === 'not-allowed' && no.again.noop === 'unchanged' && no.room.code === 'not-allowed' && /always in the room/.test(no.room.error), 'no agent puts the person out; nobody leaves the team\'s room or any other group; a second time is nothing', no);
  await E.setPerson({ by: OWNER, group: gid, into: false }); x.tg.unbind(x.T, key(TWO)); const guest = await E.invite({ by: OWNER, group: gid, members: [OUT] }); ok(guest.ok && !('person' in guest.group), 'somebody from outside comes in: the person is in it as in every group', guest.group);
  const words = [{ kind: 'person', in: true, own: true }, { kind: 'person', in: false, own: true }, { kind: 'person', in: true }].map((r) => W.groupSysWords(r, 'name-b', '')); ok(same(words, ['name-b joined the group', 'name-b left the group', 'name-b brought you into the group']) && E.read({ by: OWNER, group: gid }).records.filter((r) => r.raw && r.raw.kind === 'person').map((r) => W.groupSysWords(r.raw, 'x', '')).filter(Boolean).length === 6, 'each of these lines has its words on the page', words);
  const loud = await hub({ E: cut(GF, 'const ownerUnread = (g) => (G.personIn(g) ? unreadFor(g, G.OWNER, ownerReadOf(g.id)) : 0);', 'const ownerUnread = (g) => unreadFor(g, G.OWNER, ownerReadOf(g.id));', 'counted-all-the-same') }), lg = await loud.eng.sendToAgent({ from: LEAD, to: ONE, text: 'the pumps, please' }); ok(loud.eng.list().find((g) => g.id === lg.group.id).unread > 0, 'RED (it is not asked who is in it): what two members say to each other counts as unread for the person');
  const deaf = await hub({ E: cut(GF, 'if (!mine) ownerSaw(gr, t.group);', '', 'all-of-it-is-new') }); const dg = await deaf.eng.sendToAgent({ from: LEAD, to: ONE, text: 'the pumps, please' }); await deaf.eng.setPerson({ by: ONE, group: dg.group.id, into: true }); ok(deaf.eng.list().find((g) => g.id === dg.group.id).unread > 1, 'RED (nothing counts as read at the coming in): the person finds every old line as new'); for (const h of [x, loud, deaf]) h.store.close();
}
say('⑦ who takes what the person writes to nobody by name');
{
  const g = (more) => ({ id: 'g-0000000a', name: 'fields', createdBy: ONE, members: [LEAD, ONE, TWO].map((m) => ({ member: m, notify: 'mention', joinedAt: NOON })), ...more }), quiet = (c, more) => { const x = g(more); G.memberOf(x, c).notify = 'mute'; return x; }, of = (x, lead = LEAD, M2 = G) => M2.takerOf(x, lead);
  ok(of(g({ team: 'T-1', createdBy: OWNER })) === LEAD && of(g({ team: 'T-1', createdBy: OWNER }), null) === null && of(g({ team: 'T-1', createdBy: OWNER }), OUT) === null && of(quiet(LEAD, { team: 'T-1', createdBy: OWNER })) === null, 'in the room of the whole team its lead takes it; nobody where nobody leads, where the lead is not in it, or wants to hear nothing');
  ok(of(g({ person: false })) === ONE && of(quiet(ONE, { person: true })) === LEAD && of(quiet(ONE, { person: true }), OUT) === null && of(g({ person: true, createdBy: OUT })) === LEAD, 'in a group of its members whoever made it takes it; else the lead, where the lead is in it');
  ok(of(g()) === null && of(g({ createdBy: OWNER })) === null && of(null) === null, 'in any other group nobody does');
  const alone = cut(CF, 'return (group.team ? null : may(group.createdBy)) || may(lead);', 'return may(lead);', 'the-lead-alone'); ok(of(g({ person: false }), OUT, alone) === null, 'RED (whoever made it is not asked): in a group without the lead nobody takes it');
}
{
  const x = await hub(), W = await import(pathToFileURL(at('src/lib/channel-groups-view.js')).href), E = x.eng, seen = (gid) => E.list().find((v) => v.id === gid), last = () => x.ladder.turns.at(-1), told = (r) => r.woke.map((w) => `${w.member[0]} ${w.why}`).join(' '); x.tg.bind(x.T, key(TWO)); await x.settle(); const room = x.room().id;
  const plan = W.wakePreview(seen(room), 'the quay is flooded').map((p) => `${p.member[0]} ${p.why}`).join(' '), r = await x.press('the quay is flooded');
  ok(seen(room).taker === LEAD && told(r) === 'a taker' && plan === told(r) && last().to === LEAD && last().for === 'owner-group-wake' && r.message.raw.for === LEAD, 'the person names nobody in the team\'s room: the lead is woken by it, alone, as the page counts before it is sent', { plan, r });
  ok(/The user wrote here and named nobody: it is yours to take/.test(last().words) && /\[names nobody: yours to take\]/.test(last().words) && /\[names nobody: for name-a\]/.test(await x.told(ONE)), 'the lead reads that it is its to take; whoever else reads the line, that somebody took it', last().words);
  const named = 'pumps at nine, @name-b', byName = W.wakePreview(seen(room), named).map((p) => `${p.member[0]} ${p.why}`).join(' '), r2 = await x.press(named); ok(told(r2) === 'b mention' && byName === told(r2) && !('for' in r2.message.raw) && !/names nobody/.test(last().words), 'the person names one: that one alone', { byName, r2 });
  const n = x.ladder.sent.length, r3 = await x.post(ONE, 'nine it is'); ok(!r3.woke.length && !('for' in r3.message.raw) && x.ladder.sent.length === n, 'a member that names nobody wakes nobody, here as anywhere', r3);
  const own = await E.create({ name: 'fields', by: ONE, members: [TWO] }), r4 = await x.press('make it ten', own.group.id), mixed = await E.create({ name: 'quay', by: LEAD, members: [OUT] }), r5 = await x.press('anybody?', mixed.group.id);
  ok(told(r4) === 'b taker' && seen(own.group.id).taker === ONE && !r5.woke.length && !('taker' in seen(mixed.group.id)) && !('for' in r5.message.raw), 'in a group of two members whoever made it; in a group with somebody from outside nobody, as ever', { r4, r5 });
  await E.setNotify({ by: LEAD, group: room, notify: 'mute' }); const r6 = await x.press('is that right?'); ok(!r6.woke.length && seen(room).taker === null && !W.wakePreview(seen(room), 'x').length, 'the lead wants to hear nothing of the room: nobody is woken, and the page counts nobody', r6);
  const deaf = await hub({ E: cut(GF, 'const taker = from === G.OWNER && !mentions.length ? takerIn(g) : null,', 'const taker = null,', 'nobody-takes-it') }); await deaf.settle(); const d = await deaf.press('the quay is flooded'); ok(!d.woke.length, 'RED (it is not asked who takes it): the person writes to the whole team and nobody wakes', d); x.store.close(); deaf.store.close();
}
{
  const x = await hub({ wired: true }); await turns(() => x.room()); const room = x.room().id, seen = () => x.eng.list().find((v) => v.id === room), r = await x.press('the quay is flooded'), at0 = x.casts.length;
  x.tg.setTeamLead(x.T, key(ONE)); const heard = await turns(() => x.casts.slice(at0).some((m) => m.type === 'channel-groups-updated' && (m.groups || []).some((v) => v.id === room && v.taker === ONE)));
  const r2 = await x.press('and now?'), page = x.eng.read({ by: OWNER, group: room }).records; ok(heard && r.message.raw.for === LEAD && r2.woke[0].member === ONE && page.find((q) => q.text === 'the quay is flooded').raw.for === LEAD, 'another leads: every page hears who takes it from now on, and what was taken before says still by whom', { heard, view: seen().taker, r2 });
  { const s = x.active.get('w-b'); s.claudeSessionId = s.backendSessionId = NEXT; } x.tg.rekeyConversation(key(ONE), key(NEXT), { at: NOON }).tell(); x.eng.conversationMoved(ONE, NEXT); await turns(() => x.row(NEXT)); const after = x.eng.read({ by: OWNER, group: room }).records.find((q) => q.text === 'and now?'); ok(after.raw.for === NEXT && seen().taker === NEXT, '…and goes on under another id: it is the one that took it', { after, taker: seen().taker }); x.wiring.shutdown();
}

say('⑧ a stopped one is started by it');
{
  const x = await hub(), W = await import(pathToFileURL(at('src/lib/channel-words.js')).href), E = x.eng, state = (r, c = LEAD) => { const d = x.rowsOf(r.message.vendorId).find((q) => q.member === c); return { state: d.state, start: d.start || null, words: W.deliveryRowText(d) }; }; x.tg.bind(x.T, key(TWO)); await x.settle();
  const wide = await E.create({ name: 'quay', by: TWO, members: [ONE, OUT] }), own = await E.create({ name: 'pier', by: TWO, members: [LEAD] }); x.stop(LEAD, ONE); for (const l of [x.ladder.sent, x.ladder.turns, x.casts]) l.length = 0;
  const r = await x.press('the quay is flooded'), during = state(r); ok(r.ok && !r.woke.length && !r.refused.length && same(r.starting.map((s) => `${s.member[0]} ${s.why}`), ['a taker']) && same(x.starts.map((s) => [s.key, s.name]), [[key(LEAD), 'name-a']]) && during.start.state === 'starting' && during.words === 'Starting name-a…', 'the lead is stopped and the person writes to the whole team: the lead is started, it alone, and the message says so', { r, during, starts: x.starts.length });
  const r2 = await x.press('and the pumps?'); ok(x.starts.length === 1 && r2.starting.length === 1 && !x.ladder.sent.length, 'the person writes again meanwhile: no second start'); await x.runs(LEAD); await turns(() => x.ladder.sent.length); for (let i = 0; i < 20; i++) await turn();
  const [one] = x.ladder.turns; ok(x.ladder.turns.length === 1 && one.to === LEAD && one.for === 'owner-group-wake' && /the quay is flooded/.test(one.words) && /and the pumps\?/.test(one.words) && [r, r2].every((q) => !state(q).start && state(q).state !== 'waiting') && !x.casts.some((m) => m.type === 'server-notice'), 'it runs: one turn carries both, for the person\'s press, and nothing is left of the start', { turns: x.ladder.turns, r: state(r), r2: state(r2) });
  const n = x.starts.length, none = { member: await x.post(TWO, 'are you there, @name-b?'), pressless: await x.post(OWNER, 'are you there, @name-b?') }, out = await x.press('are you there, @name-b?', wide.group.id);
  const asked = await press((pressed) => E.invite({ by: OWNER, group: own.group.id, members: [ONE], pressed })); ok(x.starts.length === n && ![none.member, none.pressless, out].some((q) => (q.starting || []).length) && out.refused.length === 1 && asked.ok, 'nobody else starts one: no member, no line of the person\'s without a press, no group with somebody from outside, no invitation', { none, out, asked });
  await E.onConversationEnded(ONE); const gone = await x.press('are you there, @name-b?'); ok(x.starts.length === n && !(gone.starting || []).length, 'one whose conversation was archived is not started either', gone);
  const any = await hub({ E: cut(GF, '|| !isPress(pressed) || (joins', '|| (joins', 'no-press-asked') }); await any.settle(); any.stop(LEAD); await any.post(OWNER, 'the quay is flooded'); ok(any.starts.length === 1, 'RED (a press is not asked for): a line that nobody pressed starts a program');
  const all = await hub({ E: cut(GF, "if (!G.ofOneTeam(g) || !isMessage(rec)", 'if (!isMessage(rec)', 'in-any-group') }); const ag = await all.eng.create({ name: 'quay', by: LEAD, members: [ONE, OUT] }); all.stop(ONE); await all.press('are you there, @name-b?', ag.group.id); ok(all.starts.length === 1, 'RED (it is not asked whose group it is): one starts from any group'); for (const h of [x, any, all]) h.store.close();
}
{
  const x = await hub(), W = await import(pathToFileURL(at('src/lib/channel-words.js')).href), row = (r) => x.rowsOf(r.message.vendorId).find((q) => q.member === LEAD), notes = () => x.casts.filter((m) => m.type === 'server-notice'), settled = () => turns(() => row(r).start && row(r).start.state === 'failed'); await x.settle(); x.stop(LEAD);
  let r = await x.press('the quay is flooded'); x.starts[0].end({ ok: false, code: 'no_mode_fits', why: 'none of its modes fits' }); await settled(); const words = W.deliveryRowText(row(r)); ok(words === 'name-a was not started, and your message waits for it. No permission mode of its agent fits what you allow this team.' && notes().length === 1 && notes()[0].text === words && notes()[0].i18n.key === STARTS.sayOf('x').key.replace(': {why}', '.') && !x.ladder.sent.length, 'it was not started: the line under the message says why, and a notice of its own', { words, notes: notes() });
  r = await x.press('once more'); ok(x.starts.length === 2 && row(r).start.state === 'starting', 'the person writes again: it is tried again'); x.starts[1].end({ ok: false, started: true, code: 'inbox_not_open', why: 'late' }); x.active.set('w-a', { ...x.active.get('w-b'), claudeSessionId: LEAD, backendSessionId: LEAD, name: 'name-a' }); await settled();
  ok(/^name-a runs again, but your message has not reached it: it reads it on its next turn\. It took no message for a minute/.test(W.deliveryRowText(row(r))) && notes().length === 2, 'it runs, and took nothing for a minute: that is said, not that it does not run', W.deliveryRowText(row(r))); await x.told(LEAD); ok(!row(r).start && row(r).state !== 'waiting', '…and its next turn carries it');
  x.stop(LEAD); r = await x.press('and now?'); x.starts[2].end({ ok: false, code: 'something_new', why: 'the disk is full' }); await settled(); ok(W.deliveryRowText(row(r)) === 'name-a was not started, and your message waits for it: the disk is full', 'a reason without a sentence of its own is said in its own words', W.deliveryRowText(row(r)));
  x.active.set('w-a', { ...x.active.get('w-b'), claudeSessionId: LEAD, backendSessionId: LEAD, name: 'name-a' }); ok(!x.eng.list().find((v) => v.id === x.room().id).members.find((m) => m.member === LEAD).start, 'the person resumes it from its window: nothing is said of the start any more');
  const twice = await hub({ E: under(SF, cut(SF, 'const s = stands.get(k(gid, member)); return !s ? null', 'const s = null; return !s ? null', 'nothing-is-kept'), GF) }); await twice.settle(); twice.stop(LEAD); const t = await twice.press('the quay is flooded'), td = twice.rowsOf(t.message.vendorId).find((q) => q.member === LEAD); ok(!td.start, 'RED (what stands of a start is not told): the line says no more than that it is stopped', td); x.store.close(); twice.store.close();
  const D = await Promise.all(['zh', 'ja'].map(async (l) => (await import(pathToFileURL(at(`src/lib/i18n-${l}.js`)).href)).default)), keys = [...Object.values(STARTS.WHY), STARTS.sayOf('x', { code: 'agent_off' }).key, STARTS.sayOf('x', { why: 'y' }).key, STARTS.sayOf('x', { started: true, code: 'inbox_gone' }).key, STARTS.sayOf('x', { started: true, why: 'y' }).key];
  ok(load('src/team-opening.js').START_CODES.every((c) => STARTS.WHY[c]) && keys.every((k) => D.every((d) => typeof d[k] === 'string')), 'every reason a team can refuse a start for has its sentence, in each language', keys.filter((k) => !D.every((d) => typeof d[k] === 'string')));
}
{
  const asks = [], box = [], road = (S = STARTS, more = {}) => S.roadOver({ reopen: async (item, o) => { asks.push({ item, by: o.by }); return { ok: true, sessionId: 'w-1' }; }, inboxOf: (cid, sid) => { box.push(`${cid[0]} ${sid}`); return box.length < 3 ? null : { open: true }; }, factsOf: async () => ({ cwd: '/work/quay', hostId: null }), sleep: async () => { }, ...more }), start = road(), [a, b] = await Promise.all([start(key(LEAD), 'name-a'), start(key(LEAD), 'name-a')]);
  ok(a.ok && b.ok && asks.length === 1 && same(asks[0], { item: { sessionKey: key(LEAD), sessionName: 'name-a', cwd: '/work/quay' }, by: null }) && same(box, ['a w-1', 'a w-1', 'a w-1']), 'the road of a reply in For you, as the person: one start for two that ask at once, and it has started when its agent takes messages', { asks, box }); await start(key(LEAD)); ok(asks.length === 2, '…and once it is over the next one is a start of its own');
  const no = { code: await road(STARTS, { reopen: async () => ({ ok: false, code: 'team_here_only', why: 'elsewhere' }) })(key(LEAD)), threw: await road(STARTS, { reopen: async () => { throw new Error('the disk is full'); } })(key(LEAD)), gone: await road(STARTS, { inboxOf: () => ({ gone: true }) })(key(LEAD)), never: await road(STARTS, { inboxOf: () => ({ never: true, why: 'it takes none' }) })(key(LEAD)), blind: await road()('nothing') };
  ok(!no.code.ok && no.code.code === 'team_here_only' && !no.code.started && no.threw.why === 'the disk is full' && no.gone.code === 'inbox_gone' && no.gone.started === false && no.never.started === true && no.never.code === 'no_mid_session' && !no.blind.ok, 'a start that is refused or throws, a program that ends again, one that takes nothing: each comes back as what it is', no);
  asks.length = 0; const twice = road(cut(SF, 'if (!under.has(key)) under.set(', 'under.set(', 'each-its-own')); await Promise.all([twice(key(LEAD)), twice(key(LEAD))]); ok(asks.length === 2, 'RED (nobody asks whether one is under way): two starts of one conversation');
  ok(/roadOver\(\{ reopen: \(item, o\) => deliveryWakeSeams\.reopen\(item, o\), inboxOf: deliveryWakeSeams\.inboxOf,/.test(text('src/server/mounts-plugins-wiring.js')) && /\.\.\.teamFacts\b|teamsOver\(/.test(text('server.js')) && /\bstartMember\b/.test(text('server.js')), 'the hub hands the engine that road, over the same seams as the line its deliveries wait in');
}
report();
