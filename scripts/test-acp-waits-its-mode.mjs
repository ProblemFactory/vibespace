#!/usr/bin/env node
// A MESSAGE THAT WAITS RUNS AS IT WAS TYPED, over the Agent Client Protocol too (row B-b79a; data/bin/acp-wrapper.js, «WHAT A MESSAGE RUNS UNDER»). There a mode, a model and an effort
// are the session's and a prompt names none, so the agent is told in between (the rule itself: src/waits-as-typed.js, scripts/test-waits-as-typed.mjs). The REAL wrapper over a stand-in agent (scripts/lib/acp-waits-world.mjs); every scene is judged by what RAN.
//   ① what is picked while something runs   ② a narrower mode, and a message that was typed under the wider one   ③ a mode whose order nobody knows   ④ the words of the page
// A mode the agent refuses or never answers for, and what it changes by itself: test-acp-waits-answers; nothing that waits is lost: test-acp-waits-left. A red copy for each part.
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { acpWorld } from './lib/acp-waits-world.mjs';

const { ok, report } = checker();
const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url);
const { REAL, redOf, scene, typed, m1, m2, m3, mode, model, show, is } = acpWorld('acp-waits-its-mode');
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), PLAN = 'plan m-a low', BUILD = 'build m-a low';

const NO_SECOND_LOOK = [' && !mustWait(k, v) ? tell(k, v)', ' ? tell(k, v)'];
const wider = (file, o = {}) => typed(file, { mode: 'plan', ...o }, [m2, mode('build'), m3], 2);
const others = (file) => typed(file, {}, [m2, model('m-b'), m3], 2);
const narrower = (file, o = {}) => typed(file, o, [mode('plan'), m2], 1);
/** typed in the wide mode, and a narrower one is picked behind it; then nothing waits any more */
const older = (file) => scene(file, {}, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(m2, mode('plan')); await s.until(() => s.asked().length > 0, 'the narrower mode'); await s.readOn(); const rows = s.rows(); await s.on(); await s.readOn(); const told = s.said('runs-as-sent'), said = told.length, sure = told.at(-1)?.text.includes('is wider than') === true && !told.at(-1).mayAllowMore; await s.ends(); await s.orNever(() => s.asked().length > 2, 3000); return { rows, said, sure }; });
/** picked while one message runs and none waits behind it */
const idle = (file) => scene(file, { mode: 'plan' }, async (s) => { const own = s.asked().length; await s.piece(m1); await s.begins(1); await s.piece(model('m-b'), mode('build')); await s.readOn(); const c = s.of('config').at(-1), early = s.asked().slice(own); await s.ends(); await s.until(() => s.asked().length > own + 1, 'both'); return { chip: `${c.model} ${c.mode}`, early, then: s.asked().slice(own) }; });
const unknown = (file) => typed(file, { order: '' }, [mode('plan'), m2, mode('other'), m3], 2);
/** two narrower modes, and the first again, with an agent slow to answer: a message in the narrowest has begun by the time its turn comes */
const overtaken = (file) => scene(file, { order: 'plan < build < other', env: { HAS: 'other', HOLD: '1' } }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(mode('build')); await s.until(() => s.asked().length === 1, 'the first'); await s.piece(mode('plan'), m2); await s.ends(); await s.readOn(); await s.piece(mode('build')); await s.readOn();
  s.answers(); await s.until(() => s.asked().length === 2, 'the second'); s.answers(); await s.begins(2); await s.orNever(() => s.asked().length > 2); return { early: s.asked() }; });
/** the narrow mode is asked for, the wide one is picked again, and the turn ends before the agent has answered; nothing waits */
const stillOut = (file) => scene(file, { env: { HOLD: '1' } }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(mode('plan')); await s.until(() => s.asked().length === 1, 'the first'); await s.piece(mode('build')); await s.ends(); await s.readOn(); s.answers(); await s.orNever(() => s.asked().length > 1, 3000); return { chip: s.of('config').at(-1)?.mode }; });
/** the same narrow mode pressed twice before the agent has refused it */
const twice = (file) => scene(file, { env: { HOLD: '1', REFUSE: 'plan' } }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(mode('plan')); await s.until(() => s.asked().length === 1, 'the first'); await s.piece(mode('plan')); await s.readOn(); s.answers(); await s.until(() => s.said('rejected').length > 0, 'its answer'); await s.orNever(() => s.asked().length > 1, 2500); return {}; });
const byMode = (file) => typed(file, { mode: 'plan', env: { MODES_ONLY: '1' } }, [m2, mode('build'), m3], 2);

const [w, wRun, wPick, wAll, o, oRed, n, nWait, ol, olStay, olMark, id1, u, uKnown, bm] = await Promise.all([wider(REAL),
  wider(redOf('at-its-beginning', ['const fits = await standAs(opts.nudge ? stands : opts.as, mine);', 'const fits = await standAs({ ...stands }, mine);'])), wider(redOf('told-at-once', ['  if (waits) { sayStands(\'pick\'); return true; }', ''], NO_SECOND_LOOK), { atOnce: true }),
  wider(redOf('copied-late', ["await runPrompt(blocks, { msgId: msg.msgId || '', as });", "await runPrompt(blocks, { msgId: msg.msgId || '' });"], ['if (!opts.as && !opts.nudge) opts.as = { ...stands };', 'if (!opts.as && !opts.nudge) opts.as = stands;'])),
  others(REAL), others(redOf('no-model', ["const KEYS = ['model', 'effort', 'mode'];", "const KEYS = ['mode'];"])), narrower(REAL, { atOnce: true }), narrower(redOf('narrower-waits', [" && !(k === 'mode' && [has.mode, ...unanswered].every((m) => WAITS.noWider(v, m)));", ';'])),
  older(REAL), older(redOf('left-wide', ['  if (!promptQueue.length) { settle(); return; }', '  if (!promptQueue.length) return;'])), older(redOf('no-word', ['otherwise: asSent(q) }),   // B-b79a', 'otherwise: false }),   // B-b79a'])), idle(REAL),
  unknown(REAL), typed(REAL, { atOnce: true }, [mode('plan'), m2, mode('other'), m3], 2), byMode(REAL)]);
console.log('① what is picked while something runs');
ok(is(w.ran, [`one: ${PLAN}`, `two: ${PLAN}`, `three: ${BUILD}`]) && is(w.asked, ['mode plan', 'mode build']) && is(w.early, ['mode plan']) && is(w.rows, ['two (as sent)', 'three']) && is(w.items, [{ mode: 'plan', asSent: true, waits: true }, { waits: true }]), `each message runs in the mode it was typed in, and the agent is told between them, not before: ${w.ran.join(' · ')}`, show(w));
ok(is(wRun.ran.slice(1), [`two: ${BUILD}`, `three: ${BUILD}`]), `RED (what stands as it begins): ${show(wRun.ran)}`, show(wRun));
ok(is(wPick.early, ['mode plan', 'mode build']), `RED (a pick told at once): the turn that runs is widened: asked, while «one» ran: ${show(wPick.early)}`, show(wPick));
ok(is(wAll.ran.slice(1), [`two: ${BUILD}`, `three: ${BUILD}`]), `RED (a row keeps what stands, no copy of it): ${show(wAll.ran)}`, show(wAll));
ok(is(o.ran, [`one: ${BUILD}`, `two: ${BUILD}`, 'three: build m-b mid']) && is(oRed.ran.at(-1), `three: ${BUILD}`), `a model waits for its message as a mode does: ${o.ran.join(' · ')}; RED (not told): ${oRed.ran?.at(-1)}`, show({ o, oRed }));
ok(is([id1.chip, id1.early, id1.then], ['m-b build', [], ['model m-b', 'mode build']]), `picked while nothing waits behind: the window has it at once (${id1.chip}), the agent as soon as nothing runs: ${show(id1.then)}`, show(id1));
ok(is(bm.ran, [`one: ${PLAN}`, `two: ${PLAN}`, `three: ${BUILD}`]), `an agent that lists its modes and no option is told by the protocol's other verb, as well: ${bm.ran.join(' · ')}`, show(bm));

/** what the hub hears of it for its own tools (src/mode-reach.js): the mode that stands, and the one the agent is still in */
const heard = (file) => scene(file, { mode: 'plan' }, async (s) => { const at = () => { const c = s.of('config').at(-1); return `${c.mode}, in ${c.modeRuns === undefined ? 'nobody knows' : c.modeRuns || 'it'}`; }; await s.piece(m1); await s.begins(1); await s.piece(mode('build')); await s.readOn(); const early = at(); await s.ends(); await s.until(() => s.asked().length > 1, 'the wider one'); await s.orNever(() => !at().endsWith('in plan'), 3000); return { early, then: at() }; });
const [hd, hdRed] = await Promise.all([heard(REAL), heard(redOf('unsaid-to-the-hub', ["modeRuns: has.mode === stands.mode ? '' : has.mode, ", '']))]);
ok(is([hd.early, hd.then], ['build, in plan', 'build, in it']) && hdRed.early === 'build, in nobody knows', `a wider one picked while a turn runs: the record says beside it which one that turn is in, until the agent has taken it: ${hd.early}; ${hd.then}; RED: ${hdRed.early}`, show({ hd, hdRed }));

console.log('② a narrower mode');
ok(is(n.ran, [`one: ${BUILD}`, `two: ${PLAN}`]) && is(n.early, ['mode plan']) && is(nWait.early, []), `it is told at once, while «one» runs: ${show(n.early)}; RED (it waits as any other): ${show(nWait.early)}`, show({ n, nWait }));
ok(is(ol.ran, [`one: ${BUILD}`, `two: ${BUILD}`]) && is(ol.asked, ['mode plan', 'mode build', 'mode plan']) && is(ol.rows, ['two (as sent)']) && ol.said === 1 && ol.sure, `a message typed under the wider mode runs under it, its row and a line in the conversation say so, and behind it the narrower one stands again: ${show(ol.asked)}`, show(ol));
ok(is(olStay.asked, ['mode plan', 'mode build']) && is(olMark.rows, ['two']), `RED (nothing told once all is done): the agent stays in the wide mode: ${show(olStay.asked)}; RED (no mark): ${show(olMark.rows)}`, show({ olStay, olMark }));

console.log('③ a mode whose order nobody knows');
const inOther = (file) => scene(file, {}, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(mode('other'), m2, mode('plan')); await s.readOn(); await s.on(); await s.readOn(); const told = s.said('runs-as-sent'); return { said: told.length, hedged: told.at(-1)?.text.includes('may allow more than') === true && told.at(-1).mayAllowMore === true }; });
const PICKS = [mode('plan'), m2, mode('other'), m3];
const [so, soRed, tw, twRed, uKnownRed, ov, ovRed, io, ioRed, ioSure] = await Promise.all([stillOut(REAL), stillOut(redOf('as-it-ends', ['  inLine(async () => { for (const k of KEYS) if (!activePrompt', '  if (KEYS.some((k) => differs(stands, k))) inLine(async () => { for (const k of KEYS) if (!activePrompt'])), twice(REAL), twice(redOf('kept', ['  if (atOnce[k] === v) delete atOnce[k];', ''])), typed(redOf('behind-another', ['atOnce[k] === v && ', 'stands[k] === v && ']), {}, PICKS, 2), overtaken(REAL), overtaken(redOf('by-then', NO_SECOND_LOOK)), inOther(REAL), inOther(redOf('by-its-place', ['&& !WAITS.noWider(has.mode, stands.mode)) {   // a mode', '&& WAITS.narrower(stands.mode, has.mode)) {   // a mode'])), inOther(redOf('as-known', ['const known = WAITS.noWider.knows(has.mode);', 'const known = true;']))]);
ok(is(io.ran, [`one: ${BUILD}`, 'two: other m-a low']) && io.said === 1 && ioRed.said === 0, `a message that runs in such a mode after a narrower one was picked is said to run in the one it was sent in: ${io.said}; RED (by its place in the order, which it has not): ${ioRed.said}`, show({ io, ioRed }));
ok(io.hedged === true && ioSure.said === 1 && ioSure.hedged === false, '…and that it may allow more, for nothing is known of such a mode (RED: said to be wider as if it were known)', show({ io, ioSure }));
ok(is(u.ran, [`one: ${BUILD}`, `two: ${PLAN}`, 'three: other m-a low']) && is(u.early, []), `with no order given each one waits for its message, a narrower one too: ${u.ran.join(' · ')}`, show(u));
ok(is(uKnown.early, ['mode plan']) && is(uKnown.ran, [`one: ${BUILD}`, `two: ${PLAN}`, 'three: other m-a low']), `where two of three have a place, the third counts as wider: ${uKnown.ran?.join(' · ')}`, show(uKnown));
ok(is(uKnownRed.early, []), `…and picked right behind the narrower one, before that was asked for, it is no reason to leave that one out: the turn that runs has it; RED (only what stands is told): ${show(uKnownRed.early)}`, show(uKnownRed));
ok(is(ov.ran, ['one: other m-a low', `two: ${PLAN}`]) && is(ov.early, ['mode build', 'mode plan']) && is(ovRed.early, ['mode build', 'mode plan', 'mode build']), `picked for a turn that ended before it could be told: the one that has begun in a narrower mode is not widened by it: ${show(ov.early)}; RED (judged as it was picked): ${show(ovRed.early)}`, show({ ov, ovRed }));
ok(is([so.asked, so.chip], [['mode plan', 'mode build'], 'build']) && is(soRed.asked, ['mode plan']), `the wide one picked again while the narrow one is still being asked for, and the turn ends: the agent is told once it has answered: ${show(so.asked)}; RED (looked at as the turn ends): ${show(soRed.asked)}`, show({ so, soRed }));
ok(is(tw.asked, ['mode plan']) && is(twRed.asked, ['mode plan', 'mode plan']), `pressed twice and refused: asked for once: ${show(tw.asked)}; RED: ${show(twRed.asked)}`, show({ tw, twRed }));

console.log('④ the order the wrapper is told, and the words of the page');
const HARNESSES = require(path.join(REPO, 'src/harnesses/index.js')), oc = HARNESSES.get('opencode'), orderTold = (h) => new h.Adapter(h.adapterConfig({ acpCommands: { opencode: '/x/opencode' } })).buildSessionArgs({ cwd: '/x', mode: 'chat' }).env.ACP_WEBUI_MODE_ORDER;
const { wrapperWords, modeFromWords } = await import(path.join(REPO, 'src/lib/notice-words.js')), { BACKEND_CAPS } = require(path.join(REPO, 'src/backend-caps.js')), { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));
ok(orderTold(oc) === BACKEND_CAPS.opencode.modeOrder && orderTold(oc) === 'plan < build', `the wrapper is told the order that is written once, in the program's capability row: ${orderTold(oc)}`);
const words = wrapperWords({ code: 'mode-not-had', mode: 'plan' }, (s, v) => s.replace(/\{(\w+)\}/g, (x, key) => v?.[key] ?? x));
ok(typeof words === 'string' && words.includes('plan') && words.includes('box'), `«${words}»`, show(words));
const drawn = (sid, ...recs) => { const mm = createMessageManager('opencode', sid), said = []; mm.onOp((op) => said.push(op)); for (const r of recs) { said.length = 0; mm.processLive(r); } return show(said); };
const ops = drawn('sess-1', { ts: 1, type: 'acp', kind: 'notice', level: 'error', text: 'x', noticeKind: 'not-sent', modeNotHad: 'plan' });
const wide = [{}, { mayAllowMore: true }].map((x) => drawn('sess-4', { ts: 1, type: 'acp', kind: 'notice', level: 'info', text: 'x', noticeKind: 'runs-as-sent', ...x })), SAYS = 'which may allow more than the one picked since';
ok(wide[0].includes('"code":"runs-as-sent"') && wide[1].includes('"code":"runs-as-sent-unplaced"') && wrapperWords({ code: 'runs-as-sent-unplaced' }, (s) => s).includes(SAYS) && ['zh', 'ja'].every((l) => read(`src/lib/i18n-${l}.js`).includes(SAYS)), 'a mode nobody knows has its own code and its own sentence, in each language of the page', wide.map((x) => x.slice(0, 300)));
ok(ops.includes('mode-not-had'), 'the line in the conversation carries that code, so the page says it in the person\'s language', ops.slice(0, 400));
const itSays = await scene(REAL, {}, async (s) => ({ from: [s.of('queue_changed').at(-1).mode_from, s.meta().caps.modeFrom] })), from = modeFromWords(itSays.from?.[0], (s) => s);
const strip = drawn('sess-3', { ts: 1, type: 'acp', kind: 'session', sessionId: 'ses', mode: 'build', modeValues: ['plan', 'build'] }, { ts: 2, type: 'acp', kind: 'queue_changed', items: [{ id: 'q1-1', msgId: 'm2', preview: 'two', text: 'two', kind: 'user', asSent: true, mode: 'plan', waits: true }], verbs: ['remove'], mode_from: itSays.from?.[0] });
ok(is(itSays.from, ['narrower-now', 'narrower-now']) && ['"modeFrom":"narrower-now"', '"asSent":true', '"mode":"plan"', '"waits":true'].every((k) => strip.includes(k)), 'the wrapper that runs says from when on a pick holds, in its file and with each list, and the page hears it with the rows as they are', show({ itSays, strip }));
ok(from.startsWith('A narrower mode goes to the agent at once') && modeFromWords(undefined, (s) => s) === '' && read('src/lib/chat-status-bar.js').includes('modeFromWords(this.modeFrom, t)'), `the mode's menu says from when on a pick holds: «${from}»`, from);
/** the agent's own words for its mode: the window goes by the record behind them, so it never shows a mode that does not stand */
const page = (first) => drawn('sess-2', { ts: 1, type: 'acp', kind: 'session', sessionId: 'ses', mode: 'build', modeValues: ['plan', 'build'] }, { ts: 2, type: 'acp', kind: 'update', update: { sessionUpdate: 'current_mode_update', modeId: 'plan' }, ...first });
const own = await scene(REAL, {}, async (s) => { await s.moves({ mode: 'plan' }); const u = s.of('update').at(-1); return { behind: u?.configBehind, then: s.of('config').at(-1)?.mode }; });
ok(own.behind === true && own.then === 'plan' && !page({ configBehind: true }).includes('"permissionMode":"plan"') && page({}).includes('"permissionMode":"plan"'), 'what the agent says of its own mode is not shown by itself where the record with what stands follows it; an older wrapper\'s is shown as before', show({ own, now: page({ configBehind: true }).slice(0, 200), before: page({}).slice(0, 300) }));
report();
