'use strict';
/**
 * A TEAM IS ONE ROW WHERE THE USAGE IS SHOWN BY CONVERSATION (the person's word of 2026-12-31). PURE: whose a request is, by its conversation and its time, out of the stretches that src/team-people.js gives. src/usage-history.js
 * asks it as it folds the ledger; the hub's own facts of the teams come from src/server/usage-teams.js as plain data, for the fold may run in a worker.
 *   a team = { id, title, archived?, deleted?, lead: a member's id | null, members: [{ key: its id, name, by: who opened it | null, left?: 'archived' | 'out' }], spans: [{ sid, key, from, till, guess?: nobody wrote down when it came in }] }
 * What lies outside of every stretch stays a row of its own conversation: nothing is guessed.
 */
const ROW = 'team:';
const rowOf = (id) => ROW + id;

/** ONE CONVERSATION IS OF ONE TEAM AT A TIME. Where two stretches claim the same hour, for it is not known when it came into one of them (`guess`: then from when that team was made), the hour is of the stretch whose beginning is known, the latest of
 *  these; then of one that has ended; what a stretch does not get is cut out of it, and it goes on behind that → the stretches, none over another, in the order of time */
function shared(l) {
  const rank = (s) => (!s.guess ? 0 : Number.isFinite(s.till) ? 1 : 2), out = [];
  for (const s of [...l].sort((a, b) => rank(a) - rank(b) || b.from - a.from)) {
    let free = [[s.from, s.till]]; for (const x of out) free = free.flatMap(([a, b]) => (x.till < a || x.from > b ? [[a, b]] : [[a, x.from - 1], ...(Number.isFinite(x.till) ? [[x.till + 1, b]] : [])].filter(([p, q]) => p <= q)));
    for (const [from, till] of free) out.push({ ...s, from, till });
  }
  return out.sort((a, b) => a.from - b.from);
}

/** `teams` → { at(sid, ts): whose it is → { row, team, key } | null, splits(sid, first, last): do a team's ends lie between the two, so that what was done then is of two rows, sids(): the conversations that are of one at some time, of(row): the team } */
function compile(teams) {
  const by = new Map(), rows = new Map();
  for (const team of teams || []) { const row = rowOf(team.id); rows.set(row, team); for (const s of team.spans || []) { if (!by.has(s.sid)) by.set(s.sid, []); by.get(s.sid).push({ row, team, key: s.key, from: s.from, till: s.till, guess: !!s.guess }); } }
  for (const [sid, l] of by) by.set(sid, shared(l));
  const at = (sid, ts) => { const l = by.get(sid); if (l) for (const s of l) if (ts >= s.from && ts <= s.till) return s; return null; };
  return { at, splits: (sid, first, last) => { const l = by.get(sid); return !!l && first !== last && l.some((s) => s.from <= s.till && ((s.from > first && s.from <= last) || (s.till >= first && s.till < last))); }, sids: () => by.keys(), of: (row) => rows.get(row) || null };
}

module.exports = { compile, shared, rowOf, ROW };
