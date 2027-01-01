#!/usr/bin/env node
// row B-6631, r19869 (the person's word of 2026-12-31: percents for a subscription, dollars only where they were truly spent): THE DOLLARS ON MANAGE AGENTS, in-process.
//   ① THE PAGE NAMES ITS TWO SPANS and hands no instant: midnight is the hub's to know (src/zone-days.js; two devices stand in two zones)
//   ② ONE ASK FOR BOTH, first what the hub holds, then once more, whole, where that left something out; a refusal ends it, a page that went away too (what the hub answers: test-account-spans). RED: the copy that takes the first look for the whole
//   ③ WHAT A KEY WAS BILLED: seven days and today, each in words too; over midnight the day has its date and is no «today». WHAT IS NOT KNOWN WHOLE HAS NO FIGURE: a model without a price, prices that cannot be read, a day whose usage is on its
//     way. RED: the copy that writes what it knows of it, the one that says «$0» of what is on its way
//   ④ what an account spent past its plan, as its vendor stated it, for a month that still runs
//   ⑥ ASKED ONCE WHERE NOTHING IS HERE, AND AT A PERSON'S OPENING OR REFRESH: never when a page with figures draws itself again, never in a page nobody sees, at most once a minute, one round at a
//     time; a ledger that was loading is asked once its time has come; whole figures stay until the new ones are whole, whatever fails; the newest usage on its way is asked for once a
//     minute, what a disk keeps back is not. RED: the copy that asks at each drawing, the one that takes any newer answer
//   ⑦ DRAWN: NO DOLLAR STANDS AT A SUBSCRIPTION, whatever the ledger counted for it, nor at a pool, a computer's own sign-in, a program or over the cards. RED: the copy that draws it for each row. A name is never markup; the strip says how many subscriptions can be used and
//     leads to those that cannot; what an account spends past its plan is a word on its row, its sum in the menu; the words stand in three languages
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
/** what the hub says of the two at that moment (the real route: test-account-spans) */
const S = { today: { from: day(0), to: END - 1 }, week: { from: day(6), to: END - 1 } }, KEYS = Object.keys(S), CLOCK = { zone: 'UTC', now, today: { day: '2026-06-17', from: day(0), until: day(-1) } };
{ const urls = []; await M.readMoney({ ask: async (u) => { urls.push(u); return null; } }); ok(J(urls) === J(['/api/usage-stats/spans?names=today,week&early=1']) && !/getFullYear|getDate|setHours/.test(src + viewSrc), 'two names, and no instant that this device worked out', urls); }

console.log('② one ask for both');
const row = (key, cost, more = {}) => ({ key, cost, requests: 4, totalTokens: 1000, ...more }), answer = (account, more = {}) => {
  const sum = (k) => account.reduce((n, r) => n + (Number(r[k]) || 0), 0), un = sum('unpricedRequests');
  return { totals: { cost: sum('cost'), requests: sum('requests'), totalTokens: sum('totalTokens'), ...(un ? { unpricedRequests: un, unpricedTokens: sum('unpricedTokens') } : {}) }, groups: { account, pool: more.pool || [] }, range: { from: S.week.from + 5e3, to: now }, ...(more.also || {}) };
};
const placed = (got) => Object.fromEntries(Object.entries(got).map(([k, a]) => [k, { ...S[k], ...a }]));
/** an answer whose newest usage is still on its way, one that a disk keeps back, and how a first look says it */
const coming = { also: { walk: { stands: null, id: 'w' } } }, stuck = { also: { walk: { stands: { since: now - 9e4 }, id: 'w' } } }, lacks = { also: { ...coming.also, early: { walk: true } } };
/** the hub's side: `says(key, kind, n)` → what it has for a span at the n-th ask (null, or { error }: for the whole ask) */
const which = (url) => { const q = new URLSearchParams(url.split('?')[1]); return url.startsWith('/api/usage-stats/spans?') && (q.get('names') || '').split(',').length === 2 ? (q.get('early') === '1' ? 'early' : 'whole') : `another ask: ${url}`; };
const reader = (says) => { const w = { asked: [], out: 0, most: 0, steps: 0 }; w.ask = async (url) => { const kind = which(url); w.asked.push(kind); w.out++; w.most = Math.max(w.most, w.out); await null; await null; w.out--; const got = KEYS.map((k) => says(k, kind, w.asked.length)), bad = got.find((g) => !g || g.error); return got.some((g) => !g || g.error) ? bad : { spans: got.map(({ totals, groups, range }, i) => ({ ...S[KEYS[i]], totals, groups, range })), clock: CLOCK, ...Object.assign({}, ...got.map(({ totals, groups, range, ...of }) => of)) }; }; w.step = () => { w.steps++; }; return w; };
{
  const whole = reader((key) => answer([row('a', key === 'week' ? 7 : 1)])), st = await M.readMoney({ ...whole });
  ok(J(whole.asked) === J(['early']) && st.whole === true && J(Object.keys(st.got)) === J(['today', 'week']) && st.got.week.totals.cost === 7 && st.got.today.totals.cost === 1, 'one ask, and each span under its name', whole);
  const part = reader((key, kind) => answer([row('a', kind === 'whole' ? 2 : 1)], kind === 'whole' ? {} : lacks)), got = await M.readMoney({ ...part });
  ok(J(part.asked) === J(['early', 'whole']) && got.got.week.totals.cost === 2 && got.whole === true, 'one that left something out is asked once more, whole', part.asked);
  const no = reader(() => ({ error: 'busy' })), failed = await M.readMoney({ ...no }); ok(J(no.asked) === J(['early']) && failed.failed === 'busy' && !failed.whole, 'a refusal ends the round and is kept', failed);
  const second = reader((key, kind) => (kind === 'whole' ? null : answer([row('a', 1)], lacks))), stands = await M.readMoney({ ...second }); ok(stands.whole === false && stands.cut === 'the server did not answer' && stands.failed === null && stands.got.today.totals.cost === 1, 'the second look failed: the first one\'s figures stand, are no whole ones, and why is said', stands);
  const slow = await M.readMoney({ ...reader(() => answer([row('a', 1)], coming)) }), dead = await M.readMoney({ ...reader(() => answer([row('a', 1)], stuck)) }); ok(slow.whole && slow.reading === true && dead.whole && dead.reading === false, 'all the hub has, with its newest still on its way; or kept back by a disk', [slow.reading, dead.reading]);
  const boot = await M.readMoney({ ...reader(() => ({ error: 'x', code: 'LOADING', nextTryAt: Date.now() + 9e4 })) }); ok(boot.loading !== null && boot.failed === null, 'a ledger that is still loading is no failure', boot);
  let here = true; const gone = reader(() => { here = false; return answer([], lacks); }); ok((await M.readMoney({ ...gone, alive: () => here })) === null && gone.asked.length === 1, 'the page went away: nothing more is asked', gone.asked);
  const First = await copy(PURE, anchored(src, 'if (lack && early) { step(st); continue; }', '', 'the first look for the whole'), 'first-look'); const early = reader((key, kind) => answer([row('a', kind === 'whole' ? 2 : 1)], kind === 'whole' ? {} : lacks)); ok((await First.readMoney({ ...early })).got.week.totals.cost === 1, 'RED (the first look for the whole): half of what was used stands there for good', early.asked);
}

console.log('③ the figures');
const state = (got, more = {}) => ({ at: now, clock: CLOCK, got: placed(got), whole: true, loading: null, failed: null, ...more });
{
  const figs = (id, rows, o = {}, at_ = now, Mod = M) => { const g = { today: answer(rows.today || [], o), week: answer(rows.week || [], o) }, m = Mod.moneyOf(g, id), r = Mod.rowFigures(m, state(g), at_); return r && [r.week, r.today, r.title]; }, gone = now + 12 * 3600e3, date = PT.dateOf(S.today.from, { words: true, now: gone });
  const OURS = ' · counted here at the published price; what the provider bills counts';   // (whose reckoning it is: the vendor's bill may differ)
  const K = { today: [row('k1', 1.3), row('sub', 9), row('host-1', 50, { type: 'host' })], week: [row('k1', 14.7), row('sub', 90), row('k2', 2)] };
  ok(J(figs('k1', K)) === J(['$14.70', '$1.30', `paid by use: Last 7 days: $14.70 · Today: $1.30${OURS}`]) && J(figs('k2', K)) === J(['$2.00', '$0', `paid by use: Last 7 days: $2.00 · Today: $0${OURS}`]) && figs('k3', K) === null && M.moneyOf({ today: answer([]) }, 'k1') === null, 'seven days and today, each in words too; one that was not used has no figure, and none has one while half of the answer is not here', [figs('k1', K), figs('k2', K)]);
  ok(J(figs('k1', K, {}, gone)) === J(['$14.70', '$1.30', `paid by use: 7 days until ${date}: $14.70 · ${date}: $1.30${OURS}`]), 'over midnight the day has its date, and is no «today»', figs('k1', K, {}, gone));
  const odd = { unpricedRequests: 1 }, held = { also: { prices: { held: true } } }, N = { 'a model without a price in the seven days': figs('k1', { ...K, week: [row('k1', 14.7, odd)] }), 'prices that cannot be read': figs('k1', K, held) }, late = [coming, stuck, { also: { partial: { missingRows: 3 } } }, { also: { ingestWaiting: [{ hostName: 'mac' }] } }].map((o) => figs('k2', K, o));
  N['nothing of it has a price'] = figs('k1', { ...K, week: [row('k1', 0, odd)] });
  ok(J(Object.values(N).map((x) => x[0])) === J(['at least $14.70', 'cost unknown', 'cost unknown']) && Object.values(N).every((x) => x[1] === null) && /knows no price of a model/.test(N['a model without a price in the seven days'][2]) && /prices cannot be read/.test(N['prices that cannot be read'][2]), 'it was used, and the sum is not known whole: a word says so, and why in its tooltip; an empty place would read as «nothing spent»', N);
  ok(J(figs('k1', { ...K, today: [row('k1', 1, odd)] })) === J(['$14.70', null, `paid by use: Last 7 days: $14.70${OURS}`]) && late.every((x) => J(x) === J(['$2.00', null, `paid by use: Last 7 days: $2.00${OURS}`])), 'no «$0» of a day whose usage is on its way, kept back or missing', { N, late });
  const Part = await copy(PURE, anchored(src, '(held(a) || row.unpricedRequests > 0 ? null : usd(row.cost))', '(usd(row.cost))', 'what is known of it'), 'part'), Zero = await copy(PURE, anchored(src, ": short(st.got.today) ? null : '$0'", ": '$0'", 'a zero of what is not here'), 'zero');
  ok(figs('k1', { ...K, week: [row('k1', 14.7, odd)] }, {}, now, Part)[0] === '$14.70' && figs('k2', K, coming, now, Zero)[1] === '$0', 'RED (what is known of it): less than was billed stands there as the sum. RED (a zero of what is not here)');
}

console.log('④ past the plan');
{
  const spends = [{ spend: { used: 12.5, limit: 50, resetsAt: (now + 9 * DAY) / 1000 } }, { spend: { used: 40, limit: 50, resetsAt: (now - DAY) / 1000 } }, { fetchedAt: now - DAY, spend: { used: 3, limit: null, currency: 'EUR', resetsAt: 0 } }, { fetchedAt: day(20), spend: { used: 7, limit: null, resetsAt: 0 } }, { fetchedAt: now - DAY, spend: { used: 7, limit: null, resetsAt: 0 } }, { spend: { used: 0, limit: 50 } }, null];
  ok(J(spends.map((u) => M.spendNow(u, now, M.monthFrom(state({}))))) === J([{ used: 12.5, limit: 50 }, null, null, null, { used: 7, limit: null }, null, null]), 'what an account spent past its plan, as stated, for a month that still runs: not last month\'s, not one read before the first of this month, no other currency as dollars', [M.monthFrom(state({})), spends.map((u) => M.spendNow(u, now))]);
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
  const dom = installPageDom(), C2 = await at('src/lib/program-cards.js'), A = { sub: { type: 'subscription' }, k1: { type: 'api', name: '<img src=x onerror=1>' }, pool: { type: 'pooled', pooled: true }, far: { type: 'api' } };
  const accounts = Object.entries(A).map(([id, a]) => ({ id, name: id, ...a })), html = (id, more = {}) => C2.rowHtml({ id, icon: '', name: (A[id] || {}).name || id, ...more });
  const page = dom.el(`<div><div class="acct-strip"></div><div class="prog-card" data-program="claude"><div class="prog-head"></div><div class="acct-list">${html('sub')}${html('k1')}${html('pool', { data: ' data-pooled="1"' })}${html('__global__', { data: ' data-machine=""' })}${html('x', { cls: 'acct-provider-row', data: ' data-provider="pv-1"', cell: '<button data-shared-on="claude" data-shared-of="pv-1" data-words="Claude Code"></button>' }).replace('data-id="x"', '')}</div></div></div>`); dom.document.body.append(page);
  const box = page.querySelector('.acct-strip'), rows = page.querySelectorAll('.acct-key-row'), lines = [{ id: 'sub', state: 'ok' }, { id: 's2', state: 'full' }, { id: 's3', state: 'signin' }], app = { _accounts: { accounts } }, paid = () => rows.map((x) => x.querySelector('.acct-paid').textContent.replace(/\s+/g, ' ')), at_ = (more = {}, Mod = V) => Mod.drawMoney(box, app, { now, rows, lines, ...more });
  at_(); ok(paid().every((x) => x === '') && /^\d of 3 subscriptions can be used/.test(box.querySelector('.fig').textContent) && !!box.querySelector('.figs-door') && !box.querySelector('[data-need]'), 'nothing asked: no figure; the strip says how many subscriptions can be used, with the door to the Usage window', box.textContent);
  at_({ asks: 2, out: 2 }); ok(box.querySelector('[data-need]')?.tagName === 'BUTTON' && box.querySelector('[data-need]').title.includes('a press goes from one to the next of the 2 that cannot'), 'where some cannot, its words are the press that goes to them', box.innerHTML.slice(0, 300));
  const LEDGER = { today: answer([row('sub', 1), row('k1', 1.3), row('__global__', 4), row('pv-1', 0.18)], { pool: [row('pool', 5)] }), week: answer([row('sub', 10), row('k1', 14.7), row('__global__', 40), row('pv-1', 1.92)], { pool: [row('pool', 50)] }) };
  app._acctMoney = { at: now, busy: null, st: state(LEDGER) }; at_();
  const dollars = (Mod) => { at_({}, Mod); return rows.map((x) => /\$/.test(x.textContent + x.innerHTML)); };
  ok(J(paid()) === J(['', '$14.707 days$1.30Today', '', '', '$1.927 days$0.18Today']) && J(dollars(V)) === J([false, true, false, false, true]) && !box.innerHTML.includes('$') && !page.querySelector('.prog-head').textContent.includes('$'), 'the two keys have what they were billed, each sum with its word; no dollar stands at a subscription, a pool, the computer\'s own sign-in, a program or over the cards, though the ledger counted for each of them', paid());
  const Each = await copy(VIEW, anchored(viewSrc, "a && a.type === 'api' && !a.pooled ? a.id : null", 'a ? a.id : null', 'for each row'), 'for-each-row'); ok(dollars(Each)[0] === true, 'RED (for each row that the ledger counted): a subscription has dollars that nobody paid', paid()); at_();
  ok(rows[1].querySelector('.acct-key-name').title.includes('Last 7 days: $14.70') && rows[0].querySelector('.acct-key-name').title === 'sub' && !/<img/.test(page.innerHTML) && page.innerHTML.includes('&lt;img'), 'a key\'s name tells its figures too, and is never markup', rows[1].querySelector('.acct-key-name').title);
  { const late = now + 12 * 3600e3, date = PT.dateOf(S.today.from, { words: true, now: late }); at_({ now: late }); ok(paid()[1].includes(date) && !paid()[1].includes('Today'), 'over midnight the day has its date', paid()); }
  app._acctMoney.st = { at: now, clock: null, got: {}, whole: false, loading: null, failed: 'no answer' }; at_(); ok(paid().every((x) => x === ''), 'not readable: no old figure stays under a name', paid());
  // what an account spends past its plan: a word on its row, and no dollar; the sum of this month in the menu, no older one
  const coin = (spend) => { const x = rows[0]; x.__facts = { a: accounts[0], snap: () => ({ u: { fetchedAt: now, spend } }) }; x.querySelector('.acct-words').innerHTML = '<span class="acct-credits-slot"><span class="credits-chip" data-credits="inUse"></span></span>'; C2.drawProgramFacts({ _accounts: { accounts } }, { unread: () => false, held: () => null, now, root: page }); const f = (x.__flags || []).find((y) => y.f === 'coin') || {}; return [x.querySelector('.acct-signs')?.innerHTML || '', f.h || '']; };
  const running = coin({ used: 12.5, limit: 50, resetsAt: (now + 9 * DAY) / 1000 }), over = coin({ used: 40, limit: 50, resetsAt: (now - DAY) / 1000 }); ok(/paying/.test(running[0]) && !running[0].includes('$') && running[1].includes('$12.50 / $50.00') && /paying/.test(over[0]) && !over[1].includes('$'), 'an account that is billed past its plan says so in a word, without a dollar; the menu has the sum while that month runs, and none of a month that is over', [running, over]);
  // ONE MACHINE, and which program: the two spans once more, only what ran there
  const ask1 = async (machine, says, Mod = V) => {
    const a1 = { _accounts: { accounts }, _acctMoney: { at: now, busy: null, st: state(LEDGER) } }, asked = [], cell = (kv) => Object.entries(kv).map(([p, cells]) => ({ key: p, cells: Object.fromEntries(Object.entries(cells).map(([k, usd]) => [k, row(k, usd)])) })), span = (kv) => answer([], { also: { pivots: { 'backend:account': cell(kv) } } });
    Mod.askSplit(a1, { machine, ask: async (u) => { asked.push(u); return says ? says(u) : { clock: CLOCK, spans: [span({ claude: { k1: 1, sub: 3 }, codex: { 'pv-1': 2 } }), span({ claude: { k1: 5, sub: 30, 'pv-1': 1.5 }, codex: { k1: 2, 'pv-1': 7 } })].map((x, i) => ({ ...S[KEYS[i]], ...x })) }; } });
    await new Promise((x) => setTimeout(x, 5)); Mod.drawMoney(box, a1, { now, rows, lines, machine }); return { asked, paid: paid(), shared: rows[4].querySelector('[data-shared-on]').title };
  };
  const one = await ask1('host-1'); ok(J(one.asked) === J(['/api/usage-stats/spans?names=today,week&host=host-1&split=1&early=1']) && J(one.paid) === J(['', '$7.007 days$1.00Today', '', '', '$8.507 days$2.00Today']) && one.shared === 'Claude Code · 7 days $1.50', 'a machine chosen: what the keys were billed there, by all programs; the icon of a program that shares a key says its own part', one);
  const whole = await ask1(null); ok(J(whole.asked) === J(['/api/usage-stats/spans?names=today,week&split=1&early=1']) && J(whole.paid) === J(['', '$14.707 days$1.30Today', '', '', '$1.927 days$0.18Today']), 'all machines: no machine in the address, and the whole of each key', whole);
  const none = await ask1('host-1', async () => { throw new Error('gone'); }); ok(none.paid.every((x) => x === ''), 'no answer: no figure, and none of another machine in its place', none.paid);
  // …whole, as the figures of all machines are: what the hub held first, then once more; and by what that answer says of itself, not by what the one of all machines does
  const part = (usd, o = {}) => ({ clock: CLOCK, spans: [0, 1].map((i) => ({ ...S[KEYS[i]], ...answer([], { ...o, also: { ...(o.also || {}), pivots: { 'backend:account': [{ key: 'claude', cells: { k1: row('k1', usd) } }] } } }) })) }), flat = (x) => { const [a] = x.spans; for (const k of ['early', 'partial', 'walk', 'prices', 'ingestWaiting', 'ingestPaused']) if (a[k] !== undefined) x[k] = a[k]; return x; };
  const twice = (Mod) => ask1('host-1', async (u) => flat(u.includes('early=1') ? part(1, lacks) : part(7)), Mod), full = await twice(V), Once = await copy(VIEW, anchored(viewSrc, 'if (!a || !lackOf(a)) return;', 'return;', 'the first look for the whole'), 'split-once'), half = await twice(Once);
  ok(full.asked.length === 2 && !full.asked[1].includes('early') && full.paid[1].startsWith('$7.00') && half.paid[1].startsWith('$1.00'), 'an answer of one machine that left something out is asked for once more, and whole. RED (the first look for the whole): half of it stands there for good', { full, half });
  const blind = (Mod) => ask1('host-1', async () => flat(part(7, { also: { prices: { held: true } } })), Mod), word = await blind(V), Other = await copy(VIEW, anchored(viewSrc, "machine === null ? st : { ...st, clock: d.clock || st.clock, got: d.got || st.got }", 'st', 'judged by the other answer'), 'split-state'), sure = await blind(Other);
  ok(word.paid[1].startsWith('cost unknown') && sure.paid[1].startsWith('$7.00'), 'its prices could not be read: the word, though the answer of all machines had them. RED (judged by that one): a sum that nobody knows', { word, sure });
  const all = [...new Set([...`${src}\n${viewSrc}`.matchAll(/\bt\('((?:[^'\\]|\\.)+)'/g)].map((m) => m[1]))], zh = (await at('src/lib/i18n-zh.js')).default, ja = (await at('src/lib/i18n-ja.js')).default;
  ok(all.length > 15 && all.every((k) => zh[k] && ja[k]), 'each of its words stands in the three languages', all.filter((k) => !zh[k] || !ja[k])); dom.restore();
}
report();
