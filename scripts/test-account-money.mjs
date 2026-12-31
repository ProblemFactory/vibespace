#!/usr/bin/env node
// lane bl-design (row B-6631, 主开发 r19518, the owner: far more about usage on Manage agents): WHAT EACH ACCOUNT USED, IN MONEY, in-process.
//   ① THE PAGE NAMES ITS SPANS and hands no instant: midnight, and yesterday up to the same clock time, are the hub's to know (src/zone-days.js; two devices stand in two zones)
//   ② ONE ASK FOR ALL FOUR, first what the hub holds, then once more, whole, where that left something out; a refusal ends it, a page that went away too (what the hub answers: test-account-spans).
//     What it holds is whole, still on its way, or the first look's alone, with why. RED: the copy that takes the first look for the whole
//   ③ THE FIGURES: today and seven days, and when they were counted; over midnight the day has its date and is no «today»; a comparison only with days that the ledger has (it began before them; rest days take nothing away); a
//     model without a price and prices that cannot be read are said, never $0. RED: the copy that says «today» for ever
//   ④ ONE SIGN-IN COUNTS ONCE: this computer's own one is booked under its own key; a pool has what went through it; another machine's bucket is no account of the list. RED: the copy that leaves
//     the own key out. Where usage may be missing no zero is said. RED: the copy that says «$0» of what is on its way
//   ⑤ TWO KINDS OF MONEY ARE NEVER ADDED: what the keys were billed is a part of the seven days, said beside them; what an account spent past its plan, as its vendor stated it for a month that still
//     runs, stands in its own row and in no sum. What is missing is said
//   ⑥ ASKED ONCE WHERE NOTHING IS HERE, AND AT A PERSON'S OPENING OR REFRESH: never when a page with figures draws itself again, never in a page nobody sees, at most once a minute, one round at a
//     time; a ledger that was loading is asked once its time has come; whole figures stay until the new ones are whole, whatever fails; the newest usage on its way is asked for once a
//     minute, what a disk keeps back is not. RED: the copy that asks at each drawing, the one that takes any newer answer
//   ⑦ DRAWN: a name is never markup; two figures in each row that used something and in its program's head; no strip where nothing was used and nobody has an account; the words stand in three languages
// Run: node scripts/test-account-money.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { installPageDom } from './lib/page-dom.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report } = checker(), J = JSON.stringify;
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), at = (rel) => import(pathToFileURL(path.join(REPO, rel)).href), C = mutantCopies('account-money', REPO);
const PURE = 'src/lib/account-money.js', VIEW = 'src/lib/account-money-view.js', src = read(PURE), viewSrc = read(VIEW), M = await at(PURE), V = await at(VIEW), PT = await at('src/lib/page-time.js');
const copy = async (rel, text, tag) => import(pathToFileURL(C.write(rel, text, tag)).href), QUARTER = 15 * 60e3, DAY = 86400e3;

console.log('① the spans');
const now = new Date(2026, 5, 17, 14, 22, 31).getTime(), day = (back) => new Date(2026, 5, 17 - back).getTime(), END = new Date(2026, 5, 17, 14, 30).getTime();
/** what the hub says of the four at that moment (the real route: test-account-spans) */
const S = { today: { from: day(0), to: END - 1 }, week: { from: day(6), to: END - 1 }, yesterday: { from: day(1), to: END - DAY - 1 }, before: { from: day(13), to: END - 7 * DAY - 1 } }, KEYS = Object.keys(S), CLOCK = { zone: 'UTC', now, today: { day: '2026-06-17', from: day(0), until: day(-1) } };
{ const urls = []; await M.readMoney({ ask: async (u) => { urls.push(u); return null; } }); ok(J(urls) === J(['/api/usage-stats/spans?names=today,week,yesterday,week-before&early=1']) && !/getFullYear|getDate|setHours/.test(src + viewSrc), 'four names, and no instant that this device worked out', urls); }

console.log('② one ask for all four');
const row = (key, cost, more = {}) => ({ key, cost, requests: 4, totalTokens: 1000, ...more }), answer = (account, more = {}) => {
  const sum = (k) => account.reduce((n, r) => n + (Number(r[k]) || 0), 0), un = sum('unpricedRequests');
  return { totals: { cost: sum('cost'), requests: sum('requests'), totalTokens: sum('totalTokens'), ...(un ? { unpricedRequests: un, unpricedTokens: sum('unpricedTokens') } : {}) }, groups: { account, pool: more.pool || [] }, range: { from: 'from' in more ? more.from : S.before.from + 5e3, to: now }, since: 'since' in more ? more.since : S.before.from - 40 * DAY, ...(more.also || {}) };
};
const placed = (got) => Object.fromEntries(Object.entries(got).map(([k, a]) => [k, { ...S[k], ...a }]));
/** an answer whose newest usage is still on its way, one that a disk keeps back, and how a first look says it */
const coming = { also: { walk: { stands: null, id: 'w' } } }, stuck = { also: { walk: { stands: { since: now - 9e4 }, id: 'w' } } }, lacks = { also: { ...coming.also, early: { walk: true } } };
/** the hub's side: `says(key, kind, n)` → what it has for a span at the n-th ask (null, or { error }: for the whole ask) */
const which = (url) => { const q = new URLSearchParams(url.split('?')[1]); return url.startsWith('/api/usage-stats/spans?') && (q.get('names') || '').split(',').length === 4 ? (q.get('early') === '1' ? 'early' : 'whole') : `another ask: ${url}`; };
const reader = (says) => { const w = { asked: [], out: 0, most: 0, steps: 0 }; w.ask = async (url) => { const kind = which(url); w.asked.push(kind); w.out++; w.most = Math.max(w.most, w.out); await null; await null; w.out--; const got = KEYS.map((k) => says(k, kind, w.asked.length)), bad = got.find((g) => !g || g.error); return got.some((g) => !g || g.error) ? bad : { spans: got.map(({ totals, groups, range }, i) => ({ ...S[KEYS[i]], totals, groups, range })), clock: CLOCK, ...Object.assign({}, ...got.map(({ totals, groups, range, ...of }) => of)) }; }; w.step = () => { w.steps++; }; return w; };
{
  const whole = reader((key) => answer([row('a', key === 'week' ? 7 : 1)])), st = await M.readMoney({ ...whole });
  ok(J(whole.asked) === J(['early']) && st.whole === true && J(Object.keys(st.got)) === J(['today', 'week', 'yesterday', 'before']) && st.got.week.totals.cost === 7 && st.got.today.totals.cost === 1, 'one ask, and each span under its name', whole);
  const part = reader((key, kind) => answer([row('a', kind === 'whole' ? 2 : 1)], kind === 'whole' ? {} : lacks)), got = await M.readMoney({ ...part });
  ok(J(part.asked) === J(['early', 'whole']) && got.got.week.totals.cost === 2 && got.whole === true, 'one that left something out is asked once more, whole', part.asked);
  const no = reader(() => ({ error: 'busy' })), failed = await M.readMoney({ ...no }); ok(J(no.asked) === J(['early']) && failed.failed === 'busy' && !failed.whole, 'a refusal ends the round and is kept', failed);
  const second = reader((key, kind) => (kind === 'whole' ? null : answer([row('a', 1)], lacks))), stands = await M.readMoney({ ...second }); ok(stands.whole === false && stands.cut === 'the server did not answer' && stands.failed === null && stands.got.today.totals.cost === 1 && M.moneyFacts({ ...stands, got: placed(stands.got) }).notes[0] === 'The newest usage could not be read: the server did not answer. This is what is known so far.', 'the second look failed: the first one\'s figures stand, are no whole ones, and why is said', stands);
  const slow = await M.readMoney({ ...reader(() => answer([row('a', 1)], coming)) }), dead = await M.readMoney({ ...reader(() => answer([row('a', 1)], stuck)) }); ok(slow.whole && slow.reading === true && dead.whole && dead.reading === false, 'all the hub has, with its newest still on its way; or kept back by a disk', [slow.reading, dead.reading]);
  const boot = await M.readMoney({ ...reader(() => ({ error: 'x', code: 'LOADING', nextTryAt: Date.now() + 9e4 })) }); ok(boot.loading !== null && boot.failed === null, 'a ledger that is still loading is no failure', boot);
  let here = true; const gone = reader(() => { here = false; return answer([], lacks); }); ok((await M.readMoney({ ...gone, alive: () => here })) === null && gone.asked.length === 1, 'the page went away: nothing more is asked', gone.asked);
  const First = await copy(PURE, anchored(src, 'if (lack && early) { step(st); continue; }', '', 'the first look for the whole'), 'first-look'); const early = reader((key, kind) => answer([row('a', kind === 'whole' ? 2 : 1)], kind === 'whole' ? {} : lacks)); ok((await First.readMoney({ ...early })).got.week.totals.cost === 1, 'RED (the first look for the whole): half of what was used stands there for good', early.asked);
}

console.log('③ the figures');
const state = (got, more = {}) => ({ at: now, clock: CLOCK, got: placed(got), whole: true, loading: null, failed: null, ...more });
const facts = (got, o = {}, more = {}) => M.moneyFacts(state(got, more), o);
{
  const f = facts({ today: answer([row('a', 3.1)]), week: answer([row('a', 150)]), yesterday: answer([row('a', 2)]), before: answer([row('a', 100)]) });
  ok(f.today.usd === '$3.10' && f.week.usd === '$150' && f.today.than === `Yesterday by ${PT.clockOf(S.yesterday.to + 1)}: $2.00` && f.week.than === '50% more than in the 7 days before', 'today and seven days, each beside its own span', f);
  const less = facts({ today: answer([]), week: answer([row('a', 50)]), yesterday: answer([]), before: answer([row('a', 100)]) }), same = facts({ today: answer([]), week: answer([row('a', 100)]), yesterday: answer([]), before: answer([row('a', 100.1)]) });
  ok(less.week.than === '50% less than in the 7 days before' && less.today.usd === '$0.00' && less.today.than.endsWith('$0.00') && same.week.than === 'as much as in the 7 days before', 'less, and as much', [less, same]);
  // (`since`: when the whole ledger begins; `range`: the first use inside the span)
  const four = (since, more = {}, Mod = M) => Mod.moneyFacts(state({ today: answer([row('a', 1)], { since, ...more }), week: answer([row('a', 5)], { since, ...more }), yesterday: answer([row('a', 1)], { since, ...more }), before: answer([row('a', 5)], { since, ...more }) }));
  const young = four(S.yesterday.from + QUARTER), middle = four(S.before.from + QUARTER), exact = four(S.before.from), blank = four(undefined), idle = { from: S.before.from + 3 * DAY };
  ok(young.today.than === null && middle.week.than === null && middle.today.than !== null && exact.week.than !== null && blank.week.than === null && blank.today.than === null, 'no comparison with days from before the ledger began, nor where nobody can say when it did', [young, middle, exact, blank]);
  ok(four(S.before.from - 40 * DAY, idle).week.than === 'as much as in the 7 days before', 'days without use at the head of a span take no comparison away');
  const Used = await copy(PURE, anchored(src, 'Number.isFinite(week.since) && week.since <= sp.from', '(before.range.from <= sp.from + DAY)', 'the first use for the beginning'), 'first-use'); ok(four(S.before.from - 40 * DAY, idle, Used).week.than === null, 'RED (the first use for the beginning): who rests three days loses it');
  const cutShort = [coming, stuck, { also: { partial: { missingRows: 3 } } }, { also: { ingestPaused: [{ hostName: 'mac' }] } }].map((o) => four(S.before.from - 40 * DAY, o).week.than); ok(cutShort.every((x) => x === null), 'nor of a week that may hold less than was used', cutShort);
  const un = facts({ today: answer([row('a', 1)]), week: answer([row('a', 5), row('b', 0, { unpricedRequests: 4, unpricedTokens: 900 })]), yesterday: answer([]), before: answer([row('a', 1)]) });
  ok(un.week.usd === '$5.00 + unknown' && un.week.than === null, 'a model without a price is said, and then nothing is compared', un.week);
  const next = { today: answer([row('a', 1)]), week: answer([row('a', 5)]), yesterday: answer([row('a', 1)]), before: answer([row('a', 5)]) }, over = facts(next, { now: now + 12 * 3600e3 }), date = PT.dateOf(S.today.from, { words: true, now: now + 12 * 3600e3 });
  ok(over.day === date && over.today.than === null && over.notes.length === 2 && over.notes[0].startsWith('Counted ') && over.notes[1].includes('Re-check the programs') && facts(next).day === null && J(facts(next).notes) === J([`Counted ${PT.stampAt(now, { words: true, now })}.`]), 'when they were counted; over midnight the day has its date and is not today', [over, facts(next).notes]);
  const Ever = await copy(PURE, anchored(src, 'now < st.clock.today.until ? null', 'true ? null', 'today for ever'), 'today-for-ever'); ok(Ever.moneyFacts(state(next), { now: now + 12 * 3600e3 }).day === null, 'RED (today for ever): yesterday\'s sum is called today\'s');
  { const eve = state(next); eve.got.yesterday.to = eve.got.today.from - 1; ok(M.moneyFacts(eve).today.than === 'Yesterday: $1.00', 'in the last quarter-hour of a day it is set against the whole of yesterday', M.moneyFacts(eve).today); }
  const held = { also: { prices: { held: true } } }, h = facts({ today: answer([row('a', 1)], held), week: answer([row('a', 5)], held), yesterday: answer([], held), before: answer([row('a', 1)], held) });
  ok(!J(h).includes('$') && h.week.than === null, 'prices that cannot be read: no figure in money', h);
  ok(facts({ today: answer([]), week: answer([]), before: answer([]) }) === null && facts({ today: answer([]) }) === null, 'nothing was used, or nothing is known: nothing is told');
}

console.log('④ one sign-in counts once');
{
  const got = { today: answer([row('sub', 1), row('__global__', 2), row('host-1', 50, { type: 'host' })], { pool: [row('p', 7)] }), week: answer([row('sub', 10), row('__global__', 20), row('__global_codex__', 5)], { pool: [row('p', 70)] }) };
  const own = { claudeIs: 'sub' }, sum = (Mod, id, o = own) => { const m = Mod.moneyOf(got, id, o); return m && [m.today.cost, m.week.cost]; };
  ok(J(sum(M, 'sub')) === J([3, 30]) && sum(M, '__global__') === null && J(sum(M, 'sub', {})) === J([1, 10]) && J(sum(M, '__global__', {})) === J([2, 20]) && J(sum(M, '__codex_global__', {})) === J([0, 5]), 'with the account of the list where they are the same one, else on its own row', [sum(M, 'sub'), sum(M, '__global__'), sum(M, '__codex_global__', {})]);
  ok(J(sum(M, 'p', { pooled: true })) === J([7, 70]) && J(sum(M, 'host-1', {})) === J([0, 0]), 'a pool: what went through it; another machine is no account');
  const figs = (id, o, at_ = now, Mod = M) => { const g = { today: answer(id === 'late' ? [] : [row('sub', 1)], o), week: answer([row('sub', 10), row('late', 5)], o) }, r = Mod.rowFigures(Mod.moneyOf(g, id, {}), state(g), at_); return [r.week, r.today, r.title]; }, gone = now + 12 * 3600e3, date = PT.dateOf(S.today.from, { words: true, now: gone });
  const two = M.rowFigures(M.moneyOf(got, 'sub', own), state(got), now); ok(J([two.week, two.today, two.title]) === J(['$30.00', '$3.00', '7 days $30.00, today $3.00']) && M.moneyOf({ today: got.today }, 'sub', own) === null, 'its two figures, and both in words; none while one of the two is not here', two);
  const less = [coming, stuck, { also: { partial: { missingRows: 3 } } }, { also: { ingestWaiting: [{ hostName: 'mac' }] } }];
  ok(less.every((o) => J(figs('late', o)) === J(['$5.00', '?', '7 days $5.00, today not known']) && J(figs('sub', o)) === J(['$10.00', '$1.00', '7 days $10.00, today $1.00'])) && J(figs('late', {})) === J(['$5.00', '$0', '7 days $5.00, today $0.00']), 'where usage may be missing no zero is said of it: today is not known', less.map((o) => figs('late', o)));
  ok(figs('sub', {}, gone)[2] === `${date} $1.00 · 7 days until then $10.00`, 'and over midnight with its date, never as «today»', figs('sub', {}, gone));
  const un = M.rowFigures({ today: row('x', 0, { unpricedRequests: 4, unpricedTokens: 9 }), week: row('x', 2, { unpricedRequests: 1, unpricedTokens: 9 }) }, state(got), now); ok(un.week === '?' && un.today === '?' && un.title === '7 days $2.00 + unknown, today price unknown', 'a sum that no price is known for is a question mark, and why stands in the words', un);
  const Zero = await copy(PURE, anchored(src, 'none = !row.requests && short(a);', 'none = false;', 'a zero of what is not here'), 'zero'); ok(figs('late', coming, now, Zero)[1] === '$0', 'RED (a zero of what is not here): an account whose usage is on its way used nothing today', figs('late', coming, now, Zero));
  const Out = await copy(PURE, anchored(src, "...(claudeIs === id ? ['__global__'] : []), ", '', 'the own key left out'), 'own-key-out'); ok(J(sum(Out, 'sub')) === J([1, 10]), 'RED (the own key left out): two thirds of what it used are nowhere');
}

console.log('⑤ two kinds of money');
const keys = [{ id: 'k1', name: 'Work key' }, { id: 'k2', name: 'Idle key' }, { id: 'k3', name: 'No price' }];
{
  const got = { today: answer([row('k1', 1)]), week: answer([row('k1', 9), row('k3', 0, { unpricedRequests: 4, unpricedTokens: 5e6 }), row('s', 41)]) }, f = facts(got, { keys });
  ok(J(f.billed) === J({ cost: 9, n: 2 }) && facts(got, { keys: [keys[1]] }).billed === null, 'what the keys were billed, and by how many of them; none that was used, nothing', f.billed);
  ok(f.week.usd === '$50.00 + unknown' && facts(got).week.usd === f.week.usd, 'it is a part of the seven days and is not added to them', f.week);
  const spends = [{ spend: { used: 12.5, limit: 50, resetsAt: (now + 9 * DAY) / 1000 } }, { spend: { used: 40, limit: 50, resetsAt: (now - DAY) / 1000 } }, { fetchedAt: now - DAY, spend: { used: 3, limit: null, currency: 'EUR', resetsAt: 0 } }, { fetchedAt: day(20), spend: { used: 7, limit: null, resetsAt: 0 } }, { fetchedAt: now - DAY, spend: { used: 7, limit: null, resetsAt: 0 } }, { spend: { used: 0, limit: 50 } }, null];
  ok(J(spends.map((u) => M.spendNow(u, now, M.monthFrom(state({}))))) === J([{ used: 12.5, limit: 50 }, null, null, null, { used: 7, limit: null }, null, null]), 'what an account spent past its plan, as stated, for a month that still runs: not last month\'s, not one read before the first of this month, no other currency as dollars', [M.monthFrom(state({})), spends.map((u) => M.spendNow(u, now))]);
  const lack = (o, more = {}) => facts({ ...got, week: { ...got.week, ...o.also } }, {}, more), miss = lack({ also: { ...stuck.also, ingestPaused: [{ hostName: 'mac' }], ingestWaiting: [{ hostName: 'mac' }, { host: 'box' }] } }), still = lack(lacks, { whole: false }), slow = lack(coming, { reading: true });
  const torn = lack({ also: { partial: { missingRows: 12 } } }), none = { today: answer([], coming), week: answer([], coming), before: answer([], coming) }, bare = facts(none, {}, { whole: false });
  ok(miss.notes.length === 3 && miss.notes[1] === 'Usage of mac, box is missing in part.' && torn.notes[0].startsWith('Some records of what was used are missing') && miss.notes[0].startsWith('Some of the newest usage could not be read') && still.notes[0].startsWith('The newest usage is still being read') && slow.notes[0] === still.notes[0] && f.notes.length === 1, 'what is missing is said: still being read, not readable, rows of a missing file, a machine', [miss.notes, still.notes, slow.notes, torn.notes]);
  ok(bare.empty === true && bare.notes[0] === still.notes[0] && f.empty === false, 'nothing counted yet, with usage still on its way: that is said, and no zero', bare);
}

console.log('⑥ when it is asked');
globalThis.document = {};
{
  const run = async (Mod) => {
    const w = reader(() => answer([row('a', 1)])), app = {}, go = async (o) => { const n = w.asked.length; await Mod.askMoney(app, { ask: w.ask, now, ...o }); return w.asked.length - n; };
    return { unseen: await go({ byItself: true, hidden: () => true }), first: await go({ byItself: true }), again: await go({ byItself: true, now: now + 9e5 }), soon: await go({ now: now + 3e4 }), later: await go({ now: now + 9e4 }), press: await go({ press: true, now: now + 9.1e4 }), w, app, go };
  }, r = await run(V);
  ok(J([r.unseen, r.first, r.again, r.soon, r.later, r.press]) === J([0, 1, 0, 0, 1, 1]), 'not in a page that nobody sees; once where no figures are here; not as it draws itself again; not twice a minute; at a person\'s opening and press', r);
  const had = r.w.asked.length; await Promise.all([r.go({ press: true }), r.go({ press: true })]); ok(r.w.asked.length - had === 1 && r.w.most === 1, 'two presses are one round', r.w.asked.length - had);
  const app = {}, wait = reader((key, kind, n) => (n === 1 ? { error: 'x', code: 'LOADING', nextTryAt: now + 5e3 } : answer([row('a', 1)]))), poll = (n) => V.askMoney(app, { ask: wait.ask, byItself: true, now: n }); await poll(now); const due = app._acctMoney.st.loading.nextTryAt; await poll(due - 1); const before = wait.asked.length; await poll(due + 1);
  ok(before === 1 && wait.asked.length === 2 && app._acctMoney.st.whole === true, 'a ledger that was still loading: asked again once its time has come', wait.asked);
  const old = () => reader(() => answer([row('a', 1)])), fresh = (end) => reader((k, kind) => (kind === 'early' ? answer([row('a', 1.5)], lacks) : end)), cost = (a) => a._acctMoney.st.got.week.totals.cost;
  const press = async (Mod) => { const keep = {}, seen = []; await Mod.askMoney(keep, { ask: old().ask, now }); await Mod.askMoney(keep, { ask: fresh(answer([row('a', 2)])).ask, now, press: true, draw: () => seen.push(cost(keep)) }); return { keep, seen }; }, { keep, seen } = await press(V);
  ok(J(seen) === J([1, 2, 2]), 'whole figures stay until the new ones are whole', seen);
  await V.askMoney(keep, { ask: async () => null, now, press: true }); ok(cost(keep) === 2 && !!keep._acctMoney.st.failed && keep._acctMoney.busy === null, 'a round that failed leaves them, and is said', keep._acctMoney.st.failed);
  await V.askMoney(keep, { ask: fresh(null).ask, now, press: true }); ok(cost(keep) === 2 && keep._acctMoney.st.whole === true && keep._acctMoney.st.failed === 'the server did not answer', 'one that failed at its second look too', keep._acctMoney.st);
  await V.askMoney(keep, { ask: async () => ({ error: 'x', code: 'LOADING', nextTryAt: now + 5e3 }), now, press: true }); const wasLoading = !!keep._acctMoney.st.loading && cost(keep) === 2; await V.askMoney(keep, { ask: old().ask, now: keep._acctMoney.st.loading.nextTryAt + 1, byItself: true }); ok(wasLoading && cost(keep) === 1 && !keep._acctMoney.st.loading, 'one that met a ledger still loading: they stay, and it is asked again once its time has come', keep._acctMoney.st);
  const Drop = await copy(VIEW, anchored(viewSrc, '(st.clock ? !st.whole && had && had.whole : had && had.clock)', 'false', 'the newest answer, whatever it holds'), 'drop'); { const r = await press(Drop); ok(J(r.seen) === J([1.5, 2, 2]), 'RED (the newest answer, whatever it holds): a sum falls and rises again', r.seen); }
  const again = async (o) => { const a = {}, w = reader(() => answer([row('a', 1)], w.asked.length <= 2 ? o : {})), go = async (at_) => { const n = w.asked.length; await V.askMoney(a, { ask: w.ask, byItself: true, now: at_ }); return w.asked.length - n; }; return [await go(now), await go(now + 3e4), await go(now + 6.1e4), await go(now + 13e4)]; };
  ok(J(await again(coming)) === J([2, 0, 1, 0]) && J(await again(stuck)) === J([2, 0, 0, 0]), 'the newest usage still on its way: once a minute until it is in; what a disk keeps back is asked by a person', [await again(coming), await again(stuck)]);
  const Each = await copy(VIEW, anchored(viewSrc, '(byItself || (!m.st.failed', '(false || (!m.st.failed', 'a drawing asks'), 'each-drawing'); ok((await run(Each)).again === 1, 'RED (a drawing asks): the page\'s own poll folds the ledger');
}

console.log('⑦ drawn');
{
  const dom = installPageDom(), C2 = await at('src/lib/program-cards.js'), facts_ = { sub: { a: { id: 'sub', type: 'subscription' } }, k1: { a: { id: 'k1', type: 'api' } }, g: { a: { id: 'g', type: 'subscription' } } };
  const page = dom.el(`<div><div class="acct-money"></div>${[['claude', ['sub', 'k1', 'gone', '__global__']], ['antigravity', ['g']]].map(([p, ids]) => `<div class="prog-card" data-program="${p}"><div class="prog-head"><span class="prog-money"></span></div><div class="acct-list">${ids.map((id) => C2.rowHtml({ id, icon: '', name: id === 'k1' ? '<img src=x onerror=1>' : id })).join('')}${p === 'claude' ? C2.rowHtml({ id: 'x', cls: 'acct-provider-row', data: ' data-provider="pv-1"', icon: '', name: 'P' }).replace('data-id="x"', '') : ''}</div></div>`).join('')}</div>`); dom.document.body.append(page);
  const box = page.querySelector('.acct-money'), rows = page.querySelectorAll('.acct-key-row'), cards = page.querySelectorAll('.prog-card'); for (const r of rows) if (facts_[r.dataset.id]) r.__facts = facts_[r.dataset.id];
  const app = { _accounts: { accounts: [{ id: 'sub', name: 'A', type: 'subscription', backend: 'claude' }, { id: 'k1', name: '<img src=x onerror=1>', type: 'api', backend: 'claude' }, { id: 'g', name: 'G', type: 'subscription', backend: 'antigravity' }, { id: 'pv-1', name: 'P', type: 'provider' }] }, _usageGlobal: { loggedIn: true } }, at_ = (more = {}) => V.drawMoney(box, app, { now, rows, cards, ...more }), says = () => rows.map((r) => r.querySelector('.acct-money-cell').textContent.replace(/\s+/g, ' ')), heads = () => cards.map((c) => c.querySelector('.prog-money').textContent);
  at_(); ok(box.hidden === true && says().every((x) => x === ''), 'nothing asked: nothing drawn');
  app._acctMoney = { at: now, busy: null, st: state({ today: answer([row('sub', 1), row('k1', 2), row('__global__', 4)]), week: answer([row('sub', 10), row('k1', 20), row('__global__', 40), row('pv-1', 5)]) }) }; at_();
  ok(J(says()) === J(['$10.00$1.00', '$20.00$2.00', '', '$40.00$4.00', '$5.00$0', '']) && J(heads()) === J(['7 days≈$75.00Today$7.00', '']) && box.hidden === false && box.innerHTML.includes('≈$75.00') && box.innerHTML.includes('of it 2 keys, paid by use: $25.00') && box.innerHTML.includes('<b>$7.00</b>'), 'two figures in each row that the ledger counts, a third party\'s too, their sums in the program\'s head, and the strip', [says(), heads()]);
  ok(rows[0].querySelector('.acct-key-name').title.includes('7 days $10.00, today $1.00') && !/<img/.test(page.innerHTML) && page.innerHTML.includes('&lt;img'), 'the name tells its figures too, and is never markup');
  app._acctMoney.st = state({ today: answer([]), week: answer([]), before: answer([]) }); at_(); ok(box.hidden === true && says().every((x) => x === '') && heads().every((x) => x === ''), 'nothing was used: no strip, and no zero in a row or over an empty column', [says(), heads()]);
  app._acctMoney.st = state({ today: answer([], coming), week: answer([], coming), before: answer([], coming) }, { whole: false }); at_(); ok(box.hidden === false && !box.innerHTML.includes('$') && box.innerHTML.includes('still being read') && says().every((x) => x === ''), 'nothing counted yet: what is still being read is said, no figure and no zero', box.innerHTML);
  { app._acctMoney.st = state({ today: answer([row('k1', 2)]), week: answer([row('k1', 20)]) }); at_(); const live = [rows[1].querySelector('.acct-money-cell').title, heads()[0]]; const late = now + 12 * 3600e3, date = PT.dateOf(S.today.from, { words: true, now: late }); at_({ now: late }); ok(live[1].includes('Today') && rows[1].querySelector('.acct-money-cell').title.startsWith(date) && heads()[0].includes(date) && !heads()[0].includes('Today') && !box.innerHTML.includes('>Today<'), 'over midnight the day has its date in the row\'s words, in the program\'s head and in the strip', [live, heads(), rows[1].querySelector('.acct-money-cell').title]); }
  app._acctMoney.st = { at: now, clock: null, got: {}, whole: false, loading: null, failed: 'no answer' }; at_(); ok(box.hidden === false && box.innerHTML.includes('no answer') && says().every((x) => x === ''), 'not readable: said, and no old figure stays under a name', box.innerHTML);
  // the sign of what an account spends past its plan: this month's sum, no older one
  const coin = (spend) => { const r = rows[0]; r.__facts = { a: facts_.sub.a, snap: () => ({ u: { fetchedAt: now, spend } }) }; r.querySelector('.acct-words').innerHTML = '<span class="acct-credits-slot"><span class="credits-chip" data-credits="inUse"></span></span>'; C2.drawProgramFacts({ _accounts: { accounts: app._accounts.accounts } }, { unread: () => false, held: () => null, now, root: page }); return r.querySelector('.acct-signs')?.textContent || ''; };
  const running = coin({ used: 12.5, limit: 50, resetsAt: (now + 9 * DAY) / 1000 }), over = coin({ used: 40, limit: 50, resetsAt: (now - DAY) / 1000 }); ok(running.includes('$12.50') && !over.includes('$'), 'the row\'s sign says «paid $12.50» while that month runs, and no sum of a month that is over', [running, over]);
  // ONE MACHINE (host) and WHICH PROGRAM (split): the four spans once more, only what ran there, with the days; two programs' own sign-ins there are two rows of the ledger
  const own = (id, program, machine, facts) => { const card = cards.find((c) => c.dataset.program === program) || cards[0], r = dom.el(C2.rowHtml({ id, icon: '', name: id, data: machine === undefined ? '' : ` data-machine="${machine}"` })); card.querySelector('.acct-list').append(r); if (facts) r.__facts = facts; return r; };
  cards[1].dataset.program = 'codex'; const mine = [own('sub', 'claude', undefined, { a: facts_.sub.a, ownOn: ['host-1'] }), own('o1', 'claude', 'host-1'), own('o2', 'codex', 'host-1'), own('kk', 'codex')], draw1 = async (Mod, machine, says) => {
    const a1 = { _accounts: { accounts: [...app._accounts.accounts, { id: 'kk', name: 'KK', type: 'api', backend: 'codex' }] }, _usageGlobal: {}, _acctMoney: { at: now, busy: null, st: state({ today: answer([row('sub', 1)]), week: answer([row('sub', 10), row('kk', 30)]), yesterday: answer([]), before: answer([]) }) } }, asked = [];
    const cell = (kv) => Object.entries(kv).map(([p, cells]) => ({ key: p, cells: Object.fromEntries(Object.entries(cells).map(([k, usd]) => [k, row(k, usd)])) })), span = (usd, kv, more) => answer([...Object.values(kv).flatMap((c) => Object.entries(c).map(([k, x]) => row(k, x)))], { also: { pivots: { 'backend:account': cell(kv) } }, ...more });
    const T = { claude: { 'host-1': 2 }, codex: { 'host-1.codex': 3 } }, W = { claude: { 'host-1': 20 }, codex: { 'host-1.codex': 30, kk: 5 } }, Y = { claude: { 'host-1': 1 } }, B = { claude: { 'host-1': 110 } };
    Mod.askDays(a1, { machine, ask: async (u) => { asked.push(u); return says ? says(u) : u.startsWith('/api/usage-stats/spans?') ? { clock: CLOCK, spans: [span(5, T), span(55, W), span(1, Y), span(110, B)].map(({ also, ...x }, i) => ({ ...S[KEYS[i]], ...x })), since: S.before.from - DAY } : { series: [], pivots: { 'day:account': [{ key: '2026-06-17', cells: { 'host-1': row('host-1', 2), 'host-1.codex': row('host-1.codex', 3) } }] } }; } });
    await new Promise((r) => setTimeout(r, 0)); Mod.drawMoney(box, a1, { now, rows: mine, cards, machine }); return { asked, strip: box.innerHTML, rows: mine.map((r) => r.querySelector('.acct-money-cell').textContent.replace(/\s+/g, ' ')), bars: mine.map((r) => r.querySelectorAll('.acct-days i').length) };
  };
  const one = await draw1(V, 'host-1'); ok(one.asked.length === 2 && one.asked.every((u) => u.includes('&host=host-1') && u.includes('&early=1')) && one.asked[1].includes('&split=1') && one.asked[0].includes('pivot=day:account'), 'a machine chosen: its days, and the four spans of it with the programs, in two asks', one.asked);
  ok(J(one.rows) === J(['$20.00$2.00', '$20.00$2.00', '$30.00$3.00', '$5.00$0']) && J(one.bars) === J([7, 7, 7, 0]), 'each program\'s own sign-in there has its own figures and its own days; an account that the sign-in is counts them', [one.rows, one.bars]);
  ok(one.strip.includes('≈$55.00') && one.strip.includes('50% less than in the 7 days before') && one.strip.includes('$1.00') && one.strip.includes('of it 1 keys, paid by use: $5.00'), 'the strip: that machine\'s sums, each beside its own span before, and what its keys were billed', one.strip);
  const whole = await draw1(V, null); ok(whole.asked.every((u) => !u.includes('host=')) && J(whole.rows) === J(['$30.00$3.00', '$20.00$2.00', '$30.00$3.00', '$30.00$0']), 'all machines: no machine in the address; what ran on the machine\'s sign-in counts on the account that it is', [whole.asked, whole.rows]);
  const none = await draw1(V, 'host-1', async () => { throw new Error('gone'); }); ok(J(none.rows) === J(['', '', '', '']) && !none.strip.includes('$'), 'no answer: no figure, and none of another machine in its place', [none.rows, none.strip.length]);
  const Same = await copy(VIEW, anchored(viewSrc, "ledgerKeyOf({ acct: m, atype: 'host', be: program })", 'm', 'one key for a machine'), 'one-key'), red = await draw1(Same, 'host-1'); ok(red.rows[2] === '', 'RED (one key for a machine): what the second program used there is nowhere', red.rows);
  const all = [...new Set([...`${src}\n${viewSrc}`.matchAll(/\bt\('((?:[^'\\]|\\.)+)'/g)].map((m) => m[1]))], zh = (await at('src/lib/i18n-zh.js')).default, ja = (await at('src/lib/i18n-ja.js')).default;
  ok(all.length > 20 && all.every((k) => zh[k] && ja[k]), 'each of its words stands in the three languages', all.filter((k) => !zh[k] || !ja[k])); dom.restore();
}
report();
