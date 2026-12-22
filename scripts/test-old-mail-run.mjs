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
//   U3a's follow (主开发 r10498, the round's must): the row of refusals reads the account only from mails met for the FIRST time (L1),
//     never forms twice on the same mails (L2), costs at most a row a hold beyond the plain road (L3) — ③d the must's own scene (RED:
//     today's rule holds it), ③e a kept mail breaks the row (RED: a row nothing breaks), ③f a lift: a clean count, no second hold (RED:
//     the mails unmarked); the restore's own red; ⑪ THE WALK: 500 generated mailboxes, seeded and printed (REDS: today's row rule breaks
//     (b); the plain road breaks (c)); ① a wrong-typed end, ② gone only on the vendor's 404 and words never empty, ⑦ a done run frees the
//     place, ⑨ the clamp handed back (RED: the wait slides) and a strike time that is not a number (RED: NaN lets the gap pass)
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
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
// U3c unit B (主开发 r11120 B1): ONE DRIVER A PROCESS — the driver's module refuses a second while one lives: a scene closes a module's
// driver before it makes the next (a hub's restart: the old process is gone). A copy of an OLDER engine (no close, no slot) is made as it was.
const lastRuns = new Map();
const runsOf = (mod, opts) => { const prev = lastRuns.get(mod); if (prev && typeof prev.close === 'function') prev.close(); const R = mod.createOldMailRuns(opts); lastRuns.set(mod, R); return R; };
const NOUGHT_LINE = "  if (s === undefined && !struckOf(m)) return 0;   // never struck: no count and no strike's time or pass";
const STRIKE_AT_LINE = "  return typeof raw === 'number' && Number.isFinite(raw) && raw <= Number(now) ? raw : Number(now);";
const ROW_LINE_W = '  if (row && row.ids.length + 1 >= STREAK_AT) {   // the account\'s refusal: the row\'s earlier mails handed back as they stood, each on its own road from now on (L2)';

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
  const r = side(copy("function hasEnd(end) { return end !== null && end !== undefined && end !== ''; }", 'function hasEnd(end) { return ENDS.includes(end); }', 'the state read by the known names only (today\'s form)', 'state-open'));
  ok(r.owed === true && r.next.ask === 0 && r.place === 0 && r.end.done === false, 'RED (today\'s form: only the known names are ends): the renamed end is owed, handed out again first, the place stands at it and the end is never written — the leg above would go red', r);
  // r10498 (2): an end of the WRONG TYPE fails closed too — never «owed», counted «unreadable»
  const wt = { owed: M.owedOf({ maybe: true, end: 5 }), obj: M.owedOf({ maybe: true, end: { x: 1 } }), end: M.endOf([{ end: 5 }, { keptPart: true }]) };
  ok(!wt.owed && !wt.obj && wt.end.done === true && wt.end.counts.unreadable === 1, 'an end of the wrong type (a number, an object) is an end — never asked again — counted «unreadable»', wt);
  const strOnly = copy("function hasEnd(end) { return end !== null && end !== undefined && end !== ''; }", "function hasEnd(end) { return typeof end === 'string' && end !== ''; }", 'the string-only end (today\'s form)', 'end-type');
  ok(strOnly.owedOf({ maybe: true, end: 5 }) === true, 'RED (today\'s form: only a string is an end): an end of the wrong type is «owed» and the mail is asked again — the leg above would go red');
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
    notFound: C({ code: 'not-found' }), notFound404: C({ code: 'not-found', status: 404 }), expired: C({ code: 'auth-expired' }), limited: C({ code: 'rate-limited' }), limitedDay: C({ code: 'rate-limited', reason: 'dailyLimitExceeded' }),
    forbidden: C({ code: 'forbidden', status: 403 }), transport: C({ code: 'transport' }), vendor: C({ code: 'vendor-error', status: 502 }),
    insufficient: C({ status: 403, reason: 'insufficientPermissions' }), forbiddenName: C({ code: 'forbidden', status: 403, reason: 'forbidden' }), domainPolicy: C({ code: 'forbidden', status: 403, reason: 'domainPolicy' }),
  };
  ok(is(u.nulls500, 'odd', 'http-500') && is(u.nulls404, 'end', 'gone') && is(u.setNotName, 'hold', 'unknown-hold') && is(u.notFound, 'hold', 'hub-not-found') && is(u.notFound404, 'end', 'gone') && is(u.expired, 'hold', 'signin-dead') && is(u.limited, 'hold', 'rate-minute')
    && is(u.limitedDay, 'hold', 'rate-day') && is(u.forbidden, 'odd', 'refused') && u.forbidden.words === 'http-403' && is(u.transport, 'odd', 'no-answer') && is(u.vendor, 'odd', 'http-502')
    && is(u.insufficient, 'odd', 'refused') && is(u.forbiddenName, 'odd', 'refused') && is(u.domainPolicy, 'hold', 'scope-narrowed'),
    'a caller that fills every field with null turns nothing into a hold; the adapter\'s own judgement decides (not-found: gone; auth-expired: the sign-in; rate-limited: the minute, or the day by its reason; forbidden: M4\'s road; transport: no answer); insufficientPermissions and forbidden — no Gmail page gives them, the one Google page that spells both gives ONE resource\'s access — take M4\'s road, the scope row keeps domainPolicy and ACCESS_TOKEN_SCOPE_INSUFFICIENT', u);
  // r10498 (6): the rows no adapter reaches today are NAMED — each is a row the table holds, and the Gmail adapter's one legacy reason never is one
  const unreached = M.UNREACHED_TODAY, rowNames = [...M.RATE_MINUTE_REASONS, ...M.RATE_DAY_REASONS, ...M.SCOPE_REASONS];
  ok(unreached.length === 4 && unreached.every((n) => rowNames.includes(n) && /^[A-Z_]+$/.test(n)), `the reasons of the second error form — ${unreached.join(', ')} — are rows the table holds, named as reached by no adapter today (U3c hands them over)`, unreached);
  // r10498 (4) (5): «gone» only on the vendor's own 404; a refusal's words never empty
  const hubGone = copy("  if (code === 'not-found') return { cls: 'hold', why: 'hub-not-found' };", "  if (code === 'not-found') return { cls: 'end', why: 'gone' };", 'the adapter\'s not-found alone read as gone (today\'s form)', 'hub-gone');
  const emptyWords = copy("refusal: true, words: reasons.length ? reasons.join(' · ') : (st > 0 ? `http-${st}` : 'refused') };", "refusal: true, words: reasons.join(' · ') };", 'empty words (today\'s form)', 'empty-words');
  ok(hubGone.classify({ code: 'not-found' }).why === 'gone' && emptyWords.classify({ code: 'forbidden', status: 403 }).words === '', 'REDS (today\'s forms): the hub\'s own not-found ends the mail «gone»; a refusal with no reason carries empty words a person cannot read — the leg above would go red');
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
const runScene = (mod, { order, answerOf, maxSteps = 200, lifts = 0, afterLift = null }) => {
  let now = 0, pass = 1, written = false, endWrites = 0, held = null, streak = null, holds = 0, lifted = false;
  const ans = (id) => (lifted && afterLift ? afterLift(id) : answerOf(id));
  const list = order.map((id) => ({ id, keptPart: false, end: null, mail: {} }));
  const asks = [], strikes = [], waits = [];
  for (let guard = 0; guard < maxSteps; guard++) {
    const e = mod.endOf(list, { written });
    if (e.write) { endWrites++; written = true; }
    if (e.done) return { asks, strikes, waits, endWrites, held, holds, done: true, counts: e.counts, list };
    const v = mod.nextOf(list, { pass, now });
    for (const cl of v.clamped || []) list[cl.index].mail = cl.mail;   // r10498 (1): the caller writes what the verdict hands back
    if (v.wait) { waits.push({ ...v, at: now }); if (!(v.until > now)) return { asks, strikes, waits, endWrites, held, done: false, stuck: true }; now = v.until; continue; }
    pass = v.pass;
    const m = list[v.ask];
    asks.push({ id: m.id, pass, now, lifted });
    now += 10e3;
    const c = mod.classify(ans(m.id));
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
        m.mail = r.mail; held = r.why; holds++; streak = null;
        if (lifts > 0 && r.why === 'account-refused') { lifts--; lifted = true; held = null; continue; }   // a person's act lifts it (r10434 (iv))
        return { asks, strikes, waits, endWrites, held, holds, words: r.words, done: false, list };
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
  const storm = runScene(copy('      if (mayAsk(x.mail, { pass: p, now }).go === true) return { ask: i, pass: p, clamped };', '      return { ask: i, pass: p, clamped };', 'no gate before the ask (today\'s form)', 'no-gate'), { order, answerOf }), os = of(storm);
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
  const ROW_LINE = '  if (row && row.ids.length + 1 >= STREAK_AT) {   // the account\'s refusal: the row\'s earlier mails handed back as they stood, each on its own road from now on (L2)';
  const walked = runScene(copy(ROW_LINE, '  if (false) {', 'no row rule (the plain road)', 'no-row'), { order, answerOf });
  ok(walked.done && walked.counts.refused === order.length, `RED (today's form: no row rule): the mailbox is walked to its end and EVERY mail ends «refused» (${walked.counts && walked.counts.refused} of ${order.length}, ${walked.asks.filter((x) => x.id !== 'live').length} asks for nothing) — the leg above would go red`);
  const mixed = runScene(M, { order, answerOf: (id) => (id === 'm2' ? { code: 'forbidden', status: 403, reason: 'otherWords' } : answerOf(id)) });
  ok(mixed.held !== 'account-refused' || mixed.asks.filter((x) => x.id !== 'live').length > 3, 'a row is the SAME refusal: different words break it (no hold after m1, m2, m3)', { held: mixed.held });
  const noRestore = runScene(copy("      restore[k] = was && typeof was === 'object' && !Array.isArray(was) ? { ...was, rowed: true } : { strikes: REFUSE_AT - 1, lastStrikeAt: null, lastStrikePass: null, rowed: true };", '      void was;', 'the row\'s strikes kept (no restore)', 'no-restore'), { order, answerOf });
  ok(noRestore.held === 'account-refused' && noRestore.list.some((x) => (x.mail && x.mail.strikes) > 0), 'RED (no restore): the row\'s earlier mails keep the strikes the account\'s refusal gave them — the leg above would go red');
}
console.log('③d (r10498, THE MUST) three mails refused on their own under the same words, scattered among kept mails: never the account\'s');
{
  const order = Array.from({ length: 10 }, (_, i) => `m${i}`), alone = new Set(['m1', 'm5', 'm8']);
  const answerOf = (id) => (alone.has(id) ? { code: 'forbidden', status: 403 } : { ok: true });
  const t = runScene(M, { order, answerOf, maxSteps: 400 });
  const per = [...alone].map((id) => t.asks.filter((x) => x.id === id).length);
  ok(t.done && !t.held && t.holds === 0 && t.counts.refused === 3 && t.counts.kept === 7 && per.every((n) => n === M.REFUSE_AT),
    `pass 1's kept mails break their row; in the later passes they are the only mails left, asked back to back — but none is met for the FIRST time (L1), so no row forms: each ends «refused» after its own ${M.REFUSE_AT} asks (${per.join(', ')}), the run ends`, { counts: t.counts, held: t.held });
  const today = runScene(copy('  const firstMet = strikesOf(m) === 0 && !rowedOf(m);   // r10498 (L1, L2): met for the FIRST time, never in a row that held', '  const firstMet = true;', 'any refusal joins the row (today\'s rule)', 'any-joins'), { order, answerOf, maxSteps: 400 });
  ok(today.held === 'account-refused', `RED (today's row rule: any refusal joins): the three are held as the ACCOUNT's refusal in a later pass (${today.held}) — a healthy run held for good — the leg above would go red`);
}
console.log('③e a kept mail between refusals breaks the row: refused · kept · refused · refused never holds');
{
  const order = ['m1', 'm2', 'm3', 'm4'], answerOf = (id) => (id === 'm2' ? { ok: true } : { code: 'forbidden', status: 403 });
  const t = runScene(M, { order, answerOf, maxSteps: 400 });
  ok(t.done && t.holds === 0 && t.counts.refused === 3, 'm2 kept between m1 and m3 breaks the row; m3, m4 make two; in the later passes none is met for the first time — no hold, three «refused», the run ends', { counts: t.counts });
  const sticky = runScene(copy("  return c && c.cls === 'odd' && c.refusal === true ? (streak || null) : null;", '  return streak || null;', 'a row nothing breaks', 'sticky-row'), { order, answerOf, maxSteps: 400 });
  ok(sticky.held === 'account-refused', 'RED (a row a kept mail does not break): m1, m3, m4 held as the account\'s refusal — the leg above would go red');
}
console.log('③f after a lift the row\'s mails are asked from a clean count, on their own road; the hold never forms twice on them (L2)');
{
  const order = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'];
  const before = () => ({ code: 'forbidden', status: 403, reason: 'bodiesBarredByPolicy' });
  const after = (id) => (['m1', 'm2', 'm3'].includes(id) ? before() : { ok: true });   // the account fixed; the row's three still refuse, each on its own
  const t = runScene(M, { order, answerOf: before, afterLift: after, lifts: 3, maxSteps: 600 });
  const post = ['m1', 'm2', 'm3'].map((id) => t.asks.filter((x) => x.id === id && x.lifted).length);
  ok(t.done && t.holds === 1 && t.counts.refused === 3 && t.counts.kept === 3 && post.every((n) => n === M.REFUSE_AT),
    `ONE hold, lifted by a person; then m1, m2, m3 — the row's mails — are asked from a clean count (${post.join(', ')} asks each after the lift) and end «refused» on their own road; m4–m6 kept; no second hold on the same mails`, { holds: t.holds, counts: t.counts });
  const again = runScene(copy("    return { mail: { ...m, rowed: true }, next: 'hold', why: 'account-refused', words, restore, streak: null };", "    for (const k of Object.keys(restore)) delete restore[k].rowed; return { mail: m, next: 'hold', why: 'account-refused', words, restore, streak: null };", 'the row\'s mails not marked (today\'s restore)', 'unmarked'), { order, answerOf: before, afterLift: after, lifts: 3, maxSteps: 600 });
  ok(again.holds > 1, `RED (today's restore: the row's mails not marked): after the lift the same three form the row again — ${again.holds} holds — the leg above would go red`);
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
  const keeps = copy("  if (running !== null && running !== account && runningHeld !== true && runningDone !== true) return { wait: 'another-account' };", "  if (running !== null && running !== account && runningDone !== true) return { wait: 'another-account' };", 'a held account keeping the place', 'held-keeps');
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
  const two = copy("  if (running !== null && running !== account && runningHeld !== true && runningDone !== true) return { wait: 'another-account' };\n", '', 'two accounts at once', 'two');
  // r10498 (3): the running place knows a run is DONE
  const doneFree = M.hubVerdict({ account: 'b', running: 'a', runningDone: true });
  const keepsDone = copy("  if (running !== null && running !== account && runningHeld !== true && runningDone !== true) return { wait: 'another-account' };", "  if (running !== null && running !== account && runningHeld !== true) return { wait: 'another-account' };", 'a done run keeps the place (today\'s form)', 'done-keeps');
  ok(doneFree.go === true && doneFree.running === 'b' && keepsDone.hubVerdict({ account: 'b', running: 'a', runningDone: true }).wait === 'another-account', 'an account whose run has ENDED frees the place — b goes and becomes the running one; RED (today\'s form): the ended run keeps the slot and every other account waits for good', doneFree);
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
  const r = copy(STRIKE_AT_LINE, '  return Number(raw);', 'no clamp', 'no-clamp');
  ok(r.mayAsk(back, { pass: 2, now: now0 }).until === now0 + 2 * 3600e3 + M.STRIKE_GAP_MS, 'RED (today\'s form: no clamp): the mail waits as long as the clock was set back, and a gap more — the leg above would go red');
}
{
  // r10498 (1): THE CLAMP CANNOT BE FORGOTTEN — a caller that writes what nextOf hands back (and only that) asks the mail one gap after now
  const now0 = 50 * 3600e3;
  const slide = (mod) => { const list = [{ id: 'm', mail: { strikes: 1, lastStrikeAt: now0 + 2 * 3600e3, lastStrikePass: 1 } }]; let now = now0;
    for (let i = 0; i < 50; i++) { const v = mod.nextOf(list, { pass: 1, now }); for (const cl of v.clamped || []) list[cl.index].mail = cl.mail; if (v.ask !== undefined) return now; now = v.until; } return null; };
  const at = slide(M);
  const forgot = slide(copy('  for (let i = 0; i < list.length; i++) { const x = list[i] || {}; if (open(x) && x.mail) { const cm = clampFuture(x.mail, now); if (cm !== x.mail) clamped.push({ index: i, mail: cm }); } }', '', 'nothing handed back', 'no-hand-back'));
  ok(at === now0 + M.STRIKE_GAP_MS && forgot === now0 + 2 * 3600e3 + M.STRIKE_GAP_MS, `the wait does not slide: the mail is asked ONE gap after now (${(at - now0) / 60e3} min); RED (a nextOf that hands nothing back): the wait slides until the clock passes the stored time — ${(forgot - now0) / 60e3} min`);
  // r10498 (2): a strike time that is not a number reads as now — never NaN, which would let every gap pass
  const odd = { strikes: 1, lastStrikeAt: '2026-12-09T00:00:00Z', lastStrikePass: 1 };
  const w = M.mayAsk(odd, { pass: 2, now: now0 }), naN = copy(STRIKE_AT_LINE, '  return Math.min(Number(raw), Number(now));', 'NaN lets the gap pass (today\'s form)', 'nan-gap');
  ok(w.wait === 'set-aside' && w.until === now0 + M.STRIKE_GAP_MS && naN.mayAsk(odd, { pass: 2, now: now0 }).go === true, 'a strike time of the wrong type waits one gap from now; RED (today\'s form): NaN lets the gap pass — a mail struck pass after pass with no gap');
  const noId = M.afterOdd({}, { liveOk: true, pass: 1, now: 0, id: null, c: M.classify({ code: 'forbidden', status: 403 }), streak: { words: 'http-403', before: {} } });
  ok(noId.streak === null && noId.next === 'aside', 'a row read back without its list does not throw, and a mail with no id never joins a row (it goes its own road)', noId);
  // r10584 (THE MUST): a strike count read back of the wrong kind is one step from the mail's end — never «first met», never nought
  const odd5 = M.classify({ status: 500 }), struck = { lastStrikeAt: 0, lastStrikePass: 1 }, after = (mail) => M.afterOdd(mail, { liveOk: true, pass: 2, now: M.STRIKE_GAP_MS, id: 'm', c: odd5, streak: null });
  const counts = ['2', { n: 1 }, -4, 1.5, null].map((bad) => after({ strikes: bad, ...struck })).concat([after({ ...struck }), after({ strikes: null })]), never = after({});
  const marks = [[{ rowed: 'yes' }, true], [{ rowed: null }, true], [{ rowed: { a: 1 } }, true], [{ rowed: false }, false], [{}, false]].every(([m, want]) => M.rowedOf(m) === want);
  ok(counts.every((r) => r.next === 'refused' && r.mail.strikes === M.REFUSE_AT) && never.next === 'aside' && never.mail.strikes === 1 && marks,
    'a count read back as a text, an object, a negative, a fraction or NOTHING (null), or LEFT OUT beside a strike\'s time, is judged one step from the end: the next counted reply ends the mail «refused»; only a mail never struck (no count, no strike) is nought — a first strike; a «rowed» mark of any kind but false or left out is marked, nothing (null) among them', { counts: counts.map((r) => [r.next, r.mail.strikes]), never: [never.next, never.mail.strikes] });
  const asIs = copy("  return typeof s === 'number' && Number.isInteger(s) && s >= 0 ? s : REFUSE_AT - 1;", '  return s;', 'the count read as it comes', 'count-as-is');
  ok(asIs.afterOdd({ strikes: { n: 1 }, lastStrikeAt: 0, lastStrikePass: 1 }, { liveOk: true, pass: 2, now: M.STRIKE_GAP_MS, id: 'm', c: odd5 }).next !== 'refused', 'RED (67303426e\'s count, read as it comes): an object count is never judged three — the mail is asked at every pass for ever — the leg above would go red');
  const nought = copy(NOUGHT_LINE, '  if (s === null || s === undefined) return 0;', 'nothing read as nought (this commit\'s first form)', 'count-nothing-nought');
  ok(nought.afterOdd({ strikes: null, lastStrikeAt: 0, lastStrikePass: 1 }, { liveOk: true, pass: 2, now: M.STRIKE_GAP_MS, id: 'm', c: odd5 }).mail.strikes === 1, 'RED (this commit\'s first form, nothing read as nought): a count read back as null starts the mail\'s three asks over — the leg above would go red');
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
console.log('⑪ THE WALK (主开发 r10498, grown by r10584): many generated mailboxes through the pure stepper, the ask and the live read counted, a restart in the middle and a damaged state');
{
  const SEED = 0x5eed10584, BOXES = 500;
  const rng = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rnd = rng(SEED);
  // r10584: each field of the state read back, in turn, replaced by each wrong kind
  const FIELDS = ['strikes', 'lastStrikeAt', 'lastStrikePass', 'end', 'rowed', 'row.ids', 'row.before', 'row.words'];
  const WRONG = { text: 'x', object: { a: 1 }, negative: -5, nothing: null, huge: 1e300, list: Array.from({ length: 50 }, (_, i) => `m${i}`) };
  const KINDS = Object.keys(WRONG);
  const boxes = Array.from({ length: BOXES }, () => {
    const n = 3 + Math.floor(rnd() * 22), kinds = [];
    for (let i = 0; i < n; i++) { const r = rnd(); kinds.push(r < 0.55 ? 'kept' : r < 0.72 ? 'shared' : r < 0.82 ? 'own' : r < 0.9 ? 'gone' : 'odd'); }
    // r10584: the account's refusal starts ANYWHERE in the sequence of asks (later passes and the last mails among them), with words or none
    const acct = rnd() < 0.4 ? { start: Math.floor(rnd() * M.REFUSE_AT * n), lifts: rnd() < 0.5, bare: rnd() < 0.3 } : null;
    return { kinds, acct, cut: Math.floor(rnd() * 3 * n), harm: { step: Math.floor(rnd() * 3 * n), field: FIELDS[Math.floor(rnd() * FIELDS.length)], kind: KINDS[Math.floor(rnd() * KINDS.length)], pick: rnd() } };
  });
  const ACCT = 'bodiesBarredByPolicy';
  const fresh = (x) => (x.mail.strikes === undefined ? (x.mail.lastStrikeAt === undefined || x.mail.lastStrikeAt === null) && (x.mail.lastStrikePass === undefined || x.mail.lastStrikePass === null) : x.mail.strikes === 0)
    && (x.mail.rowed === undefined || x.mail.rowed === false);
  const walk = (mod, box, { harm = false, maxSteps = 600 } = {}) => {
    let now = 0, pass = 1, written = false, streak = null, mailAsks = 0, liveAsks = 0, holds = 0, refusing = !!box.acct, began = null, firstLeft = null, harmed = null;
    let list = box.kinds.map((k, i) => ({ id: `m${i}`, kind: k, keptPart: false, end: null, mail: {}, odd: false }));
    const rows = [], seq = [];
    const acctNow = () => box.acct && refusing && mailAsks >= box.acct.start;
    const reply = (x) => (acctNow() ? { code: 'forbidden', status: 403, ...(box.acct.bare ? {} : { reason: ACCT }) }
      : x.kind === 'kept' ? { ok: true } : x.kind === 'shared' ? { code: 'forbidden', status: 403 } : x.kind === 'own' ? { code: 'forbidden', status: 403, reason: `own-${x.id}` } : x.kind === 'gone' ? { status: 404 } : { status: 500 });
    const out = (o) => ({ ...o, mailAsks, liveAsks, holds, rows, list, began, firstLeft, harmed });
    for (let step = 0; step < maxSteps; step++) {
      if (step === box.cut) { const back = JSON.parse(JSON.stringify({ list, streak, pass, now, written })); ({ list, streak, pass, now, written } = back); }   // a restart: the whole state through text and back
      if (harm && step === box.harm.step) {   // a DAMAGED state: one field, one wrong kind
        const bad = JSON.parse(JSON.stringify({ v: WRONG[box.harm.kind] })).v, f = box.harm.field;
        if (f.startsWith('row.')) { streak = streak || { words: 'http-403', ids: [], before: {} }; streak[f.slice(4)] = bad; harmed = f; }
        else { const open = list.filter((x) => !x.keptPart && !x.end); if (open.length) { const x = open[Math.floor(box.harm.pick * open.length)]; if (f === 'end') x.end = bad; else x.mail[f] = bad; harmed = `${x.id}.${f}`; } }
      }
      const e = mod.endOf(list, { written });
      if (e.write) written = true;
      if (e.done) return out({ done: true, counts: e.counts });
      const v = mod.nextOf(list, { pass, now });
      for (const cl of v.clamped || []) list[cl.index].mail = cl.mail;
      if (v.wait) { if (!(v.until > now)) return out({ stuck: true }); now = v.until; continue; }
      pass = v.pass;
      const x = list[v.ask];
      if (acctNow() && began === null) { began = mailAsks; firstLeft = list.filter((y) => !y.keptPart && !y.end && fresh(y)).length; }   // the account's refusal begins: how many first-met mails it can still meet
      seq.push({ id: x.id, first: fresh(x) });
      const c = mod.classify(reply(x)); mailAsks++; now += 10e3;
      if (c.cls === 'ok') x.keptPart = true;
      else if (c.cls === 'end') x.end = c.why;
      else if (c.cls === 'hold') return out({ held: c.why });
      streak = mod.streakOf(streak, c);
      if (c.cls !== 'odd') continue;
      x.odd = true; liveAsks++; now += 10e3;
      const r = mod.afterOdd(x.mail, { liveOk: true, pass, now, id: x.id, c, streak });
      if (r.next === 'hold') {
        holds++;
        const ids = [...Object.keys(r.restore || {}), x.id], tail = seq.slice(-ids.length);
        rows.push({ ids, words: r.words, backToBack: tail.map((q) => q.id).join() === ids.join(), allFirst: tail.every((q) => q.first) });
        for (const [id, was] of Object.entries(r.restore || {})) { const y = list.find((z) => z.id === id); if (y) y.mail = was; }
        x.mail = r.mail; streak = null;
        if (box.acct && refusing && mailAsks - 1 >= box.acct.start) { if (box.acct.lifts) { refusing = false; continue; } return out({ held: r.why }); }   // the account's own refusal: lifted by a person, or held for good
        continue;   // a row of the mails' own refusals: a person's act lifts it (r10434 (iv)) and the walk asks on
      }
      streak = r.streak; x.mail = r.mail;
      if (r.next === 'refused') x.end = 'refused';
    }
    return out({ forEver: true });
  };
  // the run of three SHARED refusals met back to back on their first meeting — indistinguishable by any reply from the account's own
  const sharedRuns = (box) => { let run = 0, triples = 0; for (const k of [...box.kinds, '']) { if (k === 'shared') run++; else { triples += Math.floor(run / M.STREAK_AT); run = 0; } } return triples; };
  // L3, by each mail's own road: three asks a mail that ever answered odd (or is still owed), one another, plus a row a hold
  const bound = (t) => t.list.reduce((n, x) => n + (x.odd || !(x.keptPart || x.end) ? M.REFUSE_AT : 1), 0) + M.STREAK_AT * t.holds;
  const judge = (mod, { plain = true, damaged = true, walker = walk } = {}) => {   // a red copy walks only the half its red is judged on
    const fails = { a: [], b: [], c: [], d: [], e: [], ah: [], dh: [], eh: [] }; let healthyHeld = 0, refusingHeld = 0, second = 0, refusing = 0;
    const untrue = (t) => t.done && t.list.some((x) => !x.keptPart && !M.hasEnd(x.end));   // (e) a run that ENDS has every mail kept or ended
    boxes.forEach((box, i) => {
      if (plain) {
        const t = walker(mod, box);
        if (untrue(t)) fails.e.push(i);
        if (t.forEver || t.stuck) fails.a.push(i);
        const seen = new Set(), twice = t.rows.some((r) => r.ids.some((id) => (seen.has(id) ? true : (seen.add(id), false))));
        if (!box.acct) {
          healthyHeld += t.holds;
          if (!t.done || twice || t.rows.some((r) => !r.backToBack || !r.allFirst) || t.holds > sharedRuns(box)) fails.b.push(i);
        } else if (!box.acct.lifts && t.began !== null) {
          refusing++;
          if (t.firstLeft >= M.STREAK_AT) { if (t.held === 'account-refused') refusingHeld++; if (t.held !== 'account-refused' || t.mailAsks - t.began > M.STREAK_AT) fails.c.push(i); }
          else { second++; if (!t.done) fails.c.push(i); }   // THE SECOND LIMIT: fewer than three first-met mails left — they end «refused», the plain road's count, and no one is told
        }
        if (t.mailAsks > bound(t)) fails.d.push(i);
      }
      if (!damaged) return;
      const h = walker(mod, box, { harm: true });   // the same mailbox with ONE field damaged at a drawn step: the two laws, whatever is read back
      if (h.forEver || h.stuck) fails.ah.push(i);
      if (untrue(h)) fails.eh.push(i);
      if (h.mailAsks > bound(h)) fails.dh.push(i);
    });
    return { fails, healthyHeld, refusingHeld, second, refusing };
  };
  const w = judge(M);
  const show = (k, j) => (j.fails[k].length ? ` — first failing mailbox, whole: ${J(boxes[j.fails[k][0]])}` : '');
  const harms = (k, j) => (j.fails[k].length ? ` — EVERY failing damaged mailbox (field/kind): ${j.fails[k].map((i) => `${i}:${boxes[i].harm.field}/${boxes[i].harm.kind}`).join(' ')}` : '');
  const nHealthy = boxes.filter((b) => !b.acct).length, nTriples = boxes.filter((b) => !b.acct).reduce((n, b) => n + sharedRuns(b), 0);
  console.log(`  · the walk: seed ${SEED}, ${BOXES} mailboxes of 3 to 24 mails, each restarted once in the middle (its state through text and back) and walked again with one field of its state damaged at a drawn step (${FIELDS.length} fields × ${KINDS.length} wrong kinds); ${nHealthy} healthy (${nTriples} triples of shared refusals back to back); ${w.refusing} whose account refuses for good, its start anywhere in the asks (${w.second} of them past the rule's reach)`);
  ok(w.fails.a.length === 0 && w.fails.ah.length === 0, `(a) every run ENDS or HOLDS — none walks for ever, the damaged ones too${show('a', w)}${show('ah', w)}${harms('ah', w)}`, { a: w.fails.a.slice(0, 5), damaged: w.fails.ah.slice(0, 5) });
  ok(w.fails.b.length === 0, `(b) a healthy mailbox is held only by ${M.STREAK_AT} of its own refusals under the same words met BACK TO BACK on their FIRST meeting (no reply tells them from the account's own) — at most ONCE FOR EVERY THREE such mails (${w.healthyHeld} holds over ${nTriples} triples), never twice on the same mails, and every healthy run ENDS after the lift${show('b', w)}`, w.fails.b.slice(0, 5));
  ok(w.fails.c.length === 0, `(c) in its true form: an account that refuses for good is HELD within ${M.STREAK_AT} asks of the refusal's start when at least ${M.STREAK_AT} first-met mails follow it (${w.refusingHeld}); else — THE SECOND LIMIT, ${w.second} mailboxes — its run ENDS with those mails «refused», the plain road's count and no more, and no one is told${show('c', w)}`, w.fails.c.slice(0, 5));
  ok(w.fails.d.length === 0 && w.fails.dh.length === 0, `(d) L3, whatever state is read back: the asks never pass the plain road (${M.REFUSE_AT} a mail that answered odd or is owed, 1 another) plus ${M.STREAK_AT} a hold — the restarted and the damaged runs too${show('d', w)}${show('dh', w)}${harms('dh', w)}`, { d: w.fails.d.slice(0, 5), damaged: w.fails.dh.slice(0, 5) });
  const today = judge(copy('  const firstMet = strikesOf(m) === 0 && !rowedOf(m);   // r10498 (L1, L2): met for the FIRST time, never in a row that held', '  const firstMet = true;', 'today\'s row rule', 'walk-today'), { damaged: false });
  const plainRoad = judge(copy(ROW_LINE_W, '  if (false) {', 'the plain road', 'walk-plain'), { damaged: false });
  const loose = judge(copy("  return typeof s === 'number' && Number.isInteger(s) && s >= 0 ? s : REFUSE_AT - 1;", '  return s;', 'the count read as it comes (this tip\'s form)', 'walk-count'), { plain: false });
  const noughtW = judge(copy(NOUGHT_LINE, '  if (s === null || s === undefined) return 0;', 'nothing read as nought (this commit\'s first form)', 'walk-nothing'), { plain: false });
  ok(today.fails.b.length > 0, `RED (r10498's form, any refusal joins): (b) breaks on ${today.fails.b.length} healthy mailboxes${show('b', today)}`);
  ok(plainRoad.fails.c.length > 0, `RED (the plain road, no row rule): (c) breaks on ${plainRoad.fails.c.length} refusing mailboxes — walked to their end, every mail «refused»${show('c', plainRoad)}`);
  ok(loose.fails.ah.length + loose.fails.dh.length > 0, `RED (67303426e's count, read as it comes): a damaged count — a text, an object, a negative — is never judged three: ${loose.fails.ah.length} damaged runs walk for ever, ${loose.fails.dh.length} pass the bound${show('ah', loose)}`);
  ok(noughtW.fails.dh.length > 0 && noughtW.fails.dh.every((i) => boxes[i].harm.field === 'strikes' && boxes[i].harm.kind === 'nothing'), `RED (this commit's first form, a count of nothing read as nought — the walk's own find at its first run): ${noughtW.fails.dh.length} damaged runs pass the bound, each a count damaged to nothing${harms('dh', noughtW)}`);

  // ⑫ U3b (主开发 r10434 (i), line 1): THE SAME 500 MAILBOXES IN THE CURSOR's FORM — the state as large as its exceptions is the run's ONLY
  // memory (the cache keeps the kept parts: a kept mail is not owed); EVERY STEP reads it back from its text; at the drawn cut THE HUB
  // RESTARTS and what was only owed is lost (an exception lands before the next ask, a kept mail's cursor is owed); then each walked again
  // with the write of a drawn ask LOST (a stop between the ask and its write), and again with one field of the state damaged.
  console.log('⑫ THE CURSOR\'s FORM (U3b): the state as large as its exceptions, read back from text at every step, a restart losing what was owed, a lost write, a damaged state');
  const PAGE = 3, STEP_C = 20e3;   // r10956: 20 s a call in ⑫ and ⑭ alike — the engine's hub minute never binds, so the two loops meet ask for ask
  const FIELDS_C = ['pass', 'cursor', 'firstDone', 'kept', 'written', 'rows', 'strikes', 'lastStrikeAt', 'lastStrikePass', 'end', 'rowed', 'row.ids', 'row.before', 'row.words'];
  const MAIL_F = new Set(['strikes', 'lastStrikeAt', 'lastStrikePass', 'end', 'rowed']);
  const walkC = (mod, box, { harm = false, lose = null, maxSteps = 900 } = {}) => {
    const ids = box.kinds.map((_, i) => `m${i}`), kindOf = (id) => box.kinds[ids.indexOf(id)];
    const kept = new Set(), oddIds = new Set(), rows = [], seq = [];
    let owed = J(mod.stateNew()), landed = owed, last = mod.stateNew(), now = 0, mailAsks = 0, liveAsks = 0, holds = 0, refusing = !!box.acct;
    let began = null, firstLeft = null, harmed = null, lost = null, maxRows = 0, maxBytes = 0, writes = 0, landings = 0, cutDone = false;
    const write = (st, land) => { owed = J(st); writes++; maxBytes = Math.max(maxBytes, Buffer.byteLength(owed)); if (land) { landed = owed; landings++; } };
    const acctNow = () => box.acct && refusing && mailAsks >= box.acct.start;
    const reply = (id) => (acctNow() ? { code: 'forbidden', status: 403, ...(box.acct.bare ? {} : { reason: ACCT }) }
      : kindOf(id) === 'kept' ? { ok: true } : kindOf(id) === 'shared' ? { code: 'forbidden', status: 403 } : kindOf(id) === 'own' ? { code: 'forbidden', status: 403, reason: `own-${id}` } : kindOf(id) === 'gone' ? { status: 404 } : { status: 500 });
    const firstOf = (st, id) => fresh({ mail: st.rows[id] || {} });
    const out = (o) => ({ ...o, mailAsks, liveAsks, holds, rows, began, firstLeft, harmed, lost, maxRows, maxBytes, writes, landings, asked: seq.map((q) => q.id),
      list: ids.map((id) => ({ odd: oddIds.has(id), keptPart: kept.has(id), end: last.rows[id] ? last.rows[id].end : null })) });
    for (let step = 0; step < maxSteps; step++) {
      if (!cutDone && mailAsks > box.cut) { owed = landed; cutDone = true; }   // A RESTART after the drawn ask: what was only owed is lost (r10956: cut by asks, as ⑭ cuts the engine)
      if (harm && step === box.harm.step) {   // a DAMAGED state on disk: one field, one wrong kind
        const f = FIELDS_C[Math.floor(box.harm.pick * 1e6) % FIELDS_C.length], bad = JSON.parse(J({ v: WRONG[box.harm.kind] })).v, o = JSON.parse(owed);
        if (f.startsWith('row.')) { o.row = o.row && typeof o.row === 'object' && !Array.isArray(o.row) ? o.row : { words: 'http-403', ids: [], before: {} }; o.row[f.slice(4)] = bad; harmed = f; }
        else if (MAIL_F.has(f)) { const open = Object.keys(o.rows).filter((k) => !mod.hasEnd(o.rows[k].end)); if (open.length) { const k = open[Math.floor(box.harm.pick * open.length)]; o.rows[k][f] = bad; harmed = `${k}.${f}`; } }
        else { o[f] = bad; harmed = f; }
        owed = J(o); landed = owed;
      }
      const rd = mod.stateRead({ value: JSON.parse(owed) });   // EVERY STEP: the state read back from its text
      if (!rd.state) return out({ held: rd.hold || rd.ended || 'missing' });
      let st = rd.state; last = st; maxRows = Math.max(maxRows, Object.keys(st.rows).length);
      const e = mod.stateEnd(st);
      if (e.write) { st = { ...st, written: true }; write(st, true); last = st; }
      if (e.done) return out({ done: true, counts: e.counts });
      const from = st.cursor === null ? 0 : ids.indexOf(st.cursor) + 1;   // THE STORE's ORDER after the cursor, a page of three: owed = no kept part
      const page = ids.slice(from).filter((id) => !kept.has(id)).slice(0, PAGE).map((id) => ({ id, keptPart: false }));
      const v = mod.stepNext(st, { page, now });
      if (v.hold) return out({ held: v.hold });
      if (v.firstDone) { write({ ...st, firstDone: true }, false); continue; }
      if (v.advance !== undefined) { write(mod.stateAfter(st, { id: v.advance, out: { skip: true }, pass: st.pass, first: true }).state, false); continue; }
      const cl = mod.stateClamped(st, v.clamped);
      if (cl.land) { st = cl.state; write(st, true); }
      if (v.done) return out({ stuck: 'a done the end did not say' });
      if (v.wait) { if (!(v.until > now)) return out({ stuck: true }); now = v.until; continue; }
      const id = v.ask;
      if (acctNow() && began === null) { began = mailAsks; firstLeft = ids.filter((y) => !kept.has(y) && !(st.rows[y] && mod.hasEnd(st.rows[y].end)) && firstOf(st, y)).length; }
      seq.push({ id, first: firstOf(st, id) });
      const c = mod.classify(reply(id)); mailAsks++; now += STEP_C;
      let o, r = null;
      if (c.cls === 'ok') { kept.add(id); o = { kept: true }; }   // the landing is its own durable write: the part is kept before the state says so
      else if (c.cls === 'end') o = { end: c.why };
      else if (c.cls === 'hold') return out({ held: c.why });
      else { oddIds.add(id); liveAsks++; now += STEP_C; r = mod.afterOdd(st.rows[id] || {}, { liveOk: true, pass: v.pass, now, id, c, streak: mod.streakOf(st.row, c) }); o = { odd: r }; }
      const a = mod.stateAfter(st, { id, out: o, pass: v.pass, first: v.first === true });
      if (lose === mailAsks - 1) { lost = id; owed = landed; continue; }   // THE STOP between this ask and its write: nothing of it lands
      write(a.state, a.land); last = a.state;
      if (r && r.next === 'hold') {
        holds++;
        const rid = [...Object.keys(r.restore || {}), id], tail = seq.slice(-rid.length);
        rows.push({ ids: rid, words: r.words, backToBack: tail.map((q) => q.id).join() === rid.join(), allFirst: tail.every((q) => q.first) });
        if (box.acct && refusing && mailAsks - 1 >= box.acct.start) { if (box.acct.lifts) { refusing = false; continue; } return out({ held: r.why }); }
        continue;
      }
    }
    return out({ forEver: true });
  };
  const wc = judge(M, { walker: walkC });
  const lostF = { a: [], d: [], e: [] }; let lostN = 0, maxRowsAll = 0, maxBytesAll = 0, writesAll = 0, landingsAll = 0, asksAll = 0;
  boxes.forEach((box, i) => {
    const t0 = walkC(M, box); maxRowsAll = Math.max(maxRowsAll, t0.maxRows); maxBytesAll = Math.max(maxBytesAll, t0.maxBytes); writesAll += t0.writes; landingsAll += t0.landings; asksAll += t0.mailAsks;
    const t = walkC(M, box, { lose: Math.floor(box.harm.pick * box.kinds.length) });
    if (t.lost !== null) lostN++;
    if (t.forEver || t.stuck) lostF.a.push(i);
    if (t.mailAsks > bound(t) + 1) lostF.d.push(i);
    if (t.done && t.list.some((x) => !x.keptPart && !M.hasEnd(x.end))) lostF.e.push(i);
  });
  const none = (j, ks) => ks.every((k) => j.fails[k].length === 0);
  console.log(`  · the cursor's form: ${BOXES} mailboxes, the state read back from text at every step, a restart at the drawn cut; ${asksAll} asks made ${writesAll} writes of the state, ${landingsAll} of them landed before the next ask (the exceptions); at most ${maxRowsAll} rows, ${maxBytesAll} bytes`);
  ok(none(wc, ['a', 'ah']), `(a) in the cursor's form every run ENDS or HOLDS, the damaged ones too (${FIELDS_C.length} fields of the state × ${KINDS.length} wrong kinds)${show('a', wc)}${show('ah', wc)}${harms('ah', wc)}`, { a: wc.fails.a.slice(0, 5), damaged: wc.fails.ah.slice(0, 5) });
  ok(none(wc, ['b', 'c']), `(b) and (c) hold in the cursor's form: a healthy mailbox held only by three first-met shared refusals back to back, once for every three (${wc.healthyHeld} holds); an account refusing for good held within three asks when three first-met mails follow (${wc.refusingHeld}), else its run ends (${wc.second})${show('b', wc)}${show('c', wc)}`, { b: wc.fails.b.slice(0, 5), c: wc.fails.c.slice(0, 5) });
  ok(none(wc, ['d', 'dh']), `(d) in the cursor's form the asks never pass the plain road plus three a hold — after a restart that lost what was owed, and whatever state is read back${show('d', wc)}${show('dh', wc)}${harms('dh', wc)}`, { d: wc.fails.d.slice(0, 5), damaged: wc.fails.dh.slice(0, 5) });
  ok(none(wc, ['e', 'eh']), `(e) THE END IS TRUE: a run that ends has every mail kept or ended — never a mail the cursor passed by unasked, the damaged ones too${show('e', wc)}${show('eh', wc)}${harms('eh', wc)}`, { e: wc.fails.e.slice(0, 5), damaged: wc.fails.eh.slice(0, 5) });
  ok(lostN > 0 && lostF.a.length === 0 && lostF.d.length === 0 && lostF.e.length === 0, `A STOP BETWEEN AN ASK AND ITS WRITE (${lostN} mailboxes, the write of a drawn ask lost): the ONE ask in flight is asked again, never two — the asks stay within the plain road plus three a hold plus ONE, every run ends or holds, and its end is true`, lostF);

  // ⑭ r10956 (M3's class): THE ENGINE's OWN LOOP — src/server/old-mail-engine.js driven over the SAME 500 mailboxes (every kind of end,
  // the account's refusal, a restart at the drawn ask, a write lost) on an in-memory stand-in of its files with the walk's own model (a
  // write handed is this process's truth; an exception LANDS; a restart keeps only what landed), judged by the walk's laws AND COMPARED,
  // mailbox by mailbox, with the cursor's walk ⑫: the same mails asked in the same order, the same live reads, the same holds, the same end.
  // A second driver no leg compares with the first is a second program.
  console.log('⑭ THE ENGINE\'s OWN LOOP over the same mailboxes (r10956): judged by the walk\'s laws and compared with ⑫, ask for ask');
  const memDisk = () => ({ landed: null, owed: null, marks: new Map(), swallow: false });
  const memFiles = (disk) => ({
    oldMailRead: async () => { const t = disk.owed !== null ? disk.owed : disk.landed; return t === null ? { missing: true } : { value: JSON.parse(t) }; },
    oldMailWrite: async (a, st, { land = false } = {}) => { if (disk.swallow) return true; disk.owed = J(st); if (land) disk.landed = disk.owed; return true; },
    oldMailOwners: async () => [...disk.marks.entries()].map(([g, m]) => ({ g, ...m })),
    oldMailTake: async (a, g, m) => { if (disk.marks.has(g)) return 'exists'; disk.marks.set(g, { ...m }); return true; },
    oldMailOwnerAfter: async (a, g) => ([...disk.marks.keys()].some((x) => x > g) ? 'later' : disk.marks.has(g) ? false : 'gone'),
    oldMailPrune: async (a, g) => { let n = 0; for (const x of [...disk.marks.keys()]) if (x < g) { disk.marks.delete(x); n++; } return n; },
    oldMailDrop: async () => { disk.landed = disk.owed = null; disk.marks.clear(); return true; },
  });
  const walkE = async (EM, box, { lose = null, maxSteps = 4000 } = {}) => {
    const ids = box.kinds.map((_, i) => `m${i}`), kindOf = (id) => box.kinds[ids.indexOf(id)];
    const kept = new Set(), oddIds = new Set(), asked = [], live = new Set();
    const disk = memDisk(), files = memFiles(disk), clock = { t: 0 };
    let mailAsks = 0, liveAsks = 0, holds = 0, refusing = !!box.acct, pid = 1, cutDone = false, lost = null, stop = false, lastOdd = false, monoExtra = 0;
    const mk = () => { live.add(pid); return runsOf(EM, { files, self: { pid, start: `l${pid}`, bootId: 'b' }, verdictOf: (mk0) => (live.has(mk0.pid) ? 'same' : 'gone'), now: () => clock.t, mono: () => clock.t + monoExtra }); };
    const restart = () => { disk.owed = null; live.delete(pid); pid++; R = mk(); };   // the hub's process ends: what was only owed is lost; a new process, a new mark
    let R = mk();
    await files.oldMailWrite('acc', M.stateNew(), { land: true });   // THE START (U3c's): one state written
    const acctNow = () => box.acct && refusing && mailAsks >= box.acct.start;
    const doors = {
      page: async (cursor, n) => { const from = cursor === null ? 0 : ids.indexOf(cursor) + 1; return ids.slice(from).filter((id) => !kept.has(id)).slice(0, n).map((id) => ({ id, keptPart: false })); },
      ask: async (id) => {
        const r = acctNow() ? { code: 'forbidden', status: 403, ...(box.acct.bare ? {} : { reason: ACCT }) }
          : kindOf(id) === 'kept' ? { ok: true } : kindOf(id) === 'shared' ? { code: 'forbidden', status: 403 } : kindOf(id) === 'own' ? { code: 'forbidden', status: 403, reason: `own-${id}` } : kindOf(id) === 'gone' ? { status: 404 } : { status: 500 };
        mailAsks++; asked.push(id); clock.t += STEP_C; lastOdd = r.ok !== true && r.status !== 404;
        if (r.ok === true) kept.add(id);   // the landing is its own durable write
        if (lose === mailAsks - 1) { stop = true; disk.swallow = true; lost = id; }   // THE STOP between this ask and its write
        return r;
      },
      live: async () => { liveAsks++; clock.t += STEP_C; return true; },
    };
    const out = (o) => { const t = disk.owed !== null ? disk.owed : disk.landed, st = t ? JSON.parse(t) : { rows: {} };
      return { ...o, mailAsks, liveAsks, holds, lost, asked, list: ids.map((id) => ({ odd: oddIds.has(id), keptPart: kept.has(id), end: st.rows && st.rows[id] ? st.rows[id].end : null })) }; };
    for (let n = 0; n < maxSteps; n++) {
      if (!cutDone && mailAsks > box.cut) { cutDone = true; restart(); }   // A RESTART after the drawn ask — at the top of the loop, as ⑫ cuts (a hold's step too)
      const v = await R.step('acc', doors);
      if (stop) { stop = false; disk.swallow = false; if (lastOdd) oddIds.add(lost); if (!cutDone && mailAsks > box.cut) cutDone = true; restart(); continue; }   // the process stopped there: nothing of that step landed (that restart serves the drawn cut too, as in ⑫)
      if (v.asked !== undefined) { if (v.cls === 'odd') oddIds.add(v.asked); continue; }
      if (v.wait === 'set-aside') { clock.t = v.until; continue; }
      if (v.wait === 'hub-minute' || v.wait === 'pages') { clock.t += STEP_C; continue; }
      if (v.wait === 'start-minute') { monoExtra += 60e3; continue; }   // r11014 T3: a new process's first minute passes on the rising clock alone (the strikes' clock stands)
      if (v.done) return out({ done: true, counts: v.counts });
      if (v.hold === 'account-refused') {
        holds++; oddIds.add(asked[asked.length - 1]);
        if (box.acct && refusing && mailAsks - 1 >= box.acct.start) { if (!box.acct.lifts) return out({ held: v.hold }); refusing = false; }
        R.lift('acc'); continue;   // a person's act lifts it (a row of the mails' own refusals, or the account's lifted)
      }
      return out({ held: v.hold || v.wait || v.ended || 'notStarted' });
    }
    return out({ forEver: true });
  };
  const EREL = 'src/server/old-mail-engine.js', ESRC = fs.readFileSync(path.join(REPO, EREL), 'utf8');
  const EM = require(path.join(REPO, EREL));
  const copyE = (a, b, what, tag) => MUT.load(EREL, anchored(ESRC, a, b, what), `ome-${tag}`);
  const sameRun = (e, c) => e.mailAsks === c.mailAsks && e.liveAsks === c.liveAsks && e.holds === c.holds && !!e.done === !!c.done && (e.held || null) === (c.held || null)
    && e.asked.join() === c.asked.join() && (!e.done || J(e.counts) === J(c.counts));
  const engineWalk = async (EMod) => {
    const f = { a: [], d: [], e: [], same: [], lostA: [], lostD: [], lostSame: [] }; let n = 0;
    for (let i = 0; i < boxes.length; i++) {
      const box = boxes[i], tE = await walkE(EMod, box), tC = walkC(M, box);
      n++;
      if (tE.forEver || tE.stuck || !(tE.done || tE.held)) f.a.push(i);
      if (tE.mailAsks > bound(tE)) f.d.push(i);
      if (tE.done && tE.list.some((x) => !x.keptPart && !M.hasEnd(x.end))) f.e.push(i);
      if (!sameRun(tE, tC)) f.same.push(i);
      const lose = Math.floor(box.harm.pick * box.kinds.length), lE = await walkE(EMod, box, { lose }), lC = walkC(M, box, { lose });
      if (lE.forEver || !(lE.done || lE.held)) f.lostA.push(i);
      if (lE.mailAsks > bound(lE) + 1) f.lostD.push(i);
      if (!sameRun(lE, lC)) f.lostSame.push(i);
    }
    return { f, n };
  };
  const ew = await engineWalk(EM);
  const showE = (k) => (ew.f[k].length ? ` — first: ${J(boxes[ew.f[k][0]])}` : '');
  const diffOf = async (k) => { if (!ew.f[k].length) return ''; const box = boxes[ew.f[k][0]], o = k === 'lostSame' ? { lose: Math.floor(box.harm.pick * box.kinds.length) } : {}; const e = await walkE(EM, box, o), c = walkC(M, box, o);
    const brief = (t) => J({ asked: t.asked.join(','), asks: t.mailAsks, lives: t.liveAsks, holds: t.holds, done: !!t.done, held: t.held || null, counts: t.counts || null });
    return ` — the engine ${brief(e)} — the walk ${brief(c)}`; };
  const diffSame = await diffOf('same'), diffLost = await diffOf('lostSame');
  ok(Object.values(ew.f).every((x) => x.length === 0), `THE ENGINE's LOOP over the ${ew.n} mailboxes: every run ends or holds, the asks within the plain road plus three a hold (plus ONE after a lost write), the end true — and, mailbox by mailbox, THE SAME RUN as the cursor's walk ⑫ (the same mails asked in the same order, the same live reads, the same holds, the same end), plainly and with a write lost${showE('same')}${diffSame}${showE('lostSame')}${diffLost}${showE('a')}`, Object.fromEntries(Object.entries(ew.f).map(([k, v]) => [k, v.slice(0, 5)])));
  const atTip = copyE(`        const e2 = OMR.stateEnd(st);
        if (e2.done) {
          st = { ...st, written: true };
          if (!(await writeState(account, st, { land: true }))) return hold(account, 'store-error');
          done.add(account); if (running === account) running = null;
          return { done: true, counts: e2.counts, said: e2.write };
        }
`, '', 'the end not judged again after the first pass (fe801b0dd)', 'end-at-tip');
  const ewRed = await engineWalk(atTip);
  ok(ewRed.f.same.length > 0, `RED (the engine at fe801b0dd, the end not judged after the first pass): ${ewRed.f.same.length} of the walk's runs differ from ⑫ — a finished run answered as a hold`);
  // r10956 M3: THROUGH THE ENGINE — a mailbox all kept, and one ending in a mail that is gone, each driven to its end and said ONCE
  const endScene = async (EMod, kinds) => {
    const disk = memDisk(), files = memFiles(disk), clock = { t: 0 }, kept = new Set(), ids = kinds.map((_, i) => `k${i}`);
    const R = runsOf(EMod, { files, self: { pid: 7, start: 'l7', bootId: 'b' }, verdictOf: () => 'same', now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
    await files.oldMailWrite('acc', M.stateNew(), { land: true });
    const doors = { page: async (c, n) => ids.slice(c === null ? 0 : ids.indexOf(c) + 1).filter((x) => !kept.has(x)).slice(0, n).map((id) => ({ id, keptPart: false })),
      ask: async (id) => { clock.t += STEP_C; const k = kinds[ids.indexOf(id)]; if (k === 'kept') { kept.add(id); return { ok: true }; } return { status: 404 }; }, live: async () => true };
    const seen = [];
    for (let i = 0; i < 40; i++) { const v = await R.step('acc', doors); seen.push(v.done ? 'done' : v.asked !== undefined ? 'asked' : v.hold ? `hold:${v.hold}` : J(v)); if (v.done || v.hold) { if (v.done) seen.push(J(v.counts), (await R.step('acc', doors)).said === false ? 'said-once' : 'said-twice'); break; } }
    return seen;
  };
  const allKept = await endScene(EM, ['kept', 'kept', 'kept']), endsGone = await endScene(EM, ['kept', 'gone']);
  const allKeptRed = await endScene(atTip, ['kept', 'kept', 'kept']);
  ok(allKept.includes('done') && allKept.includes('said-once') && endsGone.includes('done') && endsGone.includes('said-once') && !allKept.some((x) => x.startsWith('hold')),
    `THE END IS SAID AT THE STEP THAT REACHES IT, through the engine: a mailbox all kept (${allKept.join(' → ')}) and one ending in a mail that is gone (${endsGone.join(' → ')}) — each ENDS, its end said ONCE, never a hold`);
  ok(allKeptRed.some((x) => x === 'hold:store-error'), `RED (the engine at fe801b0dd): the ordinary mailbox ends its first pass and the step answers a HOLD under the store's name (${allKeptRed.join(' → ')})`);
  // r10956 M2: NO MINUTE HOLDS A SEVENTH CALL — the engine at its full pace (the clock moving a second a call) over odd answers: every
  // call to the provider (the asks AND the live reads) is counted, in EVERY window of a minute, at most six
  const minuteScene = async (EMod) => {   // the calls of a step at ONE instant, the clock a second a step; a kept mail first, so the count of calls in the minute runs odd
    const disk = memDisk(), files = memFiles(disk), clock = { t: 0 }, ids = Array.from({ length: 40 }, (_, i) => `o${i}`), calls = [];
    const R = runsOf(EMod, { files, self: { pid: 8, start: 'l8', bootId: 'b' }, verdictOf: () => 'same', now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
    await files.oldMailWrite('acc', M.stateNew(), { land: true });
    const doors = { page: async (c, n) => ids.slice(c === null ? 0 : ids.indexOf(c) + 1).slice(0, n).map((id) => ({ id, keptPart: false })),
      ask: async (id) => { calls.push(clock.t); return id === 'o0' ? { ok: true } : { status: 500 }; }, live: async () => { calls.push(clock.t); return true; } };
    let putOff = 0;   // r11335 P1: a live read put off at its own count (the ask let go without the slot it needs)
    for (let i = 0; i < 400 && calls.length < 60; i++) { const v = await R.step('acc', doors); if (v.wait === 'live-minute') putOff++; if (v.wait === 'set-aside') clock.t = v.until; else if (v.hold || v.done) break; else clock.t += 1e3; }
    let worst = 0;
    for (const t0 of calls) worst = Math.max(worst, calls.filter((t) => t >= t0 && t < t0 + 60e3).length);
    return { calls: calls.length, worst, putOff };
  };
  const mins = await minuteScene(EM);
  const SLOT = 'asksLastMinute: asks.length + worstCalls });', LIVE_AGAIN = "      { const t2 = tick(); prune(t2); if (asks.length + liveWorstCalls > OMR.HUB_ASKS_PER_MIN) return { wait: 'live-minute' }; }\n";
  const sevenRed = await minuteScene(MUT.load(EREL, anchored(anchored(ESRC, SLOT, 'asksLastMinute: asks.length });', 'the live read not counted before the ask (fe801b0dd)'), LIVE_AGAIN, '', 'nor the minute read again before it (fe801b0dd)'), 'ome-seventh-call'));
  const slotRed = await minuteScene(copyE(SLOT, 'asksLastMinute: asks.length });', 'the live read\'s slot not kept at the ask', 'no-slot'));
  ok(mins.calls >= 40 && mins.worst <= 6 && mins.putOff === 0, `NO MINUTE HOLDS A SEVENTH CALL: ${mins.calls} calls to the provider at the full pace over odd answers (each ask and its live read), the most in any window of a minute ${mins.worst} — every call counted before it goes, the live read's slot kept (no live read put off: ${mins.putOff})`);
  ok(sevenRed.worst > 6, `RED (the engine at fe801b0dd, an ask let go while the live read it needs does not fit, the minute not read again before it): ${sevenRed.worst} calls in one minute`);
  ok(slotRed.worst <= 6 && slotRed.putOff > 0, `RED (the slot not kept at the ask, r11335 P1's second door standing): no seventh call (${slotRed.worst}), but asks let go whose live read must be put off (${slotRed.putOff}) — the slot's own leg`, slotRed);
  // r11014 T3 — SIX A MINUTE ACROSS A RESTART, ON A CLOCK THAT ONLY RISES. Two lives of the hub inside one minute (the second starts one
  // second after the first stood at six): at most six calls in ANY minute across both — the second life's first ask waits a whole minute
  const lifeScene = async (EMod) => {
    const disk = memDisk(), files = memFiles(disk), m = { t: 0 }, ids = Array.from({ length: 40 }, (_, i) => `o${i}`), calls = [], live = new Set([1]);
    const mk = (pid) => runsOf(EMod, { files, self: { pid, start: `l${pid}`, bootId: 'b' }, verdictOf: (x) => (live.has(x.pid) ? 'same' : 'gone'), now: () => m.t, mono: () => m.t });
    await files.oldMailWrite('acc', M.stateNew(), { land: true });
    const doors = { page: async (c, n) => ids.slice(c === null ? 0 : ids.indexOf(c) + 1).slice(0, n).map((id) => ({ id, keptPart: false })),
      ask: async () => { calls.push(m.t); return { status: 500 }; }, live: async () => { calls.push(m.t); return true; } };
    let R = mk(1);
    for (let i = 0; i < 400 && calls.length < 6; i++) { const v = await R.step('acc', doors); if (v.hold || v.done) break; m.t += 1e3; }
    live.delete(1); live.add(2); R = mk(2);   // the hub restarts one second later: a new process, an empty minute in memory
    for (let i = 0; i < 400 && calls.length < 12; i++) { const v = await R.step('acc', doors); if (v.wait === 'set-aside') m.t = v.until; else if (v.hold || v.done) break; else m.t += 1e3; }
    let worst = 0;
    for (const t0 of calls) worst = Math.max(worst, calls.filter((t) => t >= t0 && t < t0 + 60e3).length);
    return { calls: calls.length, worst };
  };
  const lives = await lifeScene(EM);
  const noFirstMinute = copyE("    if (t - started < firstAskAfterMs) return { wait: 'start-minute' };   // r11014 T3: a process's FIRST ask waits a whole minute after its driver's start\n", '', 'a new process asks at once (3463810d6)', 'first-minute');
  const livesRed = await lifeScene(noFirstMinute);
  ok(lives.calls >= 12 && lives.worst <= 6, `TWO LIVES OF THE HUB INSIDE ONE MINUTE: ${lives.calls} calls, the most in any minute across both ${lives.worst} — a process's first ask waits a whole minute after its driver's start (r11014 T3)`);
  ok(livesRed.worst > 6, `RED (3463810d6: a new process asks at once — its minute in memory empty): ${livesRed.worst} calls in one minute`);
  // …and the minute on a clock that ONLY RISES: the wall clock stepped an hour FORWARD never clears a full minute early; stepped two hours BACK
  // it never holds the run past a minute
  const clockScene = async (EMod, dir) => {   // the minute filled (six calls), then the wall clock stepped (dir: 'fwd' an hour forward, one second passing; 'back' two hours back, a minute passing)
    const disk = memDisk(), files = memFiles(disk), m = { t: 0 }, w = { t: 5e9 }, ids = Array.from({ length: 20 }, (_, i) => `o${i}`);
    const R = runsOf(EMod, { files, self: { pid: 9, start: 'l9', bootId: 'b' }, verdictOf: () => 'same', now: () => w.t, mono: () => m.t, firstAskAfterMs: 0 });
    await files.oldMailWrite('acc', M.stateNew(), { land: true });
    let n = 0;
    const doors = { page: async (c, k) => ids.slice(c === null ? 0 : ids.indexOf(c) + 1).slice(0, k).map((id) => ({ id, keptPart: false })),
      ask: async () => { n++; return { status: 500 }; }, live: async () => { n++; return true; } };
    for (let i = 0; i < 10 && n < 6; i++) { await R.step('acc', doors); m.t += 1e3; }
    if (dir === 'fwd') { w.t += 3600e3; m.t += 1e3; } else { w.t -= 7200e3; m.t += 61e3; }
    const v = await R.step('acc', doors);
    return v.wait || (v.asked !== undefined ? 'asked' : J(v));
  };
  const clk = { fwd: await clockScene(EM, 'fwd'), back: await clockScene(EM, 'back') };
  const wallMinute = copyE("  const tick = () => mono();       // r11014 T3: the minute is counted on a clock that only rises — a wall clock stepped forward never clears it early, one stepped back never holds the run longer than a minute\n", "  const tick = () => now();\n", 'the minute on the wall clock (3463810d6)', 'wall-minute');
  const clkRed = { fwd: await clockScene(wallMinute, 'fwd'), back: await clockScene(wallMinute, 'back') };
  ok(clk.fwd === 'hub-minute' && clk.back === 'asked', `THE MINUTE ON A CLOCK THAT ONLY RISES: the wall clock an hour forward — still «${clk.fwd}» (the minute not cleared early); two hours back after a minute — «${clk.back}» (never held past a minute)`);
  ok(clkRed.fwd === 'asked' && clkRed.back !== 'asked', `RED (3463810d6: the minute on the wall clock): an hour forward clears it at once («${clkRed.fwd}»); two hours back holds the run past its minute («${clkRed.back}» — the wall's minute, or its start, now in the future)`);
}
console.log('⑬ U3b: the state read back, the cursor\'s page, the owner of the run across hub processes, the size by arithmetic');
{
  // line 1: a missing state starts nothing; an unreadable one holds by name; a version this build does not know reads as ENDED
  const good = { ...M.stateNew(), pass: 2, cursor: 'm4', firstDone: true, kept: 7, rows: { m2: { strikes: 1, lastStrikeAt: 5, lastStrikePass: 1 } } };
  const reads = [[{ missing: true }, 'missing'], [{ error: { code: 'EIO' } }, 'hold'], [{ value: [] }, 'hold'], [{ value: 'x' }, 'hold'], [{ value: { ...good, v: 2 } }, 'ended'],
    [{ value: { ...good, pass: 0 } }, 'hold'], [{ value: { ...good, pass: 1e300 } }, 'hold'], [{ value: { ...good, kept: 2 ** 53 } }, 'hold'], [{ value: { ...good, cursor: '' } }, 'hold'], [{ value: { ...good, cursor: 7 } }, 'hold'], [{ value: { ...good, kept: -1 } }, 'hold'],
    [{ value: { ...good, firstDone: 'yes' } }, 'hold'], [{ value: { ...good, written: null } }, 'hold'], [{ value: { ...good, rows: [] } }, 'hold'], [{ value: { ...good, rows: { m2: 3 } } }, 'hold'],
    [{ value: JSON.parse(J(good)) }, 'state']];
  const kindOf = (v) => (v.missing ? 'missing' : v.hold ? 'hold' : v.ended ? 'ended' : v.state ? 'state' : '?');
  const got = reads.map(([r]) => kindOf(M.stateRead(r)));
  ok(got.every((k, i) => k === reads[i][1]) && M.stateRead({ value: { ...good, v: 2 } }).ended === 'state-version' && M.stateRead({ error: {} }).hold === 'state-unreadable',
    `the state read back: missing starts nothing, a failed read or a top field not of its own kind HOLDS by name («state-unreadable»), a version this build does not know reads as ENDED, a good one is the state (${got.join(' ')})`);
  const anyV = copy("  if (v.v !== STATE_V) return { ended: 'state-version' };", '', 'any version read as this one', 'state-any-version');
  ok(!!anyV.stateRead({ value: { ...good, v: 2 } }).state, 'RED (a state of any version read as this one): a newer build\'s state walks on under this build\'s laws — the leg above would go red');
  const unsafe = copy("const isCount = (n) => Number.isSafeInteger(n) && n >= 0;   // a SAFE whole number: past 2^53 a pass + 1 is the same pass (the run would wait for ever)", "const isCount = (n) => typeof n === 'number' && Number.isInteger(n) && n >= 0;", 'a count past 2^53 read as a count (this unit\'s first draft)', 'pass-unsafe');
  const huge = unsafe.stateRead({ value: { ...good, pass: 1e300 } });
  const stuck = huge.state ? unsafe.stepNext({ ...huge.state, rows: { m2: { strikes: 1, lastStrikeAt: 0, lastStrikePass: 1e300 } } }, { now: 0 }) : null;
  ok(!!huge.state && stuck && stuck.wait === 'set-aside' && unsafe.stepNext({ ...huge.state, rows: { m2: { strikes: 1, lastStrikeAt: 0, lastStrikePass: 1e300 } } }, { now: stuck.until }).wait === 'set-aside',
    'RED (this unit\'s first draft: a pass past 2^53 read as a pass): pass + 1 IS the pass — a mail struck in it waits for ever, at every time (the run neither ends nor holds) — the leg above would go red');
  // the cursor's page: only an EMPTY page ends the first pass; mails all passed by move the cursor
  const st = { ...M.stateNew(), rows: { a: { end: 'gone' }, b: { strikes: 1, lastStrikeAt: 0, lastStrikePass: 1 } } };
  const passBy = M.stepNext(st, { page: [{ id: 'a' }, { id: 'b' }], now: 0 }), empty = M.stepNext(st, { page: [], now: 0 }), asks = M.stepNext(st, { page: [{ id: 'a' }, { id: 'c' }], now: 0 }), bad = M.stepNext(st, { page: [{ id: 7 }], now: 0 });
  ok(passBy.advance === 'b' && empty.firstDone === true && asks.ask === 'c' && asks.first === true && bad.hold === 'store-error',
    'the cursor\'s page: a page whose mails all have their end or struck in this pass MOVES THE CURSOR past them (never ends the pass); only an empty page ends the first pass; the store\'s order of the wrong kind holds', { passBy, empty, asks, bad });
  // r10956 M1 — NOT READ IS NEVER EMPTY: a page that is not a list, or none at all, HOLDS under the store's name; only [] ends the pass
  const notList = [M.stepNext(st, { page: 'x', now: 0 }), M.stepNext(st, { now: 0 }), M.stepNext(st, { page: null, now: 0 }), M.stepNext(st, { page: { id: 'a' }, now: 0 })];
  ok(notList.every((v) => v.hold === 'store-error') && M.stepNext(st, { page: [], now: 0 }).firstDone === true, 'NOT READ IS NEVER EMPTY: a page that is not a list — a text, nothing, null, an object — HOLDS under the store\'s name; only an empty list ends the first pass', notList);
  const emptyRed = copy("    if (!Array.isArray(page)) return { hold: 'store-error' };\n    const list = page;\n", '    const list = Array.isArray(page) ? page : [];\n', 'not a list read as empty (fe801b0dd)', 'page-not-list');
  ok(emptyRed.stepNext(st, { now: 0 }).firstDone === true, 'RED (fe801b0dd: a page that is not a list read as empty): the first pass ends, every mail after the cursor never asked, and the end said as true — the leg above would go red');
  const pageEnds = copy('    return { advance: past };   // the cursor moves past them (written, not awaited) and the store gives the next page', '    return { firstDone: true };', 'a page passed by ends the first pass (this unit\'s first draft)', 'page-ends-pass');
  ok(pageEnds.stepNext(st, { page: [{ id: 'a' }, { id: 'b' }], now: 0 }).firstDone === true, 'RED (this unit\'s first draft: a page passed by ends the first pass): every mail after those three would never be asked and the end line would count them — the leg above would go red');
  // a kept mail BREAKS the run's row and that write LANDS (a restart never brings back a row a kept mail broke)
  const rowed = { ...M.stateNew(), row: { words: 'http-403', ids: ['a'], before: { a: {} } }, rows: { a: { strikes: 1, lastStrikeAt: 0, lastStrikePass: 1 } } };
  const k = M.stateAfter(rowed, { id: 'b', out: { kept: true }, pass: 1, first: true }), plain = M.stateAfter(M.stateNew(), { id: 'c', out: { kept: true }, pass: 1, first: true });
  const odd = M.stateAfter(M.stateNew(), { id: 'd', out: { odd: { mail: { strikes: 1, lastStrikeAt: 9, lastStrikePass: 1 }, next: 'aside', streak: null } }, pass: 1, first: true });
  const held = M.stateAfter(rowed, { id: 'e', out: { hold: 'rate-minute' }, pass: 1, first: true });
  ok(k.state.row === null && k.land === true && plain.land === false && plain.state.cursor === 'c' && plain.state.kept === 1 && !plain.state.rows.c && odd.land === true && odd.state.rows.d.strikes === 1 && held.state === rowed && held.land === false,
    'the state after an ask: a kept mail has NO row and only moves the cursor (owed, not awaited) — unless it breaks a row, which LANDS; a strike lands before the next ask; a hold settles nothing (the cursor unmoved)', { k: [k.land, k.state.row], plain: [plain.land, plain.state.cursor], odd: odd.land });
  const rowKept = copy('    st.row = null; return { state: st, land: !!state.rows[id] || state.row !== null }; }',
    '    return { state: st, land: !!state.rows[id] }; }', 'a kept mail leaves the row standing, unlanded', 'kept-row');
  const kr = rowKept.stateAfter(rowed, { id: 'b', out: { kept: true }, pass: 1, first: true });
  ok(kr.state.row !== null && kr.land === false, 'RED (a kept mail that leaves the row standing, its write not landed): refused · kept · refused · refused would hold after a restart — the leg above would go red');
  // line 2: the owner — the newest generation; a live owner or one this process cannot judge is never taken; a gone one is, by the NEXT generation
  const self = { pid: 41, start: 'l900', bootId: 'b1' }, other = { pid: 52, start: 'l700', bootId: 'b1' };
  const V = (w) => () => w;
  const cases = [[[], 'same', 'take', 1], [[{ g: 3, ...self }], 'gone', 'own', 3], [[{ g: 2, ...other }], 'same', 'hold'], [[{ g: 2, ...other }], 'unknown', 'hold'],
    [[{ g: 2, ...other }], 'gone', 'take', 3], [[{ g: 2, ...other }], 'pid-recycled', 'take', 3], [[{ g: 2, ...other }], 'zombie', 'take', 3], [[{ g: 2, unreadable: true }], 'gone', 'hold', 'owner-unreadable'],
    [[{ g: 2, ...self }, { g: 3, ...other }], 'same', 'hold'], [[{ g: 4, ...other }], 'throws', 'hold']];
  const ov = cases.map(([marks, w]) => M.ownerVerdict(marks, { self, verdictOf: w === 'throws' ? () => { throw new Error('x'); } : V(w) }));
  ok(ov.every((v, i) => (cases[i][2] === 'hold' ? v.hold === (cases[i][3] || 'another-hub') : v[cases[i][2]] === cases[i][3])),
    'the owner of the run across hub processes: none → take the first generation; ours → own it; a live owner, one this process cannot judge, an unreadable mark, or a newer generation than ours → HOLD («another-hub», nothing asked; an unreadable mark names its own door, «owner-unreadable» — r10956 S1); a gone one (another boot, its pid recycled, a zombie) → take the NEXT generation (an exclusive create: one taker wins)', ov);
  const unknownGone = copy("  return v === 'gone' || v === 'pid-recycled' || v === 'zombie' ? { take: top.g + 1 } : { hold: 'another-hub' };", "  return v !== 'same' ? { take: top.g + 1 } : { hold: 'another-hub' };", 'an owner it cannot judge taken over', 'owner-unknown');
  ok(unknownGone.ownerVerdict([{ g: 2, ...other }], { self, verdictOf: V('unknown') }).take === 3, 'RED (an owner this process cannot judge taken as gone): a second hub whose process table cannot be read takes a LIVE run — two runs — the leg above would go red');
  // r11014 T2 — M1's CLASS, every default of the range read: marks not a list, an outcome of no kind, a state or a clock not handed — each HOLDS
  const tNoMarks = M.ownerVerdict('x', { self, verdictOf: V('gone') }), tNoState = M.stepNext(undefined, { page: [], now: 0 }), tNoNow = M.stepNext(st, { page: [] });
  const tNoOut = M.stateAfter(st, { id: 'a', out: {}, pass: 1, first: true }), tNoPass = M.stateAfter(st, { id: 'a', out: { kept: true }, first: true });
  ok(tNoMarks.hold === 'owner-unreadable' && tNoState.hold === 'store-error' && tNoNow.hold === 'store-error' && tNoOut.hold === 'store-error' && tNoOut.state === st && tNoPass.hold === 'store-error' && tNoPass.state === st,
    'NO DEFAULT READS «NOT HANDED» AS A VALUE (r11014 T2): marks not a list hold («owner-unreadable», never «no marks», which would take); a state or a clock not handed holds; an outcome of no known kind, or a pass not handed, holds with the state as it stood — the cursor never moved past a mail it never asked', { tNoMarks, tNoState, tNoNow, tNoOut: tNoOut.hold, tNoPass: tNoPass.hold });
  const marksRed = copy("  if (!Array.isArray(marks)) return { hold: 'owner-unreadable' };   // r11014 T2: marks not read are never «no marks» (which would take)\n  const list = marks.filter(", "  const list = (Array.isArray(marks) ? marks : []).filter(", 'marks not a list read as none (3463810d6)', 'marks-none');
  ok(marksRed.ownerVerdict('x', { self, verdictOf: V('gone') }).take === 1, 'RED (3463810d6: marks not a list read as none): the run is TAKEN over marks it never read — the leg above would go red');
  const outRed = copy("  if (!known || !isCount(pass) || pass < 1 || !isPlain(state)) return { state, land: false, hold: 'store-error' };\n", '', 'an outcome of no kind settles as an ask (3463810d6)', 'out-none');
  const oR = outRed.stateAfter(st, { id: 'a', out: {}, pass: 1, first: true });
  ok(oR.state.cursor === 'a' && !oR.hold, 'RED (3463810d6: an outcome of no kind): the cursor moves PAST a mail it never asked — the leg above would go red');
  // r10434 (i), BY ARITHMETIC: the state's size at 100 000 owed mails with one in a thousand an exception, every row in its largest form
  const big = M.stateNew(); big.pass = 999999; big.cursor = 'f'.repeat(16); big.firstDone = true; big.kept = 99900; big.written = false;
  for (let i = 0; i < 100; i++) big.rows[(0x18c2f00000000000n + BigInt(i) * 7919n).toString(16)] = { strikes: 3, lastStrikeAt: 1799999999999, lastStrikePass: 999999, end: 'refused', rowed: true };
  big.row = { words: 'x'.repeat(64), ids: ['a'.repeat(16), 'b'.repeat(16)], before: { ['a'.repeat(16)]: { strikes: 2, lastStrikeAt: 1799999999999, lastStrikePass: 999999, rowed: true }, ['b'.repeat(16)]: { strikes: 2, lastStrikeAt: 1799999999999, lastStrikePass: 999999, rowed: true } } };
  const bytes = Buffer.byteLength(JSON.stringify(big, null, 1)), small = Buffer.byteLength(JSON.stringify(M.stateNew(), null, 1));
  console.log(`  · THE STATE BY ARITHMETIC: at 100 000 owed mails, one in a thousand an exception — 100 rows, each in its largest form, and a row of the run standing: ${bytes} bytes (a state with no row: ${small} bytes); one whole write per exception, landed before the next ask; a kept mail moves the cursor only (owed, not awaited)`);
  ok(bytes <= 16 * 1024 && small <= 256, `the state is as large as its exceptions: ${bytes} bytes at 100 000 owed with 100 exceptions (≤ 16 KiB), ${small} bytes with none — never as large as the mailbox`);
  // 主开发 r15488: WHAT ONE KEPT TEXT TAKES — the state's bytes beside its count: added where told, NOT KNOWN for good where one mail's size
  // is not; read back; one that is no count is not known and never holds the run; the mean from the hundredth mail on, in two figures
  const after = (mod, s, out) => mod.stateAfter(s, { id: 'm', out, pass: 1, first: true }).state;
  const two = after(M, M.stateNew(), { kept: true, n: 2, bytes: 3000 }), nought = after(M, two, { kept: true, n: 0 }), ended = after(M, two, { end: 'removed', n: 1, bytes: 500 }), untold = after(M, two, { kept: true, n: 1 }), later = after(M, untold, { kept: true, n: 1, bytes: 900 });
  ok(two.kept === 2 && two.bytes === 3000 && nought.bytes === 3000 && ended.kept === 3 && ended.bytes === 3500 && untold.kept === 3 && untold.bytes === undefined && later.kept === 4 && later.bytes === undefined && after(M, two, { kept: true, n: 1, bytes: -4 }).bytes === undefined,
    'the kept texts\' size: added with its mails (an ask that landed none, or that ended, too); a mail counted without its size leaves it NOT KNOWN, and a size told later does not bring it back', { two, nought, ended, untold, later });
  const reread = (b) => M.stateRead({ value: { ...M.stateNew(), kept: 200, bytes: b } });
  ok(reread(5).state.bytes === 5 && [undefined, null, -1, 1.5, 'x', 2 ** 53].every((b) => { const r = reread(b); return !!r.state && !('bytes' in r.state) && M.keptMeanKb(r.state) === null; }),
    'the size read back; one that is no count (an earlier build\'s state has none) reads as not known, never as nought, and never holds the run');
  const mean = (kept, kbEach) => M.keptMeanKb({ ...M.stateNew(), kept, bytes: Math.round(kept * kbEach * 1024) });
  ok(mean(99, 60) === null && mean(100, 60) === 60 && mean(100, 0.1) === 1 && mean(5000, 96.4) === 96 && mean(5000, 134) === 130 && mean(5000, 1290) === 1300 && M.keptMeanKb(null) === null,
    'the mean of one: nothing before the hundredth mail, then whole KB in two figures (the line moves with the size, never with every mail)', [mean(100, 60), mean(5000, 134), mean(5000, 1290)]);
  const partMean = copy('if (isCount(sum)) st.bytes = sum; else delete st.bytes; }', 'if (isCount(sum)) st.bytes = sum; }', 'a mail counted without its size keeps the sum (a mean of a part)', 'mean-of-a-part');
  ok(after(partMean, two, { kept: true, n: 1 }).bytes === 3000, 'RED (a mail counted without its size keeps the sum): three mails over the bytes of two — a mean smaller than any of them — the leg above would go red');
}
console.log('⑭ U3c unit C: the hold classes, the retry verdict (C4), the state\'s end and count, the working line\'s figure (C3), the page\'s sentences (C1–C3)');
{
  const P = new Set(M.PERSON_HOLDS), S = new Set(M.SELF_HOLDS);
  ok(['signin-dead', 'scope-narrowed', 'limit-set', 'state-unreadable', 'account-refused'].every((h) => P.has(h)) && ['rate-minute', 'rate-day', 'account-unanswered'].every((h) => S.has(h))
    && [...P].every((h) => !S.has(h)) && ['another-hub', 'owner-unreadable', 'store-error', 'vault-locked', 'disk-low'].every((h) => !P.has(h) && !S.has(h)) && [...P, ...S].every((h) => M.HOLDS.includes(h) || h === 'state-unreadable'),
    'the hold classes: a person\'s five (r10434 (iv)), the ones that lift by themselves (a rate, an odd reply whose live read was refused), the hub\'s own in neither', { P: [...P], S: [...S] });
  // 主开发 r15475: A HOLD OF THE HUB's OWN THAT CAN PASS is tried again once an hour; every other hold is none of this rung's, each by name
  { const HOUR = 3600e3, H = M.HUB_RETRY_HOLDS, others = M.HOLDS.filter((h) => !H.includes(h));
    ok(J([...H].sort()) === J(['disk-low', 'disk-unread', 'store-error']) && J([...M.DISK_HOLDS].sort()) === J(['disk-low', 'disk-unread']) && H.every((h) => M.HOLDS.includes(h) && !P.has(h) && !S.has(h)) && M.HUB_RETRY_MS === HOUR
      && H.every((h) => M.hubRetryDue(h, HOUR) === true && M.hubRetryDue(h, HOUR - 1) === false && M.hubRetryDue(h, undefined) === false && M.hubRetryDue(h, NaN) === false)
      && others.length > 0 && [...others, 'state-unreadable', undefined].every((h) => M.hubRetryDue(h, 999 * HOUR) === false),
      `r15475: the hub's own holds that can pass (${H.length}) are due an hour after they were met, never a millisecond before nor on a time not known; none of the other ${others.length} ever is (a person's, a self-lifting one's, another hub's)`, { H, others }); }
  const MIN = 60e3, t0 = 1e9;
  // r11970 (B): A STREAK WALKED BY ITS OWN CLOCK — each meeting at the instant the one before lifts; `classes` = the hold met at each
  // meeting (the last repeats), `lifts` = the instant the vendor answers again (the walk goes on there), `waitMs` = a stated wait
  const walkOf = (mod, classes, { waitMs = null, lifts = Infinity, max = 30 } = {}) => {
    let tries = 0, since = null, t = t0, v = null; const seq = [], at = [];
    for (let i = 0; i < max; i++) {
      if (t >= t0 + lifts) return { goesOn: true, at: (t - t0) / 3600e3, seq, meetings: at.length, times: at, tries };
      const why = classes[Math.min(i, classes.length - 1)];
      at.push((t - t0) / 3600e3);
      v = mod.retryVerdict({ why, tries, waitMs: typeof waitMs === 'function' ? waitMs(i) : waitMs, now: t, since });
      if (v.end) return { ended: v.end, at: (t - t0) / 3600e3, seq, meetings: at.length, times: at, tries };
      seq.push((v.retry.until - t) / MIN); tries = v.retry.n; since = v.retry.since; t = v.retry.until;
    }
    return { stuck: true, seq, meetings: at.length, tries };
  };
  const mn = walkOf(M, ['rate-minute']), dy = walkOf(M, ['rate-day']);
  ok(J(mn.seq) === J([15, 30, 60, 120, 240, 240, 240, 240, 240, 240]) && mn.ended === 'rate-minute' && mn.meetings === 11 && mn.at === 27.75 && mn.times[9] === 23.75,
    `C4 + r11970 (B): 15 minutes doubling to the fifth (${mn.seq.slice(0, 5).join(', ')}), then never under its last step (4 h); A STREAK THAT TRULY LASTS A DAY ends at its FIRST meeting past the day — the ${mn.meetings}th, at ${mn.at} h (the one before at ${mn.times[9]} h)`, mn);
  ok(J(dy.seq) === J([60, 120, 240, 480, 960]) && dy.ended === 'rate-day' && dy.at === 31,
    `r11656: A DAY's RATE tried across more than a day — 1, 2, 4, 8, 16 hours; its sixth meeting (${dy.at} h) is past the day: ended there`, dy);
  // r11656's leg: a day's rate that LIFTS AFTER TWENTY HOURS is met again and the run goes on; RED — the day's rate on the minute's ladder:
  // nine asks of a day's limit before the day turns (the end itself the streak's law now holds off)
  const dayReal = walkOf(M, ['rate-day'], { lifts: 20 * 3600e3 }), dayRed = walkOf(copy("(why === 'rate-day' ? RETRY_DAY_BASE_MS : RETRY_BASE_MS)", 'RETRY_BASE_MS', 'the day\'s rate on the minute\'s doubling (r11120)', 'day-on-minute'), ['rate-day'], { lifts: 20 * 3600e3 });
  ok(dayReal.goesOn === true && dayReal.meetings === 5 && dayRed.goesOn === true && dayRed.meetings === 9,
    `a day's rate that lifts after twenty hours is met again and the run goes on (at ${dayReal.at} h, ${dayReal.meetings} asks of the day's limit); RED (15 minutes doubling): ${dayRed.meetings} asks of a day's limit before it turned`, { dayReal, dayRed });
  // 主开发 r11839 M3: A DAY's LIMIT THAT STATES A SHORT WAIT (sixty seconds) — the wait is the LONGER of the stated one and the ladder's
  // step; RED (the stated wait in place of the day's ladder — 4a286acee): six asks of a day's limit within five minutes
  const stReal = walkOf(M, ['rate-day'], { waitMs: 60e3, lifts: 20 * 3600e3 }), stRed = walkOf(copy("const step = why === 'rate-day' ? Math.max(stated, ladder) : (stated || ladder);", 'const step = stated || ladder;', 'the stated wait in place of the day\'s ladder (4a286acee)', 'day-stated'), ['rate-day'], { waitMs: 60e3, lifts: 20 * 3600e3 });
  ok(stReal.goesOn === true && stReal.meetings === 5 && stReal.at === 31 && stRed.times.length >= 6 && stRed.times[5] < 0.1,
    `r11839 M3: a day's limit stating 60 s, lifted after twenty hours: met again, the run goes on (${stReal.meetings} asks, the next at ${stReal.at} h); RED (the stated wait in place of the ladder): six asks of the day's limit within ${Math.round(stRed.times[5] * 60)} min`, { stReal, stRed });
  // r11970 (B) — THE STREAK's LAW, each with its red (the end at the sixth meeting alone: the lined unit's and its follow's form)
  const SIXTH_ONLY = "  if (n >= RETRY_TRIES && t - first >= RETRY_STREAK_MS) return { end: why };";
  const sixthOnly = copy(SIXTH_ONLY, '  if (n >= RETRY_TRIES) return { end: why };', 'the end at the sixth meeting alone (05fa12b66)', 'sixth-only');
  const mixReal = walkOf(M, ['rate-minute', 'rate-minute', 'rate-minute', 'rate-minute', 'rate-day'], { waitMs: (i) => (i < 4 ? 60e3 : null), lifts: 20 * 3600e3 });
  const mixRed = walkOf(sixthOnly, ['rate-minute', 'rate-minute', 'rate-minute', 'rate-minute', 'rate-day'], { waitMs: (i) => (i < 4 ? 60e3 : null), lifts: 20 * 3600e3 });
  ok(mixReal.goesOn === true && mixReal.meetings === 6 && mixRed.ended === 'rate-day' && Math.round(mixRed.at * 60) === 16 * 60 + 4,
    `r11970 (B): four minute limits stating 60 s, then a day's limit that lifts after twenty hours — the run GOES ON (${mixReal.meetings} meetings, met again at ${mixReal.at.toFixed(2)} h); RED (the sixth meeting alone): ended under «rate-day» at ${mixRed.at.toFixed(2)} h`, { mixReal, mixRed });
  const six = walkOf(M, ['rate-minute'], { waitMs: 60e3, max: 6 }), sixRed = walkOf(sixthOnly, ['rate-minute'], { waitMs: 60e3, max: 6 });
  const floorRed = walkOf(copy('  const wait = n >= RETRY_TRIES ? Math.max(step, base * 2 ** (RETRY_TRIES - 2)) : step;', '  const wait = step;', 'no floor from the sixth meeting (the stated minute every minute)', 'no-floor'), ['rate-minute'], { waitMs: 60e3, max: 6 });
  ok(six.stuck === true && six.meetings === 6 && six.seq[5] === 240 && sixRed.ended === 'rate-minute' && Math.round(sixRed.at * 60) === 5 && floorRed.seq[5] === 1,
    `r11970 (B): six minute limits each stating 60 s within five minutes — NOT ended, the next wait ${six.seq[5] / 60} h (the ladder's last step); RED (the sixth alone): ended at ${Math.round(sixRed.at * 60)} min; RED (no floor): the next wait ${floorRed.seq[5]} min`, { six, sixRed, floorRed });
  const tiny = walkOf(M, ['rate-minute'], { waitMs: 1 });
  ok(tiny.ended === 'rate-minute' && tiny.meetings === 12, `r11970 (B): A DAY OF A STREAK HOLDS AT MOST 12 MEETINGS — even a stated wait of one millisecond: five, then one at least every four hours until a day has passed (${tiny.meetings}, ended at ${tiny.at.toFixed(2)} h)`, tiny);
  const T1 = t0 + 5 * 3600e3, noFirst = M.retryVerdict({ why: 'rate-minute', tries: 7, now: T1 }), later = M.retryVerdict({ why: 'rate-minute', tries: 8, now: T1 + 24 * 3600e3, since: noFirst.retry.since });
  ok(noFirst.retry && noFirst.retry.since === T1 && noFirst.retry.n === 8 && later.end === 'rate-minute',
    'r11970 (B): a count with NO first instant (written by the lined unit or its follow) begins its streak at its next meeting — its day counted from there (an end can only come later than the law), then ended a day on', { noFirst, later });
  ok(M.retryVerdict({ why: 'rate-day', tries: 0, waitMs: 3 * 3600e3, now: t0 }).retry.until === t0 + 3 * 3600e3 && M.retryVerdict({ why: 'rate-day', tries: 0, waitMs: 60e3, now: t0 }).retry.until === t0 + 3600e3,
    'r11839 M3: a day\'s rate waits the LONGER — a stated three hours over the first step\'s hour, the first step\'s hour over a stated minute');
  ok(M.retryVerdict({ why: 'rate-minute', tries: 0, waitMs: 90e3, now: t0 }).retry.until === t0 + 90e3 && M.retryVerdict({ why: 'rate-minute', tries: 0, waitMs: 10 * 86400e3, now: t0 }).retry.until === t0 + M.RETRY_MAX_WAIT_MS,
    'the vendor\'s stated wait is the wait, held to a day');
  { const nc = M.retryVerdict({ why: 'rate-minute', tries: 'x', now: t0 });
    ok(M.retryVerdict({ why: 'signin-dead', tries: 0, now: t0 }).none === true && nc.retry && nc.retry.n === M.RETRY_TRIES && nc.retry.until === t0 + 4 * 3600e3,
      'a person\'s hold is no retry; a count that is not a count reads as the SIXTH (fail closed — never a try for ever: the day decides, the wait the ladder\'s last step)', nc); }
  const c1 = M.classify({ code: 'rate-limited', status: 429, retryAfterSec: 30 }), c2 = M.classify({ code: 'rate-limited', status: 429, retryAfterSec: 'soon' });
  ok(c1.why === 'rate-minute' && c1.waitMs === 30e3 && c2.waitMs === undefined, 'classify: a rate hold carries the vendor\'s stated wait (Retry-After), and none that is not a number', [c1, c2]);
  const base = M.stateNew();
  const rEnd = M.stateRead({ value: { ...base, ended: 'rate-day' } }), rRetry = M.stateRead({ value: { ...base, retry: { why: 'rate-minute', n: 2, until: t0 } } });
  const bad = [{ ...base, ended: '' }, { ...base, ended: 7 }, { ...base, retry: { why: 'signin-dead', n: 1, until: t0 } }, { ...base, retry: { why: 'rate-minute', n: 0, until: t0 } }, { ...base, retry: { why: 'rate-minute', n: M.RETRY_N_MAX + 1, until: t0 } }, { ...base, retry: { why: 'rate-minute', n: 1, until: 'x' } }, { ...base, retry: { why: 'rate-minute', n: 7, until: t0, since: 'x' } }];
  const rSince = M.stateRead({ value: { ...base, retry: { why: 'rate-day', n: 7, until: t0, since: t0 - 3600e3 } } });
  ok(rSince.state && rSince.state.retry.n === 7 && rSince.state.retry.since === t0 - 3600e3, 'r11970 (B): the state reads a streak past its sixth meeting back WITH its first instant', rSince.state && rSince.state.retry);
  ok(rEnd.ended === 'rate-day' && rEnd.state && rEnd.state.ended === 'rate-day' && rRetry.state.retry.n === 2 && bad.every((b) => M.stateRead({ value: b }).hold === 'state-unreadable'),
    'the state: an end under a hold\'s name reads as ENDED with its counts kept; a count read back; a field not of its kind holds the state by name');
  ok(M.retryOf({ why: 'rate-minute', n: 1, until: t0 + 40 * 86400e3 }, t0).until === t0 + M.RETRY_MAX_WAIT_MS, 'a count\'s instant set far ahead (a clock stepped back) is held to a day');
  const k = M.convsPerMin(3), f = (n) => J(M.workingFigure(n, k));
  ok(k === 3 && M.convsPerMin(2) === 4 && M.convsPerMin(6) === null && f(0) === J({ minutes: 1 }) && f(6) === J({ minutes: 2 }) && f(177) === J({ minutes: 59 }) && f(180) === J({ hours: 1 }) && f(1800) === J({ hours: 10 }) && M.workingFigure(null, k) === null && M.workingFigure(-1, k) === null && M.workingFigure(10, null) === null,
    'C3: owed conversations at the run\'s own pace — the hub\'s six less the three calls an ask reserves (r11656 (2): three a minute) — minutes under an hour, hours past it, no figure where none was counted');
  const C = require(path.join(REPO, 'src/channel-caps.js'));
  const say = (v) => C.oldMailLineText(v, { vendor: 'Gmail' });   // the page hands the account's vendor (§83: the shared file spells none)
  ok(say({ line: 'hold', why: 'signin-dead' }) === 'Older mails wait: sign in to this account again to fetch their full text.'
    && say({ line: 'hold', why: 'scope-narrowed' }) === "Older mails wait: this account's access no longer covers reading mail."
    && say({ line: 'hold', why: 'state-unreadable' }) === 'Older mails are paused: their progress could not be read.'
    && say({ line: 'hold', why: 'account-refused', words: 'Mail service not enabled' }) === "Gmail refuses this account's older mail texts: “Mail service not enabled”."
    && say({ line: 'hold', why: 'rate-minute' }) === '' && say({ line: 'hold', why: 'another-hub' }) === '',
    'C1: a person\'s hold, its own sentence (the refusal with the vendor\'s words); a hold that lifts by itself and another hub\'s say nothing');
  ok(say({ line: 'wait', why: 'limit-set' }) === 'Older mails wait while a storage limit is set; remove it to keep their full text.'
    && say({ line: 'wait', why: 'disk-low' }) === "Older mails wait: this server's disk is nearly full. They go on by themselves once there is room; it is checked every hour."
    && say({ line: 'wait', why: 'disk-unread' }) === "Older mails wait: the free space of this server's disk could not be read. It is tried again every hour."
    && say({ line: 'wait', why: 'store-error' }) === 'Older mails wait: this server could not read or write its storage. It is tried again every hour.'
    && say({ line: 'wait', why: 'turn' }) === "Older mails wait their turn: another account's are being fetched first."
    && ['vault-locked', 'account-changed', 'another-hub', 'rate-minute', 'signin-dead'].every((w) => say({ line: 'wait', why: w }) === '') && M.HUB_RETRY_HOLDS.every((w) => say({ line: 'wait', why: w }) !== ''),
    'r15475: a WAIT, its own sentence — the storage limit, the disk nearly full, the disk not read, the storage that failed, another account\'s turn (r15490); every hold tried again by the hour has its words (so «every hour» is true), and nothing else is said as a wait');
  ok(say({ line: 'end', kept: 1200, refused: 0 }) === 'The full text of 1,200 older mails was fetched.' && say({ line: 'end', kept: 1, refused: 3 }) === 'The full text of 1 older mail was fetched. Gmail refused 3 older mails; they keep the text they had.',
    'C2: the end lines, the refused one only where mails were refused');
  const stopLine = say({ line: 'end', kept: 40, refused: 2, stopped: 'rate' });
  ok(M.stopClassOf('rate-day') === 'rate' && M.stopClassOf('account-unanswered') === 'unanswered' && M.stopClassOf('refresh-failed') === 'refresh' && M.stopClassOf('pace-abort') === 'pace' && M.stopClassOf('account-gone') === null && M.stopClassOf('state-version') === null
    && stopLine === 'Fetching the full text of older mails stopped before it finished: Gmail kept limiting how often this account may be read. The full text of 40 older mails was fetched. Gmail refused 2 older mails; they keep the text they had.'
    && ['unanswered', 'refresh', 'pace'].every((c) => /^Fetching the full text of older mails stopped before it finished: /.test(say({ line: 'end', kept: 1, refused: 0, stopped: c }))),
    'r11656 (3): an end that is not the run\'s own completion says so — why, in a person\'s words, one sentence a class — then the counts as they stood', stopLine);
  ok(say({ line: 'working', perMin: 4, figure: { hours: 4 } }) === 'Fetching the full text of older mails — about 4 hours (at most 4 conversations a minute).' && say({ line: 'working', perMin: 4, figure: { minutes: 20 } }).includes('about 20 minutes') && say({ line: 'working', perMin: 4, figure: null }).includes('could not be counted') && !/\d/.test(say({ line: 'working', perMin: 4, figure: null }).replace('at most 4 conversations', '')),
    'C3: the working line — hours, minutes, and no figure where it could not be counted');
  const sized = (figure, meanKb) => say({ line: 'working', perMin: 3, figure, meanKb });
  ok(sized({ hours: 4 }, 96) === 'Fetching the full text of older mails — about 4 hours (at most 3 conversations a minute). Those kept so far take about 96 KB each.' && [{ hours: 1 }, { minutes: 1 }, { minutes: 9 }, null].every((f) => / Those kept so far take about 1\.3 MB each\.$/.test(sized(f, 1300)))
    && [undefined, null, 0, -1, 2.5, 'x'].every((m) => !/kept so far/.test(sized({ hours: 4 }, m))) && !/kept so far/.test(say({ line: 'end', kept: 300, refused: 0, meanKb: 96 })),
    'r15488: the working line\'s second sentence — what one kept text takes, in KB or MB, after every form of the first; none where it is not known, and none on the end line');
}

console.log('⑭b r11839 M2: the end line marked seen only where it was drawn visible; a hold a person must lift is the account needing them');
{
  const CREL = 'src/channel-caps.js', CSRC = fs.readFileSync(path.join(REPO, CREL), 'utf8'), C = require(path.join(REPO, CREL));
  const END = { line: 'end', kept: 3, refused: 0, sig: '3/0' };
  const stepOf = (mod, o, v = END) => J(mod.oldMailSeenStep(v, o));
  const D = (draw, mark) => J({ draw, mark });
  ok(stepOf(C, { open: false, seenRead: true }) === D(true, false) && stepOf(C, { open: true, seenRead: true }) === D(true, true),
    'M2: an END line drawn into a FOLDED section is put on the page hidden and writes NO seen mark; drawn into an OPEN one (the first draw after the unfold, or the press itself) it is marked');
  ok(stepOf(C, { open: true, seenRead: true, seen: '3/0' }) === D(false, false) && stepOf(C, { open: false, shownHere: true, seenRead: true }) === D(true, false) && stepOf(C, { open: true, seenRead: false }) === D(true, false)
    && stepOf(C, { open: true, seenRead: true }, { line: 'hold', why: 'signin-dead' }) === D(true, false) && stepOf(C, { open: true, seenRead: true }, { line: 'wait', why: 'limit-set' }) === D(true, false) && stepOf(C, { open: false, seenRead: true }, { line: 'working', perMin: 3, figure: null }) === D(true, false),
    'M2: a line seen before draws nothing; one drawn visible in this tab stands for the tab\'s life; a list never read writes nothing whole over the hub\'s; a hold, a wait (r15475) and the working line are never marked');
  const foldedMarks = MUT.load(CREL, anchored(CSRC, "  if (!open) return { draw: true, mark: false };   // a folded section: hidden — never seen, nothing written\n", '', 'the mark at any draw (unit C as lined, 4a286acee)'), 'omr-seen-folded');
  ok(stepOf(foldedMarks, { open: false, seenRead: true }) === D(true, true), 'RED (the mark written at any draw — 4a286acee): a FOLDED section\'s hidden end line is marked seen, never shown again');
  const VREL = 'src/lib/channel-groups-view.js', VSRC = fs.readFileSync(path.join(REPO, VREL), 'utf8');
  const V = await import(pathToFileURL(path.join(REPO, VREL)).href);
  const needOf = (mod, v) => mod.oldMailNeedsYou(v);
  ok(needOf(V, { line: 'hold', why: 'signin-dead' }) === true && needOf(V, { line: 'hold', why: 'account-refused', words: 'x' }) === true && needOf(V, END) === false && needOf(V, { line: 'working', perMin: 3 }) === false && needOf(V, null) === false
    && V.accountFoldDefault({ needN: 1, dot: 'ok' }) === false && V.accountFoldDefault({ needN: 0, dot: 'ok' }) === true,
    'M2: a hold a PERSON must lift counts as the account needing the person (its section opens at its first draw, its folded head counts it); the working line and an end line stay quiet');
  const VQ = await import(pathToFileURL(MUT.write(VREL, anchored(VSRC, "export function oldMailNeedsYou(v) { return !!v && typeof v === 'object' && v.line === 'hold'; }", 'export function oldMailNeedsYou(v) { return false; }', 'a hold drawn only into a hidden place (4a286acee)'), 'omr-hold-quiet')).href);
  ok(needOf(VQ, { line: 'hold', why: 'signin-dead' }) === false, 'RED (4a286acee — the hold not counted): a person\'s hold is drawn only into a folded section that nothing opens');
  // 主开发 r15475: A WAIT NEEDS NOBODY — a storage limit is the person's own choice, the disk and the storage are the hub's
  const waits = ['limit-set', 'turn', ...M.HUB_RETRY_HOLDS].map((why) => ({ line: 'wait', why }));
  const VW = await import(pathToFileURL(MUT.write(VREL, anchored(VSRC, "typeof v === 'object' && v.line === 'hold'; }", "typeof v === 'object' && (v.line === 'hold' || v.line === 'wait'); }", 'a wait counted as the account needing the person (10d5caab2\'s limit line)'), 'omr-wait-needs')).href);
  ok(waits.length === 5 && waits.every((v) => needOf(V, v) === false) && waits.every((v) => needOf(VW, v) === true),
    'r15475: while older mails WAIT (a storage limit, their turn, the disk nearly full or not read, the storage) no account «needs attention» for it; RED (the wait counted): every such account\'s head says it needs the person — the false alarm');
  const PANEL = fs.readFileSync(path.join(REPO, 'src/lib/channels-panel.js'), 'utf8');
  ok(PANEL.split('if (oldMailNeedsYou(a.oldMail)) needN++;').length === 2 && PANEL.split('if (!nowFolded && a.oldMail && !accountsPartFolded && chanCaps.oldMailLineText(a.oldMail, { t })) oldMailLineShown(a.id, a.oldMail, true);').length === 2,
    'M2 wired in the panel: the hold counted into the section\'s need; the section\'s unfolding press marks the line it shows — only a line with words (r11970)');
  // 主开发 r11970 (A): EVERY FOLD ABOVE THE LINE OPEN — the section's AND the whole «Accounts» part's (a folded part hides every section in
  // it); the part's unfolding press marks what it brings into sight
  ok(C.oldMailLineOpen({ sectionFolded: false, partFolded: false }) === true && C.oldMailLineOpen({ sectionFolded: true, partFolded: false }) === false
    && C.oldMailLineOpen({ sectionFolded: false, partFolded: true }) === false && C.oldMailLineOpen({ sectionFolded: true, partFolded: true }) === false
    && stepOf(C, { open: C.oldMailLineOpen({ sectionFolded: false, partFolded: true }), seenRead: true }) === D(true, false),
    'r11970 (A): the line\'s open flag is BOTH folds — an open section inside a FOLDED «Accounts» part draws the end line hidden and writes NO seen mark');
  const partBlind = MUT.load(CREL, anchored(CSRC, 'function oldMailLineOpen({ sectionFolded = false, partFolded = false } = {}) { return sectionFolded !== true && partFolded !== true; }', 'function oldMailLineOpen({ sectionFolded = false } = {}) { return sectionFolded !== true; }', 'the section\'s fold alone (05fa12b66)'), 'omr-part-blind');
  ok(stepOf(partBlind, { open: partBlind.oldMailLineOpen({ sectionFolded: false, partFolded: true }), seenRead: true }) === D(true, true), 'RED (the section\'s fold alone — 05fa12b66): the end line inside a folded «Accounts» part is marked seen, never on the screen');
  const PART_FLAG = 'accountLines(app, a, kinds, { open: chanCaps.oldMailLineOpen({ sectionFolded: folded, partFolded: accountsPartFolded }) })';
  const PART_FILL = "into.appendChild(part('accounts', t('Accounts'), accounts.length ? String(accounts.length) : '', (b, partFolded) => {\n      accountsPartFolded = partFolded === true;";
  const PART_PRESS = 'if (fo && !fo.folded && a.oldMail && chanCaps.oldMailLineText(a.oldMail, { t })) oldMailLineShown(a.id, a.oldMail, true);';
  const PART_HOOK = "setFold(key, now); if (!now && typeof partUnfolded[key] === 'function') partUnfolded[key](); };";
  const wired = (src) => [PART_FLAG, PART_FILL, PART_PRESS, PART_HOOK].every((x) => src.split(x).length === 2);
  ok(wired(PANEL), 'r11970 (A) wired in the panel: the line\'s flag reads both folds, the Accounts part hands its fold to the sections it draws, its unfolding press marks the open sections\' lines with words');
  ok(!wired(PANEL.replace(PART_FLAG, 'accountLines(app, a, kinds, { open: !folded })')), 'RED (the wiring at 05fa12b66 — the section\'s fold alone handed to the line): the wiring leg reads it red');
}

for (const c of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: 50, label: '' })) ok(c.pass, c.name, c.detail);
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 5).join(' · ') : e}`); }
report();
