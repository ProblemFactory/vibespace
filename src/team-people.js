'use strict';
/**
 * WHO IS OF A TEAM, AND FROM WHEN TO WHEN (out of src/server/team-spent.js, for two askers: `vibespace-team spent` and the Usage window, which shows a team as one row). PURE: what the Task Groups hold in memory is handed in, and no
 * file is read. ONE RULE FOR BOTH, so that the two say one figure for one stretch of time:
 *   · ONLY WHAT WAS DONE IN THE TEAM COUNTS: from when a member came into it, and where that is not known from when the team was made.
 *   · WHOEVER LEFT IT (archived, taken out) COUNTS UP TO THEN, also where it was brought out of the archive since (`outAt`, src/team-record.js). Where nobody can say when it left, nothing of it is counted, and it is named.
 *   · WHAT ONE DID BEFORE IT WAS CLEARED is its own still, under the id it goes on with; so is what it did before its id changed (a copy at a resume), by the list that the Task Groups keep of that (`namesBefore`).
 */
const { sameConversation, conversationOf, leftMarks, leftNamesOf } = require('./task-membership.js');

/** the members of the team, each with every id that it had in it, and from when on it counts → { keyOf(cid), came(key), sure(key): is that known, openedBy(key, me) } · `left`: who was of it and is no more → key → when it left, 0 = nobody can say
 *  · `how(key)`: 'archived', or 'out': it was taken out · `ids`: id → key. `members`: the rows of its record (src/team-record.js read), `here`: the group's list, `left`: its marks of who left */
function peopleOf({ members = [], here: list = [], left: marked = [], createdAt = 0 } = {}) {
  const goes = new Map(members.filter((m) => m.goneOn).map((m) => [conversationOf(m.key), m.goneOn])), end = (key) => { let k = key; for (let i = 0; i < 20 && goes.has(conversationOf(k)); i++) k = goes.get(conversationOf(k)); return k; }, here = (k) => list.find((x) => sameConversation(x, k)) || null;
  const marks = leftMarks(marked), left = new Map(), how = new Map(), out = (key) => { const k = [...left.keys()].find((x) => sameConversation(x, key)) || key; if (!left.has(k)) { const m = marks.find((x) => leftNamesOf(x).some((y) => sameConversation(y, k))); const row = m ? null : members.find((y) => sameConversation(y.key, k)); left.set(k, m ? Number(m.at) || 0 : (row && Number(row.outAt)) || 0); how.set(k, (m && m.by === 'archive') || (row && row.outAt) ? 'archived' : 'out'); } return k; }, last = (key) => { const k = end(key); return here(k) || here(key) || out(k); };   // (a cleared chat that is on the list still, while the one that has its place left: it is one of its own again, and what it does goes on)
  for (const m of marks) if (!m.k.startsWith('webui:')) last(m.k);
  const ids = new Map([...list, ...left.keys()].map((k) => [conversationOf(k), k])), came = new Map(), opener = new Map(), made = Number(createdAt) || 0;
  // (the row that a cleared chat leaves behind says when it was cleared, not when it came in: the one that has its place now keeps that)
  const said = (k, m) => { if (m.at && !m.goneOn) came.set(k, Math.min(came.get(k) || Infinity, m.at)); const by = m.by || m.hadBy; if (by && !opener.has(k)) opener.set(k, by); };
  for (const m of members) { const k = last(m.key); ids.set(conversationOf(k), k); ids.set(conversationOf(m.key), k); said(k, m); }
  for (const m of members) if (m.goneOn && here(m.key) && sameConversation(last(m.key), m.key)) { const row = members.find((x) => sameConversation(x.key, end(m.key))); if (row) said(last(m.key), row); }   // (…since when it is here, and who opened it, its place's row says)
  return { ids, left, how: (k) => how.get(k) || null, keyOf: (cid) => ids.get(String(cid)) || null, came: (k) => came.get(k) || made, sure: (k) => came.has(k), openerOf: (k) => { const by = opener.get(k); return by ? last(by) || by : null; }, openedBy: (k, me) => { const by = opener.get(k); return !!by && sameConversation(last(by) || by, me); } };
}

/** THE SAME AS STRETCHES OF TIME: which conversation's requests are the team's, from when to when (both ends in it), and whose → [{ sid, key, from, till, guess?: nobody wrote down when it came in }]. `until`: when the team itself ended (it was archived or deleted), `before`: what ids
 *  were called that changed: [{ was, now, at }], the earliest first. Of whoever left at a time that nobody knows there is none */
function spansOf(P, { until = Infinity, before = [] } = {}) {
  const out = [], put = (sid, key, from, till) => { if (P.left.get(key) === 0) return; const a = Math.max(from, P.came(key)), b = Math.min(till, until, P.left.get(key) || Infinity); if (a <= b) out.push({ sid, key, from: a, till: b, ...(P.sure(key) ? {} : { guess: true }) }); };
  for (const [sid, key] of P.ids) put(sid, key, -Infinity, Infinity);
  const way = movesOf(before), ends = new Map(); for (const m of way.all) if (!P.ids.has(m.was)) ends.set(m.was, [...(ends.get(m.was) || []), m.at]);
  for (const [was, ats] of ends) ats.forEach((at, i) => { const key = P.keyOf(way.now(was, at)); if (key) put(was, key, i ? ats[i - 1] + 1 : -Infinity, at); });
  return out;
}
/** ids that changed → { all: in the order of time, now(id, at): what the conversation that was called `id` at that time is called now }. An id that was taken up again after its change is a conversation of its own from then on */
function movesOf(list) {
  const all = (Array.isArray(list) ? list : []).filter((m) => m && m.was && m.now && m.was !== m.now && Number.isFinite(m.at)).map((m, n) => ({ ...m, n })).sort((a, b) => a.at - b.at || a.n - b.n).map((m, n) => ({ was: String(m.was), now: String(m.now), at: m.at, n })), by = new Map();
  for (const m of all) by.set(m.was, [...(by.get(m.was) || []), m]);
  return { all, now: (id, at = -Infinity) => { let s = String(id), last = -1, m; while ((m = (by.get(s) || []).find((x) => x.n > last && x.at >= at))) { s = m.now; last = m.n; } return s; } };
}

/** A TEAM AS ITS USE IS COUNTED, in plain data and by the bare ids → { id, title, lead, members: [{ key, as: its name with its program («claude:<id>»), by: who opened it | null, left?: 'archived' | 'out' }], spans: [{ sid, key, from, till }] }. `raw`: the group as the store has it, `led`: its record as it holds (src/team-record.js read) */
function teamOf(raw, led, { until = Infinity, before = [] } = {}) {
  const P = peopleOf({ members: led.members, here: raw.sessions, left: raw.left, createdAt: raw.createdAt }), idOf = (k) => (k ? conversationOf(k) : null);
  return { id: raw.id, title: raw.title, lead: idOf(led.lead), members: [...new Set(P.ids.values())].map((k) => ({ key: idOf(k), as: k, by: idOf(P.openerOf(k)), ...(P.left.has(k) ? { left: P.how(k) } : {}) })), spans: spansOf(P, { until, before }).map((s) => ({ ...s, key: idOf(s.key) })) };
}
/** when a team that is put away ended: an older release did not write that down, and then it is when the group was last changed */
const endOf = (raw) => (raw.archived ? Number(raw.archivedAt) || Number(raw.updatedAt) || 0 : Infinity);
/** …and what is kept of it as it is deleted at `at`; null: nobody did anything in it. Its stretches all have an end */
function goneOf(raw, led, { at, before = [] }) { const t = teamOf(raw, led, { until: Math.min(at, endOf(raw)), before }); return t.spans.length ? { ...t, title: String(t.title || ''), at } : null; }

module.exports = { peopleOf, spansOf, movesOf, teamOf, endOf, goneOf };
