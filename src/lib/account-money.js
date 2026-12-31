// WHAT EACH ACCOUNT USED, IN MONEY (row B-6631, 主开发 r19518): today, the last seven days, and what is truly billed per use, on Manage agents. The hub's own ledger answers, in one ask for all
// spans (GET /api/usage-stats/spans): no vendor is asked. PURE but for the `ask` handed in; drawn by src/lib/account-money-view.js.
//
//   EACH SPAN IS COMPARED WITH ONE OF THE SAME LENGTH: today with yesterday up to the same clock time, seven days (today is the seventh) with the seven before. THE PAGE NAMES THEM and computes no
//   midnight: the hub cuts the days by the instance's own clock (src/zone-days.js), says what each span came to, and when its today is over.
//   TWO KINDS OF MONEY ARE NEVER ADDED: this hub's own count at list prices («about» where it is a key's, which its vendor truly bills), and what an account spent past its plan, as its vendor
//   states it for its billing month.
//   A FIGURE IS AS OLD AS ITS ASK, and says so: «Today» is today's alone. A page that stood over midnight names the day it was counted.
//   WHAT IS NOT KNOWN IS SAID SO: a model without a price, prices that cannot be read, the newest usage still being read, rows that a missing file took along, a machine whose usage is missing; a
//   comparison with days from before the ledger began is left out.
import { t } from './i18n.js';
import { isThirdPartyAccount } from '../provider-ids.js';
import { clockOf, dateOf, num, stampAt } from './page-time.js';
import { costWords } from './usage-cost-words.js';
import { isEarlyPartial, ledgerLoadingOf } from './usage-ledger-note.js';

const DAY = 86400e3;
/** the four spans, as the hub knows them, and what each is called here */
const SPANS = Object.freeze({ today: 'today', week: 'week', yesterday: 'yesterday', before: 'week-before' });

/** the one ask for the four: `host`, only what ran on that machine ('local' | a paired one's id) · `split`, with what each program used of each account */
export const spansUrl = ({ host = null, split = false } = {}) => `/api/usage-stats/spans?names=${Object.values(SPANS).join(',')}${host ? `&host=${encodeURIComponent(host)}` : ''}${split ? '&split=1' : ''}`;
/** its answer, each span under its name here and with what the answer says of itself → { clock, got } | null */
export function spansOf(a) {
  const keys = Object.keys(SPANS); if (!a || a.error || !Array.isArray(a.spans) || a.spans.length !== keys.length || !a.clock) return null;
  const { spans: got, clock, ...of } = a; return { clock, got: Object.fromEntries(keys.map((k, i) => [k, { ...of, ...got[i] }])) };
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
const lackOf = (a) => (!isEarlyPartial(a) ? null : a.walk && !a.walk.failed && !a.walk.stands ? 'reading' : 'unread');
/** may it hold less than was used (also: rows of a missing file, a machine whose usage waits)? Then no zero is said of it and nothing is compared */
const short = (a) => !!lackOf(a) || !!(a.partial && a.partial.missingRows > 0) || [a.ingestPaused, a.ingestWaiting].some((x) => (x || []).length > 0);

const usd = (n) => '$' + num(n || 0, n >= 100 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 }), count = (n) => num(n || 0, { notation: 'compact', maximumFractionDigits: 1 });
const held = (a) => !!(a && a.prices && a.prices.held);
const words = (row, a) => costWords(row, t, usd, count, { pricesHeld: held(a) }).text;
const add = (rows) => rows.reduce((o, r) => { for (const k of ['cost', 'requests', 'totalTokens', 'unpricedRequests', 'unpricedTokens']) o[k] += Number(r[k]) || 0; return o; }, { cost: 0, requests: 0, totalTokens: 0, unpricedRequests: 0, unpricedTokens: 0 });
export const addRows = (rows) => add(rows.filter(Boolean)), money = (n) => usd(n);

/** which rows of the ledger are one row of the page: the computer's own sign-in is booked under its own key, also where an account of the list is the same one (then it counts there) */
export function ledgerKeys(id, { claudeIs = null, codexIs = null } = {}) {
  if (id === '__global__') return claudeIs ? [] : ['__global__'];
  if (id === '__codex_global__') return codexIs ? [] : ['__global_codex__'];
  return [id, ...(claudeIs === id ? ['__global__'] : []), ...(codexIs === id ? ['__global_codex__'] : [])];
}
/** one account's (or pool's: what went THROUGH it) today and seven days → { today, week } as rows, or null while one of the two is not here */
export function moneyOf(got, id, { pooled = false, ...own } = {}) {
  if (!got.today || !got.week) return null;
  const keys = new Set(pooled ? [id] : ledgerKeys(id, own)), of = (a) => add((((a.groups || {})[pooled ? 'pool' : 'account']) || []).filter((r) => keys.has(r.key) && r.type !== 'host'));
  return keys.size ? { today: of(got.today), week: of(got.week) } : null;
}
/** the day these figures call today: null, or its date once it is over */
export const dayGone = (st, now) => (now < st.clock.today.until ? null : dateOf(st.clock.today.from, { words: true, now }));
/** THE TWO FIGURES OF A ROW, and nothing around them («$439», «$68.90»): seven days and today. A sum that no price is known for says so by a question mark, and so does an empty day of which something may be missing
 *  (no zero is said of it); the words are the title's, with the day's date once it is over → { week, today, title } */
export function rowFigures(m, st, now = Date.now()) {
  const of = (row, a) => { const w = costWords(row, t, usd, count, { pricesHeld: held(a) }), none = !row.requests && short(a); return { fig: w.unknown || none ? '?' : row.requests ? w.text : '$0', words: none ? t('not known') : w.text }; }, week = of(m.week, st.got.week), today = of(m.today, st.got.today), day = dayGone(st, now);
  return { week: week.fig, today: today.fig, title: day ? t('{day} {today} · 7 days until then {week}', { day, week: week.words, today: today.words }) : t('7 days {week}, today {today}', { week: week.words, today: today.words }) };
}
/** several accounts' together: one program's */
export function moneyOfAll(got, ids, own) { const all = ids.map((id) => moneyOf(got, id, own)).filter(Boolean); return all.length ? { today: add(all.map((m) => m.today)), week: add(all.map((m) => m.week)) } : null; }

/** THE LAST FOURTEEN DAYS, a figure a day and account, by the ledger's own days, cut at midnight of the instance's zone as «today» is (GET /api/usage-stats, its cross of day and account) → { days: ['YYYY-MM-DD' × 14, the last is today], all: [money], by: { [ledger key]: [money] } }, or null: then no bar is drawn */
export function daysOf(a, today) {
  if (!a || a.error || !Array.isArray(a.series)) return null;
  const days = Array.from({ length: 14 }, (_, i) => new Date(Date.parse(`${today}T12:00:00Z`) - (13 - i) * DAY).toISOString().slice(0, 10)), at = new Map(days.map((x, i) => [x, i])), none = () => new Array(14).fill(0), all = none(), cross = (dim) => { const by = {}; for (const x of (a.pivots || {})[dim] || []) if (at.has(x.key)) for (const [k, c] of Object.entries(x.cells || {})) (by[k] ||= none())[at.get(x.key)] = Number(c && c.cost) || 0; return by; };
  for (const x of a.series) if (at.has(x.key)) all[at.get(x.key)] = Number(x.cost) || 0;
  return { days, all, by: cross('day:account') };
}
/** WHAT EACH PROGRAM USED OF EACH ACCOUNT, KEY AND SIGN-IN in one span (its cross of program and account) → { [program]: { [ledger key]: row } }, or null: the answer has none */
export function splitOf(a) {
  const rows = a && !a.error && (a.pivots || {})['backend:account']; if (!Array.isArray(rows)) return null;
  return Object.fromEntries(rows.map((r) => [r.key, Object.fromEntries(Object.entries(r.cells || {}).filter(([, c]) => c && c.requests))]));
}
/** …of some keys of it, by one program or by all → a row */
export const sumSplit = (split, keys, program = null) => add(Object.entries(split || {}).filter(([p]) => !program || p === program).flatMap(([, cells]) => keys.map((k) => cells[k]).filter(Boolean)));
/** a sum as this page writes it, without a word */
export const figure = (row, a) => { const w = costWords(row, t, usd, count, { pricesHeld: held(a) }); return w.unknown ? '?' : row.requests ? w.text : '$0'; };
/** a day's bar as a person reads it: «12月24日 $18.30» */
export const dayWords = (day, n) => `${dateOf(Date.parse(day + 'T12:00:00'), { words: true })} ${usd(n)}`;

/** WHAT AN ACCOUNT SPENT PAST ITS PLAN, as its vendor stated it, for a month that still runs → { used, limit } in dollars | null. A month that is over is no bill of now: by the end that the vendor named, else by when it was read: before `month`, the first of this month by the hub's own clock (monthFrom; not known: 31 days ago) */
export const monthFrom = (st) => (st && st.clock ? st.clock.today.from - (Number(String(st.clock.today.day).slice(8, 10)) - 1) * DAY : null);
export function spendNow(u, now, month = null) {
  const s = u && u.spend; if (!s || !(Number(s.used) > 0) || (s.currency && s.currency !== 'USD')) return null;
  const end = Number(s.resetsAt) * 1000; return (end > 0 ? end <= now : Number(u.fetchedAt) < (month ?? now - 31 * DAY)) ? null : { used: Number(s.used), limit: Number(s.limit) > 0 ? Number(s.limit) : null };
}
/** is this row of the ledger a key's, by its id alone (an API key of the list: src/accounts.js «acct-»; a third party's) */
const isKeyId = (id) => /^acct-/.test(String(id || '')) || isThirdPartyAccount(id);
/** THE HEAD → { day: null | the date «today» was, today, week: { usd, than }, billed: null | { cost, n }: what the keys were billed in the seven days, notes: [words], lacks: how many of them say that something is missing, empty: nothing was counted, and it may not
 *  be all }, or null: nothing to tell. `keys` = the accounts of the list that are billed per use */
export function moneyFacts(st, { keys = [], own = {}, now = st.at } = {}) {
  const { today, week, yesterday, before } = st.got; if (!today || !week) return null;
  const day = dayGone(st, now), all = !!yesterday && yesterday.to + 1 === today.from;   // (asked in the last quarter-hour of a day: yesterday is the whole of it)
  const empty = !today.totals.requests && !week.totals.requests && !(before && before.totals.requests); if (empty && !short(week)) return null;
  const began = (sp) => Number.isFinite(week.since) && week.since <= sp.from, sure = (a) => !!a && !held(a) && !a.totals.unpricedRequests;
  const part = (a, than) => ({ usd: words(a.totals, a), than });
  let than = null; if (sure(before) && sure(week) && !short(week) && before.totals.cost > 0 && began(before)) { const p = Math.round((week.totals.cost / before.totals.cost - 1) * 100); than = p > 0 ? t('{pct}% more than in the 7 days before', { pct: p }) : p < 0 ? t('{pct}% less than in the 7 days before', { pct: -p }) : t('as much as in the 7 days before'); }
  const notes = [], away = [...new Set([...(week.ingestPaused || []), ...(week.ingestWaiting || [])].map((x) => String((x && (x.hostName || x.host)) || '')).filter(Boolean))];
  if (Object.values(st.got).some((a) => a.partial && a.partial.missingRows > 0)) notes.push(t('Some records of what was used are missing and not counted here. “All usage…” says how many.'));
  if (st.cut) notes.push(t('The newest usage could not be read: {why}. This is what is known so far.', { why: st.cut }));
  else if (lackOf(week)) notes.push(st.whole && !st.reading ? t('Some of the newest usage could not be read and is missing here. “All usage…” says why.') : t('The newest usage is still being read: this is what is known so far.'));
  if (away.length) notes.push(t('Usage of {machines} is missing in part.', { machines: away.join(', ') }));
  const lacks = notes.length;   // …what stands before it says that something is missing
  notes.push(t('Counted {when}.', { when: stampAt(st.at, { words: true, now }) })); if (day) notes.push(t('“Re-check the programs”, in the menu at the top, counts anew.'));
  return {
    day, today: part(today, day || !yesterday || !began(yesterday) ? null : all ? t('Yesterday: {usd}', { usd: words(yesterday.totals, yesterday) }) : t('Yesterday by {time}: {usd}', { time: clockOf(yesterday.to + 1), usd: words(yesterday.totals, yesterday) })), week: part(week, than),
    // (a key that was removed was billed all the same, and the sum before it holds that: by its id in the ledger it is one)
    billed: (() => { const gone = [...new Set(((week.groups || {}).account || []).filter((r) => r && r.type !== 'host' && r.requests && isKeyId(r.key) && !keys.some((a) => a.id === r.key)).map((r) => r.key))]; keys = [...keys, ...gone.map((id) => ({ id }))]; const all = moneyOfAll(st.got, keys.map((a) => a.id), own); return all && all.week.requests ? { cost: all.week.cost, n: keys.filter((a) => { const m = moneyOf(st.got, a.id, own); return m && m.week.requests; }).length } : null; })(),
    notes, lacks, empty,
  };
}
