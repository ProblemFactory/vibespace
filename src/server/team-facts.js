'use strict';
/**
 * WHAT THE TASK GROUP STORE KNOWS OF THE TEAMS (row B-5418), as the automation engine asks it at one call of a key: the ORCH half of src/team-key.js. It writes nothing.
 * The store is asked at the call, never copied: a lead the person took back leads no more at the next word. HELD UNREAD, every answer is the hold's own name
 * (`unread`), never «no team»: a lead's opening would else ride another key.
 */
const { conversationOf } = require('../task-membership.js');
const { toAgentText } = require('../peer-text.js');

/** `getTasks` = the hub's Task Group store (src/task-groups.js), null while it is not up */
function over(getTasks) {
  const store = () => (typeof getTasks === 'function' && getTasks()) || null;
  const has = (tk, id) => { try { return tk.get(id) || null; } catch { return null; } };
  return {
    /** the facts of one call: who asks (`sessionKey`, and the `groups` it is in), and the group it names → src/team-key.js runningFor `teams` */
    at({ sessionKey = null, group = null, groups = [] } = {}) {
      const tk = store(), unread = !tk ? 'the Task Groups are not read yet: nothing was done, call again in a moment' : tk.isHeldUnread() ? tk.unreadRefusal('judging a team\'s key') : null;
      if (unread) return { unread, leads: null, group: null, title: String, state: () => 'unread' };
      const place = group ? tk.teamOf(group) : null, leads = (sessionKey && tk.teamsLedBy(sessionKey)[0]) || null;
      return {
        unread: null, leads,
        group: place ? { team: place.of, lead: true } : group && tk.leadPlaceOf(group) ? { team: group, lead: false } : null,
        title: (T) => { const t = T === leads || groups.includes(T) ? has(tk, T) : null; return t && t.title ? toAgentText(t.title, { kind: 'line', max: 200 }) : T; },   // a group's name is told to its own members alone, and as another's words
        state: (T) => { const t = has(tk, T), m = t && tk.leadPlaceOf(T); return !m || tk.teamOf(m).making ? 'gone' : t.archived ? 'archived' : 'stands'; },   // (one that is not whole, being made or ended, is none)
      };
    },
    /** does any team stand here at all; true also where nobody can say */
    any() { const tk = store(); return !tk || tk.isHeldUnread() || tk.hasTeams(); },
    /** is this conversation out of the hands of the team's key: a PERSON took it out of the team's group and nobody put it back since, or it leads the team, or did (the person's word on
     *  the lead's place: whoever led is no worker again), or the team itself is gone: with it goes what it kept from others. true also where nobody can say (the store held) */
    tookOut(T, { conversationId = null, webuiId = null } = {}) {
      const tk = store(); if (!tk || tk.isHeldUnread() || !tk.leadPlaceOf(T)) return true;
      const names = [conversationOf(conversationId || '') || conversationId, webuiId ? `webui:${webuiId}` : null], M = tk.leadPlaceOf(T), lead = M && tk.leadOf(T);
      return tk.leftBy(T, names) === 'person' || (!!M && tk.leftBy(M, names) === 'person') || (!!lead && names.some((n) => !!n && (n === lead || n === conversationOf(lead))));
    },
  };
}
module.exports = { over };
