'use strict';
/**
 * IS IT OF A TEAM? as an automation key's use asks it (row B-5418; src/server/automation-engine.js notATeams): no key acts on a team. It writes nothing, and the Task Group store is asked at each call, never
 * copied. HELD UNREAD, the answer is that nobody can say, never «no team»: a key would else end a team's member in that minute.
 * A team is told by its id alone: whoever asks here is in most cases not of it, and a group's title is told to its own members.
 */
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
module.exports = { teamOfOver };
