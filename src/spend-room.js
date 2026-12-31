'use strict';
/**
 * WHAT ROOM IS LEFT IN THE ACCOUNTS A TEAM RUNS ON, AND HOW LONG IT LASTS (the owner's word of 2026-12-31 on spending; the design of it, section 2). PURE: it is handed the readings that the hub keeps, and says two numbers a day.
 * Who gathers them is src/server/spend-room-read.js; the words are the command's (data/bin/vibespace-team room). (src/team-room.js is another thing: the room in which a team talks.)
 *
 *   POINTS are percent of a week. One account's are what the maker says. In a pool they count by the account's SIZE, the list dollars a full week of it holds.
 *   USED A DAY = the points of the last 24 hours, their busiest hour left out: one wild hour is no pace.
 *     Read off the week's own figure, its rise from then to now, and never summed over the pairs that the estimator learns from (src/usage-estimator.js extractPairs): that one leaves a pair out where its two readings came by two
 *     roads or little was booked here beside it. A rate can do without them; a sum cannot, and what is used elsewhere is the very thing they hold.
 *   WOULD LAST A DAY = the most that carries past each coming reset, the weeks that begin anew counted.
 *   TIGHT: used is over 1.25 times what would last, on two readings; under 15 points left, over it at all. It ends at 0.9 times, and with a new week. NOT KNOWN begins no tight and ends none.
 *     The band is worked out anew from the readings of the last seven days at each ask, half hour by half hour, so nothing of it is kept: «since» is when it would have been said.
 *   WHAT MUST GO is worked out from the whole day, its busiest hour in it: sized by the use a day without it, a lead takes two to five times as many steps and more accounts run empty (the same suite, ④). It is never less than what
 *     ends the tight, so an answer that says TIGHT always says how much.
 *   A STEP IS FELT AT ONCE: the part of whoever is stopped or put away leaves the use a day (`less`), or a lead that asks again would be told to cut the same amount once more.
 *   A READING THAT NAMES NO RESET is not one whose reset has passed (`standing`): the first says what is left and not until when; behind the second a new week began, of which nobody read anything, and no figure stands in for it.
 *   A MARK THAT VIBESPACE SET ITSELF at a refusal says 100 whatever was read before it, and the next reading may carry it on. So a figure at the limit tells that nothing is left, and never how it came there.
 *   IN A POOL ONLY WHAT A TURN CAN USE IS LEFT (`reach`): a turn stands against every week that binds its model, so an account whose own week of that model is gone has nothing left for it, however much of the plan's week stands there.
 *   ENOUGH is said of a row only where it is so of EVERY week that somebody who can go on draws on (`suffices`): one of them that is not known may be the one that is nearly gone, however wide the others are. A week that is hardly used is known enough
 *     where the most that «hardly» can be carries to its reset.
 * LABELS, once a team has them, come in at `shares`: a row there is a member; with labels it is a label, with its members' sums below it. A HOLD comes in at `less`: whoever is held is one more of those that use nothing now.
 */
const HOUR = 3600e3, DAY = 24 * HOUR, WEEK = 7 * DAY;
/** the grid on which a week's rise is kept, and how far back */
const STEP = 10 * 60e3, SPAN = 8 * DAY, CELLS = SPAN / STEP, A_DAY = DAY / STEP, AN_HOUR = HOUR / STEP, A_LOOK = HOUR / 2 / STEP;
/** the bands (the design's section 2; its replay is scripts/test-spend-room.mjs ④) */
const RULE = Object.freeze({ over: 1.25, low: 15, clear: 0.9, least: 3, stale: 12 * HOUR, young: DAY });
/** a size is learned once this many points of the account's own readings stand behind it */
const LEARNED_POINTS = 10;
const AT_LIMIT = 99.5;
/** the plan's own week among the lanes; a model's is `scoped:<its name>`, as the past readings name it */
const PLAN = 'plan';
const laneOf = (name) => `scoped:${String(name || '').trim().toLowerCase()}`;
/** two resets that are one: the panel prints it to the minute, a stream to the second, and a week is a hundred times longer than this */
const SAME_RESET = HOUR;
/** the same figure told by two roads may differ by the rounding of one */
const ROUNDING = 1;

const num = (v) => { const n = v === null || v === undefined || v === '' ? NaN : Number(v); return Number.isFinite(n) ? n : null; };
const points = (u) => { const n = num(u); return n === null || n < 0 ? null : Math.min(100, n > 1.5 ? n : n * 100); };

/** the past readings of one lane, out of an account's kept lines → [{ at, used, reset }], the oldest first; windows without a reset left out */
function readingsOf(lines, lane) {
  const out = new Map();
  for (const l of lines || []) {
    if (!l || !l.buckets) continue;
    const b = lane === PLAN ? l.buckets.sevenDay : (l.buckets.scopedWeekly || []).find((s) => s && laneOf(s.name) === lane); if (!b) continue;
    const used = points(b.u), reset = num(b.resetsAt), at = (lane !== PLAN && num(b.asOf)) || num(l.fetchedAt); if (used === null || !(reset > 0) || !(at > 0)) continue;
    out.set(at, { at, used, reset: reset * 1000 });
  }
  return [...out.values()].sort((a, b) => a.at - b.at);
}

/** THE LONGEST RUN OF ONE WEEK'S READINGS THAT NEVER FALLS, with the one that stands now at its end → [{ used, first, last }]. What is used in a week never falls: what stands outside that run was an old figure told again, or another account's */
function rising(rs) {
  const runs = [];
  for (const r of rs) { const k = Math.round(r.used), l = runs[runs.length - 1]; if (l && l.k === k) { l.last = r.at; l.n++; l.used = Math.max(l.used, r.used); } else runs.push({ k, used: r.used, first: r.at, last: r.at, n: 1 }); }
  const best = [], from = [];
  for (let j = 0; j < runs.length; j++) { best[j] = 0; from[j] = -1; for (let i = j - 1; i >= 0 && i >= j - 400; i--) if (best[i] > best[j] && runs[i].k <= runs[j].k + ROUNDING) { best[j] = best[i]; from[j] = i; } best[j] += runs[j].n; }
  const out = []; for (let j = runs.length - 1; j >= 0; j = from[j]) out.unshift(runs[j]);
  return out;
}

/** ONE WEEK'S RISE → [[at, points], …]. Between two figures the use is spread over the time in which it can have come: the first point of it since the figure before was first read, the rest since it was last read */
function knotsOf(runs, start) {
  const out = [[start, 0]]; let had = { used: 0, first: start, last: start };
  for (const r of runs) {
    if (r.used <= had.used) { had = { ...had, last: Math.max(had.last, r.last) }; continue; }
    const rise = r.used - had.used, at = Math.max(r.first, had.first + 1); if (had.last > had.first && had.last < at) out.push([had.last, had.used + (Math.min(ROUNDING, rise) * (had.last - had.first)) / (at - had.first)]);
    out.push([at, r.used]); had = { used: r.used, first: at, last: Math.max(at, r.last) };
  }
  return out;
}

/** WHAT STANDS OF ONE WEEK OF ONE ACCOUNT NOW → { at, used, left, reset: null where it is not known, of: when the week that was read ends (0: not known), why?: what is not known of it, had?: what was left before a new week that nobody read } | null: it was
 *  never read. A reading may name no reset (the usage panel does not always print one): the last one that was read stands in for it, where that is ahead of this reading and the figure has not fallen since */
function standing({ stands: s, readings }, now) {
  if (!s || num(s.used) === null || !(s.at > 0)) return null; let of = s.reset > 0 ? s.reset : 0;
  if (!of) { const l = (readings || []).filter((r) => r.at <= s.at).pop(); if (l && l.reset > s.at && l.used <= s.used + ROUNDING) of = l.reset; }
  if (of && of <= now) return { at: s.at, used: 0, left: 100, reset: null, of, had: 100 - s.used, why: 'since_reset' };
  return { at: s.at, used: s.used, left: 100 - s.used, reset: of || null, of, ...(!of && s.used > 0 ? { why: 'no_reset' } : {}) };
}

/**
 * ONE ACCOUNT'S LANE OVER THE LAST EIGHT DAYS, on a grid of ten minutes that ends now.
 * @param {{at,used,reset}[]} readings   readingsOf
 * @param {{at,used,reset,length?}|null} stands   what stands now: its time, its points, when its week ends (ms)
 * @returns {{ sum: Float64Array, left: Float64Array, reset: Float64Array, read: Float64Array, begun: Float64Array, first: number|null }}   per cell: the points used since the grid began, what was left (NaN: not known), when that week ends, when it was read last,
 *   when it began; `first`: the oldest reading
 */
function curveOf(readings, stands, now) {
  const n = CELLS + 1, t0 = now - SPAN, sum = new Float64Array(n), left = new Float64Array(n).fill(NaN), reset = new Float64Array(n), read = new Float64Array(n), begun = new Float64Array(n);
  const came = (readings || []).filter((r) => r.at <= now), all = came.filter((r) => r.used < AT_LIMIT), length = (stands && stands.length) || WEEK, weeks = []; if (stands && stands.used >= AT_LIMIT) { came.push(stands); stands = null; } if (stands && stands.reset > 0 && stands.at <= now && !(all.length && all[all.length - 1].at >= stands.at && Math.abs(all[all.length - 1].used - stands.used) < 0.01)) all.push({ at: stands.at, used: stands.used, reset: stands.reset });
  all.sort((a, b) => a.at - b.at);
  // THE WEEKS, the newest first: the one that stands, then before its beginning the one that most readings of the time name. A reading that names another week in the same time is not this account's, or an old one
  let end = Infinity, name = stands && stands.reset > 0 ? stands.reset : all.length ? all[all.length - 1].reset : 0;
  while (name && weeks.length < 4) {
    const start = name - length, mine = all.filter((r) => r.at < end && r.at >= start - SAME_RESET && r.at <= name + SAME_RESET && Math.abs(r.reset - name) <= SAME_RESET); if (mine.length) weeks.unshift({ start, reset: name, end: Math.min(name, end), mine });
    end = Math.min(end, start); if (end <= t0) break;
    const seen = new Map(); for (const r of all) if (r.at < end && r.at >= end - length) { const k = [...seen.keys()].find((x) => Math.abs(x - r.reset) <= SAME_RESET) ?? r.reset; seen.set(k, (seen.get(k) || 0) + 1); }
    name = [...seen].reduce((a, b) => (b[1] > (a ? a[1] : 0) ? b : a), null)?.[0] || 0;
  }
  const at = (k) => t0 + k * STEP; let base = 0;
  for (const w of weeks) {
    const knots = knotsOf(rising(w.mine), w.start), last = knots[knots.length - 1]; let i = 0;
    const used = (t) => { if (t <= w.start) return 0; while (i < knots.length - 1 && knots[i + 1][0] <= t) i++; if (i >= knots.length - 1) return last[1]; const [a, x] = knots[i], [b, y] = knots[i + 1]; return x + ((y - x) * (t - a)) / (b - a); };
    const before = used(t0); i = 0;
    for (let k = 0; k < n; k++) {
      const t = at(k), v = used(t); if (t > w.start) sum[k] = base + v - (w.start < t0 ? before : 0);
      if (t >= w.start && t < w.end) { left[k] = 100 - v; reset[k] = w.reset; begun[k] = w.start; }
      else if (t >= w.reset) { left[k] = 100; reset[k] = w.reset + length * Math.ceil((t - w.reset + 1) / length); begun[k] = w.reset; }   // (a new week that nobody has read yet)
    }
    base = sum[n - 1];
  }
  const heard = [...came, ...all].map((r) => r.at).sort((a, b) => a - b); let j = 0, seen = 0; for (let k = 0; k < n; k++) { while (j < heard.length && heard[j] <= at(k)) seen = heard[j++]; read[k] = seen; }   // (one at the limit was read too)
  return { sum, left, reset, read, begun, first: all.length ? all[0].at : null };
}

/** …of a week as `weekOf` is handed it */
const curveFor = (a, now) => { const s = standing(a, now); return curveOf(a.readings, s && { ...a.stands, reset: s.of }, now); };

/** the hour in the 24 before cell `k` in which most was used → { from: its first cell, points } */
function busiest(sum, k, day = A_DAY, hour = AN_HOUR) { let from = Math.max(0, k - day), most = -1; for (let j = Math.max(0, k - day); j + hour <= k; j++) { const d = sum[j + hour] - sum[j]; if (d > most + 1e-9) { most = d; from = j; } } return { from, points: Math.max(0, most) }; }

/** DOES `rate` POINTS A DAY CARRY PAST EACH COMING RESET? `weeks`: [{ left, full, reset }], what each account has left until its own reset and what it begins anew with there. What ends soonest is used first, a new week last */
function carries(rate, weeks, now) {
  if (!(rate > 0)) return true; if (!weeks.length) return false;
  const row = [...weeks].sort((a, b) => a.reset - b.reset), left = row.map((w) => w.left); let anew = 0, t = now;
  for (let i = 0; i < row.length; i++) {
    let need = (rate * Math.max(0, row[i].reset - t)) / DAY; for (let j = i; j < row.length && need > 0; j++) { const x = Math.min(left[j], need); left[j] -= x; need -= x; }
    const x = Math.min(anew, Math.max(0, need)); anew -= x; if (need - x > 1e-6) return false; anew += row[i].full; t = Math.max(t, row[i].reset);
  }
  return true;
}
/** …and the most that does, in points a day (Infinity: no reset is ahead) */
function mostADay(weeks, now) {
  if (!weeks.length) return 0; const end = Math.max(...weeks.map((w) => w.reset)); if (!(end > now)) return Infinity;
  let lo = 0, hi = (weeks.reduce((n, w) => n + w.left + w.full, 0) * DAY) / (end - now); for (let i = 0; i < 48; i++) { const mid = (lo + hi) / 2; if (carries(mid, weeks, now)) lo = mid; else hi = mid; }
  return lo;
}

const WIDE = Object.freeze({ band: 'wide', since: null, hit: 0 });
/** THE BAND AFTER ONE MORE LOOK. `lasts(rate)`: does that many a day carry; `readAt`: when the newest reading was taken, so that one reading looked at twice is one; `begins`: a week began since the look before */
function bandStep(was, { known, used, left, lasts, readAt, at, begins = false }) {
  const s = begins || !was ? WIDE : was;
  if (!known) return s.band === 'tight' ? s : WIDE;
  if (s.band === 'tight') return lasts(used / RULE.clear) ? WIDE : s;
  if (!(used > 0) || lasts(left < RULE.low ? used : used / RULE.over)) return WIDE;
  return s.hit && readAt > s.hit ? { band: 'tight', since: at, hit: 0 } : { band: 'wide', since: null, hit: s.hit || readAt };
}

/** the size of an account's lane, by its own readings alone → the list dollars a full week of it holds, or null: not known yet. (`rate.impliedFullUsd` leans on the largest plan's size until much was read: for a small plan it says many times too much) */
const sizeOf = (rate) => (rate && num(rate.obsDu) * 100 >= LEARNED_POINTS && num(rate.obsCostUsd) > 0 ? rate.obsCostUsd / rate.obsDu : null);

/** why the pace is not known; the words are the command's (data/bin/vibespace-team PACE_UNKNOWN) */
const NOT_KNOWN = Object.freeze(['out', 'no_reading', 'since_reset', 'no_reset', 'at_limit', 'not_kept', 'past_not_read', 'no_size', 'old_reading', 'young_week', 'not_a_day', 'little_use']);

/** WHAT MUST GO OF A TIGHT WEEK: down to what lasts with the busiest hour in it, and never less than what ends the tight */
const overOf = ({ used, whole, lasts }) => Math.max(0, whole - lasts, used - RULE.clear * lasts);

/**
 * ONE WEEK OF ONE ROW: an account, or a pool as one account whose accounts count by their size.
 * @param {{ id, readings, stands, size, out?: boolean, kept?: string, with?: object[][] }[]} accounts   `out`: it cannot serve and no reset brings it back (its sign-in, its subscription): what it used counts, what it has left does not.
 *   `kept`: why there are no past readings of it ('not_kept', 'past_not_read'). `with`: for each model in use that draws on this week, the account's other weeks that bind the same turn, in this same shape
 * @param {Map} o.curves   what was worked out of a week already (`curveFor`): hand the same one in for each week of a row
 * @returns {{ left, reset, readAt: the oldest that counts, band, since, once?: over the line by the newest reading alone, known, used?, lasts?, whole?: used with the busiest hour in it, over?: what of that must go, full, hour?: [from, to], had?: left before a new week that nobody read, limit?: at its limit since, weeks: what `less` goes by,
 *   and by their ids, of a pool: counted?: like the smallest, unread?: by nobody, old?: [{ id, at, had? }] read long ago or before a new week, undated?: when their new week begins is not known }}
 */
function weekOf(accounts, { now, curves = new Map() }) {
  const st = new Map(accounts.map((a) => [a, standing(a, now)])), stood = (a) => (st.has(a) ? st.get(a) : standing(a, now)), curve = (a) => { let c = curves.get(a); if (!c) curves.set(a, (c = curveFor(a, now))); return c; };
  const serve = accounts.filter((a) => !a.out && stood(a)), unread = accounts.filter((a) => !a.out && !stood(a)).map((a) => a.id), one = accounts.length === 1, sizes = accounts.map((a) => a.size).filter((x) => x > 0), ids = (l) => l.map((a) => a.id);
  const none = { left: null, reset: null, readAt: null, band: 'wide', since: null, full: null, weeks: [] }; if (!serve.length) return { ...none, known: accounts.length && accounts.every((a) => a.out) ? 'out' : 'no_reading' };
  const smallest = sizes.length ? Math.min(...sizes) : null, weight = (a) => (one ? 1 : a.size > 0 ? a.size : smallest), known1 = (a) => stood(a).why || a.kept || null;
  /** what of this week a turn on that account can still use, by `at(week)` → { left, reset }. Of several models in use the one that can use most of it counts */
  const reach = (a, at) => {
    const own = at(a); if (one || !own || !a.with || !a.with.length) return own; let most = null;
    for (const others of a.with) {
      let least = null; for (const o of others) { const x = at(o), by = o.size > 0 && a.size > 0 ? o.size / a.size : 1; if (x && (!least || x.left * by < least.left)) least = { left: x.left * by, reset: x.reset, by }; }
      if (!least) return own; if (!most || least.left > most.left) most = least;
    }
    return most.left < own.left ? { left: most.left, reset: most.reset, full: Math.min(100 * most.by, own.reset && most.reset && own.reset <= most.reset ? 100 : own.left - most.left) } : own;
  };
  const resets = serve.map((a) => reach(a, stood).reset).filter(Boolean), old = one ? [] : serve.filter((a) => stood(a).why === 'since_reset' || now - stood(a).at > RULE.stale), undated = one ? [] : serve.filter((a) => stood(a).why === 'no_reset'), at1 = accounts[0].stands;
  const head = { reset: resets.length ? Math.min(...resets) : null, readAt: Math.min(...serve.map((a) => stood(a).at)), ...(unread.length ? { unread } : {}), ...(old.length ? { old: old.map((a) => ({ id: a.id, at: stood(a).at, ...('had' in stood(a) ? { had: stood(a).had } : {}) })) } : {}), ...(undated.length ? { undated: ids(undated) } : {}), ...(one && 'had' in stood(serve[0]) ? { had: stood(serve[0]).had } : {}) };
  if (one && stood(serve[0]).left <= 100 - AT_LIMIT) { let since = at1.at; for (const r of [...(accounts[0].readings || [])].reverse()) { if (r.used < AT_LIMIT || r.reset <= now) break; since = Math.min(since, r.at); } head.limit = since; }
  if (!one && smallest === null) return { ...none, ...head, known: 'no_size', unsized: true };
  const W = serve.reduce((n, a) => n + weight(a), 0), sum = new Float64Array(CELLS + 1); for (const a of accounts) { const c = curve(a), w = weight(a) / W; for (let k = 0; k <= CELLS; k++) sum[k] += w * c.sum[k]; }
  /** what each account that can serve has left for a turn, and begins anew with: at a cell of the past, or as it stands. One that nobody ever read is not counted, and the row names it (`unread`) */
  const weeksBy = (at) => serve.flatMap((a) => { const x = reach(a, at), w = weight(a) / W; return x ? [{ left: w * x.left, full: w * (x.full ?? 100), reset: x.reset || now + WEEK }] : []; }), cell = (k) => (a) => { const c = curve(a); return Number.isNaN(c.left[k]) ? null : { left: c.left[k], reset: c.reset[k] }; };
  const usedAt = (k) => { const h = busiest(sum, k), all = sum[k] - sum[Math.max(0, k - A_DAY)]; return { all, used: Math.max(0, all - h.points), from: h.from }; };
  const mine = serve.map(curve), firsts = mine.map((c) => c.first).filter(Boolean), first = firsts.length ? Math.min(...firsts) : Infinity;
  const knownAt = (k, t, u) => {
    const at = Math.max(...mine.map((c) => c.read[k])), begun = Math.min(...mine.map((c) => (Number.isNaN(c.left[k]) ? Infinity : c.begun[k])));
    if (!at) return 'no_reading'; if (t - at > RULE.stale) return 'old_reading'; if (t - begun < RULE.young) return 'young_week'; if (t - first < DAY - HOUR) return 'not_a_day'; return u.all < RULE.least ? 'little_use' : true;
  };
  let s = WIDE, known = 'no_reading', u = null, begun = null;
  for (let k = CELLS % A_LOOK + A_DAY; k <= CELLS; k += A_LOOK) {
    const t = now - SPAN + k * STEP, then = weeksBy(cell(k)), began = one ? mine[0].begun[k] : null; u = usedAt(k); known = then.length ? knownAt(k, t, u) : 'no_reading';
    s = bandStep(s, { known: known === true, used: u.used, left: then.reduce((n, w) => n + w.left, 0), lasts: (r) => carries(r, then, t), readAt: Math.max(...mine.map((c) => c.read[k])), at: t, begins: one && begun !== null && began !== begun });
    begun = began;
  }
  if (serve.every(known1)) known = known1(serve[0]); else if (known !== true && serve.every((a) => a.stands.used >= AT_LIMIT)) known = 'at_limit';
  // …and what stands now is what stands, not the curve's own figure of it
  const weeks = weeksBy(stood), left = weeks.reduce((n, w) => n + w.left, 0), lasts = mostADay(weeks, now), like = one ? [] : ids(serve.filter((a) => !(a.size > 0)));
  return { ...head, left: 'had' in head ? null : left, band: s.band, since: s.since, ...(s.hit && known === true ? { once: true } : {}), known, full: one ? accounts[0].size || null : W, weeks, ...(like.length ? { counted: like } : {}), ...(known === true ? { used: u.used, lasts, whole: u.all, over: overOf({ used: u.used, whole: u.all, lasts }) } : {}), ...(u && u.all > 0 ? { hour: [now - SPAN + u.from * STEP, now - SPAN + (u.from + AN_HOUR) * STEP] } : {}) };
}

/** THE SAME WEEK WITHOUT THE PART OF WHOEVER USES NOTHING ANY MORE: stopped, or put away. Nothing of theirs comes again by itself, so it leaves the pace at once, not over a day, and a tight that this ends is over. `part`: { used, whole }, counted as those two are */
function less(week, part, now) {
  if (week.known !== true || !(part.whole > 0)) return week;
  const used = Math.max(0, week.used - part.used), whole = Math.max(used, week.whole - part.whole), s = bandStep(week.band === 'tight' ? { band: 'tight', since: week.since, hit: 0 } : WIDE, { known: true, used, left: week.left, lasts: (r) => carries(r, week.weeks, now), readAt: now, at: now });
  return { ...week, band: s.band, since: s.since, once: !!week.once && s.hit > 0, stopped: week.used - used, over: overOf({ used, whole, lasts: week.lasts }) };
}

/** which of a row's weeks binds: a tight one, then the one that is used up soonest against what would last, then the one with the least left */
function binding(weeks) {
  const pace = (w) => (w.known === true ? (w.used - (w.stopped || 0)) / Math.max(w.lasts, 1e-9) : -1), rank = (a, b) => (b.band === 'tight') - (a.band === 'tight') || pace(b) - pace(a) || (a.left ?? 101) - (b.left ?? 101);
  return [...weeks].sort(rank)[0] || null;
}

/** MAY «ENOUGH» BE SAID OF THIS WEEK? Its pace is known; or it is hardly used, and even the most that this can be would last */
const suffices = (w, now) => w.known === true || (w.known === 'little_use' && carries(RULE.least, w.weeks, now));

/** WHO USED IT: each one's booked dollars in points, and what moved and was booked nowhere here. `booked`: [[who, dollars]]; `full`: the dollars of 100 points. More booked than moved is the size's error: all of it is made less by the same part
 *  → { shares: [[who, points]], elsewhere }; with no size known { parts: [[who, percent of what was booked here]] } */
function sharesOf(booked, { used, full }) {
  const all = booked.reduce((n, [, usd]) => n + usd, 0); if (!(full > 0)) return { parts: all > 0 ? booked.map(([k, usd]) => [k, (100 * usd) / all]) : [] };
  const here = (100 * all) / full, less = here > used && here > 0 ? used / here : 1;
  return { shares: booked.map(([k, usd]) => [k, ((100 * usd) / full) * less]), elsewhere: Math.max(0, used - here) };
}

module.exports = { HOUR, DAY, WEEK, STEP, SPAN, RULE, PLAN, NOT_KNOWN, LEARNED_POINTS, laneOf, readingsOf, rising, standing, curveOf, curveFor, busiest, carries, mostADay, bandStep, overOf, sizeOf, weekOf, less, binding, suffices, sharesOf, WIDE };
