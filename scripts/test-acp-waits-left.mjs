#!/usr/bin/env node
// NOTHING THAT WAITS IS LOST, over the Agent Client Protocol (row B-b79a; data/bin/acp-wrapper.js; src/queue-putback.js leftWaitingOf): the agent's end and the wrapper's death, a conversation that could not be opened,
// a Stop while the agent is asked for the next message's mode, and what the wrapper's file says at each moment. The REAL wrapper over a stand-in agent (scripts/lib/acp-waits-world.mjs).
// …and VibeSpace's own reminder at a stop, which nobody typed: it runs in what stands as it begins.
// What each message runs under: test-acp-waits-its-mode. A red copy for each part.
import './scratch.mjs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { acpWorld } from './lib/acp-waits-world.mjs';

const { ok, report } = checker();
const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url), { leftWaitingOf } = require(path.join(REPO, 'src/queue-putback.js'));
const { REAL, redOf, scene, m1, m2, m3, mode, show, is } = acpWorld('acp-waits-left');
const peer = { type: 'peer-message', text: 'theirs', fromName: 'other', kind: 'peer' };

const backs = (s) => s.of('queue_dropped').map((x) => `${x.by}: ${x.items.map((i) => i.text).join()}`);
const ended = (file) => scene(file, { mode: 'plan' }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(m2, peer, mode('build'), m3); await s.readOn(); await s.until(() => leftWaitingOf(s.meta())?.items.length === 2, 'the file'); const left = leftWaitingOf(s.meta()); await s.dies(); const then = leftWaitingOf(s.meta()); return { left: left.items.map((i) => i.text), back: backs(s), same: !!then && then.dropId === s.of('queue_dropped').at(-1)?.dropId, peers: s.of('peer_result').map((x) => `${x.ok} ${x.text || ''}`).filter((x) => x.startsWith('false')) }; });
const killed = scene(REAL, { mode: 'plan' }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(m2, m3); await s.until(() => leftWaitingOf(s.meta())?.items.length === 2, 'the file'); await s.killed(); return { left: leftWaitingOf(s.meta())?.items.map((i) => i.text) }; });
const unopened = scene(REAL, { env: { WAITS: '1', NO_SESSION: '1' } }, async (s) => { await s.piece(m1, peer); s.opens(); await s.gone(); return { back: backs(s), peers: s.of('peer_result').map((x) => `${x.ok} ${x.text}`) }; });
/** a Stop while the agent is asked for the next message's mode, and one more; it answers once both are read */
const stopped = (file) => scene(file, { env: { HOLD: '1' } }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(m2, mode('plan'), m3); await s.until(() => s.asked().length === 1, 'the narrower mode'); await s.readOn(); await s.ends(); await s.piece({ type: 'interrupt' }, { type: 'interrupt' }); s.answersAll(); await s.orNever(() => s.ran().length > 1, 2500); return { back: backs(s) }; });
/** …and the agent ends before it has answered: the message was another conversation's */
const cutOff = (file) => scene(file, { env: { HOLD: '1' } }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece({ ...peer }); await s.readOn(); await s.piece(mode('plan')); await s.until(() => s.asked().length === 1, 'the narrower mode'); await s.ends(); await s.piece({ type: 'interrupt' }); await s.dies(); return { peers: s.of('peer_result').map((x) => `${x.ok} ${x.text || ''}`) }; });
/** the message that runs is no longer among those that wait: the wrapper is killed while it runs */
const running = (file) => scene(file, {}, async (s) => { await s.piece(m1); await s.begins(1); await s.orNever(() => !leftWaitingOf(s.meta()), 3000); await s.killed(); return { left: leftWaitingOf(s.meta())?.items.map((i) => i.text) || [] }; });
/** ALL THAT THE FILE EVER SAID of what waits, one after the other; its timer takes a minute here */
const KEPT = [['  metaTimer = null;\n', "  metaTimer = null; try { fs.appendFileSync(metaFile + '.all', ((meta.left && meta.left.items) || []).map((i) => i.text).join('+') + ';\\n'); } catch { }\n"], ['metaTimer = setTimeout(persistMeta, 200);', 'metaTimer = setTimeout(persistMeta, 60000);']];
/** THE WRAPPER TELLS A TURN'S END, AND THE AGENT HAS ITS PROMPT, A MOMENT BEFORE THE FILE IS WRITTEN: who reads the file on that word reads it too early on a slow machine. So it is asked once more, with nothing typed:
 *  its ack comes when the wrapper is through with all it was at, and writes nothing itself (the list asked for again would, and hide what the red copies leave out) */
const isThrough = (s) => s.piece({ type: 'chat-input', text: '' });
const fileOf = (tag, o, play, ...cuts) => scene(redOf(tag, ...KEPT, ...cuts), o, async (s) => { await s.piece(m1); await s.begins(1); await play(s); await isThrough(s); return { file: s.written() }; });
/** …and a copy that stands in that very moment, right before `write`, until the scene lets it go: what the file says on the word alone, and once the wrapper is through */
const heldAt = (tag, o, play, write, when) => scene(redOf(tag, ...KEPT, [write, `while (${when} && !fs.existsSync(path.join(path.dirname(metaFile), 'answers'))) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5); ${write}`]), o, async (s) => { await s.piece(m1); await s.begins(1); await play(s); const early = s.written(); s.answers(); await isThrough(s); return { early, file: s.written() }; });
const oneMore = async (s) => { await s.piece(m2); await s.readOn(); await s.on(); }, stopsIt = async (s) => { await s.piece(m2, mode('plan'), m3); await s.until(() => s.asked().length === 1, 'the narrower mode'); await s.readOn(); await s.ends(); await s.piece({ type: 'interrupt' }); s.answersAll(); await s.until(() => s.of('prompt_end').length > 1, 'its end'); }, refusesIt = async (s) => { await s.piece(mode('plan'), m2); await s.readOn(); await s.ends(); await s.until(() => s.of('prompt_end').length > 1, 'its end'); };
const [f1, f1Red, f2, f2Red, f3, f3Red] = await Promise.all([fileOf('file', {}, oneMore), fileOf('nobody-has-it', {}, oneMore, ['publishQueue(true);', 'publishQueue();']), fileOf('file-stop', { env: { HOLD: '1' } }, stopsIt), fileOf('twice-in-the-file', { env: { HOLD: '1' } }, stopsIt, ['      if (activePrompt) activePrompt.cancelled = true;   // first: the file says no more that what went back waits\n', ''], ['      if (dropped.length) publishQueue();\n', '      if (dropped.length) publishQueue();\n      if (activePrompt) activePrompt.cancelled = true;\n']),
  fileOf('file-refused', { env: { REFUSE: 'plan' } }, refusesIt), fileOf('still-in-the-file', { env: { REFUSE: 'plan' } }, refusesIt, ['if (mine.dispatched) scheduleMeta(); else writeMetaNow();', 'scheduleMeta();'])]);
ok(f1.file === '; one; ; two; ;' && f1Red.file === '; one; ; two; ; two; ;', `the file says a message from its coming to its going, with no moment between in which nobody has it: ${f1.file}; RED (written as it leaves the list): ${f1Red.file}`, show({ f1, f1Red }));
ok(f2.file === '; one; ; two; two+three; ;' && f2Red.file === '; one; ; two; two+three; two; ;', `at a Stop none of what went back is said to wait any more: ${f2.file}; RED: ${f2Red.file}`, show({ f2, f2Red }));
ok(f3.file === '; one; ; two; ;' && f3Red.file === '; one; ; two;', `nor is one that went back because the agent did not take its mode: ${f3.file}; RED: ${f3Red.file}`, show({ f3, f3Red }));
const held = await Promise.all([heldAt('held-as-it-goes', {}, oneMore, 'writeMetaNow();   // it waits no more', 'promptSeq > 1'), heldAt('held-at-its-end', { env: { REFUSE: 'plan' } }, refusesIt, 'if (mine.dispatched) scheduleMeta(); else writeMetaNow();', '!mine.dispatched')]);
ok(held.every((h) => h.early === '; one; ; two;' && h.file === '; one; ; two; ;'), `the file is read once the wrapper is through, however long it stood between its word and the file, as a message goes and as one comes back: ${show(held.map((h) => h.file))}; RED (read on the word alone): ${show(held.map((h) => h.early))}`, show(held));
/** a Stop of a message that runs, one waiting behind it: its word to the agent, noted among what the file says */
const CANCEL = ["notify('session/cancel', { sessionId: meta.sessionId });", "fs.appendFileSync(metaFile + '.all', 'cancel;\\n'); notify('session/cancel', { sessionId: meta.sessionId });"];
const stopsOne = async (s) => { await s.piece(m2); await s.readOn(); await s.piece({ type: 'interrupt' }); await s.until(() => s.of('prompt_end').length > 0, 'its end'); };
/** VibeSpace's own reminder at a stop waits behind a message, and a narrower mode is picked meanwhile. The hub's answer to each of the wrapper's questions is one address that holds it */
const REMINDS = { VIBESPACE_API: `data:application/json,${encodeURIComponent(show({ block: true, reason: 'tidy up' }))}#`, VIBESPACE_SESSION_TOKEN: 'vsst_test' }, REMINDER = '<vibespace-reminder>tidy up</vibespace-reminder>';
const reminded = (file) => scene(file, { env: REMINDS }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(m2); await s.on(); await s.until(() => s.list().some((r) => r.kind === 'system'), 'the reminder'); await s.piece(mode('plan')); await s.readOn(); const marks = s.list().map((r) => r.asSent === true); await s.on(); await s.readOn(); return { marks, said: s.said('runs-as-sent').length }; });   // (`readOn`: that it runs is read from the agent's file, what the wrapper said of it from the pipe, which may be behind)
const beside = Promise.all([fileOf('cancel-first', {}, stopsOne, CANCEL), fileOf('cancel-behind-the-file', {}, stopsOne, CANCEL, ['      if (activePrompt?.dispatched) {\n', '      if (dropped.length) publishQueue();\n      if (activePrompt?.dispatched) {\n']),
  reminded(REAL), reminded(redOf('reminder-as-queued', ['if (!opts.as && !opts.nudge) opts.as', 'if (!opts.as) opts.as'], ['standAs(opts.nudge ? stands : opts.as, mine)', 'standAs(opts.as, mine)']))]);
beside.catch(() => { });   // said where it is read
const [en, k, un, st, enRed, stRed, co, coRed, ru, ruRed] = await Promise.all([ended(REAL), killed, unopened, stopped(REAL), ended(redOf('in-silence', ["  if (own.length) record('queue_dropped', LEFT.ends(own.map(droppedRow)));\n  if (queued.length)", '  if (queued.length)'])),
  stopped(redOf('twice', ['&& !activePrompt.cancelled && activePrompt.blocks', '&& activePrompt.blocks'])), cutOff(REAL), cutOff(redOf('forgets-it', ['!(activePrompt.cancelled && theirs(activePrompt))', '!activePrompt.cancelled'])), running(REAL), running(redOf('still-waits', ['    writeMetaNow();   // it waits no more\n', '']))]);
ok(is(enRed.back, []) && is(en.left, ['two', 'three']) && is(en.back, ['exit: two,three']) && en.same === true && is(en.peers, ['false theirs']), `the agent ends: the person's words come back in one piece, the same that the wrapper's file said all along, another conversation's message goes back to its sender: ${show(en)}; RED (not said): ${show(enRed.back)}`, show({ en, enRed }));
ok(is(k.left, ['two', 'three']), `the wrapper is killed: its file says them: ${show(k.left)}`, show(k));
ok(is(un.back, ['exit: one']) && is(un.peers, ['false theirs']), `the conversation could not be opened: what was typed before that comes back too: ${show(un)}`, show(un));
ok(st.ran.length === 1 && is(st.back, ['stop: two,three']) && stRed.back?.length === 2, `a Stop while the agent is asked for the next one's mode, and a second one: nothing more runs, and both come back once: ${show(st)}; RED: ${show(stRed.back)}`, show({ st, stRed }));
ok(co.peers?.filter((x) => x === 'false theirs').length === 1 && is(coRed.peers?.filter((x) => x.startsWith('false')), []), `…and the agent ends before it answers: another conversation's message goes back all the same: ${show(co.peers)}; RED: ${show(coRed.peers)}`, show({ co, coRed }));
ok(is(ru.left, []) && is(ruRed.left, ['one']), `killed while a message runs: the file no longer says that one waits: ${show(ru.left)}; RED (not written as it goes): ${show(ruRed.left)}`, show({ ru, ruRed }));
const [cf, cfRed, rm, rmRed] = await beside;
ok(cf.file === '; one; ; two; cancel; ;' && cfRed.file === '; one; ; two; ; cancel; ;', `a Stop goes to the agent before the file is written without what went back: ${cf.file}; RED (behind it): ${cfRed.file}`, show({ cf, cfRed }));
ok(is(rm.ran, ['one: build m-a low', 'two: build m-a low', `${REMINDER}: plan m-a low`]) && is(rm.marks, [false]) && rm.said === 0, `a reminder nobody typed runs in the mode that stands as it begins, and nothing speaks of it as sent in another: ${show(rm.ran?.at(-1))}`, show(rm));
ok(rmRed.ran?.at(-1) === `${REMINDER}: build m-a low` && is(rmRed.marks, [true]) && rmRed.said === 1, `RED (it keeps what stood as it was queued): ${show(rmRed.ran?.at(-1))}`, show(rmRed));
report();
