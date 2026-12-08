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
    ends: M.ENDS.map((end) => mod.owedOf({ maybe: true, end })), trimmedAgain: mod.owedOf({ maybe: true, keptPart: false, end: 'kept' }),
  });
  const t = owed(M);
  ok(t.plain && !t.notMaybe && !t.kept && t.ends.every((x) => x === false) && t.trimmedAgain, 'a mail is owed by the adapter\'s own answer while no part is kept and no end of its own stands; a part kept later trimmed (no part in the ledger now) is OWED AGAIN — «kept» is never an end', t);
  const r = owed(copy("const ENDS = Object.freeze(['gone', 'plain-found', 'over', 'removed', 'outside', 'refused']);", "const ENDS = Object.freeze(['gone', 'plain-found', 'over', 'removed', 'outside', 'refused', 'kept']);", '«kept» kept as an end', 'kept-end'));
  ok(r.trimmedAgain === false, 'RED (a copy keeping «kept» as an end): a mail whose part was trimmed is done for good — the leg above would go red', r);
}
console.log('② M3 the one table');
{
  const C = (a) => M.classify(a);
  const rows = {
    ok: C({ ok: true }), gone: C({ status: 404 }), plainFound: C({ end: 'plain-found' }), over: C({ end: 'over' }), removed: C({ end: 'removed' }), outside: C({ end: 'outside' }),
    refusedAsAnswer: C({ end: 'refused' }), signin: C({ status: 401 }), minute: C({ status: 429 }), minute403: C({ status: 403, reason: 'userRateLimitExceeded' }),
    day: C({ status: 403, reason: 'dailyLimitExceeded' }), scope: C({ status: 403, reason: 'insufficientPermissions' }), limit: C({ hold: 'limit-set' }), disk: C({ hold: 'disk-low' }),
    s500: C({ status: 500 }), s503: C({ status: 503 }), net: C({ error: 'ECONNRESET' }), s400: C({ status: 400 }), s403other: C({ status: 403, reason: 'someOtherReason' }),
  };
  const is = (x, cls, why) => x.cls === cls && (why === undefined || x.why === why);
  ok(is(rows.ok, 'ok') && is(rows.gone, 'end', 'gone') && is(rows.plainFound, 'end', 'plain-found') && is(rows.over, 'end', 'over') && is(rows.removed, 'end', 'removed') && is(rows.outside, 'end', 'outside')
    && is(rows.signin, 'hold', 'signin-dead') && is(rows.minute, 'hold', 'rate-minute') && is(rows.minute403, 'hold', 'rate-minute') && is(rows.day, 'hold', 'rate-day')
    && is(rows.scope, 'hold', 'scope-narrowed') && is(rows.limit, 'hold', 'limit-set') && is(rows.disk, 'hold', 'disk-low')
    && is(rows.s500, 'odd') && is(rows.s503, 'odd') && is(rows.net, 'odd', 'no-answer') && is(rows.s400, 'odd') && is(rows.s403other, 'odd', 'http-403'),
    'ONE TABLE: ok; END gone (the vendor\'s own 404), plain-found, over, removed, outside; HOLD sign-in, the minute\'s and the day\'s rate, the scope, the limit, the disk; ODD a 5xx, a transport failure, a 400, a 403 for a reason no row names (never a wedge: the live read decides)', rows);
  // r10363 (2): FAIL CLOSED — a hold or an end the table does not know is a HOLD by name, never an odd answer that strikes every mail
  const closed = { oddHold: C({ hold: 'no-such-hold' }), oddEnd: C({ end: 'no-such-end' }), refusedAsAnswer: C({ end: 'refused' }) };
  ok(is(closed.oddHold, 'hold', 'unknown-hold') && closed.oddHold.name === 'no-such-hold' && is(closed.oddEnd, 'hold', 'unknown-end') && is(closed.refusedAsAnswer, 'hold', 'unknown-end'),
    'an UNKNOWN hold name (a typo, a new hub-side hold with no row) and an unknown end — «refused» handed in as an answer among them — are HOLDS by name (fail closed), never odd', closed);
  const loose2 = copy("  if (a.hold !== undefined) return { cls: 'hold', why: 'unknown-hold', name: String(a.hold) };\n", '', 'an unknown hold falls to odd (today\'s form)', 'unknown-hold');
  ok(loose2.classify({ hold: 'no-such-hold' }).cls === 'odd', 'RED (today\'s form: an unknown hold falls through): it reads ODD — with a good live read every mail is struck for a hub-side reason — the leg above would go red');
  // r10363 (3): THE PROVIDER's quota and rate refusals — each name as its published pages spell it — and a refusal with no reason: HOLDS
  const q = {
    quota: C({ status: 403, reason: 'quotaExceeded' }), resQuota: C({ status: 403, reason: 'RESOURCE_QUOTA_EXCEEDED' }), rateUpper: C({ status: 403, reason: 'RATE_LIMIT_EXCEEDED' }),
    exhausted: C({ status: 429, reason: 'RESOURCE_EXHAUSTED' }), exhausted403: C({ status: 403, reason: ['RESOURCE_EXHAUSTED'] }), legacyList: C({ status: 403, reason: ['someOtherReason', 'rateLimitExceeded'] }),
    domainPolicy: C({ status: 403, reason: 'domainPolicy' }), bare403: C({ status: 403 }), bare429: C({ status: 429 }), lowerCase: C({ status: 403, reason: 'ratelimitexceeded' }),
  };
  ok(is(q.quota, 'hold', 'rate-day') && is(q.resQuota, 'hold', 'rate-day') && is(q.rateUpper, 'hold', 'rate-minute') && is(q.exhausted, 'hold', 'rate-minute') && is(q.exhausted403, 'hold', 'rate-minute')
    && is(q.legacyList, 'hold', 'rate-minute') && is(q.domainPolicy, 'hold', 'scope-narrowed') && is(q.bare403, 'hold', 'vendor-refused') && is(q.bare429, 'hold', 'rate-minute') && is(q.lowerCase, 'odd'),
    'a spent quota (quotaExceeded, RESOURCE_QUOTA_EXCEEDED) holds for the day; the rate answers in either spelling (rateLimitExceeded, RATE_LIMIT_EXCEEDED, RESOURCE_EXHAUSTED) hold for the minute, a reason among several counts; the domain\'s policy holds; a 403 with NO reason holds; a name spelled otherwise than the provider spells it is not guessed', q);
  const noQuota = copy("const RATE_DAY_REASONS = Object.freeze(['dailyLimitExceeded', 'quotaExceeded', 'RESOURCE_QUOTA_EXCEEDED']);", "const RATE_DAY_REASONS = Object.freeze(['dailyLimitExceeded']);", 'the spent-quota names dropped (today\'s form)', 'no-quota');
  const bare = copy("    if (reasons.length === 0) return { cls: 'hold', why: 'vendor-refused' };\n", '', 'a refusal with no reason struck (today\'s form)', 'bare-403');
  ok(noQuota.classify({ status: 403, reason: 'quotaExceeded' }).cls === 'odd' && bare.classify({ status: 403 }).cls === 'odd', 'REDS (today\'s form: a spent quota read as odd; a 403 with no reason read as odd): each would strike mails for a refusal of the account — the leg above would go red');
  const held = copy("  return { cls: 'odd', why: Number.isFinite(st) && st > 0 ? `http-${st}` : 'no-answer' };", "  if (st >= 500) return { cls: 'hold', why: 'vendor-5xx' };\n  return { cls: 'odd', why: Number.isFinite(st) && st > 0 ? `http-${st}` : 'no-answer' };", 'a 5xx held plainly', 'hold-5xx');
  ok(held.classify({ status: 500 }).cls === 'hold', 'RED (a copy holding on a 5xx): the table reads it a hold — ③ below shows the wedge it makes');
}
console.log('③ M4 one mail never wedges the run: «500 for one id always, 200 for the rest»');
// THE DRIVER (the leg's stand-in for U3's wiring) does ONLY what the module says: nextOf names the next ask and its pass, or the wait and
// its time; classify judges the reply; afterOdd judges an odd one after the live read. The placed clock moves ten seconds an ask (six a
// minute a hub); a wait moves it to the module's own `until` — the driver never pauses on its own.
const runScene = (mod, { order, answerOf, maxSteps = 200 }) => {
  let now = 0, pass = 1, written = false, endWrites = 0, held = null;
  const list = order.map((id) => ({ id, keptPart: false, end: null, mail: {} }));
  const asks = [], strikes = [], waits = [];
  for (let guard = 0; guard < maxSteps; guard++) {
    const e = mod.endOf(list, { written });
    if (e.write) { endWrites++; written = true; }
    if (e.done) return { asks, strikes, waits, endWrites, held, done: true, counts: e.counts };
    const v = mod.nextOf(list, { pass, now });
    if (v.wait) { waits.push({ ...v, at: now }); if (!(v.until > now)) return { asks, strikes, waits, endWrites, held, done: false, stuck: true }; now = v.until; continue; }
    pass = v.pass;
    const m = list[v.ask];
    asks.push({ id: m.id, pass, now });
    now += 10e3;
    const c = mod.classify(answerOf(m.id));
    if (c.cls === 'ok') m.keptPart = true;
    else if (c.cls === 'end') m.end = c.why;
    else if (c.cls === 'hold') { held = c.why; return { asks, strikes, waits, endWrites, held, done: false }; }   // a hold stops the run where it is
    else {
      asks.push({ id: 'live', of: m.id, pass, now }); now += 10e3;   // r10280 (2): the account's cheapest read, only after an odd reply, inside the run's asks
      const before = (m.mail && m.mail.strikes) || 0;
      const r = mod.afterOdd(m.mail, { liveOk: true, pass, now });
      if ((r.mail.strikes || 0) > before) strikes.push({ id: m.id, pass, now });
      m.mail = r.mail;
      if (r.next === 'refused') m.end = 'refused';
    }
  }
  return { asks, strikes, waits, endWrites, held, done: false };
};
{
  const order = ['m1', 'm2', 'm3', 'm4', 'm5'];
  const answerOf = (id) => (id === 'm3' ? { status: 500 } : { ok: true });
  const of = (t) => { const a3 = t.asks.filter((x) => x.id === 'm3'); return { a3, live: t.asks.filter((x) => x.id === 'live' && x.of === 'm3'), gaps: a3.slice(1).map((x, i) => x.now - a3[i].now), passes: a3.map((x) => x.pass) }; };
  const t = runScene(M, { order, answerOf }), o = of(t);
  ok(t.done && t.endWrites === 1 && t.counts.kept === 4 && t.counts.refused === 1 && !t.held && o.a3.length === 3 && o.live.length === 3 && new Set(o.passes).size === 3 && o.gaps.every((g) => g >= M.STRIKE_GAP_MS)
    && t.waits.length >= 2 && t.waits.every((w) => w.wait === 'set-aside' && w.until > w.at),
    `the 500-always mail is ASKED EXACTLY THREE TIMES (${o.a3.length}) with three live reads (${o.live.length}), in passes ${o.passes.join(', ')}, ${o.gaps.map((g) => `${(g / 60e3).toFixed(1)} min`).join(' and ')} apart; between them only it was left and THE RUN WAITED, asking nothing, by the module's own verdict and time (${t.waits.length} waits); the other four kept; the run ENDS, its end line written once (${t.endWrites})`, { counts: t.counts, asks: t.asks.length, waits: t.waits });
  const storm = runScene(copy('    const askable = ({ x }) => mayAsk(x.mail, { pass: p, now }).go === true;', '    const askable = ({ x }) => true;', 'no gate before the ask (today\'s form)', 'no-gate'), { order, answerOf }), os = of(storm);
  ok(os.a3.length > 3 * 5, `RED (today's form: no verdict before the ask — the place hands the set-aside mail back): m3 asked ${os.a3.length} times with ${os.live.length} live reads in ${storm.asks.length} asks (the scene's bound), ${storm.done ? 'refused at last' : 'never ended'} — the leg above would go red`, { done: storm.done, passes: [...new Set(os.passes)] });
  const hurried = runScene(copy("  if (Number(now) < until) return { wait: 'set-aside', until, why: 'gap' };\n", '', 'the once-a-pass check alone (no gap)', 'no-gap'), { order, answerOf }), oh = of(hurried);
  ok(hurried.done && oh.a3.length === 3 && oh.gaps.some((g) => g < M.STRIKE_GAP_MS), `RED (a copy keeping only the once-a-pass check): m3 refused with its asks ${oh.gaps.map((g) => `${g / 1e3} s`).join(' and ')} apart — a bad minute at the vendor ends a mail for good — the leg above would go red`, { gaps: oh.gaps });
  const wedged = runScene(copy("  return { cls: 'odd', why: Number.isFinite(st) && st > 0 ? `http-${st}` : 'no-answer' };", "  if (st >= 500) return { cls: 'hold', why: 'vendor-5xx' };\n  return { cls: 'odd', why: Number.isFinite(st) && st > 0 ? `http-${st}` : 'no-answer' };", 'a 5xx held plainly', 'wedge'), { order, answerOf });
  ok(!wedged.done && wedged.held === 'vendor-5xx', `RED (a copy holding on a 5xx): the run holds on m3 and never ends (held «${wedged.held}») — the leg above would go red`, { held: wedged.held });
  const gap = M.afterOdd({ strikes: 1, lastStrikeAt: 0, lastStrikePass: 1 }, { liveOk: true, pass: 2, now: 5 * 60e3 }), same = M.afterOdd({ strikes: 1, lastStrikeAt: 0, lastStrikePass: 2 }, { liveOk: true, pass: 2, now: 99e6 }), down = M.afterOdd({ strikes: 2 }, { liveOk: false, pass: 3, now: 99e6 });
  ok(gap.next === 'aside' && gap.mail.strikes === 1 && gap.notBefore === M.STRIKE_GAP_MS && same.next === 'aside' && same.mail.strikes === 1 && down.next === 'hold' && down.mail.strikes === 2,
    'afterOdd itself (a caller that asked past the gate): a reply inside the gap or in the strike\'s own pass counts nothing and names the instant it may count (notBefore); a live read that fails is a HOLD and counts nothing', { gap, same, down });
  const every = copy('  const counts = mayAsk(m, { pass, now }).go === true;', '  const counts = true;', 'afterOdd counting every reply', 'counts-all');
  ok(every.afterOdd({ strikes: 1, lastStrikeAt: 0, lastStrikePass: 1 }, { liveOk: true, pass: 2, now: 5 * 60e3 }).mail.strikes === 2, 'RED (a copy whose afterOdd counts every reply): the reply inside the gap strikes — the leg above would go red');
  const v = { fresh: M.nextOf([{ keptPart: true }, { mail: {} }], { pass: 1, now: 0 }), aside: M.nextOf([{ mail: { strikes: 1, lastStrikeAt: 0, lastStrikePass: 1 } }, { mail: {} }], { pass: 1, now: 60e3 }), only: M.nextOf([{ mail: { strikes: 1, lastStrikeAt: 0, lastStrikePass: 1 } }, { keptPart: true }], { pass: 1, now: 60e3 }), due: M.nextOf([{ mail: { strikes: 1, lastStrikeAt: 0, lastStrikePass: 1 } }], { pass: 1, now: M.STRIKE_GAP_MS }), done: M.nextOf([{ end: 'gone' }, { keptPart: true }], { pass: 4, now: 0 }) };
  ok(v.fresh.ask === 1 && v.fresh.pass === 1 && v.aside.ask === 1 && v.aside.pass === 1 && v.only.wait === 'set-aside' && v.only.until === M.STRIKE_GAP_MS && v.due.ask === 0 && v.due.pass === 2 && v.done.done === true && M.placeOf([{ mail: { strikes: 1, lastStrikeAt: 0, lastStrikePass: 1 } }, { mail: {} }]) === 0,
    'nextOf passes a mail set aside by (the next owed one is asked), waits — asking nothing — till the earliest may be asked when only such mails are left, asks it in the NEXT pass at its time, and is done when every mail has its end; the place kept for a restart stays AT the set-aside mail', v);
}
console.log('④ M5 the place and the end');
{
  const order = [{ keptPart: true }, { end: 'gone' }, {}, { keptPart: true }];
  const e1 = M.endOf(order), all = [{ keptPart: true }, { end: 'refused' }, { end: 'plain-found' }], e2 = M.endOf(all), e3 = M.endOf(all, { written: true });
  ok(M.placeOf(order) === 2 && !e1.done && !e1.write && M.placeOf(all) === 3 && e2.done && e2.write && e2.counts.kept === 1 && e2.counts.refused === 1 && e2.counts['plain-found'] === 1 && e3.done && !e3.write,
    'the place stops at the first mail with no end (2); no end while one mail is owed; when every mail has its own end the end is written — ONCE (a second ask of it writes nothing)', { e1, e2, e3 });
  const early = copy('    else done = false;\n', '', 'an owed mail counted done', 'early-end');
  ok(early.endOf(order).write === true, 'RED (a copy counting an owed mail as done): the end written with a mail still owed — the leg above would go red');
  const past = copy('if (!(x.keptPart === true || ENDS.includes(x.end))) return i;', 'if (false) return i;', 'the place past an unfinished mail', 'place-past');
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
for (const c of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: 16, label: '' })) ok(c.pass, c.name, c.detail);
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 5).join(' · ') : e}`); }
report();
