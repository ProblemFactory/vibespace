#!/usr/bin/env node
// NOTHING THAT WAITS IS LOST, over the Agent Client Protocol (row B-b79a; data/bin/acp-wrapper.js; src/queue-putback.js leftWaitingOf): the agent's end and the wrapper's death, a conversation that could not be opened,
// a Stop while the agent is asked for the next message's mode, and what the wrapper's file says at each moment. The REAL wrapper over a stand-in agent (scripts/lib/acp-waits-world.mjs).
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
/** a Stop while the agent is asked for the next message's mode, and one more */
const stopped = (file) => scene(file, { env: { LATE: '700' } }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(m2, mode('plan'), m3); await s.readOn(); await s.ends(); await s.piece({ type: 'interrupt' }, { type: 'interrupt' }); await s.orNever(() => s.ran().length > 1, 2500); return { back: backs(s) }; });
/** …and the agent ends before it has answered: the message was another conversation's */
const cutOff = (file) => scene(file, { env: { LATE: '3000' } }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece({ ...peer }); await s.readOn(); await s.piece(mode('plan')); await s.until(() => s.asked().length === 1, 'the narrower mode'); await s.ends(); await s.piece({ type: 'interrupt' }); await s.dies(); return { peers: s.of('peer_result').map((x) => `${x.ok} ${x.text || ''}`) }; });
/** the message that runs is no longer among those that wait: the wrapper is killed while it runs */
const running = (file) => scene(file, {}, async (s) => { await s.piece(m1); await s.begins(1); await s.orNever(() => !leftWaitingOf(s.meta()), 3000); await s.killed(); return { left: leftWaitingOf(s.meta())?.items.map((i) => i.text) || [] }; });
/** ALL THAT THE FILE EVER SAID of what waits, one after the other; its timer takes a minute here */
const KEPT = [['  metaTimer = null;\n', "  metaTimer = null; try { fs.appendFileSync(metaFile + '.all', ((meta.left && meta.left.items) || []).map((i) => i.text).join('+') + ';\\n'); } catch { }\n"], ['metaTimer = setTimeout(persistMeta, 200);', 'metaTimer = setTimeout(persistMeta, 60000);']];
const fileOf = (tag, o, play, ...cuts) => scene(redOf(tag, ...KEPT, ...cuts), o, async (s) => { await s.piece(m1); await s.begins(1); await play(s); return { file: s.written() }; });
const oneMore = async (s) => { await s.piece(m2); await s.readOn(); await s.on(); }, stopsIt = async (s) => { await s.piece(m2, mode('plan'), m3); await s.readOn(); await s.ends(); await s.piece({ type: 'interrupt' }); await s.until(() => s.of('prompt_end').length > 1, 'its end'); }, refusesIt = async (s) => { await s.piece(mode('plan'), m2); await s.readOn(); await s.ends(); await s.until(() => s.of('prompt_end').length > 1, 'its end'); };
const [f1, f1Red, f2, f2Red, f3, f3Red] = await Promise.all([fileOf('file', {}, oneMore), fileOf('nobody-has-it', {}, oneMore, ['publishQueue(true);', 'publishQueue();']), fileOf('file-stop', { env: { LATE: '700' } }, stopsIt), fileOf('twice-in-the-file', { env: { LATE: '700' } }, stopsIt, ['if (activePrompt) activePrompt.cancelled = true;   // first: the file says no more that what went back waits\n      if (dropped.length) publishQueue();', 'if (dropped.length) publishQueue();\n      if (activePrompt) activePrompt.cancelled = true;']),
  fileOf('file-refused', { env: { REFUSE: 'plan' } }, refusesIt), fileOf('still-in-the-file', { env: { REFUSE: 'plan' } }, refusesIt, ['if (mine.dispatched) scheduleMeta(); else writeMetaNow();', 'scheduleMeta();'])]);
ok(f1.file === '; one; ; two; ;' && f1Red.file === '; one; ; two; ; two; ;', `the file says a message from its coming to its going, with no moment between in which nobody has it: ${f1.file}; RED (written as it leaves the list): ${f1Red.file}`, show({ f1, f1Red }));
ok(f2.file === '; one; ; two; two+three; ;' && f2Red.file === '; one; ; two; two+three; two; ;', `at a Stop none of what went back is said to wait any more: ${f2.file}; RED: ${f2Red.file}`, show({ f2, f2Red }));
ok(f3.file === '; one; ; two; ;' && f3Red.file === '; one; ; two;', `nor is one that went back because the agent did not take its mode: ${f3.file}; RED: ${f3Red.file}`, show({ f3, f3Red }));
const [en, k, un, st, enRed, stRed, co, coRed, ru, ruRed] = await Promise.all([ended(REAL), killed, unopened, stopped(REAL), ended(redOf('in-silence', ["  if (own.length) record('queue_dropped', LEFT.ends(own.map(droppedRow)));\n  if (queued.length)", '  if (queued.length)'])),
  stopped(redOf('twice', ['&& !activePrompt.cancelled && activePrompt.blocks', '&& activePrompt.blocks'])), cutOff(REAL), cutOff(redOf('forgets-it', ['!(activePrompt.cancelled && theirs(activePrompt))', '!activePrompt.cancelled'])), running(REAL), running(redOf('still-waits', ['    writeMetaNow();   // it waits no more\n', '']))]);
ok(is(enRed.back, []) && is(en.left, ['two', 'three']) && is(en.back, ['exit: two,three']) && en.same === true && is(en.peers, ['false theirs']), `the agent ends: the person's words come back in one piece, the same that the wrapper's file said all along, another conversation's message goes back to its sender: ${show(en)}; RED (not said): ${show(enRed.back)}`, show({ en, enRed }));
ok(is(k.left, ['two', 'three']), `the wrapper is killed: its file says them: ${show(k.left)}`, show(k));
ok(is(un.back, ['exit: one']) && is(un.peers, ['false theirs']), `the conversation could not be opened: what was typed before that comes back too: ${show(un)}`, show(un));
ok(st.ran.length === 1 && is(st.back, ['stop: two,three']) && stRed.back?.length === 2, `a Stop while the agent is asked for the next one's mode, and a second one: nothing more runs, and both come back once: ${show(st)}; RED: ${show(stRed.back)}`, show({ st, stRed }));
ok(co.peers?.filter((x) => x === 'false theirs').length === 1 && is(coRed.peers?.filter((x) => x.startsWith('false')), []), `…and the agent ends before it answers: another conversation's message goes back all the same: ${show(co.peers)}; RED: ${show(coRed.peers)}`, show({ co, coRed }));
ok(is(ru.left, []) && is(ruRed.left, ['one']), `killed while a message runs: the file no longer says that one waits: ${show(ru.left)}; RED (not written as it goes): ${show(ruRed.left)}`, show({ ru, ruRed }));
report();
