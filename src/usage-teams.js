'use strict';
/**
 * A TEAM IS ONE ROW WHERE THE USAGE IS SHOWN BY CONVERSATION (the person's word of 2026-12-31). PURE: whose a request is, by its conversation and its time, out of the stretches that src/team-people.js gives. src/usage-history.js
 * asks it as it folds the ledger; the hub's own facts of the teams come from src/server/usage-teams.js as plain data, for the fold may run in a worker.
 *   a team = { id, title, archived?, deleted?, lead: a member's id | null, members: [{ key: its id, name, by: who opened it | null, left?: 'archived' | 'out' }], spans: [{ sid, key, from, till }] }
 * What lies outside of every stretch stays a row of its own conversation: nothing is guessed.
 */
const ROW = 'team:';
const rowOf = (id) => ROW + id;

/** `teams` → { at(sid, ts): whose it is → { row, team, key } | null, splits(sid, first, last): do a team's ends lie between the two, so that what was done then is of two rows, sids(): the conversations that are of one at some time, of(row): the team } */
function compile(teams) {
  const by = new Map(), rows = new Map();
  for (const team of teams || []) { const row = rowOf(team.id); rows.set(row, team); for (const s of team.spans || []) { if (!by.has(s.sid)) by.set(s.sid, []); by.get(s.sid).push({ row, team, key: s.key, from: s.from, till: s.till }); } }
  // (one conversation is of one team at a time: where two of them claim the same hour, for it is not known when the first one ended, the later coming in ends the first)
  for (const l of by.values()) { l.sort((a, b) => a.from - b.from); l.forEach((s, i) => { if (l[i + 1] && l[i + 1].row !== s.row) s.till = Math.min(s.till, l[i + 1].from - 1); }); }
  const at = (sid, ts) => { const l = by.get(sid); if (l) for (const s of l) if (ts >= s.from && ts <= s.till) return s; return null; };
  return { at, splits: (sid, first, last) => { const l = by.get(sid); return !!l && first !== last && l.some((s) => s.from <= s.till && ((s.from > first && s.from <= last) || (s.till >= first && s.till < last))); }, sids: () => by.keys(), of: (row) => rows.get(row) || null };
}

module.exports = { compile, rowOf, ROW };
