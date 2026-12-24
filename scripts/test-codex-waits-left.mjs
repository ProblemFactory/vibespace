#!/usr/bin/env node
// NOTHING THAT WAITS IS LOST (row B-b79a; data/bin/codex-chat-wrapper.js, «A MESSAGE THAT WAITS RUNS AS IT WAS TYPED»; src/queue-putback.js leftWaitingOf): a Stop, the end of the program and of the wrapper with it,
// the wrapper's death (also as a start is out, and in the middle of a Stop), a hub that starts anew. The REAL wrapper over a stand-in program that keeps a queue of its own (scripts/lib/codex-waits-world.mjs).
// Which messages wait, and what each runs under: test-codex-waits-its-mode
// A red copy for each part.
import './scratch.mjs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { waitsWorld } from './lib/codex-waits-world.mjs';

const { ok, report } = checker();
const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url);
const { leftWaitingOf } = require(path.join(REPO, 'src/queue-putback.js')), { programRowsOf } = require(path.join(REPO, 'src/queue-chips.js'));
const { redOf, REAL, scene, m1, m2, m3, mode, peer, RO, show, is, over } = await waitsWorld('codex-waits-left');

const waiting = (file, then, env = {}) => scene(file, { mode: 'read-only', env }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(m2); await s.until(() => s.rows().length === 1); await s.piece(mode('yolo'), m3, peer); await s.until(() => s.rows().length === 3); return then(s); });
const words = (s) => s.events('queue_dropped').map((q) => `${q.by}: ${q.items.map((i) => i.text).join(', ')}`), handed = (s) => s.events('peer_message_result').filter((r) => !r.ok).map((r) => r.text);
const stop = (s) => (async () => { await s.piece({ type: 'interrupt' }); await s.until(() => s.events('turn_aborted').length > 0 && s.rows().length === 0); await s.orNever(() => s.ran().length > 1); return { words: words(s), handed: handed(s), left: s.rows() }; })();
const end = (s) => (async () => { await s.programEnds(); const held = s.meta().queue.filter((r) => r.held).length, left = leftWaitingOf(s.meta()); return { words: words(s), handed: handed(s), held, left: left && `${left.by}: ${left.items.map((i) => i.text).join(', ')}`, same: !!left && left.dropId === s.events('queue_dropped').at(-1).dropId }; })();
/** …and the wrapper ended from outside: it writes no record, its file says it (as it is told to end it writes that once more) */
const death = (sig) => (s) => (async () => { if (sig === 'SIGKILL') await s.until(() => { try { return s.meta().queue.length === 3; } catch { return false; } }); await s.kill(sig); const left = leftWaitingOf(s.meta()); return { words: words(s), left: left && `${left.by}: ${left.items.map((i) => i.text).join(', ')}`, program: programRowsOf(s.meta().queue).map((r) => r.preview) }; })();
/** its start is out, the program has not answered and no turn began; then the program ends, or the wrapper from outside */
const startOut = (file, ends) => scene(file, { mode: 'read-only', env: { NO_ANSWER: 'two' } }, async (s) => { const say = (r) => r && `${r.by}: ${r.items.map((i) => i.text + (i.started ? ' (its start was out)' : '')).join(', ')}`; await s.piece(m1); await s.begins(1); await s.piece(mode('yolo'), m2); await s.until(() => s.rows().length === 1); await s.turnEnds(); await s.until(() => s.asked('turn/start').length === 2); await s.orNever(() => { try { return s.meta().left.items[0].started === true; } catch { return false; } }, 2000); await ends(s); return { words: s.events('queue_dropped').map(say), left: say(leftWaitingOf(s.meta())), gone: s.events('webui_user_retracted').length }; });
/** THE FILE SAYS IT AT ONCE: as a row comes, as its start goes out, as its turn began, at a Stop. Here the timer that writes the file otherwise takes a minute */
const SLOW = ['metaTimer = setTimeout(persistMeta, 200);', 'metaTimer = setTimeout(persistMeta, 60000);'];
const atOnce = (name, env, play, ...cuts) => scene(redOf(name, SLOW, ...cuts), { mode: 'read-only', env }, async (s) => {
  const now = () => { try { const l = leftWaitingOf(s.meta()); return l ? l.items.map((i) => i.text + (i.started ? ' (its start was out)' : '')).join(', ') : ''; } catch { return 'no file'; } };
  await s.piece(m1); await s.begins(1); await s.piece(mode('yolo'), m2, m3); await s.until(() => s.rows().length === 2);
  return { file: await play(s, async (want) => { await s.orNever(() => now() === want); return now(); }) };
});
const comesAndGoes = async (s, says) => { const came = await says('two, three'); await s.on(); const began = await says('three'); await s.piece({ type: 'interrupt' }); await s.until(() => s.events('queue_dropped').length > 0); return [came, began, await says('')]; };
const goesOut = async (s, says) => { await s.turnEnds(); await s.until(() => s.asked('turn/start').length === 2); return [await says('two (its start was out), three')]; };
/** …and in the middle of a Stop: the first of two rows is out of the program's queue, the delete of the second has no answer yet */
const sweptOut = (file) => scene(file, { mode: 'read-only', env: { NO_DELETE: 'three' } }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(m2, m3); await s.until(() => s.rows().length === 2); await s.piece({ type: 'interrupt' }); await s.until(() => s.asked('thread/queue/delete').length === 2); await s.orNever(() => { try { return !!leftWaitingOf(s.meta()); } catch { return false; } }); await s.kill('SIGKILL'); const left = leftWaitingOf(s.meta()); return { words: words(s), left: left && `${left.by}: ${left.items.map((i) => i.text).join(', ')}` }; });
/** …and once the Stop has given them back they are in no file: neither moment waits for the timer */
const sweptOver = (file) => scene(file, { mode: 'read-only' }, async (s) => { await s.piece(m1); await s.begins(1); await s.piece(m2, m3); await s.until(() => s.rows().length === 2); await s.piece({ type: 'interrupt' }); await s.until(() => s.events('queue_dropped').length > 0); const none = () => { try { return !leftWaitingOf(s.meta()); } catch { return false; } }; await s.orNever(none); return { words: words(s), none: none() }; });
const anew = (s) => (async () => { const n = s.events('queue_changed').length; await s.piece({ type: 'queue-resync' }); await s.until(() => s.events('queue_changed').length > n); return { rows: s.rows() }; })();

const NOT_ASKED = ['const askedOnly = (r) => r.begins && r.begun === turnsBegunCount;', 'const askedOnly = () => false;'];
const [st, stR, en, de, deT, an, anR, ot, otR, od, odR, fi, fiR, fbR, fsR, fo, foR, sw, swR, swS, swL, so, soR] = await Promise.all([
  waiting(REAL, stop), waiting(redOf('peer-lost', ["  for (const r of peers) peerBack(r, exit ? ", "  for (const r of []) peerBack(r, exit ? "]), stop), waiting(REAL, end), waiting(REAL, death('SIGKILL')), waiting(REAL, death('SIGTERM')), waiting(REAL, anew), waiting(redOf('unlisted', ['items = [...items, ...listedRows()];', 'items = [...items, ...(force && heldRows.length > 1 && queueResyncAsked ? [] : listedRows())];'], ['function resyncQueue() {\n', 'let queueResyncAsked = false;\nfunction resyncQueue() {\n  queueResyncAsked = true;\n']), anew),
  startOut(REAL, (s) => s.programEnds()), startOut(redOf('start-out', NOT_ASKED), (s) => s.programEnds()), startOut(REAL, (s) => s.kill('SIGKILL')), startOut(redOf('start-out-killed', NOT_ASKED), (s) => s.kill('SIGKILL')),
  atOnce('at-once', {}, comesAndGoes), atOnce('comes-later', {}, comesAndGoes, ['row.frame.apart = true; writeMetaNow(); sayRow(row);', 'row.frame.apart = true; scheduleMeta(); sayRow(row);']), atOnce('leaves-later', {}, comesAndGoes, ['heldRows.splice(at, 1); writeMetaNow();', 'heldRows.splice(at, 1); scheduleMeta();']), atOnce('stop-later', {}, comesAndGoes, ['  if (!exit) writeMetaNow();', '  if (!exit) scheduleMeta();']),
  atOnce('out-at-once', { NO_ANSWER: 'two' }, goesOut), atOnce('out-later', { NO_ANSWER: 'two' }, goesOut, ['row.begun = turnsBegunCount; writeMetaNow();', 'row.begun = turnsBegunCount; scheduleMeta();']),
  sweptOut(REAL), sweptOut(redOf('swept-unsaid', ['const own = [...takenOut, ...heldRows', 'const own = [...heldRows'])), sweptOut(redOf('swept-at-once', SLOW)), sweptOut(redOf('swept-later', SLOW, ['        writeMetaNow();   // no queue holds it now', '        scheduleMeta();   // no queue holds it now'])),
  sweptOver(redOf('swept-over', SLOW)), sweptOver(redOf('swept-over-later', SLOW, ['  takenOut = []; writeMetaNow();', '  takenOut = []; scheduleMeta();'])),
]);
over();

console.log('nothing that waits is lost');
ok(is(st.words, ['stop: three', 'stop: two']) && is(st.handed, ['theirs']) && is(st.ran, [`one: ${RO}`]) && is(st.left, []), 'a Stop: the person\'s words go back into the box, those of the program\'s queue in front, another conversation\'s to its sender, and nothing begins', show(st));
ok(is(stR.handed, []), 'RED (peers not handed back): theirs is lost', show(stR));
ok(is(en.words, ['exit: three']) && is(en.handed, ['theirs']) && en.held === 0 && en.left === 'exit: three' && en.same, 'the program ends, and the wrapper with it: the same, and its file lists none of it any more but says what it gave back, under the id that record had, for a hub that was away; the program keeps its own row', show(en));
ok([de, deT].every((r) => is(r.words, []) && r.left === 'exit: three' && is(r.program, ['two'])), 'the wrapper is killed outright, or told to end: its file names what waited with it, and the hub gives the person\'s words back from there; the program\'s row is not among them', show([de, deT]));
ok(is(ot.words, ['exit: two (its start was out)']) && ot.left === ot.words[0] && ot.gone === 0 && is(od.words, []) && od.left === ot.words[0], 'a message whose start was sent while no turn of it began is given back too, said as one that was out: at the program\'s end, and from its file where the wrapper was killed outright; its own line stays in the conversation', show([ot, od]));
ok(is(otR.words, []) && !otR.left && !odR.left, 'RED (its start taken for its turn): the program may never have had it, and nobody says so', show([otR, odR]));
ok(is(sw.words, []) && sw.left === 'exit: two' && is(swR.words, []) && swR.left === null, 'killed in the middle of a Stop: what the Stop has taken out of the program\'s queue and not given back yet is in its file; RED: no queue holds it and nobody says so', show([sw, swR]));
ok(swS.left === 'exit: two' && swL.left === null && is(swL.words, []) && is(so.words, ['stop: two, three']) && so.none && is(soR.words, so.words) && !soR.none, 'the file says so at once as the Stop takes it out, and at once no more once it is given back; REDS (each left to the timer): not yet, and still', show([swS, swL, so, soR]));
ok(is(fi.file, ['two, three', 'three', '']) && is(fo.file, ['two (its start was out), three']), 'its file says what waits at once: as they come, as a start goes out, as its turn began, at a Stop (here the timer that writes it otherwise takes a minute)', show([fi, fo]));
ok(fiR.file && fiR.file[0] !== 'two, three' && fbR.file && fbR.file[1] !== 'three' && fsR.file && fsR.file[2] === 'three' && is(foR.file, ['two, three']), 'RED (left to that timer, each in a copy of its own): the file does not say it', show([fiR, fbR, fsR, foR]));
ok(is(an.rows, ['two', 'three (waits with us)', 'theirs (waits with us)']) && is(anR.rows, ['two']), 'a hub that starts anew asks for the list and is told all three; RED (the program\'s alone): two of them are missing', show([an, anR]));
report();
