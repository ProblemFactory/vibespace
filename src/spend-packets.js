'use strict';
// WHAT BECOMES OF A CONVERSATION'S NOTICES WHILE A LIMIT FOR TURNS NOBODY TYPED IS FULL (row B-8c64, the owner 2026-12-29; 主开发 r19433, r19435,
// r19436). PURE: src/server/spend-guard.js keeps who waits and asks here.
//
// THE INCIDENT. An alarm of 06:09 was heard at 08:01: other conversations had used the account's 2000 turns of the day, each notice was refused, and
// nothing brought it when room came. Now a full limit is no wall but a pace:
//   - WHAT WAITS GOES TOGETHER. Everything that would have woken one conversation goes as ONE turn, a packet.
//   - A QUIET CONVERSATION BORROWS. One that has used less than its share (the limit divided by those that used it or wait in the window) goes five
//     minutes after its first notice was held, though the limit is full: it takes a place that comes free later.
//   - THE LOAN NEEDS NO BOOK OF ITS OWN: the packet is counted like any turn, so the count stands above the limit until as many places came free, and
//     until then no turn starts on a place of its own. What is owed is what the count is above the limit; a stamp says that it was lent (`loan`).
//   - WHOEVER USED ITS SHARE WAITS for a place that has really come free, and of those that wait the one that used least goes first: those that use most pay
//     for the loan.
//   - NOBODY WAITS LONGER THAN AN HOUR, or than twice the pace of the moment where that is longer: then a place is lent to it too. Without that the busiest go
//     silent while quiet ones borrow (of twenty that always have something waiting, four that had used 260 of 2000 heard nothing for ten hours). It costs at
//     most half of the places that come free.
//   - WHAT MAY BE OWED AT ONCE IS THE LIMIT ITSELF (主开发 r19508): a packet takes its place from the next window, and more than that one holds cannot be taken
//     from it. So a window holds at most twice its limit, once, and the hours behind it pay it back. Held here by that name (`mayOwe`) and not by the sum of
//     the shares, for conversations come and go. Where a person lowers the limit, nothing more is lent until the count is below twice the new one. And no more is lent
//     than the ledger's kept stamps can count (A.MOST_STAMPS): at an instance's limit of 10000 twice of it could not be seen, and a debt that falls out is forgiven, not paid.
// A limit of 0 is a door that a person shut: it lends nothing. What an urgent notice starts is neither counted nor owed (its row in SPEND_REASONS).
const crypto = require('crypto');
const A = require('./spend-authorizer.js');

/** how long a conversation's first held notice waits before a packet is lent to it */
const PACKET_MS = 5 * 60 * 1000;
/** …and how long one that has used its share waits for a place that is really free */
const LONGEST_MS = 60 * 60 * 1000;
/** the turns that go in packets: what a job says to its conversation, what an agent writes to another, and what waited of both */
const PACKET_REASONS = Object.freeze(['job-notification', 'peer-message', 'stash-retry', 'stash-reachable']);
const goesInPackets = (reason) => PACKET_REASONS.includes(String(reason || ''));
/** …and what stands in the same line for a turn of its own, for it was promised to a conversation: a continue after a limit, the pool's restart. They keep no words; whoever asks for them
 *  asks again by a clock of its own, so a place that is said is taken at its next ask */
const CLOCK_REASONS = Object.freeze(['auto-resume', 'pool-restart']);
const asksByClock = (reason) => CLOCK_REASONS.includes(String(reason || '')), standsInLine = (reason) => goesInPackets(reason) || asksByClock(reason);
/** a conversation in a stamp: six letters of a digest, never its id. Two that share them share their count for a day */
const printOf = (cid) => (cid ? crypto.createHash('sha256').update(String(cid)).digest('hex').slice(0, 6) : null);

/** the three limits, as src/spend-authorizer.js names them */
const WINDOWS = Object.freeze([
  Object.freeze({ scope: 'hour', why: 'hour-cap', field: 'perIdentityHour', ms: A.HOUR_MS }),
  Object.freeze({ scope: 'day', why: 'day-cap', field: 'perIdentityDay', ms: A.DAY_MS }),
  Object.freeze({ scope: 'instance', why: 'instance-cap', field: 'perInstanceDay', ms: A.DAY_MS }),
]);

/** ONE WINDOW AS IT STANDS → { cap, used, free (below 0: owed), by: print → turns, frees: when each of its places comes free, soonest first } */
function windowOf(w, { state, key, limits, pending, now }) {
  const all = w.scope === 'instance', { list, left } = A.stampsIn(state, all ? null : key, w.ms, now), by = new Map();
  const held = (Array.isArray(pending) ? pending : []).filter((p) => p && !p.free && now - (Number(p.at) || 0) < A.RESERVE_TTL_MS && (all || p.key === key));
  for (const t of [...list, ...held]) { const c = t && t.c; if (c) by.set(c, (by.get(c) || 0) + 1); }
  const cap = Number(limits[w.field]) || 0, used = list.length + held.length + left.reduce((n, x) => n + x.n, 0);
  const frees = () => [...list.filter((t) => !A.waitingStamp(t)).map((t) => A.countAt(t, now) + w.ms), ...left.flatMap((x) => Array(x.n).fill(x.at + w.ms))].sort((a, b) => a - b);
  return { ...w, cap, used, free: cap - used, by, frees, loans: list.filter((t) => t && t.loan).length };
}
/** what one window owes now: the places that were lent and are not free again */
const owedOf = (win) => Math.max(0, Math.min(win.loans, win.used - win.cap));

/** WHO OF THOSE THAT WAIT GOES NOW, and about when the others do.
 *  `waiting` = [{ cid, conv: its print, key: the account it bills, since }] → the same rows, each with `go`, `loan` (it goes on a place that is lent), and for one that
 *  stays: `why` (the limit that holds it), `at` (about when it goes; null: not known), `borrows` (at `at` a place is lent to it), `place` and `of` (its turn among those
 *  that wait for a place that comes free). In the order in which they are asked: whoever used least of the day's turns first */
function planOf({ state, waiting = [], limits, pending = [], now = Date.now() }) {
  const wins = new Map(), at = (w, key) => { const k = w.scope === 'instance' ? w.scope : `${w.scope}|${key}`; if (!wins.has(k)) wins.set(k, { ...windowOf(w, { state, key, limits, pending, now }), sharers: new Set(), n: 0, queue: [] }); return wins.get(k); };
  const rows = waiting.map((x) => ({ ...x, since: Math.min(Number(x.since) || now, now), wins: WINDOWS.map((w) => at(w, x.key)) }));   // (a clock that was put back: nobody waits longer for it)
  for (const x of rows) for (const win of x.wins) { win.sharers.add(x.conv); win.n++; }
  for (const win of wins.values()) for (const c of win.by.keys()) win.sharers.add(c);
  const usedOf = (win, conv) => win.by.get(conv) || 0, dayOf = (x) => usedOf(x.wins[2], x.conv);
  rows.sort((a, b) => dayOf(a) - dayOf(b) || a.since - b.since);
  const borrows = (x, win) => win.cap > 0 && usedOf(win, x.conv) + 1 <= win.cap / win.sharers.size;   // the shares together are the limit, never more
  const patience = (x, win) => (win.cap > 0 ? (borrows(x, win) ? PACKET_MS : Math.max(LONGEST_MS, 2 * paceOf({ cap: win.cap, waiting: win.n, ms: win.ms }))) : Infinity);
  const most = (win) => Math.min(2 * win.cap, A.MOST_STAMPS), over = (win) => win.cap - win.free - most(win), mayOwe = (win) => over(win) < 0, lends = (x, win) => mayOwe(win) && now >= x.since + patience(x, win);   // (`free` goes down with each that goes)
  const out = rows.map((x) => {
    const full = x.wins.filter((win) => win.free <= 0), stay = full.filter((win) => !lends(x, win));
    if (!stay.length) { for (const win of x.wins) { win.free--; win.by.set(x.conv, usedOf(win, x.conv) + 1); } return { x, go: true, loan: full.length > 0 }; }
    return { x, stay };
  });
  // …behind those that go: when the others may. A place that comes free pays what is owed first
  for (const r of out) if (r.stay) {
    let when = 0, why = null, lent = true, place = 0;
    for (const win of r.stay) {
      const mine = borrows(r.x, win), n = mine ? 0 : win.queue.push(r.x), frees = (win.sorted = win.sorted || win.frees());
      const real = frees[Math.max(0, n || 1) - 1 - Math.min(0, win.free)], opens = mayOwe(win) ? 0 : frees[over(win)], lent1 = Math.max(r.x.since + patience(r.x, win), opens === undefined ? Infinity : opens), t = Math.min(lent1, real === undefined ? Infinity : real);
      if (!why || t > when) { when = t; why = win.why; }
      if (!mine) { lent = false; place = Math.max(place, n); }
    }
    Object.assign(r, { why, at: Number.isFinite(when) ? Math.max(when, now) : null, borrows: lent, place, stands: r.stay.filter((w) => !borrows(r.x, w)) });
  }
  return out.map(({ x, go, loan, why, at: t, borrows: b, place, stands }) => {
    const { wins: _w, ...row } = x;
    return go ? { ...row, go: true, loan } : { ...row, go: false, why, at: t, borrows: b, ...(b ? {} : { place, of: Math.max(...stands.map((w) => w.queue.length)) }) };
  });
}
/** about how often a conversation that always has something waiting is heard while a limit is full: the places that come free, shared by those that wait,
 *  never sooner than a packet → milliseconds | null (nobody waits) */
function paceOf({ cap, waiting, ms = A.DAY_MS }) { return cap > 0 && waiting > 0 ? Math.max(PACKET_MS, Math.round((waiting * ms) / cap)) : null; }

/** the sentence at the end of a frame that waited (an agent reads it) — how long the oldest of it waited, and the word for what cannot. '' under a minute */
function waitedTail(since, now = Date.now()) {
  const min = Math.round((now - Number(since || now)) / 60000); if (!(min >= 1)) return '';
  const h = Math.floor(min / 60), m = min % 60;
  return `\n\n(This waited ${h ? `${h} h ` : ''}${h && !m ? '' : `${m} min`}: the limit for turns nobody typed was used up. What cannot wait: --urgent)`.replace(' :', ':');
}

module.exports = { waitedTail, PACKET_MS, LONGEST_MS, PACKET_REASONS, goesInPackets, CLOCK_REASONS, asksByClock, standsInLine, printOf, WINDOWS, windowOf, owedOf, planOf, paceOf };
