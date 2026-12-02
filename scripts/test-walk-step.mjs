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
const NONE_EFF = { kind: 'none' };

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
  'failed(late)': { type: 'failed', ...A, code: 'transport', late: true },   // r7509 REQUIRED 2: a failure after the flight's deadline
  unwanted: { type: 'unwanted', ...A },
  endWritten: { type: 'endWritten', ...A, code: null, afterCall: true },
  saveFailed: { type: 'saveFailed', words: 'EIO' },
  'unknown(x)': { type: 'x' },
};
// THE TABLE: the phase and the effect each live phase answers each event with (a live phase P = running | wait | hold)
const LIVE_ROW = (P) => ({
  'press(account)': P === 'wait' ? 'running/later' : P === 'hold' ? 'hold/readHold' : `${P}/none`,   // a press lifts ONE conversation's pause (the wait's key), never an account wait; a held walk looks NOW (r7509 REQUIRED 5)
  'press(c3)': P === 'wait' ? 'running/later' : P === 'hold' ? 'hold/readHold' : `${P}/none`,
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
  'failed(late)': P === 'hold' ? 'hold/none' : 'wait/later',   // the same ladder's pause; a hold stands (counted)
  unwanted: `${P}/later`,   // the next look's hold says which door — never a hold read at once (a door the hold did not see would spin)
  endWritten: `${P}/later`,
  saveFailed: 'wait/later',
  'unknown(x)': `${P}/none`,
});
const DEAD_ROW = (P) => Object.fromEntries(Object.keys(EVENTS).map((k) => [k, k.startsWith('press') ? 'running/readHold' : `${P}/none`]));

console.log('① THE EXHAUSTIVE LEG: every phase by every event against the table — and every answer a valid state');
/** The table read against a module (the tree's, or a red copy): the cells whose phase or effect is not the table's. */
const tableWrong = (M) => {
  const out = [];
  for (const P of S.PHASES) {
    const row = S.LIVE.includes(P) ? LIVE_ROW(P) : DEAD_ROW(P);
    for (const [name, ev] of Object.entries(EVENTS)) {
      let r = null;
      try { r = M.walkNext(stateOf(P), ev, ctx()); } catch { r = null; }
      const got = r ? `${r.state ? r.state.phase : 'null'}/${r.effect.kind}` : 'threw';
      if (got !== row[name]) out.push(`${P} × ${name}: ${got} (wanted ${row[name]})`);
    }
  }
  return out;
};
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
  // the round's SHOULD (r7509): the WHOLE table read against the copy, not one cell
  const tw = tableWrong(M);
  ok(tableWrong(S).length === 0 && tw.length >= 3, `RED CONTROL: the whole table read against that copy finds ${tw.length} wrong cells (the tree's: ${tableWrong(S).length})`, tw.slice(0, 6));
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
  ok(!!lateC.state.convs.c1 && lateC.state.convs.c1.fails === 1 && lateC.state.phase === 'wait' && lateC.state.why === 'failed' && lateC.state.key === 'c1' && lateC.state.until === T + 60e3 && lateC.state.step.convId === 'c1' && lateC.state.step.n === 8 && lateC.effect.kind === 'later',
    'a late failure of one conversation is COUNTED and takes the SAME ladder (主开发 r7509 REQUIRED 2): its pause set (1 min), the step\'s number moved on — the answer still in flight is read as stale', { convs: lateC.state.convs, phase: lateC.state.phase, key: lateC.state.key, step: lateC.state.step });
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
  // the round's SHOULD (r7509): the ladders' own red — a changed bound turns a copy red
  const MLAD = MUTE.load('src/walk-step.js', anchored(SRC, '  stillMax: 2,', '  stillMax: 3,', 'the still ladder one higher'), 'still-ladder');
  { let x = MLAD.walkNext(stateOf('running'), EVENTS['page(still)'], ctx()); x = MLAD.walkNext(x.state, EVENTS['page(still)'], ctx());
    ok(x.effect.kind !== 'writeEnd', `RED CONTROL: a copy whose still ladder is one higher does not end at the second empty page (${x.effect.kind}) — the first leg of ⑤ would go red`, x.effect); }
  // r7509 REQUIRED 2: A FAILURE AFTER THE FLIGHT's DEADLINE takes the SAME ladder — pause 1, 5, 30 min, then the conversation's end
  const lateRun = (M) => {
    let st = stateOf('running'); const seen = [];
    for (let i = 0; i < 4; i++) {
      st.phase = 'running'; st.why = null; st.until = null; st.key = null;   // the pause ran out, the walk asked c1 again
      const x = M.walkNext(st, { type: 'failed', at: 1000, n: st.step.n, convId: 'c1', code: 'transport', late: true }, ctx());
      const mk = x.state.convs.c1 && x.state.convs.c1.end;
      seen.push(mk ? `marked:${mk.code}/${x.effect.kind}` : `${x.state.phase}/${x.state.why}/${x.state.key}/${x.state.until ? x.state.until - T : null}`);
      st = x.state;
    }
    // the conversation's next head step (the chain's own): the marked end is written, nothing asked
    st.phase = 'running'; st.why = null; st.until = null; st.key = null;
    const h = M.walkNext(st, { type: 'head', at: 1000, n: st.step.n, convId: 'c1', answer: { record: { at: 500, vendorId: 'v500' } } }, ctx());
    seen.push(h.effect.kind === 'writeEnd' ? `end:${h.effect.code}` : h.effect.kind);
    return seen;
  };
  const lr = lateRun(S);
  ok(JSON.stringify(lr) === JSON.stringify(['wait/failed/c1/60000', 'wait/failed/c1/300000', 'wait/failed/c1/1800000', 'marked:transport/later', 'end:transport']), `four failures after the flight's deadline: paused 1, 5, 30 min, then the end MARKED and written at the conversation's next head step — never asked again (${lr.join(' → ')})`, lr);
  { const acct = stateOf('running'); Object.assign(acct, { phase: 'wait', why: 'vendor-limit', since: T - 1000, until: T + 30 * 60e3, key: null });
    const x = S.walkNext(acct, { type: 'failed', at: 1000, n: 5, convId: 'c1', code: 'transport', late: true }, ctx());
    ok(x.state.phase === 'wait' && x.state.why === 'vendor-limit' && x.state.until === T + 30 * 60e3 && x.state.convs.c1.fails === 1 && x.effect.kind === 'none', 'a late failure inside the vendor\'s own wait is counted and the vendor\'s wait stands (never shortened)', { phase: x.state.phase, why: x.state.why, effect: x.effect }); }
  const MLATE = MUTE.load('src/walk-step.js', anchored(SRC, '    if (e.late) {\n', '    if (e.late) { cv.fails += 1; return out(s, NONE, true); }\n    if (false) {\n', 'a late failure counted only'), 'late-counted');
  const lrr = lateRun(MLATE);
  ok(!lrr.some((x) => x.startsWith('end:') || x.startsWith('marked:') || x.startsWith('wait/failed')), `RED CONTROL: a copy that only counts a late failure never pauses and never ends (${lrr.join(' → ')}) — the leg above would go red`, lrr);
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
  // the round's SHOULD (r7509): the older shape's reader has its red
  const MOLD = MUTE.load('src/walk-step.js', anchored(SRC, "  else if (w.on === true) phase = 'running';", "  else if (w.on === true) phase = 'stopped';", 'the older on:true read as stopped'), 'older-stopped');
  ok(MOLD.readWalk(u1).phase === 'stopped', `RED CONTROL: a copy that reads U1's on:true as stopped answers «${MOLD.readWalk(u1).phase}» — the first leg of ⑥ would go red`, MOLD.readWalk(u1).phase);
}

console.log('⑥b A RECORD OF ANOTHER SHAPE IS HELD IN PLACE, NEVER WRITTEN OVER (主开发 r7509 REQUIRED 3): only U1\'s shape, known by its own fields, is mapped');
{
  const v2 = stateOf('running');
  const shapes = {
    'a later version (v: 3)': { ...v2, v: 3 },
    'an unknown phase': { ...v2, phase: 'paused' },
    'counts that are no object': { ...v2, counts: 'x' },
    'a step that is no object': { ...v2, step: 7 },
    'U1\'s fields with a v2 phase': { on: true, by: 'owner', at: 1000, scope: 'account', convs: { done: 1, all: 2 }, phase: 'running' },
    'a string': 'running', 'a list': [1, 2], 'a number': 5,
  };
  const held = Object.entries(shapes).map(([k, w]) => [k, S.readWalk(w)]);
  ok(held.every(([, x]) => x && x.foreign === true && x.on === false && x.phase === 'hold' && x.why === S.FOREIGN_WHY), `each of ${held.length} other shapes is HELD by name («${S.FOREIGN_WHY}»), never read as a walk`, held.filter(([, x]) => !(x && x.foreign)).map(([k]) => k));
  ok(S.readWalk(undefined) === null && S.readWalk(null) === null && S.readWalk(v2).foreign === undefined && S.readWalk({ on: false, by: 'owner', at: 1, scope: 'account', convs: { done: 0, all: 0 } }).phase === 'stopped', 'no walk is null; the v2 shape and U1\'s shape are read as walks');
  const pr = S.walkNext(S.readWalk(shapes['a later version (v: 3)']), EVENTS['press(account)'], ctx());
  const lk = S.walkNext(S.readWalk(shapes['an unknown phase']), EVENTS.look, ctx());
  ok(pr.state === null && pr.effect.kind === 'none' && pr.refused && pr.refused.code === S.FOREIGN_WHY && /kept as it is/.test(pr.refused.words) && lk.state === null && lk.effect.kind === 'none', 'a press or a look on it writes NOTHING over it: no state, no effect, the press refused by name', { pr, lk });
  const vw = S.viewOf(S.readWalk('x'));
  ok(vw.foreign === true && vw.on === false && vw.phase === 'hold' && vw.waitingWhy === S.FOREIGN_WHY, 'the card reads it held, by its why', vw);
  const MFOR = MUTE.load('src/walk-step.js', anchored(SRC, '  if (!isObj(w) || !(v2Shape(w) || olderShape(w))) return foreignOf(w);', '  if (!isObj(w)) return null;', 'every object read as a walk'), 'foreign-read');
  const fr = MFOR.readWalk(shapes['a later version (v: 3)']);
  ok(!!fr && !fr.foreign && fr.on === true, `RED CONTROL: a copy that reads every object as a walk reads a later version as ${fr && fr.phase} (on: ${fr && fr.on}) and its first step writes over it — the legs above would go red`, fr && fr.phase);
}

console.log('⑦ THE MODULE NAMES NO ADAPTER AND BUILDS NO REQUEST (r7395 (4)): pure — no require, no clock, no store');
{
  const hitsOf = (src) => { const code = src.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*\*)/.test(l)).join('\n'); return ['require(', 'Date.now', 'fetch(', 'adapter', 'olderFlight', 'http', 'setTimeout', 'process.', 'fs.'].filter((w) => code.includes(w)); };
  const hits = hitsOf(SRC);
  ok(hits.length === 0, `src/walk-step.js's code names none of: require, the clock, fetch, an adapter, olderFlight, http, a timer, the process, the file system (${hits.join(', ') || 'none'})`, hits);
  // the round's SHOULD (r7509): the word list's CONTROL — a planted require and a planted request in a copy are both caught
  // (and a comment that names them is not: the «fetch» inside «fetched» trap)
  const planted = SRC.replace("const NONE = Object.freeze({ kind: 'none' });", "const NONE = Object.freeze({ kind: 'none' });\nconst planted = require('node:https');\nconst ask = (u) => fetch(u);");
  const ph = hitsOf(planted);
  ok(planted !== SRC && ph.includes('require(') && ph.includes('fetch(') && ph.includes('http') && hitsOf(SRC + '\n// fetched by the engine; require( in a comment\n').length === 0, `CONTROL: a copy with a planted require and a planted request is caught (${ph.join(', ')}); the same words in a comment are not`, ph);
}

console.log('⑧ A COUNT RIDES A PACED WRITE (主开发 r7509 REQUIRED 6): durable only for a call and for more than a count; a press on a held walk looks now (REQUIRED 5)');
{
  const st = stateOf('running');
  const moved = S.walkNext(st, EVENTS['page(moved)'], ctx());
  const head = S.walkNext(stateOf('running'), EVENTS['head(record)'], ctx());
  const still = S.walkNext(stateOf('running'), EVENTS['page(still)'], ctx());
  const waitIt = S.walkNext(stateOf('running'), EVENTS['failed(transport)'], ctx());
  const look = S.walkNext(stateOf('wait'), EVENTS.look, ctx());
  const rows = [['a page that moved (counts only)', moved, false], ['the call (the landed law)', head, true], ['an empty page (a counter)', still, true], ['a pause (the phase)', waitIt, true], ['a look inside a wait (nothing)', look, false]];
  const bad = rows.filter(([, r, want]) => S.mustLand(stateOf(r === look ? 'wait' : 'running'), r.state, r.effect) !== want);
  ok(bad.length === 0 && S.mustLand(null, moved.state, moved.effect) === true && S.mustLand(st, null, NONE_EFF) === false, `durable for ${rows.filter((x) => x[2]).map((x) => x[0]).join(', ')}; paced for ${rows.filter((x) => !x[2]).map((x) => x[0]).join(', ')}`, bad.map((x) => x[0]));
  const MLAND = MUTE.load('src/walk-step.js', anchored(SRC, "  if (effect && effect.kind === 'call') return true;\n", '', 'a call rides a paced write'), 'call-paced');
  const callOnly = { ...stateOf('running') };   // the head answer that chooses the call changes nothing but the effect
  ok(MLAND.mustLand(callOnly, { ...callOnly }, { kind: 'call' }) === false, 'RED CONTROL: a copy that lets a call ride a paced write would send a request before its state landed — the leg above would go red');
  const hp = S.walkNext(stateOf('hold'), EVENTS['press(account)'], ctx());
  const MPH = MUTE.load('src/walk-step.js', anchored(SRC, "    if (s.phase === 'hold') return out(s, { kind: 'readHold' }, true);   // r7509 REQUIRED 5: a press on a HELD walk looks now (a hold is woken by a fact or a press)\n", '', 'a press on a hold waits'), 'press-hold');
  const hpr = MPH.walkNext(stateOf('hold'), EVENTS['press(account)'], ctx());
  ok(hp.effect.kind === 'readHold' && hpr.effect.kind === 'none', `a press on a held walk looks NOW (${hp.effect.kind}); RED CONTROL: a copy without it waits for the hold's own timer (${hpr.effect.kind})`, { hp: hp.effect, hpr: hpr.effect });
}

console.log('⑨ THE CURE ROUND\'s SMALLS (主开发 r7581): a counter lives until its end is written; a conversation\'s own pause is never shortened');
{
  // (1) THE COUNTER LIVES UNTIL THE END IS WRITTEN: the ladder's top marks the end on the counter; a kill before the end's own write
  // reads the mark at the next head step and writes the end again — never four asks more from nought
  const killRun = (M) => {
    const st = stateOf('running'); st.convs = { c1: { still: 0, unread: 0, fails: 3 } };
    const top = M.walkNext(st, { type: 'failed', at: 1000, n: 5, convId: 'c1', code: 'transport' }, ctx());
    const back = M.readWalk(JSON.parse(JSON.stringify(top.state)));   // the record as a restart reads it: the end's own write never came
    back.phase = 'running'; back.why = null; back.until = null; back.key = null;
    const head = M.walkNext(back, { type: 'head', at: 1000, n: back.step.n, convId: 'c1', answer: { record: { at: 500, vendorId: 'v500' } } }, ctx(T + 10e3));
    const done = M.walkNext(head.state, { type: 'endWritten', at: 1000, n: head.state.step.n, convId: 'c1', code: 'transport', afterCall: true }, ctx(T + 11e3));
    return { top: top.effect.kind, kept: !!(top.state.convs.c1 && top.state.convs.c1.end), head: head.effect.kind === 'writeEnd' ? `writeEnd:${head.effect.code}` : head.effect.kind, after: Object.keys(done.state.convs) };
  };
  const kr = killRun(S);
  ok(kr.top === 'writeEnd' && kr.kept && kr.head === 'writeEnd:transport' && kr.after.length === 0, `the ladder's top keeps the counter, its end marked, until the end's own write (${kr.kept}); after a kill the head step writes the end again, asking nothing (${kr.head}); endWritten drops it (${kr.after.length} left)`, kr);
  const MKEEP = MUTE.load('src/walk-step.js', anchored(SRC, "    if (e0) { e0.end = { code: code || null, words: String(words || '').slice(0, 300) }; delete e0.until; }", '    if (e0) delete s.convs[c];', 'the counter dropped before the end is written'), 'counter-dropped');
  const krr = killRun(MKEEP);
  ok(!krr.kept && krr.head === 'call', `RED CONTROL: a copy that drops the counter with its end asks again after a kill (${krr.head}) — the ladder from nought; the leg above would go red`, krr);
  const tm = stateOf('running'); tm.convs = { c1: { still: 0, unread: 0, fails: 0, end: { code: 'transport', words: 'w' } } };
  const tidyKeeps = S.walkNext(tm, EVENTS['page(moved)'], ctx());
  const MTIDY = MUTE.load('src/walk-step.js', anchored(SRC, ' && !e.end && !e.until) delete s.convs[c]; }', ') delete s.convs[c]; }', 'tidy forgets the mark'), 'tidy-forgets');
  const tidyRed = MTIDY.walkNext(tm, EVENTS['page(moved)'], ctx());
  ok(!!(tidyKeeps.state.convs.c1 && tidyKeeps.state.convs.c1.end) && !tidyRed.state.convs.c1, `tidy keeps an entry that carries an end mark (${!!tidyKeeps.state.convs.c1}); RED CONTROL: a tidy that forgets the mark drops it (${!!tidyRed.state.convs.c1})`, { keeps: tidyKeeps.state.convs, red: tidyRed.state.convs });
  // (2) A LATE FAILURE INSIDE AN ACCOUNT's WAIT: the account's 15 s wait stands, and the conversation's own pause (30 min) still holds it
  const ownRun = (M) => {
    const st = stateOf('running'); Object.assign(st, { phase: 'wait', why: 'vault-locked', since: T - 1000, until: T + 15e3, key: null }); st.convs = { c1: { still: 0, unread: 0, fails: 2 } };
    const late = M.walkNext(st, { type: 'failed', at: 1000, n: 5, convId: 'c1', code: 'transport', late: true }, ctx());
    const after = M.readWalk(JSON.parse(JSON.stringify(late.state))); after.phase = 'running'; after.why = null; after.until = null;   // the account's wait ended
    const head = M.walkNext(after, { type: 'head', at: 1000, n: after.step.n, convId: 'c1', answer: { record: { at: 500, vendorId: 'v500' } } }, ctx(T + 16e3));
    return { kept: late.state.why, effect: head.effect.kind, why: head.state.why, until: head.state.until ? head.state.until - T : null };
  };
  const or = ownRun(S);
  ok(or.kept === 'vault-locked' && or.effect === 'later' && or.why === 'failed' && or.until === 30 * 60e3, `a late failure inside the account's 15 s wait: the wait stands («${or.kept}»), and when it ends the conversation waits out its OWN pause (${Math.round((or.until || 0) / 60e3)} min) — never asked sooner`, or);
  const MOWN = MUTE.load('src/walk-step.js', anchored(SRC, '    if (own > t) return out(s, setWait(s, t, \'failed\', Math.min(own - t, UNTIL_MAX_MS), c), true);\n', '', 'the own pause never read'), 'own-pause-unread');
  const orr = ownRun(MOWN);
  ok(orr.effect === 'call', `RED CONTROL: a copy that never reads the conversation's own pause asks it as soon as the account's wait ends (${orr.effect}) — the leg above would go red`, orr);
  // (3) ONE CONVERSATION's PAUSE NEVER SHORTENS ANOTHER's: c2 paused 30 min, then c1's 1 min pause takes the walk's wait — c2 is not asked at 1 min
  const twoRun = (M) => {
    const st = stateOf('running'); st.convs = { c2: { still: 0, unread: 0, fails: 3, until: T + 30 * 60e3 } };
    const c1 = M.walkNext(st, { type: 'failed', at: 1000, n: 5, convId: 'c1', code: 'transport' }, ctx());
    const at61 = M.readWalk(JSON.parse(JSON.stringify(c1.state))); at61.phase = 'running'; at61.why = null; at61.until = null; at61.key = null; at61.step = { convId: 'c2', n: at61.step.n + 1 };
    const head = M.walkNext(at61, { type: 'head', at: 1000, n: at61.step.n, convId: 'c2', answer: { record: { at: 500, vendorId: 'v500' } } }, ctx(T + 61e3));
    return { c1wait: c1.state.until - T, effect: head.effect.kind, left: head.state.until ? head.state.until - (T + 61e3) : null };
  };
  const tr = twoRun(S);
  ok(tr.c1wait === 60e3 && tr.effect === 'later' && tr.left === 30 * 60e3 - 61e3, `c1's 1 min pause replaced the walk's wait; at 61 s c2 is NOT asked — its own 30 min pause stands (${Math.round((tr.left || 0) / 1000)} s left)`, tr);
  const trr = twoRun(MOWN);
  ok(trr.effect === 'call', `RED CONTROL: without the conversation's own pause c2 is asked at 61 s (${trr.effect}) — the leg above would go red`, trr);
}

console.log('⑩ U2\'s ROUND (主开发 r7863): the account\'s wait is never shortened nor cleared by a step that did not end it — four roads; the marks go once the index shows the end; the smalls');
{
  // THE LAW, at the writer's one exit: each road from a vendor-limit wait an hour ahead, with an answer of a step already out
  const VW = 3600e3;
  const vw = (extra = {}) => { const st = stateOf('running', extra); Object.assign(st, { phase: 'wait', why: 'vendor-limit', since: T - 1000, until: T + VW, key: null }); return st; };
  const ROADS = {
    'the own pause (a head answer with the conversation paused 5 min)': [() => vw({ convs: { c1: { still: 0, unread: 0, fails: 1, until: T + 5 * 60e3 } } }), EVENTS['head(record)']],
    'the hold read with no answer': [() => vw(), EVENTS['hold(none)']],
    'the join (a page of it still landing)': [() => vw(), EVENTS['head(join)']],
    'the unread head': [() => vw(), EVENTS['head(unread)']],
  };
  const roadsOf = (M) => Object.entries(ROADS).map(([name, [mk, ev]]) => { const r = M.walkNext(mk(), ev, ctx()); return { name, why: r.state.why, until: r.state.until, effect: r.effect.kind, ms: r.effect.ms }; });
  const kept = (x) => x.why === 'vendor-limit' && x.until === T + VW && x.effect === 'later' && x.ms === VW;
  const rs = roadsOf(S);
  ok(rs.every(kept), `four roads, each with the vendor's wait an hour ahead: the wait stands, its end unmoved, the next look at its end — ${rs.map((x) => `${x.name}: ${x.why} ${x.effect}`).join('; ')}`, rs);
  const MLAW = MUTE.load('src/walk-step.js', anchored(SRC, "  if (!r || !r.state || type === 'press' || type === 'stop' || !s0 || s0.foreign || !accountWaitAhead(s0, t) || !isLive(r.state)) return r;\n", '  return r;\n', 'no law at the exit'), 'no-wait-law');
  const rr = roadsOf(MLAW);
  ok(rr.every((x) => !kept(x)), `RED CONTROL: a writer without the law loses the vendor's wait on EACH road (${rr.map((x) => `${x.why}/${x.effect}`).join(', ')}) — the leg above would go red`, rr);
  // the reviewer's scene: c2 paused 5 min; a late 429 of c1 lands while c2's head read is out; no call before the vendor's own time
  const scene = (M) => {
    const st = stateOf('running', { convs: { c2: { still: 0, unread: 0, fails: 1, until: T + 5 * 60e3 } } }); st.step = { convId: 'c2', n: 6 };
    const late = M.walkNext(st, { type: 'failed', at: 1000, n: 6, convId: 'c1', code: 'rate-limited', detail: { retryAfterSec: 3600 }, late: true }, ctx());
    const head = M.walkNext(late.state, { type: 'head', at: 1000, n: 6, convId: 'c2', answer: { record: { at: 500, vendorId: 'v500' } } }, ctx(T + 1000));
    const look = M.walkNext(head.state, { type: 'look' }, ctx(T + 6 * 60e3));
    return { late: late.state.why, head: `${head.state.why}/${head.effect.kind}`, look: `${look.effect.kind}${look.effect.kind === 'later' ? ` ${Math.round(look.effect.ms / 60e3)} min` : ''}` };
  };
  const sc = scene(S), scr = scene(MLAW);
  ok(sc.late === 'vendor-limit' && sc.head === 'vendor-limit/later' && sc.look === 'later 54 min', `the round's scene: the late 429 sets the vendor's wait (${sc.late}); c2's head answer keeps it (${sc.head}); at 6 min the look waits the vendor's time (${sc.look}) — nothing asked before it`, sc);
  ok(scr.head === 'failed/later' && scr.look === 'readHold', `RED CONTROL: the order the round read (the own pause first) replaced the vendor's hour with c2's 5 min (${scr.head}) and looks at 6 min (${scr.look}) — the leg above would go red`, scr);
  // what may still move it: a longer wait of the account, a person's stop, the walk's own end; a press keeps it
  const vw10 = vw(); vw10.until = T + 10 * 60e3;
  const longer = S.walkNext(vw10, { type: 'failed', ...A, code: 'rate-limited', detail: { retryAfterSec: 1800 } }, ctx());
  const stopped = S.walkNext(vw(), EVENTS['stop(account)'], ctx());
  const ended = S.walkNext(vw(), EVENTS['failed(missing-scope)'], ctx());
  const pressed = S.walkNext(vw(), EVENTS['press(account)'], ctx());
  ok(longer.state.until === T + 1800e3 && stopped.state.phase === 'stopped' && ended.state.phase === 'ended' && pressed.state.why === 'vendor-limit' && pressed.state.until === T + VW, `a longer wait of the account replaces it (${Math.round((longer.state.until - T) / 60e3)} min); a stop ends it (${stopped.state.phase}); the walk's end ends it (${ended.state.phase}); a press keeps it (${pressed.state.why})`, { longer: longer.state.until - T, stopped: stopped.state.phase, ended: ended.state.phase, pressed: pressed.state.why });
  // (2) THE MARK GOES ONCE THE INDEX SHOWS THE END: a stale endWritten (another conversation's late failure moved the step) and a queue
  const marked = () => { const st = stateOf('running', { convs: { c1: { still: 0, unread: 0, fails: 4, end: { code: 'transport', words: 'w' } } } }); st.step = { convId: 'c2', n: 9 }; return st; };
  const staleEnd = S.walkNext(marked(), { type: 'endWritten', at: 1000, n: 7, convId: 'c1', code: 'transport', afterCall: true }, ctx());
  const otherWalk = S.walkNext(marked(), { type: 'endWritten', at: 999, n: 7, convId: 'c1', code: 'transport', afterCall: true }, ctx());
  const MEND = MUTE.load('src/walk-step.js', anchored(SRC, "if (num(e.at) === num(s.at) && cv && cv.end) delete s.convs[String(e.convId)]; return goOn(); }", 'return goOn(); }', 'a stale end keeps its mark'), 'stale-end-keeps');
  const staleRed = MEND.walkNext(marked(), { type: 'endWritten', at: 1000, n: 7, convId: 'c1', code: 'transport', afterCall: true }, ctx());
  ok(!staleEnd.state.convs.c1 && !!otherWalk.state.convs.c1 && !!staleRed.state.convs.c1, `a stale endWritten of THIS walk drops the marked counter (${!staleEnd.state.convs.c1}), another walk's never does (${!!otherWalk.state.convs.c1}); RED CONTROL: the round's form keeps it for good (${!!staleRed.state.convs.c1})`);
  const q = S.walkNext(marked(), { type: 'queue', keys: ['c2'], unwalked: 0, done: 1, failed: 1, ended: ['c1'] }, ctx());
  const qKeep = S.walkNext(marked(), { type: 'queue', keys: ['c1', 'c2'], unwalked: 0, done: 0, failed: 0, ended: [] }, ctx());
  const MQ = MUTE.load('src/walk-step.js', anchored(SRC, "    for (const id of Array.isArray(e.ended) ? e.ended.map(String) : []) if (s.convs[id] && s.convs[id].end) delete s.convs[id];", '', 'the queue keeps every mark'), 'queue-keeps');
  const qRed = MQ.walkNext(marked(), { type: 'queue', keys: ['c2'], unwalked: 0, done: 1, failed: 1, ended: ['c1'] }, ctx());
  ok(!q.state.convs.c1 && !!qKeep.state.convs.c1 && !!qRed.state.convs.c1, `after a kill, the queue drops a marked counter whose end the index shows (${!q.state.convs.c1}) and keeps one still to write (${!!qKeep.state.convs.c1}); RED CONTROL: without it the mark holds a slot until the walk ends (${!!qRed.state.convs.c1})`);
  // the smalls: a press lifts the conversation's own pause; a page that landed lifts it; a gone conversation ends before its pause; a pause from the record is bounded
  const pressRun = (M) => {
    const st = stateOf('wait', { convs: { c1: { still: 0, unread: 0, fails: 1, until: T + 60e3 } } });
    const p = M.walkNext(st, EVENTS['press(account)'], ctx());
    return M.walkNext(p.state, EVENTS['head(record)'], ctx(T + 5000)).effect.kind;
  };
  const MPL = MUTE.load('src/walk-step.js', anchored(SRC, '    if (s.phase === \'wait\' && s.key) { if (s.convs[s.key]) { delete s.convs[s.key].until; tidy(s, s.key); } setRunning(s);', '    if (s.phase === \'wait\' && s.key) { setRunning(s);', 'a press keeps the own pause'), 'press-keeps-pause');
  ok(pressRun(S) === 'call' && pressRun(MPL) === 'later', `a press lifts the conversation's own pause with its wait: its next head step asks (${pressRun(S)}); RED CONTROL: a press that leaves the pause on the counter does nothing (${pressRun(MPL)})`);
  const pageRun = (M) => {
    const st = stateOf('running', { convs: { c1: { still: 0, unread: 0, fails: 1, until: T + 60e3 } } });
    const pg = M.walkNext(st, EVENTS['page(moved)'], ctx());
    return M.walkNext(pg.state, { ...EVENTS['head(record)'], n: pg.state.step.n }, ctx(T + 5000)).effect.kind;
  };
  const MPG = MUTE.load('src/walk-step.js', anchored(SRC, '    if (s.convs[c]) { s.convs[c].fails = 0; delete s.convs[c].until; tidy(s, c); }', '    if (s.convs[c]) { s.convs[c].fails = 0; tidy(s, c); }', 'a page keeps the own pause'), 'page-keeps-pause');
  ok(pageRun(S) === 'call' && pageRun(MPG) === 'later', `a page that landed lifts its conversation's pause: the next head step asks (${pageRun(S)}); RED CONTROL: a page that leaves the pause waits again (${pageRun(MPG)})`);
  const goneRun = (M) => M.walkNext(stateOf('running', { convs: { c1: { still: 0, unread: 0, fails: 1, until: T + 30 * 60e3 } } }), { type: 'head', ...A, answer: { exhausted: true } }, ctx()).effect.kind;
  const MGONE = MUTE.load('src/walk-step.js', anchored(SRC, '    if (a.exhausted) return endConv(c, null, null, false, false);   // a conversation that is gone ends now', '    if (false) return endConv(c, null, null, false, false);   // a conversation that is gone ends now', 'the pause first'), 'gone-after-pause');
  ok(goneRun(S) === 'writeEnd' && goneRun(MGONE) === 'later', `a conversation that is gone ends at once (${goneRun(S)}), never held by its own 30 min pause first; RED CONTROL: the pause first holds the walk (${goneRun(MGONE)})`);
  const farRun = (M) => { const r = M.walkNext(stateOf('running', { convs: { c1: { still: 0, unread: 0, fails: 1, until: T + 10 * 86400e3 } } }), EVENTS['head(record)'], ctx()); return { until: r.state.convs.c1 ? r.state.convs.c1.until - T : null, log: !!r.log }; };
  const fr = farRun(S);
  const MFAR = MUTE.load('src/walk-step.js', anchored(SRC, '    if (own - t > UNTIL_MAX_MS) {', '    if (false) {', 'a far pause unbounded'), 'far-pause');
  const frr = farRun(MFAR);
  ok(fr.until === S.UNTIL_MAX_MS && fr.log && frr.until === 10 * 86400e3, `a conversation's pause read from the record past the walk's longest wait is held at it and said once (${Math.round(fr.until / 60e3)} min, said: ${fr.log}); RED CONTROL: unbounded it waits again and again, never said (${Math.round(frr.until / 86400e3)} days)`);
}

console.log('⑪ THE SHORT ROUND (主开发 r7958): the vendor\'s own time outlives a stop and a start; a wait whose end cannot be read is held; a hold\'s cause is said while the account\'s wait stands');
{
  // (3) LIMIT, STOP, START: the new walk starts IN the vendor's time and says so — no call before it
  const lss = (M) => {
    const lim = M.walkNext(stateOf('running'), { type: 'failed', ...A, code: 'rate-limited', detail: { retryAfterSec: 3600 } }, ctx());
    const stop = M.walkNext(lim.state, EVENTS['stop(account)'], ctx(T + 1000));
    const back = M.readWalk(JSON.parse(JSON.stringify(stop.state)));   // the record as written, read again
    const start = M.walkNext(back, EVENTS['press(account)'], ctx(T + 2000));
    const after = M.walkNext(back, EVENTS['press(account)'], ctx(T + 3600e3 + 1));
    return { kept: back.vendorUntil, phase: start.state.phase, why: start.state.why, on: start.state.on, until: start.state.until, effect: start.effect.kind, ms: start.effect.ms, after: `${after.state.phase}/${after.effect.kind}` };
  };
  const ls = lss(S);
  ok(ls.kept === T + 3600e3 && ls.phase === 'wait' && ls.why === 'vendor-limit' && ls.on === true && ls.until === T + 3600e3 && ls.effect === 'later' && ls.ms === 3600e3 - 2000 && ls.after === 'running/readHold',
    `the vendor's hour, then a stop, then a start: the stopped record keeps the vendor's time; the new walk is ON and waits it («${ls.why}», ${Math.round(ls.ms / 60e3)} min) — no call before it; after it a start looks at once (${ls.after})`, ls);
  const MLSS = MUTE.load('src/walk-step.js', anchored(SRC, '  const vu = num(prev && prev.vendorUntil) > t ? Math.min(num(prev.vendorUntil), t + UNTIL_MAX_MS) : null;', '  const vu = null;', 'a start forgets the vendor'), 'start-forgets-vendor');
  const lsr = lss(MLSS);
  ok(lsr.phase === 'running' && lsr.effect === 'readHold', `RED CONTROL: a start that forgets the vendor's time looks at once (${lsr.phase}/${lsr.effect}) — its next steps call inside the hour; the leg above would go red`, lsr);
  // small: a stored wait whose end cannot be read is HELD at the bound, said — «not read» is never «no wait»
  const ur = (M) => M.walkNext(stateOf('wait', { why: 'vendor-limit', key: null, until: null }), EVENTS.look, ctx());
  const u = ur(S);
  const MUR = MUTE.load('src/walk-step.js', anchored(SRC, "    if (s.phase === 'wait' && !(num(s.until) > 0)) {", '    if (false) {', 'an unread end reads as no wait'), 'unread-end');
  const ux = ur(MUR);
  ok(u.effect.kind === 'later' && u.effect.ms === S.UNTIL_MAX_MS && u.state.until === T + S.UNTIL_MAX_MS && u.state.facts && u.state.facts.bounded === true && !!u.log && ux.effect.kind === 'readHold',
    `a vendor's wait whose end cannot be read is held at the walk's longest wait (${Math.round(u.effect.ms / 60e3)} min, bounded, said); RED CONTROL: read as no wait it looks at once (${ux.effect.kind})`, { tree: u.effect, red: ux.effect });
  // small: a hold that arrives while the account's wait stands — the wait kept, the hold's own cause said
  const hc = (M) => { const st = stateOf('running'); Object.assign(st, { phase: 'wait', why: 'vendor-limit', since: T - 1000, until: T + 3600e3, key: null }); const r = M.walkNext(st, { type: 'hold', answer: { why: 'disabled', ms: 60e3 } }, ctx()); return { why: r.state.why, until: r.state.until, held: M.viewOf(r.state).waitingFacts && M.viewOf(r.state).waitingFacts.held }; };
  const h = hc(S);
  const MHC = MUTE.load('src/walk-step.js', anchored(SRC, '  if (heldWhy) s.facts = { ...(s.facts || {}), held: heldWhy };\n', '', 'the hold\'s cause dropped'), 'hold-cause-dropped');
  const hx = hc(MHC);
  ok(h.why === 'vendor-limit' && h.until === T + 3600e3 && h.held === 'disabled' && !hx.held, `an account turned off while the vendor's hour stands: the wait kept (${h.why}), the hold's own cause carried for the card («${h.held}»); RED CONTROL: without it the card would say only the vendor's time (${hx.held})`, { h, hx });
}

report();
