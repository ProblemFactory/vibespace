'use strict';
/**
 * IS IT OF A TEAM? as an automation key's use asks it (row B-5418; src/server/automation-engine.js notATeams): no key acts on a team. It writes nothing, and the Task Group store is asked at each call, never
 * copied. HELD UNREAD, the answer is that nobody can say, never «no team»: a key would else end a team's member in that minute.
 * A team is told by its id alone: whoever asks here is in most cases not of it, and a group's title is told to its own members.
 */
const { conversationOf, sameConversation } = require('../task-membership.js');
const TA = require('../team-answer.js');
const KEPT = require('../team-asks-kept.js');
const RIGHTS = require('../team-rights.js');
const { mayShare } = require('../team-record.js');
const CF = require('../caller-facts.js');
const { keyFromSessionKey, thingOf } = require('../grant-model.js');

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
/** …AND EVERY TEAM THERE IS, for their rooms in the message groups (src/team-room.js; asked by src/server/groups-engine.js) → { teamsNow, leadNow, memberKey, openedBy, answersIn, speaksFirst }:
 *  `teamsNow()` → [{ id, title, away, members: [conversation id], windows: [the windows of it that have no conversation yet], went: [[whose window went on, whose the place is by now, since when]], the earliest first }], or null while the Task Groups are not read: a room is closed for a team that is gone, never for one that nobody read. A conversation without an id of its own yet (webui:…) is in
 *  no message group before it has one · `leadNow(team)` → the conversation that leads it, null: nobody, or nobody can say · `memberKey(conversation id)` → its session key in the team it is of, null: of none
 *  `openedBy(team)` → who opened each member: conversation id → the opener's session key, null: the person put it in
 *  `answersIn(team)` → what its lead answered its members' programs (src/team-asks-kept.js said), the newest first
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
    openedBy: (team) => { const tk = read(), led = tk && team ? tk.ledOf(team) : null; return new Map(((led && led.members) || []).filter((m) => own(m.key)).map((m) => [conversationOf(m.key), m.by || null])); },
    answersIn: (team) => { const tk = read(); return tk && team ? KEPT.saidFor(tk.get(team).led) : []; },
    speaksFirst: (team, cid) => { const tk = read(), led = tk && team ? tk.ledOf(team) : null; if (!led) return null; const here = tk.get(team).sessions || [], k = here.find((x) => own(x) && conversationOf(x) === cid); return !!k && !!RIGHTS.standing(led, here).has(k, 'report'); },
  };
}
/** …AND WHO IS OF A TEAM, AND WHAT IT IS, for the rights that go along in one (src/grant-held.js; the grants store asks it once a reading) → () => { of(team), facts(team, member), kept() → the things that whoever leads a team keeps from one of it }. It throws while the Task Groups are not read: nobody can say then. `away`: a team that is put away as it would be were it back; nobody has anything by it, and only whoever clears a list asks so (HELD.wordless).
 *  `sessions` = the live ones, `statusKey` = a live one's name on a group's list, `ended` = the groups of one that does not run (mounts-plugins-wiring endedGroupsOf): a member that is stopped keeps what it may use, and so does whoever it let use it */
function placesOver({ tasks, sessions, statusKey, ended }) {
  return ({ away = false } = {}) => {
    const tk = tasks(); if (!tk || tk.isHeldUnread()) throw Object.assign(new Error(tk ? tk.unreadRefusal('who may use what in a team') : 'the Task Groups are not read yet'), { code: 'TASK_GROUPS_UNREAD' });
    let live = null; const liveOf = (k) => { if (!live) { live = new Map(); for (const [id, s] of sessions()) live.set(conversationOf(statusKey(s, id)), { id, s }); } return live.get(conversationOf(k)) || null; };
    return {
      of: (team) => {
        const led = tk.ledOf(team), t = led ? tk.get(team) : null; if (!t || (t.archived && !away)) return null;
        const members = (t.sessions || []).map((k) => { const on = liveOf(k), own = keyFromSessionKey(k) || String(k), keys = on ? CF.namesOf(on.s, on.id).conversationKeys : []; return { key: keys[0] || own, keys: [...new Set([...keys, own])], on, ...(mayShare(led, k) ? {} : { shares: false }) }; });
        return { lead: led.lead ? keyFromSessionKey(led.lead) || String(led.lead) : null, members };
      },
      facts: (team, { key, keys, on }) => {
        if (on) return CF.callerFacts(on.s, on.id, { groupsOf: (s, id) => tk.groupIdsForGrant({ sessionKey: statusKey(s, id), cwd: s.cwd, hostId: s.host || null, initialGroupId: s._initialGroupId, initialGroupIds: s._initialGroupIds }, 'team'), lineageOf: (ids) => tk.grantGroupsOf(ids).inherited });
        // …one that does not run: its team is on the hub's own record, and what the lead keeps from it with it. Both count, also while nobody can say what else it is in (a start of the hub that has not brought it back yet, a machine that does not answer)
        const g = ended(tk, key), its = tk.grantGroupsOf([team, ...g.groups], key); return { conversationKeys: keys, groupIds: its.ids, inheritedGroupIds: its.inherited, groupsUnreadable: !!g.groupsUnreadable || !g.inherited };
      },
      kept: () => new Set(tk.teams().flatMap((id) => (tk.ledOf(id).notFor || []).filter((n) => n.door).map((n) => thingOf(n.door, n.resource)))),
    };
  };
}
/** …AND WHERE IN ITS TEAM STANDS THE ONE WHO ASKS THE PERSON FOR A RIGHT (src/team-answer.js) → (its session key or id) => { team, title, lead } | null: it is in none | undefined: the Task Groups are not read, so nobody can say */
function askerPlaceOver(getTasks) {
  return (key) => {
    const tk = getTasks(); if (!tk || tk.isHeldUnread()) return undefined;
    const team = tk.teamsWith(key)[0]; if (!team) return null;
    const { lead } = tk.ledOf(team); return { team, title: String(tk.get(team).title || ''), lead: !!lead && sameConversation(lead, key) };
  };
}
/** WHOM A PERSON'S ANSWER GIVES A RIGHT TO, as a route hands it to the door that writes it → (key, name) => src/team-answer.js given, by what the page said and where the one who asked stands now (`app.locals.teamPlace`) */
const answerTo = (req) => { const at = req.app && req.app.locals ? req.app.locals.teamPlace : null, said = TA.saidIn(req.body); return (key, name = null) => TA.given({ key, name, now: typeof at === 'function' ? at(key) : null, ...said }); };
module.exports = { teamOfOver, teamsOver, placesOver, askerPlaceOver, answerTo };
