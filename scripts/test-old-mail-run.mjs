#!/usr/bin/env node
// test-old-mail-run — r9873 U2 (lane lg-providers; 主开发 r10280: the ten lines as written, with its rulings): THE OLDER MAILS' RUN's
// STEPPER, PURE (src/old-mail-run.js). No file, no vendor, no clock of its own: every leg below is a PLACED ORDER of answers, counts and
// instants, and every law has its RED (a copy of the module with ONE named edit, written outside the tree).
//   ① L1 the owed judge: owed by the adapter's own answer, never when a part is kept or an end stands; a part trimmed later is owed
//     again (RED: «kept» kept as an end — a trimmed mail done for good)
//   ② M3 the one table: ok / end / hold / odd, the vendor's own 404 «gone», a 5xx ODD (RED: a 5xx held plainly — ③ wedges); 主开发 r10363
//     (2) an unknown hold or end FAILS CLOSED as a hold (RED: today's form — it falls to odd), (3) the provider's quota and rate reasons
//     (named as its pages spell them) and a refusal with no reason are holds (REDS: quotaExceeded struck; a bare 403 struck)
//   ③ M4 one mail never wedges the run: «500 for one id always, 200 for the rest», driven by the module's OWN verdicts (nextOf, its wait
//     and its time — no pause of the driver's): that mail is ASKED EXACTLY THREE TIMES with three live reads, in three passes ≥ 15 min
//     apart, ends «refused», the run ends, its end line written ONCE (REDS: today's form — no gate before the ask: the storm; a copy
//     keeping only the once-a-pass check — the asks minutes apart; a 5xx held — the run wedged; afterOdd counting every reply)
//   ④ M5 the place stops at the first mail without an end; the end only when every mail has one, written once (REDS: an end written with a
//     mail owed; a place past an unfinished mail)
//   ⑤ L7 the order: waits only behind a person's walk or a READY file, then the limit, the share (the whole ask's cost) and the pace (RED:
//     a copy that asks beside a READY file)
//   ⑥ L8 coverage by the THREAD's labels (RED, as a caller: a per-message judge drops the person's own sent reply)
//   ⑦ L10 one account at a time, six asks a minute a hub; a HELD account gives up the place (r10363 (4)) (REDS: a second account let in;
//     a seventh ask; a held account keeping the place)
//   ⑧ the L1 fact from the vendor's reply: four cases (RED: an empty plain part judged «plain»)
//   U3a (主开发 r10434, the ruled ten lines' pure part): ① the state's side fails closed — an end name this build does not know is an end
//     (RED: today's form, the name asked again); ② null fields are absent, the adapter's own code is handed over, the scope row's two
//     unquoted names dropped (REDS: null read as a field; the code ignored; the old scope row); ③b a refusal on ONE mail ends it «refused»;
//     ③c (iii) the same unnamed refusal on three different mails in a row is the ACCOUNT's — the run holds by its words, the row's strikes
//     not counted (RED: today's form, the mailbox walked to its end, every mail «refused»); ⑦ the account let in becomes the running one
//     (RED: today's form, two accounts at once); ⑨ a strike time later than now counts as now (RED: the wait as long as the clock was set
//     back); ⑩ the earliest time by a fold over a million owed mails (RED: a spread — it throws)
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const REL = 'src/old-mail-run.js';
const SRC = fs.readFileSync(path.join(REPO, REL), 'utf8');
const M = require(path.join(REPO, REL));
const MUT = mutantCopies('old-mail-run', REPO);
const copy = (a, b, what, tag) => MUT.load(REL, anchored(SRC, a, b, what), `omr-${tag}`);
const J = (x) => JSON.stringify(x);

try {
console.log('① L1 the owed judge');
{
  const owed = (mod) => ({
    plain: mod.owedOf({ maybe: true }), notMaybe: mod.owedOf({ maybe: false }), kept: mod.owedOf({ maybe: true, keptPart: true }),
    ends: M.ENDS.map((end) => mod.owedOf({ maybe: true, end })), trimmedAgain: mod.owedOf({ maybe: true, keptPart: false, end: null }),
    unknownEnd: mod.owedOf({ maybe: true, end: 'renamed-end' }), noEnd: mod.owedOf({ maybe: true, end: '' }),
  });
  const t = owed(M);
  ok(t.plain && !t.notMaybe && !t.kept && t.ends.every((x) => x === false) && t.trimmedAgain && !M.ENDS.includes('kept'), 'a mail is owed by the adapter\'s own answer while no part is kept and no end of its own stands; a part kept later trimmed (no part in the ledger now, no row of its own) is OWED AGAIN — «kept» is never an end', t);
  // r10434 (U3a, line 3): THE STATE's SIDE FAILS CLOSED — its four readers take an end name this build does not know as an END
  const side = (mod) => ({ owed: mod.owedOf({ maybe: true, end: 'renamed-end' }), next: mod.nextOf([{ end: 'renamed-end', mail: {} }, { mail: {} }], { pass: 1, now: 0 }), place: mod.placeOf([{ end: 'renamed-end' }, { keptPart: true }]), end: mod.endOf([{ end: 'renamed-end' }, { keptPart: true }]) });
  const f = side(M);
  ok(!f.owed && f.next.ask === 1 && f.place === 2 && f.end.done === true && f.end.counts['renamed-end'] === 1 && f.end.counts.kept === 1 && t.noEnd === true,
    'a mail ended under a name this build does not know (a typo, a name a newer build wrote) is never asked again: owedOf, nextOf, placeOf and endOf read ANY end string as an end, and the end line counts it under its own name', f);
  const r = side(copy("function hasEnd(end) { return typeof end === 'string' && end !== ''; }", 'function hasEnd(end) { return ENDS.includes(end); }', 'the state read by the known names only (today\'s form)', 'state-open'));
  ok(r.owed === true && r.next.ask === 0 && r.place === 0 && r.end.done === false, 'RED (today\'s form: only the known names are ends): the renamed end is owed, handed out again first, the place stands at it and the end is never written — the leg above would go red', r);
}
console.log('② M3 the one table');
{
  const C = (a) => M.classify(a);
  const rows = {
    ok: C({ ok: true }), gone: C({ status: 404 }), plainFound: C({ end: 'plain-found' }), over: C({ end: 'over' }), removed: C({ end: 'removed' }), outside: C({ end: 'outside' }),
    refusedAsAnswer: C({ end: 'refused' }), signin: C({ status: 401 }), minute: C({ status: 429 }), minute403: C({ status: 403, reason: 'userRateLimitExceeded' }),
    day: C({ status: 403, reason: 'dailyLimitExceeded' }), scope: C({ status: 403, reason: 'ACCESS_TOKEN_SCOPE_INSUFFICIENT' }), limit: C({ hold: 'limit-set' }), disk: C({ hold: 'disk-low' }),
    s500: C({ status: 500 }), s503: C({ status: 503 }), net: C({ error: 'ECONNRESET' }), s400: C({ status: 400 }), s403other: C({ status: 403, reason: 'someOtherReason' }),
  };
  const is = (x, cls, why) => x.cls === cls && (why === undefined || x.why === why);
  ok(is(rows.ok, 'ok') && is(rows.gone, 'end', 'gone') && is(rows.plainFound, 'end', 'plain-found') && is(rows.over, 'end', 'over') && is(rows.removed, 'end', 'removed') && is(rows.outside, 'end', 'outside')
    && is(rows.signin, 'hold', 'signin-dead') && is(rows.minute, 'hold', 'rate-minute') && is(rows.minute403, 'hold', 'rate-minute') && is(rows.day, 'hold', 'rate-day')
    && is(rows.scope, 'hold', 'scope-narrowed') && is(rows.limit, 'hold', 'limit-set') && is(rows.disk, 'hold', 'disk-low')
    && is(rows.s500, 'odd') && is(rows.s503, 'odd') && is(rows.net, 'odd', 'no-answer') && is(rows.s400, 'odd') && is(rows.s403other, 'odd', 'refused') && rows.s403other.refusal === true && rows.s403other.words === 'someOtherReason',
    'ONE TABLE: ok; END gone (the vendor\'s own 404), plain-found, over, removed, outside; HOLD sign-in, the minute\'s and the day\'s rate, the scope, the limit, the disk; ODD a 5xx, a transport failure, a 400, and a refusal no row names — marked a refusal with its own words (M4\'s road: the live read decides)', rows);
  // r10434 (U3a, lines 3 and 4): an absent field and a null one are both absent; the ADAPTER's own code is handed over, never re-typed
  const u = {
    nulls500: C({ code: null, status: 500, reason: null, hold: null, end: null }), nulls404: C({ status: 404, hold: null, end: null }), setNotName: C({ hold: 5 }),
    notFound: C({ code: 'not-found' }), expired: C({ code: 'auth-expired' }), limited: C({ code: 'rate-limited' }), limitedDay: C({ code: 'rate-limited', reason: 'dailyLimitExceeded' }),
    forbidden: C({ code: 'forbidden', status: 403 }), transport: C({ code: 'transport' }), vendor: C({ code: 'vendor-error', status: 502 }),
    insufficient: C({ status: 403, reason: 'insufficientPermissions' }), forbiddenName: C({ code: 'forbidden', status: 403, reason: 'forbidden' }), domainPolicy: C({ code: 'forbidden', status: 403, reason: 'domainPolicy' }),
  };
  ok(is(u.nulls500, 'odd', 'http-500') && is(u.nulls404, 'end', 'gone') && is(u.setNotName, 'hold', 'unknown-hold') && is(u.notFound, 'end', 'gone') && is(u.expired, 'hold', 'signin-dead') && is(u.limited, 'hold', 'rate-minute')
    && is(u.limitedDay, 'hold', 'rate-day') && is(u.forbidden, 'odd', 'refused') && u.forbidden.words === '' && is(u.transport, 'odd', 'no-answer') && is(u.vendor, 'odd', 'http-502')
    && is(u.insufficient, 'odd', 'refused') && is(u.forbiddenName, 'odd', 'refused') && is(u.domainPolicy, 'hold', 'scope-narrowed'),
    'a caller that fills every field with null turns nothing into a hold; the adapter\'s own judgement decides (not-found: gone; auth-expired: the sign-in; rate-limited: the minute, or the day by its reason; forbidden: M4\'s road; transport: no answer); insufficientPermissions and forbidden — no Gmail page gives them, the one Google page that spells both gives ONE resource\'s access — take M4\'s road, the scope row keeps domainPolicy and ACCESS_TOKEN_SCOPE_INSUFFICIENT', u);
  const nullField = copy("  if (a.end != null) return { cls: 'hold', why: 'unknown-end', name: String(a.end) };", "  if (a.end !== undefined) return { cls: 'hold', why: 'unknown-end', name: String(a.end) };", 'a null field read as set (today\'s form)', 'null-field');
  const noCode = copy('  if (code === \'rate-limited\' || st === 429 || st === 403) {', '  if (st === 429 || st === 403) {', 'the adapter\'s code ignored', 'no-code');
  const oldScope = copy("const SCOPE_REASONS = Object.freeze(['domainPolicy', 'ACCESS_TOKEN_SCOPE_INSUFFICIENT']);", "const SCOPE_REASONS = Object.freeze(['insufficientPermissions', 'forbidden', 'domainPolicy']);", 'the old scope row (today\'s form)', 'old-scope');
  ok(nullField.classify({ code: null, status: 500, reason: null, hold: null, end: null }).cls === 'hold' && noCode.classify({ code: 'rate-limited' }).cls === 'odd' && oldScope.classify({ status: 403, reason: 'insufficientPermissions' }).cls === 'hold',
    'REDS (today\'s forms): a null field read as a set one — every reply held, the run never moves; the adapter\'s «rate-limited» ignored — a rate limit strikes a mail; the old scope row — a refusal of one resource holds the whole run — the leg above would go red');
  // r10363 (2): FAIL CLOSED — a hold or an end the table does not know is a HOLD by name, never an odd answer that strikes every mail
  const closed = { oddHold: C({ hold: 'no-such-hold' }), oddEnd: C({ end: 'no-such-end' }), refusedAsAnswer: C({ end: 'refused' }) };
  ok(is(closed.oddHold, 'hold', 'unknown-hold') && closed.oddHold.name === 'no-such-hold' && is(closed.oddEnd, 'hold', 'unknown-end') && is(closed.refusedAsAnswer, 'hold', 'unknown-end'),
    'an UNKNOWN hold name (a typo, a new hub-side hold with no row) and an unknown end — «refused» handed in as an answer among them — are HOLDS by name (fail closed), never odd', closed);
  const loose2 = copy("  if (a.hold != null) return { cls: 'hold', why: 'unknown-hold', name: String(a.hold) };\n", '', 'an unknown hold falls to odd (today\'s form)', 'unknown-hold');
  ok(loose2.classify({ hold: 'no-such-hold' }).cls === 'odd', 'RED (today\'s form: an unknown hold falls through): it reads ODD — with a good live read every mail is struck for a hub-side reason — the leg above would go red');
  // r10363 (3): THE PROVIDER's quota and rate refusals — each name as its published pages spell it — and a refusal with no reason: HOLDS
  const q = {
    quota: C({ status: 403, reason: 'quotaExceeded' }), resQuota: C({ status: 403, reason: 'RESOURCE_QUOTA_EXCEEDED' }), rateUpper: C({ status: 403, reason: 'RATE_LIMIT_EXCEEDED' }),
    exhausted: C({ status: 429, reason: 'RESOURCE_EXHAUSTED' }), exhausted403: C({ status: 403, reason: ['RESOURCE_EXHAUSTED'] }), legacyList: C({ status: 403, reason: ['someOtherReason', 'rateLimitExceeded'] }),
    domainPolicy: C({ status: 403, reason: 'domainPolicy' }), bare403: C({ status: 403 }), bare429: C({ status: 429 }), lowerCase: C({ status: 403, reason: 'ratelimitexceeded' }),
  };
  ok(is(q.quota, 'hold', 'rate-day') && is(q.resQuota, 'hold', 'rate-day') && is(q.rateUpper, 'hold', 'rate-minute') && is(q.exhausted, 'hold', 'rate-minute') && is(q.exhausted403, 'hold', 'rate-minute')
    && is(q.legacyList, 'hold', 'rate-minute') && is(q.domainPolicy, 'hold', 'scope-narrowed') && is(q.bare403, 'odd', 'refused') && q.bare403.refusal === true && is(q.bare429, 'hold', 'rate-minute') && is(q.lowerCase, 'odd'),
    'a spent quota (quotaExceeded, RESOURCE_QUOTA_EXCEEDED) holds for the day; the rate answers in either spelling (rateLimitExceeded, RATE_LIMIT_EXCEEDED, RESOURCE_EXHAUSTED) hold for the minute, a reason among several counts; the domain\'s policy holds; a 403 with NO reason goes M4\'s road (r10431 (4): the live read decides — ③b, ③c); a name spelled otherwise than the provider spells it is not guessed', q);
  const noQuota = copy("const RATE_DAY_REASONS = Object.freeze(['dailyLimitExceeded', 'quotaExceeded', 'RESOURCE_QUOTA_EXCEEDED']);", "const RATE_DAY_REASONS = Object.freeze(['dailyLimitExceeded']);", 'the spent-quota names dropped (today\'s form)', 'no-quota');
  ok(noQuota.classify({ status: 403, reason: 'quotaExceeded' }).cls === 'odd', 'RED (today\'s form: a spent quota read as odd): it would strike mails for a refusal of the account — the leg above would go red');
  const ODD_LINE = "  return { cls: 'odd', why: code === 'transport' ? 'no-answer' : Number.isFinite(st) && st > 0 ? `http-${st}` : 'no-answer' };";
  const held = copy(ODD_LINE, "  if (st >= 500) return { cls: 'hold', why: 'vendor-5xx' };\n" + ODD_LINE, 'a 5xx held plainly', 'hold-5xx');
  ok(held.classify({ status: 500 }).cls === 'hold', 'RED (a copy holding on a 5xx): the table reads it a hold — ③ below shows the wedge it makes');
}
console.log('③ M4 one mail never wedges the run: «500 for one id always, 200 for the rest»');
// THE DRIVER (the leg's stand-in for U3's wiring) does ONLY what the module says: nextOf names the next ask and its pass, or the wait and
// its time; classify judges the reply; afterOdd judges an odd one after the live read. The placed clock moves ten seconds an ask (six a
// minute a hub); a wait moves it to the module's own `until` — the driver never pauses on its own.
const runScene = (mod, { order, answerOf, maxSteps = 200 }) => {
  let now = 0, pass = 1, written = false, endWrites = 0, held = null, streak = null;
  const list = order.map((id) => ({ id, keptPart: false, end: null, mail: {} }));
  const asks = [], strikes = [], waits = [];
  for (let guard = 0; guard < maxSteps; guard++) {
    const e = mod.endOf(list, { written });
    if (e.write) { endWrites++; written = true; }
    if (e.done) return { asks, strikes, waits, endWrites, held, done: true, counts: e.counts, list };
    const v = mod.nextOf(list, { pass, now });
    if (v.wait) { waits.push({ ...v, at: now }); if (!(v.until > now)) return { asks, strikes, waits, endWrites, held, done: false, stuck: true }; now = v.until; continue; }
    pass = v.pass;
    const m = list[v.ask];
    asks.push({ id: m.id, pass, now });
    now += 10e3;
    const c = mod.classify(answerOf(m.id));
    if (c.cls === 'ok') m.keptPart = true;
    else if (c.cls === 'end') m.end = c.why;
    else if (c.cls === 'hold') { held = c.why; return { asks, strikes, waits, endWrites, held, done: false, list }; }   // a hold stops the run where it is
    streak = mod.streakOf ? mod.streakOf(streak, c) : null;   // r10434 (iii): any answer but an unnamed refusal breaks the row
    if (c.cls === 'odd') {
      asks.push({ id: 'live', of: m.id, pass, now }); now += 10e3;   // r10280 (2): the account's cheapest read, only after an odd reply, inside the run's asks
      const before = (m.mail && m.mail.strikes) || 0;
      const r = mod.afterOdd(m.mail, { liveOk: true, pass, now, id: m.id, c, streak });
      if (r.next === 'hold') {   // the account's own hold: the row's earlier mails written back as they stood, the run stops where it is
        for (const [id, was] of Object.entries(r.restore || {})) list.find((x) => x.id === id).mail = was;
        held = r.why;
        return { asks, strikes, waits, endWrites, held, words: r.words, done: false, list };
      }
      streak = r.streak;
      if ((r.mail.strikes || 0) > before) strikes.push({ id: m.id, pass, now });
      m.mail = r.mail;
      if (r.next === 'refused') m.end = 'refused';
    }
  }
  return { asks, strikes, waits, endWrites, held, done: false, list };
};
{
  const order = ['m1', 'm2', 'm3', 'm4', 'm5'];
  const answerOf = (id) => (id === 'm3' ? { status: 500 } : { ok: true });
  const of = (t) => { const a3 = t.asks.filter((x) => x.id === 'm3'); return { a3, live: t.asks.filter((x) => x.id === 'live' && x.of === 'm3'), gaps: a3.slice(1).map((x, i) => x.now - a3[i].now), passes: a3.map((x) => x.pass) }; };
  const t = runScene(M, { order, answerOf }), o = of(t);
  ok(t.done && t.endWrites === 1 && t.counts.kept === 4 && t.counts.refused === 1 && !t.held && o.a3.length === 3 && o.live.length === 3 && new Set(o.passes).size === 3 && o.gaps.every((g) => g >= M.STRIKE_GAP_MS)
    && t.waits.length >= 2 && t.waits.every((w) => w.wait === 'set-aside' && w.until > w.at),
    `the 500-always mail is ASKED EXACTLY THREE TIMES (${o.a3.length}) with three live reads (${o.live.length}), in passes ${o.passes.join(', ')}, ${o.gaps.map((g) => `${(g / 60e3).toFixed(1)} min`).join(' and ')} apart; between them only it was left and THE RUN WAITED, asking nothing, by the module's own verdict and time (${t.waits.length} waits); the other four kept; the run ENDS, its end line written once (${t.endWrites})`, { counts: t.counts, asks: t.asks.length, waits: t.waits });
  const storm = runScene(copy('      if (mayAsk(x.mail, { pass: p, now }).go === true) return { ask: i, pass: p };', '      return { ask: i, pass: p };', 'no gate before the ask (today\'s form)', 'no-gate'), { order, answerOf }), os = of(storm);
  ok(os.a3.length > 3 * 5, `RED (today's form: no verdict before the ask — the place hands the set-aside mail back): m3 asked ${os.a3.length} times with ${os.live.length} live reads in ${storm.asks.length} asks (the scene's bound), ${storm.done ? 'refused at last' : 'never ended'} — the leg above would go red`, { done: storm.done, passes: [...new Set(os.passes)] });
  const hurried = runScene(copy("  if (Number(now) < until) return { wait: 'set-aside', until, why: 'gap' };\n", '', 'the once-a-pass check alone (no gap)', 'no-gap'), { order, answerOf }), oh = of(hurried);
  ok(hurried.done && oh.a3.length === 3 && oh.gaps.some((g) => g < M.STRIKE_GAP_MS), `RED (a copy keeping only the once-a-pass check): m3 refused with its asks ${oh.gaps.map((g) => `${g / 1e3} s`).join(' and ')} apart — a bad minute at the vendor ends a mail for good — the leg above would go red`, { gaps: oh.gaps });
  const ODD_LINE = "  return { cls: 'odd', why: code === 'transport' ? 'no-answer' : Number.isFinite(st) && st > 0 ? `http-${st}` : 'no-answer' };";
  const wedged = runScene(copy(ODD_LINE, "  if (st >= 500) return { cls: 'hold', why: 'vendor-5xx' };\n" + ODD_LINE, 'a 5xx held plainly', 'wedge'), { order, answerOf });
  ok(!wedged.done && wedged.held === 'vendor-5xx', `RED (a copy holding on a 5xx): the run holds on m3 and never ends (held «${wedged.held}») — the leg above would go red`, { held: wedged.held });
  const gap = M.afterOdd({ strikes: 1, lastStrikeAt: 0, lastStrikePass: 1 }, { liveOk: true, pass: 2, now: 5 * 60e3 }), same = M.afterOdd({ strikes: 1, lastStrikeAt: 0, lastStrikePass: 2 }, { liveOk: true, pass: 2, now: 99e6 }), down = M.afterOdd({ strikes: 2 }, { liveOk: false, pass: 3, now: 99e6 });
  ok(gap.next === 'aside' && gap.mail.strikes === 1 && gap.notBefore === M.STRIKE_GAP_MS && same.next === 'aside' && same.mail.strikes === 1 && down.next === 'hold' && down.why === 'account-unanswered' && down.mail.strikes === 2,
    'afterOdd itself (a caller that asked past the gate): a reply inside the gap or in the strike\'s own pass counts nothing and names the instant it may count (notBefore); a live read that fails is a HOLD and counts nothing', { gap, same, down });
  const every = copy('  const counts = mayAsk(m, { pass, now }).go === true;', '  const counts = true;', 'afterOdd counting every reply', 'counts-all');
  ok(every.afterOdd({ strikes: 1, lastStrikeAt: 0, lastStrikePass: 1 }, { liveOk: true, pass: 2, now: 5 * 60e3 }).mail.strikes === 2, 'RED (a copy whose afterOdd counts every reply): the reply inside the gap strikes — the leg above would go red');
  const v = { fresh: M.nextOf([{ keptPart: true }, { mail: {} }], { pass: 1, now: 0 }), aside: M.nextOf([{ mail: { strikes: 1, lastStrikeAt: 0, lastStrikePass: 1 } }, { mail: {} }], { pass: 1, now: 60e3 }), only: M.nextOf([{ mail: { strikes: 1, lastStrikeAt: 0, lastStrikePass: 1 } }, { keptPart: true }], { pass: 1, now: 60e3 }), due: M.nextOf([{ mail: { strikes: 1, lastStrikeAt: 0, lastStrikePass: 1 } }], { pass: 1, now: M.STRIKE_GAP_MS }), done: M.nextOf([{ end: 'gone' }, { keptPart: true }], { pass: 4, now: 0 }) };
  ok(v.fresh.ask === 1 && v.fresh.pass === 1 && v.aside.ask === 1 && v.aside.pass === 1 && v.only.wait === 'set-aside' && v.only.until === M.STRIKE_GAP_MS && v.due.ask === 0 && v.due.pass === 2 && v.done.done === true && M.placeOf([{ mail: { strikes: 1, lastStrikeAt: 0, lastStrikePass: 1 } }, { mail: {} }]) === 0,
    'nextOf passes a mail set aside by (the next owed one is asked), waits — asking nothing — till the earliest may be asked when only such mails are left, asks it in the NEXT pass at its time, and is done when every mail has its end; the place kept for a restart stays AT the set-aside mail', v);
}
console.log('③b one mail refused, the rest kept: the refusal is that mail\'s');
{
  const order = ['m1', 'm2', 'm3', 'm4', 'm5'];
  const t = runScene(M, { order, answerOf: (id) => (id === 'm3' ? { code: 'forbidden', status: 403 } : { ok: true }) });
  const a3 = t.asks.filter((x) => x.id === 'm3');
  ok(t.done && !t.held && t.counts.refused === 1 && t.counts.kept === 4 && a3.length === 3, `a refusal with NO reason on ONE mail, the others kept, the account's live read answering: that mail is struck on three separate visits (${a3.length} asks) and ends «refused»; the run ends (r10431 (4): the rule that ends it for that mail)`, { counts: t.counts, held: t.held });
}
console.log('③c (iii) the same unnamed refusal on three different mails in a row is the ACCOUNT\'s');
{
  const order = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'];
  const answerOf = () => ({ code: 'forbidden', status: 403, reason: 'bodiesBarredByPolicy' });   // the heavy read refused under a reason no row names; the cheap live read still answers
  const t = runScene(M, { order, answerOf });
  const mails = t.asks.filter((x) => x.id !== 'live'), lives = t.asks.filter((x) => x.id === 'live');
  ok(!t.done && t.held === 'account-refused' && t.words === 'bodiesBarredByPolicy' && mails.length === 3 && lives.length === 3 && t.list.every((x) => x.end === null && !((x.mail && x.mail.strikes) > 0)),
    `the run HOLDS by the refusal's own words («${t.words}») after three different mails in a row (${mails.length} asks, ${lives.length} live reads); no mail ended «refused», and the row's strikes are not counted (each mail as it stood)`, { held: t.held, strikes: t.list.map((x) => x.mail) });
  const walked = runScene(copy("  if (row && row.ids.length + 1 >= STREAK_AT) return { mail: m, next: 'hold', why: 'account-refused', words, restore: row.before, streak: null };\n", '', 'no row rule (today\'s form)', 'no-row'), { order, answerOf });
  ok(walked.done && walked.counts.refused === order.length, `RED (today's form: no row rule): the mailbox is walked to its end and EVERY mail ends «refused» (${walked.counts && walked.counts.refused} of ${order.length}, ${walked.asks.filter((x) => x.id !== 'live').length} asks for nothing) — the leg above would go red`);
  const mixed = runScene(M, { order, answerOf: (id) => (id === 'm2' ? { code: 'forbidden', status: 403, reason: 'otherWords' } : answerOf(id)) });
  ok(mixed.held !== 'account-refused' || mixed.asks.filter((x) => x.id !== 'live').length > 3, 'a row is the SAME refusal: different words break it (no hold after m1, m2, m3)', { held: mixed.held });
}
console.log('④ M5 the place and the end');
{
  const order = [{ keptPart: true }, { end: 'gone' }, {}, { keptPart: true }];
  const e1 = M.endOf(order), all = [{ keptPart: true }, { end: 'refused' }, { end: 'plain-found' }], e2 = M.endOf(all), e3 = M.endOf(all, { written: true });
  ok(M.placeOf(order) === 2 && !e1.done && !e1.write && M.placeOf(all) === 3 && e2.done && e2.write && e2.counts.kept === 1 && e2.counts.refused === 1 && e2.counts['plain-found'] === 1 && e3.done && !e3.write,
    'the place stops at the first mail with no end (2); no end while one mail is owed; when every mail has its own end the end is written — ONCE (a second ask of it writes nothing)', { e1, e2, e3 });
  const early = copy('    else done = false;\n', '', 'an owed mail counted done', 'early-end');
  ok(early.endOf(order).write === true, 'RED (a copy counting an owed mail as done): the end written with a mail still owed — the leg above would go red');
  const past = copy('if (!(x.keptPart === true || hasEnd(x.end))) return i;', 'if (false) return i;', 'the place past an unfinished mail', 'place-past');
  ok(past.placeOf(order) === 4, `RED (a copy whose place runs past an unfinished mail): ${past.placeOf(order)} — the leg above would go red`);
}
console.log('⑤ L7 the order');
{
  const V = (o) => M.orderVerdict(o);
  const t = { walk: V({ personWalk: true, shareLeft: 999 }), ready: V({ readyFile: true, shareLeft: 999 }), limit: V({ limitSet: true, shareLeft: 999 }), short: V({ shareLeft: 119 }), whole: V({ shareLeft: 120 }), live: V({ shareLeft: 1, ask: 'live' }), pace: V({ shareLeft: 120, paceIdle: false }) };
  ok(t.walk.wait === 'person-walk' && t.ready.wait === 'ready-file' && t.limit.wait === 'limit-set' && t.short.wait === 'share-held' && t.whole.go === true && t.live.go === true && t.pace.wait === 'pace',
    'the run waits only behind a person\'s walk or a READY file, then a storage limit the person set (M2), a share under the ask\'s WHOLE cost (120 a conversation; held, by name) and the pace — never a timer', t);
  const r = copy("  if (readyFile === true) return { wait: 'ready-file' };\n", '', 'asks beside a ready file', 'ready');
  ok(r.orderVerdict({ readyFile: true, shareLeft: 999 }).go === true, 'RED (a copy asking beside a READY file): the run goes while the account\'s own fetch holds a file ready — the leg above would go red');
}
console.log('⑥ L8 coverage by the THREAD\'s labels');
{
  const thread = [{ labelIds: ['INBOX', 'UNREAD'] }, { labelIds: ['SENT'] }];   // the person's own reply carries SENT alone
  const union = [...new Set(thread.flatMap((m) => m.labelIds))];
  const inbox = { kind: 'inbox' };
  const t = { thread: M.coverageOf(inbox, union), all: M.coverageOf({ kind: 'all' }, union), spam: M.coverageOf({ kind: 'all' }, ['SPAM']), labels: M.coverageOf({ kind: 'labels', ids: ['Label_7'] }, [...union, 'Label_7']), notLabels: M.coverageOf({ kind: 'labels', ids: ['Label_7'] }, union), query: M.coverageOf({ kind: 'query' }, union) };
  ok(t.thread === 'in' && t.all === 'in' && t.spam === 'outside' && t.labels === 'in' && t.notLabels === 'outside' && t.query === 'hold', 'inbox, all (not spam or trash), labels by id — judged by the THREAD\'s labels; a query scope HOLDS the account\'s run', t);
  const perMessage = thread.map((m) => M.coverageOf(inbox, m.labelIds));
  ok(perMessage.includes('outside'), `RED (a caller judging each message by its own labels): the person's own sent reply is «outside» (${J(perMessage)}) — the thread judge above keeps it`);
}
console.log('⑦ L10 the hub\'s door');
{
  const t = { other: M.hubVerdict({ account: 'b', running: 'a' }), same: M.hubVerdict({ account: 'a', running: 'a', asksLastMinute: 5 }), none: M.hubVerdict({ account: 'a' }), sixth: M.hubVerdict({ account: 'a', running: 'a', asksLastMinute: 6 }), heldGivesUp: M.hubVerdict({ account: 'b', running: 'a', runningHeld: true }) };
  ok(t.other.wait === 'another-account' && t.same.go && t.none.go && t.sixth.wait === 'hub-minute' && t.heldGivesUp.go === true, 'one account at a time a hub; at most six asks a minute a hub (the live read among them); an account whose run is HELD gives up the place (r10363 (4))', t);
  const keeps = copy("  if (running !== null && running !== account && runningHeld !== true) return { wait: 'another-account' };", "  if (running !== null && running !== account) return { wait: 'another-account' };", 'a held account keeping the place', 'held-keeps');
  ok(keeps.hubVerdict({ account: 'b', running: 'a', runningHeld: true }).wait === 'another-account', 'RED (a copy where a held account keeps the place): every other account waits for as long as the hold stands — the leg above would go red');
  // r10434 (U3a, line 2): the account let in while the running one is held BECOMES the running one — a caller that writes what the verdict names
  const doorScene = (mod) => {
    let running = null; const held = new Set(), lets = [], twice = [];
    const ask = (acct) => {
      const v = mod.hubVerdict({ account: acct, running, runningHeld: running !== null && held.has(running) });
      if (!v.go) return;
      if (lets.some((x) => x !== acct && !held.has(x))) twice.push(acct);   // another account still asking, not held: two at once
      if (v.running !== undefined) running = v.running; else if (running === null) running = acct;
      if (!lets.includes(acct)) lets.push(acct);
    };
    ask('a'); held.add('a'); ask('b'); ask('c'); held.delete('a'); ask('a'); ask('c');
    return { running, lets, twice };
  };
  const d = doorScene(M);
  ok(d.running === 'b' && d.lets.join() === 'a,b' && d.twice.length === 0, `while a is held, b is let in and BECOMES the running one; c waits behind b, and a, its hold lifted, waits behind b too — never two accounts at once (${J(d)})`);
  const unnamed = doorScene(copy('  return { go: true, running: account };', '  return { go: true };', 'a go that names no running account (today\'s form)', 'go-unnamed'));
  ok(unnamed.twice.length > 0, `RED (today's form: the go names no running account, the caller keeps a): c and then a are let in beside b — two accounts at once (${J(unnamed.twice)}) — the leg above would go red`);
  const two = copy("  if (running !== null && running !== account && runningHeld !== true) return { wait: 'another-account' };\n", '', 'two accounts at once', 'two');
  const seven = copy('const HUB_ASKS_PER_MIN = 6;', 'const HUB_ASKS_PER_MIN = 7;', 'a seventh ask a minute', 'seven');
  ok(two.hubVerdict({ account: 'b', running: 'a' }).go === true && seven.hubVerdict({ account: 'a', running: 'a', asksLastMinute: 6 }).go === true, 'REDS (a copy letting a second account in; a copy allowing seven a minute): the leg above would go red');
}
console.log('⑧ the L1 fact from the vendor\'s reply');
{
  const t = { inline: M.factOf({ plainInline: 'Your booking is confirmed.' }), htmlOnly: M.factOf({ plainInline: null }), empty: M.factOf({ plainInline: '' }), blank: M.factOf({ plainInline: ' \n ' }), byAttachment: M.factOf({}) };
  ok(t.inline === 'plain' && t.htmlOnly === 'html' && t.empty === 'html' && t.blank === 'html' && t.byAttachment === 'html', 'a NON-EMPTY plain part carried inline: «plain»; none, an empty one, or one served by attachment id: «html»', t);
  const loose = copy("  return typeof plainInline === 'string' && plainInline.trim().length > 0 ? 'plain' : 'html';", "  return typeof plainInline === 'string' ? 'plain' : 'html';", 'an empty plain part judged plain', 'loose');
  ok(loose.factOf({ plainInline: '' }) === 'plain', 'RED (a copy judging an empty plain part «plain»): the snippet that stood in would be kept as the text — the leg above would go red');
}
console.log('⑨ a strike time later than now (a clock set back) counts as now');
{
  const now0 = 50 * 3600e3, back = { strikes: 1, lastStrikeAt: now0 + 2 * 3600e3, lastStrikePass: 1 };
  const v = M.mayAsk(back, { pass: 2, now: now0 }), fixed = M.clampFuture(back, now0), later = M.mayAsk(fixed, { pass: 2, now: now0 + M.STRIKE_GAP_MS }), same = M.clampFuture({ strikes: 1, lastStrikeAt: now0 - 1, lastStrikePass: 1 }, now0);
  ok(v.wait === 'set-aside' && v.until === now0 + M.STRIKE_GAP_MS && fixed.lastStrikeAt === now0 && later.go === true && same.lastStrikeAt === now0 - 1,
    'a strike two hours ahead of the clock waits ONE gap from now (never two hours and a gap); the clamp the caller writes back makes it so for good; a strike in the past is left as it was', { v, fixed, later });
  const r = copy('  const at = Math.min(Number(m.lastStrikeAt), Number(now));', '  const at = Number(m.lastStrikeAt);', 'no clamp (today\'s form)', 'no-clamp');
  ok(r.mayAsk(back, { pass: 2, now: now0 }).until === now0 + 2 * 3600e3 + M.STRIKE_GAP_MS, 'RED (today\'s form: no clamp): the mail waits as long as the clock was set back, and a gap more — the leg above would go red');
}
console.log('⑩ the earliest time by a fold over a very large owed set');
{
  const aside = { mail: { strikes: 1, lastStrikeAt: 0, lastStrikePass: 1 } }, big = new Array(1e6).fill(aside);
  let v = null, threw = null;
  try { v = M.nextOf(big, { pass: 1, now: 60e3 }); } catch (e) { threw = e; }
  ok(!threw && v && v.wait === 'set-aside' && v.until === M.STRIKE_GAP_MS, `a million owed mails, every one set aside: the run waits until the earliest may be asked, by a fold (${threw ? threw.message : J(v)})`);
  const spread = copy("  let until = Infinity;\n  for (let i = 0; i < list.length; i++) { const x = list[i] || {}; if (open(x)) until = Math.min(until, mayAsk(x.mail, { pass: pass + 1, now }).until); }\n",
    "  const until = Math.min(...list.filter((x) => open(x || {})).map((x) => mayAsk(x.mail, { pass: pass + 1, now }).until));\n", 'a spread (today\'s form)', 'spread');
  let redThrew = null; try { spread.nextOf(big, { pass: 1, now: 60e3 }); } catch (e) { redThrew = e; }
  ok(redThrew instanceof RangeError, `RED (today's form: a spread over the owed set): it throws (${redThrew ? redThrew.constructor.name : 'nothing'}) — the leg above would go red`);
}
for (const c of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: 22, label: '' })) ok(c.pass, c.name, c.detail);
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 5).join(' · ') : e}`); }
report();
