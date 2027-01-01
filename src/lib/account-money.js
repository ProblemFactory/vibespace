// WHAT A KEY THAT IS PAID BY USE WAS BILLED (row B-6631, 主开发 r19518; the person's word of 2026-12-31, r19869: a subscription has percents, and dollars are those that were truly spent): today and the last seven days, on Manage agents.
// The hub's own ledger answers, in one ask (GET /api/usage-stats/spans): no vendor is asked. PURE but for the `ask` handed in; drawn by src/lib/account-money-view.js.
//
//   OF A SUBSCRIPTION NO DOLLAR STANDS HERE, nor of a pool, a program or all together: what its use would have cost at list prices is no money that anybody paid. Those sums are the Usage window's, which says what they are.
//   A KEY'S is its tokens at the price that its vendor asks for them, which is what it is billed. WHERE THAT IS NOT KNOWN WHOLE there is no figure: a model without a price, prices that cannot be read (the line says so in a word), usage that is missing or still
//   being read while nothing of that day is here.
//   THE PAGE NAMES THE SPANS and computes no midnight: the hub cuts the days by the instance's own clock (src/zone-days.js), and says when its today is over. A page that stood over midnight names the day it was counted.
import { t } from './i18n.js';
import { dateOf, num } from './page-time.js';
import { isEarlyPartial, ledgerLoadingOf } from './usage-ledger-note.js';

const DAY = 86400e3;
/** the two spans: today, and the seven days of which it is the last */
const SPANS = Object.freeze(['today', 'week']);

/** the one ask for both: `host`, only what ran on that machine ('local' | a paired one's id) · `split`, with what each program used of each account */
export const spansUrl = ({ host = null, split = false } = {}) => `/api/usage-stats/spans?names=${SPANS.join(',')}${host ? `&host=${encodeURIComponent(host)}` : ''}${split ? '&split=1' : ''}`;
/** its answer, each span under its name here and with what the answer says of itself → { clock, got } | null */
export function spansOf(a) {
  if (!a || a.error || !Array.isArray(a.spans) || a.spans.length !== SPANS.length || !a.clock) return null;
  const { spans: got, clock, ...of } = a; return { clock, got: Object.fromEntries(SPANS.map((k, i) => [k, { ...of, ...got[i] }])) };
}
/** Asks them, in one ask: first what the hub holds (`early`), then, where that left something out, once more and whole.
 *  `step(state)` after each answer · state: { at, clock: the hub's ({ today: { from, until } }), got: { [key]: its span of the answer, with what the answer says of itself }, whole: the hub gave all it has,
 *  reading: and its newest is still on its way, cut: null | why the second look failed (what `got` holds is then the first one's), loading: null | { nextTryAt }, failed: null | words }
 *  → the last state, or null when the page went away */
export async function readMoney({ ask, at = Date.now(), alive = () => true, step = () => { } }) {
  const st = { at, clock: null, got: {}, whole: false, reading: false, cut: null, loading: null, failed: null }, url = spansUrl();
  for (const early of [true, false]) {
    const a = await ask(url + (early ? '&early=1' : '')); if (!alive()) return null;
    const its = spansOf(a), bad = !its, why = () => (a && a.error) || t('the server did not answer');
    if (bad && !early) { st.cut = why(); break; }
    st.loading = ledgerLoadingOf(a); if (bad) { if (!st.loading) st.failed = why(); step(st); return st; }
    const lack = lackOf(a); Object.assign(st, its);
    if (lack && early) { step(st); continue; }
    st.whole = true; st.reading = lack === 'reading'; break;
  }
  step(st); return st;
}
/** does an answer leave something out → null · 'reading': it is on its way · 'unread': a disk does not answer, or reading it failed */
export const lackOf = (a) => (!isEarlyPartial(a) ? null : a.walk && !a.walk.failed && !a.walk.stands ? 'reading' : 'unread');
/** may it hold less than was used (also: rows of a missing file, a machine whose usage waits)? Then no zero is said of it */
const short = (a) => !!lackOf(a) || !!(a.partial && a.partial.missingRows > 0) || [a.ingestPaused, a.ingestWaiting].some((x) => (x || []).length > 0);

const usd = (n) => '$' + num(n || 0, n >= 100 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const held = (a) => !!(a && a.prices && a.prices.held);
/** what was billed for a row, or null where that is not known whole */
const billed = (row, a) => (held(a) || row.unpricedRequests > 0 ? null : usd(row.cost));
const add = (rows) => rows.reduce((o, r) => { for (const k of ['cost', 'requests', 'unpricedRequests']) o[k] += Number(r[k]) || 0; return o; }, { cost: 0, requests: 0, unpricedRequests: 0 });
export const money = (n) => usd(n);

/** one key's today and seven days → { today, week } as rows, or null while one of the two is not here */
export function moneyOf(got, id) {
  if (!got.today || !got.week) return null; const of = (a) => add(((a.groups || {}).account || []).filter((r) => r.key === id && r.type !== 'host')); return { today: of(got.today), week: of(got.week) };
}
/** the day these figures call today: null, or its date once it is over */
export const dayGone = (st, now) => (now < st.clock.today.until ? null : dateOf(st.clock.today.from, { words: true, now }));
/** THE TWO FIGURES OF A KEY («$14.70», «$1.30»): seven days and today; `today` null: not known, `day`: the date it was, once it is over; the words are the title's → { week, today, day, title }, or null: it was not used in the seven days. Where a part of it has no price the word stands for the sum («at least $14.70», «cost unknown»): an empty place reads as «nothing spent» */
export function rowFigures(m, st, now = Date.now()) {
  if (!m.week.requests) return null; const week = billed(m.week, st.got.week);
  if (!week) { const some = !held(st.got.week) && Number(m.week.cost) > 0 ? usd(m.week.cost) : '', why = held(st.got.week) ? t('the prices cannot be read now') : t('VibeSpace knows no price of a model that it used');
    return { week: some ? t('at least {usd}', { usd: some }) : t('cost unknown'), today: null, day: null, title: `${some ? t('paid by use: at least {usd} in the last 7 days', { usd: some }) : t('paid by use: used in the last 7 days, and how much it came to is not known')} · ${why}` }; }
  const today = m.today.requests ? billed(m.today, st.got.today) : short(st.got.today) ? null : '$0', day = dayGone(st, now), said = [day ? t('7 days until {day}: {usd}', { day, usd: week }) : t('Last 7 days: {usd}', { usd: week }), today ? t('{day}: {usd}', { day: day || t('Today'), usd: today }) : ''].filter(Boolean).join(' · ');
  return { week, today, day, title: t('paid by use: {figures}', { figures: said }) + ' · ' + t('counted here at the published price; what the provider bills counts') };
}

/** WHAT EACH PROGRAM USED OF EACH KEY in one span (its cross of program and account) → { [program]: { [ledger key]: row } }, or null: the answer has none */
export function splitOf(a) {
  const rows = a && !a.error && (a.pivots || {})['backend:account']; if (!Array.isArray(rows)) return null;
  return Object.fromEntries(rows.map((r) => [r.key, Object.fromEntries(Object.entries(r.cells || {}).filter(([, c]) => c && c.requests))]));
}
/** …of one key of it, by one program or by all → a row */
export const sumSplit = (split, id, program = null) => add(Object.entries(split || {}).filter(([p]) => !program || p === program).map(([, cells]) => cells[id]).filter(Boolean));
/** a sum as this page writes it, '' where it is not known */
export const figure = (row, a) => (row.requests ? billed(row, a) : null) || '';

/** WHAT AN ACCOUNT SPENT PAST ITS PLAN, as its vendor stated it, for a month that still runs → { used, limit } in dollars | null. A month that is over is no bill of now: by the end that the vendor named, else by when it was read: before `month`, the first of this month by the hub's own clock (monthFrom; not known: 31 days ago) */
export const monthFrom = (st) => (st && st.clock ? st.clock.today.from - (Number(String(st.clock.today.day).slice(8, 10)) - 1) * DAY : null);
export function spendNow(u, now, month = null) {
  const s = u && u.spend; if (!s || !(Number(s.used) > 0) || (s.currency && s.currency !== 'USD')) return null;
  const end = Number(s.resetsAt) * 1000; return (end > 0 ? end <= now : Number(u.fetchedAt) < (month ?? now - 31 * DAY)) ? null : { used: Number(s.used), limit: Number(s.limit) > 0 ? Number(s.limit) : null };
}
