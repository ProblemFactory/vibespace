// A TEAM'S ROW IN THE USAGE WINDOW, UNFOLDED (the person's word of 2026-12-31: a team is one row, and its members are seen on a press). PURE: imports nothing and touches no DOM; the tables (./usage-window.js, ./usage-dashboard.js) draw what it says.
// A row of the hub's answer that is a team has `team` { id, archived?, deleted? } and `members` (docs/kb-api.md, GET /api/usage-stats). Its lines make up its figure: whoever leads first, the others by what they used, whom a member opened below that one,
// and whoever is in the team no more in one line, for no part of the figure is left out.

const FIELDS = ['requests', 'sessions', 'input', 'cacheWrite5m', 'cacheWrite1h', 'cacheWrite', 'cacheRead', 'output', 'totalInput', 'totalTokens', 'cost', 'unpricedRequests', 'unpricedTokens'];
/** rows of figures as one → the same fields, added (a share is worked out anew) */
export function addFigures(rows) {
  const out = {}; for (const f of FIELDS) out[f] = (rows || []).reduce((n, r) => n + (Number(r && r[f]) || 0), 0);
  for (const f of ['unpricedRequests', 'unpricedTokens']) if (!out[f]) delete out[f];
  return { ...out, cacheHitRatio: out.totalInput ? out.cacheRead / out.totalInput : 0 };
}
/** THE LINES → [{ member, depth, by? } | { gone: 'archived' | 'out', n, members, figures }]. `val`: what they are ranked by · `by`: the member that opened it, whose line stands above */
export function teamLines(row, val) {
  const all = (row && row.members) || [], here = all.filter((m) => !m.left), lead = here.find((m) => m.lead) || null, rest = here.filter((m) => m !== lead).sort((a, b) => val(b) - val(a)), has = new Set(rest.map((m) => m.key));
  const under = new Map(), top = []; for (const m of rest) if (m.by && m.by !== m.key && has.has(m.by)) under.set(m.by, [...(under.get(m.by) || []), m]); else top.push(m);
  const out = lead ? [{ member: lead, depth: 0 }] : [], seen = new Set(), put = (m, depth, by) => { if (seen.has(m.key)) return; seen.add(m.key); out.push({ member: m, depth, ...(by ? { by } : {}) }); for (const k of under.get(m.key) || []) put(k, depth + 1, m); };
  for (const m of top) put(m, 0); for (const m of rest) put(m, 0);   // (two that are said to have opened each other still have a line)
  for (const gone of ['archived', 'out']) { const its = all.filter((m) => (gone === 'out' ? m.left && m.left !== 'archived' : m.left === gone)); if (its.length) out.push({ gone, n: its.length, members: its, figures: addFigures(its) }); }
  return out;
}
/** the three of a team that used most, for where nothing can be unfolded: [{ name, … }] of `members`, by `val` */
export const firstThree = (members, val) => [...(members || [])].filter((m) => val(m) > 0).sort((a, b) => val(b) - val(a)).slice(0, 3);
/** how a team, and a member, is called: the same words in a table, a chart and a tip */
export const teamName = (row, t) => { if (row.team.deleted && !row.name) return t('Deleted team'); const w = t('Team: {team}', { team: row.name || row.key }); return row.team.deleted ? `${w} ${t('(deleted)')}` : row.team.archived ? `${w} ${t('(archived)')}` : w; };
/** …and the small line under its name: of a team, that its figure is that of so many together; of one that a member opened, whose it is (a deeper line alone says it to nobody) */
export const teamNote = (row, t) => t('{n} sessions together', { n: (row.members || []).length });
export const memberNote = (line, t) => (line.by ? t('Opened by {name}', { name: memberName(line.by, t) }) : '');
export const memberName = (m, t) => m.name || t('Unnamed conversation · {id}', { id: String(m.key).slice(0, 8) });
export const goneName = (line, t) => (line.gone === 'archived' ? t('Archived: {n}', { n: line.n }) : t('In the team no more: {n}', { n: line.n }));
/** `rows` cut to a list's length keep the one that was asked for (a press on a team in a chart leads to its row) */
export const withAsked = (shown, all, key) => (key && !shown.some((r) => (r.raw || r).key === key) ? [...shown, ...all.filter((r) => (r.raw || r).key === key)] : shown);
