#!/usr/bin/env node
// test-usage-days — row B-6631 unit 4 (lane bl-accounts, 主开发 r19523): THE USAGE WINDOW'S DAYS ARE CUT AT THE PERSON'S MIDNIGHT. Until then one answer had two clocks: its days were cut in UTC,
// its hours and weekdays in the zone the hub's process ran in. Now the instance's own zone cuts all three, on each road that folds the ledger, and a page computes no midnight:
//   ① src/zone-days.js against the runtime's own calendar, a quarter of an hour at a time, over the weeks in which a clock is changed: by an hour, by half an hour, at midnight, never;
//   ② a day of 23 hours and one of 25: where they begin, and «the same clock time the day before»;
//   ③ the ledger by its three roads (its rows, its cells, the worker that reads the old rows) against a sum made here, row by row; two zones asked at once;
//   ④ the real route: the setting's zone, a span by its name, whole days, what the answer says of its clock, a name that is none.
// Each with its red. FAST, in process + the fold's own worker; made-up figures. Run: node scripts/test-usage-days.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const ZD = require(path.join(REPO, 'src/zone-days.js')), { UsageHistory } = require(path.join(REPO, 'src/usage-history.js')), OF = require(path.join(REPO, 'src/server/owner-facts.js'));
const ROOT = scratch('usage-days'), MUT = mutantCopies('usage-days', REPO), read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const PLANTS = new Map(); globalThis.__udPlant = (n) => { PLANTS.set(n, (PLANTS.get(n) || 0) + 1); return true; };
const redIf = (n, cond, words, detail) => (PLANTS.get(n) ? ok(cond, words, detail) : console.log(`  ⊘ SKIP: ${words} — NOT JUDGED: its plant was not read`));
const HOUR = 36e5, DAY = 864e5, Q = 9e5, LA = 'America/Los_Angeles', iso = (ms) => new Date(ms).toISOString();

/** the runtime's own calendar, asked anew for each instant: what every figure below is held against */
const CAL = new Map(), WD = { Sun: '0', Mon: '1', Tue: '2', Wed: '3', Thu: '4', Fri: '5', Sat: '6' };
function cal(ms, zone) {
  if (!CAL.has(zone)) CAL.set(zone, new Intl.DateTimeFormat('en-US', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23' }));
  const p = Object.fromEntries(CAL.get(zone).formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: String(Number(p.hour)), weekday: WD[p.weekday], time: `${p.hour}:${p.minute}` };
}
/** …the first instant of a day by it, a quarter of an hour at a time */
const firstOf = (day, zone) => { let t = Date.parse(day + 'T00:00:00Z') - 15 * HOUR; while (cal(t, zone).day < day) t += Q; return t; };

console.log('① a day, an hour and a weekday, against the runtime\'s own calendar');
{
  // the zones of an hour's change, of half an hour's, of a change at midnight, of a distance of 5 h 45 and 5 h 30, of none
  const weeks = [['America/Los_Angeles', '2026-03-05'], ['America/Los_Angeles', '2026-10-29'], ['Australia/Lord_Howe', '2026-04-02'], ['Australia/Lord_Howe', '2026-10-01'], ['America/Havana', '2026-03-05'], ['America/Havana', '2026-10-29'], ['Asia/Kathmandu', '2026-06-01'], ['Asia/Kolkata', '2026-06-01'], ['UTC', '2026-06-01']];
  const run = (Z) => weeks.map(([zone, from]) => {
    const D = Z.daysOf(zone), t0 = Date.parse(from + 'T00:00:00Z'); let n = 0; const off = [];
    for (let t = t0; t < t0 + 7 * DAY; t += Q) for (const ms of [t, t + Q - 1]) { const a = D.at(ms), b = cal(ms, zone); n++; if (a.day !== b.day || a.hour !== b.hour || a.weekday !== b.weekday) off.push([iso(ms), a, b.day, b.time]); }
    return { zone, from, n, off: off.length, first: off[0] || null };
  });
  const r = run(ZD);
  for (const x of r) ok(x.n === 1344 && x.off === 0, `${x.zone}, the week from ${x.from}: all ${x.n} instants stand in the calendar's own day, hour and weekday`, x);
  const src = read('src/zone-days.js');
  const once = run(MUT.load('src/zone-days.js', anchored(src, 'o = a === b ? a : Array.from(', "o = a === b || globalThis.__udPlant('once') ? a : Array.from(", 'once a day'), 'once-a-day'));
  redIf('once', once.filter((x) => x.off > 0).length === 6 && once.slice(6).every((x) => x.off === 0), 'RED CONTROL (the distance asked once a day): each of the six weeks with a change is wrong behind it', once.map((x) => [x.zone, x.from, x.off]));
  const hours = run(MUT.load('src/zone-days.js', anchored(anchored(src, '- Math.floor(ms / 6e4) * 6e4; };', "- Math.floor(ms / 6e4) * 6e4 + (globalThis.__udPlant('whole') ? 0 : 0); return Math.round(ahead0 / 36e5) * 36e5; };", 'whole hours'), 'return Date.parse(`${p.date}T${p.time}:00Z`)', 'const ahead0 = Date.parse(`${p.date}T${p.time}:00Z`)', 'whole hours, the reading'), 'whole-hours'));
  redIf('whole', hours.filter((x) => x.off > 0).map((x) => x.zone).join() === 'Australia/Lord_Howe,Australia/Lord_Howe,Asia/Kathmandu,Asia/Kolkata', 'RED CONTROL (a distance taken for whole hours): the zones of half and three quarters of an hour are wrong', hours.map((x) => [x.zone, x.from, x.off]));
}

console.log('② a day of 23 hours, one of 25');
{
  const D = ZD.daysOf(LA), len = (day) => (D.startOf(D.dayPlus(day, 1)) - D.startOf(day)) / HOUR;
  ok(D.startOf('2026-03-08') === firstOf('2026-03-08', LA) && len('2026-03-07') === 24 && len('2026-03-08') === 23 && len('2026-11-01') === 25 && len('2026-11-02') === 24, 'the day the clock is put forward has 23 hours, the one it is put back has 25, and the days beside them 24', ['2026-03-07', '2026-03-08', '2026-11-01', '2026-11-02'].map(len));
  const HA = ZD.daysOf('America/Havana');   // its clock is put forward AT midnight: that day begins at one
  ok(HA.startOf('2026-03-08') === firstOf('2026-03-08', 'America/Havana') && cal(HA.startOf('2026-03-08'), 'America/Havana').time === '01:00', 'a day whose midnight is left out begins where the clock was put forward', iso(HA.startOf('2026-03-08')));
  ok(D.startOf('2026-02-30') === null && D.startOf('today') === null && D.startOf('') === null, 'what is no day has no beginning');
  // a year being typed into a date field: 0002, 0020, 0202. The walk for such a day once had no end
  const asked = (Z) => { let n = 0; const F = Intl.DateTimeFormat.prototype, real = F.formatToParts; F.formatToParts = function (...a) { if (++n > 5000) throw new Error('a walk without an end'); return real.apply(this, a); }; try { return ['0002-12-22', '0020-12-22', '0202-12-22', '1969-12-31', '9999-12-31'].map((d) => Z.daysOf(LA).startOf(d)); } catch (e) { return e.message; } finally { F.formatToParts = real; } };
  const odd = asked(ZD);
  ok(Array.isArray(odd) && odd.every((x) => x === null), 'a day before 1970 or past 9998 is none of this calendar\'s, and is told so at once', odd);
  const oddx = asked(MUT.load('src/zone-days.js', anchored(anchored(read('src/zone-days.js'), 'if (!(l >= FIRST && l <= LAST) ||', "if ((globalThis.__udPlant('walk'), false) ||", 'no bound'), 't < l + 15 * 36e5; t += SLOT', '; t += SLOT', 'no end').replace('if (!(ms >= FIRST - DAY && ms < LAST + 2 * DAY)) return 0;', ''), 'walk-without-end'));
  redIf('walk', typeof oddx === 'string', 'RED CONTROL (no bound, as it was read): it goes on for thousands of years, on the hub\'s loop', oddx);
  const far = [-62e12, 253e12, 9e15, NaN, undefined, 'x'].map((ms) => D.at(ms).day);
  ok(far.every((d) => typeof d === 'string' && d.length >= 10), 'a row with a time that is none stands on some day, and fails nobody\'s answer', far);
  const at = (day, h, m = 0) => { let t = firstOf(day, LA); while (cal(t, LA).time !== `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`) t += 6e4; return t; };
  const cases = [['2026-03-09', 9, 30, '2026-03-08'], ['2026-03-08', 9, 30, '2026-03-07'], ['2026-11-02', 9, 30, '2026-11-01'], ['2026-11-01', 9, 30, '2026-10-31'], ['2026-06-10', 23, 45, '2026-06-09']];
  const run = (Z) => cases.map(([day, h, m, before]) => { const now = at(day, h, m), s = Z.spanOf('yesterday', LA, now); return { now: `${day} ${h}:${m}`, from: iso(s.from), to: iso(s.to), right: s.from === firstOf(before, LA) && s.to === at(before, h, m) }; });
  const y = run(ZD);
  ok(y.every((x) => x.right), '«yesterday until now» begins at that day\'s own midnight and ends at the same clock time, beside each change too', y);
  const yx = run(MUT.load('src/zone-days.js', anchored(read('src/zone-days.js'), 'function sameClock(ms, n = 1) {', "function sameClock(ms, n = 1) {\n    if (globalThis.__udPlant('minus')) return ms - n * DAY;", 'a day is 24 hours'), 'minus-a-day'));
  redIf('minus', yx.map((x) => x.right).join() === 'true,false,true,false,true', 'RED CONTROL (24 hours taken off): on the day of each change «yesterday until now» is an hour off', yx);
  // a time the day before passed over, and one it had twice
  ok(D.sameClock(at('2026-03-09', 2, 30)) === at('2026-03-08', 3, 30) && D.sameClock(at('2026-11-02', 1, 30)) === at('2026-11-01', 1, 30), 'a clock time that day left out: the instant it would have been; one it had twice: the first of them');
  const now = at('2026-03-10', 14), w = ZD.spanOf('week', LA, now), b = ZD.spanOf('week-before', LA, now), t = ZD.spanOf('today', LA, now);
  ok(t.from === firstOf('2026-03-10', LA) && t.to === now && w.from === firstOf('2026-03-04', LA) && w.to === now && b.from === firstOf('2026-02-25', LA) && b.to === at('2026-03-03', 14) && ZD.spanOf('month', LA, now) === null, 'today, the last seven days with today, and the seven before them until the same clock time; a name that is none is none', { t, w, b });
}

/** a ledger of made-up rows over the days of both changes (old: read by the worker) and the last two days (kept in memory) */
const rows = []; { let k = 0; const NOW = Date.now(); for (const [a, b] of [[Date.UTC(2026, 2, 7), Date.UTC(2026, 2, 10)], [Date.UTC(2026, 9, 31), Date.UTC(2026, 10, 3)], [NOW - 2 * DAY, NOW - 6e4]]) for (let t = a; t < b; t += 17 * 6e4 + 7e3) { k++; rows.push({ ts: t, rid: 'req_days_' + k, mid: 'msg_days_' + k, sid: 's-' + (k % 5), be: 'claude', model: 'claude-opus-5-5', acct: 'sub-one', atype: 'subscription', aname: 'Member One', cwd: '/w', mode: null, host: null, origin: 'main', i: k % 97, o: 3, cw5: 0, cw1: 0, cr: 0, tier: 'standard' }); } }
const ledger = (Mod, tag) => {
  const dir = path.join(ROOT, tag), hist = path.join(dir, 'usage-history'), by = new Map(); fs.mkdirSync(hist, { recursive: true });
  for (const r of rows) { const m = iso(r.ts).slice(0, 7); if (!by.has(m)) by.set(m, []); by.get(m).push(JSON.stringify(r)); }
  for (const [m, l] of by) fs.writeFileSync(path.join(hist, `events-${m}.ndjson`), l.join('\n') + '\n');
  const uh = new Mod({ dataDir: dir, homeDir: dir, resolveAccount: () => ({ type: 'subscription', name: 'Member One' }) }); uh.ledgerWindowMs = 5 * DAY; uh._loadEvents(); return uh;
};
const sumOf = (ans, dim) => Object.fromEntries((ans.groups[dim] || []).map((r) => [r.key, [r.requests, r.input]]).sort((x, y) => (x[0] < y[0] ? -1 : 1)));
const bySum = (zone, dim) => { const o = {}; for (const r of rows) { const k = cal(r.ts, zone)[dim], v = (o[k] = o[k] || [0, 0]); v[0]++; v[1] += r.i; } return Object.fromEntries(Object.entries(o).sort((x, y) => (x[0] < y[0] ? -1 : 1))); };
const wrong = (ans, zone) => ['day', 'hour', 'weekday'].filter((dim) => JSON.stringify(sumOf(ans, dim)) !== JSON.stringify(bySum(zone, dim)));

console.log('③ the ledger, by each road');
{
  const uh = ledger(UsageHistory, 'real'), walks = () => uh._coldWalks || 0;
  ok(uh._evCache.cold.n > 300 && uh._evCache.cells.n > 0, 'the scene: the old rows are kept on the disk alone, and the cells are built', { cold: uh._evCache.cold.n, cells: uh._evCache.cells.n });
  for (const zone of [LA, 'Asia/Kathmandu', 'Australia/Lord_Howe']) {
    const before = walks(), a = { rows: wrong(uh.aggregate({ zone }), zone), cells: wrong(await uh.aggregateCells({ zone }), zone), worker: wrong(await uh.aggregateAsync({ zone, rows: true }), zone) };
    ok(!a.rows.length && !a.cells.length && !a.worker.length, `${zone}: each day, hour and weekday holds the calendar's own rows, by the rows, by the cells and by the worker that reads the old ones`, { ...a, walks: walks() - before });
  }
  const both = async (u, rows) => { const [la, ka] = await Promise.all([u.aggregateAsync({ zone: LA, rows }), u.aggregateAsync({ zone: 'Asia/Kathmandu', rows })]); return [wrong(la, LA).length, wrong(ka, 'Asia/Kathmandu').length]; };
  const b1 = await both(uh, false), b2 = await both(uh, true);
  ok(b1.join() === '0,0' && b2.join() === '0,0', 'two zones asked at the same moment, by the cells and by the rows: each has its own answer', { b1, b2 });
  const SRC = read('src/usage-history.js');
  const x = ledger(MUT.load('src/usage-history.js', anchored(SRC, 'days: daysOf(zone), teams:', "days: daysOf(globalThis.__udPlant && globalThis.__udPlant('utc') ? 'UTC' : zone), teams:", 'cut in UTC'), 'cut-in-utc').UsageHistory, 'utc');
  const xr = wrong(x.aggregate({ zone: LA }), LA), xc = wrong(await x.aggregateCells({ zone: LA }), LA);
  redIf('utc', xr.join() === 'day,hour,weekday' && xc.join() === 'day,hour,weekday', 'RED CONTROL (cut in UTC, as the days were): all three are another calendar\'s, on both roads', { xr, xc });
  const y = ledger(MUT.load('src/usage-history.js', anchored(SRC, "opts.early ? 'early' : null, opts.zone || null,", "opts.early ? 'early' : null, (globalThis.__udPlant('key'), null),", 'one flight for both'), 'one-flight').UsageHistory, 'flight');
  const kx = await both(y, false);
  redIf('key', kx[1] > 0, 'RED CONTROL (the zone not part of what makes two asks one): the second is handed the first one\'s days', kx);
  const z = ledger(MUT.load('src/usage-history.js', anchored(SRC, 'JSON.stringify([opts.zone || null, opts.from', "JSON.stringify([(globalThis.__udPlant('key2'), null), opts.from", 'one flight for both rows'), 'one-row-flight').UsageHistory, 'flight2'), kz = await both(z, true);
  redIf('key2', kz[1] > 0, 'RED CONTROL (…on the road of the rows): the same', kz);
}

console.log('④ the route');
{
  const handlers = {}, fake = new Proxy({}, { get: (_t, verb) => (p, ...fns) => { handlers[String(verb).toUpperCase() + ' ' + p] = fns[fns.length - 1]; } });
  const mount = (Mod, uh) => { Mod.create({ app: fake, rootDir: REPO, engine: {}, serverSetting: () => undefined, getUsageHistory: () => uh, getAccounts: () => ({}), getHosts: () => ({}), getMounts: () => ({}), getTelemetry: () => ({}), getLoginExpiryWatch: () => null }); return handlers['GET /api/usage-stats']; };
  const uh = ledger(UsageHistory, 'route'); uh.scan = () => { }; uh.figuresSettled = async () => null; uh.walkTold = () => ({});
  const ask = async (h, query) => { let code = 200, body = null; await h({ query, on() { } }, { writableEnded: false, status(c) { code = c; return this; }, json(b) { body = b; return this; } }); return { code, body }; };
  const ROUTE = 'src/server/account-usage-routes.js', route = mount(require(path.join(REPO, ROUTE)), uh);
  let zone = LA; OF.configure({ setting: (k) => (k === 'instance.timezone' ? zone : undefined) });
  const long = await ask(route, { fromDay: '2026-11-01', toDay: '2026-11-01' }), short = await ask(route, { fromDay: '2026-03-08', toDay: '2026-03-08' }), c = long.body.clock;
  ok(c.zone === LA && c.from === firstOf('2026-11-01', LA) && (c.to + 1 - c.from) / HOUR === 25 && sumOf(long.body, 'day')['2026-11-01'][0] === bySum(LA, 'day')['2026-11-01'][0] && Object.keys(sumOf(long.body, 'day')).length === 1, 'one whole day by its name, 25 hours long: all of its rows and no other\'s', { c, got: sumOf(long.body, 'day') });
  ok((short.body.clock.to + 1 - short.body.clock.from) / HOUR === 23 && JSON.stringify(sumOf(short.body, 'day')) === JSON.stringify({ '2026-03-08': bySum(LA, 'day')['2026-03-08'] }), '…and one of 23 hours', short.body.clock);
  const all = await ask(route, {}), a = all.body.clock, today = cal(a.now, LA).day;
  ok(a.today.day === today && a.today.from === firstOf(today, LA) && cal(a.today.until, LA).day > today && cal(a.today.until - 1, LA).day === today && a.from === null && a.first === cal(rows[0].ts, LA).day && a.last === cal(rows[rows.length - 1].ts, LA).day && /^America\/Los_Angeles \(P/.test(a.words) && a.days.from === null && c.days.from === '2026-11-01' && c.days.to === '2026-11-01' && !wrong(all.body, LA).length, 'each answer says its zone, the day it is there with its first instant and the first of the next day, and the first and the last day it holds', a);
  const spans = {}; for (const s of ['today', 'yesterday', 'week', 'week-before']) { const r = await ask(route, { span: s }), k = r.body.clock, want = ZD.spanOf(s, LA, k.now); spans[s] = r.code === 200 && k.from === want.from && k.to === want.to; }
  ok(Object.values(spans).every(Boolean), 'a span by its name: the hub says from when to when', spans);
  zone = 'Asia/Kathmandu'; const ka = await ask(route, {}); zone = LA;
  ok(ka.body.clock.zone === ZD.daysOf('Asia/Kathmandu').zone && ka.body.clock.zone !== LA && !wrong(ka.body, 'Asia/Kathmandu').length, 'the setting changed: the next answer is cut by it', ka.body.clock);
  const no = [await ask(route, { span: 'fortnight' }), await ask(route, { span: '' }), await ask(route, { fromDay: '2026-02-30' }), await ask(route, { fromDay: '0002-12-22' }), await ask(route, { fromDay: '' }), await ask(route, { fromDay: '2026-03-08', toDay: '9999-12-31' })];
  ok(no.every((r) => r.code === 400 && typeof r.body.error === 'string' && !r.body.groups), 'a name or a day that is none is refused by name, never answered as «all time»', no.map((r) => [r.code, r.body.error]));
  const x = mount(MUT.load(ROUTE, anchored(read(ROUTE), 'base.to = Z.startOf(Z.dayPlus(q.toDay, 1)) - 1;', "base.to = (globalThis.__udPlant('24h'), Z.startOf(q.toDay)) + 864e5 - 1;", 'a day is 24 hours'), 'day-of-24'), uh), xl = await ask(x, { fromDay: '2026-11-01', toDay: '2026-11-01' });
  redIf('24h', sumOf(xl.body, 'day')['2026-11-01'][0] < bySum(LA, 'day')['2026-11-01'][0], 'RED CONTROL (a day taken for 24 hours): its last hour is missing', { got: sumOf(xl.body, 'day'), want: bySum(LA, 'day')['2026-11-01'] });
}

report();
