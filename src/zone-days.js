'use strict';
// PURE — THE DAYS OF ONE ZONE (row B-6631 unit 4, lane bl-accounts, 主开发 r19523). The Usage window's answer had two clocks: its days were cut
// at UTC midnight, its hours and weekdays by the zone the hub's process runs in. A person in Los Angeles who worked at 16:30 found it under the
// next day, at the hour 16. Now the three are cut by ONE zone, the instance's own (src/server/owner-facts.js zone()), on every road that folds
// the ledger (src/usage-history.js: its rows, its cells, its worker).
// HOW: a row or a cell asks for its instant's place, millions of times in one answer, and an Intl formatter costs microseconds. So the zone's
// distance from UTC is asked twice a UTC day (its start, its end); where the two are the same, the whole day has it, and the rest is arithmetic.
// Only a day on which the clock is changed asks once a quarter of an hour (each zone changes its clock on one, and each distance is a multiple of it).
const { partsOf, validZone } = require('./when-words.js');
const FIRST = 0, LAST = Date.UTC(9998, 11, 31);   // the days this calendar knows: 1970 to 9998. A year of fewer digits is written without its zeros by the runtime, and a day nobody can have used something on is no question worth a walk
const DAY = 864e5, SLOT = 9e5, KEPT_ZONES = 8, KEPT_DAYS = 40000;   // (a hundred years of days: past them, rows with a time that is none)

const MADE = new Map();   // zone → its days (bounded: an instance has one zone, and it is seldom changed)
/** the days of `zone` (an IANA name; one this runtime does not know: UTC) */
function daysOf(zone) {
  const z = validZone(zone) || 'UTC';
  let d = MADE.get(z);
  if (!d) { if (MADE.size >= KEPT_ZONES) MADE.clear(); d = make(z); MADE.set(z, d); }
  return d;
}

function make(zone) {
  const byDay = new Map(), names = new Map();   // UTC day → its distance (ms), or one a quarter of an hour · local day → 'YYYY-MM-DD'
  const ask = (ms) => { const p = partsOf(ms, zone); return Date.parse(`${p.date}T${p.time}:00Z`) - Math.floor(ms / 6e4) * 6e4; };
  const nameOf = (n) => { let s = names.get(n); if (s === undefined) { s = new Date(n * DAY).toISOString().slice(0, 10); if (names.size >= KEPT_DAYS) names.clear(); names.set(n, s); } return s; };
  /** how far the zone's clock is ahead of UTC at `ms` */
  function ahead(ms) {
    if (!(ms >= FIRST - DAY && ms < LAST + 2 * DAY)) return 0;   // a row with a time that is none stands on a UTC day
    const u = Math.floor(ms / DAY);
    let o = byDay.get(u);
    if (o === undefined) {
      const a = ask(u * DAY), b = ask((u + 1) * DAY - 1);
      o = a === b ? a : Array.from({ length: DAY / SLOT }, (_, k) => ask(u * DAY + k * SLOT));
      if (byDay.size >= KEPT_DAYS) byDay.clear();
      byDay.set(u, o);
    }
    return typeof o === 'number' ? o : o[Math.floor((ms - u * DAY) / SLOT)];
  }
  /** an instant's place: { day: 'YYYY-MM-DD', hour: '0'…'23', weekday: '0' (Sunday)…'6' } */
  function at(ms) {
    const t = Math.abs(Number(ms)) <= 8.64e15 ? Number(ms) : 0, local = t + ahead(t), n = Math.floor(local / DAY);
    return { day: nameOf(n), hour: String(Math.floor((local - n * DAY) / 36e5)), weekday: String((((n + 4) % 7) + 7) % 7) };
  }
  /** the first instant of a day ('YYYY-MM-DD'): its midnight, or where the clock is put forward over that, the instant it was put forward. A day the zone left out: the start of the next one. Not a day, or none of this calendar's: null */
  function startOf(day) {
    const l = /^\d{4}-\d{2}-\d{2}$/.test(String(day)) ? Date.parse(`${day}T00:00:00Z`) : NaN;
    if (!(l >= FIRST && l <= LAST) || nameOf(l / DAY) !== String(day)) return null;
    for (let t = l - 15 * 36e5; t < l + 15 * 36e5; t += SLOT) if (t + ahead(t) >= l) return t;   // (no zone is more than 14 hours from UTC)
    return null;
  }
  /** `n` days after a day (before it: a negative one), by the calendar */
  const dayPlus = (day, n) => nameOf(Date.parse(`${day}T00:00:00Z`) / DAY + n);
  /** THE SAME CLOCK TIME `n` days earlier, whatever the clock did between: 23 or 25 hours on the two days a year it is changed. A time that day passed over is the instant it would have been without the
   *  change (its clock reads an hour later); one it had twice is the first of the two */
  function sameClock(ms, n = 1) {
    return whenReads(ms + ahead(ms) - n * DAY, ahead(ms));
  }
  /** the instant at which this zone's clock reads `local` (a time written down as if it were UTC), by the same rule where the clock was changed */
  function whenReads(local, about = ahead(local)) {
    const near = local - about;
    const both = [local - ahead(near - DAY), local - ahead(near + DAY)], real = both.filter((t) => t + ahead(t) === local);
    return real.length ? Math.min(...real) : Math.max(...both);
  }
  return { zone, at, startOf, dayPlus, sameClock, whenReads };
}

/** THE SPANS A SCREEN NAMES (none of them is computed by a page): today so far, the day before up to the same clock time, the last seven days with today, and the seven before them up to the same clock time.
 *  → { from, to }, or null for a name that is none */
function spanOf(name, zone, now) {
  const Z = daysOf(zone), today = Z.at(now).day, back = (n) => Z.startOf(Z.dayPlus(today, -n));
  switch (name) {
    case 'today': return { from: back(0), to: now };
    case 'yesterday': return { from: back(1), to: Z.sameClock(now, 1) };
    case 'week': return { from: back(6), to: now };
    case 'week-before': return { from: back(13), to: Z.sameClock(now, 7) };
    default: return null;
  }
}

module.exports = { daysOf, spanOf };
