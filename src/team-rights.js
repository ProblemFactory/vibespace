'use strict';
// MAY A DO THIS TO B IN THIS TEAM? The one verdict (row B-5418; 主开发 r18273 / r18276 / r18278, lane bl-design). PURE.
//
// A team has two roles, the lead and its members, and no layers. Managing is a set of single rights (src/team-record.js ACTS), each given to any member over whom it says. So the
// rights are a graph, circles included: two may manage each other.
//   A RIGHT STANDS WHILE A ROAD LEADS BACK TO ITS SOURCE. The source is whoever leads now. From there every row is followed that was given by one who has the right AND may pass it on.
//     Whoever is not reached has nothing: two who gave a right to each other hold up nothing, and what was given on a right that is gone is gone with it, with nothing to clean up.
//   ALONG A ROAD THE REACH ONLY GETS SMALLER: a row gives what it says of what its giver may pass on, and no more. Two roads to one member add up.
//   NOBODY ACTS ON THE LEAD, AND NOBODY ON ITSELF. Who leads is the person's word alone.
//   WHAT THE LEAD GIVES IS GIVEN FROM ITS PLACE (`by` null, and what the person gives on the page too): with another lead it stands. What a member gave hangs on that member.
//   WHO IS NOT IN THE TEAM has no right in it, gave none and is no target: the group's list decides (`here`).
// Every verb asks this at its call and once more behind each wait: a right may have gone meanwhile.
// `team` = the record as src/task-groups.js ledOf answers it; `here` = the group's own list. What a member may USE is not asked here.
const { sameConversation } = require('./task-membership.js');
const { ACTS, TO_NOBODY } = require('./team-record.js');

const free = (act) => TO_NOBODY.includes(act);
const no = (code, why, more = {}) => ({ ok: false, code, why, ...more });
/** what an act is called in a refusal */
const DOES = Object.freeze({ open: 'open members', end: 'stop, bring back or archive', set: 'change the model, the effort or the mode of', give: 'give rights to or take them from', context: 'say what is told to', words: 'rewrite the words about', counts: 'see how much is said with', report: 'speak first to the user' });

/** EVERYBODY'S RIGHTS AS THEY STAND → { lead, has(key, act) → { over: [members], pass: [members] } | null }. an act done to nobody (TO_NOBODY) has an empty `over`, and `pass` true or false */
function standing(team, here = []) {
  const at = (k) => (typeof k === 'string' && k ? here.find((x) => sameConversation(x, k)) || null : null), lead = team ? at(team.lead) : null, held = new Map(), rows = new Map();
  const all = here.filter((k) => k !== lead), opened = new Map();
  for (const m of team ? team.members : []) { const k = at(m.key), by = at(m.by); if (k && by && k !== lead) opened.set(by, [...(opened.get(by) || []), k]); }
  for (const r of team ? team.manage : []) {
    const by = r.by === null ? lead : at(r.by), to = at(r.to); if (!by || !to || to === lead) continue;
    const over = free(r.act) ? [] : r.over === 'team' ? all : r.over === 'own' ? opened.get(to) || [] : r.over.map(at).filter((k) => k && k !== lead), id = `${by} ${r.act}`;
    rows.set(id, [...(rows.get(id) || []), { to, act: r.act, over, pass: r.pass }]);
  }
  /** `key` has `act` over these, and may pass it on over those → did that add anything to what it may pass on */
  const add = (key, act, over, pass, mayPass) => {
    const id = `${key} ${act}`, h = held.get(id) || { over: new Set(), pass: new Set(), passes: false }, was = h.pass.size + (h.passes ? 1 : 0);
    for (const k of over) h.over.add(k); for (const k of pass) h.pass.add(k); h.passes = h.passes || mayPass; held.set(id, h);
    return h.pass.size + (h.passes ? 1 : 0) > was;
  };
  // the flood: only what somebody may pass on goes further, and it goes again only when it grew, so a circle ends
  const next = lead ? ACTS.map((act) => { add(lead, act, all, all, true); return `${lead} ${act}`; }) : [];
  while (next.length) {
    const id = next.shift(), from = held.get(id);
    for (const r of rows.get(id) || []) { const reach = r.over.filter((k) => from.pass.has(k)); if (add(r.to, r.act, reach, r.pass ? reach : [], r.pass)) next.push(`${r.to} ${r.act}`); }
  }
  return { lead, at, has: (key, act) => { const k = at(key), h = k && held.get(`${k} ${act}`); return !h || (!free(act) && !h.over.size) ? null : { over: here.filter((x) => h.over.has(x)), pass: free(act) ? h.passes : here.filter((x) => h.pass.has(x)) }; } };
}

/** THE VERDICT. `act` one of ACTS, `by` who asks, `on` the member it is about (none for an act done to nobody) → { ok: true } | a refusal by name, with whom to ask */
function may(team, here, { act, by, on = null } = {}) {
  if (!team) return no('no_team', 'that Task Group is no team');
  if (!ACTS.includes(act)) return no('bad_args', `"${String(act).slice(0, 40)}" is no right in a team`);
  const s = standing(team, here), who = s.at(by), to = free(act) ? null : s.at(on);
  if (!who) return no('not_in_team', 'this conversation is not in that team');
  if (!free(act) && !to) return no('no_member', 'that conversation is not in this team');
  if (to && to === who) return no('on_oneself', to === s.lead ? 'whoever leads does not do this to itself: that is the person\'s' : 'nobody does this to itself: ask whoever may', { ask: to === s.lead ? null : s.lead });
  if (to && to === s.lead) return no('on_lead', 'that conversation leads the team: only the person ends it, changes it or says who leads instead');
  const h = s.has(who, act); if (h && (free(act) || h.over.includes(to))) return { ok: true };
  if (!s.lead) return no('nobody_leads', 'nobody leads this team now, so nobody has a right in it until the person says who does');
  return no('no_right', `this conversation has no right to ${DOES[act]}${to ? ' that member' : ' in this team'}: ask its lead`, { ask: s.lead });
}
/** MAY IT LET THAT ONE USE WHAT IT MAY USE ITSELF, AND WHAT MAY IT TAKE BACK THERE (src/server/team-gives.js)? To share needs no right: everybody may, with everybody else of the team, the lead too, and while nobody leads as well (the owner's
 *  word). One takes back what it gave itself; by the right to `give` over that member, which whoever leads has over each, all of it (`all`) → { ok: true, all } | a refusal by name */
function shares(team, here, { by, on } = {}) {
  if (!team) return no('no_team', 'that Task Group is no team');
  const s = standing(team, here), who = s.at(by), to = s.at(on); if (!who) return no('not_in_team', 'this conversation is not in that team'); if (!to) return no('no_member', 'that conversation is not in this team');
  if (who === to) return no('on_oneself', 'nobody gives itself anything, and nobody takes from itself: ask your lead, or the user', { ask: who === s.lead ? null : s.lead });
  return { ok: true, all: ((s.has(who, 'give') || {}).over || []).includes(to) };
}
/** WHAT ONE MEMBER MAY DO, for `show` and for the page → [{ act, over: [members], pass }], whom it may act on alone. `pass` = the ones it may pass that right on over */
function rightsOf(team, here, key) { const s = standing(team, here); return ACTS.map((act) => ({ act, ...s.has(key, act) })).filter((r) => r.over).map((r) => ({ ...r, over: r.over.filter((k) => k !== s.at(key)) })).filter((r) => free(r.act) || r.over.length); }
/** WHO MAY DO THIS TO THAT MEMBER → [members], the lead among them */
function whoMay(team, here, act, on) { const s = standing(team, here), to = s.at(on); return !to || to === s.lead ? [] : here.filter((k) => k !== to && ((s.has(k, act) || {}).over || []).includes(to)); }

module.exports = { DOES, standing, may, shares, rightsOf, whoMay };
