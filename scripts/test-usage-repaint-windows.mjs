#!/usr/bin/env node
// test-usage-repaint-windows — row B-168d (lane bl-accounts, 主开发 r18082 / r18088 / r18160), beside test-usage-repaint: WHAT STANDS BETWEEN A
// READING AND THE FILE. The same real tool as a child on a placed clock, the same terminals (scripts/lib/usage-terminal.mjs); every RED is the
// tool in a copy with the rule its leg names taken out, run through the same scene. Made figures only. No vendor call, no agent program.
//   ① window by window over the other roads' stamps, «no 5h limit»   ② clocks that do not fit   ③ a program that states no totals, or no word of
//   its cache   ④ the account link   ⑤ the memory's file   ⑥ a paired machine's folder   ⑦ what stays as it was
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { MIN, HOUR, T, S, R5, R7, TOOL, folder, toolWith, world, terminal, other, sec, said, each, CACHES, NOW_ALWAYS } from './lib/usage-terminal.mjs';

const require = createRequire(import.meta.url), { ok, report } = checker();
const PA = require('../src/account-pool-auto.js');
const KEY = ['ear.key === key && ', ''], LINK = ['const on = asks && !before ? key', 'const on = asks ? key'],   // the lines more than one RED takes out
  NOBODY = ["key: (here && on) || heardOn.length || Object.values(w).some((x) => x[2]) ? on : stated() ? key : '', m:", 'key: on, m:'];

console.log('① window by window, against the stamp each has in the file, whoever wrote it');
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
    other(w, { five: 31, week: 56 }, T - 5 * MIN, { scopedWeekly: [{ name: 'Made', utilization: 0.2, resetsAt: R7 }], scopedFetchedAt: T - HOUR, limits: [{ limitId: 'plan', scope: 'plan', source: 'on-demand', windows: [] }, { limitId: 'model:made', scope: 'model', name: 'Made' }] });
    await a.paint(T); return `${said(w).split(' |')[0]} · ${w.read('sub-a.json').limits.map((l) => `${l.limitId} ${l.source}`).join(' ')}`;
  };
  const [kept, dropped, young] = await each([TOOL, toolWith(["(l.limitId === 'plan' && (five || sevenDay))", "l.limitId === 'plan'"]), toolWith(["id.startsWith('cap:') ? o.scopedFetchedAt : 0, ", ''])], (t) => typed(t));
  ok(kept === '5h 31@-300 7d 56@-300 Made 33@-603 · plan on-demand' && dropped.endsWith(' · ') && young.includes(' Made 20@-300 '), `a cap alone written, over one dated by the caps' stamp of the file: the plan limit stays its producer's (${kept}); RED (dropped at every write): ${dropped}; RED (the caps' stamp not read): ${young}`);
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
  // the second moved answer of a conversation that states no five hours lays «no 5h limit»; `how`: held back by the throttle and stored by a later
  // paint; the same, but the answer did state its five hours, which end before that paint; painted behind a percent no answer brought
  const seeded = (n) => ({ fiveHourAbsentWitnesses: { 'sl:conv-a': { n, lastSig: `7d:50@${R7}`, at: T - 2 * HOUR } } });
  const word = async (tool, how) => {
    const w = world(tool), a = terminal(w, 'conv-a', { cache: true }), beside = how === 'beside'; await a.paint(T - 3 * HOUR); if (beside) await a.answer(T - 20 * MIN, { week: 50 });
    other(w, { five: 60, week: 50, fiveAt: T - 2 * HOUR }, T - (beside ? 15 * MIN : 10 * MIN + 5000), seeded(1));
    if (beside) { a.beside({ week: 51 }); await a.paint(T - 12 * MIN); } await a.answer(T - 10 * MIN, { week: 51, ...(how === 'ended' ? { five: 61, r5: S - 580 } : {}) });
    if (!beside) { a.s.five = null; await a.paint(T - 9 * MIN); } const f = w.read('sub-a.json'); return `${said(w).split(' |')[0]}${f.fiveHourAbsent ? ' · no 5h limit' : ''}`;
  };
  // two logins on one machine, no link: the first one's answer comes when the second one's reading is stored
  const login = async (tool) => {
    const w = world(tool), a = terminal(w, 'conv-a', { cache: true }); await a.paint(T - 11 * MIN); await a.answer(T - 10 * MIN, { five: 20, week: 79 });
    other(w, { five: 5, r5: R5 + 2 * 3600, week: 9, r7: S + 86400 }, T - 20e3); await a.answer(T, { week: 80, asked: T - MIN }); return said(w);
  };
  const [second, secondRed] = await each([TOOL, toolWith(['reset > s.reset && (refused || s.reset * 1000 <= now)', 'reset > s.reset'])], (t) => login(t));
  ok(second === '5h 5@-20 7d 9@-20 | rate-limit-event -20' && secondRed.startsWith('5h 5@-20 7d 80@-20 '), `a week that ends later, beside a stored one still open, is another login's and not ahead of it (${second}); RED (a later end is enough): ${secondRed}`);
  const NONE = '5h - 7d 51@-603 · no 5h limit', THERE = '5h 60@-7200 7d 51@-603';
  const [late, lateRed, ended, endedRed, side, sideRed] = await Promise.all([word(TOOL, 'held'), word(toolWith(['answer: !!e.ans && ', 'answer: fresh && !!e.ans && ']), 'held'), word(TOOL, 'ended'), word(toolWith([' && Object.keys(e.w).length === ids.length }', ' }']), 'ended'), word(TOOL, 'beside'), word(toolWith([' && (ear.answer || win(rl.five_hour))', '']), 'beside')]);
  ok(late === NONE && lateRed === THERE, `«no 5h limit» by an answer the eight seconds held back: counted at the paint that stores it (${late}); RED (an answer at its first paint alone): ${lateRed}`);
  ok(ended === THERE && endedRed === NONE, `an answer that stated its five hours, painted again when they had ended: no witness (${ended}); RED (what it stated is not asked): ${endedRed}`);
  ok(side === NONE && sideRed === THERE, `a subagent's percent painted before the answer does not take its place (${side}); RED: ${sideRed}`);
  // «no 5h limit» laid after an answer was heard: that answer's five hours, stored by a later paint, do not take it away
  const gone = async (tool) => {
    const w = world(tool), a = terminal(w, 'conv-a', { cache: true }); await a.paint(T - 3 * HOUR); other(w, { five: 9, week: 50 }, T - 10 * MIN - 5000); await a.answer(T - 10 * MIN, { five: 30, week: 55 });
    other(w, { week: 50, weekAt: T - HOUR }, T - MIN, { fiveHourAbsent: T - MIN, ...seeded(0) }); await a.paint(T); const f = w.read('sub-a.json'); return `${said(w).split(' |')[0]}${f.fiveHourAbsent ? ' · no 5h limit' : ''}`;
  };
  const [none, noneRed] = await each([TOOL, toolWith(["return id === '5h' && Number(o.fiveHourAbsent) > 0 ? { u: -1, reset: 0, at: Number(o.fiveHourAbsent) } : null;", 'return null;'])], (t) => gone(t));
  ok(none === '5h - 7d 55@-603 · no 5h limit' && noneRed === '5h 30@-603 7d 55@-603', `«no 5h limit» laid after that answer was heard: it stays (${none}); RED (its own time not read): ${noneRed}`);
}

console.log('② clocks that do not fit');
{
  const odd = async (tool, cacheEnd) => {
    const w = world(tool), a = terminal(w, 'conv-a', { cache: true }), out = []; await a.paint(T - HOUR);
    for (let k = 0; k < 3; k++) { const at = T + 10 * k * MIN; await a.answer(at, { five: 40, week: 60 + k, cacheEnd: k ? cacheEnd(at) : null }); out.push(sec(w.read('sub-a.json').fetchedAt) - sec(at)); }
    return out.join(' ');
  };
  const short = (at) => ({ expires_at: Math.ceil((at - 2000 + 5 * MIN) / 1000) }), long = (at) => ({ ttl: '5m', expires_at: Math.ceil((at - 2000 + HOUR) / 1000) }), unknown = () => ({ ttl: '1d' });
  const off = () => ({ ttl: '5m', expires_at: null }), five = (at) => ({ ttl: '5m', expires_at: Math.ceil((at - 2000 + 5 * MIN) / 1000) });
  const [got, red, fits, fitsRed] = await Promise.all([each([short, long, unknown, off], (f) => odd(TOOL, f)), odd(toolWith([' || asked < last.m - ASKED_SLACK_MS ? now', ' ? now']), short), odd(TOOL, five), odd(toolWith(["'5m': 300000", "'5m': 3600000"]), five)]);
  ok(got.every((x) => x === '-3 0 0'), 'a cache end of another length than it names, before the last answer or ahead of the clock, a length not known, and none stated (the cache switched off): heard now, by the second rule', got);
  ok(red === '-3 -603 -1203', `RED (its word taken as it stands): the busy conversation's age falls behind (${red} s)`);
  ok(fits === '-3 -3 -3' && fitsRed === '-3 0 0', `a cache of five minutes that fits: heard when it was asked (${fits}); RED (its length taken for an hour): ${fitsRed}`);
  // the percent was painted before its answer ended (the totals still the old ones), another conversation read more since, and the week's own
  // stamp is old: the answer's paint says neither «now» nor less than the conversation already stated
  const early = async (tool) => {
    const w = world(tool), a = terminal(w, 'conv-a', { cache: true }); await a.paint(T - HOUR); await a.answer(T - 20 * MIN, { five: 50, week: 50 }); await a.refused(T - 9 * MIN, { five: 60 });
    other(w, { five: 64, week: 50, weekAt: T - 20 * MIN }, T - 4 * MIN); await a.answer(T, { asked: T - 10 * MIN }); return said(w);
  };
  const KNOWN = 'Math.max(asked, Math.min(now, known + 1))', [mid, midNow, midRed] = await each([TOOL, toolWith([KNOWN, '(asked <= known ? now : asked)']), toolWith([KNOWN, 'asked'])], (t) => early(t));
  ok(mid === '5h 64@-240 7d 50@-540 | rate-limit-event -240' && midNow.startsWith('5h 60@0 ') && midRed.startsWith('5h 64@-240 7d 50@-601 '), `an answer asked before what the conversation stated last: a moment after that (${mid}); RED (heard now): ${midNow}; RED (dated by its request): ${midRed}`);
  // the first sight of a conversation while its answer is on the way: what was read since is newer than that answer
  const inFlight = async (tool) => {
    const w = world(tool), a = terminal(w, 'conv-a', { cache: true }); Object.assign(a.s, { api: 5000, usd: 1, own: 7, asked: T - 30 * MIN, five: 30, week: 50 }); await a.paint(T - 10 * MIN);
    other(w, { five: 45, week: 60 }, T - 5 * MIN); await a.answer(T, { five: 41, week: 55, asked: T - 12 * MIN }); return said(w);
  };
  // the answer in front was painted late (a question stood open), when the next one was asked already
  const queued = async (tool) => {
    const w = world(tool), a = terminal(w, 'conv-a', { cache: true }); await a.paint(T - HOUR); await a.answer(T - 10 * MIN, { five: 38, week: 50, asked: T - 25 * MIN });
    other(w, { five: 45, week: 60 }, T - 5 * MIN); await a.answer(T, { five: 41, week: 55, asked: T - 12 * MIN }); return said(w);
  };
  const PAINTED = toolWith(['m: answer || first ? at : last.m,', 'm: answer || first ? now : last.m,']), [sight, sightRed] = await each([TOOL, PAINTED], (t) => inFlight(t)), [queue, queueRed] = await each([TOOL, PAINTED], (t) => queued(t));
  ok(sight === '5h 45@-300 7d 60@-300 | rate-limit-event -300' && sightRed.startsWith('5h 41@0 '), `an answer on its way at the conversation's first sight: dated by its request (${sight}); RED (that sight taken for the answer in front of it, so its time does not fit): ${sightRed}`);
  ok(queue === '5h 45@-300 7d 60@-300 | rate-limit-event -300' && queueRed.startsWith('5h 41@0 '), `an answer asked before the one in front of it was painted: dated by its request (${queue}); RED (that paint taken for when the one in front was heard): ${queueRed}`);
  const clock = async (tool) => {
    const w = world(tool), a = terminal(w, 'conv-a', { cache: true }); await a.paint(T - HOUR); await a.answer(T, { five: 40, week: 60 });
    other(w, { five: 41, week: 61 }, T - 50 * MIN); await a.paint(T - 40 * MIN); const back = said(w);   // the clock set back forty minutes
    other(w, { five: 41, week: 61 }, T); await a.answer(T - 30 * MIN, { five: 42, week: 62 }); return `${back} → ${said(w)}`;
  };
  const [set, setRed] = await each([TOOL, toolWith(['  for (const x of list) for (const w of Object.values(x.w)) w[2] = past(w[2]);', '  '])], (t) => clock(t));
  ok(set === '5h 41@-3000 7d 61@-3000 | rate-limit-event -3000 → 5h 42@-1800 7d 62@-1800 | passive -1800', `a clock set back: a repaint heard «ahead» of it is no reading, and an answer goes over a stamp that lies ahead (${set})`);
  ok(setRed.startsWith('5h 40@-3 '), `RED (a time ahead of the clock taken as a word): ${setRed}`);
}

console.log('③ a program that states no totals: the figure moved, or it is no reading; one that states no word of its cache');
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
  // a later build that no longer says whether it heard an answer of the conversation: its totals are believed from the second answer on
  const mute = async (tool) => { const w = world(tool), a = terminal(w, 'conv-a', { cache: 'mute' }); await a.paint(T - HOUR); await a.answer(T - 20 * MIN, { five: 20, week: 30 }); const one = said(w); await a.answer(T - 10 * MIN, { five: 21 }); const two = said(w); await a.paint(T); return `${one} → ${two} · again: ${said(w) === two}`; };
  const [heard, deaf] = await each([TOOL, toolWith(['(here || mute > (says ? 5 : 1))', 'here'])], (t) => mute(t));
  ok(heard === 'none → 5h 21@-600 7d 30@-600 | passive -600 · again: true' && deaf.startsWith('none → none '), `a build of 2.1.251 or later that states no \`prompt_cache\` after its answers: read from the second on (${heard}); RED: that terminal feeds the account nothing (${deaf})`);
}

console.log('④ the account link: a figure is stored on the account it was heard on');
{
  const linkedWorld = (tool, cache) => {
    const w = world(tool), pool = folder(), link = path.join(pool, 'link'), point = (id, ms) => { fs.rmSync(link, { force: true }); fs.mkdirSync(path.join(pool, id), { recursive: true }); fs.symlinkSync(path.join(pool, id), link); fs.lutimesSync(link, ms / 1000, ms / 1000); };
    return { w, point, link, a: terminal(w, 'conv-a', { cache, link }), both: () => `${said(w)} · ${said(w, 'sub-b.json')}` };
  };
  const B5 = { r5: S + 4.5 * 3600, r7: R7 + 90000 }, ON_A = /^5h 30@-360[03] 7d 80@-360[03] \| passive -360[03]$/;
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
  const refusedThere = async (o, tool = TOOL, stored = 0, own = 0) => { const { w, point, a } = linkedWorld(tool, true); if (stored) w.write('sub-b.json', { fetchedAt: stored, source: 'rate-limit-event', sevenDay: { utilization: 0.09, resetsAt: B5.r7, measuredAt: stored }, scopedWeekly: [], corroborated: { by: 'made' } }, stored); point('sub-a', T - 3 * HOUR); await a.paint(T - 2 * HOUR); await a.answer(T - HOUR, { five: 30, week: 80 }); point('sub-b', T - 30 * MIN); await a.refused(T, { five: 100, week: 9, ...o }); if (own) { w.write('sub-b.json', { fetchedAt: own, source: 'rate-limit-event', fiveHour: { utilization: 0.04, resetsAt: B5.r5, measuredAt: own }, sevenDay: { utilization: 0.09, resetsAt: B5.r7, measuredAt: own }, scopedWeekly: [] }, own); await a.paint(own + MIN); } const b = w.read('sub-b.json') || {}; return `${said(w, 'sub-b.json')} · held ${b.heldFiveHour ? sec(b.heldFiveHour.at) : '-'} · ${ON_A.test(said(w))}${b.corroborated ? ' · its word kept' : ''}`; };
  const [there, sameEnd] = await each([B5, { r7: B5.r7 }], (o) => refusedThere(o));
  ok(there === '5h 100@0 7d 9@0 | passive 0 · held - · true' && sameEnd === '5h - 7d 9@0 | passive 0 · held 0 · true', `refused by the new account before it answered: stored there at once (${there}); where its five hours end with the old account's they are kept apart as ever, dated when heard (${sameEnd})`);
  const [apart, apartRed, wordless] = await each([TOOL, toolWith([' && !(held5 && prev && prev.fetchedAt)', '']), toolWith(['if (stamps.length) delete out.corroborated;', 'delete out.corroborated;'])], (t) => refusedThere({ r7: B5.r7 }, t, T - 10 * MIN));
  const [soon, soonRed] = await each([TOOL, toolWith(['return w[0] >= 1 && newer(id)', "return w[0] >= 1 && !(id === '5h' && fhVerdict && fhVerdict.held) && newer(id)"])], (t) => refusedThere({ r7: B5.r7 }, t, T - 4000));
  const HELD_BY = ["Math.max(Number(prev.heldFiveHour && prev.heldFiveHour.at) || 0, (storedWindow(prev, '5h') || { at: 0 }).at)", '(Number(prev.heldFiveHour && prev.heldFiveHour.at) || 0)'];
  const [owned, ownedRed] = await each([TOOL, toolWith(HELD_BY)], (t) => refusedThere({ r7: B5.r7 }, t, T - 10 * MIN, T + MIN));
  ok(apart === '5h - 7d 9@-600 | rate-limit-event -600 · held 0 · true · its word kept' && wordless === apart.replace(' · its word kept', '') && soon === '5h - 7d 9@-4 | rate-limit-event -4 · held 0 · true · its word kept' && soonRed.includes(' · held - · ') && owned === '5h 4@60 7d 9@60 | rate-limit-event 60 · held - · true' && ownedRed.includes(' · held 0 · ') && apartRed.includes(' · held - · '), `the same with its week already stored: the five hours kept apart are said all the same (${apart}), until the member's own are newer (${owned}; RED: ${ownedRed}); RED (only a written window is worth a write): ${apartRed}; the other road's word on its reading stays, for no window was written; and a full one is said at once, past the eight seconds (${soon}; RED: ${soonRed})`);
  // two accounts whose weeks end at the same instant: once it was answered on the new one, a refusal there is that one's
  const twin = async (tool) => { const { w, point, a } = linkedWorld(tool, true); point('sub-a', T - 3 * HOUR); await a.paint(T - 2 * HOUR); await a.answer(T - HOUR, { five: 30, week: 80 }); point('sub-b', T - 30 * MIN); await a.answer(T - 10 * MIN, { five: 3, week: 9, r5: B5.r5 }); await a.refused(T, { five: 100 }); return `${said(w, 'sub-b.json')} · ${ON_A.test(said(w))}`; };
  const [pair, pairRed] = await each([TOOL, toolWith(['heardOn.includes(key) || itsOwn() ? key : heardOn.at(-1)', 'heardOn[0]'])], (t) => twin(t));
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
  const refusedBack = async (tool) => { const { w, point, a } = linkedWorld(tool, true); point('sub-a', T - 3 * HOUR); await a.paint(T - 2 * HOUR); await a.answer(T - 30 * MIN, { five: 30, week: 80, r5: S - 60 }); point('sub-b', T - 40e3); point('sub-a', T - 10e3); await a.refused(T, { five: 100, week: 9, ...B5 }); return said(w); };
  const [wrong, wrongRed] = await each([TOOL, toolWith(['(!here || since > last.m)', '!here'])], (t) => refusedBack(t));
  ok(wrong === '5h 30@-1803 7d 80@-1803 | passive -1803' && wrongRed.startsWith('5h 100@0 '), `refused on that other account, painted after the link came back: this one's open week says it is not its own (${wrong}); RED: ${wrongRed}`);
  const cleared = async (tool) => { const { w, point, link, a } = linkedWorld(tool, true); point('sub-a', T - 3 * HOUR); await a.paint(T - 2 * HOUR); await a.answer(T - HOUR, { five: 30, week: 97 }); point('sub-b', T - 30 * MIN); const c = terminal(w, 'conv-new', { cache: true, link }); Object.assign(c.s, { five: 30, week: 97 }); await c.paint(T - 29 * MIN); point('sub-a', T - 10 * MIN); await c.refused(T, { week: 100 }); return `${said(w)} · ${said(w, 'sub-b.json')}`; };
  const [anew, anewRed] = await each([TOOL, toolWith(['before = asked === null ? first : asked < since', 'before = asked !== null && asked < since'], NOBODY)], (t) => cleared(t));
  ok(anew === '5h 30@-3603 7d 100@0 | passive 0 · none' && anewRed.startsWith('5h 30@-3603 7d 97@-3603 '), `/clear after a move, back on the first account and refused at its week there: stored (${anew}); RED (what it showed at its first sight taken for the link's account): ${anewRed}`);
  // B-d67f, the same with the FIVE hours: whose window it is, is learnt from where it was heard, or where the account's own reading states it.
  // /clear after a move, then back on the first account and refused there (`bare` = its file holds a week alone; `repaint` = painted once more in
  // the shadow of the move back; `beside` = a percent no answer brought, painted before it; `known` = the other account's reading states its own week)
  const held = (w, f) => { const h = (w.read(f) || {}).heldFiveHour; return `${said(w, f)} · held ${h ? sec(h.at) : '-'}`; };
  const cleared5 = async (tool, { bare = false, repaint = false, beside = false, cache = true, known = false } = {}) => { const { w, point, link, a } = linkedWorld(tool, cache); point('sub-a', T - 3 * HOUR); await a.paint(T - 2 * HOUR); await a.answer(T - HOUR, { five: 30, week: 20 }); if (bare) other(w, { week: 20 }, T - 40 * MIN); if (known) w.write('sub-b.json', { fetchedAt: T - 2 * HOUR, source: 'rate-limit-event', sevenDay: { utilization: 0.09, resetsAt: B5.r7, measuredAt: T - 2 * HOUR }, scopedWeekly: [] }, T - 2 * HOUR); point('sub-b', T - 30 * MIN); const c = terminal(w, 'conv-new', { cache, link }); Object.assign(c.s, { five: 30, week: 20 }); await c.paint(T - 29 * MIN); if (beside) { c.beside({ five: 31 }); await c.paint(T - 28 * MIN); } point('sub-a', T - 5 * MIN); if (repaint) await c.paint(T - 4 * MIN); await c.refused(T, { five: 100 }); return `${held(w, 'sub-a.json')} · ${said(w, 'sub-b.json')}`; };
  // no /clear: another account's window painted after the link came back, then an answer on that other one; an answer in flight at the move, the
  // first of a new window, then back and refused in it
  const strayed = async (tool, cache = true) => { const { w, point, a } = linkedWorld(tool, cache); point('sub-a', T - 3 * HOUR); await a.paint(T - 2 * HOUR); await a.answer(T - 50 * MIN, { five: 30, week: 80 }); point('sub-b', T - 21 * MIN); point('sub-a', T - 20 * MIN - 10e3); await a.refused(T - 20 * MIN, { five: 100, week: 9, ...B5 }); point('sub-b', T - 5 * MIN); await a.answer(T, { week: 10 }); return held(w, 'sub-b.json'); };
  const flown = async (tool, near = false, told = false) => { const { w, point, a } = linkedWorld(tool, true); point('sub-a', T - 3 * HOUR); await a.paint(T - 2 * HOUR); await a.answer(T - 50 * MIN, { five: 30, week: 80, r5: S - 300 }); if (told) w.write('sub-b.json', { fetchedAt: T - 12 * MIN, source: 'rate-limit-event', fiveHour: { utilization: 0.01, resetsAt: B5.r5, measuredAt: T - 12 * MIN }, sevenDay: { utilization: 0.7, resetsAt: R7, measuredAt: T - 12 * MIN }, scopedWeekly: [] }, T - 12 * MIN); point('sub-b', T - 10 * MIN); await a.answer(T - 10 * MIN + 5000, { five: 2, week: 81, r5: B5.r5, asked: T - 10 * MIN - 10e3 }); if (told) return held(w, 'sub-b.json'); if (near) { await a.answer(T, { five: 3, week: 9, r5: B5.r5 - 600, r7: B5.r7 }); return held(w, 'sub-b.json'); } point('sub-a', T - 5 * MIN); await a.refused(T, { five: 100 }); return `${held(w, 'sub-a.json')} · ${said(w, 'sub-b.json')}`; };
  const TAUGHT = toolWith(['const whose = ear.key || ', 'const whose = key || ']), SHADED = toolWith(['placeFiveHour(fh, rl, st.key, null, was)', 'placeFiveHour(fh, rl, st.key, null, { key: st.key })']), NAMED = toolWith(NOBODY), UNSTATED = toolWith(['on : stated() ? key', 'on : false ? key']), DUMB = toolWith([" || (ear.unsaid ? key : '')", " || ''"]), WEEKLESS = toolWith(['asked === null && !otherWeek()', 'asked === null']), ANYONE = ['if (whose === key) ', 'if (whose) '];
  const FULL = '5h 100@0 7d 20@-3603 | passive 0 · held - · none', BARE = '5h 100@0 7d 20@-2400 | passive 0 · held - · none', KEPT = '5h - 7d 20@-2400 | rate-limit-event -2400 · held 0 · none', KNOWN = '5h - 7d 9@-7200 | rate-limit-event -7200';
  const [five, old5, fiveRed] = await Promise.all([each([{}, { bare: true, repaint: true }, { bare: true, beside: true }, { cache: false, known: true }], (o) => cleared5(TOOL, o)), cleared5(WEEKLESS, { cache: false, known: true }), Promise.all([cleared5(TAUGHT), cleared5(SHADED, { bare: true, repaint: true }), cleared5(NAMED, { bare: true, beside: true })])]);
  ok(five[0] === FULL && five[1] === BARE && five[2] === BARE && five[3] === `5h 100@0 7d 20@-3600 | passive 0 · held - · ${KNOWN}`, '/clear after a move, back on the first account and refused at its five hours there: stored; also painted just after the link came back, with a percent no answer brought in between, and in a program that does not say whose its figures are, where the other account has another week open', five);
  ok(fiveRed[0] === '5h 30@-3603 7d 20@-3603 | passive -3603 · held 0 · none' && fiveRed[1] === KEPT && fiveRed[2] === KEPT.replace('held 0', 'held -') && old5 === `5h 30@-3600 7d 20@-3600 | passive -3600 · held 0 · ${KNOWN}`, `RED (every paint teaches whose window it is; the one in the shadow does; a percent nobody heard names an account; that open week is not asked): the refusal is kept apart as the other account's, or is nobody's, and the row stays where it was (${fiveRed.join(' // ')} // ${old5})`);
  const [gone, mute] = await Promise.all([Promise.all([strayed(TOOL), flown(TOOL), strayed(TAUGHT), flown(TAUGHT)]), Promise.all([strayed(TOOL, false), strayed(WEEKLESS, false)])]);
  ok(gone[0] === '5h 100@0 7d 10@-3 | passive 0 · held -' && gone[1] === '5h 100@0 7d 81@-611 | passive 0 · held - · none' && gone[2] === '5h - 7d 10@-3 | passive -3 · held 0' && gone[3] === '5h 30@-3003 7d 81@-611 | passive -611 · held 0 · none', `another account's window painted here is not this one's when it is stated on its own; nor is a new one whose first answer was in flight at the move; RED: each kept apart (${gone[2]} // ${gone[3]})`, gone);
  ok(mute[0] === '5h 100@0 7d 10@0 | passive 0 · held -' && mute[1] === '5h - 7d 10@0 | passive 0 · held 0', `the first of these in a program that does not say: the open week here says it is not this one's (${mute[0]}); RED (not asked): ${mute[1]}`);
  // the new account's own five hours may end close to the old one's: what the /clear showed is not learnt as anybody's, so they are not held for it
  const close = async (tool) => { const { w, point, link, a } = linkedWorld(tool, true); point('sub-a', T - 3 * HOUR); await a.paint(T - 2 * HOUR); await a.answer(T - HOUR, { five: 30, week: 20 }); point('sub-b', T - 30 * MIN); const c = terminal(w, 'conv-new', { cache: true, link }); Object.assign(c.s, { five: 30, week: 20 }); await c.paint(T - 29 * MIN); await c.answer(T, { five: 3, week: 9, r5: R5 + 1200, r7: B5.r7 }); return held(w, 'sub-b.json'); };
  const [air5, air5Red] = await each([TOOL, toolWith(ANYONE)], (t) => flown(t, true));
  ok(air5 === '5h 3@-3 7d 9@-3 | passive -3 · held -' && air5Red === '5h - 7d 9@-3 | passive -3 · held -3', `the same behind an answer in flight at the move that opened a window of the old account: written (${air5}); RED (another account's name is learnt from where its window was heard): ${air5Red}`);
  const [beside5, beside5Red] = await each([TOOL, toolWith(["ear.key || (ear.unsaid ? key : '')", "ear.key || 'sub-a'"], ANYONE)], (t) => close(t));
  ok(beside5 === '5h 3@-3 7d 9@-3 | passive -3 · held -' && beside5Red === '5h - 7d 9@-3 | passive -3 · held -3', `/clear after a move, then an answer of the new account whose five hours end twenty minutes from the old one's: written (${beside5}); RED (that paint names the old account): ${beside5Red}`);
  // no move before the /clear: the account's own reading states the window; after a move an answer, or a refusal painted three seconds behind it, that
  // still states it is the old account's
  const stayed = async (tool, { refused = null, cache = true, bare = false, idle = false } = {}) => { const { w, point, link, a } = linkedWorld(tool, cache); point('sub-a', T - 3 * HOUR); await a.paint(T - 2 * HOUR); await a.answer(T - HOUR, { five: 30, week: 20 }); if (bare) other(w, { week: 20 }, T - 40 * MIN); const c = terminal(w, 'conv-new', { cache, link }); Object.assign(c.s, { five: idle ? null : 30, week: 20 }); await c.paint(T - 29 * MIN); point('sub-b', refused ? T - 3000 : T - 20 * MIN); await (refused ? c.refused(T, refused) : c.answer(T, { five: 31 })); return held(w, 'sub-b.json'); };
  const HOURS5 = { refused: { five: 100 } }, WEEK = { refused: { week: 100 } }, OLD = { cache: false, bare: true };
  const [stay, none] = await Promise.all([Promise.all([stayed(TOOL), stayed(TOOL, HOURS5), stayed(UNSTATED), stayed(UNSTATED, HOURS5), stayed(TOOL, WEEK), stayed(UNSTATED, WEEK)]), Promise.all([stayed(TOOL, OLD), stayed(DUMB, OLD)])]);
  const [[elder, elderRed], [rest, restRed]] = await Promise.all([each([TOOL, toolWith(['(here && on) || heardOn', 'here || heardOn'])], (t) => stayed(t, { ...WEEK, cache: false })), each([TOOL, toolWith(["!!(shown['5h'] || shown['7d'])", "!!shown['5h']"])], (t) => stayed(t, { ...WEEK, idle: true }))]);
  ok(stay[0] === '5h - 7d 20@-3 | passive -3 · held -3' && stay[1] === 'none · held -' && stay[2] === '5h 31@-3 7d 20@-3 | passive -3 · held -' && stay[3] === '5h 100@0 7d - | passive 0 · held -' && stay[4] === 'none · held -' && stay[5] === '5h - 7d 100@0 | passive 0 · held -', `/clear with no move before it: the window it shows is known as this account's, and is not the next one's, a refusal at the week neither (${stay[0]} // ${stay[1]} // ${stay[4]}); RED (the stored reading is not asked): written there as its own (${stay[2]} // ${stay[3]} // ${stay[5]})`, stay);
  ok(elder === 'none · held -' && elderRed === '5h - 7d 100@0 | passive 0 · held 0' && rest === 'none · held -' && restRed === '5h - 7d 100@0 | passive 0 · held -', `the week's refusal again: in a program that does not say (${elder}; RED, its own reading not asked there: ${elderRed}), and with no five hours shown, between two of them (${rest}; RED, the week alone names nobody: ${restRed})`);
  // two accounts whose weeks end together: refused by the new one before it answered, where its own reading states those five hours
  const twins = async (tool) => { const { w, point, link, a } = linkedWorld(tool, true); point('sub-a', T - 3 * HOUR); await a.paint(T - 2 * HOUR); await a.answer(T - HOUR, { five: 30, week: 20 }); w.write('sub-b.json', { fetchedAt: T - 40 * MIN, source: 'rate-limit-event', fiveHour: { utilization: 0.97, resetsAt: B5.r5, measuredAt: T - 40 * MIN }, sevenDay: { utilization: 0.09, resetsAt: R7, measuredAt: T - 40 * MIN }, scopedWeekly: [] }, T - 40 * MIN); const c = terminal(w, 'conv-new', { cache: true, link }); Object.assign(c.s, { five: 30, week: 20 }); await c.paint(T - 35 * MIN); point('sub-b', T - 30 * MIN); await c.refused(T, { five: 100, week: 9, r5: B5.r5 }); return held(w, 'sub-b.json'); };
  const [both, bothRed] = await each([TOOL, toolWith(['heardOn.includes(key) || itsOwn() ? key', 'heardOn.includes(key) ? key'])], (t) => twins(t));
  ok(both === '5h 100@0 7d 9@-2400 | passive 0 · held -' && bothRed === '5h 97@-2400 7d 9@-2400 | rate-limit-event -2400 · held -', `/clear on one of two accounts whose weeks end together, then refused by the other, whose reading states those five hours: stored there (${both}); RED (the week alone names the account before): ${bothRed}`);
  // but the old account's week refused stays its own beside such a reading: where that one was once written wrongly with the old one's windows, and
  // (`idle`) where no five hours are shown and the weeks end together
  const lent = async (tool, idle = false) => { const { w, point, a } = linkedWorld(tool, true), at = T - 40 * MIN; point('sub-a', T - 3 * HOUR); await a.paint(T - 2 * HOUR); await a.answer(T - HOUR, { five: 30, week: 80 }); w.write('sub-b.json', { fetchedAt: at, source: 'rate-limit-event', ...(idle ? {} : { fiveHour: { utilization: 0.3, resetsAt: R5, measuredAt: at } }), sevenDay: { utilization: 0.09, resetsAt: R7, measuredAt: at }, scopedWeekly: [] }, at); point('sub-b', T - 30 * MIN); if (idle) a.s.five = null; await a.refused(T, { week: 100 }); return held(w, 'sub-b.json'); };
  const [lentGot, lentRed] = await Promise.all([Promise.all([lent(TOOL), lent(TOOL, true)]), Promise.all([lent(toolWith(["!list.some((x) => x.key && x.w['5h'] && x.w['5h'][1] === shown['5h'][1]) && stated()", 'stated()'])), lent(toolWith(["!!shown['5h'] && !list.some((x) => x.key && ", "!list.some((x) => x.key && shown['5h'] && "]), true)])]);
  ok(lentGot[0] === '5h 30@-2400 7d 9@-2400 | rate-limit-event -2400 · held -' && lentGot[1] === '5h - 7d 9@-2400 | rate-limit-event -2400 · held -' && lentRed[0] === '5h 30@-2400 7d 100@0 | passive 0 · held -' && lentRed[1] === '5h - 7d 100@0 | passive 0 · held -', `the old account's week refused behind a move stays its own, whatever that reading states of a window heard there, or of the week alone (${lentGot.join(' // ')}); RED (the first not asked; the second): ${lentRed.join(' // ')}`);
  const [inAir, inAirRed] = await each([TOOL, toolWith(["!asks && !!shown['5h']", "!!shown['5h']"])], (t) => flown(t, false, true));
  ok(inAir === '5h 1@-720 7d 70@-720 | rate-limit-event -720 · held -' && inAirRed === '5h 2@-611 7d 81@-611 | passive -611 · held -', `nor is an answer in flight at the move the new account's, where its reading states that window (${inAir}); RED (an answer's figure asked too): ${inAirRed}`);
  // the same with more percents than the memory holds painted behind the move, none of them heard: each keeps the account's name
  const crowd = async (tool) => { const { w, point, link, a } = linkedWorld(tool, true); point('sub-a', T - 3 * HOUR); await a.paint(T - 2 * HOUR); await a.answer(T - HOUR, { five: 30, week: 20 }); const c = terminal(w, 'conv-new', { cache: true, link }); Object.assign(c.s, { five: 30, week: 20 }); await c.paint(T - 29 * MIN); point('sub-b', T - 25 * MIN); for (let k = 1; k < 5; k++) { c.beside({ week: 20 + k }); await c.paint(T - (20 - k) * MIN); } await c.refused(T, { week: 100 }); return held(w, 'sub-b.json'); };
  const [many, manyRed] = await each([TOOL, toolWith(['(here && on) || heardOn.length || ', '(here && on) || '])], (t) => crowd(t));
  ok(many === 'none · held -' && manyRed === '5h - 7d 100@0 | passive 0 · held -', `four more percents behind the move, then the old account's week refused: nothing on the new one (${many}); RED (a figure's name is not handed on): ${manyRed}`);
  ok(none[0] === '5h - 7d 20@0 | passive 0 · held 0' && none[1] === '5h 31@0 7d 20@0 | passive 0 · held -', `the same where no reading states it, in a program that does not say: taken for the account's it is painted on (${none[0]}); RED (not learnt): ${none[1]}`);
  const second = async () => { const { w, point, a } = linkedWorld(TOOL, true); point('sub-a', T - 3 * HOUR); await a.paint(T - 2 * HOUR); await a.answer(T - HOUR, { five: 30, week: 80 }); point('sub-b', T - 10 * MIN + 600); await a.answer(T - 10 * MIN + 2000, { five: 3, week: 9, ...B5, asked: T - 10 * MIN + 900 }); const at = said(w, 'sub-b.json'); await a.refused(T, { five: 100 }); return `${at} · ${said(w, 'sub-b.json')} · ${ON_A.test(said(w))}`; };
  const again = async () => { const { w, point, a } = linkedWorld(TOOL, true); point('sub-a', T - 5 * MIN); Object.assign(a.s, { api: 5000, usd: 1, own: 7, asked: T - 10 * MIN, five: 97, week: 80 }); await a.paint(T - 2 * MIN); const at = said(w); await a.refused(T, { five: 100 }); return `${at} · ${said(w)}`; };
  const [sec1, relinked] = await Promise.all([second(), again()]);
  ok(sec1 === 'none · 5h 100@0 7d 9@0 | passive 0 · true' && relinked === 'none · 5h 100@0 7d 80@0 | passive 0', `an answer whose account is not known names none, and keeps no refusal behind it out (${sec1} // ${relinked})`);
  const takenUp = async (tool) => { const { w, point, a } = linkedWorld(tool, true); point('sub-b', T - 5 * HOUR); await a.paint(T - 4 * HOUR); await a.answer(T - 3 * HOUR, { five: 3, week: 9, r5: S - 3600, r7: S + 90000 }); a.s.asked = 0; await a.refused(T, { five: 100, week: 80, r5: B5.r5, r7: R7 }); return said(w, 'sub-b.json'); };
  const [taken, takenRed] = await each([TOOL, toolWith(['asks || alien() ? ', 'asks ? '])], (t) => takenUp(t));
  ok(taken === '5h 3@-10803 7d 9@-10803 | passive -10803' && takenRed.startsWith('5h 100@0 '), `a conversation taken up where another account's full window is shown: the open week of this one says it is not its own (${taken}); RED: ${takenRed}`);
  const [before, beforeRed] = await each([TOOL, toolWith(LINK)], (t) => late(t));
  ok(before === 'none' && beforeRed.startsWith('5h 100@0 7d 80@-3601 '), `first seen after the move, heard before it: no reading of the new account; RED (the moment the link was pointed here is not asked): ${beforeRed}`);
  // an answer on the same percent painted five seconds after the move: the shadow keeps it the old account's; painted again when the shadow is over
  const shadow = async (tool, cache) => { const { w, point, a } = linkedWorld(tool, cache); point('sub-a', T - 3 * HOUR); await a.paint(T - 2 * HOUR); await a.answer(T - HOUR, { five: 30, week: 80 }); point('sub-b', T - 20 * MIN); await a.answer(T - 20 * MIN + 5000); await a.paint(T); return said(w, 'sub-b.json'); };
  const dark = await each(CACHES, (c) => shadow(TOOL, c)), [noKey, noHear] = await each([KEY, ['const was = hear(p, st.key, () => storedOf(st.key));', 'const was = {};']], (e) => shadow(toolWith(e), true));
  ok(dark.every((x) => x === 'none') && [noKey, noHear].every((x) => x.includes(' 7d 80@-1198 ')), `heard on the old account just after the move, painted again twenty minutes later: nothing on the new one; RED (the account it was heard on not asked): ${noKey}; RED (not remembered while in the shadow): ${noHear}`, dark);
}

console.log('⑤ the memory\'s file');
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
  ok(healed.every((x) => x === '5h 21@60 7d 30@60 | passive 60') && oddRed === 'none', `a memory of another shape, or torn bytes, heals at the next answer; RED (taken as it is, the tool throws): no reading ever again (${oddRed})`, healed);
  const k = world(), key = terminal(k, 'conv-key', {}); await key.paint(T); const one = JSON.stringify(k.read('.heard-conv-key')); await key.answer(T + MIN); await key.answer(T + HOUR);
  ok(JSON.stringify(k.read('.heard-conv-key')) === one && k.read('sub-a.json') === null, 'a conversation billed by an API key (no windows, ever): its file is written once, not at each paint');
}

console.log('⑥ a paired machine\'s folder: the same tool writes there');
{
  // what the tool leaves in that machine's file. How the hub takes the file, by its real route: test-usage-probe-log §5 ④k
  const far = async (tool) => {
    const w = world(tool), a = terminal(w, 'idle', { cache: true, key: '__global__' }), busy = terminal(w, 'busy', { cache: true, key: '__global__' }), out = [], at = () => { const f = w.read('__global__.json'); out.push(`${Math.round(f.sevenDay.utilization * 100)}@${sec(f.fetchedAt)}`); };
    await a.paint(T - 3 * HOUR); await busy.paint(T - 3 * HOUR); await a.answer(T - 2 * HOUR, { five: 20, week: 71 }); at(); await busy.answer(T - HOUR, { five: 40, week: 97 }); at(); await a.paint(T); at(); return out.join(' ');
  };
  const [got, red] = await each([TOOL, toolWith(NOW_ALWAYS)], (t) => far(t));
  ok(got === '71@-7203 97@-3603 97@-3603' && red === '71@-7200 97@-3600 71@0', `a repaint there moves neither the week nor the file's age, so the hub, which takes a strictly newer file alone, takes nothing (${got}); RED (the release's): ${red}`);
}

console.log('⑦ what the tool does beside the reading stays');
{
  const w = world(), pool = folder(), link = path.join(pool, 'link'); fs.mkdirSync(path.join(pool, 'sub-a')); fs.symlinkSync(path.join(pool, 'sub-a'), link); fs.lutimesSync(link, (T - 9 * HOUR) / 1000, (T - 9 * HOUR) / 1000);
  const a = terminal(w, 'conv-a', { cache: true, link }); await a.paint(T - 2 * HOUR); await a.answer(T - HOUR, { five: 30, week: 80 }); const line = w.line, slot = w.read('.slot-conv-a');
  other(w, { five: 35, week: 85 }, T - 30 * MIN); a.s.five = null; await a.paint(T - 20 * MIN); const ended = said(w); a.s.five = 30; await a.paint(T); const now = w.read('.slot-conv-a');   // first painted at the end of its five-hour window, which the program then no longer states
  ok(said(w).startsWith('5h 35@-1800 7d 85@-1800 ') && ended === said(w) && w.line === line && line.includes('80') && now.key === 'sub-a' && now.fp === slot.fp && now.at === T && JSON.stringify(now.fh) === JSON.stringify(slot.fh) && slot.fh.owners.length === 1, `a repaint that is no reading prints the same line and keeps the slot state: the member, the five-hour memory, the last sight (${line.trim().slice(0, 80)})`, { slot, now });
}
report();
