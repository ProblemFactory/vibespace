'use strict';
/**
 * THE CHART OF A TEAM, HELD AT THE HUB (row B-5418; 主开发 r18278 / r18279, lane bl-design). ORCH: the facts of one team for PURE src/team-chart.js, and the last picture of each, so that every page draws the same one and the next begins
 * where this one stands. For the person's page alone (GET /api/teams/:id/chart, src/server/team-press.js).
 *
 *   IT IS WORKED OUT WHEN A PAGE ASKS, never by itself: the same facts are the same picture, handed out again. A team whose chart nobody looks at costs nothing.
 *   THE PICTURES ARE KEPT IN MEMORY. After a start of VibeSpace a chart is laid out anew from the same facts; nothing else is lost by that.
 *   WHILE THE COUNTS CANNOT BE READ (the message groups are not up yet) nobody knows who talks: `talk` is null, and the picture goes on by what was counted last. One that was drawn before anything was ever counted is handed out again
 *     while it lasts and is no beginning for the first real one, which is laid out from scratch. Said once in the journal, not at each look.
 *   A MEMBER WHOSE ID CHANGES keeps its place: where one goes and one comes in one picture, the one takes the spot of the other. So does a chat that was cleared: its place in the team went on with its window (`goneOn`), and that
 *     is where it stands on the chart too; the conversation of before, which is still of the team, comes in as a new one.
 */
const CHART = require('../team-chart.js');
const RIGHTS = require('../team-rights.js');
const { TO_GIVE, TO_NOBODY } = require('../team-record.js');
const { sameConversation } = require('../task-membership.js');

/** what one may do to another, as the panel of a line says it */
const OVER = Object.freeze(TO_GIVE.filter((act) => !TO_NOBODY.includes(act)));

/**
 * @param {object} o
 * @param {(what: { team: string }) => object} o.where   the team as the person's page asks about it: { ok, tk, T, team, here } (src/server/team-press.js place)
 * @param {(team: string, here: (id: string) => boolean) => object[]|null} o.talk   who wrote to whom (src/server/groups-engine.js talkIn); null: the message groups are not up
 */
function create({ where, talk = () => null, log = () => { } }) {
  const last = new Map(), dark = new Set();   // team → { of: the facts it was drawn from, picture, pairs: what was counted then, null = nothing ever } · the teams whose counts could not be read, said once

  /** who wrote to whom, by the names of the team's list → [{ a, b, direct, named, handed, group, weight, last }] | null */
  function talked(w) {
    const at = (id) => w.here.find((k) => sameConversation(k, id)) || null;
    try { const rows = talk(w.T, (id) => !!at(id)); return rows && (dark.delete(w.T), rows.map((r) => ({ ...r, a: at(r.a), b: at(r.b) })).filter((r) => r.a && r.b)); } catch (e) { if (!dark.has(w.T)) log(`${w.T}: how much its members wrote to each other could not be read (${(e && e.code) || 'no code'})`); dark.add(w.T); return null; }
  }

  /** the picture before, by the names of today → { at, drawn }, as PURE layout takes it. `members`: what the team's record says of each */
  function asBefore(p, here, members) {
    const old = Object.keys(p.at), now = new Map(old.map((x) => [x, here.find((k) => sameConversation(x, k)) || null])), gone = old.filter((x) => !now.get(x)), come = here.filter((k) => ![...now.values()].includes(k)); if (gone.length === 1 && come.length === 1) now.set(gone[0], come[0]);
    const rowOf = (k) => members.find((m) => sameConversation(m.key, k)) || {}, on = (k) => rowOf(k).goneOn, last = (k) => { const seen = new Set(); for (let n = on(k); n && !seen.has(n); n = on(k)) { seen.add(n); k = n; } return here.find((x) => sameConversation(x, k)) || null; };
    // (the latest clear first: of a window that was cleared twice each of the two before has its place where the third is, and that one takes the spot of the one that it was a moment ago)
    for (const x of [...old].sort((a, b) => (rowOf(b).goneAt || 0) - (rowOf(a).goneAt || 0))) { const to = on(x) ? last(x) : null; if (to && ![...now.values()].includes(to)) now.set(x, to); }
    return { at: Object.fromEntries(old.filter((x) => now.get(x)).map((x) => [now.get(x), p.at[x]])), drawn: p.drawn.map(([a, b, d]) => [now.get(a), now.get(b), d]).filter(([a, b]) => a && b) };
  }

  /**
   * → { ok, box, at: { key: { x, y } }, lines: [{ a, b, ab, ba, weight, way: [{ x, y }], can: { ab: [acts], ba: [acts] } }], whole: [keys], managed: { key: [keys] }, talk: [{ a, b, direct, named, handed, group, weight, last }] | null }
   * `whole`: whoever has a right over the whole team; `managed`: who may manage that one, whoever leads first
   */
  function chart(id) {
    const w = where({ team: id }); if (!w.ok) { if (w.code === 'no_team') { last.delete(id); dark.delete(id); } return w; } for (const T of [...last.keys(), ...dark]) if (!w.tk.ledOf(T)) { last.delete(T); dark.delete(T); }
    const S = RIGHTS.standing(w.team, w.here), had = last.get(id) || null, counted = talked(w), pairs = counted || (had && had.pairs) || [], here = w.here;
    const rights = Object.fromEntries(here.filter((k) => k !== S.lead).map((k) => [k, S.rowsOf(k).filter((r) => S.has(k, r.act)).map((r) => ({ act: r.act, whole: r.over === 'team', now: r.now }))]));   // (while nobody leads nobody has a right: no arrow, and no mark. The record says «the whole team» only where it is so: src/team-rights.js pruned)
    const { lines, whole } = CHART.linesOf({ here, lead: S.lead, rights, pairs }), of = JSON.stringify([here, S.lead, lines.map((l) => [l.a, l.b, l.ab, l.ba, Math.round(l.weight)])]);   // (a part of a message more is not another picture)
    let picture = had && had.of === of && !(counted && !had.pairs) ? had.picture : null;
    if (!picture) {
      const beside = Object.fromEntries(w.team.members.flatMap((m) => { const k = S.at(m.key), by = S.at(m.by); return k && by ? [[k, by]] : []; }));
      picture = CHART.layout({ here, lines, beside, lead: S.lead, was: had && (had.pairs || !counted) ? asBefore(had.picture, here, w.team.members) : null }); last.set(id, { of, picture, pairs: counted || (had && had.pairs) || null });
    }
    const may = new Map(here.map((k) => [k, new Map(OVER.map((act) => [act, new Set((S.has(k, act) || {}).over || [])]))])), can = (a, b) => OVER.filter((act) => may.get(a).get(act).has(b));
    return { ok: true, box: picture.box, at: picture.at, whole, lines: lines.map((l, i) => ({ ...l, way: picture.roads[i], can: { ab: can(l.a, l.b), ba: can(l.b, l.a) } })),
      managed: Object.fromEntries(here.filter((k) => k !== S.lead).map((k) => [k, here.filter((x) => x !== k && CHART.ARROWS.some((act) => may.get(x).has(act) && may.get(x).get(act).has(k))).sort((x, y) => (y === S.lead) - (x === S.lead))])), talk: counted };
  }
  return { chart, held: () => [...last.keys()] };
}

module.exports = { create, OVER };
