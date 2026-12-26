#!/usr/bin/env node
// WHAT A PRESS ALLOWS ONCE, AND NOTHING THAT WAITS IS LOST, on Antigravity (row B-b79a; data/bin/agy-wrapper.js, «WHAT A MESSAGE RUNS UNDER»; src/queue-putback.js leftWaitingOf). The program is started anew between two
// turns, so a retry that may use every tool is a start of its own. The REAL wrapper over a stand-in program (scripts/lib/agy-waits-world.mjs); every scene is judged by what RAN.
//   ① «Allow once and retry»   ② nothing that waits is lost   ③ VibeSpace's own reminder at a stop, which nobody typed
// What is picked while something runs or waits: test-agy-waits-its-mode. A red copy for each part.
import { scratch } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { agyWorld } from './lib/agy-waits-world.mjs';

const { ok, report } = checker();
const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url), { leftWaitingOf } = require(path.join(REPO, 'src/queue-putback.js'));
const ORDER = require(path.join(REPO, 'src/backend-caps.js')).BACKEND_CAPS.antigravity.modeOrder;
const { REAL, redOf, scene, m1, m2, m3, mode, show, is } = agyWorld('agy-waits-left', ORDER);
const ALL = 'bypassPermissions', peer = { type: 'peer-message', text: 'theirs', fromName: 'other', kind: 'peer' };

/** a tool is skipped, the person allows it once, and a message follows */
const once = (file) => scene(file, {}, async (s) => { await s.piece({ ...m1, text: 'deny' }); const press = await s.again(); await s.piece(press, m2); await s.readOn(); await s.on(); await s.on(); return {}; });
/** …two are skipped, and each is allowed once before either retry has run */
const twice = (file) => scene(file, {}, async (s) => { await s.piece({ ...m1, text: 'deny, deny' }); await s.piece(await s.again(1), await s.again(2), m2); await s.readOn(); for (let i = 0; i < 3; i++) await s.on(); return {}; });
/** what the hub hears of it: allowed once in a narrow mode, and the widest is picked while the retry runs */
const onceHeard = (file) => scene(file, { mode: 'plan' }, async (s) => { const at = () => { const c = s.of('config').at(-1); return `${c.mode}, in ${c.modeRuns || 'it'}`; }; await s.piece({ ...m1, text: 'deny' }); await s.piece(await s.again()); await s.readOn(); await s.on(); await s.readOn(); const runs = at(); await s.piece(mode(ALL)); await s.readOn(); return { runs, then: at() }; });
/** …and a narrower mode is picked behind the press; or any but the widest, where none was picked before */
const takenBack = (file, o = { mode: 'auto' }, to = 'plan') => scene(file, o, async (s) => { await s.piece({ ...m1, text: 'deny' }); await s.piece(await s.again(), mode(to)); await s.readOn(); await s.on(); return {}; });
/** …or a Stop takes it out when its own program is up and has said nothing yet: the next message runs where it was typed */
const stoppedOut = (file) => scene(file, { env: { HOLD: 'all' } }, async (s) => { await s.piece({ ...m1, text: 'deny' }); await s.piece(await s.again()); await s.readOn(); await s.ends(); await s.until(() => s.started().length > 1, 'its program'); await s.piece({ type: 'interrupt' }); s.opens(); await s.piece(m2); await s.begins(2); return {}; });

console.log('① «Allow once and retry»');
const ASKED = ['runs.once === need.once &&', '(runs.once || !need.once) &&'], OPEN = redOf('stays-open', ASKED, [' && !runs.spent;', ';']), FOR_ANY = redOf('for-any-turn', ASKED);   // each of the two guards alone: `serves-two` and this last one
const [oh, ohRed, on, onRed, tw, twRed, so, soRed, tb, tbRed, np, npRed, npAll] = await Promise.all([onceHeard(REAL), onceHeard(redOf('as-any-turn', ["(runs.once ? 'bypassPermissions' : runs.mode)", 'runs.mode'])), once(REAL), once(OPEN), twice(REAL), twice(redOf('serves-two', [' && !runs.spent;', ';'])), stoppedOut(REAL), stoppedOut(FOR_ANY), takenBack(REAL), takenBack(redOf('press-wins', ['once: !!opts?.retry && mode === as.mode &&', 'once: !!opts?.retry &&'])), takenBack(REAL, {}, 'accept-edits'), takenBack(redOf('no-pick-no-word', [" && (!!mode || !state.mode || state.mode === 'bypassPermissions')", '']), {}, 'accept-edits'), takenBack(REAL, {}, ALL)]);
ok(is(on.ran, ['deny: own - -', 'again: all - -', 'two: own - -']) && onRed.ran?.[2] === 'two: all - -', `every tool is approved for that ONE turn: ${show(on.ran)}; RED (asked neither what its program was started for nor whether that turn has begun, the message behind it runs there too): ${show(onRed.ran)}`, show({ on, onRed }));
ok(is([oh.runs, oh.then], [`plan, in ${ALL}`, `${ALL}, in it`]) && ohRed.then === `${ALL}, in plan`, `…and the hub is told so, and so is not told of a narrower turn once the widest mode is picked: ${oh.runs}; ${oh.then}; RED: ${ohRed.then}`, show({ oh, ohRed }));
ok(is(tw.ran, ['deny, deny: own - -', 'again: all - -', 'again: all - -', 'two: own - -']) && is(tw.started, ['own - -', 'all - -', 'all - -', 'own - -']) && is(twRed.started, ['own - -', 'all - -', 'own - -']), `two presses are two turns, each on a program of its own: ${show(tw.started)}; RED (one program for both): ${show(twRed.started)}`, show({ tw, twRed }));
ok(is(tb.ran, ['deny: auto - -', 'again: plan - -']) && tbRed.ran?.[1] === 'again: all - -', `a narrower mode picked before it begins takes that back: ${show(tb.ran)}; RED: ${show(tbRed.ran)}`, show({ tb, tbRed }));
ok(is(np.ran, ['deny: own - -', 'again: own - -']) && npRed.ran?.[1] === 'again: all - -' && npAll.ran?.[1] === 'again: all - -', `pressed where no mode was picked, any pick since but the widest takes it back: ${show(np.ran)}; the widest: ${show(npAll.ran)}; RED: ${show(npRed.ran)}`, show({ np, npRed, npAll }));
ok(is(so.ran, ['deny: own - -', 'two: own - -']) && is(so.started, ['own - -', 'all - -', 'own - -']) && soRed.ran?.[1] === 'two: all - -', `a Stop takes it out before it begins: the next message runs where it was typed: ${show(so)}; RED (not asked what the program was started for): ${show(soRed.ran)}`, show({ so, soRed }));

console.log('② nothing that waits is lost, and nothing else is said to be');
const back = (s) => s.of('queue_dropped').map((r) => `${r.by}: ${r.items.map((i) => i.text).join(',')}`), said = (s) => (leftWaitingOf(s.meta())?.items || []).map((i) => i.text);
const waitTwo = async (s) => { await s.piece(m1); await s.begins(1); await s.piece(m2, peer, m3); await s.readOn(); };
const ended = scene(REAL, {}, async (s) => { await waitTwo(s); const left = said(s); await s.dies(); return { left, back: back(s), same: leftWaitingOf(s.meta())?.dropId === s.of('queue_dropped')[0]?.dropId, peers: s.of('peer_result').filter((r) => !r.ok).map((r) => r.text) }; });
/** a tool is allowed for good while its turn runs: the wrapper's own line to try again waits behind that, and a message behind the line */
const ACCOUNT = scratch('agy-waits-left-account'); fs.mkdirSync(path.join(ACCOUNT, '.gemini', 'antigravity-cli'), { recursive: true }); fs.writeFileSync(path.join(ACCOUNT, '.vibespace-agy-account'), '');
const byRule = (file) => scene(file, { env: { HOME: ACCOUNT } }, async (s) => { await s.piece({ ...m1, text: 'deny' }); const press = await s.again(); await s.piece({ ...press, optionId: 'rule' }, m2); await s.readOn(); return { rows: s.of('queue_changed').at(-1).items.map((r) => `${r.kind}: ${r.text || 'no words'}`), left: said(s) }; });
const killed = scene(REAL, {}, async (s) => { await waitTwo(s); await s.killed(); return { left: said(s) }; });
const stopped = scene(REAL, {}, async (s) => { await waitTwo(s); await s.piece({ type: 'interrupt' }); await s.until(() => s.of('prompt_end').length > 0, 'its end'); await s.readOn(); return { back: back(s), left: said(s), from: [s.of('queue_changed').at(-1).mode_from, s.meta().caps.modeFrom] }; });
// the file at each write that is made at once (the one that comes 200 ms later is put off): it names a message from its coming to its going
const KEPT = [['function persistMeta() { metaTimer = null; ', "function persistMeta() { metaTimer = null; try { fs.appendFileSync(metaFile + '.all', ((meta.left && meta.left.items) || []).map((i) => i.text).join('+') + ';\\n'); } catch { } "], ['metaTimer = setTimeout(persistMeta, 200);', 'metaTimer = setTimeout(persistMeta, 60000);']];
const fileOf = (tag, env, play, ...cuts) => scene(redOf(tag, ...KEPT, ...cuts), { env }, async (s) => { await s.piece(m1); await play(s); await s.readOn(); return { file: s.written() }; });
const inTurn = async (s) => { await s.begins(1); await s.piece(m2, mode('plan')); await s.readOn(); await s.on(); }, HELD = { HOLD: '1' };
/** the first one has not gone yet, and the second is steered over it, or a Stop takes both */
const over = async (s) => { await s.piece(m2); await s.readOn(); await s.piece({ type: 'queue-op', op: 'steer', id: s.of('queue_changed').at(-1).items[0].id }); s.opens(); await s.begins(1); await s.on(); };
const taken = async (s) => { await s.piece(m2); await s.readOn(); await s.piece({ type: 'interrupt' }); };
const LATER = [["      if (activePrompt) markCancelled(activePrompt, 'stop');   // before the file is written: its words are in the box now\n", ''], ['      if (activePrompt) writeMetaNow();   // not yet dispatched', "      if (activePrompt) { markCancelled(activePrompt, 'stop'); writeMetaNow(); }   // not yet dispatched"]];
const [ru, ruRed, en, ki, st, f, fRed, fGap, ov, ovRed, ta, taRed] = await Promise.all([byRule(REAL), byRule(redOf('its-line-a-persons', ["theirs(q) ? 'user' : 'system',", "(q.opts?.nudge || q.opts?.retry) ? 'system' : 'user',"])), ended, killed, stopped, fileOf('file', {}, inTurn), fileOf('still-waits', {}, inTurn, ['  writeMetaNow();   // B-b79a: it waits no more\n', '']), fileOf('nobody-has-it', {}, inTurn, ['  const next = promptQueue.shift();\n  publishQueue(true);', '  const next = promptQueue.shift();\n  publishQueue();']),
  fileOf('steered', HELD, over), fileOf('steered-red', HELD, over, ["    if (mine.cancelled === 'steer') goesBack = mine;", '    ']), fileOf('stop', HELD, taken), fileOf('stop-red', HELD, taken, ...LATER)]);
ok(is(en.left, ['two', 'three']) && is(en.back, ['exit: two,three']) && en.same === true && is(en.peers, ['theirs']), `the program ends: the person's words come back in one piece, the same that the wrapper's file said all along, another conversation's message goes back to its sender: ${show(en)}`, show(en));
ok(is(ki.left, ['two', 'three']) && is(st.back, ['stop: two,three']) && is(st.left, []) && is(st.from, ['next-turn', 'next-turn']), `the wrapper is killed: its file says them: ${show(ki.left)}; a Stop: they come back once, and the file no longer says that they wait; the list and the file say from when on a mode picked holds: ${show(st)}`, show({ ki, st }));
ok(is(ru.rows, ['system: no words', 'user: two']) && is(ru.left, ['two']) && is(ruRed.rows, ['user: no words', 'user: two']), `the wrapper's own line to try a tool again is nobody's: a run that ends while it waits has lost no message of a person's: ${show(ru)}; RED (its row said to be a person's, which nothing gives back): ${show(ruRed.rows)}`, show({ ru, ruRed }));
ok(f.file === '; one; ; two; ;' && /one; two;/.test(fRed.file) && /two; ; two;/.test(fGap.file), `the file says a message from its coming to its going, with no moment between in which nobody has it: ${f.file}; RED (not written as it goes): ${fRed.file}; RED (written as it leaves the list): ${fGap.file}`, show({ f, fRed, fGap }));

ok(ov.file === '; one; one+two; two+one; one; ;' && is(ov.ran, ['two: own - -', 'one: own - -']) && /one\+two; two; /.test(ovRed.file), `the second is steered over the first, which has not gone yet: both wait until each goes: ${ov.file}; RED: ${ovRed.file}`, show({ ov, ovRed }));
ok(ta.file === '; one; one+two; ;' && /one\+two; one; ;/.test(taRed.file), `a Stop takes both: the file names neither from then on: ${ta.file}; RED (the first is marked after the file is written): ${taRed.file}`, show({ ta, taRed }));

console.log('③ a reminder nobody typed runs in what stands as it begins');
// (the hub's answer to each of the wrapper's questions is one address that holds it)
const REMINDS = { VIBESPACE_API: `data:application/json,${encodeURIComponent(show({ block: true, reason: 'tidy up' }))}#`, VIBESPACE_SESSION_TOKEN: 'vsst_test' }, REMINDER = '<vibespace-reminder>tidy up</vibespace-reminder>';
/** it waits behind a message, no mode was picked, and one is picked now */
const reminded = (file) => scene(file, { env: REMINDS }, async (s) => { const list = () => s.of('queue_changed').at(-1)?.items || []; await s.piece(m1); await s.begins(1); await s.piece(m2); await s.on(); await s.until(() => list().some((r) => r.kind === 'system'), 'the reminder'); await s.piece(mode('accept-edits')); await s.readOn(); const marks = list().map((r) => r.asSent === true); await s.on(); return { marks }; });
const [rm, rmRed] = await Promise.all([reminded(REAL), reminded(redOf('reminder-as-queued', ['if (!opts.as && !opts.nudge) opts.as', 'if (!opts.as) opts.as'], ['return !q.opts?.nudge && KEYS', 'return KEYS']))]);
ok(is(rm.ran, ['one: own - -', 'two: own - -', `${REMINDER}: accept-edits - -`]) && is(rm.marks, [false]) && rmRed.ran?.at(-1) === `${REMINDER}: own - -` && is(rmRed.marks, [true]), `${show(rm.ran?.at(-1))}, and its row says nothing of another mode; RED (it keeps what stood as it was queued): ${show(rmRed.ran?.at(-1))}`, show({ rm, rmRed }));
report();
