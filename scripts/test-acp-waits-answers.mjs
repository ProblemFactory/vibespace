#!/usr/bin/env node
// WHAT THE AGENT ANSWERS, AND WHAT WAITS FOR IT (row B-b79a; data/bin/acp-wrapper.js, «WHAT A MESSAGE RUNS UNDER»): a message that waits runs as it was typed or goes back, over the Agent Client Protocol, where a
// mode, a model and an effort are the session's and the agent is told of each between two prompts. The REAL wrapper over a stand-in agent (scripts/lib/acp-waits-world.mjs); every scene is judged by what RAN.
//   ① a mode the agent refuses, or never answers for   ② the mode a conversation was to begin in   ③ what the agent changes by itself; the effort of another model
// What is picked while something runs: test-acp-waits-its-mode. A red copy for each part.
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { acpWorld } from './lib/acp-waits-world.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const { ok, report } = checker();
const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url), { leftWaitingOf } = require(path.join(REPO, 'src/queue-putback.js'));
const { REAL, redOf, scene, typed, msg, m1, m2, m3, mode, model, effort, show, is } = acpWorld('acp-waits-answers');
const PLAN = 'plan m-a low', BUILD = 'build m-a low', peer = { type: 'peer-message', text: 'theirs', fromName: 'other', kind: 'peer' };

const refused = (file) => scene(file, { env: { REFUSE: 'plan' } }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(mode('plan'), m2, { ...peer }, m3); await s.readOn(); await s.ends(); await s.until(() => s.ran().length > 1 || s.of('queue_dropped').length > 1, 'what becomes of them'); await s.readOn();
  return { back: s.of('queue_dropped').map((r) => `${r.by}: ${r.items.map((i) => i.text).join()}`), said: s.said('not-sent').map((n) => n.modeNotHad), peers: s.of('peer_result').map((r) => `${r.ok} ${r.text || ''}`), chip: (s.of('config').at(-1) || s.of('session').at(-1)).mode, over: s.said('rejected').some((n) => n.modeRefused === 'plan'), left: s.rows(), ends: s.of('prompt_end').slice(0, 2) }; });
const harmless = (file) => typed(file, { mode: 'plan', env: { REFUSE: 'build' } }, [mode('build'), m2], 1);
/** the wide mode is picked, taken and never answered for; then the narrow one again */
const silent = (file) => scene(file, { env: { SILENT: 'build', ACP_WEBUI_SET_ANSWER_MS: '1500', HAS: 'plan' } }, async (s) => { await s.piece(mode('build')); await s.until(() => s.said('rejected').length > 0, 'the end of the wait'); await s.piece(m1); await s.begins(1); return {}; });
const never = (file) => scene(file, { env: { SILENT: 'plan', ACP_WEBUI_SET_ANSWER_MS: '1500' } }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(mode('plan'), m2); await s.until(() => s.said('rejected').length > 0, 'the end of the wait'); await s.ends(); await s.orNever(() => s.of('queue_dropped').length > 0 || s.ran().length > 1, 6000); return { back: s.of('queue_dropped').length }; });
/** it takes the narrow mode, and goes back to the wide one by itself in the same breath */
const back = (file) => scene(file, { env: { BEHIND: 'build' } }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(mode('plan'), m2); await s.readOn(); await s.ends(); await s.until(() => s.of('queue_dropped').length > 0 || s.ran().length > 1, 'what becomes of it'); return { back: s.of('queue_dropped').map((r) => `${r.by}: ${r.items.map((i) => i.text).join()}`) }; });
/** another model is picked, taken and never answered for; then a message */
const unsaid = (file) => scene(file, { env: { SILENT: 'm-b', ACP_WEBUI_SET_ANSWER_MS: '1500' } }, async (s) => { await s.piece(model('m-b')); await s.until(() => s.said('rejected').length > 0, 'the end of the wait'); await s.piece(m1); await s.begins(1); return { line: s.said('rejected')[0].text }; });
/** typed before the session was there, and it does not take the mode it was to begin in */
const begins = (file, env = { REFUSE: 'plan' }, first = 'plan') => scene(file, { mode: first, env: { ...env, WAITS: '1' } }, async (s) => { await s.piece(m1); await s.until(() => leftWaitingOf(s.meta()), 'the file'); const left = leftWaitingOf(s.meta()).items.map((i) => i.text); s.opens(); await s.until(() => s.of('queue_changed').length > 0, 'the start'); await s.until(() => s.of('queue_dropped').length > 0 || s.ran().length > 0, 'what becomes of it'); await s.piece(m2); await s.begins(1); return { back: s.of('queue_dropped').map((r) => r.items.map((i) => i.text).join()), left }; });
const moved = (file, o) => scene(file, { mode: o.mode ? 'plan' : 'build' }, async (s) => { const own = s.asked().length; await s.piece(m1); await s.begins(1); await s.piece(m2); await s.moves(o); const c = s.of('config').at(-1); await s.on(); return { chip: `${c.model} ${c.mode}`, then: s.asked().slice(own) }; });
/** an effort of the first model, a message; the second model, a message; the first model again, a message */
const itsOwn = (file) => typed(file, {}, [effort('high'), m2, model('m-b'), m3, model('m-a'), msg('m4', 'four')], 3);
const itsEffort = (file) => typed(file, {}, [model('m-b'), m2], 1), picked = () => scene(REAL, {}, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(effort('high'), model('m-b'), m2, effort('max'), m3); await s.readOn(); await s.on(); await s.on(); await s.readOn(); return { said: s.said('rejected').length }; });   // (`readOn`: that it runs is read from the agent's file, what the wrapper said of it from the pipe, which may be behind)

/** an effort is asked for and never answered; then another model, and a message */
const lost = (file) => scene(file, { env: { SILENT: 'high', ACP_WEBUI_SET_ANSWER_MS: '1500' } }, async (s) => { await s.piece(effort('high')); await s.until(() => s.said('rejected').length > 0, 'the end of the wait'); await s.piece(model('m-b')); await s.readOn(); await s.piece(m1); await s.begins(1); return {}; });

/** most of a scene is a wait for something that must not come: ② and ③ run while ① does, each group behind the one before it */
const later = (async () => [
  await Promise.all([begins(REAL), begins(redOf('its-own', ['...(row && startMode ? { mode: startMode } : {})', ''])), begins(REAL, { BEHIND: 'build' }), begins(redOf('taken-at-its-word', ['(!begun || !WAITS.noWider(stands.mode, begun))', '!begun']), { BEHIND: 'build' })]),
  await Promise.all([begins(REAL, { CALLS: 'plan=build' }), begins(redOf('any-word', ['itsWordFor(initialMode, took) && took', 'took']), { CALLS: 'plan=build' }), begins(REAL, { CALLS: 'asis=build' }, 'asis')]),
  await Promise.all([moved(REAL, { model: 'm-b' }), moved(redOf('stays-behind', ["    if (k !== 'mode') for (const as of rows)", '    if (false) for (const as of rows)']), { model: 'm-b' }), moved(REAL, { mode: 'build' }),
  moved(redOf('mode-too', ["    if (k !== 'mode') for (const as of rows) if (as[k] === was && (k === 'model' ||", "    for (const as of rows) if (as[k] === was && (k !== 'effort' ||"]), { mode: 'build' }), itsEffort(REAL), itsEffort(redOf('its-old-effort', ["  if (k === 'model' && stands.effort === has.effort) stands.effort = null;", "  if (false) stands.effort = null;"])), picked()]),
  await Promise.all([itsOwn(REAL), itsOwn(redOf('any-model', [".filter((as) => k === 'model' || (!unsure.has('model') && as.model === has.model))", ''])), lost(REAL), lost(redOf('blank', ['unsure.add(k); }', "has[k] = ''; }"]))]),
])();
const beside = Promise.all([back(REAL), back(redOf('behind-its-answer', ['if (at) at(v);', 'if (at) queueMicrotask(() => at(v));'])), unsaid(REAL), unsaid(redOf('as-refused', ["refusedPick(k, v, words, 'rejected'); unsure.add(k); }", "refusedPick(k, v, words, 'rejected'); }"]))]);
for (const x of [later, beside]) x.catch(() => { });   // said where it is read
console.log('① a mode the agent refuses, or never answers for');
const [r, rRun, h, si, siRed, nv] = await Promise.all([refused(REAL), refused(redOf('runs-anyway', ['  if (as.mode && !noMoreThan(as.mode)) return false;\n', ''])), harmless(REAL), silent(REAL), silent(redOf('forgotten', ['const noMoreThan = (mode) => [has.mode, ...unanswered]', 'const noMoreThan = (mode) => [has.mode]'])),
  never(REAL)]);
ok(is(r.ran, [`one: ${BUILD}`]) && r.back?.length === 2, `a message typed in a narrower mode that the agent refuses does not run in the wider one: ${r.ran.join(' · ')}`, show(r));
ok(r.back?.some((b) => b === 'mode: two') === true && r.said?.includes('plan') === true && r.peers?.some((p) => p === 'false theirs') === true && r.chip === 'build' && r.over === true && r.left?.length === 0, `its words come back to the box, a line says which mode was not to be had, another conversation's message goes back to its sender, and the window shows the mode there is: ${show(r)}`, show(r));
// …and the page draws no «Interrupted» for it: nothing ran. One that a Stop ended is drawn as ever
const PAGE = 'src/acp-message-manager.js', cards = (file, recs) => new (require(file).AcpMessageManager)('s').convertHistory(recs || []).filter((x) => x.status === 'interrupted').length;
const drawn = (file) => [cards(file, r.ends), cards(file, (r.ends || []).map(({ began, ...x }) => x))], dw = drawn(path.join(REPO, PAGE)), dwRed = drawn(mutantCopies('acp-waits-answers-page', REPO).write(PAGE, anchored(fs.readFileSync(path.join(REPO, PAGE), 'utf8'), 'rec.began !== false && ', '', 'drawn-all-the-same'), 'drawn-all-the-same'));
ok(is(r.ends?.map((e) => [e.stopReason, e.began]), [['end_turn', undefined], ['cancelled', false]]) && is(dw, [0, 1]) && is(dwRed, [1, 1]), `its end says that it never began, so the conversation shows no «Interrupted» (a Stop's end is drawn): ${show(dw)}; RED: ${show(dwRed)}`, show({ ends: r.ends, dw, dwRed }));
ok(rRun.ran?.includes(`two: ${BUILD}`) === true, `RED (it runs on what is there): ${show(rRun.ran)}`, show(rRun));
ok(is(h.ran, [`one: ${PLAN}`, `two: ${PLAN}`]), `a WIDER mode that is refused stops nothing: the message runs in the narrower one: ${show(h.ran)}`, show(h));
ok(is(si.ran, [`one: ${PLAN}`]) && is(siRed.ran, [`one: ${BUILD}`]), `a wide mode asked for and never answered for may have been taken: the next message, in the narrow one, is not sent before the agent has said that one: ${show(si.ran)}; RED (taken for not taken): ${show(siRed.ran)}`, show({ si, siRed }));
const [bk, bkRed, us, usRed] = await beside;
ok(is(bk.ran, [`one: ${BUILD}`]) && is(bk.back, ['mode: two']) && is(bkRed.ran?.at(-1), `two: ${BUILD}`), `what the agent says right behind its answer is newer than the answer: it left the narrow mode again, and the message typed in it goes back: ${show(bk)}; RED (the answer last): ${show(bkRed.ran)}`, show({ bk, bkRed }));
ok(is(us.ran, [`one: ${BUILD}`]) && is(us.asked, ['model m-b', 'model m-a']) && us.line?.includes('was not answered for') === true && is(usRed.ran, ['one: build m-b mid']), `a model that was never answered for may have been taken: what stands is told before the next message: ${show(us)}; RED (taken for refused): ${show(usRed.ran)}`, show({ us, usRed }));
ok(nv.back === 1 && nv.ran.length === 1, `a narrow one that is never answered for: the message goes back: ${show(nv)}`, show(nv));

/** it took the narrow mode, went back to the wide one for the message typed in that, and refuses the narrow one from then on; a message, and the wide one picked by hand */
const noWayBack = (file) => scene(file, { env: { ONCE: 'plan' } }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(m2, mode('plan')); await s.until(() => s.said('command_applied').length > 0, 'the narrower mode'); await s.on(); await s.ends(); await s.until(() => s.said('rejected').length > 0, 'its refusal'); await s.piece(m3);
  await s.until(() => s.of('queue_dropped').length > 0 || s.ran().length > 2, 'what becomes of it'); await s.orNever(() => s.said('rejected').length > 2, 1500); const c = s.of('config').at(-1), n = s.said('rejected').length, back = s.of('queue_dropped').map((x) => `${x.by}: ${x.items.map((i) => i.text).join()}`); if (back.length) { await s.piece(mode('build'), msg('m4', 'four')); await s.begins(3); } return { chip: `${c.mode}, in ${c.modeRuns || 'it'}`, back, n }; });
/** the wide mode is asked for, taken and never answered for; then the agent answers for a model, and names the mode it is in beside it */
const saidBeside = (file) => scene(file, { env: { SILENT: 'build', ACP_WEBUI_SET_ANSWER_MS: '1500', HAS: 'plan' } }, async (s) => { await s.piece(mode('build')); await s.until(() => s.said('rejected').length > 0, 'the end of the wait'); await s.piece(model('m-b')); await s.until(() => s.said('command_applied').length > 0, 'the model'); await s.readOn(); const chip = s.of('config').at(-1).mode; await s.piece(m1); await s.begins(1); return { chip }; });
/** two models, one after the other, and neither is answered for */
const twoUnsaid = (file) => scene(file, { env: { SILENT: 'm-b,m-c', ACP_WEBUI_SET_ANSWER_MS: '1500' } }, async (s) => { await s.piece(model('m-b')); await s.until(() => s.said('rejected').length > 0, 'the end of the first wait'); await s.piece(model('m-c')); await s.until(() => s.said('rejected').length > 1, 'the end of the second'); await s.piece(m1); await s.begins(1); return {}; });
/** a message typed in the wide mode for another model begins under the narrow one, and is stopped while the agent is asked for that model */
const stoppedAsk = (file) => scene(file, { env: { HOLD: '1' } }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(model('m-b'), m2, mode('plan')); await s.until(() => s.asked().length === 1, 'the narrower mode'); s.answers(); await s.until(() => s.said('command_applied').length > 0, 'its answer'); await s.ends(); await s.until(() => s.asked().length === 2, 'the model');
  await s.piece({ type: 'interrupt' }); s.answers(); await s.orNever(() => s.asked().length > 2, 1500); return { back: s.of('queue_dropped').map((x) => `${x.by}: ${x.items.map((i) => i.text).join()}`) }; });
const [nb, nbRed, nbAgain, sb, sbRed, tu, tuRed, sa, saRed] = await Promise.all([noWayBack(REAL), noWayBack(redOf('stands-wide', ["as[k] = (k === 'mode' && took) || has[k];", 'as[k] = has[k];'])), noWayBack(redOf('asked-for-ever', [" && !(k === 'mode' && noMore === stands.mode)) await tell(", ') await tell('])),
  saidBeside(REAL), saidBeside(redOf('its-own-move', ["    if (out === k || (out === 'model' && k === 'effort') || (k === 'mode' && unanswered.has(v))) continue;", "    if (out ? out === k || (out === 'model' && k === 'effort') : k === 'mode' && unanswered.has(v)) continue;"])),
  twoUnsaid(REAL), twoUnsaid(redOf('any-second', ['!unsure.has(k) || v !== has[k])', '!unsure.has(k))'])), stoppedAsk(REAL), stoppedAsk(redOf('asks-on', ['if (!q.cancelled && differs(as, k))', 'if (differs(as, k))']))]);
ok(is([nb.ran, nb.back, nb.chip], [[`one: ${BUILD}`, `two: ${BUILD}`, `four: ${BUILD}`], ['mode: three'], 'plan, in build']) && is(nbRed.ran, [`one: ${BUILD}`, `two: ${BUILD}`, `three: ${BUILD}`]), `behind a message of the wide mode the agent refuses the narrow one it had taken before: that one goes on standing, the window says which one the agent is in, and a message typed in it goes back; the wide one holds again once a person picks it: ${show(nb)}; RED (what it has stands): ${show(nbRed.ran)}`, show({ nb, nbRed }));
ok(nb.n === 2 && nbAgain.n > 2, `…and it is asked again as the next message begins, not over and over: refused ${nb.n} times; RED: ${nbAgain.n}`, show({ nb, nbAgain }));
ok(is([sb.chip, sb.ran], ['plan', ['one: plan m-b mid']]) && is(sbRed.ran, ['one: build m-b mid']), `the wide one that was never answered for, named beside the answer for a model, is no move of the agent's own: the narrow one stands, and the message runs in it: ${show(sb)}; RED: ${show(sbRed)}`, show({ sb, sbRed }));
ok(is(tu.asked, ['model m-b', 'model m-c', 'model m-a']) && is(tu.ran, [`one: ${BUILD}`]) && is(tuRed.ran, ['one: build m-c own']), `two models that were never answered for: neither is taken for had, and what stands is told before the message: ${show(tu.asked)}; RED (the second is): ${show(tuRed.ran)}`, show({ tu, tuRed }));
ok(is([sa.asked, sa.back], [['mode plan', 'model m-b'], ['stop: two']]) && is(saRed.asked?.slice(2, 3), ['mode build']), `stopped while the agent is asked for the first of them, a message's wide mode is not asked for any more: ${show(sa)}; RED: ${show(saRed.asked)}`, show({ sa, saRed }));

console.log('② the mode a conversation was to begin in');
const [[b, bRed, bl, blRed], [bo, boRed, bn], [mm, mmRed, mo, moRed, e, eRed, pk], [ow, owRed, lo, loRed]] = await later;
ok(is(b.back, ['one']) && is(b.ran, [`two: ${BUILD}`]) && is(b.left, ['one']), `what was typed before the conversation was there goes back where the agent does not take its mode; what is typed then runs in the mode it has: ${show(b)}`, show(b));
ok(bRed.ran?.[0] === `one: ${BUILD}`, `RED (typed under whatever the agent had): ${show(bRed.ran)}`, show(bRed));
ok(is(bl.back, ['one']) && is(bl.ran, [`two: ${BUILD}`]) && blRed.ran?.[0] === `one: ${BUILD}`, `the same where it takes that mode and leaves it for the wide one in the same breath: ${show(bl)}; RED (its answer alone): ${show(blRed.ran)}`, show({ bl, blRed }));

ok(is(bo.back, ['one']) && is(bo.ran, [`two: ${BUILD}`]) && boRed.ran?.[0] === `one: ${BUILD}` && is(bn.back, []) && bn.ran?.[0] === `one: ${BUILD}`, `the same where it says yes and then has another of its modes: ${show(bo)}; RED (any word is taken for that mode): ${show(boRed.ran)}; asked for a name that is none of its own, it runs in the one it names: ${show(bn.ran)}`, show({ bo, boRed, bn }));

console.log('③ what the agent changes by itself');
ok(is(mm.ran.at(-1), 'two: build m-b mid') && is(mm.then, []) && mm.chip === 'm-b build' && is(mmRed.then, ['model m-a']), `a model it moves to is followed by what waits: ${mm.ran.at(-1)}; RED: it is asked back: ${show(mmRed.then)}`, show({ mm, mmRed }));
ok(is(mo.ran.at(-1), `two: ${PLAN}`) && is(moRed.ran.at(-1), `two: ${BUILD}`), `a mode is not: a message typed in the narrow one runs in it: ${mo.ran.at(-1)}; RED: ${moRed.ran?.at(-1)}`, show({ mo, moRed }));
ok(is(e.ran.at(-1), 'two: build m-b mid') && is(e.asked, ['model m-b']) && is(eRed.asked, ['model m-b', 'effort low']), `another model comes with an effort of its own, the last one's is not asked of it: ${show(e.asked)}; RED: ${show(eRed.asked)}`, show({ e, eRed }));
ok(is(pk.ran, [`one: ${BUILD}`, 'two: build m-b mid', 'three: build m-b max']) && pk.said === 1, `an effort picked before the model, which that model has not, is said to be refused, and one picked behind it is had: ${pk.ran.join(' · ')}`, show(pk));

ok(is(lo.ran, ['one: build m-b mid']) && is(lo.asked, ['effort high', 'model m-b']) && is(loRed.asked?.at(-1), 'effort low'), `an effort that was never answered for, then another model: the first model's is not asked of the second: ${show(lo.asked)}; RED (what the agent had, forgotten): ${show(loRed.asked)}`, show({ lo, loRed }));
ok(is(ow.ran, [`one: ${BUILD}`, 'two: build m-a high', 'three: build m-b mid', 'four: build m-a high']) && owRed.ran?.at(-1) === 'four: build m-a low', `an effort one model has not is taken from the messages for that model alone: ${ow.ran.join(' · ')}; RED: ${owRed.ran?.at(-1)}`, show({ ow, owRed }));
report();
