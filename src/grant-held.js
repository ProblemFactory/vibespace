'use strict';
// WHO MAY USE IT TODAY, WHERE A ROW NAMES A TEAM (row B-5418; 主开发 r18278 (4), lane bl-design). PURE.
//
// A row of data/grants.json says whom the person gave a thing to. In a team it may also name a PLACE: whoever leads it (`post`), and one whom another member lets use it too (`member`, a share):
// src/grant-model.js TEAM_KINDS. Who that is changes with nobody writing the row: another one leads, a member leaves, the person takes the thing from the one who shared it. So it is worked out here at every
// judging, out of the row as stored and the teams as they are, and handed to the one judge as ordinary entries (`admits`). This file lets nobody in.
//   A SHARE STANDS WHILE ITS GIVER MAY USE THE THING ITSELF, by the person's word or by another share that stands. The flood goes from whoever has it by the person's word along the shares. Two who shared it
//     with each other hold up nothing, and what is taken from one is gone for everybody it was shared with, with nothing to clean up.
//   ALONG IT THE SETTINGS ONLY GET NARROWER (grant-model meetEntry): a share says less than its giver has, or the same, and never more. Two roads to one member are two entries, each in a row of its own: rows add.
//   WHAT IS NOT PASSED ON: an entry that says `keeps` («only this one»), and a Task Group's that says `only`, for it is about that group's own members. Whoever the row leaves out has nothing and passes on nothing.
//   WHO IS NOT OF THE TEAM gave nothing in it and gets nothing in it. The group's own list says who is.
//   WHAT THE LEAD KEEPS FROM A MEMBER (src/team-record.js notFor) stands in that one's facts, as a mark at its groups: it has nothing of it by the team, no share of it reaches it, and it passes none on. What the person gave it by its
//     own name it has, and may pass on. One that lets nobody else use what it has (`shares: false`) gives nothing at all.
//   AN AUTOMATION KEY IS SHARED BY WHOEVER LEADS, AND BY NOBODY ELSE (grant-model BY_LEAD): its share stands while its giver leads. Another one leads: what the one before had passed on of a key is over, also where the person gave that one the key by its name.
//   A SHARE MAY BE NARROWER THAN THE THING ITS GIVER HAS: this login of somebody who may use every login of the site, one chat of somebody who has the account. Then the giver stands in a row of a wider thing (`wider`), as that
//     row holds today. It is asked only whether the giver has it there; whom that row lets in besides is that row's own, and whom THIS row leaves out is left out of this one alone.
//     WHOM THE PERSON LEFT OUT OF THE WIDER THING GETS NO PART OF IT BY A SHARE: left out of an account, a member is let into one of its chats by the person's own word for that chat, never by another member's.
//     What the lists say of one and the same in several of them (every chat of an account may be answered, this one only drafted) is what the nearest says: so a share of the nearer thing says no more than its giver has THERE.
//   WHAT NOBODY CAN READ GIVES NOTHING, AND IS NO «NO»: where it cannot be told now whether a giver has it (at a hub's start its groups may not be read yet), the share stays in the row as it is, for whoever it is for and
//     whoever has it from that one. The judge says «not known now» of it (grant-model judgePrepared), and whoever holds the thing keeps it till it is known.
//
// EVERY ENTRY OF A ROW THAT WAS WORKED OUT CARRIES `worked`, and the one writer refuses it by that word (grant-model WORKED_WORDS). Whoever changes a list, and a page that shows one to be changed, reads the row as
// stored (src/server/grants-store.js rowsFor); this reading is for the judges alone (its heldRows, heldOfDoor). `worked`: true · { team, post: true } · { team, from: who shared it }.
const GM = require('./grant-model.js');

/** how many times a share may be looked at in one row: a bound, for a flood is as long as the settings along it differ. What is past it is not given */
const STEPS_MAX = 4000;

/** ONE ROW, AS STORED → the rows it stands for today: the very same one where it names no place in a team.
 *  `wider`: the rows of the wider things that this one is part of, as they hold today; `parts`: the names of all of them, for those that have no row. `teams`: { of(team) → { lead: key | null, members: [{ key, keys: [every name it answers to], shares: false = it lets nobody else use what it has }] } | null,
 *  facts(team, member) → its facts for the judge (src/caller-facts.js) }. `meet`: how two settings meet, for a door that has its own */
function heldRows(stored, teams, { meet = GM.meetEntry, wider = [], parts = [] } = {}) {
  const n = GM.normRow(stored), places = n.ok ? n.row.to.filter(GM.ofTeam) : [];
  if (!places.length) return [stored];
  const { to, except, rule, blocks, cleared, ...head } = n.row, named = to.filter((e) => !GM.ofTeam(e)), byPerson = GM.prepareRow({ ...head, to: named, except }), above = (typeof wider === 'function' ? wider() : wider).map(GM.prepareRow), got = [], near = [head.resource, ...above.map((r) => r.row && r.row.resource)], things = [head, ...parts.map((x) => (typeof x === 'string' ? { door: head.door, resource: x } : x))];
  /** …of what lets one in, the line of the nearest of these things for each whom it names */
  const nearest = (hits) => { const best = new Map(), at = (h) => near.indexOf(h.row.resource); for (const h of hits) { const k = GM.principalKey(h.entry); if (!(best.get(k) <= at(h))) best.set(k, at(h)); } return hits.filter((h) => at(h) === best.get(GM.principalKey(h.entry))); };
  for (const id of new Set(places.map((e) => e.team))) {
    const team = teams.of(id); if (!team) continue;
    const at = (key) => team.members.find((m) => m.keys.includes(key)) || null, lead = team.lead ? at(team.lead) : null, its = new Map();
    const as = ({ kind, team: _t, key, from, keeps, name, ...settings }, m, worked) => ({ ...settings, kind: 'conversation', key: m.key, worked });
    /** what `m` has, and may pass on; `open`: may an entry of this row be for it: no where the row leaves it out, or nobody can tell; `shut`: a wider thing's row leaves it out, so no share is; `unread`: nobody can tell whether it has anything */
    const has = (m) => {
      if (its.has(m)) return its.get(m);
      const facts = teams.facts(id, m), v = GM.admits([byPerson], facts, things), open = !facts.nobody && (v.ok || v.code === 'not_granted' || v.code === 'fork_pending') && !GM.notForThis(facts, things);
      const up = above.length ? GM.admits(above, facts, things) : { ok: false }, on = nearest((facts.nobody ? [] : [v, up]).flatMap((x) => (x.ok ? x.hits : []))).map((h) => h.entry).filter((e) => !e.keeps && (e.kind === 'conversation' || (e.kind === 'group' && !e.only)));
      const o = { open, shut: up.code === 'excepted', unread: !on.length && [v, up].some((x) => x.code === 'groups_unreadable'), on };
      its.set(m, o); return o;
    };
    for (const p of places) {
      if (p.kind !== 'post' || p.team !== id || !lead || !has(lead).open) { if (p.kind === 'post' && p.team === id && lead && has(lead).unread) got.push(p); continue; }
      const e = as(p, lead, { team: id, post: true }); got.push(e); if (!p.keeps) has(lead).on.push(e);
    }
    const all = places.filter((s) => s.kind === 'member' && s.team === id).map((s) => ({ s, from: at(s.from), m: at(s.key) })).filter((x) => x.from && x.m && x.from !== x.m && x.from.shares !== false && (!GM.BY_LEAD.includes(head.door) || x.from === lead)), shares = all.filter((x) => (has(x.from).open || has(x.from).on.length) && has(x.m).open && !has(x.m).shut);
    const dark = new Set([...its].filter(([, o]) => o.unread).map(([m]) => m)); for (let n = -1; n !== dark.size;) { n = dark.size; for (const x of all) if (dark.has(x.from)) dark.add(x.m); }
    for (const x of all) if (dark.has(x.from)) got.push({ ...x.s, key: x.m.key });
    let steps = 0;
    for (let grew = true; grew && steps < STEPS_MAX;) {
      grew = false;
      for (const { s, from, m } of shares) for (const e of [...has(from).on]) {
        steps++; const x = meet(head.door, as(s, m, { team: id, from: from.key }), e), mine = has(m).on;
        if (!x || mine.some((y) => GM.saysOf(y) === GM.saysOf(x) && !!y.worked && y.worked.from === from.key)) continue;   // (whoever lets it use the same is named, each by its own share: one of them may take that back)
        mine.push(x); got.push(x); grew = true;
      }
    }
  }
  // one member once a row, as every row has it: a second entry of the same one stands in the next row, with the same ones left out
  const rows = [{ of: new Set(), to: [] }];
  for (const e of [...named, ...got]) { const k = GM.principalKey(e); let r = rows.find((x) => !x.of.has(k) && x.to.length < GM.LIST_MAX); if (!r) rows.push(r = { of: new Set(), to: [] }); r.of.add(k); r.to.push(e); }
  const mark = (e) => (e.worked ? e : { ...e, worked: true });
  return rows.map((r, i) => ({ ...head, to: r.to.map(mark), except: except.map(mark), ...(i ? {} : { ...(rule ? { rule } : {}), ...(blocks ? { blocks } : {}), ...(cleared ? { cleared } : {}) }), worked: true }));
}

module.exports = { heldRows, STEPS_MAX };
