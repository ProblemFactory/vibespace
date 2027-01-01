'use strict';
// WHAT THE ACCOUNTS OF A TEAM HAVE LEFT, AS ITS WINDOW SAYS IT (row B-5418; the owner, 2026-12-31 19:31 PT: «额度的部分都用美元表示有点容易混淆，到底用了多少订阅百分比和实际美元消费»). PURE (CJS): no page, no clock of its own.
//   A SUBSCRIPTION is counted in per cent of ITS OWN week, and of its five hours where that is what is short. Each account stands for itself: per cents of two accounts are never added, and no dollar stands beside one.
//   AN ACCOUNT BILLED BY USE has no week. What it cost is told by nobody here, so no figure stands at it.
//   A SHARE is how much of what the team used somebody or something used. It is no per cent of any week, and the words beside it say so (src/lib/team-spent.js).
// An account: { id, name, used: per cent of its week | null: nobody read it, resets: when it begins anew (ms), about: that is reckoned, out: it is signed out, five: { used, resets, about } | null } | { id, name, billed: true }
const FULL = 99.5, SHORT = 85;   // …from here on there is nothing left to speak of; and from here on it is nearly so

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null), at100 = (v) => Math.max(0, Math.min(100, v));
/** WHAT STANDS IN THE WAY OF ONE: its week, or its five hours where these are fuller and short → { is: 'week' | 'five', used, resets, about: it is reckoned and was not read } | null: nobody read it */
function bindsOf(a) { const week = num(a.used), five = a.five ? num(a.five.used) : null; if (five !== null && five >= SHORT && (week === null || five > week)) return { is: 'five', used: at100(five), resets: a.five.resets || null, about: !!a.five.about }; return week === null ? null : { is: 'week', used: at100(week), resets: a.resets || null, about: !!a.about }; }
/** how one stands → 'out': it cannot serve · 'full' · 'short' · 'serves' · 'unread' */
const standsAs = (a) => { if (a.out) return 'out'; const b = bindsOf(a); return !b ? 'unread' : b.used >= FULL ? 'full' : b.used >= SHORT ? 'short' : 'serves'; };
/** THE ACCOUNTS OF A TEAM AS ITS WINDOW SHOWS THEM → { weeks: the subscriptions, the scarcest first: { ...a, binds, stands }, billed: those billed by use, able: how many can serve now } */
function accountsOf(list) {
  const all = Array.isArray(list) ? list : [], order = ['full', 'out', 'short', 'serves', 'unread'], weeks = all.filter((a) => !a.billed).map((a) => ({ ...a, binds: bindsOf(a), stands: standsAs(a) }));
  weeks.sort((a, b) => order.indexOf(a.stands) - order.indexOf(b.stands) || (b.binds ? b.binds.used : -1) - (a.binds ? a.binds.used : -1));
  return { weeks, billed: all.filter((a) => a.billed), able: weeks.filter((a) => ['short', 'serves', 'unread'].includes(a.stands)).length };
}
/** per cent of a week as it is printed: one place below ten, whole ones above; never 100 while something is left */
const weekWords = (points) => { const p = at100(Number(points) || 0); return p <= 0 ? '0' : p < 0.1 ? '<0.1' : p < 10 ? String(Math.round(p * 10) / 10) : String(p < FULL ? Math.min(99, Math.round(p)) : 100); };
/** a part of what the team used as it is printed: whole per cents; what is there and rounds to nothing says so, and what is not all of it is never 100 → '0' | '<1' | '12' */
const partWords = (share) => { const p = at100((Number(share) || 0) * 100); return p <= 0 ? '0' : p < 1 ? '<1' : String(p < 100 ? Math.min(99, Math.round(p)) : 100); };
module.exports = { FULL, SHORT, bindsOf, standsAs, accountsOf, weekWords, partWords };
