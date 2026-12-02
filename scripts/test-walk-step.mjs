#!/usr/bin/env node
import './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

// B-5ab4 step 3A — THE EARLIER-MESSAGES WALK's ONE WRITER (主开发 r7394 / r7395, lane lg-providers): src/walk-step.js walkNext,
// PURE. Every phase by every event against a table (the exhaustive leg), and the round's items, each with its red (a copy of the
// module with ONE named edit). The engine's side (the call only after the state landed, a restart that keeps a wait) is
// test-channel-history-walk's.
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const S = require(path.join(REPO, 'src/walk-step.js'));
const SRC = fs.readFileSync(path.join(REPO, 'src/walk-step.js'), 'utf-8');
const MUTE = mutantCopies('walk-step', REPO);
const T = 1_800_000_000_000, GAP = 4000;
const ctx = (now = T) => ({ now, gapMs: GAP });

/** A state of each phase, stepping conversation c1 at step 5 of the walk that started at 1000. */
function stateOf(phase, extra = {}) {
  const s = S.fresh(1000, 'owner', { convs: ['c1', 'c2'] }, null);
  s.step = { convId: 'c1', n: 5 };
  if (phase === 'wait') Object.assign(s, { phase: 'wait', why: 'failed', since: T - 1000, until: T + 60e3, key: 'c1' });
  if (phase === 'hold') Object.assign(s, { phase: 'hold', why: 'bounds', since: T - 1000 });
  if (phase === 'ended') Object.assign(s, { phase: 'ended', on: false, limit: { code: 'missing-scope', words: 'x', at: T - 1 }, endedAt: T - 1 });
  if (phase === 'stopped') Object.assign(s, { phase: 'stopped', on: false, endedAt: T - 1 });
  if (phase === 'done') Object.assign(s, { phase: 'done', on: false, doneAt: T - 1 });
  return Object.assign(s, extra);
}
const A = { at: 1000, n: 5, convId: 'c1' };
const EVENTS = {
  'press(account)': { type: 'press', scope: 'account', by: 'owner' },
  'press(c3)': { type: 'press', scope: { convId: 'c3' }, by: 'owner' },
  'stop(account)': { type: 'stop', convId: null },
  'stop(c2)': { type: 'stop', convId: 'c2', left: 1 },
  look: { type: 'look' },
  restart: { type: 'restart' },
  'hold(none)': { type: 'hold', answer: null },
  'hold(share)': { type: 'hold', answer: { why: 'share', ms: 30e3 } },
  'hold(bounds)': { type: 'hold', answer: { why: 'bounds', ms: 60e3 } },
  'queue(empty)': { type: 'queue', keys: [], unwalked: 0, done: 2, failed: 0 },
  'queue(unwalked)': { type: 'queue', keys: [], unwalked: 2, done: 0, failed: 0 },
  'queue(keys)': { type: 'queue', keys: ['c1', 'c2'], unwalked: 0, done: 0, failed: 0 },
  'head(record)': { type: 'head', ...A, answer: { record: { at: 500, vendorId: 'v500' } } },
  'head(unread)': { type: 'head', ...A, answer: { unread: 'EIO' } },
  'head(join)': { type: 'head', ...A, answer: { join: true, ms: 1500 } },
  'head(stale)': { type: 'head', ...A, n: 4, answer: { record: null } },
  'page(moved)': { type: 'page', ...A, landed: { appended: 50, oldestLanded: { at: 400, vendorId: 'v400' }, exhausted: false }, oldest: { at: 500, vendorId: 'v500' } },
  'page(still)': { type: 'page', ...A, landed: { appended: 0, oldestLanded: null, exhausted: false }, oldest: { at: 500, vendorId: 'v500' } },
  'page(exhausted)': { type: 'page', ...A, landed: { appended: 10, oldestLanded: { at: 300, vendorId: 'v300' }, exhausted: true }, oldest: { at: 500, vendorId: 'v500' } },
  slow: { type: 'slow', ...A },
  'failed(rate-limited)': { type: 'failed', ...A, code: 'rate-limited', detail: { retryAfterSec: 30 } },
  'failed(transport)': { type: 'failed', ...A, code: 'transport' },
  'failed(forbidden)': { type: 'failed', ...A, code: 'forbidden' },
  'failed(missing-scope)': { type: 'failed', ...A, code: 'missing-scope' },
  'failed(auth-expired)': { type: 'failed', ...A, code: 'auth-expired' },
  'failed(older-not-saved)': { type: 'failed', ...A, code: 'older-not-saved' },
  unwanted: { type: 'unwanted', ...A },
  endWritten: { type: 'endWritten', ...A, code: null, afterCall: true },
  saveFailed: { type: 'saveFailed', words: 'EIO' },
  'unknown(x)': { type: 'x' },
};
// THE TABLE: the phase and the effect each live phase answers each event with (a live phase P = running | wait | hold)
const LIVE_ROW = (P) => ({
  'press(account)': P === 'wait' ? 'running/later' : `${P}/none`,   // a press lifts ONE conversation's pause (the wait's key), never an account wait
  'press(c3)': P === 'wait' ? 'running/later' : `${P}/none`,
  'stop(account)': 'stopped/cancel',
  'stop(c2)': `${P}/none`,
  look: P === 'wait' ? 'wait/later' : `${P}/readHold`,
  restart: P === 'wait' ? 'wait/later' : `${P}/readHold`,
  'hold(none)': 'running/readQueue',
  'hold(share)': 'wait/later',
  'hold(bounds)': 'hold/later',
  'queue(empty)': 'done/cancel',
  'queue(unwalked)': 'wait/later',
  'queue(keys)': `${P}/readHead`,
  'head(record)': 'running/call',
  'head(unread)': 'wait/later',
  'head(join)': 'wait/later',
  'head(stale)': `${P}/later`,
  'page(moved)': 'running/later',
  'page(still)': 'running/later',
  'page(exhausted)': 'running/writeEnd',
  slow: 'wait/later',
  'failed(rate-limited)': 'wait/later',
  'failed(transport)': 'wait/later',
  'failed(forbidden)': `${P}/writeEnd`,
  'failed(missing-scope)': 'ended/cancel',
  'failed(auth-expired)': 'wait/later',
  'failed(older-not-saved)': 'wait/later',
  unwanted: `${P}/later`,   // the next look's hold says which door — never a hold read at once (a door the hold did not see would spin)
  endWritten: `${P}/later`,
  saveFailed: 'wait/later',
  'unknown(x)': `${P}/none`,
});
const DEAD_ROW = (P) => Object.fromEntries(Object.keys(EVENTS).map((k) => [k, k.startsWith('press') ? 'running/readHold' : `${P}/none`]));

console.log('① THE EXHAUSTIVE LEG: every phase by every event against the table — and every answer a valid state');
{
  const wrong = [], invalid = [];
  for (const P of S.PHASES) {
    const row = S.LIVE.includes(P) ? LIVE_ROW(P) : DEAD_ROW(P);
    for (const [name, ev] of Object.entries(EVENTS)) {
      let r = null, threw = null;
      try { r = S.walkNext(stateOf(P), ev, ctx()); } catch (e) { threw = String(e && e.message || e); }
      const got = r ? `${r.state ? r.state.phase : 'null'}/${r.effect.kind}` : `threw ${threw}`;
      if (got !== row[name]) wrong.push(`${P} × ${name}: ${got} (wanted ${row[name]})`);
      if (r && r.state) {
        const st = r.state, back = S.readWalk(st);
        const bad = [];
        if (!S.PHASES.includes(st.phase)) bad.push('phase');
        if (st.on !== S.LIVE.includes(st.phase)) bad.push('on');
        if (st.phase === 'wait' && !(st.until > T - 1 && st.until - T <= S.UNTIL_MAX_MS)) bad.push('until');
        if (st.phase === 'hold' && !st.why) bad.push('why');
        if (st.phase === 'ended' && !(st.limit && st.limit.code)) bad.push('limit');
        if (Object.keys(st.convs).length > S.BOUNDS.convsMax) bad.push('convs');
        if (JSON.stringify(back) !== JSON.stringify(st)) bad.push('the record does not read back as written');
        if (r.effect.kind === 'later' && !(r.effect.ms >= 0 && r.effect.ms <= S.UNTIL_MAX_MS)) bad.push('later');
        if (bad.length) invalid.push(`${P} × ${name}: ${bad.join(', ')}`);
      }
    }
  }
  const cells = S.PHASES.length * Object.keys(EVENTS).length;
  ok(wrong.length === 0, `${cells} cells (${S.PHASES.length} phases × ${Object.keys(EVENTS).length} events): each answers the table's phase and effect`, wrong);
  ok(invalid.length === 0, 'every answer is a valid state: a known phase, «on» = a live phase, a wait with its end within the walk\'s own bound, a hold with its why, an end with its code, the map within its bound, and the record reads back as written', invalid);
  // the table's own red: a copy whose stale answer stops the walk instead of letting it go on
  const M = MUTE.load('src/walk-step.js', anchored(SRC, "  const goOn = () => out(s, { kind: 'later', ms: gap });", "  const goOn = () => out(s, NONE);", 'stale answers stop the walk'), 'stale-stops');
  const r = M.walkNext(stateOf('running'), EVENTS['head(stale)'], ctx());
  ok(r.effect.kind === 'none', `RED CONTROL: a step whose stale answer says «none» leaves the walk with no next look (${r.effect.kind}) — the table above would go red`, r.effect);
}

console.log('② A WAIT READ FROM THE RECORD IS BOUNDED (r7395 (2)): held at the walk\'s own longest step, said once; an end in the past looks now, once');
{
  const far = stateOf('wait', { why: 'vendor-limit', key: null, until: T + 10 * 86400e3 });
  const a = S.walkNext(far, { type: 'restart' }, ctx());
  const b = S.walkNext(a.state, { type: 'look' }, ctx(T + 1000));
  ok(a.effect.kind === 'later' && a.effect.ms === S.UNTIL_MAX_MS && a.state.until === T + S.UNTIL_MAX_MS && a.state.facts.bounded && /held at/.test(a.log || '') && b.effect.kind === 'later' && !b.log,
    `a wait ten days ahead (a clock that went back, a damaged record): held at ${S.UNTIL_MAX_MS / 60e3} min, said once («${a.log}»), never again at the next look`, { a: a.effect, b: b.effect, log: b.log });
  const past = S.walkNext(stateOf('wait', { until: T - 5000 }), { type: 'restart' }, ctx());
  ok(past.effect.kind === 'readHold', `a wait whose end is past looks now — ONE look (${past.effect.kind})`, past.effect);
  const M = MUTE.load('src/walk-step.js', anchored(SRC, '      if (left > UNTIL_MAX_MS) {', '      if (false) {', 'no bound on a wait read from the record'), 'until-unbounded');
  const r = M.walkNext(far, { type: 'restart' }, ctx());
  ok(r.effect.ms > S.UNTIL_MAX_MS, `RED CONTROL: a reader with no bound waits ${Math.round(r.effect.ms / 86400e3)} days with nothing said — the leg above would go red`, r.effect);
}

console.log('③ THE CONVERSATIONS\' COUNTERS HAVE A NUMBER (r7395 (3)): past it the walk ENDS by name, never a counter dropped');
{
  const s = stateOf('running', { scope: 'account' });
  for (let i = 0; i < S.BOUNDS.convsMax; i++) s.convs[`k${i}`] = { still: 1, unread: 0, fails: 0 };
  s.step = { convId: 'c-new', n: 9 };
  const r = S.walkNext(s, { type: 'failed', at: 1000, n: 9, convId: 'c-new', code: 'transport' }, ctx());
  ok(r.state.phase === 'ended' && r.state.limit.code === 'counters-full' && Object.keys(r.state.convs).length === S.BOUNDS.convsMax && /more than 64/.test(r.state.limit.words),
    `${S.BOUNDS.convsMax} conversations carry a counter; a 65th: the walk ENDS by «${r.state.limit && r.state.limit.code}», every counter kept`, r.state.limit);
  const M = MUTE.load('src/walk-step.js', anchored(SRC, '  if (!s.convs[c]) { if (Object.keys(s.convs).length >= BOUNDS.convsMax) return null;', '  if (!s.convs[c]) {', 'no bound on the map'), 'convs-unbounded');
  const m = M.walkNext(s, { type: 'failed', at: 1000, n: 9, convId: 'c-new', code: 'transport' }, ctx());
  ok(m.state.phase !== 'ended' && Object.keys(m.state.convs).length > S.BOUNDS.convsMax, `RED CONTROL: a map with no bound grows to ${Object.keys(m.state.convs).length} — the leg above would go red`, m.state.phase);
}

console.log('④ THE ROUND\'s ITEMS: a late failure, stale answers, the gap kept, the account waits stand, no end for a stopped conversation');
{
  // a flight that failed AFTER its deadline takes the failure road (today: swallowed)
  const s = stateOf('running'); s.step = { convId: 'c2', n: 7 };
  const late = S.walkNext(s, { type: 'failed', at: 1000, n: 5, convId: 'c1', code: 'rate-limited', detail: { retryAfterSec: 120 }, late: true }, ctx());
  ok(late.state.phase === 'wait' && late.state.why === 'vendor-limit' && late.state.until === T + 120e3, `a late rate limit of an earlier step: the account WAITS the vendor's 120 s («${late.state.why}»)`, late.state);
  const lateC = S.walkNext(s, { type: 'failed', at: 1000, n: 5, convId: 'c1', code: 'transport', late: true }, ctx());
  ok(lateC.state.convs.c1 && lateC.state.convs.c1.fails === 1 && lateC.effect.kind === 'none', 'a late failure of one conversation is COUNTED on its own counter (its next step meets it live); the step in flight is not disturbed', lateC.state.convs);
  const ML = MUTE.load('src/walk-step.js', anchored(SRC, "    if (e.late ? num(e.at) !== num(s.at) : stale(e)) return e.late ? out(s, NONE) : goOn();", '    if (stale(e)) return goOn();', 'late failures read as stale'), 'late-swallowed');
  const ml = ML.walkNext(s, { type: 'failed', at: 1000, n: 5, convId: 'c1', code: 'rate-limited', detail: { retryAfterSec: 120 }, late: true }, ctx());
  ok(ml.state.phase === 'running', `RED CONTROL: a step that reads a late failure as stale swallows the vendor's wait (${ml.state.phase}) — the leg above would go red`, ml.state.phase);
  // a second press and a narrowing keep the gap between steps (a running walk: no look at once)
  const p = S.walkNext(stateOf('running'), EVENTS['press(c3)'], ctx());
  const n = S.walkNext(stateOf('running'), EVENTS['stop(c2)'], ctx());
  ok(p.effect.kind === 'none' && n.effect.kind === 'none' && p.state.scope.convs.includes('c3') && !n.state.scope.convs.includes('c2'), `a second press and a narrowing keep the gap: no step at once (${p.effect.kind}, ${n.effect.kind}); the scope widened / narrowed`, { press: p.state.scope, narrow: n.state.scope });
  const MP = MUTE.load('src/walk-step.js', anchored(SRC, '    return out(s, NONE, true);   // the walk goes on at its own pace: a second press keeps the gap between steps', "    return out(s, { kind: 'readHold' }, true);", 'a press steps at once'), 'press-steps');
  ok(MP.walkNext(stateOf('running'), EVENTS['press(c3)'], ctx()).effect.kind === 'readHold', 'RED CONTROL: a press that steps at once skips the gap — the leg above would go red');
  // the account's waits stand: a step already out never lifts them before their end
  const aw = stateOf('wait', { why: 'vendor-limit', key: null, until: T + 90e3 });
  const h = S.walkNext(aw, EVENTS['head(record)'], ctx());
  const pg = S.walkNext(aw, EVENTS['page(moved)'], ctx());
  ok(h.effect.kind === 'later' && h.effect.ms === 90e3 && pg.state.phase === 'wait' && pg.state.why === 'vendor-limit' && pg.effect.ms === 90e3, `the vendor's wait stands while a step's answers come in: no call (${h.effect.kind} ${h.effect.ms} ms), the wait kept after a page (${pg.state.why})`, { h: h.effect, pg: pg.effect });
  const MA = MUTE.load('src/walk-step.js', anchored(SRC, 'const accountWaitAhead = (s, t) => s.phase === \'wait\' && ACCOUNT_WAITS.includes(s.why) && num(s.until) > t;', 'const accountWaitAhead = () => false;', 'account waits lifted by any answer'), 'account-wait-lifted');
  ok(MA.walkNext(aw, EVENTS['head(record)'], ctx()).effect.kind === 'call', 'RED CONTROL: a step that lets an answer lift the vendor\'s wait calls before its end — the leg above would go red');
  // no end written for a conversation stopped while its head read was out (its answer is stale)
  const nar = S.walkNext(stateOf('running', { convs: { c1: { still: 0, unread: 2, fails: 0 } } }), { type: 'stop', convId: 'c1', left: 1 }, ctx()).state;
  const third = S.walkNext(nar, { type: 'head', ...A, answer: { unread: 'EIO' } }, ctx());
  ok(third.effect.kind === 'later' && !third.state.convs.c1 && third.state.phase === 'running', `a conversation stopped while its unread head read was out: its answer acts on nothing — no count, no wait, no end for it (${third.effect.kind})`, third.state);
  const MS = MUTE.load('src/walk-step.js', anchored(SRC, "  if (e.type === 'head') {\n    if (stale(e)) return goOn();", "  if (e.type === 'head') {", 'head answers never stale'), 'head-not-stale');
  const ms = MS.walkNext(nar, { type: 'head', ...A, answer: { unread: 'EIO' } }, ctx());
  ok(!!ms.state.convs.c1 && ms.state.phase === 'wait', `RED CONTROL: a step that reads a stopped conversation's head answer as current counts it and waits on it (${ms.state.phase}) — the leg above would go red`, ms.state);
}

console.log('⑤ THE LADDERS: two still pages, three unread heads, three expired sign-ins, four failed saves — each a named end');
{
  let s = stateOf('running'); let r;
  r = S.walkNext(s, EVENTS['page(still)'], ctx()); r = S.walkNext(r.state, EVENTS['page(still)'], ctx());
  ok(r.effect.kind === 'writeEnd' && r.effect.code === 'no-progress', `two pages that land nothing older: the conversation ends by «${r.effect.code}»`, r.effect);
  // r7507 (lane lg-providers' find at the lined tip): «in a row» — a page that MOVED zeroes the count, as U1 did (walkStill.delete)
  const sms = (W) => { let x = W.walkNext(stateOf('running'), EVENTS['page(still)'], ctx()); x = W.walkNext(x.state, EVENTS['page(moved)'], ctx()); const mid = x.state.convs.c1 || null; x = W.walkNext(x.state, EVENTS['page(still)'], ctx()); return { mid, r: x }; };
  const g = sms(S);
  ok(g.mid === null && g.r.effect.kind === 'later' && g.r.state.convs.c1 && g.r.state.convs.c1.still === 1, `still, moved, still: the conversation goes on (after the moved page no count is kept; after the next empty one, still ${g.r.state.convs.c1 && g.r.state.convs.c1.still})`, { mid: g.mid, effect: g.r.effect });
  const MSM = MUTE.load('src/walk-step.js', anchored(SRC, "    if (moved && s.convs[c]) { s.convs[c].still = 0; tidy(s, c); }   // r7507: a page that moved ends a run of empty pages — «in a row», as U1\n", '', 'a moved page keeps the still count'), 'still-kept');
  const gm = sms(MSM);
  ok(gm.r.effect.kind === 'writeEnd' && gm.r.effect.code === 'no-progress', `RED CONTROL: a copy whose moved page keeps the count ends the conversation by «${gm.r.effect.code}» at the second empty page with a good one between — the leg above would go red`, gm.r.effect);
  s = stateOf('running'); for (let i = 0; i < 3; i++) { r = S.walkNext(s, { ...EVENTS['head(unread)'] }, ctx()); s = r.state; s.phase = 'running'; s.step = { convId: 'c1', n: 5 }; }
  ok(r.effect.kind === 'writeEnd' && r.effect.code === 'log-unread' && !r.effect.afterCall, `three unread head reads: the conversation ends by «${r.effect.code}», nothing asked`, r.effect);
  const nr = S.walkNext(stateOf('running'), { type: 'head', ...A, answer: { unread: 'head-not-record' } }, ctx());
  ok(nr.state.why === 'log-not-messages', `a head that parses but is not a message waits by its own word («${nr.state.why}»), never «could not be read»`, nr.state.why);
  s = stateOf('running'); for (let i = 0; i < 3; i++) { r = S.walkNext(s, EVENTS['failed(auth-expired)'], ctx()); s = r.state; }
  ok(s.phase === 'ended' && s.limit.code === 'sign-in', `three expired sign-ins in a row END the walk by «${s.limit && s.limit.code}»`, s.limit);
  s = stateOf('running'); for (let i = 0; i < 4; i++) { r = S.walkNext(s, EVENTS['failed(older-not-saved)'], ctx()); s = r.state; }
  ok(s.phase === 'ended' && s.limit.code === 'not-saved', `four failed saves in a row END the walk by «${s.limit && s.limit.code}»`, s.limit);
  s = stateOf('running'); r = S.walkNext(s, EVENTS['failed(older-not-saved)'], ctx()); r = S.walkNext(r.state, EVENTS['page(moved)'], ctx());
  ok(r.state.saves === 0 && r.state.signIn === 0, 'a page that lands resets the account\'s ladders', { saves: r.state.saves, signIn: r.state.signIn });
}

console.log('⑥ THE OLDER SHAPE (U1\'s record) is read once: its counts carried, its ladders from zero; the writer writes only v: 2');
{
  const u1 = { on: true, by: 'owner', at: 1000, scope: 'account', convs: { done: 3, all: 9, failed: 1 }, oldestAt: 700, fetched: 420, waitingSince: 5, waitingWhy: 'share', waitingFacts: null, limit: null, doneAt: null, endedAt: null };
  const r = S.readWalk(u1);
  ok(r.v === 2 && r.phase === 'running' && r.why === null && r.counts.done === 3 && r.counts.all === 9 && r.counts.failed === 1 && r.counts.fetched === 420 && r.signIn === 0 && r.saves === 0 && r.by === 'owner',
    'U1\'s on:true reads as running (its wait word said again by the next look), its counts carried, its ladders from zero', r);
  ok(S.readWalk({ ...u1, on: false, limit: { code: 'missing-scope', words: 'w', at: 9 } }).phase === 'ended' && S.readWalk({ ...u1, on: false, doneAt: 9 }).phase === 'done' && S.readWalk({ ...u1, on: false, endedAt: 9 }).phase === 'stopped',
    'U1\'s on:false reads as ended (a limit), done (doneAt), stopped (endedAt)');
  const w = S.walkNext(r, { type: 'look' }, ctx());
  ok(w.state.v === 2, 'the first step writes the v: 2 shape', w.state.v);
}

console.log('⑦ THE MODULE NAMES NO ADAPTER AND BUILDS NO REQUEST (r7395 (4)): pure — no require, no clock, no store');
{
  const code = SRC.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*\*)/.test(l)).join('\n');
  const hits = ['require(', 'Date.now', 'fetch(', 'adapter', 'olderFlight', 'http', 'setTimeout', 'process.', 'fs.'].filter((w) => code.includes(w));
  ok(hits.length === 0, `src/walk-step.js's code names none of: require, the clock, fetch, an adapter, olderFlight, http, a timer, the process, the file system (${hits.join(', ') || 'none'})`, hits);
}

report();
