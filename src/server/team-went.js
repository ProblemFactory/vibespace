'use strict';
/**
 * WHO WAS IN A TEAM, OR UNDER ONE OF ITS LABELS, AND WENT (PURE src/team-went.js reads it out of the lines) — ORCH. For the team's page: `GET /api/teams/:id/ended`. Asked of the book of decisions, off the loop, as it is opened; nothing is kept here. What the record of the team has of one that left (its row stays)
 * says who opened it, the tasks' own book what it did last.
 */
const WENT = require('../team-went.js');
const TT = require('../trail-team.js');
const { sameConversation } = require('../task-membership.js');

const DAY_MS = 864e5, DAYS = 30, DAYS_MAX = 3650, ROWS_MAX = 200;
const no = (code, why) => ({ ok: false, code, why });

/**
 * @param {() => object|null} o.tasks   the Task Group store
 * @param {() => object} o.book         the book of decisions (src/server/trail.js)
 * @param {(key: string) => string|null} o.nameOf
 * @param {() => object|null} o.work    the teams' tasks (src/server/team-tasks.js)
 */
function create({ tasks, book, nameOf = () => null, work = () => null, belt = (t, n) => String(t).slice(0, n), now = () => Date.now() }) {
  /** → { ok, n, ended: [{ key, name, lid, label, at: since when, ended, n, to?: { lid, name }, endedBy: 'you' | a key | 'hub', endedName?, endedWhy?, by?, byName?, openedAt?, task?, what? }] }, the newest first, 200 at most. `label`: its id, '' or none: the whole team · `member`: that one alone, whenever it went */
  async function ended(T, { label = '', member = '', days = DAYS } = {}) {
    const tk = tasks(); if (!tk || tk.isHeldUnread()) return no('not_ready', 'the Task Groups are not read yet: ask again in a moment'); const team = tk.ledOf(T); if (!team) return no('no_team', 'that Task Group is no team'); const lid = label || null, labels = team.labels || [], named = (id) => (labels.find((l) => l.id === id) || {}).name || ''; if (lid && !labels.some((l) => l.id === lid)) return no('no_label', 'there is no such label in this team');
    const n = Number(days), span = Number.isFinite(n) && n > 0 ? Math.min(n, DAYS_MAX) : DAYS, r = await book().ask('since', { heads: WENT.headsOf(T), since: member ? 0 : now() - span * DAY_MS, ...(member ? { only: TT.mid(member) } : {}) }); if (!r.ok) return no('not_ready', 'who was there could not be read now: ask again in a moment');
    const raw = tk.get(T), is = tk.ledOf(T), here = (raw && raw.sessions) || [], rows = is.members || [], at = new Map(here.map((k) => [TT.mid(k), (rows.find((m) => sameConversation(m.key, k)) || {}).lid || null])), keyOf = new Map([...rows.map((m) => m.key), ...here].map((k) => [TT.mid(k), k]));
    const who = (by) => (by.kind === 'person' ? { endedBy: 'you' } : by.kind === 'agent' ? { endedBy: keyOf.get(by.id) || by.id, endedName: belt(nameOf(keyOf.get(by.id) || by.id) || by.name || '', 80) } : { endedBy: 'hub' });
    const all = WENT.wentFrom({ lines: r.lines, now: at, label: lid }).filter((x) => !member || x.cid === TT.mid(member)), W = work();
    const ended1 = all.slice(0, ROWS_MAX).map((x) => {
      const key = keyOf.get(x.cid) || `claude:${x.cid}`, m = rows.find((y) => sameConversation(y.key, key)) || {}, last = W && typeof W.lastOf === 'function' ? W.lastOf(T, key) : null, stood = lid || x.lid;
      return { key, name: belt(nameOf(key) || '', 80), lid: stood, label: belt(stood ? named(stood) : '', 60), ...(x.from ? { at: x.from } : {}), ended: x.at, n: x.n, ...(x.to ? { to: { lid: x.to.lid, name: belt(x.to.lid ? named(x.to.lid) : '', 60) } } : {}), ...who(x.by), ...(x.why ? { endedWhy: belt(x.why, 300) } : {}), ...(m.by ? { by: m.by, byName: belt(nameOf(m.by) || '', 80) } : { by: 'you' }), ...(m.at ? { openedAt: m.at } : {}), ...(last ? { task: last.id, what: belt(last.name, 120) } : {}) };
    });
    return { ok: true, n: all.length, ended: ended1 };
  }
  return { ended };
}
module.exports = { create };
