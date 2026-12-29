#!/usr/bin/env node
// test-claude-stop-early — A MESSAGE JUST TYPED IS NOT LOST TO A STOP (row B-2f5a, 主开发 r18778, lane bl-paired-term). Claude Code runs its hooks on a prompt before the turn says its first word. Stopped meanwhile it cancels
// the hook, names the message all the same, and reads it never: it is in no record. Stopped before it has taken the message up it answers and stops nothing. What it says there is RECORDED:
// scripts/fixtures/claude-cli/2.1.358-prompt-interrupt.json (the real 2.1.358 and 2.1.335). The real wrapper over a program played by hand (scripts/lib/claude-jump-link.mjs), on this machine and over a link.
//  ① a Stop in the hook goes at once; the message is back in the box, once, marked as one that had begun, its picture named; what is typed next runs · over a link the same · with 2.1.335's words · RED (nobody listens to the hook, nor to the result): nowhere
//  ② a Stop at the first word: it stays in the conversation · RED (any error of that result taken for it): it is in the box too · ③ a hook that ran into its own time limit, no Stop: its turn goes on · RED (any cancelled hook): given back while it runs
//  ④ a program that says no word of its hooks: the result says it · RED: nowhere · ⑤ a command that was typed comes back too; a line of VibeSpace's own does not
//  ⑥ a Stop before the program has taken the message up waits for that word, and goes out then · RED: written at once, it stops nothing · it says no such word: the Stop goes after a moment · one that came too early all the same goes once more · over a link it goes at once, and once more
//    · two of them: one goes, both are answered · the hub's second step (two seconds behind a Stop, the program is ended) begins when the held one goes · RED: it ends the program while the Stop still waits
//  ⑦ a message handed over, whose own turn is stopped in the hook: back · RED: «kept», and nowhere
//  ⑧ another agent's message that jumps the queue does not go into the hook: it waits for the first word, the person's message stays in the conversation, and its own runs behind · RED: into the hook · over a link the same · that word does not come: it takes
//    the ordinary way, the turn is let run · what is typed meanwhile waits behind it
//  ⑨ the jump's own turn is stopped in its hook: its message is back with the hub, and one line says so · over a link the same · RED: taken for read
//  ⑩ a message marked «Not confirmed» that turns up there and is stopped in its hook: in the box · RED (looked for among the lines on their way alone): nowhere
//    · RED (its record's line taken for a message): back without its words
//  ⑫ a turn that runs, with a goal set in it: a Stop goes at once · RED: held · a silent program: at the bound, however often it is pressed · RED: never · the turn ends first: answered, and nothing else is stopped · RED: the next one is
//  ⑬ (主开发 r18857) the program ends by itself before its turn's first word: the message is in the box, in front of what waited behind it · RED: nowhere · the wrapper's file says so at any moment · RED: not in it · typed beside another agent's message, sent again, held, edited: each once, in the one place that is its own
//  ⑪ a turn that no line of ours opened (another agent's message, by the program's own inbox): the hub is told, once, and nothing goes into the box · RED: no word
// A scene waits for what happened, never for a time; what must not come is given a moment (HOLD). One that does not form is one red line by that name.
// Run: node scripts/test-claude-stop-early.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored, scratchDir } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { stage, J, HOLD, sleep, until, U, said, steer, state, init, RESULT, STOPPED, SPOKE, FRAME, WORDS, running, answer, goes, all, show, judge } from './lib/claude-jump-link.mjs';

const load0 = createRequire(import.meta.url), { leftWaitingOf } = load0('../src/queue-putback.js');
const { ok, report } = checker(), { CW, red, scene } = stage('stop-early');
const REC = JSON.parse(fs.readFileSync(new URL('./fixtures/claude-cli/2.1.358-prompt-interrupt.json', import.meta.url), 'utf8')).groups;
const HOOK = "      if (msg.outcome === 'cancelled' && stopOut) hookCut = true;", ENDS = 'Array.isArray(msg.errors) && PROMPT_CHECK.test(String(msg.errors[0]))';
const SHORT = ['EARLY_SILENT_MS = 10000;', 'EARLY_SILENT_MS = 900;'];   // (its road, not its length)
const LATER = ['metaTimer = setTimeout(persistMeta, 500)', 'metaTimer = setTimeout(persistMeta, 60000)'], WRITES = ['if (persistMeta()) scheduleMeta();   // what waits', "log('THE FILE'); if (persistMeta()) scheduleMeta();"], KEPT = ['function persistNow() {\n', "function persistNow() {\n  log('THE RECORDS');\n"];   // (a copy that says when it writes what)
const FILED = "log(`IN THE FILE [${((JSON.parse(fs.readFileSync(metaFile, 'utf8')).left || {}).items || []).map((i) => i.msgId).join()}]`);", AT_ONCE = ['inBatch = () => batchDepth > 0', 'inBatch = () => false'];   // (what the file says, as the hub would read it)
const PIECE = [['function flushRefused() {\n', `function flushRefused() {\n  noteLeft(); ${FILED}\n`], ['  const over = openedBack &&', `  ${FILED}\n  const over = openedBack &&`]], JUMP = ['persistMeta(); }   // r18753: and on disk', `persistMeta(); ${FILED} }   // r18753: and on disk`];   // …where a piece of input comes before the record of what is given back, and right behind it · as another agent's message goes
const RED = {
  deaf: red('deaf', [HOOK, '      '], [ENDS, 'false']), any: red('any', [ENDS, 'Array.isArray(msg.errors)']), limit: red('limit', [HOOK, "      if (msg.outcome === 'cancelled') hookCut = true;"]), silent: red('silent', [ENDS, 'false']),
  once: red('once', ['if (stopOut && !begins && stopping && unbegun() && still.some(', 'if (false && still.some(']),
  deafJoin: red('deaf-join', ['    if (ownTurn.length) joined(msg);\n', '']), forgets: red('forgets', ['ownTurn = waited.filter((x) => notNamed(x.line, names));', 'ownTurn = [];']),
  ended: red('ended', ['  if (!OFFSET_MODE) openerBack();\n', '']), unfiled: red('unfiled', ['const now = leftRows(); if (', 'const now = leftRows(); if (true || '], LATER), byLength: red('by-length', ['a.text === b.text', 'a.text.length === b.text.length'], LATER),
  anyStart: red('any-start', ['&& turnBusy && !awaitingStart)) ? msg.command_uuid', '&& turnBusy)) ? msg.command_uuid']), twice: red('twice', [' openers = []; if (msg.type !== \'result\') awaitingStart = false; }', ' }']), gone: red('gone', ["unreadBack(ownTurn.splice(0), 'held');", 'ownTurn = [];']),
  told: red('told', [" || (r && r.state !== 'handed')) continue;", ') continue;']), twoCards: red('two-cards', ['.filter((r) => r && !HR.has(r.msgId))', '.filter((r) => r)'], [' && !HR.has(q.msgId)).map(', ').map(']),
  slowFile: red('slow-file', ['    schedulePersist();\n    } finally { noteLeft(); endBatch(); noteLeft(); }', `    schedulePersist();\n    } finally { noteLeft(); endBatch(); const at = (n) => fs.existsSync(process.env.LD_DIR + '/' + n); while (at('hold') && !at('go')) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5); noteLeft(); }`]),
  counts: red('counts', WRITES), always: red('always', WRITES, ['if (sameRows(now, leftLast) || shuttingDown) return;', 'if (shuttingDown) return;']), order: red('order', WRITES, KEPT), fileFirst: red('file-first', WRITES, KEPT, AT_ONCE),
  tells: red('tells', ...PIECE), goes: red('goes', JUMP), listless: red('listless', ...PIECE, ['=> [...refusedRows.held, ', '=> [']), lingers: red('lingers', ...PIECE, ['  noteLeft();   // their record is kept\n', '']), midway: red('midway', JUMP, AT_ONCE),
  copied: red('copied', ["=> lineOf((HR.get(id) || {}).copy || '') ||", '=> (HR.get(id) || {}).copy ||']),
  head: red('head', ["=> lineOf((HR.get(id) || {}).copy || '') || lineOf(keptCopyOf((copies.get(id) || {}).line || '', id).copy);", "=> lineOf((copies.get(id) || {}).line || '');"]), unrecorded: red('unrecorded', ["=> lineOf((HR.get(id) || {}).copy || '') ||", '=> ']),
  runs: red('runs', ['awaitingStart && !openers.includes(BEGUN) && openers.some(', 'awaitingStart && openers.some(']), short: red('short', SHORT), anew: red('anew', SHORT, ['  if (prior) return true;   // …within', '  if (false) return true;   // …within'], ['bound: prior ? prior.bound : null', 'bound: (prior && clearTimeout(prior.bound), null)']),
  mute: red('mute', ['  meta.stopWaits = true; scheduleMeta();', '  ']), stays: red('stays', [' if (earlyStop) earlyOver(); }', ' }']), idle: red('idle', ['    writingJump = openEntry = entry;', '    writingJump = entry;']), nameless: red('nameless', ['const names = initNames(msg, initNamesSeen), waited = ', 'const names = null, waited = ']),
  untold: red('untold', ['  if (others > 0 || !known.size) record(', '  if (false) record(']), early: red('early', ['if (!holdEarlyStop(line)) stopGoes(line);', 'stopGoes(line);']), into: red('into', ['  if (unbegun()) { placeJump(entry, true);', '  if (false) { placeJump(entry, true);']), lost: red('lost', ['o = r && wordsOf(r.msgId); if (o) {', 'o = null; if (o) {']),
};

// ── the recorded turns, said for the message `id` ──
/** the lines of a recorded turn, up to the one that `end` finds (with it), or behind it */
const cutAt = (group, end) => { const at = REC[group].findIndex(end); return [REC[group].slice(0, at + 1), REC[group].slice(at + 1)]; };
const hookRuns = (r) => r.subtype === 'hook_started', isInit = (r) => r.subtype === 'init', starts = (r) => r.state === 'started';
const as = (rows, uuid, stop = 'person') => rows.map((r) => JSON.parse(J(r).replaceAll('CONVERSATION', init().session_id).replaceAll('MESSAGE', uuid).replaceAll('STOP', stop)));
const STOP = (id = 'person') => ({ type: 'control_request', request_id: id, request: { subtype: 'interrupt' } }), answers = (S, id) => S.recs.filter((r) => r.type === 'control_response' && r.response.request_id === id).length;
const box = (r) => (Array.isArray(r) ? r : r.recs).filter((x) => x.type === 'queue_dropped').flatMap((x) => (x.items || []).map((i) => i.msgId + (i.started ? ' begun' : '') + (i.attachments.length ? ' +' + i.attachments.map((a) => a.type).join() : '') + ':' + i.text)).join(' | ');
const WORDS0 = 'm0 begun:the words of m0', next = async (S) => { S.raw(said('b1')); return S.has('in', 'b1'); };

/** a message is typed, and stopped while the hook on it runs */
const inHook = (group = 'inHook', line = said('m0'), uuid = U('m0')) => async (S) => {
  const [a, b] = cutAt(group, hookRuns), f = {}; S.raw(line); f.goes = await until(() => S.text('in').includes(line.slice(2, 40)) || S.of('in', 'm0').length > 0);
  f.hook = await S.says(...as(a, uuid)); S.raw(STOP()); f.stop = await S.has('in', 'person'); f.over = await S.says(...as(b, uuid)); f.next = await next(S); return f;
};
const PICTURE = J({ uuid: U('m0'), type: 'user', message: { role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'iVBORw0KGgo=' } }, { type: 'text', text: 'the words of m0' }] }, webui_msg_id: 'm0' });
const atFirst = async (S) => { const [a, b] = cutAt('atFirstWord', isInit), f = {}; S.raw(said('m0')); f.goes = await S.has('in', 'm0'); f.first = await S.says(...as(a, U('m0'))); S.raw(STOP()); f.stop = await S.has('in', 'person'); f.over = await S.says(...as(b, U('m0'))); f.next = await next(S); return f; };
/** the hook ran into its own time limit: nobody pressed anything, and the turn goes on */
const ownLimit = async (S) => { const [a, b] = cutAt('inHook', isInit), f = {}; S.raw(said('m0')); f.goes = await S.has('in', 'm0'); f.runs = await S.says(...as(a.filter((r) => r.type !== 'control_response'), U('m0')), SPOKE); f.over = await S.says(RESULT, state('idle')); f.next = await next(S); return f; };
/** no word of a hook (a program that has none to say): the turn begins, and its result says why it ended */
const unsaid = async (S) => { const [a, b] = cutAt('inHook', starts), f = {}; S.raw(said('m0')); f.goes = await S.has('in', 'm0'); f.begun = await S.says(...as(a, U('m0'))); S.raw(STOP()); f.stop = await S.has('in', 'person'); f.over = await S.says(...as(b.filter((r) => !/^hook_/.test(r.subtype)), U('m0'))); f.next = await next(S); return f; };
const sideFile = (S) => { try { return JSON.parse(S.text('s.json')); } catch { return {}; } };   // what the hub reads
const tooEarly = (held = true, told = true) => async (S) => {
  const [a, b] = cutAt('inHook', (r) => r.state === 'queued'), f = {}; S.raw(said('m0')); f.goes = await S.has('in', 'm0'); f.queued = await S.says(...as(a, U('m0'))); S.raw(STOP()); S.note = { before: await S.has('in', 'person', held ? HOLD : undefined), waits: held && await until(() => sideFile(S).stopWaits === true, told ? undefined : HOLD * 2) };
  f.started = await S.says(...as([b[0]], U('m0'))); f.stop = await S.has('in', 'person'); S.note.went = held && await until(() => !sideFile(S).stopWaits && sideFile(S).stopWentAt > 0); f.over = await S.says(...as(b.slice(1), U('m0'))); f.next = await next(S); return f;
};
const noWord = async (S) => { const f = {}; S.raw(said('m0')); f.goes = await S.has('in', 'm0'); S.raw(STOP()); await sleep(HOLD * 2); S.note = { silent: S.of('in', 'person').length }; f.says = await S.says(state('running')); f.stop = await S.has('in', 'person'); return f; };
const swallowed = (again = true) => async (S) => { const f = await noWord(S), [a, b] = cutAt('tooEarly', (r) => r.type === 'control_response'); f.answered = await S.says(...as([a[1], a[2]], U('m0'))); await sleep(100); S.note.again = S.kinds('in').filter((k) => /^vs-stop-again/.test(k)).length; f.started = await S.says(...as([b[0]], U('m0'))); const once = await until(() => S.kinds('in').some((k) => /^vs-stop-again/.test(k)), again ? undefined : HOLD); if (again) f.once = once; return f; };
const twoStops = async (S) => { const f = {}; S.raw(said('m0')); f.goes = await S.has('in', 'm0'); S.raw(STOP('one')); S.raw(STOP('two')); f.folded = await until(() => answers(S, 'one') === 1); f.started = await S.says(...as(cutAt('inHook', starts)[0], U('m0'))); f.stop = await S.has('in', 'two'); await sleep(50); S.note = { one: S.of('in', 'one').length }; return f; };
/** handed over into a turn that ends without it: the program begins a turn for it, and that one is stopped in its hook */
const LONG = 'a line of a long message. '.repeat(360), long = J({ uuid: U('h1'), type: 'user', message: { role: 'user', content: [{ type: 'text', text: LONG }] }, webui_msg_id: 'h1', ...steer });   // 9360 letters: the history keeps the first 400 of it, and a file
const handedOn = (line = said('h1', steer)) => async (S) => {
  const [a, b] = cutAt('inHook', hookRuns), f = {}; S.raw(said('m0')); f.goes = await S.has('in', 'm0'); f.runs = await S.says(state('running'), init(U('m0')), SPOKE); S.raw(line); f.handed = await S.has('in', 'h1');
  f.hook = await S.says(RESULT, ...as(a.slice(1), U('h1'))); S.raw(STOP()); f.stop = await S.has('in', 'person'); f.over = await S.says(...as(b, U('h1'))); f.next = await next(S); return f;
};
/** another agent's message comes while the hook on the person's runs */
const jumps = (word = true) => async (S) => {
  const [a, b] = cutAt('atFirstWord', hookRuns), f = {}; S.raw(said('m0')); f.goes = await S.has('in', 'm0'); f.hook = await S.says(...as(a, U('m0'))); S.raw(FRAME); f.taken = await until(() => S.recs.some((r) => r.type === 'peer_result')); S.raw(said('b1', steer)); await sleep(HOLD);
  S.note = { inHook: S.kinds('in').filter((k) => k === 'stop').length, told: S.told().join(), listed: S.listed() }; if (!word) { f.back = await until(() => S.back().length > 0); f.on = await S.says(...as(b.slice(0, 2), U('m0')), SPOKE, RESULT, state('idle')); f.next = await S.has('in', 'b1'); return f; }
  const [c, d] = [b.slice(0, 2), b.slice(3)]; f.first = await S.says(...as(c, U('m0'))); f.stop = await S.has('in', 'stop'); f.over = await S.says(...as([b[2]], U('m0'), (S.of('in', 'stop')[0] || {}).request_id || 'no stop'), ...as(d, U('m0'))); f.runs = await S.has('in', 'MESSAGE'); return f;
};
/** the turn that the jump's message opens is stopped in its hook, by the person */
const jumpCut = async (S) => { const [a, b] = cutAt('inHook', hookRuns), f = await goes(S), uuid = (S.of('in', 'MESSAGE')[0] || {}).uuid || 'no stamp'; f.hook = await S.says(...as(a, uuid)); S.raw(STOP()); f.stop = await S.has('in', 'person'); f.over = await S.says(...as(b, uuid)); await until(() => S.back().length > 0, S.soon(HOLD)); f.next = await next(S); return f; };
/** …given to a link that dies: nobody can say whether it arrived. It did, and is stopped in its hook */
const doubted = async (S) => { const [a, b] = cutAt('inHook', hookRuns), f = {}; S.raw(said('m0')); f.goes = await S.has('in', 'm0'); f.again = await S.drops(1); f.said = await until(() => S.recs.some((r) => r.state === 'unconfirmed')); f.hook = await S.says(...as(a, U('m0'))); S.raw(STOP()); f.stop = await S.has('in', 'person'); f.over = await S.says(...as(b, U('m0'))); return f; };

/** the program begins a turn for what came by its own inbox, and that one is stopped in its hook */
const inbox = async (S) => { const [a, b] = cutAt('inHook', hookRuns), f = {}; f.hook = await S.says(...as(a, 'e2e00000-0000-4000-8000-00000000a9e7')); S.raw(STOP()); f.stop = await S.has('in', 'person'); f.over = await S.says(...as(b, 'e2e00000-0000-4000-8000-00000000a9e7')); f.next = await next(S); return f; };
/** a turn has long begun, and a goal is set in it: its line waits there. Then a Stop, or another agent's jump */
const inGoal = (line, kind, green = true) => async (S) => { const f = await running(S); S.raw({ type: 'set-goal', goal: 'ship it' }); f.goal = await until(() => S.text('in').includes('/goal ship it')); S.raw(line); S.note = { went: await S.has('in', kind, green ? undefined : HOLD) }; return f; };
/** a program that says nothing at all, and a person who presses again and again */
const presses = async (S) => { const f = {}; S.raw(said('m0')); f.goes = await S.has('in', 'm0'); let n = 0; const went = () => S.kinds('in').some((k) => /^p\d/.test(k)); while (n < 60 && !went()) { S.raw(STOP('p' + n++)); await sleep(50); } S.note = { went: went(), folded: n > 1 && answers(S, 'p0') === 1 }; return f; };
/** the turn ends with no word that it began, a Stop still waiting for it: what is typed next is not stopped for it */
const endsFirst = (green = true) => async (S) => { const f = {}; S.raw(said('m0')); f.goes = await S.has('in', 'm0'); S.raw(STOP()); f.over = await S.says(RESULT); S.note = { answered: await until(() => answers(S, 'person') === 1, green ? undefined : HOLD) }; S.raw(said('b1')); f.next = await S.has('in', 'b1'); f.begins = await S.says(...as(cutAt('inHook', starts)[0], U('b1'))); await sleep(HOLD); return f; };
/** a background agent works on, so the program does not rest, and no turn runs: a jump goes as the wake it is. A person stops that turn in its hook */
const jumpAtRest = (green = true) => async (S) => {
  const [a, b] = cutAt('inHook', hookRuns), f = await running(S); f.over = await S.says(RESULT); S.raw(FRAME); f.goes = await until(() => S.text('in').includes(WORDS)); S.note = { did: (S.recs.findLast((r) => r.type === 'peer_result') || {}).mode };
  f.hook = await S.says(...as(a, 'no stamp')); S.raw(STOP()); f.stop = await S.has('in', 'person'); f.ends = await S.says(...as(b, 'no stamp')); await until(() => S.back().length > 0, green ? undefined : HOLD); return f;
};
/** «kill», as the hub sends it (with its own ask rules), comes while the hook on the person's message runs. This stand-in cannot be started a second time: that is test-claude-jump-restart's */
const kills = (green = true) => async (S) => {
  const [a, b] = cutAt('atFirstWord', hookRuns), f = {}, over = (ms) => until(() => S.journal().includes('jump kill: the CLI ended'), ms); S.raw(said('m0')); f.goes = await S.has('in', 'm0'); f.hook = await S.says(...as(a, U('m0'))); S.raw({ ...FRAME, jump: 'kill', asks: { rules: [], modes: [], allow: [] } });
  f.taken = await until(() => S.recs.some((r) => r.type === 'peer_result')); S.note = { did: S.recs.find((r) => r.type === 'peer_result').jump?.did, inHook: await over(green ? HOLD : undefined) };
  if (green) { S.writes(...as(b.slice(0, 2), U('m0'))); f.killed = await over(); }
  f.ends = await S.ended(); return f;   // (the second program is none, so the wrapper ends as well)
};
/** a jump has cleared the goal, and a person stops that clearing's turn in its hook: the goal has its place again */
const goalCut = (green = true) => async (S) => {
  const [a, b] = cutAt('inHook', hookRuns), f = await running(S), goal = () => sideFile(S).goal || ''; f.goal = await S.says({ type: 'attachment', attachment: { type: 'goal_status', condition: 'ship it', met: false } }); S.raw(FRAME); f.asked = await S.has('in', 'stop');
  f.stopped = await S.says(answer(S), STOPPED, state('idle')); f.clears = await S.has('in', 'clear'); f.cleared = await until(() => goal() === ''); f.hook = await S.says(...as(a, 'no stamp')); S.raw(STOP()); f.stop = await S.has('in', 'person'); f.over = await S.says(...as(b, 'no stamp')); await until(() => goal() === 'ship it', green ? undefined : HOLD * 2); S.note = { goal: goal() }; return f;
};
/** another agent's message has opened the turn, and a person types while its hook runs. The turn's first word names nobody: the one typed is not in it */
const among = async (S) => { const [a, b] = cutAt('inHook', hookRuns), f = {}; f.hook = await S.says(...as(a, 'nobody')); S.raw(said('m1')); f.goes = await S.has('in', 'm1'); S.raw(STOP()); f.stop = await S.has('in', 'person'); f.over = await S.says(...as(b, 'nobody').map(({ user_message_uuids, user_message_uuid, ...r }) => r)); return f; };
/** …and that turn is not stopped: it runs to its end. The typed one's own turn comes behind it, and is stopped in its hook */
const itsOwn = async (S) => {
  const nameless = ({ user_message_uuids, user_message_uuid, ...r }) => r, [a, b] = cutAt('atFirstWord', hookRuns), [c, d] = cutAt('inHook', hookRuns), f = {}; f.hook = await S.says(...as(a, 'nobody')); S.raw(said('m1')); f.goes = await S.has('in', 'm1');
  f.runs = await S.says(...as(b.slice(0, 2), 'nobody').map(nameless), SPOKE, RESULT); f.own = await S.says(...as(c, U('m1'))); S.raw(STOP()); f.stop = await S.has('in', 'person'); f.over = await S.says(...as(d, U('m1'))); return f;
};
/** what the wrapper's file says to wait, as the hub reads it at an end */
const leftOf = (S) => { const l = leftWaitingOf(sideFile(S)); return l ? l.items.map((i) => i.msgId).join() : ''; };
/** a message waits behind the one that opens the turn, of which `upto` is the last word said. `atList`: what the file says as the list with that message is heard · the program ends by itself (not over a link) */
const endsAt = (upto, { first = said('m0'), group = 'inHook', ends = true } = {}) => async (S) => {
  const [a] = cutAt(group, upto), f = {}; S.raw(first); f.goes = await S.has('in', 'm0'); f.says = await S.says(...as(a, U('m0'))); S.raw(said('b1'));
  f.waits = await until(() => S.recs.some((r) => r.type === 'queue_changed' && r.items.some((x) => x.msgId === 'b1'))); S.note = { atList: leftOf(S) }; if (!ends) return f;
  if (ends !== true) { S.signal(ends); f.over = await S.ended(); S.note.after = leftOf(S); return f; }   // (the wrapper itself, from outside)
  S.mark('drop.1'); f.over = await S.ended(); const at = S.recs.findLast((r) => r.type === 'queue_dropped' && r.by === 'exit'); S.note.after = leftOf(S); S.note.oneId = !!at && sideFile(S).left?.dropId === at.dropId; return f;
};
/** typed while the hook on another agent's message runs. That turn goes on, and the program ends in it · `taken`: the turn has taken the typed one in, at a step of its own */
const besides = (taken = false, look = '') => async (S) => {   // `look`: the file is held back as the record is said (`slowFile`), and looked at behind the next piece of output, or («early») at once
  const nameless = ({ user_message_uuids, user_message_uuid, ...r }) => r, [a, b] = cutAt('atFirstWord', hookRuns), f = {}; f.hook = await S.says(...as(a, 'nobody')); S.raw(said('m1')); f.goes = await S.has('in', 'm1'); f.runs = await S.says(...as(b.slice(0, 2), 'nobody').map(nameless), SPOKE);
  if (look) S.mark('hold'); if (taken) f.taken = await S.says({ type: 'attachment', attachment: { type: 'queued_command', source_uuid: U('m1') } }); const early = look === 'early' ? leftOf(S) : null; if (look) S.mark('go');
  f.filed = await S.says(); S.note = { file: early ?? leftOf(S) }; S.mark('drop.1'); f.over = await S.ended(); return f;   // (words that go leave the file one write behind the record that is heard: a piece of output more, and that write is over)
};
/** …one more message is held during that turn, and goes as it is over: a turn is waited for as the program says «started» of the typed one's own. That one is stopped in its hook, or the program ends there */
const heldBeside = (way) => async (S) => {
  const nameless = ({ user_message_uuids, user_message_uuid, ...r }) => r, [a, b] = cutAt('atFirstWord', hookRuns), [c, d] = cutAt('inHook', hookRuns), f = {}; f.hook = await S.says(...as(a, 'nobody')); S.raw(said('m1')); f.goes = await S.has('in', 'm1'); f.runs = await S.says(...as(b.slice(0, 2), 'nobody').map(nameless), SPOKE);
  S.raw(said('b1')); f.waits = await until(() => S.recs.some((r) => r.type === 'queue_changed' && r.items.some((x) => x.msgId === 'b1'))); f.result = await S.says(RESULT); f.drains = await S.has('in', 'b1'); f.own = await S.says(...as(c, U('m1'))); f.filed = await S.says(); S.note = { file: leftOf(S) };
  if (way === 'ends') { S.mark('drop.1'); f.over = await S.ended(); return f; }
  S.raw(STOP()); f.stop = await S.has('in', 'person'); f.over = await S.says(...as(d, U('m1'))); return f;
};
const inFile = (S) => (S.journal().match(/IN THE FILE \[[^\]]*\]/g) || []).map((l) => l.slice(13, -1));
/** …and another agent's «kill» ends the program in that turn */
const killedBeside = async (S) => {
  const nameless = ({ user_message_uuids, user_message_uuid, ...r }) => r, [a, b] = cutAt('atFirstWord', hookRuns), f = {}; f.hook = await S.says(...as(a, 'nobody')); S.raw(said('m1')); f.goes = await S.has('in', 'm1'); f.runs = await S.says(...as(b.slice(0, 2), 'nobody').map(nameless), SPOKE);
  S.raw({ ...FRAME, jump: 'kill', asks: { rules: [], modes: [], allow: [] } }); f.killed = await until(() => S.journal().includes('jump kill: the CLI ended')); f.ends = await S.ended(); S.note = { file: inFile(S).slice(0, 2) }; return f;
};
/** …a Stop cancels the hook on the person's message while another agent's waits: that one goes in the same breath as the person's is given back */
const inOneBreath = async (S) => {
  const [a, b] = cutAt('inHook', hookRuns), f = {}; S.raw(said('m0')); f.goes = await S.has('in', 'm0'); f.hook = await S.says(...as(a, U('m0'))); S.raw(STOP()); f.stop = await S.has('in', 'person');
  S.raw(FRAME); f.taken = await until(() => S.recs.some((r) => r.type === 'peer_result')); f.over = await S.says(...as(b, U('m0'))); f.runs = await until(() => S.kinds('in').some((k) => /^message$/i.test(k))); f.told = await until(() => inFile(S).length > 0); S.note = { file: inFile(S) }; return f;
};
/** a message sent again (its record says what became of it): it opens a turn, and the program ends in its hook · or it is held behind a turn. `file`: what the wrapper's file says to wait */
const sentAgain = (held = false) => async (S) => {
  const f = held ? await running(S) : {}, line = said('r1', { webui_resend_of: 'old' }); S.raw(line);
  if (held) { f.waits = await until(() => S.recs.some((r) => r.type === 'queue_changed' && r.items.some((x) => x.msgId === 'r1'))); S.note = { file: leftOf(S) }; return f; }
  f.goes = await S.has('in', 'r1'); f.hook = await S.says(...as(cutAt('inHook', hookRuns)[0], U('r1'))); S.note = { file: leftOf(S) }; S.mark('drop.1'); f.over = await S.ended(); return f;
};
/** a Stop cancels the hook, and the program rests with no first word at all. Then it ends */
const restsAtOnce = async (S) => { const [a, b] = cutAt('inHook', hookRuns), f = {}; S.raw(said('m0')); f.goes = await S.has('in', 'm0'); f.hook = await S.says(...as(a, U('m0'))); S.raw(STOP()); f.stop = await S.has('in', 'person'); f.over = await S.says(...as(b.slice(0, 2), U('m0')), state('idle')); S.mark('drop.1'); f.ends = await S.ended(); return f; };
/** a held message gets other words, as many letters as before */
const edited = async (S) => {
  const f = await running(S), row = () => (S.recs.findLast((r) => r.type === 'queue_changed') || { items: [] }).items.find((x) => x.msgId === 'b1'); S.raw(said('b1')); f.waits = await until(() => !!row()); S.raw({ type: 'queue-op', op: 'edit', id: row()?.id, text: 'NEW words of b1' });
  f.edited = await until(() => S.recs.some((r) => r.type === 'queue_op_result' && r.op === 'edit' && r.ok)); const l = leftWaitingOf(sideFile(S)); S.note = { text: l ? l.items.map((i) => i.text).join() : '' }; return f;
};
const wrote = (S, w = /THE FILE|THE RECORDS/g) => S.journal().match(w) || [];
/** a turn of many pieces: how often is the file written? */
const pieces = async (S) => { const f = {}; S.raw(said('m0')); f.goes = await S.has('in', 'm0'); f.runs = await S.says(state('running'), init(U('m0'))); for (let i = 0; i < 12; i++) f['piece' + i] = await S.says(SPOKE); f.over = await S.says(RESULT, state('idle')); S.note = { writes: wrote(S, /THE FILE/g).length }; return f; };
/** a message is held, then a Stop gives it back: which is written first, the file or the records? */
const inAndOut = async (S) => {
  const f = await running(S), n = wrote(S).length; S.raw(said('b1')); f.waits = await until(() => S.recs.some((r) => r.type === 'queue_changed' && r.items.some((x) => x.msgId === 'b1'))); f.kept = await until(() => wrote(S).length >= n + 2); const m = wrote(S).length;
  S.raw(STOP()); f.stop = await S.has('in', 'person'); f.back = await until(() => S.recs.some((r) => r.type === 'queue_dropped')); f.both = await until(() => new Set(wrote(S).slice(m)).size === 2); S.note = { comes: wrote(S)[n], goes: wrote(S)[m] }; return f;
};
const here = { here: true };
const R = await all({
  hook: () => scene(CW, inHook(), here), link: () => scene(CW, inHook()), older: () => scene(CW, inHook('inHook_2.1.335'), here), picture: () => scene(CW, inHook('inHook', PICTURE), here), deaf: () => scene(RED.deaf, inHook(), here), deafLink: () => scene(RED.deaf, inHook()),
  first: () => scene(CW, atFirst, here), any: () => scene(RED.any, atFirst, here), ownLimit: () => scene(CW, ownLimit, here), limit: () => scene(RED.limit, ownLimit, here), unsaid: () => scene(CW, unsaid, here), silent: () => scene(RED.silent, unsaid, here),
  command: () => scene(CW, inHook('inHook', J({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: '/review it' }] }, webui_msg_id: 'm0' }), 'NOBODY'), here), own: () => scene(CW, inHook('inHook', J({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: '/compact' }] }, webui_msg_id: 'm0', webui_origin: 'dispatch' }), 'NOBODY'), here),
  early: () => scene(CW, tooEarly(), here), mute: () => scene(RED.mute, tooEarly(true, false), here), overLink: () => scene(CW, swallowed()), overLinkR: () => scene(RED.once, swallowed(false)), earlyR: () => scene(RED.early, tooEarly(false), here), noWord: () => scene(CW, noWord, here), swallowed: () => scene(CW, swallowed(), here), twoStops: () => scene(CW, twoStops, here),
  handedOn: () => scene(CW, handedOn(), here), handedR: () => scene(RED.deaf, handedOn(), here), long: () => scene(CW, handedOn(long), here), longKept: () => scene(RED.unrecorded, handedOn(long), here), longR: () => scene(RED.head, handedOn(long), here), jumps: () => scene(CW, jumps(), here), jumpsLink: () => scene(CW, jumps()), into: () => scene(RED.into, jumps(), here), late: () => scene(CW, jumps(false), { ...here, bound: 700 }),
  goalStop: () => scene(CW, inGoal(STOP(), 'person'), here), goalStopR: () => scene(RED.runs, inGoal(STOP(), 'person', false), here), goalJump: () => scene(CW, inGoal(FRAME, 'stop'), here), presses: () => scene(RED.short, presses, here), pressesR: () => scene(RED.anew, presses, here), endsFirst: () => scene(CW, endsFirst(), here), endsFirstR: () => scene(RED.stays, endsFirst(false), here),
  atRest: () => scene(CW, jumpAtRest(), here), atRestR: () => scene(RED.idle, jumpAtRest(false), here), kills: () => scene(CW, kills(), here), killsR: () => scene(RED.into, kills(false), here), goalCut: () => scene(CW, goalCut(), here), goalCutR: () => scene(RED.deaf, goalCut(false), here), among: () => scene(CW, among, here), amongR: () => scene(RED.nameless, among, here), itsOwn: () => scene(CW, itsOwn, here), itsOwnR: () => scene(RED.forgets, itsOwn, here),
  heldStop: () => scene(CW, heldBeside('stop'), here), heldStopR: () => scene(RED.anyStart, heldBeside('stop'), here), heldEnds: () => scene(CW, heldBeside('ends'), here), heldEndsR: () => scene(RED.anyStart, heldBeside('ends'), here), killedBeside: () => scene(CW, killedBeside, here), killedBesideR: () => scene(RED.gone, killedBeside, here),
  between: () => scene(RED.tells, killedBeside, here), betweenR: () => scene(RED.listless, killedBeside, here), lingersR: () => scene(RED.lingers, killedBeside, here), breath: () => scene(RED.goes, inOneBreath, here), breathR: () => scene(RED.midway, inOneBreath, here),
  again: () => scene(CW, sentAgain(), { ...here, again: true }), againR: () => scene(RED.told, sentAgain(), { ...here, again: true }), againFileR: () => scene(RED.twoCards, sentAgain(), { ...here, again: true }), againHeld: () => scene(CW, sentAgain(true), { ...here, again: true }), againHeldR: () => scene(RED.twoCards, sentAgain(true), { ...here, again: true }),
  rests: () => scene(CW, restsAtOnce, here), restsR: () => scene(RED.twice, restsAtOnce, here), edited: () => scene(CW, edited, here), editedR: () => scene(RED.byLength, edited, here), pieces: () => scene(RED.counts, pieces, here), piecesR: () => scene(RED.always, pieces, here), order: () => scene(RED.order, inAndOut, here), orderR: () => scene(RED.fileFirst, inAndOut, here),
  diesPicture: () => scene(CW, endsAt(hookRuns, { first: PICTURE }), here), hungUp: () => scene(CW, endsAt(hookRuns, { ends: 'SIGHUP' }), here), killed: () => scene(CW, endsAt(hookRuns, { ends: 'SIGKILL' }), here), killedR: () => scene(RED.unfiled, endsAt(hookRuns, { ends: 'SIGKILL' }), here),
  besides: () => scene(CW, besides(), here), besidesR: () => scene(RED.forgets, besides(), here), takenIn: () => scene(CW, besides(true), here), filed: () => scene(RED.slowFile, besides(true, 'late'), here), filedR: () => scene(RED.slowFile, besides(true, 'early'), here), takenInR: () => scene(RED.deafJoin, besides(true), here),
  dies: () => scene(CW, endsAt(hookRuns), here), diesAtOnce: () => scene(CW, endsAt((r) => r.state === 'running'), here), diesR: () => scene(RED.ended, endsAt(hookRuns), here), diesLater: () => scene(CW, endsAt(isInit, { group: 'atFirstWord' }), here), unfiled: () => scene(RED.unfiled, endsAt(hookRuns), here), livesOn: () => scene(CW, endsAt(hookRuns, { ends: false })),
  diesOfIt: () => scene(CW, endsAt(hookRuns, { first: J({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: '/compact' }] }, webui_msg_id: 'm0' }) }), here),
  jumpCut: () => scene(CW, jumpCut, here), jumpCutLink: () => scene(CW, jumpCut), jumpCutR: () => scene(RED.deaf, jumpCut), doubted: () => scene(CW, doubted), lost: () => scene(RED.lost, doubted), copied: () => scene(RED.copied, doubted), strange: () => scene(CW, inbox, here), strangeR: () => scene(RED.untold, inbox, here),
});
for (const k of ['into']) { const { runs, stop, over, first, ...rest } = R[k].f; R[k].f = rest; }   // (its stop goes into the hook: what follows is another story)
judge(R, ok);
const cuts = (r) => r.recs.filter((x) => x.type === 'prompt_cut').map((x) => x.n).join();
const facts = (r) => ({ ...show(r), box: box(r), cut: cuts(r), states: r.recs.filter((x) => x.type === 'input_handover').map((x) => x.state + ' ' + (x.msg_ids || []).join()).join(' | ') }), kept = (r) => r.recs.filter((x) => x.type === 'queue_dropped').flatMap((x) => x.keptIds || []).join();
ok([R.hook, R.link, R.older].every((r) => box(r) === WORDS0 && r.given === 'm0 person b1') && box(R.picture) === 'm0 begun +image:the words of m0', '① a Stop while the hook on the message runs goes at once, and the message is back in the box, once, its picture named; what is typed next runs. The same over a link, and with the words of 2.1.335', [R.hook, R.link, R.older, R.picture].map(facts));
ok([R.deaf, R.deafLink].every((r) => box(r) === '' && r.given === 'm0 person b1'), '① RED (nobody listens to the hook, nor to the result): the message is nowhere, and no word is said', [R.deaf, R.deafLink].map(facts));
ok(box(R.first) === '' && box(R.any) === WORDS0, '② a Stop at the turn\'s first word: the message stays in the conversation, and nothing goes back · RED (any error of that result): it is in the box too', { green: facts(R.first), red: facts(R.any) });
ok(box(R.ownLimit) === '' && box(R.limit) === WORDS0, '③ a hook that ran into its own time limit, and nobody stopped anything: its turn goes on · RED (any cancelled hook): given back while it runs', { green: facts(R.ownLimit), red: facts(R.limit) });
ok(box(R.unsaid) === WORDS0 && box(R.silent) === '', '④ no word of a hook: the result says that the prompt was never checked, and the message is back · RED: nowhere', { green: facts(R.unsaid), red: facts(R.silent) });
ok(box(R.command) === 'm0 begun:/review it' && box(R.own) === '', '⑤ a command that was typed comes back too; a line of VibeSpace\'s own is nobody\'s words', { command: facts(R.command), own: facts(R.own) });
ok(R.early.note.before === false && box(R.early) === WORDS0 && R.earlyR.note.before === true, '⑥ a Stop before the program has taken the message up waits for that word and goes out then · RED: written at once, where it stops nothing', { green: facts(R.early), red: facts(R.earlyR) });
ok(R.early.note.waits && R.early.note.went && !R.mute.note.waits && R.mute.note.before === false, '⑥ …and the wrapper\'s file says that the Stop waits, and when it went: the hub\'s second step reads it there · RED (it says nothing)', { green: facts(R.early), red: facts(R.mute) });
ok(R.overLink.note.silent === 1 && R.overLink.note.again === 0 && /^m0 person vs-stop-again-\S+$/.test(R.overLink.given) && R.overLinkR.given === 'm0 person', '⑥ …over a link it goes at once, for its place behind the message counts there, and once more at the word where the program swallowed it · RED (its answer is not read): it stopped nothing', { green: facts(R.overLink), red: facts(R.overLinkR) });
ok(R.noWord.note.silent === 0 && R.noWord.given === 'm0 person', '⑥ …a program that says no such word: the Stop goes a moment after the first thing it says', facts(R.noWord));
ok(R.swallowed.note.again === 0 && /^m0 person vs-stop-again-\S+$/.test(R.swallowed.given), '⑥ …and one that came too early all the same (its answer lists the message as still queued) goes once more, at the word', facts(R.swallowed));
ok(R.twoStops.note.one === 0 && R.twoStops.given === 'm0 two', '⑥ …two of them: one goes, and both are answered', facts(R.twoStops));
ok(box(R.handedOn) === 'h1 begun:the words of h1' && box(R.handedR) === '' && kept(R.handedR) === 'h1', '⑦ a message handed over, whose own turn is stopped in the hook, is back · RED: said to be kept, and nowhere', { green: facts(R.handedOn), red: facts(R.handedR) });
const whole = (r) => r.recs.filter((x) => x.type === 'queue_dropped').flatMap((x) => (x.items || []).map((i) => i.msgId + ':' + (i.text === LONG ? 'whole' : i.text.length) + (i.cut ? ' cut' : ''))).join();
ok(whole(R.long) === 'h1:whole' && whole(R.longKept) === 'h1:whole' && whole(R.longR) === 'h1:401', '⑦ …a long one comes back whole, out of its record, and where there is none out of the file that the history names, before that file goes · RED (the history\'s own line): its first 400 letters, and no word of the rest', [R.long, R.longKept, R.longR].map(whole));
ok([R.jumps, R.jumpsLink].every((r) => r.note.inHook === 0 && r.note.told === '' && r.note.listed === 1 && r.given === 'm0 stop MESSAGE' && box(r) === '' && r.told === 'runs' && r.back === '') && R.into.note.inHook === 1, '⑧ another agent\'s jump waits for the first word: the person\'s message stays in the conversation, that agent\'s runs behind it, what was typed meanwhile waits behind both · RED: into the hook', { green: [R.jumps, R.jumpsLink].map(facts), red: facts(R.into) });
ok(R.late.note.inHook === 0 && R.late.given === 'm0 b1' && R.late.back === 'back' && box(R.late) === '', '⑧ …and where that word does not come in time the jump takes the ordinary way, and the turn is let run', facts(R.late));
ok([R.jumpCut, R.jumpCutLink].every((r) => r.told === 'runs,stop' && r.back === 'back' && r.listed === 0 && box(r) === '') && R.jumpCutR.told === 'runs' && R.jumpCutR.back === '', '⑨ the jump\'s own turn is stopped in its hook: its message is back with the hub, and one line says so · RED: taken for read', { green: [R.jumpCut, R.jumpCutLink].map(facts), red: facts(R.jumpCutR) });
ok(box(R.doubted) === WORDS0 && box(R.lost) === '' && box(R.copied) === 'm0 begun:', '⑩ a message marked «Not confirmed» that turns up there and is stopped in its hook is in the box · RED (looked for among the lines on their way alone): nowhere · RED (its record\'s line taken for a message): back without its words', { green: facts(R.doubted), red: facts(R.lost), copied: facts(R.copied) });
ok(cuts(R.strange) === '1' && box(R.strange) === '' && R.strange.given === 'person b1' && cuts(R.strangeR) === '' && [R.hook, R.link, R.handedOn, R.jumpCut, R.doubted].every((r) => cuts(r) === ''), '⑪ a turn that no line of ours opened: the hub is told once, and nothing goes into the box; where the words were ours it is told nothing · RED: no word', { green: facts(R.strange), red: facts(R.strangeR) });
ok(R.goalStop.note.went && R.goalJump.note.went && !R.goalStopR.note.went, '⑫ a turn that has long begun, with a goal set in it: a Stop goes at once, and so does another agent\'s jump · RED (the goal\'s line taken for a turn that has not begun): it is held', { green: [R.goalStop, R.goalJump].map(facts), red: facts(R.goalStopR) });
ok(R.presses.note.went && R.presses.note.folded && !R.pressesR.note.went, '⑫ a program that says nothing: the Stop goes at its bound, however often it is pressed meanwhile, and each press is answered · RED (each press begins the bound anew): it never goes', { green: facts(R.presses), red: facts(R.pressesR) });
ok(R.endsFirst.note.answered && R.endsFirst.given === 'm0 b1' && !R.endsFirstR.note.answered && R.endsFirstR.given.includes('person'), '⑫ …its turn ends before any such word: the Stop is answered, and what is typed next runs · RED: it goes into the next turn', { green: facts(R.endsFirst), red: facts(R.endsFirstR) });
ok(R.atRest.note.did === 'turn' && R.atRest.back === 'back' && box(R.atRest) === '' && cuts(R.atRest) === '' && R.atRestR.back === '', '⑨ a jump into a wrapper with no turn (a background agent works on) that is stopped in its hook: back with the hub · RED (nobody knows whose line it was): nowhere', { green: facts(R.atRest), red: facts(R.atRestR) });
ok(R.kills.note.did === 'waits' && !R.kills.note.inHook && R.kills.told.startsWith('runs') && box(R.kills) === '' && R.killsR.note.did === 'killed' && R.killsR.note.inHook, '⑧ «kill» waits for the first word too, and ends the program then · RED: ended in the hook', { green: facts(R.kills), red: facts(R.killsR) });
ok(R.goalCut.note.goal === 'ship it' && R.goalCut.back === 'back' && R.goalCutR.note.goal === '', '⑨ …the turn that clears a goal for a jump, stopped in its hook: the goal has its place again, and the jump is back · RED: the goal is gone', { green: facts(R.goalCut), red: facts(R.goalCutR) });
ok(box(R.among) === '' && cuts(R.among) === '1' && box(R.amongR) !== '', '⑪ …a person types while the hook on it runs, and the turn\'s first word names nobody: the message typed waits for its own turn, the hub is told · RED (taken for one that names never): it comes back, and runs as well', { green: facts(R.among), red: facts(R.amongR) });
ok(box(R.itsOwn) === 'm1 begun:the words of m1' && cuts(R.itsOwn) === '' && box(R.itsOwnR) === '' && cuts(R.itsOwnR) === '1', '⑪ …that turn runs to its end, and the typed one\'s own is stopped in its hook: it is back in the box · RED (forgotten at the first turn\'s first word): nowhere, and the hub is told of a message it never had', { green: facts(R.itsOwn), red: facts(R.itsOwnR) });
const atEnd = (r) => r.recs.filter((x) => x.type === 'queue_dropped').map((x) => x.by + ' ' + x.items.map((i) => i.msgId + ':' + i.text).join(' | ')).join(' / '), B1 = 'b1:the words of b1';
ok([R.dies, R.diesAtOnce].every((r) => atEnd(r) === 'exit m0:the words of m0 | ' + B1) && [R.diesR, R.diesLater, R.diesOfIt].every((r) => atEnd(r) === 'exit ' + B1), '⑬ the program ends by itself while the hook on the message runs, or before it said a word of it: the message is back in the box, in front of the one that waited behind it, in one record · one whose turn had begun stays, and a command that was typed stays out · RED: it is nowhere', { green: [R.dies, R.diesAtOnce].map(atEnd), red: atEnd(R.diesR), later: atEnd(R.diesLater), command: atEnd(R.diesOfIt) });
ok(atEnd(R.besides) === 'exit m1:the words of m1' && atEnd(R.besidesR) === '' && atEnd(R.takenIn) === '' && atEnd(R.takenInR) === 'exit m1:the words of m1', '⑬ …typed while the hook on another agent\'s message ran, and the program ends before its own turn came: back in the box · RED (forgotten): nowhere · one that the running turn has taken in was read, and stays · RED (that word not heard): in the box as well', [R.besides, R.besidesR, R.takenIn, R.takenInR].map(atEnd));
const M1 = 'm1:the words of m1';
ok(box(R.heldStop) === 'm1 begun:the words of m1' && cuts(R.heldStop) === '' && box(R.heldStopR) === '' && atEnd(R.heldEnds) === 'exit ' + M1 + ' | ' + B1 && R.heldEnds.note.file === 'm1,b1' && atEnd(R.heldEndsR) === 'exit ' + B1 && R.heldEndsR.note.file === 'b1', '⑬ …one more message was held meanwhile and goes as that turn is over: «started» of the typed one is the word of its own turn. Stopped in its hook, or the program ends there: it is back, in the order of typing · RED (taken for read): nowhere, neither in the box nor in the file', { green: [R.heldStop, R.heldEnds].map(facts), red: [R.heldStopR, R.heldEndsR].map(facts) });
ok(R.besides.note.file === 'm1' && R.besidesR.note.file === '' && R.takenIn.note.file === '' && atEnd(R.killedBeside) === 'held ' + M1 && atEnd(R.killedBesideR) === '', '⑬ …the wrapper\'s file has it till the running turn has taken it in; and where another agent\'s «kill» ends the program in that turn it is back as well · RED each: nowhere', [R.besides, R.besidesR, R.takenIn, R.killedBeside, R.killedBesideR].map((r) => [r.note, atEnd(r)]));
ok(R.filed.note.file === '' && R.filedR.note.file === 'm1', '⑬ …the scene itself, on a disk that is slow: the file is looked at when the write behind the record is over · RED (as the record is heard): the words are in it still', [R.filed, R.filedR].map((r) => r.note));
const cardsOf = (r) => r.recs.filter((x) => x.type === 'input_handover' && (x.msg_ids || []).includes('r1')).map((x) => x.state).join();
ok(atEnd(R.again) === '' && cardsOf(R.again).includes('undelivered') && R.again.note.file === '' && R.againHeld.note.file === '' && atEnd(R.againR).includes('r1') && R.againFileR.note.file === 'r1' && R.againHeldR.note.file === 'r1', '⑬ a message sent again has a record of its own, which tells what became of it: the card alone, nothing in the box, whether it had opened the turn or was held · RED each: in the box, or in the file, as well', { green: [R.again, R.againHeld].map((r) => [cardsOf(r), atEnd(r), r.note]), red: [R.againR, R.againFileR, R.againHeldR].map((r) => [cardsOf(r), atEnd(r), r.note]) });
ok(atEnd(R.rests) === 'stop m0:the words of m0' && atEnd(R.restsR) === 'stop m0:the words of m0 / exit m0:the words of m0', '⑬ a program that rests behind a cancelled hook with no first word: the message is back once · RED (still waited for): once more at the end', [R.rests, R.restsR].map(atEnd));
ok(R.edited.note.text === 'NEW words of b1' && R.editedR.note.text === 'the words of b1', '⑬ a held message with other words of the same length: the file has the new ones · RED (its length alone looked at): the old ones', [R.edited, R.editedR].map((r) => r.note));
ok(R.pieces.note.writes === 2 && R.piecesR.note.writes >= 12, '⑬ a turn of many pieces: the file is written as the message goes, and as its turn begins · RED (nothing compared): with each piece', [R.pieces, R.piecesR].map((r) => r.note));
ok(R.order.note.comes === 'THE FILE' && R.order.note.goes === 'THE RECORDS' && R.orderR.note.goes === 'THE FILE', '⑬ words that come in are in the file before the records say them; words that go leave it behind the record that carries them · RED: before', [R.order, R.orderR].map((r) => r.note));
ok(J(R.between.note.file) === '["m1",""]' && R.betweenR.note.file[0] === '' && R.lingersR.note.file[1] === 'm1', '⑬ …so too where the record comes a turn of the loop later (a «kill»): a piece of input between the two takes nothing out of the file, and behind the record it is out · RED (not in the list meanwhile): in neither · RED (not written again): it stays', [R.between, R.betweenR, R.lingersR].map((r) => r.note));
ok(R.breath.note.file[0] === 'm0' && R.breathR.note.file[0] === '' && [R.breath, R.breathR].every((r) => box(r) === WORDS0), '⑬ …and where another writes the file before the records are kept (an agent\'s message goes in the same breath): the words stand in it still · RED: in neither', [R.breath, R.breathR].map((r) => [r.note, box(r)]));
ok(box(R.diesPicture).startsWith('m0 +image:the words of m0') && R.hungUp.note.after === 'm0,b1' && R.killed.note.after === 'm0,b1' && R.killedR.note.after === '' && [R.hungUp, R.killed].every((r) => atEnd(r) === ''), '⑬ its picture is named at such an end too; and the wrapper itself ended from outside, by a hang-up or a kill, writes no record: its file has both · RED (written when there is time): nothing', { picture: box(R.diesPicture), after: [R.hungUp, R.killed, R.killedR].map((r) => r.note.after) });
const filed = [R.dies, R.diesLater, R.diesOfIt, R.livesOn, R.unfiled].map((r) => r.note);
ok(R.dies.note.atList === 'm0,b1' && R.dies.note.after === 'm0,b1' && R.dies.note.oneId && R.diesLater.note.atList === 'b1' && R.diesOfIt.note.atList === 'b1' && R.livesOn.note.atList === 'b1' && R.unfiled.note.atList === '', '⑬ …and the wrapper\'s file says so at any moment, before the list that names them is heard, for the hub to read where the wrapper itself is ended: both, under the id of the record at the end · not one whose turn has begun, nor a typed command, nor one that a program on another machine may still read · RED (written when there is time): not in it', filed);
// ── the page: the put-back's record comes before the word that names the message, live and as it is built anew ──
{
  const { createMessageManager } = load0('../src/normalizers.js'), typed = { type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'the words of m0' }] }, msgId: 'm0', cliUuid: U('m0'), _fromWebui: true, timestamp: '2026-12-28T10:00:00.000Z' };
  const from = R.hook.recs.findIndex((r) => r.type === 'command_lifecycle'), rows = [typed, ...R.hook.recs.slice(from)], order = rows.findIndex((r) => r.type === 'queue_dropped') < rows.findIndex((r) => r.subtype === 'init');
  const drawn = (recs, live) => { const m = createMessageManager('claude', 'stop-early'), ops = []; m.onOp((o) => ops.push(o)); if (live) for (const r of recs) m.processLive(r); else m.convertHistory(recs); const own = m.messages.filter((x) => x.role === 'user' && J(x.content).includes('the words of m0')); return own.length + ' ' + own.map((x) => x.queueState).join() + (live ? ' ' + ops.filter((o) => o.subtype === 'queue-putback').length : ''); };
  const live = drawn(rows, true), anew = drawn(rows, false), none = drawn(rows.filter((r) => r.type !== 'queue_dropped'), true);
  ok(from >= 0 && order && live === '1 stopped 1' && anew === '1 stopped' && !none.includes('stopped'), '① …on the page the bubble says that it had begun and was stopped, once, live and behind a reload, and one word tells that the words are back · RED (no such record): it stands as sent', { order, live, anew, none });
}
// ── the hub's second step: the adapter's own postInterrupt, its clock run by hand ──
{
  const REPO = path.join(path.dirname(new URL(import.meta.url).pathname), '..'), CC = 'src/adapters/claude-code.js', load = createRequire(import.meta.url), T = scratchDir('stop-early-hub'), FROM = "        const left = meta.stopWaits === true ? 2000 : 2000 - (Date.now() - (Number(meta.stopWentAt) || 0));\n";
  const looks = (file) => {
    const { ClaudeCodeAdapter } = load(file), ad = Object.create(ClaudeCodeAdapter.prototype), said = [], due = [], real = globalThis.setTimeout, warn = console.warn, out = []; ad.config = { buffersDir: T };
    const says = (meta) => fs.writeFileSync(path.join(T, 'sid-w.json'), J({ streaming: true, ...meta })), look = () => { due.shift()[0](); out.push(said.length + ':' + (due.length ? (due[0][1] > 1900 ? 'two seconds' : due[0][1] > 1000 ? 'the rest' : 'soon') : 'over')); };
    globalThis.setTimeout = (fn, ms) => { due.push([fn, ms]); return { unref() { } }; }; console.warn = () => { };
    try { says({ stopWaits: true }); ad.postInterrupt({ _childPid: 4242, name: 'Alpha' }, 'sid-w', { say: (w) => said.push(w) }); look(); if (due.length) { says({ stopWentAt: Date.now() - 500 }); look(); } if (due.length) { says({ stopWentAt: Date.now() - 2500 }); look(); } } finally { globalThis.setTimeout = real; console.warn = warn; }
    return out.join(' · ');
  };
  const green = looks(path.join(REPO, CC)), rd = looks(mutantCopies('stop-early-hub', REPO).write(CC, anchored(fs.readFileSync(path.join(REPO, CC), 'utf8'), FROM, '        const left = 0;\n', 'the held Stop not asked'), 'at-once'));
  ok(green === '0:two seconds · 0:the rest · 1:over' && rd === '1:over', '⑥ …the hub\'s second step waits while the wrapper holds the Stop, and its two seconds begin when it goes · RED (not asked): the program would be ended while the Stop still waits', { green, red: rd });
}
report('test-claude-stop-early');
