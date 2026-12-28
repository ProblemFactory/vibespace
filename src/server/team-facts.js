'use strict';
/**
 * IS IT OF A TEAM? as an automation key's use asks it (row B-5418; src/server/automation-engine.js notATeams): no key acts on a team. It writes nothing, and the Task Group store is asked at each call, never
 * copied. HELD UNREAD, the answer is that nobody can say, never «no team»: a key would else end a team's member in that minute.
 * A team is told by its id alone: whoever asks here is in most cases not of it, and a group's title is told to its own members.
 */
const { conversationOf } = require('../task-membership.js');
const RIGHTS = require('../team-rights.js');

/** `getTasks` = the hub's Task Group store (src/task-groups.js), null while it is not up → ({ group } | { conversationId, webuiId, groups }) => null: of none | { team } | { unread: why } */
function teamOfOver(getTasks) {
  return ({ group = null, conversationId = null, webuiId = null, groups = null } = {}) => {
    const tk = (typeof getTasks === 'function' && getTasks()) || null;
    if (!tk || tk.isHeldUnread()) return { unread: tk ? tk.unreadRefusal('acting on a conversation by a key (it may be of a team)') : 'the Task Groups are not read yet: nothing was done, call again in a moment' };
    if (group) return tk.ledOf(group) ? { team: group } : null;
    // …`groups`: what counts for it by now, so one that was opened a moment ago and is not on the team's list yet is of the team too (the hub owes it that place)
    const team = [conversationId, webuiId ? `webui:${webuiId}` : null].filter(Boolean).flatMap((k) => tk.teamsWith(k))[0] || (groups || []).find((id) => typeof id === 'string' && tk.ledOf(id)) || null;
    return team ? { team } : null;
  };
}
/** …AND EVERY TEAM THERE IS, for their rooms in the message groups (src/team-room.js; asked by src/server/groups-engine.js) → { teamsNow, leadNow, memberKey, speaksFirst }:
 *  `teamsNow()` → [{ id, title, away, members: [conversation id], windows: [the windows of it that have no conversation yet], went: [[whose window went on, whose the place is by now, since when]], the earliest first }], or null while the Task Groups are not read: a room is closed for a team that is gone, never for one that nobody read. A conversation without an id of its own yet (webui:…) is in
 *  no message group before it has one · `leadNow(team)` → the conversation that leads it, null: nobody, or nobody can say · `memberKey(conversation id)` → its session key in the team it is of, null: of none
 *  `speaksFirst(team, conversation id)` → may it speak to the person unasked (src/team-rights.js, the right `report`), null: nobody can say now */
function teamsOver(getTasks) {
  const read = () => { const tk = getTasks(); return !tk || tk.isHeldUnread() ? null : tk; }, own = (k) => !String(k).startsWith('webui:');
  return {
    teamsNow: () => {
      const tk = read(); if (!tk) return null;
      return tk.teams({ all: true }).map((id) => { const t = tk.get(id); const went = ((tk.ledOf(id) || {}).members || []).filter((m) => m.goneOn && own(m.key) && own(m.goneOn)).map((m) => [conversationOf(m.key), conversationOf(m.goneOn), m.goneAt]).sort((a, b) => a[2] - b[2]); return { id, title: t.title, away: !!t.archived, went, members: (t.sessions || []).filter(own).map(conversationOf), windows: (t.sessions || []).filter((k) => !own(k)).map((k) => String(k).slice('webui:'.length)) }; });
    },
    leadNow: (team) => { const tk = team ? read() : null, lead = tk ? (tk.ledOf(team) || {}).lead : null; return lead && own(lead) ? conversationOf(lead) : null; },
    memberKey: (cid) => { const tk = read(); for (const id of tk ? tk.teams() : []) { const k = (tk.get(id).sessions || []).find((x) => own(x) && conversationOf(x) === cid); if (k) return k; } return null; },
    speaksFirst: (team, cid) => { const tk = read(), led = tk && team ? tk.ledOf(team) : null; if (!led) return null; const here = tk.get(team).sessions || [], k = here.find((x) => own(x) && conversationOf(x) === cid); return !!k && !!RIGHTS.standing(led, here).has(k, 'report'); },
  };
}
module.exports = { teamOfOver, teamsOver };
