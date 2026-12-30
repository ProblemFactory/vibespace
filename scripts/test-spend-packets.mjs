#!/usr/bin/env node
// ROW B-8c64 (主开发 r19433, r19435, r19436, r19508): WHO OF THOSE THAT WAIT FOR A FULL LIMIT GOES, AND WHEN. src/spend-packets.js (PURE) by a clock of the suite's own: a share, a loan, an order;
// ten hours of a full day with twenty conversations, busy ones among them; what a day holds; what may be owed at once. What the hub does with it: test-urgent-and-packets.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), at = (rel) => require(path.join(REPO, rel));
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError('ok(): the condition must be a boolean'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + '\n      ' + JSON.stringify(e === undefined ? null : e).slice(0, 1400)); } };
const MIN = 60 * 1000, HOUR = 60 * MIN, DAY = 24 * HOUR, A = at('src/spend-authorizer.js'), P = at('src/spend-packets.js');
const M = mutantCopies('spend-packets', REPO), RULE = fs.readFileSync(path.join(REPO, 'src/spend-packets.js'), 'utf8'), copy = (from, to, why) => require(M.write('src/spend-packets.js', anchored(RULE, from, to, why), why.replace(/\W+/g, '-')));
const DAY0 = Date.UTC(2026, 11, 29), T = DAY0 + 6 * HOUR + 9 * MIN, clock = (h, m) => DAY0 + h * HOUR + m * MIN;
const LIMITS = { perIdentityHour: 200, perIdentityDay: 2000, perInstanceDay: 10000 }, KEY = 'acct-1', WHO = { key: KEY, name: 'Work' };
/** a day of turns: [[print, n]…], the first of them free again at `first`, then one every `step` */
function used(rows, { first, step = 43 * 1000 }) {
  const all = rows.flatMap(([c, n]) => Array(n).fill(c)), order = all.map((c, i) => [c, (i * 7919) % all.length]).sort((a, b) => a[1] - b[1]).map(([c]) => c);
  const list = order.map((c, i) => ({ at: Math.min(first - DAY + i * step, T - HOUR - 1000), reason: 'peer-message', ...(c ? { c } : {}) }));
  return { v: 1, identities: { [KEY]: list }, instance: list.slice(), notices: {}, attended: [] };
}

console.log('§1 the rule: a share, a loan, an order');
{
  const plan = (state, waiting, now = T, limits = LIMITS) => P.planOf({ state, waiting: waiting.map((w) => ({ key: KEY, cid: w.conv, ...w })), limits, now });
  const full = used([['busy', 1950], ['calm', 30], ['third', 20]], { first: clock(8, 0) });
  const [a] = plan(full, [{ conv: 'calm', since: T }]), [b] = plan(full, [{ conv: 'calm', since: T }], T + 5 * MIN), LATE = clock(7, 30), [c] = plan(full, [{ conv: 'busy', since: LATE }], LATE + 5 * MIN), [c1] = plan(full, [{ conv: 'busy', since: T }], T + 5 * MIN);
  ok(a.go === false && a.why === 'day-cap' && a.borrows === true && a.at === T + 5 * MIN && b.go === true && b.loan === true && c.go === false && c.borrows === false && c.place === 1 && c.at === clock(8, 0) && c1.at === T + HOUR, 'a full day: whoever used 30 of a share of 666 is lent a place five minutes after its first notice was held; whoever used 1950 waits for the place that comes free, an hour at the longest', { a, b, c, c1 });
  const lent = A.noteUnattendedSpend(full, { identity: WHO, at: T + 5 * MIN, limits: LIMITS, reason: 'job-notification', print: 'calm', loan: true }).state, day = P.WINDOWS[1], win = P.windowOf(day, { state: lent, key: KEY, limits: LIMITS, now: T + 5 * MIN });
  const [d] = plan(lent, [{ conv: 'busy', since: LATE }], LATE + MIN), t8 = clock(8, 0) + 1, [e] = plan(lent, [{ conv: 'busy', since: LATE }], t8), [f] = plan(lent, [{ conv: 'busy', since: LATE }], t8 + 43 * 1000);
  ok(win.used === 2001 && P.owedOf(win) === 1 && P.owedOf(P.windowOf(day, { state: lent, key: KEY, limits: LIMITS, now: t8 })) === 0 && d.go === false && d.at === clock(8, 0) + 43 * 1000 && e.go === false && f.go === true && f.loan === false, 'the loan is what the count is above the limit: the place that comes free at 08:00 pays it, and the busy one goes with the next', { used: win.used, owed: P.owedOf(win), d, e, f });
  const order = plan(full, [{ conv: 'busy', since: LATE }, { conv: 'third', since: T + 1 }, { conv: 'other', since: T + 2 }], clock(8, 0) + 1).map((x) => [x.conv, x.go, x.loan]);
  ok(order.map((x) => x[0]).join() === 'other,third,busy' && order[0][1] === true && order[1][1] === true && order[2][1] === false, 'whoever used least of the day is asked first', order);
  const small = { ...LIMITS, perIdentityHour: 3 }, hour = { v: 1, identities: { [KEY]: Array.from({ length: 3 }, (_, i) => ({ at: T - i * MIN, reason: 'peer-message', c: 'busy' })) }, instance: [], notices: {}, attended: [] };
  const many = Array.from({ length: 9 }, (_, i) => ({ conv: 'q' + i, since: T - 6 * MIN + i }));
  ok(plan(hour, many, T, small).every((x) => !x.go && x.why === 'hour-cap'), 'the shares together are the limit: nine that wait at a limit of three an hour have less than one turn each, and none is lent', plan(hour, many, T, small).slice(0, 2));
  const ask = (reason, limits, o = {}) => A.authorizeUnattendedSpend({ reason, identity: WHO, state: full, limits, now: T, ...o });
  const zero = { ...LIMITS, perIdentityDay: 0 }, go = () => ({ go: true, loan: true });
  ok(ask('urgent', LIMITS).ok === true && ask('job-notification', LIMITS).why === 'day-cap' && ask('urgent', zero).why === 'day-cap' && ask('job-notification', zero, { packet: go }).ok === false && ask('job-notification', LIMITS, { packet: go }).loan === true, 'an urgent one goes past a full limit and a packet that is lent a place too; a limit of 0 holds both', { u: ask('urgent', LIMITS), z: ask('urgent', zero).why });
  const held = { no: { credential: { serves: 'no', state: 'signed out' } }, control: { spendControl: { reached: 'yes' } }, paid: { overage: { inUse: 'yes' } }, payer: { payerUnknown: { cause: 'unread', pool: 'P' } }, pool: { poolWaits: true }, reading: { overage: { unread: true } }, settings: { ledger: { settingsUnread: true } } };
  const why = Object.fromEntries(Object.entries(held).map(([k, o]) => [k, ask('urgent', LIMITS, o).ok])), counts = ['lockUnwritable', 'lockUnreadable', 'held', 'unreadable'].map((k) => ask('urgent', LIMITS, { ledger: { [k]: true } }).ok).concat(ask('urgent', LIMITS, { ledger: { free: 0 } }).ok);
  ok(Object.values(why).every((x) => x === false) && counts.every((x) => x === true), 'what says who pays, or whether it bills, holds an urgent one as any; what only guards the count lets it pass', { why, counts });
  let s = full; for (let i = 0; i < 40; i++) s = A.tallyUrgent(s, { at: T + i * 1000, by: { cid: 'calm', from: 'job:jb-1', name: 'watch' } }); s = A.noteUnattendedSpend(s, { identity: WHO, at: T, limits: LIMITS, reason: 'urgent', by: { cid: 'calm', from: 'job:jb-1' } }).state;
  const uc = A.urgentCounts(s, 'calm', T + 40 * 1000);
  ok(uc.hour === 40 && uc.today === 40 && uc.turns === 1 && uc.most.name === 'watch' && s.urgent.length === 2 && s.identities[KEY].length === 2000 && A.urgentCounts(s, 'calm', T + 2 * DAY).today === 0, 'what is called urgent has a tally of its own, one row for a sender that runs wild, and no stamp in any limit', { uc, rows: s.urgent.length });
  const m = A.mergeBudget({ ...A.emptyBudget(), line: [{ cid: 'c', key: KEY, since: 50 }], urgentOff: { c: 1 } }, { ...A.emptyBudget(), line: [{ cid: 'c', key: KEY, since: 20 }] });
  ok(m.line.length === 1 && m.line[0].since === 20 && m.urgentOff.c === 1 && !('line' in A.pruneBudget(A.emptyBudget())), 'two records joined: whoever waits in both waits since the first', m);
}

console.log('§2 a full day, conversations that always have something waiting: every minute (or five) they are asked who goes');
const ids = Array.from({ length: 20 }, (_, i) => 'conv-' + i);
/** `rows` = [[print, turns used before]…], everybody of them waits always · `until` hours · → each one's instants, the most turns in any 24 hours, how far above the limit, the longest wait */
function days(Pk, rows, hours, step = MIN) {
  const limits = LIMITS;
  let state = used(rows, { first: T + 20 * 1000 }); const each = rows.map(([c]) => c), waits = new Map(each.map((c, i) => [c, T + i])), heard = new Map(each.map((c) => [c, []])), all = state.instance.map((t) => t.at); let longest = 0;
  for (let now = T; now < T + hours * HOUR; now += step) {
    for (const r of Pk.planOf({ state, waiting: [...waits].map(([c, since]) => ({ cid: c, conv: c, key: KEY, since })), limits, now })) if (r.go) {
      state = A.noteUnattendedSpend(state, { identity: WHO, at: now, limits, reason: 'job-notification', print: r.conv, loan: r.loan }).state;
      longest = Math.max(longest, now - waits.get(r.conv)); heard.get(r.conv).push(now); waits.set(r.conv, now + 1000); all.push(now);
    }
  }
  const end = T + hours * HOUR; for (const since of waits.values()) longest = Math.max(longest, end - since);
  all.sort((a, b) => a - b); let most = 0, from = 0; for (let i = 0; i < all.length; i++) { while (all[from] <= all[i] - DAY) from++; if (all[i] >= T) most = Math.max(most, i - from + 1); }
  return { heard, most, longest };
}
const paceIn = (heard, from, to) => [...heard.values()].map((l) => (to - from) / 60000 / Math.max(1, l.filter((t) => t >= from && t < to).length)), say = (x) => x.toFixed(1);
{
  const even = days(P, ids.map((c) => [c, 100]), 10), p = paceIn(even.heard, T + 2 * HOUR, T + 10 * HOUR), slow = Math.max(...p), fast = Math.min(...p), mid = p.reduce((a, b) => a + b, 0) / p.length;
  console.log(`    twenty alike: a turn each about every ${say(mid)} min (${say(fast)} to ${say(slow)}); the most turns in any 24 hours: ${even.most} at a limit of ${LIMITS.perIdentityDay}`);
  ok(slow <= 2 * fast && mid > 12 && mid < 18, 'twenty that always wait settle at about a quarter of an hour, evenly: none waits more than twice as long as another', { fast, slow, mid });
  const four = ids.map((c, i) => [c, i < 4 ? 260 : 60]), busy = days(P, four, 10), b = paceIn(busy.heard, T, T + 10 * HOUR);
  console.log(`    four of them had used 260 and sixteen 60: a turn about every ${say(b[0])} min for a busy one and ${say(b[10])} for another; the longest wait ${say(busy.longest / MIN)} min; the most in any 24 hours: ${busy.most}`);
  ok([...busy.heard.values()].every((l) => l.length > 0) && busy.longest <= HOUR + MIN, 'the four busy ones hear within the hour, all ten hours long', { longest: busy.longest / MIN, n: [...busy.heard.values()].map((l) => l.length) });
  const silent = days(copy('Math.max(LONGEST_MS, 2 * paceOf({ cap: win.cap, waiting: win.n, ms: win.ms }))', 'Infinity', 'nobody is lent past its share'), four, 10, 5 * MIN);
  ok([...silent.heard.values()].slice(0, 4).every((l) => l.length === 0), 'RED (whoever used its share is lent nothing): the four hear nothing for ten hours', [...silent.heard.values()].map((l) => l.length));
  const worst = days(P, ids.map((c, i) => [c, i ? 2 + (i % 3) : 1950]), 24, 5 * MIN);
  console.log(`    one that had used 1950 beside nineteen quiet ones: the most in any 24 hours: ${worst.most}; the longest wait ${say(worst.longest / MIN)} min`);
  ok(worst.most <= 2 * LIMITS.perIdentityDay && worst.longest <= HOUR + 5 * MIN, 'the most that a day can hold is twice its limit', worst.most);
  ok(P.paceOf({ cap: 2000, waiting: 7 }) === 5.04 * MIN && P.paceOf({ cap: 2000, waiting: 20 }) === 14.4 * MIN && P.paceOf({ cap: 2000, waiting: 3 }) === 5 * MIN, 'up to seven that always wait keep the five minutes; twenty come to a quarter of an hour', [P.paceOf({ cap: 2000, waiting: 7 }), P.paceOf({ cap: 2000, waiting: 20 })]);
}

console.log('§3 what may be owed at once is the limit itself');
{
  /** a small limit: every six minutes a new conversation comes, has something waiting for two hours and goes · a person lowers the limit at hour 5 and raises it at hour 9 */
  function comeAndGo(Pk, hours = 16) {
    let state = used([['first', 100]], { first: T + HOUR, step: 10 * MIN }), n = 0; const waits = new Map(), gone = new Map(), over = []; let peak = 0, lowPeak = 0;
    for (let now = T; now < T + hours * HOUR; now += MIN) {
      const h = (now - T) / HOUR, cap = h >= 5 && h < 9 ? 60 : 100, limits = { perIdentityHour: 200, perIdentityDay: cap, perInstanceDay: 10000 };
      if ((now - T) % (6 * MIN) === 0) { const c = 'c' + n++; waits.set(c, now); gone.set(c, now + 2 * HOUR); } for (const [c, end] of [...gone]) if (now >= end) { gone.delete(c); waits.delete(c); }
      for (const r of Pk.planOf({ state, waiting: [...waits].map(([c, since]) => ({ cid: c, conv: c, key: KEY, since })), limits, now })) if (r.go) {
        state = A.noteUnattendedSpend(state, { identity: WHO, at: now, limits, reason: 'peer-message', print: r.conv, loan: r.loan }).state; waits.set(r.conv, now + 1000);
        const win = P.windowOf(P.WINDOWS[1], { state, key: KEY, limits, now }); if (r.loan && win.used > 2 * cap) over.push([h.toFixed(2), win.used, cap]);
      }
      const win = P.windowOf(P.WINDOWS[1], { state, key: KEY, limits, now }), owed = win.used - cap; if (cap === 100) peak = Math.max(peak, owed); else lowPeak = Math.max(lowPeak, owed);
    }
    return { over, peak, lowPeak, n };
  }
  const x = comeAndGo(P), y = comeAndGo(copy('mayOwe = (win) => over(win) < 0,', 'mayOwe = () => true,', 'the debt has no end'));
  console.log(`    ${x.n} conversations come and go at a limit of 100: owed at once, the most ${x.peak}; at a lowered limit of 60 it began with ${x.lowPeak}`);
  ok(x.over.length === 0 && x.peak === 100, 'what is owed comes to the limit and never passes it, whoever comes and goes; at a lowered limit nothing is lent before the count is below twice the new one', { over: x.over.slice(0, 5), peak: x.peak });
  ok(y.over.length > 0 && y.peak > 100, 'RED (nothing holds the debt): it passes the limit', { peak: y.peak, n: y.over.length });
  const twice = used([['a', 60], ['b', 60]], { first: clock(8, 0) }), [w] = P.planOf({ state: twice, waiting: [{ cid: 'q', conv: 'q', key: KEY, since: T - HOUR }], limits: { ...LIMITS, perIdentityDay: 60 }, now: T });
  ok(w.go === false && w.at === clock(8, 0), 'at twice the limit even a quiet one waits, and is told when the count goes below it', w);
  // the ledger keeps so many stamps and no more: at an instance's limit of 10000 twice of it could never be seen, and a debt that falls out would be forgiven, not paid
  const many = (n) => ({ v: 1, identities: { [KEY]: [] }, instance: Array.from({ length: n }, (_, i) => ({ at: T - DAY + HOUR + i * 1000, reason: 'peer-message', c: 'busy' + (i % 9) })), notices: {}, attended: [] }), inst = (Pk, n) => Pk.planOf({ state: many(n), waiting: [{ cid: 'q', conv: 'q', key: KEY, since: T - 10 * MIN }], limits: LIMITS, now: T })[0];
  const below = inst(P, A.MOST_STAMPS - 1), at1 = inst(P, A.MOST_STAMPS), endless = inst(copy('Math.min(2 * win.cap, A.MOST_STAMPS)', '2 * win.cap', 'a debt that nobody can count'), A.MOST_STAMPS);
  ok(A.MOST_STAMPS > LIMITS.perInstanceDay && below.go === true && below.loan === true && at1.go === false && at1.at > T && endless.go === true, 'the last place is lent where the ledger can still count it, and none behind it; RED (up to twice the limit, whatever is kept): it lends on for ever', { most: A.MOST_STAMPS, below, at1, endless });
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
