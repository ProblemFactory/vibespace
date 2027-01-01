'use strict';
// HOW MUCH OF THE ACCOUNTS ALL OF A TEAM MAY USE IN ONE DAY (the word «all in it together, a day at most: % of a week of all accounts» of the page that the person accepted on 2027-01-01; 主开发 r19973). PURE (CJS).
//   A layer of a team (./team-tree.js: the team itself, a label) may say `money`: so many percent, a day, of what a full week of all the accounts of this team holds. It counts all that was done in it and below it since the day began, by the person's clock.
//   So one is bound by each layer above it that says one. At that much no turn that nobody typed begins there until the next day; one that runs is finished, and what the person types begins.
//   WHAT IS PAID BY USE IS NOT IN IT: that has an amount of its own. WHERE THE SIZE OF A WEEK IS NOT LEARNED nobody can say a percent, and nothing is held: the page says that it is not known yet.
const TREE = require('./team-tree.js');

/** the number that a layer itself says → percent | null */
function saysAt(tree, id) { const l = id === TREE.TOP ? tree : TREE.byId(tree, id), v = ((l && l.set && l.set.money) || []).reduce((x, w) => TREE.less('money', x, w.v), null); return typeof v === 'number' ? v : null; }
const bounds = (raw) => !!raw && Array.isArray(raw.values) && raw.values.some((r) => r && r.k === 'money');
/** the layers that bind one who stands there → [{ id, n }], the nearest first */
const over = (tree, lid) => TREE.pathOf(tree, lid).map((id) => ({ id, n: saysAt(tree, id) })).filter((x) => x.n !== null);

/** THE DAY AROUND A MOMENT by the person's clock → { day, from, till }: as long as that day is there, 23 or 25 hours where the clock is set. `Z`: ./zone-days.js daysOf(zone), as the Usage window cuts its days */
function dayAround(now, Z) { const { day } = Z.at(now); return { day, from: Z.startOf(day), till: Z.startOf(Z.dayPlus(day, 1)) }; }
/** what was used in each layer → Map(layer's id → dollars). `rows`: [{ key: the label that a turn was begun under, '' for none, usd }]; one whose label is no more counts for the team alone */
function usedIn(tree, rows) { const out = new Map(); for (const r of rows) for (const id of r.key && TREE.byId(tree, r.key) ? TREE.pathOf(tree, r.key) : [TREE.TOP]) out.set(id, (out.get(id) || 0) + (Number(r.usd) || 0)); return out; }
/** …in percent of a week of all its accounts, null where no size is known */
const percent = (usd, full) => (full > 0 ? (100 * (usd || 0)) / full : null);
/** THE NEAREST LAYER THAT USED ITS SHARE → { id, n, used } | null */
function fullAt(tree, lid, { used, full }) { if (!(full > 0)) return null; const x = over(tree, lid).map((l) => ({ ...l, used: percent(used.get(l.id), full) })).find((l) => l.used >= l.n); return x || null; }
/** percent in words: one place behind the point, and no more */
const said = (n) => `${Math.round(n * 10) / 10}%`;
module.exports = { saysAt, bounds, over, dayAround, usedIn, percent, fullAt, said };
