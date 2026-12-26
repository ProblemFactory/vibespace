#!/usr/bin/env node
// test-usage-repaint — row B-168d (lane bl-accounts, 主开发 r18082 / r18088): A STATUS LINE PAINTED AGAIN IS NO NEW READING. The real tool
// (data/bin/vibespace-usage) as a child against a made usage folder, its clock placed by a preload (PLACED_NOW) and every file's time set to
// it: no wait and no real time in any leg. A TERMINAL is the program as its own text has it (Claude Code 2.1.319 / 2.1.335, read, never
// started): an answer moves the totals, its token counts and the percents and is painted; a request beside it moves totals and percents and
// paints nothing; a refused one moves the percents alone; a repaint moves nothing. `cache` = it states when it last asked (2.1.251 and later;
// not before its first answer, and no more once another conversation is taken up in it).
// Every RED is the tool in a copy with the rule its leg names taken out, run through the same scene. Made figures only. No vendor call, no
// agent program.
//   ① a refusal heard now is stored, window by window   ② an idle terminal beside a busy one, and what the release did to the pool on it
//   ③ the reading the throttle held back   ④ a request beside the conversation   ⑤ the busy one on one percent, and the panel's asks
//   ⑥ a conversation taken up again   ⑦ the vendor's own reset   ⑧ window by window over the other roads' stamps   ⑨ clocks that do not fit
//   ⑩ a program that states no totals   ⑪ the account link   ⑫ the memory's file   ⑬ a paired machine's folder   ⑭ what stays as it was
import { scratchDir, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname), TOOL = path.join(REPO, 'data/bin/vibespace-usage'), SRC = fs.readFileSync(TOOL, 'utf8');
const { ok, report } = checker();
const QM = require('../src/quota-model.js'), PA = require('../src/account-pool-auto.js'), UW = require('../src/usage-cache-write.js');
const MIN = 60e3, HOUR = 3600e3, T = Math.floor(Date.now() / MIN) * MIN, S = T / 1000, R5 = S + 2 * 3600, R7 = S + 3 * 86400;
let made = 0;
const folder = () => scratchDir(`repaint-${++made}`), CLOCK = path.join(folder(), 'clock.cjs');   // each its own: a tag answers one folder
fs.writeFileSync(CLOCK, 'const at = Number(process.env.PLACED_NOW); Date.now = () => at;\n');
/** the tool in a copy, one or more of its lines changed */
const toolWith = (...edits) => { const f = path.join(folder(), 'vibespace-usage'); fs.writeFileSync(f, edits.reduce((s, [from, to]) => anchored(s, from, to, 'the statusline tool'), SRC)); return f; };

/** one machine's usage folder and the tool over it */
const world = (tool = TOOL) => {
  const home = folder(), dir = path.join(home, 'usage-cache'), at = (f) => path.join(dir, f), set = (f, ms) => fs.utimesSync(f, ms / 1000, ms / 1000);
  fs.mkdirSync(dir);
  const times = () => new Map(fs.readdirSync(dir).map((n) => [n, fs.statSync(at(n)).mtimeMs]));
  return { dir, line: '',
    names: () => fs.readdirSync(dir).sort(),
    read: (name) => { try { return JSON.parse(fs.readFileSync(at(name), 'utf8')); } catch { return null; } },
    set: (name, ms) => set(at(name), ms),
    write(name, obj, ms) { fs.writeFileSync(at(name), JSON.stringify(obj)); set(at(name), ms); },
    async paint(payload, ms, { key = 'sub-a', link = null } = {}) {
      const was = times(), env = { PATH: process.env.PATH, HOME: home, VIBESPACE_USAGE_CACHE: dir, PLACED_NOW: String(ms), ...(link ? { VIBESPACE_ACCOUNT_LINK: link } : { VIBESPACE_ACCOUNT_KEY: key }) };
      this.line = await new Promise((resolve) => { let out = ''; const ch = spawn(process.execPath, ['-r', CLOCK, tool], { env }); ch.stdout.on('data', (d) => { out += d; }); ch.on('close', () => resolve(out)); ch.stdin.end(JSON.stringify(payload)); });
      for (const [n, m] of times()) if (was.get(n) !== m) set(at(n), ms);
    } };
};
/** a conversation in a terminal; `how` = { cache, totals: false, own: false, key, link, caps } */
const terminal = (w, id, how = {}) => {
  const s = { api: 0, usd: 0, own: 0, asked: 0, five: null, week: null, r5: R5, r7: R7, caps: null, cacheEnd: null };
  const payload = () => ({ session_id: id, version: how.cache ? '2.1.335' : '2.1.200', model: { id: 'claude-made-1', display_name: 'Made 1' },
    ...(how.totals === false ? {} : { cost: { total_cost_usd: s.usd, total_duration_ms: 9, total_api_duration_ms: s.api } }),
    ...(how.own === false ? {} : { context_window: { current_usage: s.own ? { input_tokens: 3, output_tokens: s.own, cache_creation_input_tokens: 0, cache_read_input_tokens: 900 } : null } }),
    ...(s.five === null && s.week === null ? {} : { rate_limits: { ...(s.five === null ? {} : { five_hour: { used_percentage: s.five, resets_at: s.r5 } }), ...(s.week === null ? {} : { seven_day: { used_percentage: s.week, resets_at: s.r7 } }), ...(s.caps || {}) } }),
    ...(how.cache && s.asked ? { prompt_cache: { warm: true, ttl: '1h', expires_at: Math.ceil((s.asked + HOUR) / 1000), ...(s.cacheEnd || {}) } } : {}) });
  const paint = (ms) => w.paint(payload(), ms, how);
  return { s, payload, paint,
    answer: (ms, o = {}) => { Object.assign(s, { api: s.api + 4000, usd: s.usd + 0.1, own: s.own + 7, asked: ms - 2000 }, o); return paint(ms); },
    beside: (o = {}) => { Object.assign(s, { api: s.api + 900, usd: s.usd + 0.01 }, o); },
    refused: (ms, o) => { Object.assign(s, o); return paint(ms); } };
};
/** the chat's road or the vendor's panel: each window with its own stamp */
const other = (w, o, ms, more = {}) => { const b = (u, r, at) => ({ utilization: u / 100, resetsAt: r, status: u >= 100 ? 'limited' : 'allowed', measuredAt: at });
  w.write('sub-a.json', { ...(o.five === undefined ? {} : { fiveHour: b(o.five, o.r5 || R5, o.fiveAt || ms) }), ...(o.week === undefined ? {} : { sevenDay: b(o.week, o.r7 || R7, o.weekAt || ms) }), scopedWeekly: [], fetchedAt: ms, source: 'rate-limit-event', ...more }, ms); };
/** the stored reading in one line: each window's percent and the seconds from T its stamp stands at */
const sec = (ms) => Math.round((ms - T) / 1000);
const said = (w, name = 'sub-a.json') => { const f = w.read(name); if (!f) return 'none'; const b = (x) => (x ? `${Math.round(x.utilization * 100)}@${sec(x.measuredAt ?? x.asOf ?? f.fetchedAt)}` : '-');
  return `5h ${b(f.fiveHour)} 7d ${b(f.sevenDay)}${(f.scopedWeekly || []).map((c) => ` ${c.name} ${b(c)}`).join('')} | ${f.source} ${sec(f.fetchedAt)}`; };
const each = (list, f) => Promise.all(list.map(f)), CACHES = [true, false];

// the lines the REDs take out
const NOW_ALWAYS = ['at: Object.fromEntries(ids.map((id) => [id, e.w[id][2]])), answer };', 'at: Object.fromEntries(ids.map((id) => [id, now])), answer: true };'];   // the release: a render is measured now
const TOTALS_ALONE = ['      if (on !== key || !aheadOf(shown[id], s, now)) return 0;', '      return 0;'];   // no figure without an answer
const ANY_FIGURE = ['on !== key || !aheadOf(shown[id], s, now)', 'on !== key'];   // a figure it did not show before is a reading
const FULL = ['full(id) ? now : ', ''], HERE = ['grown > 0 && here && (own', 'grown > 0 && (own'];
const KEY = ['ear.key === key && ', ''], LINK = ['const on = asks && !before ? key', 'const on = asks ? key'], AT_ONCE = [' && !wall()', ''];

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
  const [next5, next5Red] = [await after5(TOOL), await after5(toolWith([' || (s.u >= 1 && s.reset * 1000 > Date.now())', ' || s.u >= 1']))], had5 = w100(await full100());
  ok(next5.startsWith('5h 100@0 ') && next5Red.startsWith('5h 100@-4 ') && had5, `a full window that has ended holds the next one's refusal back no more (${next5}); RED: ${next5Red}; one stored without a reset is stated anew with it`);
  // behind an answer's paint: a subagent was refused while the answer came; and the first sight of a conversation that stands refused
  const behind = async (tool, seen, cache = true) => { const w = world(tool), c = terminal(w, 'conv-c', { cache }); if (seen) { await c.paint(T - 11 * MIN); await c.answer(T - 10 * MIN, { five: 80, week: 40 }); } else c.s.api = 9000; other(w, { five: 97, week: 41 }, T - 40e3); await c.answer(T, { five: 100, asked: T - MIN }); return said(w); };
  const [under, underRed, dumb] = await Promise.all([each([true, false], (x) => behind(TOOL, x)), each([true, false], (x) => behind(toolWith(FULL), x)), behind(TOOL, false, false)]);
  ok(under.every((x) => x === '5h 100@0 7d 41@-40 | passive 0') && underRed.every((x) => x.startsWith('5h 97@-40 ')) && dumb.startsWith('5h 97@-40 '), `full in the paint of an answer asked before the stored reading, or at a first sight: heard now; RED (dated by the answer's request): ${underRed.join(' // ')}; a first sight without the program's word is no reading (${dumb})`, under);
  const over = { r5: S - 5 * 60 }, ended = await refusal(TOOL, true, { first: over, stored: over, wall: over });
  const endedRed = await refusal(toolWith(['  if (!(reset * 1000 > now)) return false;\n', '']), true, { first: over, stored: over, wall: over });
  ok(ended.startsWith('5h 88@-60 ') && endedRed.startsWith('5h 100@0 '), `a figure ahead in a window that has ended is no refusal (${ended}); RED without that line: ${endedRed}`);
  const [next, lower] = await Promise.all([refusal(TOOL, true, { first: over, stored: over, wall: { r5: R5 } }), refusal(TOOL, true, { stored: { five: 5, r5: R5 + 3 * 3600 } })]);
  ok(next.startsWith('5h 100@0 ') && lower.startsWith('5h 5@-60 '), `the stored window has ended, the refusal stands in the one after it: stored (${next}); the stored one is the LATER window: not touched (${lower})`);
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
  const [up, lost] = await Promise.all([each(CACHES, (c) => side(TOOL, c, 95)), side(toolWith(['Math.max(seen, s ? Math.min(now, s.at + 1) : 0)', 'seen']), true, 95)]);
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
  // the idle account: its asks over six hours with an idle terminal repainted every ten minutes, and with none
  const asked = async (painted) => {
    const w = world(), a = terminal(w, 'idle', { cache: true }), out = [];
    await a.paint(T - HOUR); await a.answer(T, { five: 20, week: 30 }); let attempt = 0;
    for (let m = 1; m <= 360; m++) {
      const at = T + m * MIN; if (painted && m % 20 === 0) await a.paint(at);
      const f = w.read('sub-a.json').fetchedAt;
      if (PA.decideCliRefresh([{ key: 'sub-a', fetchedAt: f, lastAttemptAt: attempt, activeBurn: false }], at, { idleMaxAgeMs: 45 * MIN }).length) { attempt = at; out.push(m); other(w, { five: 20, week: 30 }, at); }
    }
    return out.join(' ');
  };
  const [withOne, without] = await each([true, false], asked);
  ok(withOne === without && without.split(' ').length === 8, `an idle account is asked by the slow rung as it always is, its terminal repainted or closed (minutes ${without})`, { withOne, without });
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
  const [low, lowRed] = await Promise.all([each(HOWS, (h) => again(TOOL, h, { busyWeek: 2 })), again(toolWith(['return here ? Math.max(', 'return true ? Math.max(']), 'beside', { busyWeek: 2 })]);
  ok(low.every((x) => x.startsWith('5h 40@-1203 7d 2@-1203 ')) && / 7d 71@-1203 /.test(lowRed), `the same over a week the vendor set back to 2 %: no reading; RED (believed because it is higher): ${lowRed}`, low);
  const w = world(), c = terminal(w, 'conv-new', {}); other(w, { five: 40, week: 97 }, T - 20 * MIN); Object.assign(c.s, { five: 20, week: 71 }); await c.paint(T);
  other(w, { five: 40, week: 2 }, T - 20 * MIN); await c.paint(T + MIN); const cleared = said(w); other(w, { five: 40, week: 97 }, T - 20 * MIN); await c.paint(T + 2 * MIN);
  ok(cleared === '5h 40@-1200 7d 2@-1200 | rate-limit-event -1200' && said(w) === '5h 40@-1200 7d 97@-1200 | rate-limit-event -1200', `after /clear (a new conversation, its totals at zero, the percents of the one before): no reading (${said(w)})`);
}

console.log('⑥b a first sight, a conversation begun again, one conversation in two programs');
{
  const sight = async (tool, cache, stored) => { const w = world(tool), a = terminal(w, 'conv-a', { cache }); if (stored) other(w, { five: 40, week: 97 }, T - 5 * MIN); Object.assign(a.s, { api: 5000, usd: 1, own: 7, asked: T - 10 * MIN, five: 30, week: 50 }); await a.paint(T); return said(w); };
  const got = [await sight(TOOL, true), await sight(TOOL, true, true), await sight(TOOL, false)];
  ok(got[0] === '5h 30@-601 7d 50@-601 | passive -601' && got[1].startsWith('5h 40@-300 ') && got[2] === 'none', 'the first sight of a conversation in the middle: heard when the program says it last asked; with no such word it is no reading', got);
  const [noWord, asNew] = await Promise.all([sight(toolWith([': first ? asked || 0 :', ': first ? 0 :']), true), sight(toolWith([': first ? asked || 0 :', ': first ? now :'], ['before = asked === null ? first : asked < since', 'before = false']), false)]);
  ok(noWord === 'none' && asNew.startsWith('5h 30@0 '), `RED (the word not read): ${noWord}; RED (a first sight is heard now): ${asNew}`);
  // its totals fell (the program counts from nothing again), or a compaction took its token counts away: the figures are not an answer's
  const fell = async (tool, cut) => { const w = world(tool), a = terminal(w, 'conv-a', {}); await a.paint(T - 3 * HOUR); await a.answer(T - 2 * HOUR, { five: 30, week: 80 }); other(w, { five: 40, week: 97 }, T - 5 * MIN); cut(a.s); await a.paint(T); const at = said(w); await a.answer(T + MIN, { five: 42, week: 98 }); return `${at} → ${said(w)}`; };
  const down = (s) => Object.assign(s, { api: 10, usd: 0, own: s.own + 1, week: 81 }), compact = (s) => Object.assign(s, { api: s.api + 900, own: 0, week: 81 });
  const cut = await each([down, compact], (c) => fell(TOOL, c)), cutRed = [await fell(toolWith(['const first = !last || grown < 0;', 'const first = !last;'], ['!first && grown > 0 &&', '!first && grown !== 0 &&']), down), await fell(toolWith(["own !== '' && own !== last.own", 'own !== last.own']), compact)];
  ok(cut.every((x) => x === '5h 40@-300 7d 97@-300 | rate-limit-event -300 → 5h 42@60 7d 98@60 | passive 60') && cutRed.every((x) => x.includes(' 7d 81@0 ')), `the totals fell, or a compaction ended: no reading, and the next answer is; RED each: ${cutRed.join(' // ')}`, cut);
  // wound back to an earlier answer: its token counts come back, the totals have grown by the prompt suggestion, and no request was made
  const wound = async (tool) => { const w = world(tool), a = terminal(w, 'conv-a', { cache: true }); await a.paint(T - 3 * HOUR); await a.answer(T - 2 * HOUR, { five: 40, week: 60 }); a.beside(); other(w, { five: 55, week: 70 }, T - HOUR); a.s.own = 3; await a.paint(T); return said(w); };
  const [back, backRed] = await each([TOOL, toolWith([' && (asked === null || asked !== last.a)', ''])], (t) => wound(t));
  ok(back === '5h 55@-3600 7d 70@-3600 | rate-limit-event -3600' && backRed.startsWith('5h 40@0 '), `a conversation wound back to an earlier answer: no reading (${back}); RED (that no new request was made is not asked): ${backRed}`);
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

console.log('⑧ window by window, against the stamp each has in the file, whoever wrote it');
{
  const lanes = async (tool) => {
    const w = world(tool), a = terminal(w, 'conv-a', { cache: true }), CAP = { model_scoped: [{ display_name: 'Made', utilization: 33, resets_at: R7 }] };
    await a.paint(T - 2 * HOUR); other(w, { five: 9, week: 50 }, T - 10 * MIN - 5000); await a.answer(T - 10 * MIN, { five: 30, week: 55, caps: CAP });   // held back by the throttle
    other(w, { five: 31, week: 50, weekAt: T - HOUR }, T - MIN, { scopedWeekly: [{ name: 'Made', utilization: 0.2, resetsAt: R7, asOf: T - HOUR }] });
    await a.paint(T); return `${said(w)} ~ ${w.read('sub-a.json').fetchedAt - (T - MIN)} ms`;
  };
  const [got, still, red] = await Promise.all([lanes(TOOL), lanes(toolWith(['Math.min(was + 1, Date.now())', 'was'])), lanes(toolWith(['[b.measuredAt, b.asOf, id.startsWith(\'cap:\') ? o.scopedFetchedAt : 0, o.fetchedAt]', '[o.fetchedAt]']))]);
  const file = got.split(' ~ ')[1];
  ok(got.startsWith('5h 31@-60 7d 55@-603 Made 33@-603 | rate-limit-event -60 ') && file === '1 ms', `newer for the week and the model's cap, older for the five hours: the two are written with their own time, the third stays, and the file's age but for one ms, by which the hub sees that a window moved (${got})`);
  ok(red === '5h 31@-60 7d 50@-3600 Made 20@-3600 | rate-limit-event -60 ~ 0 ms' && still.endsWith(' 0 ms'), `RED (judged by the file's age): neither is (${red}); RED (the file's age as it was): a reader of the file sees no write (${still.split(' ~ ')[1]})`);
  // the file's word «limited» follows the windows it holds: the newer full five hours stand beside a week that is written
  const wall = async (tool, r5 = R5) => {
    const w = world(tool), a = terminal(w, 'conv-a', { cache: true }); await a.paint(T - 2 * HOUR); other(w, { five: 9, week: 50 }, T - 10 * MIN - 5000); await a.answer(T - 10 * MIN, { five: 30, week: 55 });
    other(w, { five: 100, r5, week: 50, weekAt: T - HOUR }, T - MIN); await a.paint(T); return `${said(w).split(' |')[0]} ${w.read('sub-a.json').overallStatus}`;
  };
  const [full, past, fullRed] = await Promise.all([wall(TOOL), wall(TOOL, S - 5 * 60), wall(toolWith(["[five || (!wit.lay && open('fiveHour')), ", '[five, ']))]);
  ok(full === '5h 100@-60 7d 55@-603 limited' && past === '5h 100@-60 7d 55@-603 allowed' && fullRed === '5h 100@-60 7d 55@-603 allowed', `the full window another road wrote keeps the file's word (${full}), an ended one does not (${past}); RED (only what this render wrote is asked): ${fullRed}`);
  // torn bytes: the file is started again, its «whole again» judged from the oldest window that starts it
  const torn = async (tool) => {
    const w = world(tool), a = terminal(w, 'conv-a', { cache: true }); await a.paint(T - 2 * HOUR); other(w, { five: 9, week: 50 }, T - 10 * MIN - 5000); await a.answer(T - 10 * MIN, { five: 30, week: 55 });
    w.write('sub-a.json', null, T - MIN); fs.writeFileSync(path.join(w.dir, 'sub-a.json'), '{"fetchedAt":17'); w.set('sub-a.json', T - MIN); await a.refused(T, { five: 100 });
    const f = w.read('sub-a.json'); return `${said(w)} since ${sec(f.startedAgain.at)}`;
  };
  const [begun, begunRed] = await each([TOOL, toolWith(['{ at: Math.min(...stamps), setAside', '{ at: now, setAside'])], (t) => torn(t));
  ok(begun === '5h 100@0 7d 55@-603 | passive 0 since -603' && begunRed.endsWith(' since 0'), `a file started again after torn bytes (${begun}); RED: ${begunRed}`);
  // a cap alone is newer: the typed plan limit stays as its producer wrote it
  const typed = async (tool) => {
    const w = world(tool), a = terminal(w, 'conv-a', { cache: true }), cap = (u) => ({ model_scoped: [{ display_name: 'Made', utilization: u, resets_at: R7 }] });
    await a.paint(T - 2 * HOUR); await a.answer(T - 10 * MIN, { five: 30, week: 55, caps: cap(33) });
    other(w, { five: 31, week: 56 }, T - 5 * MIN, { scopedWeekly: [{ name: 'Made', utilization: 0.2, resetsAt: R7, asOf: T - HOUR }], limits: [{ limitId: 'plan', scope: 'plan', source: 'on-demand', windows: [] }, { limitId: 'model:made', scope: 'model', name: 'Made' }] });
    await a.paint(T); return `${said(w).split(' |')[0]} · ${w.read('sub-a.json').limits.map((l) => `${l.limitId} ${l.source}`).join(' ')}`;
  };
  const [kept, dropped] = await each([TOOL, toolWith(["(l.limitId === 'plan' && (five || sevenDay))", "l.limitId === 'plan'"])], (t) => typed(t));
  ok(kept === '5h 31@-300 7d 56@-300 Made 33@-603 · plan on-demand' && dropped.endsWith(' · '), `a cap alone written: the plan limit stays its producer's (${kept}); RED (dropped at every write): ${dropped}`);
  // «no 5h limit»: a week written without its five hours, because the stored ones are newer, is no witness that the plan has none
  const lay = async (tool, five) => {
    const w = world(tool), a = terminal(w, 'conv-a', { cache: true }); await a.paint(T - 3 * HOUR);
    for (let k = 0; k < 3; k++) { const at = T - (40 - 10 * k) * MIN, f = w.read('sub-a.json'); other(w, { five: 60, week: 50, weekAt: T - 2 * HOUR, fiveAt: at }, at - 9000, { fiveHourAbsentWitnesses: (f && f.fiveHourAbsentWitnesses) || {} }); await a.answer(at, { five, week: 51 + k }); }
    const f = w.read('sub-a.json'); return `${said(w).split(' |')[0]}${f.fiveHourAbsent ? ' · no 5h limit' : ''}`;
  };
  const LATER = " && !(had && storedWindow(prev, '5h').at > heardAt('7d'))", STANDS = '5h 60@-1200 7d 53@-1203', GONE = '5h - 7d 53@-1203 · no 5h limit';
  const [stand, laid] = await Promise.all([lay(TOOL, 59), lay(toolWith([`absent5h: !win(rl.five_hour) && !!sevenDay${LATER}`, 'absent5h: !fiveHour && !!sevenDay']), 59)]);
  ok(stand === STANDS && laid === GONE, `three such answers: the five-hour window stands (${stand}); RED (left out read as not stated): ${laid}`);
  const [bare, bareRed] = await Promise.all([lay(TOOL, null), lay(toolWith([LATER, '']), null)]);
  ok(bare === STANDS && bareRed === GONE, `three answers that state none, each heard before the five-hour window the file has: it stands (${bare}); RED: ${bareRed}`);
}

console.log('⑨ clocks that do not fit');
{
  const odd = async (tool, cacheEnd) => {
    const w = world(tool), a = terminal(w, 'conv-a', { cache: true }), out = []; await a.paint(T - HOUR);
    for (let k = 0; k < 3; k++) { const at = T + 10 * k * MIN; await a.answer(at, { five: 40, week: 60 + k, cacheEnd: k ? cacheEnd(at) : null }); out.push(sec(w.read('sub-a.json').fetchedAt) - sec(at)); }
    return out.join(' ');
  };
  const short = (at) => ({ expires_at: Math.ceil((at - 2000 + 5 * MIN) / 1000) }), long = (at) => ({ ttl: '5m', expires_at: Math.ceil((at - 2000 + HOUR) / 1000) }), unknown = () => ({ ttl: '1d' });
  const [got, red] = await Promise.all([each([short, long, unknown], (f) => odd(TOOL, f)), odd(toolWith([' && !(answer && (asked <= known || asked < last.m - ASKED_SLACK_MS));', ';']), short)]);
  ok(got.every((x) => x === '-3 0 0'), 'a cache end of another length than it names, before the last answer or ahead of the clock, and a length not known: heard now, by the second rule', got);
  ok(red === '-3 -603 -1203', `RED (its word taken as it stands): the busy conversation's age falls behind (${red} s)`);
  // never earlier than the last one the conversation stated: refused now, then answered with a word that lies between its last answer and that
  const between = async (tool) => {
    const w = world(tool), a = terminal(w, 'conv-a', { cache: true }); await a.paint(T - HOUR); await a.answer(T - 20 * MIN, { five: 80, week: 60 }); await a.refused(T, { five: 100 });
    await a.answer(T + 5 * MIN, { five: 1, week: 61, r5: R5 + 5 * 3600, cacheEnd: { expires_at: Math.ceil((T - 10 * MIN + HOUR) / 1000) } }); return said(w);
  };
  const [mid, midRed] = await each([TOOL, toolWith(['asked <= known || ', ''])], (t) => between(t));
  ok(mid === '5h 1@300 7d 61@300 | passive 300' && midRed.startsWith('5h 100@0 '), `an answer whose word is older than what the conversation stated before it: heard now (${mid}); RED: ${midRed}`);
  const clock = async (tool) => {
    const w = world(tool), a = terminal(w, 'conv-a', { cache: true }); await a.paint(T - HOUR); await a.answer(T, { five: 40, week: 60 });
    other(w, { five: 41, week: 61 }, T - 50 * MIN); await a.paint(T - 40 * MIN); const back = said(w);   // the clock set back forty minutes
    other(w, { five: 41, week: 61 }, T); await a.answer(T - 30 * MIN, { five: 42, week: 62 }); return `${back} → ${said(w)}`;
  };
  const [set, setRed] = await each([TOOL, toolWith(['  for (const x of list) for (const w of Object.values(x.w)) w[2] = past(w[2]);', '  '])], (t) => clock(t));
  ok(set === '5h 41@-3000 7d 61@-3000 | rate-limit-event -3000 → 5h 42@-1800 7d 62@-1800 | passive -1800', `a clock set back: a repaint heard «ahead» of it is no reading, and an answer goes over a stamp that lies ahead (${set})`);
  ok(setRed.startsWith('5h 40@-3 '), `RED (a time ahead of the clock taken as a word): ${setRed}`);
}

console.log('⑩ a program that states no totals: the figure moved, or it is no reading');
{
  const silent = async (tool) => {
    const w = world(tool), a = terminal(w, 'conv-a', { totals: false, own: false }); await a.paint(T - HOUR); await a.answer(T - 50 * MIN, { five: 40, week: 60 }); const one = said(w);
    await a.answer(T - 40 * MIN); await a.answer(T - 2 * MIN); const stood = said(w), why = PA.cliRefreshWhy({ key: 'sub-a', fetchedAt: w.read('sub-a.json').fetchedAt, activeBurn: true }, T); await a.answer(T, { week: 61 }); const up = said(w);
    await a.answer(T + MIN, { five: 1, week: 2 }); return { one, stood, why, up, down: said(w) };
  };
  const { one, stood, why, up, down } = await silent(TOOL), red = (await silent(toolWith([' : !last.t && !t ? now : 0;', ' : 0;']))).down;
  ok(one === '5h 40@-3000 7d 60@-3000 | passive -3000' && stood === one && up === '5h 40@0 7d 61@0 | passive 0' && down === '5h 1@60 7d 2@60 | passive 60', `a moved figure is heard now, up or down, one that stands is not (${one} → ${stood} → ${up} → ${down})`);
  ok(red.startsWith('5h 40@-3000 7d 61@0 '), `RED (believed only where it is ahead): the vendor's reset is never read (${red})`);
  ok(why === 'stale-active', `its cost by name: a busy conversation on one percent grows old in the file and the hub asks the panel for it (${why}) — no version the hub supports is such a program`);
}

console.log('⑪ the account link: a figure is stored on the account it was heard on');
{
  const linkedWorld = (tool, cache) => {
    const w = world(tool), pool = folder(), link = path.join(pool, 'link'), point = (id, ms) => { fs.rmSync(link, { force: true }); fs.mkdirSync(path.join(pool, id), { recursive: true }); fs.symlinkSync(path.join(pool, id), link); fs.lutimesSync(link, ms / 1000, ms / 1000); };
    return { w, point, link, a: terminal(w, 'conv-a', { cache, link }), both: () => `${said(w)} · ${said(w, 'sub-b.json')}` };
  };
  const B5 = { r5: R5 + 4 * 3600, r7: R7 + 90000 }, ON_A = /^5h 30@-360[03] 7d 80@-360[03] \| passive -360[03]$/;
  // moved while idle; `then` = what happens after the last answer on the old account, painted half an hour after the move
  const linked = async (tool, cache, then = () => {}) => {
    const { w, point, a } = linkedWorld(tool, cache); point('sub-a', T - 3 * HOUR); await a.paint(T - 2 * HOUR); await a.answer(T - HOUR, { five: 30, week: 80 }); then(a);
    point('sub-b', T - 30 * MIN); await a.paint(T); const onB = said(w, 'sub-b.json'); await a.answer(T + MIN, { five: 3, week: 9, ...B5 }); return [said(w), onB, said(w, 'sub-b.json')];
  };
  const wall = (a) => Object.assign(a.s, { five: 100 }), beside = (a) => a.beside({ week: 81 });
  const got = await each([[true], [false], [true, wall], [false, wall], [true, beside], [false, beside]], (x) => linked(TOOL, ...x));
  ok(got.every(([onA, onB, then]) => ON_A.test(onA) && onB === 'none' && /^5h 3@(57|60) 7d 9@(57|60) /.test(then)), 'moved to another account while idle, painted half an hour later, a subagent of it refused or answered on the old one in between: nothing of the old account is written on the new one; its first answer there is', got);
  const whose = (await linked(toolWith(['const on = asks && !before ? key', 'const on = true ? key']), true, wall))[1];
  ok(whose.startsWith('5h - 7d 80@0 '), `RED (whose windows they are is not asked): the old account's week stands on the new one (${whose})`);
  // refused by the NEW account before any answer of it: its own week says whose the figures are
  const refusedThere = async (o, tool = TOOL, stored = false, own = 0) => { const { w, point, a } = linkedWorld(tool, true); if (stored) w.write('sub-b.json', { fetchedAt: T - 10 * MIN, source: 'rate-limit-event', sevenDay: { utilization: 0.09, resetsAt: B5.r7, measuredAt: T - 10 * MIN }, scopedWeekly: [] }, T - 10 * MIN); point('sub-a', T - 3 * HOUR); await a.paint(T - 2 * HOUR); await a.answer(T - HOUR, { five: 30, week: 80 }); point('sub-b', T - 30 * MIN); await a.refused(T, { five: 100, week: 9, ...o }); if (own) { w.write('sub-b.json', { fetchedAt: own, source: 'rate-limit-event', fiveHour: { utilization: 0.04, resetsAt: B5.r5, measuredAt: own }, sevenDay: { utilization: 0.09, resetsAt: B5.r7, measuredAt: own }, scopedWeekly: [] }, own); await a.paint(own + MIN); } const b = w.read('sub-b.json') || {}; return `${said(w, 'sub-b.json')} · held ${b.heldFiveHour ? sec(b.heldFiveHour.at) : '-'} · ${ON_A.test(said(w))}`; };
  const [there, sameEnd] = await each([B5, { r7: B5.r7 }], (o) => refusedThere(o));
  ok(there === '5h 100@0 7d 9@0 | passive 0 · held - · true' && sameEnd === '5h - 7d 9@0 | passive 0 · held 0 · true', `refused by the new account before it answered: stored there at once (${there}); where its five hours end with the old account's they are kept apart as ever, dated when heard (${sameEnd})`);
  const [apart, apartRed] = await each([TOOL, toolWith([' && !(held5 && prev && prev.fetchedAt)', ''])], (t) => refusedThere({ r7: B5.r7 }, t, true));
  const HELD_BY = ["Math.max(Number(prev.heldFiveHour && prev.heldFiveHour.at) || 0, (storedWindow(prev, '5h') || { at: 0 }).at)", '(Number(prev.heldFiveHour && prev.heldFiveHour.at) || 0)'];
  const [owned, ownedRed] = await each([TOOL, toolWith(HELD_BY)], (t) => refusedThere({ r7: B5.r7 }, t, true, T + MIN));
  ok(apart === '5h - 7d 9@-600 | rate-limit-event -600 · held 0 · true' && owned === '5h 4@60 7d 9@60 | rate-limit-event 60 · held - · true' && ownedRed.includes(' · held 0 · ') && apartRed.includes(' · held - · '), `the same with its week already stored: the five hours kept apart are said all the same (${apart}), until the member's own are newer (${owned}; RED: ${ownedRed}); RED (only a written window is worth a write): ${apartRed}`);
  // two accounts whose weeks end at the same instant: once it was answered on the new one, a refusal there is that one's
  const twin = async (tool) => { const { w, point, a } = linkedWorld(tool, true); point('sub-a', T - 3 * HOUR); await a.paint(T - 2 * HOUR); await a.answer(T - HOUR, { five: 30, week: 80 }); point('sub-b', T - 30 * MIN); await a.answer(T - 10 * MIN, { five: 3, week: 9, r5: B5.r5 }); await a.refused(T, { five: 100 }); return `${said(w, 'sub-b.json')} · ${ON_A.test(said(w))}`; };
  const [pair, pairRed] = await each([TOOL, toolWith(['heardOn.includes(key) ? key : heardOn.pop()', 'heardOn[0]'])], (t) => twin(t));
  ok(pair === '5h 100@0 7d 9@-603 | passive 0 · true' && pairRed.startsWith('5h 3@-603 '), `two accounts whose weeks end together: refused on the new one after an answer there, it is the new one's (${pair}); RED (the first account that week was heard on): ${pairRed}`);
  // a conversation first seen after the move: the program's own word lies before the link was pointed here
  const late = async (tool) => { const { w, point, a } = linkedWorld(tool, true); point('sub-b', T - 30 * MIN); Object.assign(a.s, { api: 5000, usd: 1, own: 7, asked: T - HOUR, five: 100, week: 80 }); await a.paint(T); return said(w, 'sub-b.json'); };
  const flight = async (tool) => { const { w, point, a } = linkedWorld(tool, true); point('sub-a', T - 3 * HOUR); await a.paint(T - 2 * HOUR); await a.answer(T - HOUR, { five: 30, week: 80 }); point('sub-b', T - 30 * MIN); await a.answer(T - 30 * MIN + 20e3, { week: 81, asked: T - 30 * MIN - 10e3 }); a.beside({ week: 82 }); await a.paint(T); return said(w, 'sub-b.json'); };
  const [air, airRed] = await each([TOOL, toolWith(LINK)], (t) => flight(t));
  ok(air === 'none' && / 7d 8[12]@/.test(airRed), `an answer in flight at the move, and a subagent's behind it: the old account's, nothing on the new one; RED: ${airRed}`);
  // moved away and back within a minute, asked on the other account in between; asked within the second of the move; the link pointed again at the
  // same account behind a first sight; a conversation taken up in a program that shows the old account's full window
  const awayBack = async (tool) => { const { w, point, a } = linkedWorld(tool, true); point('sub-a', T - 3 * HOUR); await a.paint(T - 2 * HOUR); await a.answer(T - 30 * MIN, { five: 30, week: 80 }); point('sub-b', T - 40e3); point('sub-a', T - 10e3); await a.answer(T, { five: 3, week: 9, ...B5, asked: T - 20e3 }); return `${said(w)} · ${said(w, 'sub-b.json')}`; };
  const [round, roundRed] = await each([TOOL, toolWith(LINK)], (t) => awayBack(t));
  ok(round === '5h 30@-1803 7d 80@-1803 | passive -1803 · none' && roundRed.startsWith('5h 3@-21 7d 9@-21 '), `asked on another account, painted after the link came back: it is not this one's (${round}); RED: ${roundRed}`);
  const refusedBack = async (tool) => { const { w, point, a } = linkedWorld(tool, true); point('sub-a', T - 3 * HOUR); await a.paint(T - 2 * HOUR); await a.answer(T - 30 * MIN, { five: 30, week: 80 }); point('sub-b', T - 40e3); point('sub-a', T - 10e3); await a.refused(T, { five: 100, week: 9, ...B5 }); return said(w); };
  const [wrong, wrongRed] = await each([TOOL, toolWith(['(!here || since > last.m)', '!here'])], (t) => refusedBack(t));
  ok(wrong === '5h 30@-1803 7d 80@-1803 | passive -1803' && wrongRed.startsWith('5h 100@0 '), `refused on that other account, painted after the link came back: this one's open week says it is not its own (${wrong}); RED: ${wrongRed}`);
  const cleared = async (tool) => { const { w, point, link, a } = linkedWorld(tool, true); point('sub-a', T - 3 * HOUR); await a.paint(T - 2 * HOUR); await a.answer(T - HOUR, { five: 97, week: 80 }); point('sub-b', T - 30 * MIN); const c = terminal(w, 'conv-new', { cache: true, link }); Object.assign(c.s, { five: 97, week: 80 }); await c.paint(T - 29 * MIN); point('sub-a', T - 10 * MIN); await c.refused(T, { five: 100, r5: B5.r5 }); return `${said(w)} · ${said(w, 'sub-b.json')}`; };
  const [anew, anewRed] = await each([TOOL, toolWith(['before = asked === null ? first : asked < since', 'before = asked !== null && asked < since'])], (t) => cleared(t));
  ok(anew === '5h 100@0 7d 80@-3603 | passive 0 · none' && anewRed.startsWith('5h 97@-3603 '), `/clear after a move, back on the first account and refused there: stored (${anew}); RED (what it showed at its first sight taken for the link's account): ${anewRed}`);
  const second = async () => { const { w, point, a } = linkedWorld(TOOL, true); point('sub-a', T - 3 * HOUR); await a.paint(T - 2 * HOUR); await a.answer(T - HOUR, { five: 30, week: 80 }); point('sub-b', T - 10 * MIN + 600); await a.answer(T - 10 * MIN + 2000, { five: 3, week: 9, ...B5, asked: T - 10 * MIN + 900 }); const at = said(w, 'sub-b.json'); await a.refused(T, { five: 100 }); return `${at} · ${said(w, 'sub-b.json')} · ${ON_A.test(said(w))}`; };
  const again = async () => { const { w, point, a } = linkedWorld(TOOL, true); point('sub-a', T - 5 * MIN); Object.assign(a.s, { api: 5000, usd: 1, own: 7, asked: T - 10 * MIN, five: 97, week: 80 }); await a.paint(T - 2 * MIN); const at = said(w); await a.refused(T, { five: 100 }); return `${at} · ${said(w)}`; };
  const [sec1, relinked] = await Promise.all([second(), again()]);
  ok(sec1 === 'none · 5h 100@0 7d 9@0 | passive 0 · true' && relinked === 'none · 5h 100@0 7d 80@0 | passive 0', `an answer whose account is not known names none, and keeps no refusal behind it out (${sec1} // ${relinked})`);
  const takenUp = async (tool) => { const { w, point, a } = linkedWorld(tool, true); point('sub-b', T - 5 * HOUR); await a.paint(T - 4 * HOUR); await a.answer(T - 3 * HOUR, { five: 3, week: 9, r5: R5 - HOUR, r7: S + 90000 }); a.s.asked = 0; await a.refused(T, { five: 100, week: 80, r5: B5.r5, r7: R7 }); return said(w, 'sub-b.json'); };
  const [taken, takenRed] = await each([TOOL, toolWith(['asks || alien() ? ', 'asks ? '])], (t) => takenUp(t));
  ok(taken === '5h 3@-10803 7d 9@-10803 | passive -10803' && takenRed.startsWith('5h 100@0 '), `a conversation taken up where another account's full window is shown: the open week of this one says it is not its own (${taken}); RED: ${takenRed}`);
  const [before, beforeRed] = await each([TOOL, toolWith(LINK)], (t) => late(t));
  ok(before === 'none' && beforeRed.startsWith('5h 100@0 7d 80@-3601 '), `first seen after the move, heard before it: no reading of the new account; RED (the moment the link was pointed here is not asked): ${beforeRed}`);
  // an answer on the same percent painted five seconds after the move: the shadow keeps it the old account's; painted again when the shadow is over
  const shadow = async (tool, cache) => { const { w, point, a } = linkedWorld(tool, cache); point('sub-a', T - 3 * HOUR); await a.paint(T - 2 * HOUR); await a.answer(T - HOUR, { five: 30, week: 80 }); point('sub-b', T - 20 * MIN); await a.answer(T - 20 * MIN + 5000); await a.paint(T); return said(w, 'sub-b.json'); };
  const dark = await each(CACHES, (c) => shadow(TOOL, c)), [noKey, noHear] = await each([KEY, ["          hear(p, st.key, () => storedOf(st.key));\n", '']], (e) => shadow(toolWith(e), true));
  ok(dark.every((x) => x === 'none') && [noKey, noHear].every((x) => x.includes(' 7d 80@-1198 ')), `heard on the old account just after the move, painted again twenty minutes later: nothing on the new one; RED (the account it was heard on not asked): ${noKey}; RED (not remembered while in the shadow): ${noHear}`, dark);
}

console.log('⑫ the memory\'s file');
{
  const w = world(), a = terminal(w, 'conv-a', { cache: true }); await a.paint(T - HOUR); await a.answer(T, { five: 20, week: 30 });
  ok(w.names().join(' ') === '.heard-conv-a __models__.json sub-a.json', `a conversation with no account link keeps it too, with no slot state and no name the hub reads (${w.names().join(' ')})`);
  for (let k = 0; k < 230; k++) w.write(`.heard-old-${k}`, { seen: 1, list: [] }, T - (k < 215 ? 7 * HOUR + k * 1000 : HOUR));
  await terminal(w, 'conv-b', {}).paint(T + MIN); const left = w.names().filter((n) => n.startsWith('.heard-'));
  ok(left.length === 201 && left.includes('.heard-old-0') && !left.includes('.heard-old-214') && left.includes('.heard-old-229') && left.includes('.heard-conv-a'), `bounded as the slot states are: over two hundred the oldest go, none younger than a five-hour window (${left.length} left)`);
  // a memory of another shape, or torn: read as far as it is one, and the next answer is a reading
  const odd = async (tool, bytes) => { const w = world(tool), a = terminal(w, 'conv-a', {}); fs.writeFileSync(path.join(w.dir, '.heard-conv-a'), bytes); await a.answer(T, { five: 20, week: 30 }); await a.answer(T + MIN, { five: 21, week: 30 }); return said(w); };
  const SHAPES = ['{"seen":"x","list":[{"w":{"5h":"x"},"t":[1,1]},null,7,{"t":[1,1]}]}', '{"list":{}}', '[]', '{"seen":1,"li'], healed = await each(SHAPES, (b) => odd(TOOL, b));
  const oddRed = await odd(toolWith(['.filter((x) => x && x.w && Object.values(x.w).every(Array.isArray) && (x.t === null || Array.isArray(x.t)))', '']), SHAPES[0]);
  ok(healed.every((x) => x === '5h 21@60 7d 30@60 | passive 60') && oddRed === 'none', `a memory of another shape, or torn bytes, heals at the next answer; RED (taken as it is): no reading ever again (${oddRed})`, healed);
  const k = world(), key = terminal(k, 'conv-key', {}); await key.paint(T); const one = JSON.stringify(k.read('.heard-conv-key')); await key.answer(T + MIN); await key.answer(T + HOUR);
  ok(JSON.stringify(k.read('.heard-conv-key')) === one && k.read('sub-a.json') === null, 'a conversation billed by an API key (no windows, ever): its file is written once, not at each paint');
}

console.log('⑬ a paired machine\'s folder: the same tool there, and the hub takes the strictly newer file');
{
  const routes = fs.readFileSync(path.join(REPO, 'src/usage-routes.js'), 'utf8');
  const far = async (tool) => {
    const w = world(tool), hub = folder(), a = terminal(w, 'idle', { cache: true, key: '__global__' }), busy = terminal(w, 'busy', { cache: true, key: '__global__' }), out = [];
    const harvest = () => { const j = w.read('__global__.json'), prev = UW.readCacheObject(hub, 'host-h1'); if (prev?.fetchedAt && prev.fetchedAt >= j.fetchedAt) { out.push('kept'); return; } const m = { ...(prev || {}), ...j, source: 'remote-statusline' }; delete m.limits; UW.writeCacheObject({ cacheDir: hub, key: 'host-h1', obj: m, measuredAt: j.fetchedAt, source: 'remote-statusline', backend: 'claude' }); out.push(Math.round(UW.readCacheObject(hub, 'host-h1').sevenDay.utilization * 100)); };
    await a.paint(T - 3 * HOUR); await busy.paint(T - 3 * HOUR); await a.answer(T - 2 * HOUR, { five: 20, week: 71 }); harvest(); await busy.answer(T - HOUR, { five: 40, week: 97 }); harvest(); await a.paint(T); harvest(); return out.join(' ');
  };
  const [got, red] = await each([TOOL, toolWith(NOW_ALWAYS)], (t) => far(t));
  ok(got === '71 97 kept' && red === '71 97 71' && routes.includes('if (prev?.fetchedAt && prev.fetchedAt >= j.fetchedAt) continue;'), `the repaint there never reaches the hub's row (${got}); RED (the release's): ${red}`);
}

console.log('⑭ what the tool does beside the reading stays');
{
  const w = world(), pool = folder(), link = path.join(pool, 'link'); fs.mkdirSync(path.join(pool, 'sub-a')); fs.symlinkSync(path.join(pool, 'sub-a'), link); fs.lutimesSync(link, (T - 9 * HOUR) / 1000, (T - 9 * HOUR) / 1000);
  const a = terminal(w, 'conv-a', { cache: true, link }); await a.paint(T - 2 * HOUR); await a.answer(T - HOUR, { five: 30, week: 80 }); const line = w.line, slot = w.read('.slot-conv-a');
  other(w, { five: 35, week: 85 }, T - 30 * MIN); a.s.five = null; await a.paint(T - 20 * MIN); const ended = said(w); a.s.five = 30; await a.paint(T); const now = w.read('.slot-conv-a');   // first painted at the end of its five-hour window, which the program then no longer states
  ok(said(w).startsWith('5h 35@-1800 7d 85@-1800 ') && ended === said(w) && w.line === line && line.includes('80') && now.key === 'sub-a' && now.fp === slot.fp && now.at === T && JSON.stringify(now.fh) === JSON.stringify(slot.fh) && slot.fh.owners.length === 1, `a repaint that is no reading prints the same line and keeps the slot state: the member, the five-hour memory, the last sight (${line.trim().slice(0, 80)})`, { slot, now });
}
report();
