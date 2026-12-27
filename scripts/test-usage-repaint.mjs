#!/usr/bin/env node
// test-usage-repaint — row B-168d (lane bl-accounts, 主开发 r18082 / r18088 / r18160): A STATUS LINE PAINTED AGAIN IS NO NEW READING. The real
// tool as a child on a placed clock, the terminals beside it and how they are made: scripts/lib/usage-terminal.mjs. Every RED is the tool in a
// copy with the rule its leg names taken out, run through the same scene. Made figures only. No vendor call, no agent program. What stands
// between a reading and the file (the windows' stamps, clocks, the memory's file) is test-usage-repaint-windows' matter, on which account it is stored test-usage-repaint-owners'.
//   ① a refusal heard now is stored, window by window   ② an idle terminal beside a busy one, and what the release did to the pool on it
//   ③ the reading the throttle held back   ④ a request beside the conversation   ⑤ the busy one on one percent, and the panel's asks
//   ⑥ a conversation taken up again   ⑦ the vendor's own reset
import './scratch.mjs';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { MIN, HOUR, T, S, R5, R7, TOOL, toolWith, world, terminal, other, said, each, CACHES, NOW_ALWAYS } from './lib/usage-terminal.mjs';

const require = createRequire(import.meta.url), { ok, report } = checker();
const QM = require('../src/quota-model.js'), PA = require('../src/account-pool-auto.js');

// the lines the REDs take out
const TOTALS_ALONE = ['last.w[id][2] : here ? after(id, grown ? seen : now) : 0;', 'last.w[id][2] : 0;'];   // no figure without an answer
const ANY_FIGURE = ['here ? after(id, grown ? seen : now) : 0;', 'here ? now : 0;'];   // a figure it did not show before is a reading
const FULL = ['const full = shown[id][0] >= 1 && (at > 0 || !first) ? after(id, now) : 0;', 'const full = 0;'], HERE = ['answer = grew && (here || mute > (says ? 5 : 1));', 'answer = grew;'];
const AT_ONCE = [' && !wall()', ''];

console.log('① a refusal heard now: the reading the pool needs most');
{
  const refusal = async (tool, cache, o = {}) => {
    const w = world(tool), c = terminal(w, 'conv-c', { cache });
    await c.paint(T - 11 * MIN); await c.answer(T - 10 * MIN, { five: 80, week: 40, ...o.first }); if (o.beside) c.beside();
    other(w, { five: 88, week: 41, ...o.stored }, T - MIN);
    await c.refused(T, { five: 100, ...o.wall }); const at = said(w); await c.paint(T + 20 * MIN);
    return `${at} · ${w.read('sub-a.json').overallStatus || '-'} · again: ${said(w) === at}`;
  };
  const got = await each(CACHES, (c) => refusal(TOOL, c));
  const WALL = '5h 100@0 7d 41@-60 | passive 0 · limited · again: true';
  ok(got.every((x) => x === WALL), 'refused at the five-hour limit, nothing answered since: the 100 % is stored as heard now over a newer 88 %, the newer week stays, and a repaint moves nothing', got);
  const [after, afterRed] = await Promise.all([each(CACHES, (c) => refusal(TOOL, c, { beside: true })), refusal(toolWith(FULL), true, { beside: true })]);
  ok(after.every((x) => x === WALL) && afterRed.startsWith('5h 100@-60 '), `a subagent was answered in between (the totals grew, nothing was painted): the same; RED (a full window dated like any other figure): ${afterRed}`, after);
  const red = await refusal(toolWith(TOTALS_ALONE, FULL), true);
  ok(red.startsWith('5h 88@-60 '), `RED (judged by the totals alone): the refusal is lost, the pool goes on reading 88 % (${red})`);
  const full100 = async () => { const w = world(), c = terminal(w, 'conv-c', { cache: true }); await c.paint(T - 11 * MIN); await c.answer(T - 10 * MIN, { five: 80, week: 40 }); w.write('sub-a.json', { fetchedAt: T - 6 * HOUR, source: 'on-demand', fiveHour: { utilization: 1, resetsAt: 0 }, scopedWeekly: [] }, T - 6 * HOUR); await c.refused(T, { five: 100 }); return w.read('sub-a.json').fiveHour; };
  const w100 = (f) => f.utilization === 1 && f.resetsAt === R5 && f.asOf === T;
  // it does not wait: four seconds after another conversation's write, painted once and never again
  const soon = async (tool, five) => { const w = world(tool), c = terminal(w, 'conv-c', { cache: true }); await c.paint(T - 11 * MIN); await c.answer(T - 10 * MIN, { five: 80, week: 40 }); other(w, { five: 97, week: 41 }, T - 4000); await c.refused(T, { five }); const at = said(w); other(w, { five, week: 42 }, T + 1000); await c.paint(T + 3000); return `${at} · ${said(w)}`; };
  const [now, not] = await each([100, 98], (f) => soon(TOOL, f)), late = await soon(toolWith(AT_ONCE), 100);
  ok(now === '5h 100@0 7d 41@-4 | passive 0 · 5h 100@1 7d 42@1 | rate-limit-event 1' && not.startsWith('5h 97@-4 ') && late.startsWith('5h 97@-4 '), `a full window the file does not have passes the eight seconds between two writes, once (${now}); one not full waits (${not.split(' ·')[0]}); RED (it waits too): ${late.split(' ·')[0]}`);
  const after5 = async (tool) => { const w = world(tool), c = terminal(w, 'conv-c', { cache: true }); await c.paint(T - 11 * MIN); await c.answer(T - 10 * MIN, { five: 80, week: 40, r5: S - 60 }); other(w, { five: 100, week: 41, r5: S - 60 }, T - 4000); await c.refused(T, { five: 100, r5: R5 }); return said(w); };
  const [next5, next5Red] = [await after5(TOOL), await after5(toolWith([' && s.u >= 1 && s.reset * 1000 > Date.now())', ' && s.u >= 1)']))], had5 = w100(await full100());
  ok(next5.startsWith('5h 100@0 ') && next5Red.startsWith('5h 100@-4 ') && had5, `a full window that has ended holds the next one's refusal back no more (${next5}); RED: ${next5Red}; one stored without a reset is stated anew with it`);
  // behind an answer's paint: a subagent was refused while the answer came; and the first sight of a conversation that stands refused
  const behind = async (tool, seen, cache = true, five = 100, stored = 97) => { const w = world(tool), c = terminal(w, 'conv-c', { cache }); if (seen) { await c.paint(T - 11 * MIN); await c.answer(T - 10 * MIN, { five: 80, week: 40 }); } else c.s.api = 9000; other(w, { five: stored, week: 41 }, T - 40e3); await c.answer(T, { five, asked: T - MIN }); return said(w); };
  const [under, underRed, dumb] = await Promise.all([each([true, false], (x) => behind(TOOL, x)), each([true, false], (x) => behind(toolWith(FULL), x)), behind(TOOL, false, false)]);
  ok(under.every((x) => x === '5h 100@0 7d 41@-40 | passive 0') && underRed.every((x) => x.startsWith('5h 100@-40 ')) && dumb.startsWith('5h 97@-40 '), `full in the paint of an answer asked before the stored reading, or at a first sight: heard now; RED (dated like any other figure): ${underRed.join(' // ')}; a first sight without the program's word is no reading (${dumb})`, under);
  // not full: another conversation's 97 % was stored while the answer with the 99 % was on its way
  const [near, nearRed] = await each([TOOL, toolWith(['return full || after(id, at) || at;', 'return full || at;'])], (t) => each([true, false], (x) => behind(t, x, true, 99)));
  ok(near.every((x) => x === '5h 99@-40 7d 41@-40 | passive -40') && nearRed.every((x) => x.startsWith('5h 97@-40 ')), `an answer's 99 %, asked before a stored 97 % was heard: ahead of it, so heard after it, and stored a moment later than it; RED (dated by the request alone): lost, and no repaint brings it back (${nearRed.join(' // ')})`, near);
  const [even, evenRed] = await each([TOOL, toolWith(['u > s.u + ROUNDED', 'u > s.u'])], (t) => behind(t, true, true, 97, 96.96));
  ok(even.endsWith(' | rate-limit-event -40') && evenRed.endsWith(' | passive -40'), `ahead by the program's rounding alone (97 over a stored 96.96) is not ahead (${even}); RED: ${evenRed}`);
  const cap = async (tool) => {
    const w = world(tool), c = terminal(w, 'conv-c', { cache: true }), made = (u) => ({ model_scoped: [{ display_name: 'Made', utilization: u, resets_at: R7 }] });
    await c.paint(T - 11 * MIN); await c.answer(T - 10 * MIN, { five: 30, week: 40, caps: made(90) }); other(w, { five: 31, week: 41 }, T - 4000, { scopedWeekly: [{ name: 'Made', utilization: 0.97, resetsAt: R7, asOf: T - 4000 }] });
    await c.refused(T, { caps: made(100) }); return said(w);
  };
  const [capped, cappedRed] = await each([TOOL, toolWith(['return w[0] >= 1 && newer(id)', "return w[0] >= 1 && !id.startsWith('cap:') && newer(id)"])], (t) => cap(t));
  ok(capped === '5h 31@-4 7d 41@-4 Made 100@0 | passive 0' && cappedRed.includes(' Made 97@-4 '), `refused at a model's own cap alone: heard now, past the eight seconds (${capped}); RED (the caps not asked): ${cappedRed}`);
  const over = { r5: S - 5 * 60 }, ended = await refusal(TOOL, true, { first: over, stored: over, wall: over });
  const endedRed = await refusal(toolWith(['  if (!(reset * 1000 > now)) return false;\n', '']), true, { first: over, stored: over, wall: over });
  ok(ended.startsWith('5h 88@-60 ') && endedRed.startsWith('5h 100@0 '), `a figure ahead in a window that has ended is no refusal (${ended}); RED without that line: ${endedRed}`);
  const [next, lower] = await Promise.all([refusal(TOOL, true, { first: over, stored: over, wall: { r5: R5 } }), refusal(TOOL, true, { stored: { five: 5, r5: R5 + 3 * 3600 } })]);
  ok(next.startsWith('5h 100@0 ') && lower.startsWith('5h 5@-60 '), `the stored window has ended, the refusal stands in the one after it: stored (${next}); the stored one is the LATER window: not touched (${lower})`);
  const [signed, signedRed] = await each([TOOL, toolWith(['(refused || s.reset * 1000 <= now)', 's.reset * 1000 <= now'])], (t) => refusal(t, true, { wall: { r5: S + 4.5 * 3600 } }));
  ok(signed.startsWith('5h 100@0 ') && signedRed.startsWith('5h 88@-60 '), `refused in a later window while the stored one is still open (a person signed in as another, used-up login): stored (${signed}); RED: ${signedRed}`);
}

console.log('② an idle terminal beside a busy one');
{
  const beside = async (tool, cache) => {
    const w = world(tool), a = terminal(w, 'idle-1', { cache }), b = terminal(w, 'idle-2', { cache }), busy = terminal(w, 'busy', { cache });
    for (const [x, n] of [[a, 95], [b, 92], [busy, 45]]) await x.paint(T - n * MIN);
    await b.answer(T - 90 * MIN, { five: 12, week: 66 }); await a.answer(T - 60 * MIN, { five: 20, week: 71 }); await busy.answer(T - 30 * MIN, { five: 40, week: 97 });
    const truth = w.read('sub-a.json'), was = said(w), seen = [];
    for (const [x, n] of [[a, 20], [b, 10], [a, 5], [b, 1]]) { await x.paint(T - n * MIN); seen.push(said(w)); }
    return { w, was, seen, truth, end: w.read('sub-a.json') };
  };
  const got = await each(CACHES, (c) => beside(TOOL, c));
  ok(got.every((g) => /7d 97@-180[03] /.test(g.was) && g.seen.every((x) => x === g.was)), 'four repaints of two idle terminals: the busy one\'s reading stands, its percents and its age', got.map((g) => [g.was, ...g.seen]));
  const red = await beside(toolWith(NOW_ALWAYS), true), weeks = red.seen.map((x) => x.split('7d ')[1].split('@')[0]).join(' → ');
  const B = { fetchedAt: T, source: 'cli-usage', fiveHour: { utilization: 0.1, resetsAt: R5 }, sevenDay: { utilization: 0.5, resetsAt: R7 + 2 * 86400 } }, members = [{ id: 'sub-a', name: 'A' }, { id: 'sub-b', name: 'B' }];
  const pool = (a) => PA.decidePoolSwitch({ currentId: 'sub-a', members, readCache: (id) => (id === 'sub-a' ? a : B), nowSec: S, proactive: true, hot: true, explain: true }) || {};
  const [good, bad] = [got[0].end, red.end].map(pool);
  ok(weeks === '71 → 66 → 71 → 66' && good.to === 'sub-b' && !bad.to && got[0].end.fetchedAt === got[0].truth.fetchedAt, `RED (the release: every render measured now): the week goes ${weeks} under a true 97; the pool leaves the used-up account on the truth (${good.reason}) and stays on it over the repaint (${bad.reason})`, { good, bad });
  ok(QM.resetsSeen(red.truth, red.end).length === 2 && QM.resetsSeen(got[0].truth, got[0].end).length === 0, 'and two early resets the vendor never made are read out of the repaint in the copy, none here');
}

console.log('③ the reading the throttle held back');
{
  const held = async (newer) => {
    const w = world(), a = terminal(w, 'conv-a', { cache: true });
    await a.paint(T - HOUR); other(w, { five: 10, week: 50 }, T - 5000);
    await a.answer(T, { five: 11, week: 51 }); const first = said(w);
    if (newer) other(w, { five: 12, week: 53 }, T + MIN);
    await a.paint(T + 5 * MIN); return `${first} → ${said(w)}`;
  };
  const [alone, passed] = await each([false, true], held);
  ok(alone === '5h 10@-5 7d 50@-5 | rate-limit-event -5 → 5h 11@-3 7d 51@-3 | passive -3', `held back within eight seconds of another write, stored by a later paint with the time it was heard, never as new (${alone})`);
  ok(passed.endsWith('5h 12@60 7d 53@60 | rate-limit-event 60'), `something newer is there by then: it stands (${passed})`);
}

console.log('④ a request beside the conversation (a subagent, the prompt suggestion): the totals grow, nothing is painted');
{
  const side = async (tool, cache, ahead = 0) => {
    const w = world(tool), a = terminal(w, 'conv-a', { cache }), busy = terminal(w, 'busy', { cache });
    await a.paint(T - 3 * HOUR); await busy.paint(T - 3 * HOUR); await a.answer(T - 2 * HOUR, { five: 20, week: 70 }); a.beside({ week: 71 });
    await busy.answer(T - 30 * MIN, { five: 40, week: 90 }); if (ahead) a.beside({ week: ahead }); await a.paint(T); const f = w.read('sub-a.json'); return `${said(w)} +${f.fetchedAt - f.fiveHour.asOf}`;
  };
  const [got, red] = await Promise.all([each(CACHES, (c) => side(TOOL, c)), side(toolWith(["(own === null || (own !== '' && own !== last.own))", 'true']), false)]);
  ok(got.every((x) => /^5h 40@-180[03] 7d 90@/.test(x)), 'painted two hours later, behind the busy one\'s reading: that stands', got);
  ok(red.startsWith('5h 20@0 7d 71@0 '), `RED (grown totals are an answer painted at once): ${red}`);
  const bare = async (tool) => { const w = world(tool), a = terminal(w, 'conv-a', {}); await a.paint(T - 3 * HOUR); await a.answer(T - 2 * HOUR, { five: 20 }); a.beside({ five: 40 }); w.write('sub-a.json', { fetchedAt: T - 30 * MIN, source: 'on-demand', fiveHour: { utilization: 0.5, resetsAt: 0 }, scopedWeekly: [] }, T - 30 * MIN); await a.paint(T); return said(w); };
  const [noReset, noResetRed] = await each([TOOL, toolWith(['  if (!s.reset) return u >= s.u;', '  '])], (t) => bare(t));
  ok(noReset.startsWith('5h 50@-1800 ') && noResetRed.startsWith('5h 40@-1800 '), `a stored window without a reset is not taken for an earlier one (${noReset}); RED: ${noResetRed}`);
  const [up, lost] = await Promise.all([each(CACHES, (c) => side(TOOL, c, 95)), side(toolWith(['Math.max(from, s ? Math.min(now, s.at + 1) : 0)', 'from']), true, 95)]);
  ok(up.every((x) => /^5h 40@-180[03] 7d 95@-180[03] \| passive -180[03] \+1$/.test(x)), 'ahead of the busy one\'s: use only grows in a window, so it was heard after that one; stored a moment later than it, not as new', up);
  ok(/^5h 40@-1803 7d 90@-1803 /.test(lost), `RED (no older than the render before is all that is said): lost (${lost})`);
}

console.log('⑤ the busy conversation on one percent, and what the hub asks the vendor\'s panel');
{
  const busy = async (tool, cache) => {
    const w = world(tool), a = terminal(w, 'busy', { cache }), ages = [], asks = [];
    await a.paint(T - 2 * HOUR);
    for (let k = 0; k < 8; k++) { const at = T - (80 - 10 * k) * MIN; await a.answer(at, { five: 40, week: 60 }); const f = w.read('sub-a.json').fetchedAt; ages.push(Math.round((at - f) / MIN)); asks.push(PA.cliRefreshWhy({ key: 'sub-a', fetchedAt: f, activeBurn: true }, at + 9 * MIN)); }
    return { ages: ages.join(' '), asks: asks.filter(Boolean).join(' ') };
  };
  const [got, red] = await Promise.all([each(CACHES, (c) => busy(TOOL, c)), busy(toolWith(['list.filter((x) => same(x.t, t) && ids.every(', 'list.filter((x) => ids.every(']), true)]);
  ok(got.every((g) => g.ages === '0 0 0 0 0 0 0 0' && g.asks === ''), 'eight answers on one percent, ten minutes apart: each is a fresh reading and the panel is not asked for it', got);
  ok(red.ages === '0 10 20 30 40 50 60 70' && red.asks.includes('stale-active'), `RED (by the percent alone): its age freezes (${red.ages} min) and the hub asks the vendor (${red.asks})`);
  // the idle account: its asks over six hours with an idle terminal repainted every forty minutes, and with none
  const asked = async (painted, tool) => {
    const w = world(tool), a = terminal(w, 'idle', { cache: true }), out = [];
    await a.paint(T - HOUR); await a.answer(T, { five: 20, week: 30 }); let attempt = 0;
    for (let m = 1; m <= 360; m++) {
      const at = T + m * MIN; if (painted && m % 40 === 0) await a.paint(at);
      const f = w.read('sub-a.json').fetchedAt;
      if (PA.decideCliRefresh([{ key: 'sub-a', fetchedAt: f, lastAttemptAt: attempt, activeBurn: false }], at, { idleMaxAgeMs: 45 * MIN }).length) { attempt = at; out.push(m); other(w, { five: 20, week: 30 }, at); }
    }
    return out.join(' ');
  };
  const [withOne, without, release] = await Promise.all([asked(true, TOOL), asked(false, TOOL), asked(true, toolWith(NOW_ALWAYS))]);
  ok(withOne === without && without.split(' ').length === 8 && release === '', `an idle account is asked by the slow rung as any idle one is, its terminal repainted or closed (minutes ${without}); the release never asked for it: each repaint made its file young (${release.split(' ').filter(Boolean).length} asks)`, { withOne, without, release });
}

console.log('⑥ a conversation taken up again');
{
  const again = async (tool, how, { cache = true, busyWeek = 97 } = {}) => {
    const w = world(tool), a = terminal(w, 'conv-a', { cache }), busy = terminal(w, 'busy', { cache });
    await a.paint(T - 6 * HOUR); await busy.paint(T - 6 * HOUR); await a.answer(T - 5 * HOUR, { five: 5, week: 60 }); await busy.answer(T - 20 * MIN, { five: 40, week: busyWeek });
    // the program puts the conversation's saved totals back; it still shows the percents another conversation heard two hours ago, and its own
    // word of the last request is gone. The totals: as they were painted, grown by a request beside it, or by answers it had in another program
    const theirs = { five: 20, week: 71 };
    if (how === 'new') { a.s.week = a.s.five = null; await a.paint(T); }   // a new program: no windows before its first answer
    else { if (how === 'beside') a.beside(); if (how === 'elsewhere') { a.beside(); a.s.own += 7; } a.s.asked = 0; await a.refused(T, theirs); }
    const first = said(w); await a.answer(T + MIN, { five: 41, week: 98 }); return `${first} → ${said(w)}`;
  };
  const HOWS = ['same', 'beside', 'elsewhere', 'new'], got = [...await each(HOWS, (h) => again(TOOL, h)), ...await each(['same', 'beside'], (h) => again(TOOL, h, { cache: false }))];
  ok(got.every((x) => /^5h 40@-120[03] 7d 97@-120[03] \| passive -120[03] → 5h 41@(57|60) 7d 98@(57|60) \| passive (57|60)$/.test(x)), 'its first render states saved totals and another conversation\'s percents: no reading, however the totals stand to the last ones painted; its first answer is stored', got);
  const [red, redHere] = await Promise.all([again(toolWith(ANY_FIGURE), 'same', { cache: false }), again(toolWith(HERE), 'elsewhere')]);
  ok(red.startsWith('5h 20@0 7d 71@0 ') && redHere.startsWith('5h 20@0 7d 71@0 '), `RED (a figure it did not show before is a reading): ${red}; RED (that this program heard no answer of it is not asked): ${redHere}`);
  // the vendor took the week back early, its reset the same instant: the other conversation's old figure is now the higher one
  const [low, lowRed] = await Promise.all([each(HOWS, (h) => again(TOOL, h, { busyWeek: 2 })), again(toolWith(['last.w[id][2] : here ? after(', 'last.w[id][2] : true ? after(']), 'beside', { busyWeek: 2 })]);
  ok(low.every((x) => x.startsWith('5h 40@-1203 7d 2@-1203 ')) && / 7d 71@-1203 /.test(lowRed), `the same over a week the vendor set back to 2 %: no reading; RED (believed because it is higher): ${lowRed}`, low);
  // taken up twice, and gone on in the hub's chat between (no status line there): its totals and token counts are new each time, no answer here
  const chat = async (tool) => {
    const w = world(tool), a = terminal(w, 'conv-a', { cache: true }); await a.paint(T - 6 * HOUR); await a.answer(T - 5 * HOUR, { five: 5, week: 60 }); other(w, { five: 40, week: 97 }, T - 20 * MIN);
    a.s.asked = 0; for (const n of [10, 5]) { a.beside(); a.s.own += 7; await a.refused(T - n * MIN, { five: 20, week: 71 }); } return said(w);
  };
  const [twice, twiceRed] = await each([TOOL, toolWith(['(says ? 5 : 1)', '1'])], (t) => chat(t));
  ok(twice === '5h 40@-1200 7d 97@-1200 | rate-limit-event -1200' && twiceRed.startsWith('5h 20@-300 7d 71@-300 '), `taken up twice, gone on in a chat between: no reading (${twice}); RED (that it once came with the program's word is forgotten): ${twiceRed}`);
  const w = world(), c = terminal(w, 'conv-new', {}); other(w, { five: 40, week: 97 }, T - 20 * MIN); Object.assign(c.s, { five: 20, week: 71 }); await c.paint(T);
  other(w, { five: 40, week: 2 }, T - 20 * MIN); await c.paint(T + MIN); const cleared = said(w); other(w, { five: 40, week: 97 }, T - 20 * MIN); await c.paint(T + 2 * MIN);
  ok(cleared === '5h 40@-1200 7d 2@-1200 | rate-limit-event -1200' && said(w) === '5h 40@-1200 7d 97@-1200 | rate-limit-event -1200', `after /clear (a new conversation, its totals at zero, the percents of the one before): no reading (${said(w)})`);
}

console.log('⑥b a first sight, a conversation begun again, one conversation in two programs');
{
  const sight = async (tool, cache, stored) => { const w = world(tool), a = terminal(w, 'conv-a', { cache }); if (stored) other(w, { five: 40, week: 97 }, T - 5 * MIN); Object.assign(a.s, { api: 5000, usd: 1, own: 7, asked: T - 10 * MIN, five: 30, week: 50 }); await a.paint(T); return said(w); };
  const got = [await sight(TOOL, true), await sight(TOOL, true, true), await sight(TOOL, false)];
  ok(got[0] === '5h 30@-601 7d 50@-601 | passive -601' && got[1].startsWith('5h 40@-300 ') && got[2] === 'none', 'the first sight of a conversation in the middle: heard when the program says it last asked; with no such word it is no reading', got);
  const [noWord, asNew] = await Promise.all([sight(toolWith([': first ? asked || 0 : !last.t', ': first ? 0 : !last.t']), true), sight(toolWith([': first ? asked || 0 : !last.t', ': first ? now : !last.t'], ['before = asked === null ? first : asked < since', 'before = false']), false)]);
  ok(noWord === 'none' && asNew.startsWith('5h 30@0 '), `RED (the word not read): ${noWord}; RED (a first sight is heard now): ${asNew}`);
  // its totals fell (the program counts from nothing again), or a compaction took its token counts away: the figures are not an answer's
  const fell = async (tool, cut) => { const w = world(tool), a = terminal(w, 'conv-a', {}); await a.paint(T - 3 * HOUR); await a.answer(T - 2 * HOUR, { five: 30, week: 80 }); other(w, { five: 40, week: 97 }, T - 5 * MIN); cut(a.s); await a.paint(T); const at = said(w); await a.answer(T + MIN, { five: 42, week: 98 }); return `${at} → ${said(w)}`; };
  const down = (s) => Object.assign(s, { api: 10, usd: 0, own: s.own + 1, week: 81 }), compact = (s) => Object.assign(s, { api: s.api + 900, own: 0, week: 81 });
  const cut = await each([down, compact], (c) => fell(TOOL, c)), cutRed = [await fell(toolWith(['const first = !last || grown < 0;', 'const first = !last;'], ['!first && grown > 0 &&', '!first && grown !== 0 &&']), down), await fell(toolWith(["own !== '' && own !== last.own", 'own !== last.own']), compact)];
  ok(cut.every((x) => x === '5h 40@-300 7d 97@-300 | rate-limit-event -300 → 5h 42@60 7d 98@60 | passive 60') && cutRed.every((x) => x.includes(' 7d 81@0 ')), `the totals fell, or a compaction ended: no reading, and the next answer is; RED each: ${cutRed.join(' // ')}`, cut);
  // wound back to an earlier answer: its token counts come back, the totals have grown by the prompt suggestion, and no request was made
  const wound = async (tool) => { const w = world(tool), a = terminal(w, 'conv-a', { cache: true }); await a.paint(T - 3 * HOUR); await a.answer(T - 2 * HOUR, { five: 40, week: 60 }); other(w, { five: 55, week: 70 }, T - HOUR); a.beside(); a.s.own = 3; await a.paint(T); return said(w); };
  const [back, backRed] = await each([TOOL, toolWith(['Math.max(asked, Math.min(now, known + 1))', '(asked <= known ? now : asked)'])], (t) => wound(t));
  ok(back === '5h 55@-3600 7d 70@-3600 | rate-limit-event -3600' && backRed.startsWith('5h 40@0 '), `a conversation wound back to an earlier answer: no reading (${back}); RED (an answer whose request does not fit is heard now): ${backRed}`);
  const twice = async (tool) => {
    const w = world(tool), one = terminal(w, 'conv-a', {}), two = terminal(w, 'conv-a', {}); await one.paint(T - 3 * HOUR); await one.answer(T - 2 * HOUR, { five: 20, week: 71 });
    Object.assign(two.s, { api: 90000, usd: 9, own: 70 }); await two.paint(T - 100 * MIN); await two.answer(T - 90 * MIN, { five: 30, week: 75 }); other(w, { five: 40, week: 97 }, T - 20 * MIN);
    for (const [x, n] of [[one, 15], [two, 10], [one, 5], [two, 1]]) await x.paint(T - n * MIN); return said(w);
  };
  const [both, bothRed] = await each([TOOL, toolWith(['const HEARD_MAX = 4;', 'const HEARD_MAX = 1;'])], (t) => twice(t));
  ok(both === '5h 40@-1200 7d 97@-1200 | rate-limit-event -1200' && / 7d 75@-60 /.test(bothRed), `one conversation open in two programs, painted in turn: no reading (${both}); RED (one figure remembered): ${bothRed}`);
}

console.log('⑦ the vendor\'s own reset, read at the first answer behind it');
{
  const w = world(), a = terminal(w, 'conv-a', { cache: true }); await a.paint(T - 2 * HOUR); await a.answer(T - HOUR, { five: 90, week: 97 }); const was = w.read('sub-a.json');
  await a.paint(T - MIN); const before = said(w); await a.answer(T, { five: 1, week: 2 });
  ok(before.startsWith('5h 90@-3603 7d 97@') && said(w) === '5h 1@-3 7d 2@-3 | passive -3' && QM.resetsSeen(was, w.read('sub-a.json')).length === 2, `a fall that is real goes through at once, and is read as the reset it is (${before} → ${said(w)})`);
}

report();
