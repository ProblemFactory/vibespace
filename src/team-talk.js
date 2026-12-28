'use strict';
// HOW MUCH THE MEMBERS OF A TEAM WRITE TO EACH OTHER (row B-5418, 主开发 r18278, lane bl-design). PURE (CJS), imports nothing.
//
// A message between two agents lands in ONE place (src/server/groups-engine.js post). Behind the landed line it adds to one row of that group's own record, `talk`: the day, the team with the two, the kind. A record
// that is written with every message anyway: no file of its own, no write more. A COUNT AND THE HOUR OF THE LAST ONE, NO WORD OF ANY MESSAGE. The kinds:
//   direct  between the two alone · named  in a group, to whom it names · handed  a task handed over (src/server/worker-dispatch.js) · group  to a group, naming nobody: ONE message, shared out over everybody else in it
// ONLY WHAT STANDS BETWEEN TWO OF ONE TEAM IS KEPT: of a group's message the share of whoever is outside goes to nobody. The person's own messages are no talk of the team.
// A STATISTIC: a message goes out whatever becomes of its count. Days older than seven go with the next message in that group, and nobody reads them before that.
// The group's record is written with every message, so a day holds ROWS_DAY pairs at the most: more than twenty who all write in one group are counted among those that wrote first that day.
const DAY_MS = 86400e3, DAYS = 7, ROWS_DAY = 200;
const KINDS = Object.freeze(['direct', 'named', 'handed', 'group']);
/** what a message that is meant for one weighs, where a group's is 1 for all of them together */
const MEANT = 3;
const dayOf = (at) => new Date(at).toISOString().slice(0, 10);
/** the last day that counts no more, at that moment */
const gone = (at) => dayOf(at - DAYS * DAY_MS);

/** `talk` of a group behind one message, or null: it is between no two of one team. `to`: everybody whom it is for; `teamOf(id)`: the living team a conversation is of */
function withMessage(talk, { from, to, kind, at, teamOf }) {
  const team = KINDS.includes(kind) ? teamOf(from) : null; if (!team) return null;
  const others = [...new Set(to)].filter((id) => id !== from), mine = others.filter((id) => teamOf(id) === team); if (!mine.length) return null;
  const today = dayOf(at), days = Object.fromEntries(Object.entries(talk || {}).filter(([d]) => d > gone(at))), rows = { ...days[today] };
  for (const id of mine) {
    const key = [team, ...[from, id].sort()].join(' '), row = rows[key] || {}; if (!rows[key] && Object.keys(rows).length >= ROWS_DAY) continue;
    rows[key] = { ...row, [kind]: (row[kind] || 0) + 1, ...(kind === 'group' ? { share: (row.share || 0) + 1 / others.length } : {}), last: Math.max(Number(row.last) || 0, at) };
  }
  return { ...days, [today]: rows };
}

/** WHO OF A TEAM WROTE TO WHOM IN THE LAST SEVEN DAYS → [{ a, b, direct, named, handed, group, weight, last }], the most first. `groups`: the groups' records; `nowOf(group, id)`: what a conversation is called now that was
 *  that one there; `here(id)`: is it in the team still */
function pairsOf(groups, { team, at, nowOf = (g, id) => id, here = () => true }) {
  const sum = new Map();
  for (const g of groups) for (const [day, rows] of Object.entries((g && g.talk) || {})) if (day > gone(at)) for (const [key, row] of Object.entries(rows)) {
    const [T, ...two] = key.split(' '); if (T !== team) continue; const [a, b] = two.map((id) => nowOf(g, id)).sort(); if (!a || !b || a === b || !here(a) || !here(b)) continue;
    const s = sum.get(`${a} ${b}`) || { a, b, direct: 0, named: 0, handed: 0, group: 0, share: 0, last: 0 };
    for (const k of [...KINDS, 'share']) s[k] += Number(row[k]) || 0;
    s.last = Math.max(s.last, Number(row.last) || 0); sum.set(`${a} ${b}`, s);
  }
  return [...sum.values()].map(({ share, ...s }) => ({ ...s, weight: Math.round((MEANT * (s.direct + s.named + s.handed) + share) * 100) / 100 })).sort((x, y) => y.weight - x.weight || y.last - x.last || (x.a + x.b < y.a + y.b ? -1 : 1));
}

module.exports = { withMessage, pairsOf, DAYS, ROWS_DAY, MEANT, KINDS };
