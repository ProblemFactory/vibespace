'use strict';
// MAY A DO THIS TO B IN THIS TEAM? The one verdict (row B-5418; 主开发 r18273 / r18276 / r18278, lane bl-design). PURE.
//
// A team has its lead, its members, and the labels that it may have made: whoever leads a label may in it and below it what the lead may everywhere (src/team-labels.js ACTS), never over itself or over whoever leads above it. What is given from that place (`by`: `label:<id>`) stands while the label does,
// whoever leads there, and reaches whom it reaches at the moment. Beside that managing is a set of single rights (src/team-record.js ACTS), each given to any member over whom it says. So the
// rights are a graph, circles included: two may manage each other.
//   A RIGHT STANDS WHILE A ROAD LEADS BACK TO ITS SOURCE. The source is whoever leads now. From there every row is followed that was given by one who has the right AND may pass it on.
//     Whoever is not reached has nothing: two who gave a right to each other hold up nothing, and what was given on a right that is gone is gone with it at once. Its row goes with the next write of the groups (`pruned`), so nothing wakes when that right is given again.
//   ALONG A ROAD THE REACH ONLY GETS SMALLER: a row gives what it says of what its giver may pass on, and no more. Two roads to one member add up. What was given over the whole team goes on over its giver too: the lead said the whole team.
//   NOBODY ACTS ON THE LEAD, AND NOBODY ON ITSELF. Who leads is the person's word alone.
//   WHAT THE LEAD GIVES IS GIVEN FROM ITS PLACE (`by` null, and what the person gives on the page too): with another lead it stands. What a member gave hangs on that member.
//   WHO IS NOT IN THE TEAM has no right in it, gave none and is no target: the group's list decides (`here`).
// Every verb asks this at its call and once more behind each wait: a right may have gone meanwhile.
// `team` = the record as src/task-groups.js ledOf answers it; `here` = the group's own list. What a member may USE is not asked here.
const { sameConversation } = require('./task-membership.js');
const TR = require('./team-record.js'), { ACTS, TO_NOBODY, OWN } = TR;
const LAB = require('./team-labels.js');

const free = (act) => TO_NOBODY.includes(act);
const no = (code, why, more = {}) => ({ ok: false, code, why, ...more });
/** what an act is called in a refusal */
const DOES = Object.freeze({ open: 'open members', end: 'stop, bring back or archive', set: 'change the model, the effort or the mode of', give: 'give rights to or take them from', context: 'choose which of the team\'s material is told to', words: 'rewrite the words about', counts: 'see how much is said with', report: 'speak first to the user', ask: 'put a question before the user' });

/** EVERYBODY'S RIGHTS AS THEY STAND → { lead, at(key), has(key, act) → { over: [members], pass: [members] } | null, rowsOf(key), goesOn(key, act), openedBy(key) }. An act done to nobody (TO_NOBODY) has an empty `over`, and `pass` true or false; who may have it from there is bound all the same: given from a label's place it counts for whoever stands in that label or below it, and for nobody who was moved out of it.
 *  `place`: while nobody leads, from the lead's place all the same, as if somebody stood in it. For whoever asks WHAT HANGS ON WHAT (`pruned`, and whom a taking touches); a verdict never asks so, for without a lead nobody has a right */
function standing(team, here = [], { place = false } = {}) {
  const places = team && team.labels ? LAB.placesOf(LAB.treeOf(team, here, sameConversation)) : [], at = (k) => (typeof k !== 'string' || !k ? null : LAB.isPlace(k) ? (places.some((p) => p.place === k) ? k : null) : here.find((x) => sameConversation(x, k)) || null), lead = team ? at(team.lead) : null, held = new Map(), rows = new Map(), given = [];
  const all = here.filter((k) => k !== lead), opened = new Map();
  for (const m of team ? team.members : []) { const k = at(m.key), by = at(m.by); if (k && by && k !== lead) opened.set(by, [...(opened.get(by) || []), k]); }
  for (const r of team ? team.manage : []) {
    const by = r.by === null ? lead : at(r.by), to = at(r.to); if (!to || to === lead || (r.by !== null && !by)) continue;   // (while nobody leads a row from the lead's place stands in the record, and gives nothing: nobody holds what it hangs on)
    const over = free(r.act) ? [] : r.over === 'team' ? all : r.over.flatMap((k) => (k === OWN ? opened.get(to) || [] : [at(k)])).filter((k) => k && k !== lead), id = `${by} ${r.act}`;
    rows.set(id, [...(rows.get(id) || []), { to, act: r.act, over, pass: r.pass, all: r.over === 'team' }]); given.push({ to, id, over, row: r });
  }
  /** `key` has `act` over these, and may pass it on over those; `wide`: over the whole team, whoever comes → did that add anything to what it may pass on */
  const add = (key, act, over, pass, mayPass, wide) => {   // (of an act done to nobody `pass` is whom it may be passed on to)
    const id = `${key} ${act}`, h = held.get(id) || { over: new Set(), pass: new Set(), passes: false, wide: false }, size = () => h.pass.size + (h.passes ? 1 : 0) + (h.wide ? 1 : 0), was = size();
    for (const k of over) h.over.add(k); for (const k of pass) h.pass.add(k); h.passes = h.passes || mayPass; h.wide = h.wide || (mayPass && wide); held.set(id, h);
    return size() > was;
  };
  // the flood: only what somebody may pass on goes further, and it goes again only when it grew, so a circle ends
  const next = lead || place ? ACTS.map((act) => { add(lead, act, all, all, true, true); return `${lead} ${act}`; }) : [];
  for (const p of places) for (const act of LAB.ACTS) for (const k of [p.place, ...(p.lead ? [p.lead] : [])]) { add(k, act, free(act) ? [] : p.reach.filter((x) => x !== k), free(act) ? p.reach : p.reach.filter((x) => x !== k), true, false); next.push(`${k} ${act}`); }
  while (next.length) {
    const id = next.shift(), from = held.get(id);
    for (const r of rows.get(id) || []) { if (free(r.act)) { if (from.pass.has(r.to) && add(r.to, r.act, [], r.pass ? [...from.pass] : [], r.pass, false)) next.push(`${r.to} ${r.act}`); continue; } const reach = r.over.filter((k) => from.pass.has(k)); if (add(r.to, r.act, reach, r.pass ? reach : [], r.pass, r.all && from.wide)) next.push(`${r.to} ${r.act}`); }
  }
  /** the rows by which `key` has what it has, each with what it comes to now: `now` = whom it reaches, `stands`: of an act done to nobody, does it count for this one now */
  const rowsOf = (key) => { const k = at(key); return given.filter((g) => g.to === k).map(({ id, over, row }) => { const from = held.get(id), now = from ? here.filter((x) => x !== k && over.includes(x) && from.pass.has(x)) : []; return { act: row.act, over: row.over, pass: row.pass, by: row.by, at: row.at, now, ...(free(row.act) ? { stands: !!from && from.pass.has(k) } : {}) }; }); };
  /** may `key` pass `act` on → { over: [members], wide } | null. That it reaches nobody at this moment is no No */
  const goesOn = (key, act) => { const k = at(key), h = k && held.get(`${k} ${act}`); return h && h.passes ? { over: here.filter((x) => h.pass.has(x)), wide: h.wide } : null; };
  /** from which place one gives: as the lead of its label where all of them stand in it (of an act done to nobody: whoever gets it), else as itself */
  const placeFor = (who, act, names, to) => { const p = places.find((x) => x.lead === who); return p && LAB.ACTS.includes(act) && (free(act) ? p.reach.includes(at(to)) : Array.isArray(names) && names.every((k) => p.reach.includes(at(k)))) ? p.place : who; };
  return { lead, at, places, placeFor, rowsOf, goesOn, openedBy: (key) => opened.get(at(key)) || [], has: (key, act) => { const k = at(key), h = k && held.get(`${k} ${act}`); return !h || (!free(act) && !h.over.size) ? null : { over: here.filter((x) => h.over.has(x)), pass: free(act) ? h.passes : here.filter((x) => h.pass.has(x)) }; } };
}

/** WHAT WAS GIVEN «OVER THOSE IT OPENS» BY ONE THAT HAS THE RIGHT OVER SOME (`may`) is over the ones that are meant now, by their names: left as that word it would sleep when its giver's right is made less, wake when that is widened again, and grow with whom either of them opens later */
const byNames = (s, over, to, may) => { const out = []; for (const k of over.flatMap((x) => (x === OWN ? s.openedBy(to).filter((y) => may.includes(y)) : [x]))) if (!out.some((y) => y === k || (s.at(y) && s.at(y) === s.at(k)))) out.push(k); return out; };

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
/** MAY IT GIVE THAT RIGHT TO THAT MEMBER, OVER WHOM IT SAYS? Whoever leads gives each, from its place (`by` null), and so does the person (`person`). Another one gives what it has itself with «may be passed on», over those it may pass it on
 *  over: over the whole `team` where it has it over the whole team itself, else over the ones it has, by their names. `over`: 'team', or a list of names and OWN → { ok: true, by, over } | a refusal by name */
function mayPass(team, here, { act, by = null, to, over = [], person = false } = {}) {
  if (!team) return no('no_team', 'that Task Group is no team');
  if (!ACTS.includes(act)) return no('no_such_right', `there is no right "${String(act).slice(0, 40)}" to give: ${ACTS.join(', ')}`);
  const s = standing(team, here), who = person ? null : s.at(by), on = s.at(to); if (!person && !who) return no('not_in_team', 'this conversation is not in that team'); if (!on) return no('no_member', 'that conversation is not in this team');
  if (on === s.lead) return no('on_lead', 'that conversation leads the team and may do all of it: there is nothing to give'); if (on === who) return no('on_oneself', 'nobody gives itself a right: ask whoever may', { ask: s.lead });
  let names = 'team'; if (free(act)) names = []; else if (over !== 'team') {
    names = []; for (const k of over) { const x = k === OWN ? OWN : s.at(k); if (!x) return no('no_member', 'one of those is not in this team'); if (x === s.lead) return no('on_lead', 'nobody acts on whoever leads the team: that one is the person\'s'); if (x === on) return no('over_itself', 'nobody acts on itself, so no right is given over the one that gets it'); if (!names.includes(x)) names.push(x); }
    if (!names.length) return no('over_missing', 'say over whom');
  }
  if (person || who === s.lead) return { ok: true, by: null, over: names };   // (…`bound`, of what a member gives: it reaches no further than the ones it has now)
  const h = s.has(who, act), on1 = s.goesOn(who, act); if (!h && !s.lead) return no('nobody_leads', 'nobody leads this team now, so nobody has that right until the person says who does');   // (whoever leads a label has what it has there all the same, to give as well as to take)
  if (!h && on1) return no('not_to_pass_on', 'it may pass that on, and has it over nobody so far', { ask: s.lead }); if (!h) return no('no_right', `this conversation has no right to ${DOES[act]}${free(act) ? ' in this team' : ' anybody here'}, so it cannot give it: ask its lead`, { ask: s.lead });
  if (free(act) ? !h.pass : !h.pass.length) return no('not_to_pass_on', `this conversation may ${DOES[act]}${free(act) ? '' : ' members'} and may not pass that on: ask its lead`, { ask: s.lead });
  if (free(act) && on1 && !on1.over.includes(on)) return no('not_to_pass_on', 'it may pass that on to whoever stands in its label or below it, and that conversation does not', { ask: s.lead });
  const beyond = Array.isArray(names) && !free(act) ? names.filter((k) => k !== OWN && !h.pass.includes(k)) : []; if (beyond.length) return no('not_to_pass_on', 'it may not pass that on over', { ask: s.lead, beyond });
  // over the whole team, whoever comes: from one that has it so. Whoever has it over some gives it over those, by their names: said as the whole team it would grow with the giver's own right, and come back whole after that was made less
  if (names === 'team' && !on1.wide) { names = h.pass.filter((k) => k !== on); return names.length ? { ok: true, by: s.placeFor(who, act, names, on), over: names, bound: true } : no('not_to_pass_on', 'it may pass that on over that very member alone, and nobody acts on itself', { ask: s.lead }); }
  // over whom that member opens itself: whoever has it over names alone gives it over those of them that are there now, by their names (byNames), never over the ones to come
  if (names.includes(OWN) && !on1.wide) { names = byNames(s, names, on, h.pass); return names.length ? { ok: true, by: s.placeFor(who, act, names, on), over: names, bound: true } : no('not_to_pass_on', 'it may pass that on over some by name, and whom that member opens itself is none of them', { ask: s.lead }); }
  return { ok: true, by: s.placeFor(who, act, names, on), over: names };
}
/** WHOSE ROWS MAY IT TAKE FROM THAT MEMBER? Its own. By the right to `give` over that member, what any member gave it. What was given from the place of a label: whoever leads that one, or one above it. Whoever leads the team, and the person: every one. What was given from the lead's place a member does not take → { ok: true, mine(by) } | a refusal */
function mayTake(team, here, { by = null, from, person = false } = {}) {
  if (!team) return no('no_team', 'that Task Group is no team');
  const s = standing(team, here), who = person ? null : s.at(by), on = s.at(from); if (!person && !who) return no('not_in_team', 'this conversation is not in that team'); if (!on) return no('no_member', 'that conversation is not in this team');
  if (on === s.lead) return no('on_lead', 'that conversation leads the team: only the person says who leads instead'); if (on === who) return no('on_oneself', 'nobody takes a right from itself: ask whoever may', { ask: s.lead });
  const all = person || who === s.lead, wide = all || ((s.has(who, 'give') || {}).over || []).includes(on);
  const at = (k) => s.places.some((p) => p.place === k && (p.lead === who || p.above.includes(who))); return { ok: true, all, mine: (k) => all || (k !== null && (LAB.isPlace(k) ? at(k) : wide || sameConversation(k, who))) };
}
/** WHAT ONE MEMBER MAY DO, for `show` and for the page → [{ act, over: [members], pass }], whom it may act on alone. `pass` = the ones it may pass that right on over. `s`: as it stands, where the caller has worked that out for all of them */
function rightsOf(team, here, key, s = standing(team, here)) { return ACTS.map((act) => ({ act, ...s.has(key, act) })).filter((r) => r.over).map((r) => ({ ...r, over: r.over.filter((k) => k !== s.at(key)) })).filter((r) => free(r.act) || r.over.length); }
/** WHAT HUNG ON A RIGHT THAT IS GONE GOES WITH IT, and does not wake when its giver is given that right again: of a team's record as it is stored (`raw`), the rows of members are left out whose giver may not pass that right on any more, and
 *  in the others the names that it may not pass it on over; one over the whole team, or over whom its holder opens, whose giver has it over some by now, is over those by name. WHILE NOBODY LEADS it is judged from the lead's place all the same: what that place gave stands there for whoever comes, and a right that is
 *  taken from a member in that time takes along what hung on it, as at any other → raw, or a new one */
function pruned(raw, here) {
  const list = raw && Array.isArray(raw.manage) ? raw.manage : [], given = (r) => !!r && typeof r === 'object' && r.by !== null; if (!list.some(given)) return raw;
  const s = standing(TR.read(raw, here), here, { place: true }); let moved = false;
  const next = list.flatMap((r) => {
    const row = given(r) ? TR.manageRow(r) : null; if (!row) return [r]; const all = [r], on = s.goesOn(row.by, row.act); if (!on) { moved = true; return []; }
    if (free(row.act)) { if (on.over.includes(s.at(row.to))) return all; moved = true; return []; } if (row.over === 'team' && on.wide) return all; if (row.over === 'team') { moved = true; const some = on.over.filter((k) => k !== s.at(row.to)); return some.length ? [{ ...r, over: some }] : []; }
    const left = (on.wide ? row.over : byNames(s, row.over, row.to, on.over)).filter((k) => k === OWN || on.over.includes(s.at(k))); if (left.length === row.over.length && left.every((k, i) => k === row.over[i])) return all; moved = true; return left.length ? [{ ...r, over: left }] : [];
  });
  return moved ? { ...raw, manage: next } : raw;
}
/** WHO MAY DO THIS TO THAT MEMBER → [members], the lead among them */
function whoMay(team, here, act, on, s = standing(team, here)) { const to = s.at(on); return !to || to === s.lead ? [] : here.filter((k) => k !== to && ((s.has(k, act) || {}).over || []).includes(to)); }

module.exports = { DOES, standing, may, shares, mayPass, mayTake, rightsOf, pruned, whoMay };
