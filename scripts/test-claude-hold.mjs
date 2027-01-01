#!/usr/bin/env node
// ON HOLD, CLAUDE'S HALF: what the program begins by itself waits (src/program-hold.js, data/bin/chat-wrapper.js). FAST: the pure rules, and the REAL wrapper over a stand-in program that begins turns by itself
// (scripts/fixtures/claude-self-starts-cli.cjs: its head says which of its rules are recorded, declared or inferred; no real program, no network). Each scene waits for facts; what must not come is judged behind a word of the
// scene's own that lies in the same pipe. A red copy a rule: that one line cut or changed, everything else as it is.
//   ① the rules alone: the frame, the hour, another hour, the hub's word about another hold, the notebook of timers, a goal that is too long
//   ② the turn that runs is never cut · a turn that a timer begins is, on its first line, and its words are kept · one whose request had left is told as paid · a loop, a schedule, a helper's end, another agent's message
//   ③ a goal: met at the one end that its turn comes to, set aside, cleared, given back once, and never before the person's words · a Stop hook of the person's own is left alone · whose word about it is the newer
//   ④ the queue: what is ours waits, the person's rows go and end the hold; a press goes and does not
//   ⑤ the hour ends the cutting and no more · the side file has it all, for a hub that starts again · a wrapper that is started on hold · one without the rules' file says so and hands nothing on
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored, scratch } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { REAL, ownTurns } from './lib/claude-own-turns.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url), S = JSON.stringify;
const { ok, report } = checker({ whole: true }), M = mutantCopies('claude-hold', REPO);
const PH = require('../src/program-hold.js');
const WRAPPER = 'data/bin/chat-wrapper.js', RULES = 'src/program-hold.js', read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), SRC = read(WRAPPER), LAW = read(RULES);
const dir = scratch('claude-hold'); fs.mkdirSync(dir, { recursive: true });
const { scene } = ownTurns(dir), LOOP = 'look at the build again', GOAL = 'every test is green';
const same = (a, b) => S(a) === S(b);

console.log('① the rules alone');
{
  const bad = [null, 'no json', {}, { on: true, id: '' }, { on: true, id: 'h', until: 'soon' }, { on: true, id: 'h' }, { on: 'yes', id: 'h', until: null }];
  ok(bad.every((b) => PH.holdOf(b) === null) && !!PH.holdOf({ on: true, id: 'h', until: null }) && !!PH.holdOf('{"on":false,"id":"h"}'), 'a frame that is not whole is no hold: an hour that is no number is not guessed at');
  /** one hold with a clock of the scene's own */
  const world = (Law = PH) => {
    const w = { t: 1000, said: [], file: undefined, rings: [], over: [] };
    w.h = Law.createHold({ say: (f) => w.said.push(f), keep: (f) => { w.file = f && JSON.parse(S(f)); }, over: (by) => w.over.push(by), now: () => w.t, later: (fn, ms) => { const r = { fn, at: w.t + ms, ms }; w.rings.push(r); return r; }, never: (r) => { w.rings = w.rings.filter((x) => x !== r); } });
    w.to = (t) => { w.t = t; for (const r of w.rings.filter((x) => x.at <= t)) { w.rings = w.rings.filter((x) => x !== r); r.fn(); } };
    return w;
  };
  const far = (Law) => { const w = world(Law), until = 1000 + 40 * 86400000; w.h.begin({ id: 'h', until }, 'hub'); const longest = Math.max(...w.rings.map((r) => r.ms)); w.to(1000 + 2 ** 31 - 1); const midway = w.h.stands(); w.to(until); return { fits: longest < 2 ** 31, midway, end: w.said.at(-1).by, stands: w.h.stands(), waits: w.h.waits() }; };
  ok(same(far(), { fits: true, midway: true, end: 'clock', stands: false, waits: true }), 'an hour forty days away is waited for in steps a clock can take; then it ends by its own clock, and what is ours still waits for the hub\'s word', far());
  const FAR = M.load(RULES, anchored(LAW, 'Math.min(left, FAR_MS)', 'left', 'one wait'), 'one-wait'); ok(!far(FAR).fits, 'RED one wait for the whole time: longer than a clock takes, it would ring at once', far(FAR));
  const w = world(); w.h.begin({ id: 'a', until: 900 }, 'hub'); ok(!w.h.stands() && w.said.at(-1).on === false && w.said.at(-1).by === 'clock', 'an hour that is over already ends it at once, and that is told', w.said);
  const next = (Law) => { const n = world(Law); n.h.begin({ id: 'a', until: null }, 'hub'); n.h.cut('timer', [{ how: 'once', text: LOOP }]); n.h.paid(); n.h.begin({ id: 'b', until: 5000 }, 'hub'); const l = n.said.at(-1); return { id: l.id, timer: l.cut.timer, paid: l.paid, kept: l.kept.length, other: n.h.lift('a'), stands: n.h.stands(), rings: n.rings.length }; };
  ok(same(next(), { id: 'b', timer: 1, paid: 1, kept: 1, other: false, stands: true, rings: 1 }), 'another hour takes the place of the first and loses nothing of what was counted; the hub\'s late word about the first ends nothing', next());
  const FRESH = M.load(RULES, anchored(LAW, 'h = had ? { ...had, id, until } : ', 'h = ', 'counted anew'), 'fresh'); ok(next(FRESH).kept === 0, 'RED each hold counted anew: the first one\'s words are gone, and nobody was told of them');
  const ANY = M.load(RULES, anchored(LAW, '      if (h && h.id !== id) return false;\n', '', 'any word'), 'any-word'); ok(next(ANY).stands === false, 'RED any word that lifts: a late one ends the hold that stands');
  const a = world(); a.h.lift('gone'); ok(a.said.length === 1 && a.said[0].on === false && a.said[0].id === 'gone', 'a hold that is over already is answered all the same, so the hub waits for nobody', a.said);
  const long = world(); long.h.begin({ id: 'a', until: null }, 'hub'); const g = 'g'.repeat(PH.GOAL_MAX + 1), did = [long.h.aside(g), long.h.aside(g)], kept = long.said.filter((x) => x.goal && x.goal.state === 'kept');
  ok(same(did, [false, false]) && kept.length === 1 && long.h.goal() === null, `a goal of more than ${PH.GOAL_MAX} letters is not set aside, and that is said once`, kept);
  const many = world(); many.h.begin({ id: 'a', until: null }, 'hub'); for (let i = 0; i < PH.KEPT_MAX + 3; i++) many.h.cut('timer', [{ how: 'once', text: `no. ${i}` }]);
  ok(many.file.kept.length === PH.KEPT_MAX && many.file.more === 3 && many.file.cut.timer === PH.KEPT_MAX + 3, 'the list of words has an end, and says how many are missing from it', { kept: many.file.kept.length, more: many.file.more });
  const both = { how: 'one of these', text: '', among: [{ how: 'schedule', text: 'daily' }, { how: 'schedule', text: 'hourly' }] }, often = (Law = PH) => { const o = world(Law); o.h.begin({ id: 'a', until: null }, 'hub'); for (let i = 0; i < PH.KEPT_MAX + 3; i++) o.h.cut('timer', [both]); o.h.cut('timer', [{ how: 'loop', text: LOOP }]); return { rows: o.file.kept.map((k) => k.times), more: o.file.more || 0 }; }, TWICE = M.load(RULES, anchored(LAW, 't.among ? h.kept.find(', 'false ? h.kept.find(', 'a row each time'), 'a-row-each-time');
  ok(same(often(), { rows: [PH.KEPT_MAX + 3, 1], more: 0 }) && often(TWICE).more > 0, 'one of two schedules fires again and again: written down once, and what comes behind it has its room; RED a row each time', [often(), often(TWICE)]);

  const use = (T, name, input, result, more = {}) => { const id = 't' + Math.abs(S([name, input]).length * 31 + T.n++); T.see({ type: 'assistant', message: { content: [{ type: 'tool_use', id, name, input }] } }); T.see({ type: 'user', tool_use_result: result, message: { content: [{ type: 'tool_result', tool_use_id: id, content: more.text || 'done', is_error: !!more.bad }] } }); };
  const book = () => Object.assign(PH.createTimers(), { n: 0 }), fires = (T, source, at) => T.fired({ type: 'command_lifecycle', state: 'started', wakeup_source: source, ...(at ? { scheduled_for: at } : {}) });
  const T = book(); use(T, 'CronCreate', { prompt: 'one', recurring: false }, { id: 'aaaa' }); use(T, 'CronCreate', { prompt: 'refused', recurring: false }, {}, { bad: true });
  const f1 = fires(T, 'schedule_wakeup'), f2 = fires(T, 'schedule_wakeup'); ok(same(f1, { how: 'once', text: 'one' }) && f2.text === '', 'a one-shot brings its words once; one whose call was refused was never set', { f1, f2 });
  use(T, 'CronCreate', { prompt: 'daily' }, { id: 'bbbb' }); use(T, 'CronCreate', { prompt: 'hourly' }, null, { text: 'Scheduled recurring job cccc (every hour)' }); const two = fires(T, 'schedule_wakeup'); use(T, 'CronDelete', { id: 'cccc' }, null);
  ok(two.how === 'one of these' && two.among.length === 2 && same(fires(T, 'schedule_wakeup'), { how: 'schedule', text: 'daily' }), 'which of two schedules fired is not said by the program, so both are named and neither is claimed; once one is deleted it is the other', two);
  const L = book(); use(L, 'ScheduleWakeup', { prompt: 'first' }, { scheduledFor: 5 }); use(L, 'ScheduleWakeup', { prompt: LOOP }, { scheduledFor: 9 }); const l1 = fires(L, 'loop_wakeup', 9); use(L, 'ScheduleWakeup', { prompt: LOOP }, { scheduledFor: 12 }); use(L, 'ScheduleWakeup', { stop: true }, {});
  ok(same(l1, { how: 'loop', text: LOOP }) && fires(L, 'loop_wakeup', 12).text === '' && L.fired({ type: 'command_lifecycle', state: 'started' }) === null, 'a loop\'s next wake takes the place of the one before it; one that was stopped brings no words; a turn that no timer began names none', l1);
}

const redOf = (tag, ...edits) => M.write(WRAPPER, edits.reduce((src, [from, to]) => anchored(src, from, to, tag), SRC), tag);
/** a wrapper over a copy of the rules */
const lawOf = (tag, from, to) => { const law = M.write(RULES, anchored(LAW, from, to, tag), tag); return redOf(`${tag}-w`, ["PH = require(path.join(__dirname, '..', '..', 'src', 'program-hold.js'))", `PH = require(${S(law)})`]); };
const legs = [];
/** `play` over the real one is `want`; over each copy its own reading is not. All at once, told in order */
const leg = (name, play, want, reds, env = {}) => legs.push({ name, got: scene(REAL, env, play), want, reds: reds.map(([what, file]) => ({ what, got: scene(file, env, play) })) });

const NO_CUT = redOf('no-cut', ['      } else if (onHold() && !opened && !cliOwesTurn) {\n', '      } else if (false) {\n']);
leg('② the turn that runs goes to its end, and the next one that a timer begins is cut on its first line: no request leaves, and its words are kept', async (s) => {
  await s.turn(`SET-ONCE[${LOOP}]`); await s.long(); await s.on(); const rested = s.idles(); s.word('end'); await s.until(() => s.results().length === 2 && s.idles() > rested, 'the end of the turn that ran'); const ran = s.results()[1].terminal_reason, n = s.requests().length;
  const r = await s.own(`fire:${LOOP}`); await s.off(); const h = s.holds().at(-1);
  return { ran, requests: s.requests().length - n, told: r.webui_hold_cut && [r.webui_hold_cut.by, r.webui_hold_cut.timers], stop: !!r.webui_stop_hold, cut: h.cut.timer, paid: h.paid, kept: h.kept.map((k) => [k.how, k.text, k.times]) };
}, { ran: 'completed', requests: 0, told: ['timer', [{ how: 'once', text: LOOP }]], stop: false, cut: 1, paid: 0, kept: [['once', LOOP, 1]] }, [
  ['a hold that stops the turn that runs', redOf('cuts-now', ["{ goalDue = false; HOLD.begin(want, 'hub'); return; }", "{ goalDue = false; HOLD.begin(want, 'hub'); cutNow(); return; }"])],
  ['no cut at the first line', NO_CUT], ['no notebook: the words are gone with the timer', redOf('no-book', ['if (TIMERS) { TIMERS.see(msg); const t', 'if (TIMERS) { const t'])]]);
leg('② a request that had left before the cut is told as paid, in the turn\'s own result and in the sum', async (s) => { await s.turn(`SET-ONCE[${LOOP}]`); await s.on(); const r = await s.own(`fire:${LOOP}`); await s.off(); return { late: r.webui_hold_cut && r.webui_hold_cut.late, paid: s.holds().at(-1).paid }; },
  { late: { how: 'billed', cut: true, tokens: 10 }, paid: 1 }, [['the sum says nothing of it', redOf('unpaid', ['          if (late) HOLD.paid();\n', ''])]], { OWN_LATE: '1' });
leg('② a loop\'s words are kept, for its next wake was to be asked for by the turn that was cut; a schedule fires on, each time cut, and is written down once', async (s) => {
  await s.turn(`SET-LOOP[${LOOP}] SET-CRON[count the rows]`); await s.on(); const n = s.requests().length; await s.own(`fire:${LOOP}`); await s.own('fire:count the rows'); await s.own('fire:count the rows'); await s.off(); const h = s.holds().at(-1);
  return { requests: s.requests().length - n, cut: h.cut.timer, kept: h.kept.map((k) => [k.how, k.text, k.times]) };
}, { requests: 0, cut: 3, kept: [['loop', LOOP, 1], ['schedule', 'count the rows', 2]] }, [['a row for each firing', lawOf('each-firing', "const same = t.how === 'schedule' ? ", 'const same = false ? ')]]);
leg('② a helper\'s end and another agent\'s message are cut and counted by their kind, nothing of them is kept, and the next request carries both', async (s) => {
  await s.turn('SET-HELPER[the long search]'); await s.on(); await s.own('helper:the long search'); await s.own('post:words of another agent'); const cuts = s.cuts(); await s.off(); const h = s.holds().at(-1); await s.turn('and now?');
  return { by: cuts.map((c) => c.by), tasks: cuts[0] && cuts[0].tasks, cut: h.cut, kept: h.kept.length, carries: ['the long search completed', 'words of another agent'].every((x) => S(s.requests().at(-1).carries).includes(x)) };
}, { by: ['helper', 'message'], tasks: [{ description: 'the long search', status: 'completed' }], cut: { timer: 0, helper: 1, message: 1, goal: 0, other: 0 }, kept: 0, carries: true }, [
  ['the helper\'s end unread', redOf('helper-unread', ['if ((stopHold || onHold()) && msg.type', 'if (stopHold && msg.type'])]]);
leg('② a helper still works when the hold comes: the program has said no idle behind its turn and says none, so the hold begins without one, and the turn on that helper\'s end is cut though no state word stands before it', async (s) => {
  s.say('SET-AGENT[the long search]'); await s.until(() => s.results().length === 1, 'the end of the turn'); await s.on(); const idles = s.idles(), n = s.requests().length; await s.own('agent:the long search'); await s.off(); return { idles, requests: s.requests().length - n, by: s.cuts().map((c) => c.by), cut: s.holds().at(-1).cut.helper };
}, { idles: 0, requests: 0, by: ['helper'], cut: 1 }, [['a cut that waits for the word «running»', redOf('waits-running', ['      cliState = msg.state;\n', "      cliState = msg.state; if (cliState === 'running') globalThis.ran = true;\n"], ['        sawResult = true;\n', '        sawResult = true; globalThis.ran = false;\n'], ['      } else if (onHold() && !opened && !cliOwesTurn) {\n', '      } else if (onHold() && !opened && !cliOwesTurn && globalThis.ran) {\n'])]]);
leg('② the hub\'s own word that a goal is over, while it is on hold and none is set aside, opens no gate: the next turn that the program begins is cut', async (s) => { await s.turn(`SET-ONCE[${LOOP}]`); await s.on(); s.write({ type: 'set-goal', goal: null, webui_origin: 'goal-sync' }); await s.readOn(); const n = s.requests().length; const r = await s.own(`fire:${LOOP}`); await s.off(); return { requests: s.requests().length - n, cut: !!r.webui_hold_cut, told: s.told().includes('/goal clear') }; },
  { requests: 0, cut: true, told: false }, [['it goes to the program', redOf('clear-goes', ['          if (onHold() && hubGoal) {', '          if (false) {'])]]);
leg('② nothing holds: the same turn runs, and nothing is said of it', async (s) => { await s.turn(`SET-ONCE[${LOOP}]`); const n = s.requests().length, r = await s.own(`fire:${LOOP}`); return { requests: s.requests().length - n, cut: !!r.webui_hold_cut, holds: s.holds().length, caps: s.file().caps.hold }; }, { requests: 1, cut: false, holds: 0, caps: 1 }, []);

/** a goal is set, and its turn has come to the first end that the goal refuses */
const goes = async (s) => { s.write({ type: 'set-goal', goal: GOAL }); await s.until(() => s.refusals() === 1, 'the first end that the goal refuses'); };
const aside = async (s) => { await goes(s); await s.on(); s.word('go'); await s.until(() => s.refusals() === 2, 'the next end'); s.word('go'); await s.until(() => s.told().includes('/goal clear') && s.results().length === 2 && s.rests(), 'the goal, cleared'); await s.readOn(); };
const sets = (s) => s.told().filter((t) => t === `/goal ${GOAL}`).length;
leg('③ a goal is met at the next end it refuses: the work that ran is done, no further request leaves, it is cleared in the program and its words stand in the side file; given back, it is set once, however often the hub says so', async (s) => {
  await aside(s); const n = s.requests().length, f = s.file(), cut = s.cuts()[0] || {}; await s.off(); await s.until(() => s.requests().length > n, 'the goal\'s turn'); await s.off(); await s.readOn();
  return { atTheCut: n, by: cut.by, late: !!cut.late, file: f.hold && f.hold.goal && [f.hold.goal.state, f.hold.goal.words], shown: [f.goal, f.goalStatus], sets: sets(s), states: s.holds().map((h) => h.goal && h.goal.state).filter(Boolean), after: s.file().goalStatus || s.file().goal };
}, { atTheCut: 2, by: 'goal', late: false, file: ['aside', GOAL], shown: [GOAL, 'paused'], sets: 2, states: ['aside', 'aside', 'back'], after: 'active' }, [
  ['the goal\'s word unread: it runs on', redOf('goal-unread', ['if (words !== null) setGoalAside(words); }', '}'])],
  ['given back at each word', lawOf('back-again', 'const g = goal; goal = null; keep(file()); say({ on: !!h, id: g.id, goal: { state: \'back\'', 'const g = goal; keep(file()); say({ on: !!h, id: g.id, goal: { state: \'back\'')]]);
leg('③ the person writes: the hold is over, their words go first, and the goal behind them', async (s) => { await aside(s); s.say('one question first'); await s.until(() => sets(s) === 2 && s.holds().some((h) => h.on === false), 'the goal, set again, and the word that the hold is over'); return { by: s.holds().find((h) => h.on === false).by, order: s.told().slice(-2) }; },
  { by: 'person', order: ['one question first', `/goal ${GOAL}`] }, [['the goal at once', redOf('goal-first', ['  if (HOLD.goal()) goalDue = true;\n}', '  if (HOLD.goal() && !turnBusy) giveGoalBack();\n}'])]]);
leg('③ a Stop hook of the person\'s own that sends the turn on is left alone: that turn goes to its own end', async (s) => { s.write({ type: 'set-goal', goal: GOAL }); await s.until(() => s.refusals() === 1, 'the goal\'s first'); s.word('met'); await s.until(() => s.idles() === 1, 'the goal, met'); await s.long('HOLD- HOOK- the long work'); await s.on(); s.word('end'); await s.until(() => s.refusals() === 2, 'the hook\'s word'); await s.readOn(); s.word('end'); await s.until(() => s.results().length === 2, 'its end'); return { end: s.results()[1].subtype, cuts: s.cuts().length, goal: s.holds().map((h) => h.goal && h.goal.state).filter(Boolean) }; },
  { end: 'success', cuts: 0, goal: [] }, [['any Stop hook\'s word taken for the goal\'s', redOf('any-hook', [' || (msg.hook_feedback && msg.goal_not_met !== true)) return null;', ') return null;'], ['  if (msg.goal_not_met !== true) return null;\n', ''])]]);
/** the program has a goal that this wrapper was never told of (the conversation had it before): `words` */
const before = (words) => async (s) => { s.word(`goal:${words}`); await s.long(); await s.on(); s.word('end'); await s.until(() => s.holds().some((h) => h.goal), 'what becomes of the goal'); const g = s.holds().find((h) => h.goal).goal; if (g.state === 'aside') await s.until(() => s.told().includes('/goal clear') && s.rests(), 'its clearing'); await s.off(); if (g.state === 'aside') await s.until(() => s.told().includes(`/goal ${words}`), 'the goal, set again'); return { state: g.state, unknown: !!g.unknown, words: g.words || null, cuts: s.cuts().length }; };
leg('③ a goal that the conversation had before this wrapper is read off the line itself, set aside and set again', before(GOAL), { state: 'aside', unknown: false, words: GOAL, cuts: 1 }, [['only a goal it was told of', redOf('told-of', ["  const parts = why.split(']: '); return parts.length === 2", "  const parts = why.split(']: '); return false"])]]);
leg('③ …where that line can be read in two ways the goal runs on, and that is said: one cut short would be another goal', before('the list [a]: b is written'), { state: 'kept', unknown: true, words: null, cuts: 0 }, [['the first way taken', redOf('first-way', ['return parts.length === 2 && parts[0]', 'return parts.length > 1 && parts[0]'])]]);
leg('③ a program from before the two fields is read by its words: the goal is set aside, a hook of the person\'s is not', async (s) => { await aside(s); const n = s.cuts().length; await s.off(); await s.until(() => sets(s) === 2, 'the goal, set again'); s.word('met'); await s.until(() => s.rests(), 'the goal, met'); await s.long('HOLD- HOOK- the long work'); await s.on(null, 'h2'); s.word('end'); await s.until(() => s.recs.some((r) => S(r).includes('npm run lint')), 'the hook\'s word'); await s.readOn(); return { goal: n, both: s.cuts().length }; },
  { goal: 1, both: 1 }, [], { OWN_OLD: '1' });
leg('③ while it is aside: a clear of the hub\'s own is no word about it, the person\'s is, and what they cleared does not come back', async (s) => {
  await aside(s); s.write({ type: 'set-goal', goal: null, webui_origin: 'goal-sync' }); await s.readOn(); const still = s.file().hold.goal; s.write({ type: 'set-goal', goal: null }); await s.until(() => s.holds().some((h) => h.goal && h.goal.state === 'dropped'), 'the word that it is dropped'); await s.off(); await s.readOn();
  return { still: still && still.words, stoodOn: s.holds().filter((h) => h.goal && h.goal.state === 'dropped')[0].on, sets: sets(s) };
}, { still: GOAL, stoodOn: true, sets: 1 }, [['the hub\'s own clear taken for the person\'s', redOf('hub-clear', ["          if (HOLD && parsed.webui_origin && HOLD.goal()) {", '          if (false) {'])]]);

leg('④ what is ours waits in the queue, over the turn\'s end, until the hub\'s word', async (s) => { await s.long(); s.ours('go on with it'); await s.until(() => s.recs.some((r) => r.type === 'queued_input'), 'the row'); await s.on(); s.word('end'); await s.until(() => s.idles() === 1, 'the end'); await s.readOn(); const held = s.told().length; await s.off(); await s.until(() => s.told().length === 2, 'the row, gone'); return { held, then: s.told()[1] }; },
  { held: 1, then: 'go on with it' }, [['the queue goes on', redOf('queue-goes', ['  if (HOLD && !(turnBusy || cliOwesTurn || stopping || jumpRestart) && holdGoesFirst()) return;\n', ''])]]);
leg('④ a row of the person\'s from before the hold goes at the turn\'s end, before ours, and ends the hold', async (s) => { await s.long(); s.ours('go on with it'); s.say('and look at this'); await s.until(() => s.recs.filter((r) => r.type === 'queued_input').length === 2, 'both rows'); await s.on(); s.word('end'); await s.until(() => s.told().length === 3 && s.holds().at(-1).on === false, 'both, gone, and the wrapper\'s word of its end'); return { order: s.told().slice(1), by: s.holds().at(-1).by }; },
  { order: ['and look at this', 'go on with it'], by: 'person' }, [['the row that came first goes first', redOf('in-order', ['  if (at > 0) promptQueue.unshift(...promptQueue.splice(at, 1));\n  return at < 0;', '  return false;'])]]);
leg('④ a press for the conversation goes, and the hold stands', async (s) => { await s.on(); s.write({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'an approved draft' }] }, webui_msg_id: 'p1', webui_pressed: true }); await s.until(() => s.results().length === 1, 'its end'); return { end: s.results()[0].subtype, holds: s.holds().length }; },
  { end: 'success', holds: 1 }, [['a press taken for the person\'s writing', redOf('press-ends', ['isPersons(o) && !o.webui_pressed;   // (a press', 'isPersons(o);   // (a press'])]]);

leg('⑤ its hour ends the cutting, though the hub says nothing: the program\'s next turn runs; the goal and what is ours wait for the hub\'s word', async (s) => {
  await aside(s); s.word('post:words of another agent'); await s.until(() => s.cuts().length === 2, 'a cut'); s.word('go'); await s.on(Date.now() + 200, 'h2'); await s.until(() => s.holds().some((h) => h.by === 'clock'), 'the hour'); const n = s.requests().length, r = await s.own('post:more of them'); await s.readOn();
  const f = s.file().hold, before = sets(s); await s.off('h2'); await s.until(() => sets(s) === 2, 'the goal'); return { ran: r.subtype, requests: s.requests().length - n >= 1, file: [f.over, f.by, f.id, f.cut.message, f.goal.state], before };
}, { ran: 'success', requests: true, file: [true, 'clock', 'h2', 1, 'aside'], before: 1 }, [
  ['a hold with no clock of its own', lawOf('no-clock', '    if (!h || h.until === null) return;\n', '    return;\n')], ['the goal at the hour', redOf('goal-at-hour', ['  if (!HOLD.waits()) return false;\n', '  if (!HOLD.stands() && HOLD.goal()) { giveGoalBack(); return true; }\n  if (!HOLD.waits()) return false;\n'])]]);
leg('⑤ a hub that starts again reads it all in the side file: which hold, until when, what was cut, and whose words', async (s) => { const at = Date.now() + 3600000; await s.turn(`SET-ONCE[${LOOP}]`); await s.on(at); await s.own(`fire:${LOOP}`); const h = s.file().hold || {}; return { id: h.id, hour: h.until === at, over: !!h.over, timer: h.cut && h.cut.timer, words: h.kept && h.kept.map((k) => k.text) }; },
  { id: 'h1', hour: true, over: false, timer: 1, words: [LOOP] }, [['nothing written', redOf('unwritten', ['  keep: (f) => { if (f) meta.hold = f; else delete meta.hold;', '  keep: () => {'])]]);
leg('⑤ a wrapper that is started on hold: its program is told nothing of it, the first turn of its own is cut, and the goal it was given comes back at the hub\'s word', async (s) => {
  await s.until(() => s.started() && s.holds().length === 1, 'its start'); const h = s.holds()[0], n = s.inits(); s.word('post:words of another agent'); await s.until(() => s.inits() > n, 'a turn'); s.word('go'); await s.until(() => s.idles() === 1, 'its end'); const requests = s.requests().length; await s.off('h9'); await s.until(() => sets(s) === 1, 'the goal');
  return { by: h.by, on: h.on, goal: h.goal && h.goal.words, programKnows: s.started().hold, requests, shown: s.file().goal };
}, { by: 'start', on: true, goal: GOAL, programKnows: false, requests: 0, shown: GOAL }, [['the word handed on', redOf('handed-on', ['delete process.env.VIBESPACE_HOLD;\n', ''])], ['the word unread', redOf('unread', ['if (HOLD && HOLD_AT_START && HOLD_AT_START.on) {', 'if (false) {'])]],
{ VIBESPACE_HOLD: S({ type: 'hold', on: true, until: null, id: 'h9', goal: { state: 'aside', words: GOAL, at: 5 } }) });

for (const { name, got, want, reds } of legs) {
  const r = await got; ok(same(r, want), name, r);
  for (const red of reds) { const x = await red.got; ok(!same(x, want), `RED ${red.what} → ${S(x).slice(0, 400)}`, x); }   // what it read stands beside it: a copy that breaks in another way than its rule's shows there
}
{
  const bare = await scene(redOf('no-rules', ["'program-hold.js'", "'program-hold-gone.js'"]), {}, async (s) => { await s.turn('hello'); s.write({ type: 'hold', on: true, until: null, id: 'h1' }); await s.readOn(); return { caps: 'hold' in s.file().caps, handedOn: s.stdin().some((x) => x.type === 'hold'), said: s.holds().length }; });
  ok(same(bare, { caps: false, handedOn: false, said: 0 }), '⑤ a wrapper without the rules\' file names no such ability, and hands the frame to nobody', bare);
}
report();
