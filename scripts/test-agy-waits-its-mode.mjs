#!/usr/bin/env node
// A MESSAGE THAT WAITS RUNS AS IT WAS TYPED, on Antigravity too (row B-b79a; data/bin/agy-wrapper.js, «WHAT A MESSAGE RUNS UNDER»). There a mode, a model and an effort are taken as the
// program starts, so it is started anew between two turns (the rule itself: src/waits-as-typed.js, scripts/test-waits-as-typed.mjs). The REAL wrapper over a stand-in program (scripts/lib/agy-waits-world.mjs); every scene is judged by what RAN.
//   ① what is picked while something runs   ② a narrower mode, and what waits   ③ a mode whose order nobody knows   ④ nothing waits   ⑤ a narrower mode picked while a message is on its way
//   ⑥ the harness's row and the words of the page   ⑦ the instance's own arguments   ⑧ what is said of a pick, in the reader's language
// «Allow once and retry», and nothing that waits is lost: test-agy-waits-left. A red copy for each part.
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { agyWorld } from './lib/agy-waits-world.mjs';

const { ok, report } = checker();
const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url), { leftWaitingOf } = require(path.join(REPO, 'src/queue-putback.js'));
const { WAITS } = require(path.join(REPO, 'src/waits-as-typed.js')), CAPS = require(path.join(REPO, 'src/backend-caps.js')).BACKEND_CAPS.antigravity, agy = require(path.join(REPO, 'src/harnesses/index.js')).get('antigravity'), ORDER = CAPS.modeOrder;
const { REAL, redOf, scene, typed, m1, m2, m3, mode, model, effort, show, is } = agyWorld('agy-waits-its-mode', ORDER);
const ALL = 'bypassPermissions', peer = { type: 'peer-message', text: 'theirs', fromName: 'other', kind: 'peer' };

const wider = (file) => typed(file, { mode: 'plan' }, [m2, mode(ALL), m3], 2);
const others = (file) => typed(file, {}, [m2, model('m-b'), effort('high'), m3], 2);
const narrower = (file, o = {}) => typed(file, { mode: ALL, ...o }, [m2, peer, mode('plan'), m3], 3);
/** picked while one message runs and none waits behind it: the program is started for it all the same */
const idle = (file) => scene(file, {}, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(mode('plan')); await s.readOn(); const chip = s.of('config').at(-1).mode; await s.ends(); await s.orNever(() => s.started().length > 1, 3000); return { chip, picks: s.picks() }; });
/** a message that has not gone yet (the program has said nothing), and a mode is picked */
const onItsWay = (file, first, then) => scene(file, { mode: first, env: { HOLD: '1' } }, async (s) => { await s.piece(m1); await s.until(() => leftWaitingOf(s.meta()), 'the file'); await s.piece(mode(then)); await s.readOn(); s.opens(); await s.begins(1); await s.readOn(); return { ends: s.of('prompt_end').length, left: leftWaitingOf(s.meta())?.items.length || 0, picks: s.picks() }; });

/** its row, where the model that stands is another one: a mode is picked behind that, and nothing else happens (no list is asked for) */
const rowOf = (file) => scene(file, { mode: ALL }, async (s) => { const row = () => { const { mode, asSent, narrowed } = s.of('queue_changed').at(-1).items[0]; return { mode, asSent, narrowed }; }; await s.piece(m1); await s.begins(1); await s.piece(m2, model('m-b')); await s.readOn(); const sent = row(); await s.piece(mode('plan')); await s.orNever(() => row().mode === 'plan', 3000); const now = row(); await s.on(); return { sent, now }; });
// ⑦
const SKIP = '--dangerously-' + 'skip-permissions', RULED = { mode: 'auto', args: [SKIP], env: { AGY_WEBUI_MODE_RULE: show({ row: CAPS.modeArgs, order: ORDER, own: [SKIP] }) } }, hand = (m) => ({ ...mode(m), byHand: true });
/** picked by hand, a message, and another mode by nobody's hand behind it · picked by hand behind the message */
const byHand = (file) => typed(file, RULED, [hand('plan'), m2, mode('auto'), m3], 2), since = (file) => typed(file, RULED, [m2, hand('auto')], 1);
/** the arguments name a mode, none was picked, and a hand picks a stricter one behind a message */
const NAMED = { args: ['--mode', 'auto'], env: { AGY_WEBUI_MODE_RULE: show({ row: CAPS.modeArgs, order: ORDER, own: ['--mode', 'auto'] }) } }, unpicked = (file) => typed(file, NAMED, [m2, hand('accept-edits')], 1);

/** a model picked while the process is being started anew and a message waits for it */
const asItStarts = (file) => scene(file, {}, async (s) => { await s.piece(mode('plan'), m1, model('m-b')); await s.readOn(); const picks = s.picks(), says = picks.at(-1)?.text || ''; await s.begins(1); await s.ends(); await s.until(() => s.started().length > 2, 'the start for what was picked'); return { says, picks }; });

/** most of a scene is a wait for something that must not come: these run while the others do, each group behind the one before it */
const later = (async () => [
  await Promise.all([rowOf(REAL), rowOf(redOf('its-id-alone', ['.map((q) => `${q.id} ${needOf(q.opts).mode}`)', '.map((q) => q.id)']))]),
  await Promise.all([byHand(REAL), byHand(redOf('hand-of-now', ['= argsBy(as.hand),', "= argsBy(''),"])), since(REAL), since(redOf('hand-of-then', ["for (const by of [hand, handMode === state.mode ? handMode : ''])", 'for (const by of [hand])'], ["const argsNow = () => argsBy('');", "const argsNow = () => argsBy(handMode === state.mode ? handMode : '');"]))]),
  await Promise.all([unpicked(REAL), unpicked(redOf('its-own-setting', ['state.mode) || by ||', 'state.mode) ||'])), asItStarts(REAL), asItStarts(redOf('no-word-of-it', ['when = behind ? `after what waits: ${waits}` : ', "when = behind ? '' : "]))]),
  await Promise.all([idle(redOf('no-facts', ["'command_applied', { pick: { what: key,", "'command_applied', { was: { what: key,"])), others(redOf('the-turn-first', ['when = behind ? ', 'when = behind && !activePrompt ? '])), typed(REAL, { mode: ALL }, [m2, mode('plan')], 1), onItsWay(redOf('begun-at-once', ['begun = !!activePrompt?.dispatched;', 'begun = !!activePrompt;']), ALL, 'plan')]),
])();
later.catch(() => { });   // said where it is read
const [w, wRed, o, oRed, n, nRed, un, no, id1, idRed, ow, owRed, owWide] = await Promise.all([wider(REAL), wider(redOf('what-stands', ['const as = opts?.as || stands(),', 'const as = stands(),'])), others(REAL), others(redOf('mode-alone', ["const KEYS = ['model', 'effort', 'mode'];", "const KEYS = ['mode'];"])),
  narrower(REAL), narrower(redOf('as-sent-only', ['mode = WAITS.modeFor(as.mode, state.mode) ||', 'mode = as.mode ||'])), typed(REAL, { mode: 'auto', order: 'plan < accept-edits = auto < bypassPermissions' }, [m2, mode('accept-edits'), m3], 2), narrower(REAL, { order: '' }),
  idle(REAL), idle(redOf('nobody-starts-it', ['  if (!fits(needOf(promptQueue[0]?.opts))) { restartChild(', '  if (promptQueue.length && !fits(needOf(promptQueue[0]?.opts))) { restartChild('])),
  onItsWay(REAL, ALL, 'plan'), onItsWay(redOf('not-looked-again', ["  if (!fits(needOf(opts))) { activePrompt = null;", '  if (false) { activePrompt = null;']), ALL, 'plan'), onItsWay(REAL, 'plan', ALL)]);
console.log('① what is picked while something runs');
ok(is(w.ran, ['one: plan - -', 'two: plan - -', 'three: all - -']) && is(w.started.slice(0, 2), ['plan - -', 'all - -']) && is(w.rows, ['two (as sent)', 'three']) && is(w.items, [{ mode: 'plan', asSent: true, waits: true }, { waits: true }]), `each message runs in the mode it was typed in, on a program that was started for it, and the strip says which one runs as sent: ${w.ran.join(' · ')}`, show(w));
ok(wRed.ran[1] === 'two: all - -', `RED (what stands as it begins): ${show(wRed.ran)}`, show(wRed));
ok(is(o.ran, ['one: own - -', 'two: own - -', 'three: own m-b high']) && is(oRed.ran, ['one: own - -', 'two: own - -', 'three: own - -']), `the model and the effort too: ${o.ran.join(' · ')}; RED (the mode alone): ${show(oRed.ran)}`, show({ o, oRed }));

/** what the hub hears of it for its own tools (src/mode-reach.js): the mode that stands, and the one the program is still in; `own`: none was named, so it is the one the program named itself */
const heard = (file, first, env = {}) => scene(file, { mode: first, env }, async (s) => { const at = () => { const c = s.of('config').at(-1); return `${c.mode}, in ${c.modeRuns === undefined ? 'nobody knows' : c.modeRuns || 'it'}`; }; await s.piece(m1); await s.begins(1); await s.piece(mode(ALL)); await s.readOn(); const early = at(); await s.ends(); await s.until(() => s.started().length > 1, 'the next start'); await s.orNever(() => !at().endsWith('in plan') && !at().endsWith('in own'), 3000); return { early, then: at() }; });
const SAME = { NAMES: 'a-word' }, [hd, hdOwn, hdRed, hdSame, hdLate] = await Promise.all([heard(REAL, 'plan'), heard(REAL, ''), heard(redOf('unsaid-to-the-hub', [', modeRuns: runsSaid, effort:', ', effort:']), 'plan'), heard(REAL, 'plan', SAME), heard(redOf('never-over', ["    if (recorded && modeRuns() !== runsSaid) record('config', { ...configSnapshot(), source: 'mode-runs' });\n", '']), 'plan', SAME)]);
ok(is([hd.early, hd.then], [`${ALL}, in plan`, `${ALL}, in it`]) && hdOwn.early === `${ALL}, in own` && hdOwn.then === `${ALL}, in it` && hdRed.early === `${ALL}, in nobody knows` && hdSame.then === `${ALL}, in it` && hdLate.then === `${ALL}, in plan`, `a wider one picked while a turn runs: the record says beside it which one that turn is in, until the next program is up, one that names the same word as the last included: ${hd.early}; ${hd.then}; RED: ${hdRed.early}; ${hdLate.then}`, show({ hd, hdOwn, hdRed, hdSame, hdLate }));

console.log('② a narrower mode holds for what waits too   ③ where nobody knows the order each runs as sent');
ok(is(n.ran, ['one: all - -', 'two: plan - -', 'theirs: plan - -', 'three: plan - -']) && n.started.length === 2 && !n.rows.some((r) => r.endsWith('(as sent)')), `from the next turn on, whoever sent it: ${n.ran.join(' · ')}`, show(n));
const [[rw, rwRed], [bh, bhRed, si, siRed], [up, upRed, an, anRed], [noFacts, turnFirst, stricter, begunRed]] = await later;
ok(is([rw.sent, rw.now, rw.ran], [{ mode: ALL, asSent: true }, { mode: 'plan', asSent: true, narrowed: true }, ['one: all - -', 'two: plan - -']]) && is(rwRed.now, rwRed.sent), `its row names the mode it will run in from that moment on, and that it is a narrower one than it was sent in: ${show(rw)}; RED (the list is said again for its id alone): ${show(rwRed.now)}`, show({ rw, rwRed }));
ok(is(nRed.ran?.slice(1, 3), ['two: all - -', 'theirs: all - -']), `RED (each as it was sent): ${show(nRed.ran)}`, show(nRed));
ok(is(un.ran, ['one: auto - -', 'two: auto - -', 'three: accept-edits - -']) && is(no.ran?.slice(0, 2), ['one: all - -', 'two: all - -']), `two modes in one place of the order, or no order given: ${show(un.ran)} ${show(no.ran)}`, show({ un, no }));

console.log('④ nothing waits');
ok(is(id1.started, ['own - -', 'plan - -']) && id1.chip === 'plan' && is(id1.ran, ['one: own - -']) && idRed.started.length === 1, `the window shows the pick at once, the turn that runs keeps its own, and at its end the program is started for what stands: ${show(id1)}; RED: ${show(idRed.started)}`, show({ id1, idRed }));

console.log('⑤ a mode picked while a message is on its way');
ok(is(ow.ran, ['one: plan - -']) && ow.ends === 0 && ow.left === 0 && is(owRed.ran, ['one: all - -']), `a narrower one: the message has not begun, so it runs in that one, once, with nothing said to have ended: ${show(ow)}; RED (looked at before the wait alone): ${show(owRed.ran)}`, show({ ow, owRed }));
ok(is(owWide.ran, ['one: plan - -']), `a wider one: it runs in the one it was typed in: ${show(owWide.ran)}`, show(owWide));

const APPLY = 'to apply it';
ok(is(an.ran, ['one: plan - -']) && is(an.started, ['own - -', 'plan - -', 'plan m-b -']) && an.says.endsWith(`${APPLY} (after what waits: a message that already waits runs in the model it was sent in).`) && anRed.says.endsWith(`${APPLY}.`), `a model picked while the process is being started anew for a message that waits: that start is the message's, and it is said so: «${an.says}»; RED: «${anRed.says}»`, show({ an, anRed }));

const TURN = '(after the running turn; ', BEHIND = '(after what waits: ', begins = (r, by) => r.picks.length > 0 && r.picks.every((p) => p.text.includes(by));
ok(begins(o, BEHIND) && begins(turnFirst, TURN) && turnFirst.ran.join() === o.ran.join(), 'a model and an effort picked behind a message that waits while a turn runs: that message runs before the process is started for them, and it is said so; RED (the turn asked first): said to come right after the turn', show({ said: o.picks.map((p) => p.text), ran: o.ran, red: turnFirst.picks.map((p) => p.text) }));
ok(begins(stricter, TURN) && is(stricter.ran, ['one: all - -', 'two: plan - -']), '…a narrower mode comes right after the turn, for the message that waits runs in it', show(stricter));
const told = (r) => r.picks.map((n) => `${n.pick.running ? 'a turn runs' : 'no turn runs'}, ${n.pick.waits ? 'one waits' : 'none waits'}: ${n.text.split(` ${APPLY}`)[1]}`).join(), ONE = 'a message that already waits runs in the mode it was sent in, or in a narrower one).';
ok(told(ow) === `no turn runs, one waits:  (${ONE}` && told(owWide) === `no turn runs, one waits:  ${BEHIND}${ONE}` && told(begunRed).startsWith('a turn runs, one waits:  (after the running turn; '), `picked while a message is on its way, that message counts as one that waits, for it has not begun: «${told(ow)}», a wider one «${told(owWide)}»; RED (begun as it is taken up): «${told(begunRed)}»`, show({ ow, owWide, begunRed }));

console.log('⑥ the harness\'s order and the words of the page');
const { AGY_MODES } = require(path.join(REPO, 'src/adapters/agy.js')), names = ORDER.split(/[<=]/).map((m) => m.trim());
const env = new agy.Adapter(agy.adapterConfig({ acpCommands: { antigravity: '/x/agy' } })).buildSessionArgs({ cwd: '/x', mode: 'chat' }).env;
ok(env.AGY_WEBUI_MODE_ORDER === ORDER && is(names.filter((m) => m !== 'default').sort(), [...AGY_MODES].sort()), `the wrapper is told the order that is written once, in the program's capability row, and every mode it has stands there (\`default\` is a word of its arguments alone): ${ORDER}`, show({ env: env.AGY_WEBUI_MODE_ORDER, names }));
const { modeFromWords, wrapperWords } = await import(path.join(REPO, 'src/lib/notice-words.js')), words = modeFromWords(WAITS.agy.modeFrom, (x) => x), tables = ['zh', 'ja'].map((l) => fs.readFileSync(path.join(REPO, `src/lib/i18n-${l}.js`), 'utf8'));
ok(words.startsWith('From your next message on.') && words.includes('has to restart') && tables.every((t) => t.includes(show(words))), `the mode's menu says from when on a pick holds, and why the turn that runs keeps its own: «${words}»`, words);

console.log('⑦ the instance\'s own arguments name a wider mode, and a hand picked a stricter one (row B-4492)');
ok(is(bh.ran, ['one: all - -', 'two: plan - -', 'three: all - -']) && bhRed.ran?.[1] === 'two: all - -', `a message that was sent under the stricter mode runs without them, whatever is picked since: ${show(bh.ran)}; RED: ${show(bhRed.ran)}`, show({ bh, bhRed }));
ok(is(si.ran, ['one: all - -', 'two: auto - -']) && siRed.ran?.[1] === 'two: all - -', `…and picked behind it the stricter one holds for it too: ${show(si.ran)}; RED: ${show(siRed.ran)}`, show({ si, siRed }));
ok(is(up.ran, ['one: auto - -', 'two: accept-edits - -']) && upRed.ran?.[1] === 'two: own - -', `where no mode was picked as it was sent, it runs in that stricter one, never in a setting the program has of its own: ${show(up.ran)}; RED: ${show(upRed.ran)}`, show({ up, upRed }));

console.log('⑧ what is said of a pick, in the reader\'s language');
const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js')), [zh, ja] = await Promise.all(['zh', 'ja'].map(async (l) => (await import(path.join(REPO, `src/lib/i18n-${l}.js`))).default));
/** the wrapper's record as the hub draws it, and as a page reads it: a word its table has not stands there with a mark */
const card = (note) => { const mm = createMessageManager('antigravity', 's-1'), ops = []; mm.onOp((op) => ops.push(op)); mm.processLive(note); return ops.find((op) => op.op === 'create')?.message.content[0] || {}; };
const page = (table) => { const t = (k, v) => (table[k] ?? `!!${k}`).replace(/\{(\w+)\}/g, (x, name) => v?.[name] ?? x); return (note) => { const c = card(note); return wrapperWords(c.says, t, (of, k) => t(`${of}::${k}`)) || c.text; }; };
const picks = [an.picks[0], an.picks[1], ...o.picks, id1.picks[0], si.picks[0]].filter(Boolean), facts = picks.map((n) => { const { what, value, running, waits, left } = n.pick || {}; return [what, value, running && 'running', waits && 'waits', left].filter(Boolean).join(' '); });
ok(is(facts, ['mode plan', 'model m-b waits', 'model m-b running waits', 'effort high running waits', 'mode plan running', `mode auto running waits ${SKIP}`]), `beside its English the wrapper says what was picked, when it holds, and what of the arguments is left out: ${facts.join(' · ')}`, show(picks));
const proper = /Antigravity|m-b|--[a-z-]+/g, read = [zh, ja].map((table) => picks.map(page(table)));
ok(read.every((lines) => new Set(lines).size === 6 && lines.every((x) => !x.includes('!!') && !/[a-z]{2}/i.test(x.replace(proper, '')))), `a Chinese and a Japanese page have no English word of it:\n    ${read.map((x) => x.join('\n    ')).join('\n    ')}`, show(read));
const old = page(zh)(noFacts.picks[0]);
ok(old.includes('restarts its process') && old === noFacts.picks[0].text, `RED (a wrapper that says no facts): the page shows its text: «${old}»`, show(noFacts));
const none = { ...id1.picks[0], pick: { what: 'constructor', value: 'x' } }, long = card({ ...id1.picks[0], pick: { what: 'mode', value: 'x'.repeat(5000), left: 'y'.repeat(5000) } }).says;
ok(!card(none).says && wrapperWords({ code: 'agy-pick', what: 'toString' }, (k) => k) === null && long.value.length === 120 && long.left.length === 200, 'what is no pick is no sentence, and what is carried has a bound', show([card(none), long]));
report();
