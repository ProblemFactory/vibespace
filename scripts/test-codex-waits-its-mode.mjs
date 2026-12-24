#!/usr/bin/env node
// A CODEX MESSAGE THAT WAITS RUNS AS IT WAS TYPED (row B-b79a; data/bin/codex-chat-wrapper.js, «A MESSAGE THAT WAITS RUNS AS IT WAS TYPED»). The REAL wrapper
// over a stand-in program that keeps a queue of its own (scripts/lib/codex-waits-world.mjs); every scene is judged by what RAN. The order of what waits: test-codex-waits-line; that none is lost: test-codex-waits-left
//   ① which messages the program's own queue takes, and which wait with the wrapper; all that is typed behind one that waits stands behind it
//   ② the gap: the program's rows first, by hand where it begins none; a program that has no queue; a start that is refused; a goal that goes on by itself
//   ③ what is picked while rows wait in the program's queue: an effort, a style   ④ another conversation's message, a notice, one that jumps
//   ⑤ the row in the strip: edited, taken out, not moved, not steered; it names the mode it runs in; the wrapper says itself from when on a mode picked holds
// A red copy for each part.
import './scratch.mjs';
import { checker } from './lib/check.mjs';
import { waitsWorld } from './lib/codex-waits-world.mjs';

const { ok, report } = checker();
const { redOf, REAL, scene, msg, m1, m2, m3, mode, op, peer, notice, RO, WIDE, show, is, typed, NO_WAIT, over } = await waitsWorld('codex-waits-its-mode');

const plain = () => typed(REAL, 'read-only', [m2], 1);
const wider = (file) => typed(file, 'read-only', [m2, mode('yolo'), m3], 2);
const behind = (file) => typed(file, 'read-only', [mode('yolo'), m2, mode('read-only'), m3], 2);
const narrower = (file) => typed(file, 'yolo', [mode('read-only'), m2], 1);
const model = (file, listed) => typed(file, 'read-only', [{ type: 'set-model', model: 'm-b' }, m2, msg('c1', '/model m-c'), m3], 2, {}, listed);
/** the program begins no row by itself: the wrapper does, once the time for it is over (here a third of a second) */
const SOON = ['const BEGIN_DUE_MS = 5000,', 'const BEGIN_DUE_MS = 300,'];
const byHand = (file) => scene(file, { mode: 'read-only', env: { NO_DRAIN: '1' } }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(m2); await s.until(() => s.rows().length === 1); await s.piece(mode('yolo'), m3); await s.turnEnds(); await s.orNever(() => s.ran().length > 1, 4000); if (s.ran().length < 2) return {}; await s.begins(2); await s.orNever(() => s.ran().length > 2, 600); await s.on(); return {}; });
const noQueue = (file) => scene(file, { mode: 'read-only', env: { NO_QUEUE: '1' } }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(mode('yolo'), m2); await s.readOn(); await s.turnEnds(); await s.orNever(() => s.ran().length > 1, 4000); return {}; });
const refused = () => scene(REAL, { mode: 'read-only', env: { REFUSE: 'two' } }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(mode('yolo'), m2, m3); await s.until(() => s.rows().length === 2); await s.on(); await s.orNever(() => !s.rows().length, 3000); return { left: s.rows(), failed: s.events('task_failed').map((e) => e.error) }; });
/** a goal's own turn runs, and would be followed by the next one at once */
const goal = (file, then) => scene(file, { mode: 'read-only' }, async (s) => { await s.piece({ type: 'set-goal', goal: 'g' }); await s.begins(1); await s.piece(mode('yolo'), m2); await s.until(() => s.rows().length === 1); await s.orNever(() => s.asked('thread/goal/set').length > 1, 3000); return then(s); });
const goalGoesOn = (s) => (async () => { await s.on(); await s.orNever(() => s.asked('thread/goal/set').length > 2, 3000); await s.on(); return { goals: s.asked('thread/goal/set').map((p) => p.status) }; })();
const goalStops = (s) => (async () => { await s.piece({ type: 'interrupt' }); await s.until(() => s.events('turn_aborted').length > 0); await s.orNever(() => s.ran().length > 1); return { goals: s.asked('thread/goal/set').map((p) => p.status), said: s.events('wrapper_says').map((g) => g.code) }; })();
/** an effort picked while a row waits in the program's queue: told once that row has begun */
const effort = (file) => scene(file, { mode: 'read-only' }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(m2); await s.until(() => s.rows().length === 1); await s.piece({ type: 'set-effort', effort: 'high' }); await s.readOn(); const early = s.asked('thread/settings/update').length; await s.on(); await s.until(() => s.asked('thread/settings/update').length > 0); await s.piece(m3); await s.on(); return { early }; });
/** …and a response style: told once that row has begun, with no message behind it */
const style = (file) => scene(file, { mode: 'read-only' }, async (s) => { const told = () => s.asked('thread/settings/update').filter((p) => 'personality' in p).map((p) => p.personality); await s.piece(m1); await s.begins(1); await s.piece(m2); await s.until(() => s.rows().length === 1); await s.piece({ type: 'set-response-style', style: 'friendly' }); await s.readOn(); const early = told(); await s.on(); await s.until(() => told().length > 0); return { early, told: told() }; });
const theirs = (file) => scene(file, { mode: 'read-only' }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(mode('yolo'), peer); await s.until(() => s.rows().length === 1); const said = s.events('peer_message_result').map((r) => r.mode), row = s.list()[0]; await s.on(); await s.readOn(); return { said, row: [row.kind, row.from, row.steerable, 'text' in row], results: s.events('peer_message_result').length, left: s.rows() }; });
const taken = () => scene(REAL, { mode: 'read-only' }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(mode('yolo'), peer); await s.until(() => s.rows().length === 1); await s.piece(op('remove', s.list()[0].id)); await s.until(() => s.rows().length === 0); await s.turnEnds(); await s.orNever(() => s.ran().length > 1); return { said: s.events('peer_message_result').map((r) => (r.ok ? r.mode : `back: ${r.text}`)) }; });
/** a notice while a turn runs, and one of ours waits: into the turn that runs, unless that turn may do more than it could as the notice came */
const into = (file, from, to) => scene(file, { mode: from }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece({ type: 'set-model', model: 'm-b' }, m2); await s.until(() => s.rows().length === 1); await s.piece({ type: 'set-model', model: 'm-a' }, ...(to ? [mode(to)] : []), notice); await s.until(() => s.events('peer_message_result').length > 0); const said = s.events('peer_message_result').map((r) => r.mode); if (to) { await s.on(); if (!s.ran().some((l) => l.startsWith('steered'))) await s.on(); } return { said }; });
const jump = (file) => scene(file, { mode: 'yolo' }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(mode('read-only'), { ...peer, jump: 'now', jumpId: 'j1' }); await s.until(() => s.events('peer_message_result').length > 0); const said = s.events('peer_message_result').map((r) => r.jump); const n = s.ran().length; if (n === 1 && !s.asked('turn/interrupt').length) await s.on(); return { said, stopped: s.asked('turn/interrupt').length }; });
/** what the list says of each: the mode it runs in, and whether it waits; and as its start is out, which this program never answers; what the wrapper says of a mode picked */
const named = (file) => scene(file, { mode: 'read-only', env: { NO_ANSWER: 'two' } }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(mode('yolo'), m2, mode('default'), m3); await s.until(() => s.rows().length === 2); const of = () => s.list().map((r) => `${r.preview}: ${r.mode} ${r.waits}`), before = of(); await s.turnEnds(); await s.until(() => s.asked('turn/start').length === 2); await s.orNever(() => of()[0] === 'two: yolo false'); return { before, out: of(), from: [...new Set(s.events('queue_changed').map((q) => q.mode_from))], caps: s.meta().caps.modeFrom }; });
/** the strip's verbs on a row that waits with us */
const verbs = (file) => scene(file, { mode: 'read-only' }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(mode('yolo'), m2, m3); await s.until(() => s.rows().length === 2); const [a, b] = s.list().map((r) => r.id); await s.piece(op('steer', a), op('run-now', a), op('reorder', b, { afterId: null }), op('reorder', a, { afterId: b }), op('steer-all', ''), op('edit', a, { text: ' ' }), op('edit', a, { text: 'two, changed' }), op('remove', b)); await s.until(() => s.events('queue_op_result').length >= 8); await s.orNever(() => s.rows().length === 1); const said = s.events('queue_op_result').map((r) => `${r.op} ${r.ok ? 'done' : r.reason}`), rows = s.rows(); await s.on(); await s.piece(op('edit', a, { text: 'late' })); await s.until(() => s.events('queue_op_result').length >= 9); await s.turnEnds(); await s.orNever(() => s.ran().length > 2, 600); return { said, rows, late: s.events('queue_op_result').at(-1).reason, lateDone: s.events('queue_op_result').at(-1).ok, sameId: !!a && a !== b }; });

const NOT_PAUSED = ['    await goalWaits(row);\n', ''], NO_PLACE = ['    if (!frame.linkTurn) lineUp(frame);\n  }\n  return !(frame.steers && frame.steers()) && !gapStands(frame);', '  }\n  return !(frame.steers && frame.steers()) && !gapStands(frame);'];
const [pl, wi, wiR, be, beR, na, naR, mo, moR, bh, bhR, nq, nqR, re, go, goR, gs, gsR, ef, efR, th, thR, ta, inn, inW, inWR, ju, juR, ve, veR, sty, styR, nam, namR] = await Promise.all([
  plain(), wider(REAL), wider(redOf('all-queued', NO_WAIT)), behind(REAL), behind(redOf('no-place', NO_PLACE)), narrower(REAL), narrower(redOf('told-is-had', ['toldAt === tells && !otherwise', '!otherwise'])), model(REAL, 2), model(redOf('picks-in-line', ['    if (command && !turnOfItsOwn) {', '    if (command && false) {'])),
  byHand(redOf('soon', SOON)), byHand(redOf('soon-not-by-hand', SOON, ['else if (idle() && begun === turnsBegunCount && programRows.length) await starting(', 'else if (false) await starting('])), noQueue(REAL), noQueue(redOf('no-door', ['const noQueueDoor = (e) => ', 'const noQueueDoor = (e) => false && ('], ["|method not found/i.test(String(e.message || '')));", "|method not found/i.test(String(e.message || ''))));"])), refused(),
  goal(REAL, goalGoesOn), goal(redOf('goal-runs', NOT_PAUSED), (s) => (async () => { await s.on(); await s.on(); return { goals: s.asked('thread/goal/set').map((p) => p.status) }; })()), goal(REAL, goalStops), goal(redOf('goal-again', ['  goalKept();\n  if (!rows.length) return;\n', '  if (!rows.length) return;\n'], ['if (row.stopped) goalKept(); else goalGoesOn();', 'goalGoesOn();']), goalStops),
  effort(REAL), effort(redOf('effort-at-once', ['    if (meta.threadId && rowsWait()) owed = true;', '    if (false) owed = true;'])), theirs(REAL), theirs(redOf('peer-queued', NO_WAIT)), taken(),
  into(REAL, 'read-only', ''), into(REAL, 'yolo', 'read-only'), into(redOf('steers-all', [' && noWider(turnPolicy || widestTold(), as.permission) : null;', ' : null;']), 'yolo', 'read-only'), jump(REAL), jump(redOf('jumps-all', ["[startPolicy, theirWide])].some((p) => p && !noWider(p, c.as.permission))) {", '[startPolicy, theirWide])].some(() => false)) {'])),
  verbs(REAL), verbs(redOf('late-edit', ['heldRows.find((r) => r.id === id && !r.begins)', 'heldRows.find((r) => r.id === id)'], ['const row = heldRows.find((r) => r.id === id)', "const row = heldRows.find((r) => r.id === id) || (op === 'edit' ? { text: '', files: [] } : null)"])),
  style(REAL), style(redOf('style-at-once', ['    const later = rowsWait();\n', '    const later = false;\n'])), named(REAL), named(redOf('says-it-late', ['writeMetaNow(); sayRow(row); }\n/** the pause', 'writeMetaNow(); }\n/** the pause'])),
]);
over(ok);

console.log('① whose queue takes it');
ok(is(pl.rows, ['two']) && is(pl.ran, [`one: ${RO}`, `two: ${RO}`]) && pl.starts === 1, 'nothing was picked since: the message goes into the program\'s own queue, and the program begins it as the turn ends', show(pl));
ok(is(wi.rows, ['two', 'three (waits with us)']) && is(wi.ran, [`one: ${RO}`, `two: ${RO}`, `three: ${WIDE}`]) && is(wi.left, []), 'one typed before a wider pick runs in the mode it was typed in; the one behind the pick waits with the wrapper, listed, and runs in the wider one', show(wi));
ok(is(wiR.ran, [`one: ${RO}`, `two: ${RO}`, `three: ${RO}`]), 'RED (every message into the program\'s queue): the third runs in what the program was told last, not as it was typed', show(wiR));
ok(is(be.rows, ['two (waits with us)', 'three (waits with us)']) && is(be.ran, [`one: ${RO}`, `two: ${WIDE}`, `three: ${RO}`]), 'what is typed behind one that waits stands behind it, though the program\'s queue would do for it', show(be));
ok(is(beR.ran, [`one: ${RO}`, `three: ${RO}`, `two: ${WIDE}`]), 'RED (no place in the line): it goes before it', show(beR));
ok(is(na.rows, ['two (waits with us)']) && is(na.ran, [`one: ${WIDE}`, `two: ${RO}`]) && na.starts === 2 && naR.starts === 1, 'a narrower one was told to the program since, and one is typed: it does not rest on what the program made of that, its own start names the mode; RED (told counts as had): it does', show([na, naR]));
ok(is(mo.ran, [`one: ${RO}`, 'two: readOnly m-b low', 'three: readOnly m-c low']) && is(mo.rows, ['two (waits with us)', 'three (waits with us)']), 'the same for a model; one picked by typing, behind a message that waits, is for what comes behind it alone', show(mo));
ok((moR.rows || []).includes('/model m-c (waits with us)') && (moR.ran || [])[2] === '/model m-c: readOnly m-b low', 'RED (the typed pick waits in the line as a message does): a turn begins for it, and what is behind it was read before it', show(moR));

console.log('② the gap');
ok(is(bh.ran, [`one: ${RO}`, `two: ${RO}`, `three: ${WIDE}`]) && is((bhR.ran || []).slice(0, 2), [`one: ${RO}`]), 'a program that does not begin its next row by itself: the wrapper begins it by hand, in the mode it was typed in, before the one that waits; RED (not begun): nothing goes on', show([bh, bhR]));
ok(is(nq.ran, [`one: ${RO}`, `two: ${WIDE}`]) && is(nqR.ran, [`one: ${RO}`]), 'a program that has no queue refuses the question, and nothing waits there: the message goes on; RED (that answer not known): it waits for good', show([nq, nqR]));
ok(is(re.ran, [`one: ${RO}`, `three: ${WIDE}`]) && is(re.left, []) && re.failed.length === 1 && re.failed[0].includes('not this one'), 'a start the program refuses is said, and the next one goes on', show(re));
ok(is(go.ran, ['the goal: ' + RO, `two: ${WIDE}`, 'the goal: ' + WIDE]) && is(go.goals, ['active', 'paused', 'active']), 'a goal that goes on by itself is paused for as long as a message waits, and goes on behind it', show(go));
ok(is(goR.ran, ['the goal: ' + RO, 'the goal: ' + RO, 'the goal: ' + RO]), 'RED (not paused): its next turn begins at each end, and the message never', show(goR));
ok(is(gs.ran, ['the goal: ' + RO]) && is(gs.goals, ['active', 'paused']) && is(gs.said, ['goal-waits', 'goal-left-paused']) && (gsR.goals || []).length === 3, 'a Stop meanwhile leaves it paused, and says so; RED: it runs on behind the Stop', show([gs, gsR]));

console.log('③ picked while a row waits in the program\'s queue');
ok(ef.early === 0 && is(ef.ran, [`one: ${RO}`, `two: ${RO}`, 'three: readOnly m-a high']), 'an effort is told once that row has begun: the row runs as it was typed, the next message at the new one', show(ef));
ok(efR.early === 1 && (efR.ran || [])[1] === 'two: readOnly m-a high', 'RED (told at once): the row runs at what was picked behind it', show(efR));
ok(is(sty.early, []) && is(sty.told, ['friendly']) && is(styR.early, ['friendly']), 'a response style the same; RED (told at once): the row that was typed before it would have it', show([sty, styR]));

console.log('④ another conversation\'s message, a notice, one that jumps');
ok(is(th.ran, [`one: ${RO}`, `theirs: ${WIDE}`]) && is(th.said, ['queued']) && is(th.row, ['peer', 'other', false, false]) && th.results === 1 && is(th.left, []), 'another conversation\'s message waits as well, its sender told «queued» once; its words are not the person\'s to change', show(th));
ok(is(thR.ran, [`one: ${RO}`, `theirs: ${RO}`]), 'RED: in the program\'s queue it runs in what the program was told last', show(thR));
ok(is(ta.ran, [`one: ${RO}`]) && is(ta.said, ['queued', 'back: theirs']), 'taken out of the strip it does not run, and its words go back to its sender', show(ta));
ok(is(inn.ran, [`one: ${RO}`, 'steered into turn-1: a job ended']) && is(inn.said, ['steered']), 'a notice goes into the turn that runs, past a message that waits for a model of its own', show(inn));
ok(is(inW.ran, [`one: ${WIDE}`, 'two: dangerFullAccess m-b low', `a job ended: ${RO}`]) && is(inW.said, ['queued']), 'but not where that turn may do more than the mode that stood as the notice came: it runs in its own, behind what waited before it', show(inW));
ok((inWR.ran || [])[1] === 'steered into turn-1: a job ended', 'RED (not asked): it goes into the wider turn', show(inWR));
ok(is(ju.ran, [`one: ${WIDE}`, `theirs: ${RO}`]) && ju.stopped === 0 && is(ju.said, [{ level: 'now', did: 'ran', first: false }]), 'one that jumps, sent in a narrower mode than the program may still begin a row in: it stops nothing, is answered so, and runs in its own', show(ju));
ok(juR.stopped === 1, 'RED (not asked): it goes into the program\'s queue and the turn is stopped for it', show(juR));

console.log('⑤ the row in the strip');
ok(is(ve.said, ['steer waits-own', 'run-now waits-own', 'reorder waits-own', 'reorder waits-own', 'steer-all waits-own', 'edit empty-text', 'edit done', 'remove done']) && is(ve.rows, ['two, changed (waits with us)']), 'it is edited and taken out; it is not steered, not started by hand, not moved, and nothing changes for that', show(ve));
ok(is(ve.ran, [`one: ${RO}`, `two, changed: ${WIDE}`]) && ve.late === 'gone' && ve.lateDone === false && ve.sameId, 'it runs with the words it was given last, the one that was taken out does not; once it has begun its words are no longer changed', show(ve));
ok(veR.lateDone === true, 'RED (a row that is gone looked for no more): an edit of a turn that runs is taken', show(veR));
ok(is(nam.before, ['two: yolo true', 'three: default true']) && is(nam.out, ['two: yolo false', 'three: default true']) && is(namR.out, nam.before), 'each names the mode it runs in, and that it waits; it says so no more as its start goes out, before anybody can know whether it ran; RED (said once its turn began): the list still calls it one that waits', show([nam, namR]));
ok(is([nam.from, nam.caps], [['next-message'], 'next-message']), 'the wrapper says itself that a mode picked holds from the next message on: in its file and with each list', show(nam));
report();
