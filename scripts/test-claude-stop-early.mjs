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
import { stage, J, HOLD, sleep, until, U, said, steer, state, init, RESULT, SPOKE, FRAME, goes, all, show, judge } from './lib/claude-jump-link.mjs';

const { ok, report } = checker(), { CW, red, scene } = stage('stop-early');
const REC = JSON.parse(fs.readFileSync(new URL('./fixtures/claude-cli/2.1.358-prompt-interrupt.json', import.meta.url), 'utf8')).groups;
const HOOK = "      if (msg.outcome === 'cancelled' && stopOut) hookCut = true;", ENDS = 'Array.isArray(msg.errors) && PROMPT_CHECK.test(String(msg.errors[0]))';
const RED = {
  deaf: red('deaf', [HOOK, '      '], [ENDS, 'false']), any: red('any', [ENDS, 'Array.isArray(msg.errors)']), limit: red('limit', [HOOK, "      if (msg.outcome === 'cancelled') hookCut = true;"]), silent: red('silent', [ENDS, 'false']),
  once: red('once', ['if (stopOut && !begins && stopping && still.some(', 'if (false && still.some(']),
  copied: red('copied', ["|| lineOf((HR.get(id) || {}).copy || '');", '|| (HR.get(id) || {}).copy;']),
  untold: red('untold', ['  if (!known.size) record(', '  if (false) record(']), early: red('early', ['if (!holdEarlyStop(line)) stopGoes(line);', 'stopGoes(line);']), into: red('into', ['  if (unbegun()) { placeJump(entry, true);', '  if (false) { placeJump(entry, true);']), lost: red('lost', ['o = r && wordsOf(r.msgId); if (o) {', 'o = null; if (o) {']),
};

// ── the recorded turns, said for the message `id` ──
/** the lines of a recorded turn, up to the one that `end` finds (with it), or behind it */
const cutAt = (group, end) => { const at = REC[group].findIndex(end); return [REC[group].slice(0, at + 1), REC[group].slice(at + 1)]; };
const hookRuns = (r) => r.subtype === 'hook_started', isInit = (r) => r.subtype === 'init', starts = (r) => r.state === 'started';
const as = (rows, uuid, stop = 'person') => rows.map((r) => JSON.parse(J(r).replaceAll('CONVERSATION', init().session_id).replaceAll('MESSAGE', uuid).replaceAll('STOP', stop)));
const STOP = (id = 'person') => ({ type: 'control_request', request_id: id, request: { subtype: 'interrupt' } }), answers = (S, id) => S.recs.filter((r) => r.type === 'control_response' && r.response.request_id === id).length;
const box = (r) => (Array.isArray(r) ? r : r.recs).filter((x) => x.type === 'queue_dropped').flatMap((x) => (x.items || []).map((i) => i.msgId + (i.started ? ' begun' : '') + (i.attachments.length ? ' +' + i.attachments.map((a) => a.type).join() : '') + ':' + i.text)).join(' | ');
const WORDS0 = 'm0 begun:the words of m0', next = async (S) => { S.raw(said('b1')); return S.has('in', 'b1', HOLD * 2); };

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
const tooEarly = async (S) => {
  const [a, b] = cutAt('inHook', (r) => r.state === 'queued'), f = {}; S.raw(said('m0')); f.goes = await S.has('in', 'm0'); f.queued = await S.says(...as(a, U('m0'))); S.raw(STOP()); await sleep(100); S.note = { before: S.of('in', 'person').length };
  f.started = await S.says(...as([b[0]], U('m0'))); f.stop = await S.has('in', 'person'); f.over = await S.says(...as(b.slice(1), U('m0'))); f.next = await next(S); return f;
};
const noWord = async (S) => { const f = {}; S.raw(said('m0')); f.goes = await S.has('in', 'm0'); S.raw(STOP()); await sleep(HOLD * 2); S.note = { silent: S.of('in', 'person').length }; f.says = await S.says(state('running')); f.stop = await S.has('in', 'person'); return f; };
const swallowed = (again = true) => async (S) => { const f = await noWord(S), [a, b] = cutAt('tooEarly', (r) => r.type === 'control_response'); f.answered = await S.says(...as([a[1], a[2]], U('m0'))); await sleep(100); S.note.again = S.kinds('in').filter((k) => /^vs-stop-again/.test(k)).length; f.started = await S.says(...as([b[0]], U('m0'))); const once = await until(() => S.kinds('in').some((k) => /^vs-stop-again/.test(k)), again ? undefined : HOLD); if (again) f.once = once; return f; };
const twoStops = async (S) => { const f = {}; S.raw(said('m0')); f.goes = await S.has('in', 'm0'); S.raw(STOP('one')); S.raw(STOP('two')); f.folded = await until(() => answers(S, 'one') === 1); f.started = await S.says(...as(cutAt('inHook', starts)[0], U('m0'))); f.stop = await S.has('in', 'two'); await sleep(50); S.note = { one: S.of('in', 'one').length }; return f; };
/** handed over into a turn that ends without it: the program begins a turn for it, and that one is stopped in its hook */
const handedOn = async (S) => {
  const [a, b] = cutAt('inHook', hookRuns), f = {}; S.raw(said('m0')); f.goes = await S.has('in', 'm0'); f.runs = await S.says(state('running'), init(U('m0')), SPOKE); S.raw(said('h1', steer)); f.handed = await S.has('in', 'h1');
  f.hook = await S.says(RESULT, ...as(a.slice(1), U('h1'))); S.raw(STOP()); f.stop = await S.has('in', 'person'); f.over = await S.says(...as(b, U('h1'))); f.next = await next(S); return f;
};
/** another agent's message comes while the hook on the person's runs */
const jumps = (word = true) => async (S) => {
  const [a, b] = cutAt('atFirstWord', hookRuns), f = {}; S.raw(said('m0')); f.goes = await S.has('in', 'm0'); f.hook = await S.says(...as(a, U('m0'))); S.raw(FRAME); f.taken = await until(() => S.recs.some((r) => r.type === 'peer_result')); S.raw(said('b1', steer)); await sleep(HOLD);
  S.note = { inHook: S.kinds('in').filter((k) => k === 'stop').length, told: S.told().join(), listed: S.listed() }; if (!word) { f.back = await until(() => S.back().length > 0); f.on = await S.says(...as(b.slice(0, 2), U('m0')), SPOKE, RESULT, state('idle')); f.next = await S.has('in', 'b1'); return f; }
  const [c, d] = [b.slice(0, 2), b.slice(3)]; f.first = await S.says(...as(c, U('m0'))); f.stop = await S.has('in', 'stop'); f.over = await S.says(...as([b[2]], U('m0'), S.of('in', 'stop')[0].request_id), ...as(d, U('m0'))); f.runs = await S.has('in', 'MESSAGE'); return f;
};
/** the turn that the jump's message opens is stopped in its hook, by the person */
const jumpCut = async (S) => { const [a, b] = cutAt('inHook', hookRuns), f = await goes(S), uuid = (S.of('in', 'MESSAGE')[0] || {}).uuid || 'no stamp'; f.hook = await S.says(...as(a, uuid)); S.raw(STOP()); f.stop = await S.has('in', 'person'); f.over = await S.says(...as(b, uuid)); await until(() => S.back().length > 0, HOLD); f.next = await next(S); return f; };
/** …given to a link that dies: nobody can say whether it arrived. It did, and is stopped in its hook */
const doubted = async (S) => { const [a, b] = cutAt('inHook', hookRuns), f = {}; S.raw(said('m0')); f.goes = await S.has('in', 'm0'); f.again = await S.drops(1); f.said = await until(() => S.recs.some((r) => r.state === 'unconfirmed')); f.hook = await S.says(...as(a, U('m0'))); S.raw(STOP()); f.stop = await S.has('in', 'person'); f.over = await S.says(...as(b, U('m0'))); return f; };

/** the program begins a turn for what came by its own inbox, and that one is stopped in its hook */
const inbox = async (S) => { const [a, b] = cutAt('inHook', hookRuns), f = {}; f.hook = await S.says(...as(a, 'e2e00000-0000-4000-8000-00000000a9e7')); S.raw(STOP()); f.stop = await S.has('in', 'person'); f.over = await S.says(...as(b, 'e2e00000-0000-4000-8000-00000000a9e7')); f.next = await next(S); return f; };
const here = { here: true };
const R = await all({
  hook: () => scene(CW, inHook(), here), link: () => scene(CW, inHook()), older: () => scene(CW, inHook('inHook_2.1.335'), here), picture: () => scene(CW, inHook('inHook', PICTURE), here), deaf: () => scene(RED.deaf, inHook(), here), deafLink: () => scene(RED.deaf, inHook()),
  first: () => scene(CW, atFirst, here), any: () => scene(RED.any, atFirst, here), ownLimit: () => scene(CW, ownLimit, here), limit: () => scene(RED.limit, ownLimit, here), unsaid: () => scene(CW, unsaid, here), silent: () => scene(RED.silent, unsaid, here),
  command: () => scene(CW, inHook('inHook', J({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: '/review it' }] }, webui_msg_id: 'm0' }), 'NOBODY'), here), own: () => scene(CW, inHook('inHook', J({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: '/compact' }] }, webui_msg_id: 'm0', webui_origin: 'dispatch' }), 'NOBODY'), here),
  early: () => scene(CW, tooEarly, here), overLink: () => scene(CW, swallowed()), overLinkR: () => scene(RED.once, swallowed(false)), earlyR: () => scene(RED.early, tooEarly, here), noWord: () => scene(CW, noWord, here), swallowed: () => scene(CW, swallowed(), here), twoStops: () => scene(CW, twoStops, here),
  handedOn: () => scene(CW, handedOn, here), handedR: () => scene(RED.deaf, handedOn, here), jumps: () => scene(CW, jumps(), here), jumpsLink: () => scene(CW, jumps()), into: () => scene(RED.into, jumps(), here), late: () => scene(CW, jumps(false), { ...here, bound: 700 }),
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
ok(R.early.note.before === 0 && box(R.early) === WORDS0 && R.earlyR.note.before === 1, '⑥ a Stop before the program has taken the message up waits for that word and goes out then · RED: written at once, where it stops nothing', { green: facts(R.early), red: facts(R.earlyR) });
ok(R.overLink.note.silent === 1 && R.overLink.note.again === 0 && /^m0 person vs-stop-again-\S+$/.test(R.overLink.given) && R.overLinkR.given === 'm0 person', '⑥ …over a link it goes at once, for its place behind the message counts there, and once more at the word where the program swallowed it · RED (its answer is not read): it stopped nothing', { green: facts(R.overLink), red: facts(R.overLinkR) });
ok(R.noWord.note.silent === 0 && R.noWord.given === 'm0 person', '⑥ …a program that says no such word: the Stop goes a moment after the first thing it says', facts(R.noWord));
ok(R.swallowed.note.again === 0 && /^m0 person vs-stop-again-\S+$/.test(R.swallowed.given), '⑥ …and one that came too early all the same (its answer lists the message as still queued) goes once more, at the word', facts(R.swallowed));
ok(R.twoStops.note.one === 0 && R.twoStops.given === 'm0 two', '⑥ …two of them: one goes, and both are answered', facts(R.twoStops));
ok(box(R.handedOn) === 'h1 begun:the words of h1' && box(R.handedR) === '' && kept(R.handedR) === 'h1', '⑦ a message handed over, whose own turn is stopped in the hook, is back · RED: said to be kept, and nowhere', { green: facts(R.handedOn), red: facts(R.handedR) });
ok([R.jumps, R.jumpsLink].every((r) => r.note.inHook === 0 && r.note.told === '' && r.note.listed === 1 && r.given === 'm0 stop MESSAGE' && box(r) === '' && r.told === 'runs' && r.back === '') && R.into.note.inHook === 1, '⑧ another agent\'s jump waits for the first word: the person\'s message stays in the conversation, that agent\'s runs behind it, what was typed meanwhile waits behind both · RED: into the hook', { green: [R.jumps, R.jumpsLink].map(facts), red: facts(R.into) });
ok(R.late.note.inHook === 0 && R.late.given === 'm0 b1' && R.late.back === 'back' && box(R.late) === '', '⑧ …and where that word does not come in time the jump takes the ordinary way, and the turn is let run', facts(R.late));
ok([R.jumpCut, R.jumpCutLink].every((r) => r.told === 'runs,stop' && r.back === 'back' && r.listed === 0 && box(r) === '') && R.jumpCutR.told === 'runs' && R.jumpCutR.back === '', '⑨ the jump\'s own turn is stopped in its hook: its message is back with the hub, and one line says so · RED: taken for read', { green: [R.jumpCut, R.jumpCutLink].map(facts), red: facts(R.jumpCutR) });
ok(box(R.doubted) === WORDS0 && box(R.lost) === '' && box(R.copied) === 'm0 begun:', '⑩ a message marked «Not confirmed» that turns up there and is stopped in its hook is in the box · RED (looked for among the lines on their way alone): nowhere · RED (its record\'s line taken for a message): back without its words', { green: facts(R.doubted), red: facts(R.lost), copied: facts(R.copied) });
ok(cuts(R.strange) === '1' && box(R.strange) === '' && R.strange.given === 'person b1' && cuts(R.strangeR) === '' && [R.hook, R.link, R.handedOn, R.jumpCut, R.doubted].every((r) => cuts(r) === ''), '⑪ a turn that no line of ours opened: the hub is told once, and nothing goes into the box; where the words were ours it is told nothing · RED: no word', { green: facts(R.strange), red: facts(R.strangeR) });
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
