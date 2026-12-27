'use strict';
// THE ROOM OF A TEAM (row B-5418, 主开发 r18281 / r18284, lane bl-design): one agent group with `team`, in which the whole team and the person talk. PURE (CJS): only src/channel-groups.js.
//
// WHO IS IN IT IS WHO IS IN THE TEAM, never a second list: the Task Groups' store has the one there is, and the room follows it (src/server/groups-engine.js settleRooms, behind each change of a team). Its rows
// hold only what is a member's own in a group: how it is woken, how far it was told, what it was called when it ran last (whoever is stopped is named and started there by that name). So nobody is let in or put out here, nobody names it or puts it away: those doors answer NO by name (src/channel-groups.js).
//   comes into the team: a row from that moment on, nothing older is handed to it · leaves: its row goes, and the log says so where nothing else did (deliveryOf reads the departures there)
//   the team is put away or deleted: the room is archived, its log stays · it comes back: the room does, and whoever is in it still has its row as it was
// A team gets its room with the first conversation that has an id, empty; nothing older is copied into it.
const { OWNER, isCid, memberOf, memberRow, cleanName, NAME_MAX } = require('./channel-groups.js');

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
  if (away) return room.archivedAt ? null : { group: { ...room, archivedAt: at }, entered: [], left: [] };
  // (from the place behind the newest line: a clock that was set back would else hand it the lines of before)
  const from = Math.max(at, (Number(room.lastAt) || 0) + 1), entered = ids.filter((id) => !memberOf(room, id)), left = room.members.map((m) => m.member).filter((id) => !ids.includes(id)), name = nameFor(team.title);
  const stays = room.members.filter((m) => ids.includes(m.member)).map((m) => { const n = called(m.member); return !n || n === m.name ? m : { ...m, name: n }; });
  if (!entered.length && !left.length && !room.archivedAt && room.name === name && stays.every((m) => room.members.includes(m))) return null;
  return { group: { ...room, name, archivedAt: null, members: [...stays, ...entered.map((member) => memberRow(member, { at: from, invitedBy: null, name: called(member) }))] }, entered, left };
}

/** THE ROOMS THAT DO NOT STAND AS THEIR TEAMS HAVE THEM → [{ team: its id, room: the group's id | null, to: the team | null }]. `teams`: every team there is, also those that are put away */
function due(groups, teams, { at, nameOf } = {}) {
  const rooms = new Map(Object.values(groups || {}).filter((g) => g && g.team).map((g) => [g.team, g])), there = new Set(teams.map((t) => t.id));
  const all = [...teams, ...[...rooms.keys()].filter((id) => !there.has(id)).map((id) => ({ id, gone: true }))];
  return all.map((t) => ({ team: t.id, room: rooms.get(t.id) || null, to: t.gone ? null : t })).filter((x) => settled(x.room, x.to, { at, nameOf })).map((x) => ({ ...x, room: x.room ? x.room.id : null }));
}

module.exports = { roomOf, nameFor, settled, due };
