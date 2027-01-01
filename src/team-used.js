'use strict';
// WHO USED WHAT OF A TEAM, IN TWO MEASURES THAT NEVER MIX (the owner, 2026-12-31: a share of a subscription and real dollars were taken for one another). PURE (CJS): over cells, no clock and no store of its own.
//   A CELL is what one conversation used for one task, under one label, on one account: { who, lid, task, name: the task's, acct, usd: list price of what ran on a subscription, paid: dollars of an account billed by use, n: turns, odd: requests of which nobody knows a price }. The label is the one its turn was begun under, whoever was moved since.
//   A SHARE is a part of what the team used on subscriptions, by list price; it is no per cent of any week. `points` is a per cent of the week of ONE account, and those of two are never added.
//   WHAT HAS NO KNOWN PRICE IS SAID AND NEVER TAKEN FOR NOTHING: each row, and the sum, say how many requests are in neither measure (`unpriced`): a member that ran on such a model alone has a share of 0 and is not idle.
//   ONE LAYER AT A TIME: by label, by conversation or by task; behind a label the labels right below it and whoever stood under it by itself; behind a label's conversation, or a task's, what it did: one line a task and an account. The sums of a layer are the sum above it, whichever way it is cut; what belongs to no label, or to no task, is a row as well.
const TREE = require('./team-tree.js');

const CUTS = Object.freeze(['label', 'one', 'task']), KINDS = Object.freeze([...CUTS, 'none', 'lead']);
const last = (l) => l[l.length - 1];
/** `path`, as a page sends it → [{ kind, id }], at most three deep | null: it is none */
function pathFrom(text) { let l = []; if (text) try { l = JSON.parse(text); } catch { return null; } return Array.isArray(l) && l.length <= 3 && l.every((p) => p && KINDS.includes(p.kind) && (p.id === undefined || p.id === null || (typeof p.id === 'string' && p.id.length <= 200))) ? l.map((p) => ({ kind: p.kind, id: p.id || '' })) : null; }
/**
 * `T`: src/team-labels.js treeOf · `cells` → { share, paid, unpriced, accounts: [{ id, usd }], rows: [{ kind, id, name?, share, paid, n, unpriced }], the most first, turns: [{ task, name, acct, usd, paid, unpriced }] of one conversation alone }
 */
function usedBy(T, cells, { by = 'label', path = [] } = {}) {
  const known = (id) => (id && TREE.byId(T, id) ? id : ''), inOf = { one: (c, id) => c.who === id, lead: (c) => c.who === T.lead, none: (c) => c.who !== T.lead && !known(c.lid), label: (c, id) => c.who !== T.lead && !!known(c.lid) && TREE.pathOf(T, c.lid).includes(id), task: (c, id) => (c.task || '') === id };
  const all = cells.reduce((n, c) => n + c.usd, 0), l = cells.filter((c) => path.every((p) => inOf[p.kind](c, p.id))), at = last(path) || null, part = (x) => (all > 0 ? x / all : 0), accts = new Map(); for (const c of l) if (c.usd > 0 && c.acct) accts.set(c.acct, (accts.get(c.acct) || 0) + c.usd);
  const sums = { share: part(l.reduce((n, c) => n + c.usd, 0)), paid: l.reduce((n, c) => n + c.paid, 0), unpriced: l.reduce((n, c) => n + (c.odd || 0), 0), accounts: [...accts].map(([id, usd]) => ({ id, usd })).sort((a, b) => b.usd - a.usd) }, rows = new Map();
  const add = (kind, id, c, name) => { const k = `${kind} ${id}`, r = rows.get(k) || { kind, id, w: 0, paid: 0, n: 0, unpriced: 0 }; r.w += c.usd; r.paid += c.paid; r.n += c.n; r.unpriced += c.odd || 0; if (name && !r.name) r.name = name; rows.set(k, r); };
  if (at && (at.kind === 'one' || at.kind === 'lead')) { for (const c of l) { const k = `${c.task || ''} ${c.paid > 0 ? 'paid' : ''} ${c.acct || ''}`, r = rows.get(k) || { task: c.task || null, name: c.name || '', acct: c.acct || null, usd: 0, paid: 0, unpriced: 0 }; r.usd += c.usd; r.paid += c.paid; r.unpriced += c.odd || 0; rows.set(k, r); } return { ...sums, rows: [], turns: [...rows.values()].sort((a, b) => b.paid - a.paid || b.usd - a.usd || b.unpriced - a.unpriced) }; }
  const cut = !at ? by : at.kind === 'label' ? 'label' : 'one', within = at && at.kind === 'label' ? at.id : null;
  for (const c of l) {
    const lid = known(c.lid), up = lid ? TREE.pathOf(T, lid).slice(0, -1) : [];
    if (within) { const i = up.indexOf(within); if (i > 0) add('label', up[i - 1], c); else add('one', c.who, c); } else if (cut === 'task') add('task', c.task || '', c, c.name); else if (cut === 'one') add(c.who === T.lead ? 'lead' : 'one', c.who, c); else if (c.who === T.lead) add('lead', c.who, c); else add(lid ? 'label' : 'none', lid ? last(up) : '', c);
  }
  return { ...sums, rows: [...rows.values()].sort((a, b) => b.w - a.w || b.paid - a.paid || b.n - a.n).map(({ w, ...r }) => ({ ...r, share: part(w) })), turns: [] };
}
module.exports = { CUTS, pathFrom, usedBy };
