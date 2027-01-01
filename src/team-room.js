'use strict';
// THE ROOM OF A TEAM (row B-5418, 主开发 r18281 / r18284, lane bl-design): one agent group with `team`, in which the whole team and the person talk. PURE (CJS): only src/channel-groups.js.
//
// WHO IS IN IT IS WHO IS IN THE TEAM, never a second list: the Task Groups' store has the one there is, and the room follows it (src/server/groups-engine.js settleRooms, behind each change of a team). Its rows
// hold only what is a member's own in a group: how it is woken, how far it was told, what it was called when it ran last (whoever is stopped is named and started there by that name). So nobody is let in or put out here, nobody names it or puts it away: those doors answer NO by name (src/channel-groups.js).
//   comes into the team: a row from that moment on, nothing older is handed to it · leaves: its row goes, and the log says so where nothing else did (deliveryOf reads the departures there)
//   the team is put away or deleted: the room is archived, its log stays · it comes back: the room does, and whoever is in it still has its row as it was
// A team gets its room with the first conversation that has an id, empty; nothing older is copied into it.
//
// …AND A SMALL ONE FOR EACH MEMBER (`alone`: the team), for what it reports to the person alone. It is not their talk: what the person says to a member alone is typed in its chat, and what the member answers there stands there (src/private-room.js
// lays the two together). It is a group of one, so its log, its pages, how far the person has read it, a clear and a conversation that goes on under another id are what they are for every group. No agent sees it in its list of
// groups, and its row there is mute, for nobody else writes in it: no turn looks there for news. The other members and the pages of before never hear of it.
// WHAT IS THE TEAM'S ENDS WITH ITS TIME IN IT. A member that left goes on in its own chat, and in the groups it is in: from then on nothing of either is this team's, and whoever leads reads no word of it. `outs` on such a group keeps the times in which it was not the team's, for whoever comes back does not
// open them: [[from, to], …], the last one with no end while it lasts.
const { letGo } = require('./room-owed.js');
const { OWNER, isCid, memberOf, memberRow, cleanName, outNow, wasOf, memberGoesOn, NAME_MAX } = require('./channel-groups.js');

const OUTS_MAX = 20;        // times kept apart; past that the two oldest are one, with what lay between them
const goesOut = (g, at) => { const outs = [...(g.outs || []), [at, null]]; return outNow(g) ? g : { ...g, outs: outs.length > OUTS_MAX ? [[outs[0][0], outs[1][1]], ...outs.slice(2)] : outs }; };
const comesBack = (g, at) => (outNow(g) ? { ...g, outs: [...g.outs.slice(0, -1), [g.outs[g.outs.length - 1][0], at]] } : g);
/** the times in which what is said in this group is its team's → [[from, to), …], the oldest first */
function spansOf(g) {
  const out = []; let at = Number(g.since) || 0;
  for (const [a, b] of g.outs || []) { if (a > at) out.push([at, a]); at = b === null ? Infinity : Math.max(at, b); }
  if (at < Infinity) out.push([at, Infinity]); return out;
}

/** the room of a team among the groups, or null */
const roomOf = (groups, team) => Object.values(groups || {}).find((g) => g && team && g.team === team) || null;
/** the name it has: the team's */
const nameFor = (title) => cleanName(title, NAME_MAX) || 'Team';

/** ONE ROOM AS ITS TEAM HAS IT. `room`: the group as it stands, null = there is none yet; `team`: { id, title, members: [conversation id], away }, null = that team is no more; `make()`: a new group's id; `nameOf(conversation id)`: what it is called now, null: nobody can say, and it keeps the name it had
 *  → { group, entered: [id], left: [id] } to be written, or null: it stands as it should (asked behind every change of any Task Group, so that is the usual answer) */
function settled(room, team, { at, make = () => null, nameOf = () => null } = {}) {
  const called = (id) => cleanName(nameOf(id) || '') || null, away = !team || !!team.away, ids = away ? [] : [...new Set((team.members || []).filter(isCid))];
  if (!room) {
    if (away || !ids.length) return null;
    const row = (member) => memberRow(member, { at, invitedBy: null, name: called(member) });
    return { group: { id: make(), name: nameFor(team.title), team: team.id, createdBy: OWNER, createdAt: at, pair: null, members: ids.map(row), archivedAt: null, lastAt: at, lastText: '' }, entered: ids, left: [] };
  }
  if (away) return room.archivedAt ? null : { group: { ...room, archivedAt: at, members: room.members.map(letGo) }, entered: [], left: [] };
  // (from the place behind the newest line: a clock that was set back would else hand it the lines of before)
  const from = Math.max(at, (Number(room.lastAt) || 0) + 1), entered = ids.filter((id) => !memberOf(room, id)), left = room.members.map((m) => m.member).filter((id) => !ids.includes(id)), name = nameFor(team.title);
  const stays = room.members.filter((m) => ids.includes(m.member)).map((m) => { const n = called(m.member); return !n || n === m.name ? m : { ...m, name: n }; });
  if (!entered.length && !left.length && !room.archivedAt && room.name === name && stays.every((m) => room.members.includes(m))) return null;
  return { group: { ...room, name, archivedAt: null, ...(room.archivedAt ? { backAt: from } : {}), members: [...stays, ...entered.map((member) => memberRow(member, { at: from, invitedBy: null, name: called(member) }))] }, entered, left };
}

/** …and the small one of the member `cid`, by the same words. Out of the team, or the team put away: it is archived, and what was said there stays. It keeps by which program the chat is (`backend`) and from when on the talk in it is of the team (`since`, 0: from its
 *  first word), for its reader (src/server/private-rooms.js) also when the member has left: what was said to it before it came into the team is none of the team's */
function settledAlone(room, team, cid, { at, make = () => null, nameOf = () => null, backendOf = () => null, sinceOf = () => at } = {}) {
  const here = !!team && !team.away && isCid(cid) && (team.members || []).includes(cid), name = here ? cleanName(nameOf(cid) || '') || (room && room.name) || cid.slice(0, 8) : null;
  if (!here) return room && !room.archivedAt ? { group: { ...goesOut(room, at), archivedAt: at }, entered: [], left: [] } : null;
  if (!room) return { group: { id: make(), name, alone: team.id, backend: backendOf(cid), since: sinceOf(cid, team.id), createdBy: OWNER, createdAt: at, pair: null, members: [memberRow(cid, { at, invitedBy: null, name, notify: 'mute' })], archivedAt: null, lastAt: at, lastText: '' }, entered: [], left: [] };
  return room.archivedAt || room.name !== name ? { group: { ...comesBack(room, at), name, archivedAt: null, members: [{ ...room.members[0], name }] }, entered: [], left: [] } : null;
}
/** the last words of a turn are Markdown, written for the agent's own chat: what the one line of a list shows of them, without its marks */
const plainLine = (words) => String(words || '').slice(0, 800).replace(/^[ \t]*(?:```.*|\|?[ \t]*:?-{3,}[-:| \t]*)$/gm, ' ').replace(/^[ \t]*\|(.*)\|[ \t]*$/gm, (row, cells) => cells.split('|').map((c) => c.trim()).filter(Boolean).join(' '))
  .replace(/^[ \t]*(?:#{1,6}|>|[-*+])[ \t]+/gm, '').replace(/!?\[([^[\]\n]*)\]\([^()\n]*\)/g, '$1').replace(/(\*\*|__|~~|`)(?=\S)([^\n]*?\S)\1/g, '$2').replace(/(^|[\s(])[*_](?=\S)([^*_\n]*[^*_\s])[*_](?=$|[\s).,;:!?])/gm, '$1$2');
/** where the member `cid` of that team reports to the person alone, or null */
const aloneOf = (groups, team, cid) => Object.values(groups || {}).find((g) => g && team && g.alone === team && memberOf(g, cid)) || null;

const LINE_MAX = 160;   // as much of its last line as a group keeps for a list
/** is the line of a group that `words`? */
const tells = (line, words) => { const bare = (w) => plainLine(w).replace(/\s+/g, ' ').trim(), a = bare(line), b = bare(words); return a === b || (String(line).length >= LINE_MAX - 1 && b.startsWith(a)); };   // (both without the marks of Markdown: of some lines a list keeps them, of others not)

/** WHAT A TURN THAT THE PERSON BEGAN IN THAT TALK CAME TO IS NEWS THERE, like a line in any other room, and so is what the agent marked for them at the end of any other (src/to-user.js). The words stand in the chat alone; kept is `said`: { at: when that turn ended, of: the instant of its last words, n?: how many such messages nobody has seen yet, where it is more than one,
 *  seen?: in that chat itself }, and they are lines that the person has not seen while `at` lies behind the read mark (src/server/groups-engine.js). Not where the member reported the very same words in that turn, for that line is the news; not of a time in which it was not the team's; and once for the same words, whatever turn ends behind them. `turn`: private-room's lastTurn, lastMarked */
const isNews = (g, turn) => !!(turn && turn.said && !turn.stopped && turn.until === Infinity) && !(g.said && g.said.of === turn.said.at) && !(g.lastText && (Number(g.lastAt) || 0) >= turn.at && tells(g.lastText, turn.said.text)) && spansOf(g).some(([a, b]) => turn.at >= a && turn.at < b);

/** …as the group keeps it. `read`: how far the person has read there */
function newsOf(g, turn, at, read = 0) { const was = g.said && !g.said.seen && g.said.at > read ? g.said.n || 1 : 0; return { at, of: turn.said.at, ...(was ? { n: was + 1 } : {}) }; }

/** A GROUP THAT MEMBERS OF THE TEAM MADE, OR THE PERSON MADE OF THEM (`of`), as the team stands: while somebody in it is of the team no more, or the team is away, it is a group like every other. The person is in it then, as in every one (`joins`: and was not before), and nobody takes a line of the person's that names nobody.
 *  Everybody of the team again: it is the team's again, from then on → { group, … } | null: it stands as it should */
function settledMade(g, team, { at }) {
  const here = !!team && !team.away && g.members.every((m) => (team.members || []).includes(m.member)), out = outNow(g); if (here !== out) return null;
  if (here) return { group: { ...comesBack(g, at), person: true, members: g.members.map(letGo) }, entered: [], left: [] };
  const { person, ...rest } = { ...goesOut(g, at), members: g.members.map(letGo) }; return { group: rest, entered: [], left: [], ...(person === false ? { joins: true } : {}) };
}

/** A MEMBER'S CHAT WAS CLEARED, and its window goes on as another conversation, which has its place in the team (`went` of a team: [[from, whose the place is by now, since when], …], the earliest first: of a window that was cleared more than once, each went on as the one after it). Its talk with the person goes along, in the same room, for a clear may not empty it (主开发 r18288), and so does its row in the team's room and in the groups that members or the person made of the team: whoever writes there to nobody by name would else start the old one again, on a context that is over. Each names the new one, and keeps the old one's id with the hour
 *  up to which it was meant, so it is read from both chats. Once for each clear: the old one, opened again, is a conversation of its own, and gets a room of its own while it runs, which the next clear of that window leaves where it is. `groups` are changed in place, or with `ask` only looked at → the ids of those that go */
function goesAlong(groups, team, { ask = false } = {}) {
  const went = team.away ? [] : team.went || [], next = new Map(went.map(([from, to], i) => [from, (went.slice(i + 1).find((x) => x[1] === to) || [to])[0]])), out = new Set();
  const last = (id) => { const seen = new Set(); while (next.has(id) && !seen.has(id)) { seen.add(id); id = next.get(id); } return id; };
  const its = Object.values(groups || {}).filter((g) => g && [g.alone, g.team, g.of].includes(team.id) && Array.isArray(g.members)), along = (id, at, among) => among.some((g) => g.members.some((m) => wasOf(m).some(([was, t]) => was === id && t >= at)));
  for (const [from, , at] of went) for (const g of its) {
    const among = g.alone ? its.filter((x) => x.alone) : [g]; if (!memberOf(g, from) || along(from, at, among) || among.some((x) => memberOf(x, last(from)))) continue;
    if (ask || memberGoesOn(g, from, next.get(from), [], at)) out.add(g.id);
  }
  return [...out];
}

/** THE ROOMS THAT DO NOT STAND AS THEIR TEAMS HAVE THEM → [{ team: its id, room: the group's id | null, to: the team | null, alone?: the one member whose small room it is, made?: it is one of settledMade's }]. `teams`: every team there is, also those that are put away. `runs(conversation id)`: one whose window went on as another has no small room of its own while it does not run */
function due(groups, teams, { at, nameOf, runs = () => false } = {}) {
  const rooms = new Map(Object.values(groups || {}).filter((g) => g && g.team).map((g) => [g.team, g])), there = new Set(teams.map((t) => t.id));
  // (one whose window went on as another is not in the team's room either while it does not run: its row went along)
  const inRoom = (t) => { const went = new Set((t.went || []).map(([from]) => from)), r = rooms.get(t.id); return went.size && !t.away ? { ...t, members: (t.members || []).filter((cid) => !went.has(cid) || runs(cid) || (r && memberOf(r, cid))) } : t; };
  const all = [...teams.map(inRoom), ...[...rooms.keys()].filter((id) => !there.has(id)).map((id) => ({ id, gone: true }))];
  const small = new Map(Object.values(groups || {}).filter((g) => g && g.alone && g.members.length).map((g) => [`${g.alone}|${g.members[0].member}`, g])), of = new Map(teams.map((t) => [t.id, t]));
  const ones = [...teams.flatMap((t) => (t.away ? [] : [...new Set(t.members || [])].filter(isCid).map((cid) => ({ team: t.id, room: small.get(`${t.id}|${cid}`) || null, to: t, alone: cid })).filter((x) => x.room || runs(x.alone) || !(t.went || []).some(([from]) => from === x.alone)))),
    ...[...small.values()].filter((g) => { const t = of.get(g.alone); return !t || t.away || !(t.members || []).includes(g.members[0].member); }).map((g) => ({ team: g.alone, room: g, to: of.get(g.alone) || null, alone: g.members[0].member }))];
  const made = Object.values(groups || {}).filter((g) => g && g.of && !g.archivedAt).map((g) => ({ team: g.of, room: g, to: of.get(g.of) || null, made: true }));
  return [...all.map((t) => ({ team: t.id, room: rooms.get(t.id) || null, to: t.gone ? null : t })).filter((x) => settled(x.room, x.to, { at, nameOf })), ...ones.filter((x) => settledAlone(x.room, x.to, x.alone, { at, nameOf })), ...made.filter((x) => settledMade(x.room, x.to, { at }))]
    .map((x) => ({ ...x, room: x.room ? x.room.id : null }));
}

/** WHICH ROOMS OF A TEAM `by` MAY READ BACK (the owner's words, 12-27: whoever leads looks at every talk there is, the person's with one member alone among them; a member at those it is in), the team's own first, then the talks with one member, then the rest, the newest first. `here`: who is of the team now
 *  A group is of the team that made it (`of`), or whose room it is; and so is one of two or more of whom everybody is of the team by now, for two that wrote to each other before there was a team go on in the same group. Of such a one whoever leads reads from the moment the last of them came into the
 *  team, as the team's room has it, and never from before somebody left it (`fewerAt`), who may have been of another place: what was said before is none of the team's. Nor is what was said while somebody in it was of the team no more (spansOf). Whoever is in it reads it whole, as it may anyway, and the talk of a member with the person nobody has outside of those times
 *  → [{ group, what: 'team' | 'user' | 'pair' | 'group', of: whose talk with the person it is | null, spans: [[from, to), …] }] */
function readable(groups, team, { by, leads = false, here = [] } = {}) {
  const room = roomOf(groups, team), came = (g) => Math.max(Number(room && room.backAt) || 0, Number(g.fewerAt) || 0, ...g.members.map((m) => { const row = memberOf(room, m.member); return row ? row.joinedAt : Infinity; }));
  const own = (g) => [g.team, g.alone, g.of].includes(team), since = (g) => !g.team && !g.alone && (!g.of || outNow(g)) && g.members.length > 1 && g.members.every((m) => here.includes(m.member));
  const rows = (team ? Object.values(groups || {}) : []).filter((g) => g && (own(g) || since(g)) && (leads || memberOf(g, by))).map((g) => ({ group: g, what: g.team ? 'team' : g.alone ? 'user' : g.pair ? 'pair' : 'group', of: g.alone ? g.members[0].member : null, spans: memberOf(g, by) && !g.alone ? [[0, Infinity]] : [...(own(g) ? spansOf(g) : []), ...(since(g) && came(g) < Infinity ? [[came(g) + 1, Infinity]] : [])] }));
  const place = (r) => ({ team: 0, user: 1 })[r.what] ?? 2; return rows.sort((a, b) => place(a) - place(b) || (Number(b.group.lastAt) || 0) - (Number(a.group.lastAt) || 0));
}
/** as many lines of a page, from its newest back, as `most` characters hold; one at least */
function fits(records, most = Infinity) {
  let size = 0, i = records.length; while (i > 0) { const r = records[i - 1]; size += String(r.text || '').length + ((r.raw && r.raw.filePaths) || []).join(' ').length + 100; if (size > most && i < records.length) break; i--; }
  return records.slice(i);
}

module.exports = { LINE_MAX, roomOf, aloneOf, isNews, newsOf, plainLine, nameFor, settled, settledAlone, settledMade, goesAlong, goesOut, spansOf, due, readable, fits };
