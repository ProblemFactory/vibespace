#!/usr/bin/env node
// ON HOLD, CODEX'S HALF: what the program begins by itself waits (src/program-hold.js, data/bin/codex-chat-wrapper.js «ON HOLD»; Claude's half and the rules alone: test-claude-hold). FAST: the REAL wrapper over a stand-in program that
// begins the next row of its queue, or its goal's next turn, as a turn ends (scripts/lib/codex-waits-world.mjs); what is judged is what RAN. No real program, no network. A red copy a rule.
//   ① a goal: paused as the hold begins, the turn that runs untouched; set going once, at the hub's word, however often it is said; by the next wrapper too, which is told of it at its start; not over another word that somebody set since
//   ② a goal whose pause the program refuses: its next turns are cut at their first word, three of them, and then it is let run and that is said, for each cut may be paid
//   ③ the program's own queue: another agent's words go back to the hub, a row of VibeSpace's own goes with the sum, the person's row runs and ends the hold, and the goal comes back behind it
//   ④ a press for the conversation runs, and the hold stands · its hour ends the cutting and no more · the side file has it all
import './scratch.mjs';
import { checker } from './lib/check.mjs';
import { waitsWorld } from './lib/codex-waits-world.mjs';

const { ok, report } = checker({ whole: true });
const { DUE, dueOf, scene, runs, listed, goal, m1, m2, peer, RO, WIDE, show, is, over } = await waitsWorld('codex-hold');
const on = (until = null, id = 'h1') => ({ type: 'hold', on: true, until, id }), off = (id = 'h1') => ({ type: 'hold', on: false, id }), said = (s) => s.events('webui_hold'), sets = (s) => s.asked('thread/goal/set').map((p) => p.status), G = `the goal: ${WIDE}`;
const states = (s) => said(s).map((h) => h.goal && h.goal.state).filter(Boolean), sum = (s) => said(s).filter((h) => h.on === false && h.cut).at(-1) || {};
/** the hold is begun, and what it does as it begins is done */
const holds = async (s, frame = on()) => { const n = said(s).length; await s.piece(frame); await s.until(() => said(s).length > n, 'the word that it began'); await s.readOn(); }, lifts = async (s, id) => { const n = said(s).filter((h) => h.on === false).length; await s.piece(off(id)); await s.until(() => said(s).filter((h) => h.on === false).length > n, 'the word that it is over'); };
const legs = [], leg = (name, play, want, reds, opts = {}) => legs.push({ name, want, got: scene(DUE, { mode: 'yolo', ...opts }, play), reds: reds.map(([what, file]) => ({ what, got: scene(file, { mode: 'yolo', ...opts }, play) })) });
const read = ({ ran, ...r }) => ({ ...r, ran });

const NO_PAUSE = dueOf('no-pause', ["  const p = await jumpGoalPause('on hold'); if (!stillOurs(p)) return;\n", '  return;\n  const p = null;\n']);
leg('① a goal is paused as the hold begins, and the turn that runs goes to its end; nothing begins behind it; at the hub\'s word it goes on, once', async (s) => {
  await s.piece(goal); await s.begins(1); await holds(s); await s.orNever(() => sets(s).length === 2, 2500); const still = s.events('turn_aborted').length === 0; await s.turnEnds(); await s.readOn(); const held = s.ran().length, f = s.meta().hold;
  await lifts(s); await s.orNever(() => s.ran().length > held, 4000); await lifts(s); await s.readOn(); return { still, held, file: f && f.goal && [f.goal.state, f.goal.words], sets: sets(s), states: states(s) };
}, { still: true, held: 1, file: ['aside', 'g'], sets: ['active', 'paused', 'active'], states: ['aside', 'aside', 'back'], ran: [G, G] }, [
  ['a goal that is not paused: its next turns begin', NO_PAUSE], ['it is not given back', dueOf('kept-back', ['  if (HOLD.lift(want.id)) holdGoalDue = true;\n', '  HOLD.lift(want.id);\n'])]]);
const START = { VIBESPACE_HOLD: show({ type: 'hold', on: true, until: null, id: 'h9', goal: { state: 'aside', words: 'g', at: 5 } }), CODEX_WEBUI_RESUME_ID: 'th', HAS_GOAL: 'paused' };
leg('① the next wrapper of the conversation, started on hold: it was told of the goal, and gives it back at the hub\'s word', async (s) => { await s.orNever(() => said(s).length > 0, 2500); const by = (said(s)[0] || {}).by; await s.readOn(); const before = sets(s).length; await lifts(s, 'h9'); await s.orNever(() => states(s).includes('back') && s.ran().length > 0, 4000); return { by, before, sets: sets(s), back: states(s).at(-1) }; },
  { by: 'start', before: 0, sets: ['active'], back: 'back', ran: [G] }, [['the word at its start unread', dueOf('unread', ['if (HOLD && HOLD_AT_START && HOLD_AT_START.on) HOLD.begin(', 'if (false) HOLD.begin('])]], { env: START });
leg('① …and one whose goal stands active pauses it by itself, before the hub has said a word', async (s) => { await s.until(() => sets(s).length === 1, 'the pause'); await s.readOn(); return { sets: sets(s), goal: s.meta().hold.goal.state }; }, { sets: ['paused'], goal: 'aside', ran: [] }, [], { env: { ...START, HAS_GOAL: 'active', VIBESPACE_HOLD: show({ type: 'hold', on: true, until: null, id: 'h9' }) } });
leg('① a goal of other words stands there now: it is left as it is, and that ours is dropped is said', async (s) => { await s.until(() => said(s).length > 0, 'its word'); await s.readOn(); await lifts(s, 'h9'); await s.until(() => states(s).includes('dropped') || sets(s).length > 0, 'what becomes of it'); return { sets: sets(s), last: states(s).at(-1) }; },
  { sets: [], last: 'dropped', ran: [] }, [['any goal that stands paused', dueOf('any-goal', ['flat(meta.goal) === flat(words) && ', ''])]], { env: { ...START, VIBESPACE_HOLD: START.VIBESPACE_HOLD.replace('"words":"g"', '"words":"another one"') } });
leg('① the person pauses it over ours, in the program itself: theirs stands', async (s) => { await s.piece(goal); await s.begins(1); await holds(s); await s.until(() => sets(s).length === 2, 'the pause'); await s.its('pauses'); await lifts(s); await s.until(() => states(s).length > 2 || sets(s).length > 2, 'what becomes of it'); return { sets: sets(s), last: states(s).at(-1) }; },
  { sets: ['active', 'paused'], last: 'dropped', ran: [G] }, [['ours for good', dueOf('for-good', ["meta.goalStatus === 'paused' && (!pause || stillOurs(pause))", "meta.goalStatus === 'paused'"])]]);

leg('② the program pauses no goal: three of its turns are cut at their first word, and then it is let run, said', async (s) => { await s.piece(goal); await s.begins(1); await holds(s); await s.turnEnds(); await s.orNever(() => states(s).includes('kept') || s.ran().length > 8, 4000); await s.readOn(); const cut = s.events('turn_aborted').map((e) => e.hold && e.hold.by), n = s.ran().length; await lifts(s); return { cut, n, sum: sum(s).cut && sum(s).cut.goal, stands: s.events('task_started').length - cut.length }; },
  { cut: ['goal', 'goal', 'goal'], n: 5, sum: 3, stands: 2, ran: Array(5).fill(G) }, [['cut for ever', dueOf('for-ever', ['const HOLD_CUTS = 3;', 'const HOLD_CUTS = 1e9;'])], ['never cut', dueOf('never-cut', ["  interruptTurn(id); HOLD.cut(by); holdTakes();\n", "  holdTakes();\n"])]], { env: { NO_PAUSE: '1' } });

const backs = (s) => s.events('peer_message_result').filter((r) => r.ok === false).map((r) => r.text);
leg('③ another agent\'s message leaves the program\'s queue as the hold begins and goes back to the hub; nothing begins as the turn ends', async (s) => { await runs(s); await s.piece(peer); await listed(s, 1); await holds(s); await s.orNever(() => backs(s).length > 0, 4000); await s.orNever(() => s.rows().length === 0, 2500); await s.turnEnds(); await s.readOn(); return { backs: backs(s), left: s.rows().length }; },
  { backs: ['theirs'], left: 0, ran: [`one: ${WIDE}`] }, [['the queue left as it is', dueOf('queue-left', ['if (onHold()) await holdTakesRows();', ''])]]);
leg('③ a row that VibeSpace typed by itself is taken out too, and its words go with the sum', async (s) => { await runs(s); await s.piece({ type: 'chat-input', msgId: 'a1', text: 'go on with it', origin: 'auto-resume' }); await listed(s, 1); await holds(s); await s.orNever(() => s.rows().length === 0, 4000); await s.turnEnds(); await s.readOn(); await lifts(s); return { by: sum(s).by, kept: (sum(s).kept || []).map((k) => [k.kind, k.text, k.from]) }; },
  { by: 'hub', kept: [['row', 'go on with it', 'auto-resume']], ran: [`one: ${WIDE}`] }, [['taken for the person\'s', dueOf('auto-unread', ["...(msg.origin ? { auto: String(msg.origin), text } : {})", '...{}'])]]);
leg('③ the person\'s row from before the hold runs, and ends it; the goal comes back behind it', async (s) => { await s.piece(goal); await s.begins(1); await s.piece(m2); await listed(s, 1); await holds(s); await s.until(() => sets(s).includes('paused'), 'the pause'); await s.on(); await s.orNever(() => said(s).some((h) => h.on === false), 2500); const by = (said(s).find((h) => h.on === false) || {}).by, before = sets(s).length; if (by) await s.turnEnds(); await s.orNever(() => s.ran().length === 3, 2500); return { by, before }; },
  { by: 'person', before: 2, ran: [G, `two: ${WIDE}`, G] }, [['the row taken for nobody\'s', dueOf('row-unread', ["  if (rowsSeen) { if (rowsSeen === 'person') personWrites(); return; }\n", ''])]]);
leg('③ …and so does what they write while it stands', async (s) => { await s.piece(goal); await s.begins(1); await holds(s); await s.until(() => sets(s).includes('paused'), 'the pause'); await s.turnEnds(); await s.piece(m2); await s.begins(2); const by = (said(s).find((h) => h.on === false) || {}).by; await s.turnEnds(); await s.orNever(() => s.ran().length === 3, 2500); return { by }; }, { by: 'person', ran: [G, `two: ${WIDE}`, G] }, [
  ['a message that ends nothing', dueOf('writes-unread', ["  if (HOLD && msg.type === 'chat-input' && !msg.origin && msg.pressed !== true) personWrites(msg);\n", ''])]]);

leg('④ a press for the conversation runs, and the hold stands', async (s) => { await holds(s); await s.piece({ type: 'chat-input', msgId: 'p1', text: 'handed over by a press', origin: 'auto-resume' }); await s.begins(1); await s.readOn(); if (!s.events('turn_aborted').length) await s.turnEnds(); await s.readOn(); return { stands: !said(s).some((h) => h.on === false), aborted: s.events('turn_aborted').length }; }, { stands: true, aborted: 0, ran: [`handed over by a press: ${WIDE}`] }, [
  ['a turn of ours cut as well', dueOf('ours-cut', ['  if (activeTurnOwned || nudgeTurnActive) return;\n', ''])]]);
leg('④ its hour ends it though the hub says nothing; the goal waits for the hub\'s word all the same, and the file says both', async (s) => { await s.piece(goal); await s.begins(1); await holds(s); await s.until(() => sets(s).includes('paused'), 'the pause'); await s.piece(on(Date.now() + 200)); await s.until(() => said(s).some((h) => h.by === 'clock'), 'the hour'); await s.turnEnds(); await s.readOn(); const f = s.meta().hold, n = s.ran().length; await lifts(s); await s.orNever(() => s.ran().length === 2, 2500); return { n, file: [f.over, f.by, f.goal && f.goal.state], caps: s.meta().caps.hold }; },
  { n: 1, file: [true, 'clock', 'aside'], caps: 1, ran: [G, G] }, [['the goal at the hour', dueOf('at-the-hour', ["  keep: (f) => { if (f) meta.hold = f; else delete meta.hold; writeMetaNow(); },\n", "  keep: (f) => { if (f) meta.hold = f; else delete meta.hold; writeMetaNow(); },\n  over: () => { holdGoalDue = true; holdGoalBack(); },\n"])]]);

for (const { name, want, got, reds } of legs) {
  const r = read(await got); ok(is(r, read(want)), name, r);
  for (const red of reds) { const x = read(await red.got); ok(!is(x, read(want)), `RED ${red.what} → ${show(x).slice(0, 360)}`, x); }
}
over(ok);
report();
