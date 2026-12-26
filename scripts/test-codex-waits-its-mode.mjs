#!/usr/bin/env node
// A CODEX MESSAGE THAT WAITS RUNS AS IT WAS TYPED (row B-b79a; data/bin/codex-chat-wrapper.js, «A MESSAGE THAT WAITS RUNS AS IT WAS TYPED»). The REAL wrapper
// over a stand-in program that keeps a queue of its own (scripts/lib/codex-waits-world.mjs); every scene is judged by what RAN. The order of what waits: test-codex-waits-line; that none is lost: test-codex-waits-left
//   ① which messages the program's own queue takes, and which wait with the wrapper; all that is typed behind one that waits stands behind it
//   ② the gap: the program's rows first, by hand where it begins none; a program that has no queue; a start that is refused, or not answered; a goal that goes on by itself, and one that cannot be paused
//   ③ what is picked while rows wait in the program's queue: an effort, a style   ④ another conversation's message, a notice, one that jumps
//   ⑤ the row in the strip: edited, taken out, not moved, not steered; it names the mode it runs in; the wrapper says itself from when on a mode picked holds   ⑥ a turn that is due and does not come (row B-0f81)
//   ⑦ a compaction asked for by a message is said to be done once, when it is (row B-18d9)
// A red copy for each part.
import './scratch.mjs';
import { checker } from './lib/check.mjs';
import { waitsWorld } from './lib/codex-waits-world.mjs';

const { ok, report } = checker();
const { redOf, REAL, DUE, dueOf, scene, msg, m1, m2, m3, mode, op, peer, notice, RO, WIDE, show, is, typed, NO_WAIT, over } = await waitsWorld('codex-waits-its-mode');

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

/** a goal's turn runs in the widest mode; `does`: what this copy is to do with a narrower message typed behind its end: it 'waits', it 'runs', or it goes 'into' the next turn, begun and not said yet */
const wide = (play, env = {}) => (file, does) => scene(file, { mode: 'yolo', env }, async (s) => { await s.piece({ type: 'set-goal', goal: 'g' }); await s.begins(1); return (await play(s, does)) || {}; });
/** the program says that the goal's next turn began (`unsaid`) once that message is held, and never where it has gone into it: which of the two is heard first is the scene's, not the machine's */
const behindIt = async (s, does, pauses = false) => {   // `pauses`: the goal is active, so it is paused for the message that waits; ended before that, the turn is followed by one more of the goal
  const into = () => s.ran().some((l) => l.startsWith('INTO')), held = () => { try { return s.meta().left.items.some((i) => i.text === 'two'); } catch { return false; } };
  await s.piece(mode('read-only'), m2); await s.until(() => into() || (does === 'waits' && held()), `two, which ${does}`); if (does === 'waits') await s.orNever(into, 300);   // (held for that turn, not for a moment)
  if (!into()) { s.unsaid(false); await s.until(() => s.events('task_started').length > 1 && s.rows().length === 1, 'two, listed'); if (pauses) await s.until(() => s.events('wrapper_says').some((r) => r.code === 'goal-waits'), 'the goal\'s pause, answered and read'); await s.turnEnds(); await s.until(() => s.ran().length === 3); }
};
/** a goal's turn that failed, and the program's word on the goal behind it, `before` the two and `behind` them */
const failed = (before = async () => { }, env = {}, behind = () => { }) => wide(async (s, does) => { await before(s); await s.its('fails'); await s.its('word'); behind(s); await s.piece(mode('read-only'), m2); const ran = () => s.ran().length > 1; if (does === 'runs') await s.until(ran, 'two'); else await s.orNever(ran, 2500); }, env);
const stop = async (s) => { s.unsaid(true); await s.piece({ type: 'interrupt' }); await s.until(() => s.ran().length === 2); }, othersWord = (it) => wide(async (s, does) => { await stop(s); if (it) await s.its(it); await behindIt(s, does, !it); });
const theirRow = wide(async (s, does) => { s.unsaid(true); await s.its('row'); await s.until(() => s.rows().length === 1); await s.its('fails'); await s.until(() => s.ran().length === 2 && !s.rows().length); await s.its('word'); await behindIt(s, does); });
/** the program answers the question for its queue no more: nobody knows whether a row waits there */
const notRead = async (s) => { const n = s.asked('thread/queue/list').length; s.unread(true); await s.its('row'); await s.until(() => s.asked('thread/queue/list').length > n); };
/** the answer to a question for that queue comes behind the word */
const listLate = failed(async (s) => { const n = s.asked('thread/queue/list').length; s.lists(true); await s.its('changes'); await s.until(() => s.asked('thread/queue/list').length > n); }, {}, (s) => s.lists(false));
/** …and one asked for long before was refused, once */
const listOnce = failed(async (s) => { const n = s.asked('thread/queue/list').length; s.unread(true); await s.its('changes'); await s.until(() => s.asked('thread/queue/list').length > n); await s.readOn(); s.unread(false); });
/** a command of ours was sent while that turn ran, and has not run yet */
const command = failed(async (s) => { await s.piece(msg('c1', '/compact')); await s.until(() => s.asked('thread/compact/start').length > 0, 'the command'); await s.piece({ type: 'set-thread-name', name: 'behind it' }); await s.until(() => { try { return s.meta().threadName === 'behind it'; } catch { return false; } }, 'its answer, read, for the one behind it is'); });
/** a compaction asked for by a message, from the first word of it to its end */
const compacts = (file) => scene(file, { mode: 'read-only', env: { COMPACTS: '1' } }, async (s) => { await s.piece(msg('c1', '/compact')); await s.until(() => s.events('task_complete').length > 0, 'its end'); return { said: s.all().map((e) => e.type).filter((x) => ['compact_started', 'task_started', 'context_compacted', 'task_complete'].includes(x)) }; });

/** …a start of the row before it that the program does not answer (here a tenth of a second is waited for that) is no refusal */
const MUTE = ['queuedSubmissionId: programRows[0].id }, 15000)', 'queuedSubmissionId: programRows[0].id }, 100)'];
const muted = (file) => scene(file, { mode: 'read-only', env: { NO_DRAIN: '1' }, long: true }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(m2); await s.until(() => s.rows().length === 1); await s.piece(mode('yolo'), m3); await s.until(() => s.rows().length === 2); s.mute(true); await s.turnEnds(); await s.until(() => s.asked('thread/queue/start').length > 4); await s.readOn(); const said = s.events('wrapper_says').map((r) => r.code); s.mute(false); await s.begins(2); await s.on(); return { said }; });

const NOT_PAUSED = ['    await goalWaits(row);\n', ''], NO_PLACE = ['    if (!frame.linkTurn) lineUp(frame);\n  }\n  return !(frame.steers && frame.steers()) && !gapStands(frame);', '  }\n  return !(frame.steers && frame.steers()) && !gapStands(frame);'];
const [pl, wi, wiR, be, beR, na, naR, mo, moR, bh, bhR, nq, nqR, re, go, goR, gs, gsR, ef, efR, th, thR, ta, inn, inW, inWR, ju, juR, ve, veR, sty, styR, nam, namR, fa, faR, ll, llR, lo, loR, cm, cmR, nr, nrR, sg, sgR, pg, pgR, bg, bgR, mu, muR, tr, trR, cp, cpR] = await Promise.all([
  plain(), wider(REAL), wider(redOf('all-queued', NO_WAIT)), behind(REAL), behind(redOf('no-place', NO_PLACE)), narrower(REAL), narrower(redOf('told-is-had', ['toldAt === tells && !otherwise', '!otherwise'])), model(REAL, 2), model(redOf('picks-in-line', ['    if (command && !turnOfItsOwn) {', '    if (command && false) {'])),
  byHand(redOf('soon', SOON)), byHand(redOf('soon-not-by-hand', SOON, ['else if (idle() && begun === turnsBegunCount && programRows.length) await starting(', 'else if (false) await starting('])), noQueue(REAL), noQueue(redOf('no-door', ['const noQueueDoor = (e) => ', 'const noQueueDoor = (e) => false && ('], ["|method not found/i.test(String(e.message || '')));", "|method not found/i.test(String(e.message || ''))));"])), refused(),
  goal(REAL, goalGoesOn), goal(redOf('goal-runs', NOT_PAUSED), (s) => (async () => { await s.on(); await s.on(); return { goals: s.asked('thread/goal/set').map((p) => p.status) }; })()), goal(REAL, goalStops), goal(redOf('goal-again', ['  goalKept();\n  if (!rows.length) return;\n', '  if (!rows.length) return;\n'], ['if (row.stopped) goalKept(); else goalGoesOn();', 'goalGoesOn();']), goalStops),
  effort(REAL), effort(redOf('effort-at-once', ['    if (meta.threadId && rowsWait()) owed = true;', '    if (false) owed = true;'])), theirs(REAL), theirs(redOf('peer-queued', NO_WAIT)), taken(),
  into(REAL, 'read-only', ''), into(REAL, 'yolo', 'read-only'), into(redOf('steers-all', [' && noWider(turnPolicy || widestTold(), as.permission) : null;', ' : null;']), 'yolo', 'read-only'), jump(REAL), jump(redOf('jumps-all', ["[startPolicy, theirWide])].some((p) => p && !noWider(p, c.as.permission))) {", '[startPolicy, theirWide])].some(() => false)) {'])),
  verbs(REAL), verbs(redOf('late-edit', ['heldRows.find((r) => r.id === id && !r.begins)', 'heldRows.find((r) => r.id === id)'], ['const row = heldRows.find((r) => r.id === id)', "const row = heldRows.find((r) => r.id === id) || (op === 'edit' ? { text: '', files: [] } : null)"])),
  style(REAL), style(redOf('style-at-once', ['    const later = rowsWait();\n', '    const later = false;\n'])), named(REAL), named(redOf('says-it-late', ['writeMetaNow(); sayRow(row); }\n/** the pause', 'writeMetaNow(); }\n/** the pause'])),
  failed()(DUE, 'runs'), failed()(dueOf('goal-unheard', ['    goalOver();\n    scheduleMeta();', '    scheduleMeta();']), 'waits'), listLate(DUE, 'runs'), listLate(dueOf('word-once', ['tellOwed(); goalOver(); }', 'tellOwed(); }']), 'waits'),
  listOnce(DUE, 'runs'), listOnce(dueOf('not-asked-again', ['if (dueByGoal && listRead < listsAsked) refreshQueue();', '']), 'waits'), command(DUE, 'waits'), command(dueOf('command-uncounted', [" && ![...commandOut.values()].some((c) => !c.counted);", ';']), 'runs'),
  failed(notRead, { NO_DRAIN: '1' })(DUE, 'waits'), failed(notRead, { NO_DRAIN: '1' })(dueOf('unread-is-empty', [' || (listRead < listsAsked && !listRefused)) return;', ') return;']), 'runs'),
  othersWord('')(DUE, 'waits'), othersWord('')(dueOf('none-behind-a-stop', ['    if (nextTurnDue()) beginDue();', "    if (status !== 'interrupted' && nextTurnDue()) beginDue();"]), 'into'),
  othersWord('pauses')(DUE, 'waits'), othersWord('pauses')(dueOf('paused-is-over', ["(status === 'failed' || status === 'error') && goalAlone();", 'goalAlone();'], ["!['blocked', 'usageLimited', 'budgetLimited'].includes(meta.goalStatus)", "meta.goalStatus === 'active'"]), 'into'), othersWord('blocks')(DUE, 'waits'), othersWord('blocks')(dueOf('any-end', ["(status === 'failed' || status === 'error') && goalAlone();", 'goalAlone();']), 'into'),
  muted(redOf('mute', SOON, MUTE)), muted(redOf('mute-refuses', SOON, MUTE, ['if (e.rpcCode === undefined && ++unheard === 3)', 'if (false)'], ['if (e.rpcCode !== undefined && ++refused === 3)', 'if (++refused === 3)'])),
  theirRow(DUE, 'waits'), theirRow(dueOf('queue-unheard', ['{ dueByGoal = false; refreshQueue(); return; }', '{ refreshQueue(); return; }']), 'into'),
  compacts(REAL), compacts(redOf('said-at-the-answer', ["await request('thread/compact/start', { threadId: meta.threadId }, 300000);", "await request('thread/compact/start', { threadId: meta.threadId }, 300000); emitTaskEvent('context_compacted', { source: 'rpc' });"])),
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
ok(is(mu.said, ['waits-unanswered']) && is(mu.ran, [`one: ${RO}`, `two: ${RO}`, `three: ${WIDE}`]) && is(muR.said, ['row-refused']), 'a program that does not answer that start has refused nothing: it is asked again, and at the third time «it does not answer» is said, once; RED (taken for a refusal): «it refuses each time»', show([mu, muR]));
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

console.log('⑥ a turn that is due and does not come');
const GOAL = `the goal: ${WIDE}`, WAITED = [GOAL, GOAL, `two: ${RO}`], INTO = (r) => !r.threw && (r.ran || []).includes('INTO turn-2: two');
ok(is(fa.ran, [GOAL, `two: ${RO}`]) && is(faR.ran, [GOAL]) && !faR.threw, 'a goal\'s turn fails, and behind its end the program says that the goal is blocked: nothing is due any more, what is typed then begins at once; RED (that word not heard): it waits for nothing', show([fa, faR]));
ok(is(ll.ran, [GOAL, `two: ${RO}`]) && is(llR.ran, [GOAL]) && !llR.threw, 'the same where that word comes while a question for the program\'s queue is out: it ends as the queue was read; RED (not looked at again): it waits for nothing', show([ll, llR]));
ok(is(lo.ran, [GOAL, `two: ${RO}`]) && is(loR.ran, [GOAL]) && !loR.threw, 'the same where a question asked before was refused: it is asked again as the turn fails; RED (not asked): it waits for nothing', show([lo, loR]));
ok(is(cm.ran, [GOAL]) && !cm.threw && is(cmR.ran, [GOAL, `two: ${RO}`]), 'a command of ours that has not run yet may begin a turn, whatever the goal does: the wait stands; RED (not looked for): it ends', show([cm, cmR]));
ok(is(nr.ran, [GOAL]) && !nr.threw && is(nrR.ran, [GOAL, `two: ${RO}`]), 'where the program\'s queue could not be read nobody knows what waits there: the wait stands; RED (taken for an empty one): it ends', show([nr, nrR]));
ok(is(sg.ran, WAITED) && INTO(sgR), 'behind a Stop the goal stays active, and its next turn was begun and is not said yet: a narrower message waits for it, and has a turn of its own; RED (nothing due behind a Stop): it goes into the wider turn', show([sg, sgR]));
ok(is(pg.ran, WAITED) && INTO(pgR), 'the same where another client pauses the goal meanwhile: that says nothing of a turn begun before it; RED (heard behind any end, and paused counts as over): into the wider turn', show([pg, pgR]));
ok(is(bg.ran, WAITED) && INTO(bgR), 'the same where another client says that the goal is blocked: only behind a turn that failed is that the program\'s word; RED (heard behind any end): into the wider turn', show([bg, bgR]));
ok(is(tr.ran, [GOAL, `another client: ${WIDE}`, `two: ${RO}`]) && INTO(trR), 'a row of another client waits as the goal\'s turn fails: the program takes and begins it, blocked goal or not, and the wait stands; RED (the queue\'s change not heard): into the wider turn', show([tr, trR]));
console.log('⑦ a compaction');
ok(is(cp.said, ['compact_started', 'task_started', 'context_compacted', 'task_complete']) && cpR.said?.filter((x) => x === 'context_compacted').length === 2, 'the program answers the command at once and compacts after that: it is said to be done once, inside its own turn; RED (said at the answer too, as before): twice', show([cp, cpR]));
report();
