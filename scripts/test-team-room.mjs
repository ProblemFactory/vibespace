#!/usr/bin/env node
// test-team-room — THE ROOM OF A TEAM (row B-5418, 主开发 r18281 / r18284, lane bl-design; src/team-room.js, src/channel-groups.js, src/server/groups-engine.js settleRooms, src/server/team-facts.js, src/server/channels-wiring.js).
// In this process, the product's own: the rule, the Task Group store and the channel store on disks of their own, the message groups' engine over them, the hub's wiring. Stood in for: the delivery ladder (it writes down whom it was asked to wake), the clock.
//   ① who is in it is who is in the team · ② what each member keeps, and what one who left leaves behind · ③ the doors that say no · ④ the end of a team, and its return · ⑤ behind every change, and at the start
//   ⑥ what the members make among themselves is without the person, until the person joins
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
const PF = 'src/team-room.js', CF = 'src/channel-groups.js', GF = 'src/server/groups-engine.js', FF = 'src/server/team-facts.js', WF = 'src/server/channels-wiring.js', G = load(CF), ROOM = load(PF), GE = load(GF), FACTS = load(FF), CS = load('src/channel-store.js'), ROSTER = load('src/server/roster-pass.js');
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
/** the delivery ladder: it writes down whom it was asked to wake, and nobody is */
const ladder = () => { const sent = [], l = { sent, emitPeerCard() { }, queuedEntries: () => [], owedEntries: () => [], flush() { }, endedEntries: () => [], deliverToConversation: async (cid) => { sent.push(cid); return { ok: true, lane: 'socket' }; } }; for (const k of ['Carried', 'HandedBack', 'QueuedTaken', 'QueuedDropped', 'TurnStarted', 'QueuedFileState']) l[`on${k}`] = () => { }; return l; };
/** ONE HUB: the team «Harbour works» with a lead and one member, a third that has no id of its own yet, a fourth conversation outside. `E`: a changed copy of the engine · `wired`: the hub's own wiring (a changed copy, or true)
 *  asks behind each change of a Task Group; without it a leg asks itself (`settle`) · `dir`: a folder of a hub that ended */
async function hub({ E = GE, F = FACTS, wired = null, dir = scratchDir(`troom-${++made}`), team = true, held = null } = {}) {
  let wiring = null; const tg = new TaskGroupManager({ dataDir: dir, homeDir: path.join(dir, 'home'), onChange: () => { if (wiring) wiring.rosterChanged(); } });
  const active = new Map(), chat = (cid) => ({ agentToken: `vsst_${cid}`, backend: 'claude', mode: 'chat', claudeSessionId: cid, backendSessionId: cid, name: `name-${cid[0]}`, cwd: dir, clients: new Map(), sockName: `cw-${cid}`, pty: { write() { } } }); for (const c of [LEAD, ONE, TWO, OUT]) active.set(`w-${c[0]}`, chat(c));
  const open = () => { const T = tg.createTeam({ title: 'Harbour works' }).id; for (const k of [key(LEAD), key(ONE), 'webui:w-9']) tg.bind(T, k); tg.setTeamLead(T, key(LEAD)); const W = tg.create({ title: 'Work' }).id; for (const c of [LEAD, ONE, TWO, OUT]) tg.bind(W, key(c)); return T; };
  const x = { dir, tg, active, T: team ? open() : (tg.teams({ all: true })[0] || null), open, lines: [], casts: [], clock: { now: NOON }, unread: false }, log = (...a) => x.lines.push(a.join(' '));
  const keyOf = (s) => { const c = LOCK.addressableId(s); return c ? `${s.backend}:${c}` : null; }, R = ROSTER.sessionRoster({ sessions: () => active, tasks: () => tg, addressableId: LOCK.addressableId, statusKey: keyOf });
  const teamsNow = F.teamsOver(() => (x.unread ? null : tg)), common = { teamOf: R.teamOf, teamsNow, now: () => (x.clock.now += 1000), deliver: ladder() }; x.ladder = common.deliver;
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
  x.post = (from, words) => x.eng.post({ group: x.room().id, from, text: words }); x.told = async (cid) => { const r = x.eng.reportsForTurn(cid); await x.eng.commitReports(cid, r.marks); return r.text; };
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
  const blind = await hub({ F: cut(FF, 'if (!tk || tk.isHeldUnread()) return null;', 'if (!tk || tk.isHeldUnread()) return [];', 'unread-is-no-team') }); await blind.settle(); blind.unread = true; await blind.settle(); ok(!!blind.room().archivedAt, 'RED (not read reads as «no team»): every room is put away'); y.store.close(); blind.store.close();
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
report();
