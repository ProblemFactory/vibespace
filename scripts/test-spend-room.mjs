#!/usr/bin/env node
// test-spend-room — WHAT ROOM IS LEFT IN AN ACCOUNT, AND HOW LONG IT LASTS (the owner's word of 2026-12-31 on spending, piece 2; PURE src/spend-room.js). Made-up weeks and readings only: no file is read, no hub, no request.
//   ① which readings count, and the rise of a week out of them · ② what would last · ③ tight, its end, and every «not known» · ④ the replay: weeks heading for 110 to 200 %, with a lead that acts · ⑤ a pool, and what of it a turn can use · ⑥ how big a week is, and who used it · ⑦ behind the lead's own step
// How the hub gathers it is scripts/test-spend-room-read.mjs' to say; the words are in there too.
// Run: node scripts/test-spend-room.mjs
import './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), REPO = path.resolve(import.meta.dirname, '..'), F = 'src/spend-room.js', ROOM = require(path.join(REPO, F)), EST = require(path.join(REPO, 'src/usage-estimator.js')), Q = require(path.join(REPO, 'src/quota-model.js'));
const { ok, report } = checker(), say = console.log.bind(console), M = mutantCopies('spend-room', REPO), text = fs.readFileSync(path.join(REPO, F), 'utf8'), without = (from, to, name) => M.load(F, anchored(text, from, to, name), name);
const { HOUR: H, DAY: D, PLAN } = ROOM, J = JSON.stringify, NOW = Date.UTC(2030, 0, 11, 12), near = (a, b, by = 0.6) => typeof a === 'number' && Math.abs(a - b) <= by, r1 = (n) => Math.round(n * 10) / 10;

/** the hub's kept lines of a week that began `days` ago: `used(t since its beginning)` → points, read every `every` until `until`; `road(i)`: by which road the i-th came */
const kept = ({ days = 4, used, every = H / 2, from = 0, until = NOW, road = () => 'passive', lane = null, reset = null }) => {
  const start = NOW - days * D, out = []; let i = 0; for (let t = start + from; t <= until + 1; t += every) { const b = { u: Math.floor(used(t - start) + 1e-9) / 100, resetsAt: (reset || start + 7 * D) / 1000 }; out.push({ fetchedAt: t, prevFetchedAt: i ? t - every : null, source: road(i++), costSince: { total: 1, byFamily: {} }, buckets: lane ? { sevenDay: null, scopedWeekly: [{ name: lane, ...b }] } : { sevenDay: b, scopedWeekly: [] } }); }
  return out;
};
const week = (lines, { R = ROOM, lane = PLAN, now = NOW, size = 1000, ...more } = {}) => { const rs = R.readingsOf(lines, lane), l = rs[rs.length - 1]; return R.weekOf([{ id: 'a', readings: rs, stands: l ? { at: l.at, used: l.used, reset: l.reset } : null, size, ...more }], { now }); };
const steady = (a) => (t) => (a * t) / D;

say('① which readings count, and the rise of a week out of them');
{
  const one = week(kept({ used: steady(10) })), two = kept({ used: steady(10), road: (i) => (i % 2 ? 'passive' : 'rate_limit_event') }), alt = week(two);
  ok(one.known === true && near(one.used, 9.6) && near(one.left, 60) && near(one.lasts, 20) && one.band === 'wide', 'ten points a day, read every half hour: 60 left, about 10 used a day less its busiest hour, 20 would last', one);
  const pairs = (EST.extractPairs(two).sevenDay || []).reduce((n, p) => n + p.du, 0) * 100; ok(near(alt.used, one.used, 0.01) && pairs === 0, 'the same readings, told by two roads in turn, are the same use; the pairs that the estimator learns from hold none of it', { used: alt.used, pairs });
  const app = (t) => 8 + (t > 3.6 * D ? 12 : 0), far = week(kept({ used: app })), farPairs = (EST.extractPairs(kept({ used: app }), { priors: { sevenDay: 1730 } }).sevenDay || []).reduce((n, p) => n + p.du, 0) * 100;
  ok(near(far.used, 1, 1.1) && farPairs < 1, 'twelve points in one half hour, with little booked here: the use is read, and it is that day\'s busiest hour', { used: far.used, all: farPairs });
  const slow = week(kept({ used: (t) => 8 + (t > 3.4 * D ? ((t - 3.4 * D) / (0.6 * D)) * 24 : 0) })); ok(near(slow.used, 21.6, 1), '…over fourteen hours it is a pace', slow.used);
  // a refusal: VibeSpace sets the week to 100 itself, whatever was read before it, and the next reading of another figure carries that on
  const mark = (R) => { const l = kept({ used: steady(10) }), reset = l[0].buckets.sevenDay.resetsAt; l.pop(); for (const [i, source] of ['limit-banner', 'passive', 'passive'].entries()) l.push({ ...l[l.length - 1], fetchedAt: NOW - 3000 + i * 1000, source, buckets: { sevenDay: { u: 1, resetsAt: reset }, scopedWeekly: [] } }); const rs = R.readingsOf(l, PLAN); return R.weekOf([{ id: 'a', readings: rs, stands: { at: NOW - 1000, used: 100, reset: reset * 1000 }, size: 1000 }], { now: NOW }); };
  const full = mark(ROOM), counts = mark(without('all = came.filter((r) => r.used < AT_LIMIT)', 'all = came.slice()', 'a-mark-is-a-reading')); ok(full.left === 0 && near(full.used, one.used, 1.1) && counts.whole > 60, 'at a refusal nothing is left, and the use a day is what was read. RED (the mark is a reading): sixty points were used in a second', { used: full.used, red: counts.whole });
  const wrong = (at, u) => (R) => { const l = kept({ used: steady(10) }), i = l.length - at; l.splice(i, 0, { ...l[i], fetchedAt: l[i].fetchedAt - 1000, buckets: { sevenDay: { ...l[i].buckets.sevenDay, u }, scopedWeekly: [] } }); return week(l, { R }).whole; }, asCame = without('if (best[i] > best[j] && runs[i].k <= runs[j].k + ROUNDING)', 'if (best[i] > best[j])', 'a-figure-may-fall');
  ok([wrong(20, 0.12), wrong(20, 0.9)].every((f) => near(f(ROOM), one.whole, 0.3)) && wrong(20, 0.9)(asCame) > one.whole + 5, 'an old figure told again, or a stranger\'s high one, moves nothing: what is used in a week never falls. RED (each reading as it came): the stranger\'s counts', { is: one.whole, low: wrong(20, 0.12)(ROOM), high: wrong(20, 0.9)(ROOM), red: wrong(20, 0.9)(asCame) });
  const other = kept({ used: steady(10) }), foreign = kept({ used: () => 70, reset: NOW + 30 * H, from: 3.5 * D, every: 2 * H }), mixed = week([...other, ...foreign].sort((a, b) => a.fetchedAt - b.fetchedAt).concat(other.slice(-1))); ok(near(mixed.used, one.used, 0.3) && near(mixed.left, 60), 'a reading of another week in the same time is not this account\'s', mixed);
  // over a new week: the use before it counts in the 24 hours, and the next week begins with 100
  const old = kept({ days: 9, used: steady(9), until: NOW - 2 * D }), next = kept({ days: 2, used: steady(9) }), over = week([...old, ...next]); ok(near(over.left, 82) && near(over.used, 8.6, 0.8) && over.known === true, 'behind a reset: 82 left of the new week, and the same pace', over);
  const c = ROOM.curveOf(ROOM.readingsOf([...old, ...next], PLAN), null, NOW); ok(near(c.sum[c.sum.length - 1], 72, 1.5) && c.sum.every((x, i) => !i || x >= c.sum[i - 1] - 1e-9), 'the points of eight days run on over a reset, and never fall', c.sum[c.sum.length - 1]);
}

say('② what would last');
{
  ok(near(ROOM.mostADay([{ left: 50, full: 100, reset: NOW + 2 * D }], NOW), 25, 0.01), 'one account: what is left, over the days until its reset');
  // a pool, by hand: 20 left until tomorrow, 90 left until six days from now. The first is used first and begins anew with 100 tomorrow: (20 + 90 + 100) / 6
  const pool = [{ left: 20, full: 100, reset: NOW + D }, { left: 90, full: 100, reset: NOW + 6 * D }]; ok(near(ROOM.mostADay(pool, NOW), 35, 0.01), 'two accounts, and the one that begins anew on the way is counted', ROOM.mostADay(pool, NOW));
  ok(near(ROOM.mostADay([{ left: 5, full: 10, reset: NOW + 5 * D }, { left: 2, full: 100, reset: NOW + 6 * D }], NOW), 1.4, 0.01), 'what comes behind the last reset helps nobody before it: a full week that begins on the fifth day carries the sixth, not the five before it', ROOM.mostADay([{ left: 5, full: 10, reset: NOW + 5 * D }, { left: 2, full: 100, reset: NOW + 6 * D }], NOW));
  // against a slow search that serves hour by hour from whichever account ends first
  let worst = 0; for (let s = 1; s <= 60; s++) { let x = s; const rnd = () => (x = (x * 48271) % 2147483647) / 2147483647, ws = Array.from({ length: 2 + (s % 4) }, () => ({ left: rnd() * 60, full: 30 + rnd() * 70, reset: NOW + Math.ceil(rnd() * 160) * H }));
    const end = Math.max(...ws.map((w) => w.reset)), serves = (rate) => { const l = ws.map((w) => w.left), f = ws.map((w) => w.full); for (let t = NOW; t < end; t += H) { let need = (rate * H) / D; for (const w of [...ws].sort((a, b) => a.reset - b.reset)) { const i = ws.indexOf(w); if (w.reset > t) { const g = Math.min(l[i], need); l[i] -= g; need -= g; } } ws.forEach((w, i) => { if (w.reset <= t) { const g = Math.min(f[i], need); f[i] -= g; need -= g; } }); if (need > 1e-7) return false; } return true; };
    const m = ROOM.mostADay(ws, NOW); if (!serves(m * 0.999) || serves(m * 1.001 + 1e-4)) worst++; }
  ok(worst === 0, 'sixty made-up pools: the same as serving hour by hour', worst);
  ok(ROOM.mostADay([], NOW) === 0 && ROOM.mostADay([{ left: 10, full: 100, reset: NOW - 1 }], NOW) === Infinity, 'no account carries nothing, and a week that is over binds nobody');
}

say('③ tight, its end, and every «not known»');
{
  const look = (s, used, last, left, i, more = {}) => ROOM.bandStep(s, { known: true, used, left, lasts: (r) => r <= last, readAt: NOW + i * H, at: NOW + i * H, ...more }), on = (l) => l.reduce((s, [used, last, left, more], i) => look(s, used, last, left, i + 1, more), null);
  ok(on([[26, 20, 50]]).band === 'wide' && on([[26, 20, 50], [26, 20, 50]]).band === 'tight' && on([[26, 20, 50], [24, 20, 50], [26, 20, 50]]).band === 'wide', 'over 1.25 times what would last, on two readings in a row');
  ok(on([[24, 20, 50], [24, 20, 50]]).band === 'wide' && on([[21, 20, 14], [21, 20, 14]]).band === 'tight', 'up to 1.25 times it is wide, and under 15 points left anything over it is tight');
  const t = on([[26, 20, 50], [26, 20, 50]]); ok(look(t, 19, 20, 50, 3).band === 'tight' && look(t, 18, 20, 50, 3).band === 'wide' && look(t, 26, 20, 50, 3).since === t.since, 'it ends at 0.9 times and not before, and keeps its beginning');
  const once = (R) => { let s = null; for (let i = 0; i < 5; i++) s = R.bandStep(s, { known: true, used: 30, left: 50, lasts: (r) => r <= 10, readAt: NOW, at: NOW + i * H }); return s.band; };
  ok(once(ROOM) === 'wide' && once(without('return s.hit && readAt > s.hit ?', 'return s.hit ?', 'one-reading-twice')) === 'tight', 'one reading looked at five times is one reading. RED (each look counts): it is an alarm');
  ok(look(t, 0, 0, 0, 3, { known: false }).band === 'tight' && on([[26, 20, 50], [26, 20, 50, { known: false }], [26, 20, 50]]).band === 'wide', 'what is not known ends no tight and begins none');
  ok(look(t, 30, 20, 100, 3, { begins: true }).band === 'wide', 'a new week ends it');
  const tight = week(kept({ used: steady(18) })), days = (NOW - tight.since) / D; ok(tight.band === 'tight' && days > 2 && days < 3.1 && near(tight.over, tight.whole - tight.lasts, 0.01) && tight.whole > tight.used, 'eighteen a day of a week that is four days old: tight, since its second day', { days, over: tight.over });
  const why = { no_reading: week([]), old_reading: week(kept({ days: 5, used: steady(18), until: NOW - 13 * H })), young_week: week(kept({ days: 0.9, used: steady(40) })), not_a_day: week(kept({ used: steady(18), from: 3.5 * D })), little_use: week(kept({ used: () => 30 })), since_reset: week(kept({ days: 7.2, used: steady(9), until: NOW - 5 * H })) };
  for (const [k, w] of Object.entries(why)) ok(w.known === k && !('used' in w), `«${k}» is said, and no use a day beside it`, w);
  ok(why.old_reading.left === 100 - Math.floor(18 * (5 - 13 / 24) + 1e-9) && why.old_reading.readAt === NOW - 13 * H, 'what is left is as it was read, with its age', why.old_reading);
  const said = Object.fromEntries(Object.entries(why).map(([k, w]) => [k, ROOM.suffices(w, NOW)])), few = week(kept({ used: () => 95 })); ok(JSON.stringify(Object.keys(said).filter((k) => said[k])) === '["little_use"]' && !ROOM.suffices(few, NOW) && few.known === 'little_use', '«enough» may be said of none of these but the one that is hardly used, and of that one only while the most that this can be would last', { said, few: few.left });
  ok(why.since_reset.left === null && near(why.since_reset.had, 100 - Math.floor(9 * (7.2 - 5 / 24))) && why.since_reset.reset === null && why.young_week.band === 'wide', 'behind a reset that nobody read yet no figure stands: what was left before it, and when that was read. The first day of a week begins no alarm', why.since_reset);
  // A READING THAT NAMES NO RESET: the usage panel does not always print one
  const bare = (R, used, l = kept({ used: steady(15), until: NOW - H / 2 }), at = NOW - 60e3) => R.weekOf([{ id: 'a', readings: R.readingsOf(l, PLAN), stands: { at, used, reset: 0 }, size: 1000 }], { now: NOW }), told = bare(ROOM, 91), first = bare(ROOM, 91, []), fell = bare(ROOM, 5), begun = bare(ROOM, 0, []);
  ok(told.left === 9 && told.reset === NOW + 3 * D && told.known === true && told.once === true && told.used > told.lasts * 1.25, '91 read with no reset behind an earlier reading that named it: 9 left until then, and too much by that one reading so far', told);
  ok(first.left === 9 && first.reset === null && first.known === 'no_reset' && fell.left === 95 && fell.known === 'no_reset' && begun.left === 100 && begun.known !== 'no_reset', 'none was ever named, or the figure fell since: what is left stands, and until when is not known. A week that nobody used yet has none', [first, fell, begun]);
  const red = bare(without("if (of && of <= now) return", 'if (of <= now) return', 'no-reset-is-a-past-one'), 91, []); ok(red.left === null && red.had === 9, 'RED (no reset is one that has passed): an account that is nearly used up begins a new week', red);
  const past = ROOM.weekOf([{ id: 'a', readings: ROOM.readingsOf(kept({ days: 7.1, used: steady(9), until: NOW - 5 * H }), PLAN), stands: { at: NOW - 4 * H, used: 63, reset: 0 }, size: 1000 }], { now: NOW }); ok(past.known === 'since_reset' && past.had === 37, '…and where the one that was named has passed meanwhile, that week is over', past);
  // each cause by its own name: at the limit for days it is read all the time; a sign-in of which nothing is kept is not «read for less than a day»
  const l = kept({ used: (t) => Math.min(100, 50 * (t / D)) }), full = week(l), keepsNone = week(kept({ used: steady(10) }), { kept: 'not_kept' }); ok(full.known === 'at_limit' && full.left === 0 && full.limit === NOW - 2 * D && keepsNone.known === 'not_kept' && near(keepsNone.left, 60), 'at its limit for two days, and since when; no past readings of it, though it was read just now', [full, keepsNone]);
  ok([...Object.values(why), first, full, keepsNone, week([], { out: true })].every((w) => ROOM.NOT_KNOWN.includes(w.known)) && week([], { out: true }).known === 'out', 'each cause is one of the list that the command words', ROOM.NOT_KNOWN);
  const edge = Array.from({ length: 60 }, (_, i) => { const used = 9.05 + i * 0.05, lasts = 10; return [ROOM.overOf({ used, whole: used + (i % 3) * 0.4, lasts }), used]; }); ok(edge.every(([over, used]) => over > 0 && used - over <= 9 + 1e-9) && near(ROOM.overOf({ used: 20, whole: 26, lasts: 10 }), 16, 0.01), 'what must go ends the tight: it is never nothing while it is tight, and never less than the whole day asks', edge[1]);
}

say('④ the replay: made-up weeks, a lead that acts');
const lcg = (seed) => { let x = (seed * 2654435761) % 2147483647 || 1; for (let i = 0; i < 8; i++) x = (x * 48271) % 2147483647; return () => (x = (x * 48271) % 2147483647) / 2147483647; };
const HALVES = 48 * 7, SHARES = [0.3, 0.22, 0.16, 0.12, 0.1, 0.1];   // (six parts of the use; the last tenth is the lead's own, which nobody holds)
/** the half hours of a week that would end at `end` percent */
function shape(kind, end, seed) {
  const r = lcg(seed + 1), day = { grow: [0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.6], jump: [0.5, 0.5, 0.5, 1.5, 1.5, 1.5, 1.5] }[kind] || [1, 1, 1, 1, 1, 1, 1]; let u = [];
  for (let d = 0; d < 7; d++) { let w = Array.from({ length: 48 }, (_, s) => (s < 16 ? 0.15 : 1) * (0.4 + 1.2 * r())); if (kind === 'daily') { const b = 18 + Math.floor(r() * 28); w = w.map((x) => x * 0.4); const t = w.reduce((a, b2) => a + b2, 0); w[b] += t * 0.75; w[b + 1] += t * 0.75; } const t = w.reduce((a, b) => a + b, 0); u.push(...w.map((x) => (day[d] * x) / t)); }
  const k = end / u.reduce((a, b) => a + b, 0); u = u.map((x) => x * k); if (kind === 'spike') { const i = 48 + Math.floor(r() * 48 * 4); u[i] += 7.5; u[i + 1] += 7.5; } return u;
}
/** one week, looked at every half hour with this very rule. `acts`: at tight the lead holds as many as the answer says must go; nobody comes back before the reset */
function replay(u, { R = ROOM, acts = true, whole = true } = {}) {
  let used = 0, s = null, told = null, steps = 0, last = -99; const held = new Set(), parts = [[0, 0, 0, 0, 0, 0]], sum = [0];
  for (let i = 0; i < HALVES; i++) {
    const x = SHARES.map((p, j) => (held.has(j) ? 0 : u[i] * p)), all = x.reduce((a, b) => a + b, 0); if (used + all >= 100) return { end: 100, empty: (HALVES - i) / 2, told, at: i, steps };
    used += all; parts.push(parts[parts.length - 1].map((a, j) => a + x[j])); sum.push(used); if (i < 48) continue;
    const seen = Math.floor(used), at = NOW + (i * H) / 2, weeks = [{ left: 100 - seen, full: 100, reset: NOW + 7 * D }], by = parts[i + 1].map((a, j) => a - parts[i + 1 - 48][j]), day = by.reduce((a, b) => a + b, 0) || 1, going = by.reduce((n, b, j) => n + (held.has(j) ? 0 : b), 0) / day;
    const pace = (day - R.busiest(sum, i + 1, 48, 2).points) * going; s = R.bandStep(s, { known: seen - Math.floor(sum[i + 1 - 48]) >= R.RULE.least, used: pace, left: 100 - seen, lasts: (r) => R.carries(r, weeks, at), readAt: at, at });
    if (s.band === 'tight' && told === null) told = i;
    if (acts && s.band === 'tight' && i - last >= 2) { const all1 = (whole ? day : day - R.busiest(sum, i + 1, 48, 2).points) * going, lasts = R.mostADay(weeks, at); let need = (whole ? R.overOf({ used: pace, whole: all1, lasts }) : all1 - lasts) / (all1 || 1); for (let j = 0; j < 5 && need > 0; j++) if (!held.has(j)) { held.add(j); need -= by[j] / day / (going || 1); } steps++; last = i; }
  }
  return { end: used, empty: 0, told, at: null, steps };
}
const mid = (l) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : null; }, SEEDS = 20, weeksOf = (kind, end, o) => Array.from({ length: SEEDS }, (_, i) => replay(shape(kind, end, i), o)), KINDS = ['even', 'grow', 'jump', 'daily'], ENDS = [110, 130, 150, 200];
{
  const all = KINDS.flatMap((k) => ENDS.map((e) => ({ k, e, w: weeksOf(k, e) }))), out = all.flatMap((x) => x.w).filter((w) => w.empty > 0), steps = all.map((x) => mid(x.w.map((w) => w.steps)));
  say(`   ${all.map((x) => `${x.k} ${x.e}: ${mid(x.w.map((w) => w.steps))} steps, ends ${Math.round(mid(x.w.map((w) => w.end)))}`).join(' · ')}`);
  ok(Math.max(...steps) <= 4 && Math.min(...steps) >= 1, 'heading for 110 to 200 % it takes the lead one to four steps a week', steps);
  ok(out.length / (all.length * SEEDS) <= 0.15 && Math.max(0, ...out.map((w) => w.empty)) <= 4, 'the account is empty in few of these weeks, and for hours at the most', { weeks: out.length, of: all.length * SEEDS, longest: Math.max(0, ...out.map((w) => w.empty)) });
  const trimmed = KINDS.flatMap((k) => ENDS.map((e) => weeksOf(k, e, { whole: false }))), worse = trimmed.flat().filter((w) => w.empty > 0).length; ok(worse > out.length * 1.3 && Math.max(...trimmed.map((w) => mid(w.map((x) => x.steps)))) >= 8, 'RED (what must go is worked out without the busiest hour): more accounts run empty, and the lead takes step after step', { empty: worse, before: out.length, steps: Math.max(...trimmed.map((w) => mid(w.map((x) => x.steps)))) });
  const idle = all.flatMap((x) => weeksOf(x.k, x.e, { acts: false })), mean = idle.reduce((n, w) => n + w.empty, 0) / idle.length; ok(idle.every((w) => w.empty === 0 || (w.told !== null && w.told < w.at)) && mean > 24, 'with nobody acting it was always said before the account was empty, and it was empty for a day and more', { mean: r1(mean) });
  const quiet = [...weeksOf('spike', 60, { acts: false }), ...weeksOf('spike', 75, { acts: false }), ...weeksOf('even', 75, { acts: false })].filter((w) => w.told !== null).length, plain = without('return { from, points: Math.max(0, most) };', 'return { from, points: 0 };', 'the-wild-hour-counts'), loud = [...weeksOf('spike', 60, { acts: false, R: plain }), ...weeksOf('spike', 75, { acts: false, R: plain })].filter((w) => w.told !== null).length;
  ok(quiet === 0 && loud > SEEDS, 'a quiet week with one wild hour is no alarm in any. RED (its busiest hour counts): in most of them', { quiet, loud, of: 2 * SEEDS });
  // …and the whole answer, out of whole-point readings as the hub keeps them, says the same as the look at each half hour
  let far = 0; for (let i = 0; i < 6; i++) { const u = shape(KINDS[i % 4], 150, i), w = replay(u, { acts: false }), n = Math.min(w.told + 6, (w.at ?? HALVES) - 1), sum = u.reduce((a, x) => [...a, a[a.length - 1] + x], [0]), start = NOW - (n * H) / 2, lines = sum.slice(1, n + 1).map((v, k) => ({ fetchedAt: start + ((k + 1) * H) / 2, source: k % 3 ? 'passive' : 'api', buckets: { sevenDay: { u: Math.floor(v) / 100, resetsAt: (start + 7 * D) / 1000 } } })), a = week(lines); if (a.band !== 'tight' || Math.abs((a.since - start) / (H / 2) - 1 - w.told) > 8) far++; }
  ok(far === 0, 'read back out of whole-point readings, tight begins within four hours of that', far);
}

say('⑤ a pool');
{
  const mk = (id, size, days, a, more = {}) => { const rs = ROOM.readingsOf(kept({ days, used: steady(a) }), PLAN), l = rs[rs.length - 1]; return { id, size, readings: rs, stands: { at: l.at, used: l.used, reset: l.reset }, ...more }; };
  const w = ROOM.weekOf([mk('big', 900, 4, 10), mk('small', 100, 2, 20)], { now: NOW }); ok(near(w.left, 0.9 * 60 + 0.1 * 60) && near(w.used, 0.9 * 9.6 + 0.1 * 19.2, 0.8) && w.full === 1000 && w.reset === NOW + 3 * D, 'its accounts count by their size, and the next new week is the first of theirs', w);
  const skew = ROOM.weekOf([mk('big', 900, 4, 5), mk('small', 100, 4, 24)], { now: NOW }), even = ROOM.weekOf([mk('big', 500, 4, 5), mk('small', 500, 4, 24)], { now: NOW }); ok(skew.band === 'wide' && skew.left > 70 && even.left < 45, 'a small plan that is nearly used up beside a large one that is not is no shortage', { skew: r1(skew.left), even: r1(even.left) });
  const gone = ROOM.weekOf([mk('in', 500, 4, 12), mk('out', 500, 4, 12, { out: true })], { now: NOW }); ok(near(gone.left, 52) && near(gone.used, 23, 1.2) && gone.band === 'tight', 'an account whose sign-in is gone has nothing left for anybody, and what it used is asked of the others from now on', gone);
  const some = ROOM.weekOf([mk('known', 500, 4, 5), mk('new', null, 4, 0)], { now: NOW }), none = ROOM.weekOf([mk('a', null, 4, 5), mk('b', null, 4, 5)], { now: NOW }); ok(some.counted.join() === 'new' && near(some.left, 90) && some.full === 1000 && none.known === 'no_size' && none.left === null, 'an account of which too little was used counts like the smallest of the others, by name; where none is known no figure is given', { some, none });
  const never = ROOM.weekOf([mk('read', 500, 4, 10), { id: 'never', size: null, readings: [], stands: null }], { now: NOW }); ok(never.unread.join() === 'never' && near(never.left, 60) && never.full === 500, 'one that nobody read is not counted, and named', never);
  const plan = week(kept({ used: steady(14) })), model = week(kept({ used: steady(5), lane: 'Fable' }), { lane: ROOM.laneOf('fable ') }), tight = week(kept({ used: steady(18), lane: 'Fable' }), { lane: ROOM.laneOf('Fable') }); ok(ROOM.binding([model, plan]) === plan && ROOM.binding([plan, tight]) === tight && ROOM.binding([week([]), model]) === model, 'the week that binds is the plan\'s or the model\'s own, whichever is used up first');
  const set = { limits: [Q.makeLimit({ limitId: 'plan', scope: 'plan', windows: [] }), Q.makeLimit({ limitId: 'model:fable', name: 'Fable', scope: 'model', family: 'fable', windows: [] })] }; ok(Q.limitFor(set, { family: 'fable' }).limitId === 'model:fable' && Q.applicableLimits(set, { family: 'fable' }).length === 2, '…and both are asked: the one accessor of a limit names the model\'s alone');
}

say('⑤ …and what of a pool a turn can use');
{
  // two accounts of one size, everybody on Fable, whose own week holds half of the plan's dollars. Main: 80 of the plan left and 2 of Fable's; Second: 10 of the plan left at 18 a day, and 70 of Fable's
  const wk = (size, days, a, more = {}) => { const readings = ROOM.readingsOf(kept({ days, used: steady(a) }), PLAN), l = readings[readings.length - 1]; return { size, readings, stands: { at: l.at, used: l.used, reset: l.reset }, ...more }; };
  const mk = (R, both) => { const m = { plan: wk(1000, 5, 4, { id: 'main' }), own: wk(500, 5, 19.6, { id: 'main' }) }, x = { plan: wk(1000, 5, 18, { id: 'second' }), own: wk(500, 5, 6, { id: 'second' }) }; for (const a of [m, x]) { a.plan.with = [[a.own], ...(both ? [[]] : [])]; a.own.with = [[a.plan]]; } const curves = new Map(); return { plan: R.weekOf([m.plan, x.plan], { now: NOW, curves }), own: R.weekOf([m.own, x.own], { now: NOW, curves }), curves: curves.size }; };
  const all = mk(ROOM), some = mk(ROOM, true), red = mk(without("if (one || !own || !a.with || !a.with.length) return own;", 'return own;', 'each-week-by-itself')); say(`   | all on Fable: ${r1(all.plan.left)} of the plan, ${r1(all.own.left)} of Fable's · some on another model: ${r1(some.plan.left)} of the plan`);
  ok(near(all.plan.left, (1 + 10) / 2, 0.6) && all.plan.band === 'tight' && near(all.own.left, (2 + 20) / 2, 1) && all.curves === 4, 'an account whose week of the one model in use is gone has nothing of the plan left for it, and the other way round, by their dollars', all);
  ok(near(some.plan.left, 45, 1) && some.plan.band === 'wide' && near(red.plan.left, 45, 1) && red.plan.band === 'wide' && near(red.own.left, 36, 1), 'with somebody on another model the plan is there for that one. RED (each week by itself): 45 points and no alarm for people who can use five', { some: some.plan.left, red: [red.plan.left, red.own.left] });
  // what is old, before its new week, or names none is counted and named
  const far = wk(500, 6, 2), over = wk(500, 9, 10, { id: 'over' }), a = wk(500, 3, 12, { id: 'main' }); far.id = 'far'; far.readings = far.readings.filter((r) => r.at < NOW - 5 * D); far.stands = { ...far.stands, ...far.readings.at(-1) }; over.readings = over.readings.filter((r) => r.at < NOW - 2.5 * D); over.stands = { ...over.stands, ...over.readings.at(-1) }; const bare = { ...wk(500, 3, 5), id: 'bare', readings: [] }; bare.stands = { ...bare.stands, reset: 0 };
  const p = ROOM.weekOf([a, far, over, bare], { now: NOW }); ok(J(p.old.map((o) => [o.id, Math.round((NOW - o.at) / D), 'had' in o])) === '[["far",5,false],["over",3,true]]' && p.readAt === far.stands.at && p.undated.join() === 'bare' && p.known === true, 'the oldest reading that counts is told, each old one by its name and age, and whose new week is not known', p);
}

say('⑥ how big a week is, and who used it');
{
  // 20 points of a small plan, $18 booked beside them: a week of it holds $90
  const lines = Array.from({ length: 21 }, (_, h) => ({ fetchedAt: NOW - (20 - h) * H, prevFetchedAt: h ? NOW - (21 - h) * H : null, source: 'passive', buckets: { sevenDay: { u: h / 100, resetsAt: (NOW + D) / 1000 } }, costSince: { total: 0.9, byFamily: {} } })), rate = EST.learnRates(lines, { priors: { sevenDay: 1730 } }).sevenDay;
  ok(near(ROOM.sizeOf(rate), 90, 0.5) && rate.impliedFullUsd > 700, 'a small plan\'s week, by its own readings: $90. The estimator\'s own figure still leans on the largest plan', { size: ROOM.sizeOf(rate), impliedFullUsd: rate.impliedFullUsd });
  const few = EST.learnRates(lines.slice(0, 9), { priors: { sevenDay: 1730 } }).sevenDay; ok(ROOM.sizeOf(few) === null && ROOM.sizeOf(null) === null && ROOM.sizeOf({ obsDu: 0.2, obsCostUsd: 0 }) === null, 'under ten points of its own it is not known, and nothing stands in for it', few);
  const s = ROOM.sharesOf([['a', 90], ['b', 60], ['', 10]], { used: 24, full: 1000 }); ok(s.shares.map((x) => r1(x[1])).join() === '9,6,1' && near(s.elsewhere, 8, 0.01), 'booked dollars by the size of a week, and what moved beside them was used elsewhere', s);
  const big = ROOM.sharesOf([['a', 300], ['b', 100]], { used: 20, full: 1000 }); ok(big.elsewhere === 0 && near(big.shares.reduce((n, x) => n + x[1], 0), 20, 0.01) && near(big.shares[0][1], 15, 0.01), 'more booked than moved: the size is an estimate, and nobody is said to have used more than there was', big);
  const p = ROOM.sharesOf([['a', 30], ['b', 10]], { used: 20, full: null }); ok(p.parts.map((x) => x[1]).join() === '75,25' && !('elsewhere' in p), 'with no size known: the parts of what was booked here, and no word of elsewhere', p);
}

say('⑦ behind the lead\'s own step');
{
  const t = week(kept({ used: steady(18) })), part = (x) => ({ used: t.used * x, whole: t.whole * x }), out = ROOM.less(t, part(0.6), NOW), some = ROOM.less(t, part(0.2), NOW);
  ok(t.band === 'tight' && out.band === 'wide' && near(out.stopped, t.used * 0.6, 0.01) && out.used === t.used && ROOM.less(t, { used: 0, whole: 0 }, NOW) === t, 'whoever is stopped leaves the use a day at once: enough went, and the tight is over', out);
  ok(some.band === 'tight' && some.since === t.since && near(some.over, t.over - t.whole * 0.2, 0.6) && ROOM.binding([some, week(kept({ used: steady(12) }))]) === some, 'too little went: it is tight still, since the same time, and less must go', { was: t.over, is: some.over });
  const as = ROOM.less(t, { used: Math.max(0, t.used - ROOM.RULE.clear * t.lasts), whole: t.over }, NOW); ok(as.band === 'wide' || as.over < 0.5, 'who takes out what the answer asked for is not asked again', as);
}
report();
