'use strict';
/**
 * THE CHART OF A TEAM, HELD AT THE HUB (row B-5418; 主开发 r18278 / r18279, lane bl-design). ORCH: the facts of one team for PURE src/team-chart.js, and the last picture of each, so that every page draws the same one and the next begins
 * where this one stands. For the person's page alone (GET /api/teams/:id/chart, src/server/team-press.js).
 *
 *   IT IS WORKED OUT WHEN A PAGE ASKS, never by itself: the same facts are the same picture, handed out again. A team whose chart nobody looks at costs nothing.
 *   THE PICTURES ARE KEPT IN MEMORY. After a start of VibeSpace a chart is laid out anew from the same facts; nothing else is lost by that.
 *   WHILE THE COUNTS CANNOT BE READ (the message groups are not up yet) nobody knows who talks: the picture that stands goes on standing, `talk` is null, and one that was drawn without them is not kept.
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
  const last = new Map();   // team → { of: the facts it was drawn from, picture, pairs }

  /** who wrote to whom, by the names of the team's list → [{ a, b, direct, named, handed, group, weight, last }] | null */
  function talked(w) {
    const at = (id) => w.here.find((k) => sameConversation(k, id)) || null;
    try { const rows = talk(w.T, (id) => !!at(id)); return rows && rows.map((r) => ({ ...r, a: at(r.a), b: at(r.b) })).filter((r) => r.a && r.b); } catch (e) { log(`${w.T}: how much its members wrote to each other could not be read (${(e && e.code) || 'no code'})`); return null; }
  }

  /**
   * → { ok, box, at: { key: { x, y } }, lines: [{ a, b, ab, ba, weight, way: [{ x, y }], can: { ab: [acts], ba: [acts] } }], whole: [keys], managed: { key: [keys] }, talk: [{ a, b, direct, named, handed, group, weight, last }] | null }
   * `whole`: whoever has a right over the whole team; `managed`: who may manage that one, whoever leads first
   */
  function chart(id) {
    const w = where({ team: id }); if (!w.ok) { if (w.code === 'no_team') last.delete(id); return w; } for (const T of [...last.keys()]) if (!w.tk.ledOf(T)) last.delete(T);
    const S = RIGHTS.standing(w.team, w.here), had = last.get(id) || null, counted = talked(w), pairs = counted || (had ? had.pairs : []), here = w.here;
    const rights = Object.fromEntries(here.filter((k) => k !== S.lead).map((k) => [k, S.rowsOf(k).filter((r) => r.stands).map((r) => ({ act: r.act, whole: r.over === 'team' && r.now.length === here.length - 2, now: r.now }))]));   // (everybody but itself and whoever leads)
    const { lines, whole } = CHART.linesOf({ here, lead: S.lead, rights, pairs }), of = JSON.stringify([here, S.lead, lines]);
    let picture = had && had.of === of ? had.picture : null;
    if (!picture) {
      const beside = Object.fromEntries(w.team.members.flatMap((m) => { const k = S.at(m.key), by = S.at(m.by); return k && by ? [[k, by]] : []; }));
      picture = CHART.layout({ here, lines, beside, lead: S.lead, was: had ? had.picture.at : null }); if (counted) last.set(id, { of, picture, pairs });
    }
    const may = new Map(here.map((k) => [k, new Map(OVER.map((act) => [act, new Set((S.has(k, act) || {}).over || [])]))])), can = (a, b) => OVER.filter((act) => may.get(a).get(act).has(b));
    return { ok: true, box: picture.box, at: picture.at, whole, lines: lines.map((l, i) => ({ ...l, way: picture.roads[i], can: { ab: can(l.a, l.b), ba: can(l.b, l.a) } })),
      managed: Object.fromEntries(here.filter((k) => k !== S.lead).map((k) => [k, here.filter((x) => x !== k && CHART.ARROWS.some((act) => may.get(x).has(act) && may.get(x).get(act).has(k))).sort((x, y) => (y === S.lead) - (x === S.lead))])), talk: counted };
  }
  return { chart };
}

module.exports = { create, OVER };
