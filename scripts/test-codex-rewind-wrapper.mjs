#!/usr/bin/env node
// B-437e unit 3a: THE TAKE-BACK's WRAPPER — the REAL data/bin/codex-chat-wrapper.js over the stand-in app-server
// (scripts/fixtures/codex-stand-in-app-server.cjs: thread/revert, thread/turns/list and `thread/reverted` in the shapes measured on the real
// 0.177.3; no real codex in any leg), and its own records through the real normalizer, live and as a hub that starts again reads them. The
// reader's side alone, over the real program's files: test-codex-rewind-turns.
//   TURNS   each message's turn is said: one that began it, one that waited and began the next, one steered (or started) into a running turn, a command's
//   PRESS   { requestId, beforeTurnId }: the ask is written before it goes, the answer after it; both pages draw the same
//   NEVER   a running turn, a waiting message, a queue that cannot be read, no turn named, one already out: refused, nothing sent
//   REFUSED the program's own refusal comes back in its words; an error, or no answer, does not say that nothing went: what stands is read
//   MEANWHILE a message, a review or a goal sent while the take-back is out begins its turn after it, and waits where a turn runs by then
//   ELSE    a take-back somebody else made: the last turn that stands, and what was begun meanwhile; ours is never taken for it
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { REPO, read, until, sleep, recOf, person, makeStart, runSections } from './lib/codex-jump-legs.mjs';
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const ROOT = scratch('codex-rewind-wrapper');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
const MUT = mutantCopies('codex-rewind-wrapper', REPO), WREL = 'data/bin/codex-chat-wrapper.js', WSRC = read(WREL);
const mut = (from, to, tag) => MUT.write(WREL, anchored(WSRC, from, to, tag), tag);
const { CodexMessageManager } = require(path.join(REPO, 'src/codex-message-manager.js'));
const { mergeCodexRecords } = require(path.join(REPO, 'src/codex-session-store.js'));
const start0 = makeStart(ROOT), ALL = [];
const start = (tag, { env = {}, script } = {}) => { const w = start0(tag, { script, env: { STAND_IN_TIMED_TURNS: '1', ...env } }); ALL.push(w); return w; };

const ask = (n) => `VS-U${n} go on`;
const begun = (w) => w.events('task_started').map((p) => p.turn_id), ended = (w) => w.events('task_complete').length + w.events('turn_aborted').length;
const reverts = (w) => w.rpc().filter((r) => r.method === 'thread/revert').map((r) => r.params);
const answersOf = (w) => w.events('rewind_answer');
const together = (w, ...frames) => { w.k.stdin.cork(); for (const f of frames) w.send(f); w.k.stdin.uncork(); };   // one write
const frame = (requestId, beforeTurnId) => ({ type: 'rewind-thread', requestId, beforeTurnId });
/** a person's turn from its send to its end */
async function turn(w, words, msgId) { const n = ended(w); w.send(person(words, msgId)); return until(() => ended(w) > n, 8000); }
async function three(w) { const up = await w.up(); let all = up; for (const n of [1, 2, 3]) all = await turn(w, ask(n), 'm-' + n) && all; return all; }
/** the page these records draw: a question's number, its answer's in brackets, a struck one between ~, a notice as its count */
const page = (messages) => messages.map((m) => {
  if (m.noticeKind === 'rewound') { const d = m.content[0].rewindData; return `[back ${d.placed ? `${d.taken}/${d.prompts}` : d.unread ? 'unread' : '?'}]`; }
  const t = (m.content || []).map((c) => c.text || '').join(''), n = (/VS-U(\d+)/.exec(t) || [])[1];
  if (!n || (m.role !== 'user' && m.role !== 'assistant')) return null;
  const s = m.role === 'user' ? n : `(${n})`; return m.rewound ? `~${s}~` : s;
}).filter(Boolean).join(' ');
const codexRecs = (w) => w.recs.filter((r) => r && r.payload);
const live = (w) => { const mm = new CodexMessageManager('w-live'); for (const r of codexRecs(w)) mm.processLive(r); return mm; };
const again = (w) => { const mm = new CodexMessageManager('w-again'); mm.convertHistory(mergeCodexRecords([], codexRecs(w))); return mm; };
const turnOf = (mm, n) => { const m = mm.messages.find((x) => x.role === 'user' && new RegExp(`VS-U${n}\\b`).test(x.content.map((c) => c.text || '').join(''))); return m ? (m.turnId || (m.startsTurn === false ? 'joined' : null)) : 'not drawn'; };

const SECTIONS = [];
const section = (title, fn) => SECTIONS.push([title, fn]);

section('TURNS — which turn each message belongs to', async (ok) => {
  const w = start('turns', { env: { STAND_IN_STEER_ITEM: '1' } });
  const up = await w.up();
  const plain = await turn(w, ask(1), 'm-1');
  const said1 = w.events('user_turn');
  ok(up && plain && said1.length === 1 && said1[0].msg_id === 'm-1' && said1[0].turn_id === begun(w)[0] && said1[0].began === true, 'a message sent to an idle conversation began its turn: said once', { said1, begun: begun(w) });
  w.send({ type: 'set-permission-mode', mode: 'plan' }); const kinds = () => w.recs.filter((r) => r && r.type === 'wrapper_meta' && r.payload.threadId).map((r) => `${r.payload.permissionMode}:${r.payload.historyMode}`);
  await until(() => kinds().some((k) => /^plan:/.test(k)), 4000);
  ok((recOf(w.meta) || {}).historyMode === 'paginated' && kinds().some((k) => /^plan:/.test(k)) && kinds().every((k) => /:paginated$/.test(k)) && w.events('task_complete')[0].webui_history_mode === 'paginated', 'the wrapper says what kind of thread it holds, so that it serves the frame: in each record that names the thread, and at each turn\'s end', { meta: (recOf(w.meta) || {}).historyMode, kinds: kinds(), end: w.events('task_complete')[0] });
  const ran = await w.running('HOLD-A ' + ask(2), 'm-2');
  w.send(person(ask(3), 'm-3')); w.send(person(ask(4), 'm-4'));
  const queued = await until(() => { const q = w.events('queue_changed').at(-1); return !!q && Array.isArray(q.items) && q.items.length === 2; }, 6000);
  const row = ((w.events('queue_changed').at(-1) || {}).items || []).find((x) => JSON.stringify(x).includes('VS-U3'));
  w.send({ type: 'queue-op', op: 'steer', id: row && row.id });
  const steered = await until(() => w.events('user_turn').some((p) => p.msg_id === 'm-3'), 6000), of = (id) => w.events('user_turn').filter((p) => p.msg_id === id);
  ok(ran && queued && steered && of('m-3').length === 1 && of('m-3')[0].turn_id === begun(w)[1] && of('m-3')[0].began === false, 'one steered into a running turn joined that turn', { row, said: w.events('user_turn') });
  w.send({ type: 'interrupt' });
  await until(() => ended(w) >= 2, 6000);
  const mm = live(w);
  ok(turnOf(mm, 1) === begun(w)[0] && turnOf(mm, 2) === begun(w)[1] && turnOf(mm, 3) === 'joined', 'the page\'s messages bear it', [1, 2, 3].map((n) => turnOf(mm, n)));
  await w.end();
  const d = start('turns-drained', { env: { STAND_IN_TURN_MS: '150' } });
  await d.up(); await d.running('HOLDMS-600- ' + ask(1), 'm-1'); d.send(person(ask(2), 'm-2'));
  const drained = await until(() => d.events('user_turn').some((p) => p.msg_id === 'm-2'), 8000), two = d.events('user_turn').find((p) => p.msg_id === 'm-2');
  ok(drained && !!two && two.turn_id === begun(d)[1] && two.began === true, 'one that waited and went by itself began the next turn', { two, begun: begun(d) });
  await d.end();
  const c = start('turns-command'); await three(c); await turn(c, '/compact', 'm-c');
  const its = c.events('user_turn').find((p) => p.msg_id === 'm-c'); c.send(frame('vsr-c', begun(c)[2])); await until(() => answersOf(c).length > 0, 6000);
  const mc = live(c), text = (m) => (m.content || []).map((x) => x.text || '').join(''), gone = (re) => mc.messages.filter((m) => re.test(text(m))).map((m) => !!m.rewound).join();
  ok(!!its && its.turn_id === begun(c)[3] && its.began === false && gone(/^\/compact$/) === 'true' && gone(/^Compacting context/) === 'true' && page(mc.messages) === '1 (1) 2 (2) ~3~ ~(3)~ [back 5/1]', 'a command (/compact) belongs to the turn it runs as and begins none: it goes with it, and its first line too', { its, begun: begun(c), page: page(mc.messages), command: gone(/^\/compact$/), line: gone(/^Compacting context/) });
  await c.end();
  // a turn of the program's own (a message that waited, a goal's) goes first, the compaction after it
  const behind = async (tag, script) => { const x = start(tag, { script, env: { STAND_IN_COMPACT_AFTER: ask(4) } }); await three(x); x.send(person('/compact', 'm-c')); await until(() => ended(x) >= 5, 8000); const own = x.events('user_turn').find((p) => p.msg_id === 'm-c') || {}; x.send(frame('vsr-c', begun(x)[4])); await until(() => answersOf(x).length > 0, 6000); const got = { its: begun(x).indexOf(own.turn_id), page: page(live(x).messages) }; await x.end(); return got; };
  const [b, br] = await Promise.all([behind('turns-command-behind'), behind('turns-command-red', mut('noteCommandTurn(item.type, itemCtx.turnId);', "noteCommandTurn('contextCompaction', itemCtx.turnId);", 'next-turn'))]);
  ok(b.its === 4 && b.page === '1 (1) 2 (2) 3 (3) (4) [back 3/0]', 'another turn goes before the command\'s: the command and its two lines belong to its own', b);
  ok(br.its === 3 && br.page === '1 (1) 2 (2) 3 (3) (4) [back 2/0]', 'RED (held for the next turn that begins): the command stands on when its turn is taken back', br);
  // two starts at once: the program puts the second INTO the turn the first began, and the id it answers with begins nothing
  const atOnce = async (tag, script) => {
    const x = start(tag, { script, env: { STAND_IN_STARTS_STEER: '1' } }); await x.up();
    together(x, person('HOLD-F ' + ask(1), 'm-1'), { type: 'peer-message', text: ask(2), fromName: 'alpha', cardText: null, kind: 'peer' });
    await until(() => x.events('peer_message_result').length > 0 && x.events('user_turn').length === 2, 6000);
    x.send({ type: 'interrupt' }); const stopped = await until(() => ended(x) > 0, 2500); x.send(frame('vsr-s', begun(x)[0])); await until(() => answersOf(x).length > 0, 6000);
    const got = { stopped: !!stopped, begun: begun(x).length, said: x.events('user_turn').map((p) => `${p.turn_id === begun(x)[0]}:${p.began}`).join(), live: page(live(x).messages), again: page(again(x).messages) }; await x.end(); return got;
  };
  const [s2, s2r] = await Promise.all([atOnce('turns-steered-start'), atOnce('turns-steered-red', mut('if (meta.activeTurnId && turnsBegun.has(meta.activeTurnId) && !turnsBegun.has(startedId)) return;', '', 'start-id'))]);
  ok(s2.stopped && s2.begun === 1 && s2.said === 'true:true,true:false' && s2.live === '~1~ ~(1)~ ~2~ [back 4/1]' && s2.again === s2.live, 'another conversation\'s message started into a running turn: it joined that turn, Stop ends that turn, and both go with it', s2);
  ok(!s2r.stopped, 'RED (the id of the answer taken for the turn that runs): Stop names a turn that never began, and nothing ends', s2r);
});

section('PRESS — the ask, the answer, the page', async (ok) => {
  const LATE = { STAND_IN_REVERT_NOTE_MS: '400' };   // its word to every client some time after its answer; in one piece with it: every other scene
  const w = start('press', { env: LATE }), ready = await three(w), [t1, t2] = begun(w);
  w.send(frame('vsr-1', t2));
  const got = await until(() => answersOf(w).length > 0, 8000), a = answersOf(w)[0], at = (type) => w.recs.findIndex((r) => r.payload && r.payload.type === type);
  ok(!!a && a.through_turn_id === begun(w)[2], 'the answer says which turn was the last one then', a);
  ok(ready && got && reverts(w).length === 1 && reverts(w)[0].beforeTurnId === t2 && reverts(w)[0].threadId === (recOf(w.meta) || {}).threadId, 'thread/revert is asked once, for this conversation and that turn', reverts(w));
  ok(!!a && a.request_id === 'vsr-1' && a.before_turn_id === t2 && !!a.result && /_1\.jsonl$/.test(String(a.result.path)) && at('rewind_out') >= 0 && at('rewind_out') < at('rewind_answer') && w.events('rewind_out')[0].request_id === 'vsr-1' && w.events('rewind_out')[0].at > 0, 'written before it goes, and answered with the file the conversation goes on in', { a, out: w.events('rewind_out') });
  await turn(w, ask(4), 'm-4');
  const WANT = '1 (1) ~2~ ~(2)~ ~3~ ~(3)~ [back 4/2] 4 (4)';
  ok(page(live(w).messages) === WANT && page(again(w).messages) === WANT, 'the turn and the one after it struck, one notice, the next message below it: the same live and after a restart of the hub', [page(live(w).messages), page(again(w).messages)]);
  await sleep(700);
  ok(w.events('thread_reverted').length === 0 && w.evs().filter((e) => e.ev === 'reverted').length === 1, 'the program\'s own word to every client about it is ours: not taken for somebody else\'s', w.events('thread_reverted'));
  await w.end();
  const r = start('press-red', { env: LATE, script: mut('if (!mine.told) revertTellBy = Date.now() + REVERT_TOLD_MS;', '', 'told') });
  await three(r); r.send(frame('vsr-1', begun(r)[1]));
  const twice = await until(() => r.events('thread_reverted').length > 0, 6000);
  ok(twice, 'RED (its word after the answer not known as ours): the take-back is said a second time, as somebody else\'s', r.events('thread_reverted'));
  ok(!!t1 && t1 < t2, 'the turn ids go up in time', [t1, t2]);
  await r.end();
  // a turn of the program's own (a goal's) begins on the shortened conversation in one piece with the answer: our word comes after its begin
  const THEN = { STAND_IN_REVERT_THEN: ask(8) }, scene = async (tag, script) => { const x = start(tag, { env: THEN, script }); await three(x); x.send(frame('vsr-t', begun(x)[1])); await until(() => answersOf(x).length > 0 && ended(x) >= 4, 8000); const pages = [page(live(x).messages), page(again(x).messages)], from = x.recs.findIndex((q) => q.payload && q.payload.type === 'rewind_answer'), next = x.recs.findIndex((q) => q.payload && q.payload.type === 'task_started' && q.payload.turn_id === begun(x)[3]); await x.end(); return { pages, first: next >= 0 && next < from }; };
  const own = await scene('press-then'), red = await scene('press-then-red', mut('...noFurther(last, at) });\n  } finally', '});\n  } finally', 'no-end'));
  ok(own.first && own.pages.every((p) => p === '1 (1) ~2~ ~(2)~ ~3~ ~(3)~ (8) [back 4/2]'), 'a turn that begins right after it, read before our word of it, stands: live and after a restart', own);
  ok(red.pages.every((p) => p === '1 (1) ~2~ ~(2)~ ~3~ ~(3)~ ~(8)~ [back 5/2]'), 'RED (where it ended not said): that turn is struck with those before it', red);
  const old = ['019b0000-0000-7001-8000-000000000001', '019b0000-0000-7002-8000-000000000002'], f = start('press-fresh', { env: { ...THEN, STAND_IN_TURNS_BEFORE: old.join() } }); await f.up(); f.send(frame('vsr-o', old[1])); await until(() => answersOf(f).length > 0 && ended(f) >= 1, 8000);
  const first = answersOf(f)[0] || {}; ok(!!first.result && !('through_turn_id' in first) && JSON.stringify(first.begun_since) === JSON.stringify([begun(f)[0]]) && first.since_at >= f.events('rewind_out')[0].at && page(live(f).messages) === '(8) [back ?]', 'a wrapper that had read no turn\'s begin yet names the ones begun since, and since when', { first, begun: begun(f), page: page(live(f).messages) });
  await f.end();
});

section('NEVER — what a press must not do', async (ok) => {
  const w = start('never'); await w.up(); await turn(w, ask(1), 'm-1');
  const t1 = begun(w)[0], ran = await w.running('HOLD-B ' + ask(2), 'm-2');
  w.send(frame('vsr-run', t1)); w.send(frame('vsr-none', ''));
  await until(() => answersOf(w).length >= 2, 6000);
  const by = (x, id) => (answersOf(x).find((p) => p.request_id === id) || {}).refused || null;
  ok(ran && by(w, 'vsr-run') === 'turn-running' && by(w, 'vsr-none') === 'no-target-id' && reverts(w).length === 0 && ended(w) === 1 && w.events('rewind_out').length === 0, 'a turn runs: refused, and the turn goes on; no turn named: refused', answersOf(w));
  await w.end();
  const red = start('never-red', { script: mut('const runs = () => !!meta.activeTurnId || turnStartsAsked > 0;', 'const runs = () => false;', 'runs') });
  await red.up(); await turn(red, ask(1), 'm-1'); await red.running('HOLD-B ' + ask(2), 'm-2'); red.send(frame('vsr-run', begun(red)[0]));
  const cut = await until(() => ended(red) >= 2, 6000);
  ok(cut && reverts(red).length === 1, 'RED (whether a turn runs not asked): the program takes it back all the same, and the running turn ends with it', { ended: ended(red), reverts: reverts(red) });
  await red.end();
  const laid = path.join(ROOT, 'waiting-state'); fs.mkdirSync(laid, { recursive: true });
  fs.writeFileSync(path.join(laid, 'state.json'), JSON.stringify({ queue: [{ id: 'qs-1', input: [{ type: 'text', text: ask(9) }], clientUserMessageId: 'm-9' }], qSeq: 1, turnSeq: 0, itemSeq: 0, goal: null, interrupted: true }));
  const q = start('never-queued', { env: { STAND_IN_STATE_DIR: laid } }); await q.up(); q.send(frame('vsr-q', 'turn-x'));
  await until(() => answersOf(q).length > 0, 6000);
  ok(by(q, 'vsr-q') === 'queued' && reverts(q).length === 0 && begun(q).length === 0, 'a message waits: refused, and it goes on waiting', { a: answersOf(q), begun: begun(q) });
  await q.end();
  const u = start('never-unread', { env: { STAND_IN_REFUSE: 'thread/queue/list' } }); await u.up(); await turn(u, ask(1), 'm-1'); u.send(frame('vsr-u', begun(u)[0]));
  await until(() => answersOf(u).length > 0, 6000);
  ok(by(u, 'vsr-u') === 'queue-unread' && reverts(u).length === 0, 'whether one waits could not be read: refused', answersOf(u));
  await u.end();
  const p = start('never-two', { env: { STAND_IN_REVERT_MS: '400' } }); await three(p); p.send(frame('vsr-a', begun(p)[2])); p.send(frame('vsr-b', begun(p)[1]));
  await until(() => answersOf(p).length >= 2, 6000);
  ok(by(p, 'vsr-b') === 'pending' && !!(answersOf(p).find((x) => x.request_id === 'vsr-a') || {}).result && reverts(p).length === 1, 'one is out: the second is refused, the first goes its way', answersOf(p));
  await p.end();
  // a message and a press in one piece: the message was first, and no line lies between its «no turn runs» and its start
  const both = async (tag, script) => { const x = start(tag, { script }); await three(x); together(x, person(ask(4), 'm-4'), frame('vsr-w', begun(x)[2])); await until(() => answersOf(x).length > 0 && ended(x) >= 4, 8000); const got = { a: answersOf(x)[0], asked: reverts(x).length, ended: ended(x) }; await x.end(); return got; };
  const [g, gr] = await Promise.all([both('never-together'), both('never-together-red', mut('if (revertOut) await takeBackOver();   // B-437e unit 3a: first, then', 'await takeBackOver();   // B-437e unit 3a: first, then', 'waits-for-nothing'))]);
  ok(g.a.refused === 'turn-running' && g.asked === 0 && g.ended === 4, 'a message and a press in one piece: the message\'s turn runs, the press is refused', g);
  ok(!!gr.a.result && gr.asked === 1, 'RED (a wait where none is out): the press goes in between', gr);
});

section('REFUSED — the program\'s own words', async (ok) => {
  const w = start('refused'); await three(w); w.send(frame('vsr-x', '019b0000-0000-7000-8000-00000000dead'));
  await until(() => w.events('thread_reverted').length > 0, 6000);
  const a = answersOf(w)[0] || {}, read1 = w.events('thread_reverted')[0] || {};
  ok(!!a.error && /is not in this thread/.test(a.error.message) && !a.result && read1.unsure === true && read1.after_turn_id === begun(w)[2] && page(live(w).messages) === '1 (1) 2 (2) 3 (3)', 'a turn the program does not know: its words come back; every turn still stands, so nothing is struck and nothing said', { a, read1, page: page(live(w).messages) });
  await w.end();
  const GONE = '1 (1) ~2~ ~(2)~ ~3~ ~(3)~ [back 4/2]', cutThenFail = async (tag, script) => {
    const x = start(tag, { script, env: { STAND_IN_REVERT_FAILS: '1' } }); await three(x); x.send(frame('vsr-f', begun(x)[1]));
    await until(() => answersOf(x).length > 0, 6000); await until(() => x.events('thread_reverted').length > 0, script ? 600 : 6000);
    const got = { answers: answersOf(x), live: page(live(x).messages), again: page(again(x).messages) }; await x.end(); return got;
  };
  const f = await cutThenFail('fails'), red = await cutThenFail('fails-red', mut('return await sayStanding(unsure, last);', 'return;', 'fails'));
  ok(f.answers.length === 1 && /could not be loaded/.test((f.answers[0].error || {}).message) && f.live === GONE && f.again === GONE, 'the turns went and the answer is an error all the same: its words come back, and what went is struck with one notice, live and after a restart', f);
  ok(red.live === '1 (1) 2 (2) 3 (3)', 'RED (an error taken for «nothing went»): the page goes on with turns that Codex no longer knows', red);
  // no answer in time (a copy that waits 300 ms, not a minute), and the program does it after all
  const n = start('no-answer', { env: { STAND_IN_REVERT_MS: '2500' }, script: mut('const REVERT_ANSWER_MS = 45000,', 'const REVERT_ANSWER_MS = 300,', 'short-wait') }); await three(n); n.send(frame('vsr-n', begun(n)[1]));
  await until(() => n.events('thread_reverted').length > 0, 6000);
  const first = page(live(n).messages), late = await until(() => n.events('thread_reverted').length > 1, 6000);
  ok((answersOf(n)[0] || {}).refused === 'unanswered' && first === '1 (1) 2 (2) 3 (3)' && late && page(live(n).messages) === GONE, 'no answer: said as such, and what still stands is not struck; the take-back that comes after all is, when the program tells it', { a: answersOf(n), first, then: page(live(n).messages) });
  await n.end();
  // ours is refused, and SOMEBODY ELSE takes back while the turns that stand are read for it
  const other = async (tag, script) => { const x = start(tag, { script, env: { STAND_IN_LIST_THEN_BACK: '2' } }); await three(x); x.send(frame('vsr-o', '019b0000-0000-7000-8000-00000000dead')); await until(() => x.events('thread_reverted').length > 0, 6000); await sleep(200); const got = { said: x.events('thread_reverted'), page: page(live(x).messages) }; await x.end(); return got; };
  const [o, or] = await Promise.all([other('refused-then'), other('refused-then-red', mut('mine.sent = false;', '', 'news'))]);
  ok(o.said.length === 1 && !('unsure' in o.said[0]) && o.page === GONE, 'its word that some went is not taken for ours: the list is asked again, and what went is struck', o);
  ok(or.page === '1 (1) 2 (2) 3 (3)', 'RED (taken for ours): the page goes on with turns that Codex no longer knows', or);
});

section('MEANWHILE — a message sent while a take-back is out', async (ok) => {
  const scene = async (tag, script) => {
    const w = start(tag, { script, env: { STAND_IN_REVERT_MS: '1500' } }); await three(w); w.send(frame('vsr-m', begun(w)[1]));
    await until(() => w.events('rewind_out').length > 0, 4000); w.send(person(ask(4), 'm-4'));
    await until(() => answersOf(w).length > 0 && begun(w).length >= 4 && ended(w) >= 4, 8000);
    const evs = w.evs(), back = evs.findIndex((e) => e.ev === 'reverted'), gone = ((evs[back] || {}).gone || []).length, its = evs.findIndex((e) => e.ev === 'begin' && /VS-U4/.test(e.text)), drawn = page(live(w).messages);
    await w.end(); return { back, gone, its, drawn };
  };
  const NOWAIT = mut('while (revertOut) await revertOut.promise;', '', 'no-wait'), [w, r] = await Promise.all([scene('meanwhile'), scene('meanwhile-red', NOWAIT)]);
  ok(w.back >= 0 && w.its > w.back && w.gone === 2 && w.drawn === '1 (1) ~2~ ~(2)~ ~3~ ~(3)~ 4 [back 4/2] (4)', 'its turn begins after the take-back, and it is not struck', w);
  ok(r.its >= 0 && r.its < r.back && r.gone === 3, 'RED (nothing waits): its turn begins first, and the program takes it back with the others', r);
  // …the other doors that begin a turn: a review, a goal
  const doors = async (tag, script) => {
    const x = start(tag, { script, env: { STAND_IN_REVERT_MS: '1500' } }); await three(x); x.send(frame('vsr-d', begun(x)[1])); await until(() => x.events('rewind_out').length > 0, 4000);
    x.send({ type: 'review-start', target: { type: 'uncommittedChanges' } }); x.send({ type: 'set-goal', goal: 'ship it' });
    await until(() => answersOf(x).length > 0 && x.events('review_started').length > 0 && x.evs().some((e) => e.ev === 'goal'), 8000);
    const evs = x.evs(), at = (type) => x.recs.findIndex((q) => q.payload && q.payload.type === type), got = { review: at('review_started') > at('rewind_answer'), goal: evs.findIndex((e) => e.ev === 'goal') > evs.findIndex((e) => e.ev === 'reverted') }; await x.end(); return got;
  };
  const [d, dr] = await Promise.all([doors('doors'), doors('doors-red', NOWAIT)]);
  ok(d.review && d.goal && !dr.review && !dr.goal, 'a review and a goal wait too; RED (nothing waits): both go out before it is over', { d, red: dr });
  // …and by the time it is over a turn runs (the program's own): the message waits in the queue, it is not put into that turn
  const late = async (tag, script) => {
    const x = start(tag, { script, env: { STAND_IN_REVERT_MS: '1500', STAND_IN_REVERT_THEN: 'HOLD-E ' + ask(8) } }); await three(x); x.send(frame('vsr-l', begun(x)[1])); await until(() => x.events('rewind_out').length > 0, 4000);
    x.send(person(ask(4), 'm-4')); x.send({ type: 'peer-message', text: ask(5), fromName: 'alpha', cardText: null, kind: 'peer' }); const went = (m) => x.rpc().filter((q) => q.method === m).length; await until(() => went('thread/queue/add') + went('turn/start') >= 5, 8000);
    const got = { started: went('turn/start'), queued: went('thread/queue/add') }; await x.end(); return got;
  };
  const [q, qr] = await Promise.all([late('late'), late('late-red', mut('async function takeBackOver() { while (revertOut) await revertOut.promise; }\nasync function starting(begin) {\n  if (revertOut) await takeBackOver();', 'async function takeBackOver() { }\nasync function starting(begin) {\n  while (revertOut) await revertOut.promise;', 'asked-before'))]);
  ok(q.started === 3 && q.queued === 2, 'a turn runs once it is over: a person\'s message and another conversation\'s wait for its end', q);
  ok(qr.started === 5 && qr.queued === 0, 'RED (whether a turn runs asked before it is over alone): both go into that turn', qr);
});

section('ELSE — a take-back somebody else made', async (ok) => {
  const scene = async (tag, words, env = {}) => { const w = start(tag, { env }); await three(w); await turn(w, `${words} ${ask(4)}`, 'm-4'); await until(() => w.events('thread_reverted').length > 0, 6000); const got = { said: w.events('thread_reverted'), begun: begun(w), live: page(live(w).messages), again: page(again(w).messages), asked: w.rpc().filter((x) => x.method === 'thread/turns/list').length }; await w.end(); return got; };
  const [two, all, unread, odd] = await Promise.all([scene('else', 'THEN-BACK-2'), scene('else-all', 'THEN-BACK-9'), scene('else-unread', 'THEN-BACK-2', { STAND_IN_REFUSE: 'thread/turns/list' }), scene('else-odd', 'THEN-BACK-2', { STAND_IN_TURNS_ODD: '1' })]);
  ok(two.said.length === 1 && two.said[0].after_turn_id === two.begun[1] && !('begun_since' in two.said[0]) && !('unsure' in two.said[0]) && two.asked === 1, 'the last turn that stands, read from the program once', two);
  ok(two.live === '1 (1) 2 (2) ~3~ ~(3)~ ~4~ ~(4)~ [back 4/2]' && two.again === two.live, 'struck with one notice, live and after a restart of the hub', two);
  ok(all.said.length === 1 && all.said[0].after_turn_id === null && all.live === '~1~ ~(1)~ ~2~ ~(2)~ ~3~ ~(3)~ ~4~ ~(4)~ [back 8/4]', 'no turn stands: everything is struck', all);
  ok([unread, odd].every((x) => x.said.length === 1 && !('after_turn_id' in x.said[0]) && x.live === '1 (1) 2 (2) 3 (3) 4 (4) [back unread]'), 'the turns that stand could not be read, or the answer is no list of turns: nothing is struck, and the notice says so', { unread, odd });
  // two of them, one right after the other: the list is on its way when the second is told
  const twice = async (tag, script, env = {}) => { const x = start(tag, { script, env }); await three(x); await turn(x, `THEN-BACK-2-1 ${ask(4)}`, 'm-4'); await until(() => x.events('thread_reverted').length > (script ? 1 : 0), 6000); await sleep(200); const got = { said: x.events('thread_reverted').length, asked: x.rpc().filter((q) => q.method === 'thread/turns/list').length, live: page(live(x).messages), again: page(again(x).messages) }; await x.end(); return got; };
  const [b2, b2r, b2f] = await Promise.all([twice('else-twice'), twice('else-twice-red', mut('if (out) { Object.assign(out,', 'if (false) { Object.assign(out,', 'each-alone')), twice('else-twice-refused', undefined, { STAND_IN_REFUSE_ONCE: 'thread/turns/list' })]), GONE3 = '1 (1) ~2~ ~(2)~ ~3~ ~(3)~ ~4~ ~(4)~ [back 6/3]';
  ok(b2.said === 1 && b2.asked === 2 && b2.live === GONE3 && b2.again === GONE3, 'two close together: the list is asked again and what went is said once', b2);
  ok(b2r.said === 2, 'RED (each on its own): two records of one list', b2r);
  ok(b2f.said === 1 && b2f.asked === 2 && b2f.live === GONE3, 'the first list refused, the second still due: it is asked, and what went is struck', b2f);
  // a message waits while somebody else takes back: the program begins its turn at once, before it has said which turns stand
  const waits = async (tag, script) => {
    const w = start(tag, { script }); await three(w); await w.running(`HOLDMS-1500- THEN-BACK-2 ${ask(4)}`, 'm-4'); w.send(person(ask(5), 'm-5'));
    await until(() => w.events('thread_reverted').length > 0 && ended(w) >= 5, 8000);
    const n = (mm) => page(mm.messages).replace(/\[back \d+\//, '[back n/'), got = { said: w.events('thread_reverted'), begun: begun(w), live: n(live(w)), again: n(again(w)) }; await w.end(); return got;
  };
  const [m, r] = await Promise.all([waits('else-waits'), waits('else-waits-red', mut('const since = begunAfter(mine.last), standing', 'const since = [], standing', 'since'))]);
  ok(m.said.length === 1 && m.said[0].after_turn_id === m.begun[1] && m.said[0].through_turn_id === m.begun[3] && !('begun_since' in m.said[0]) && m.live === '1 (1) 2 (2) ~3~ ~(3)~ ~4~ ~(4)~ 5 (5) [back n/2]' && m.again === m.live, 'the message that waited and its answer stand, what went is struck: live and after a restart', m);
  ok(r.live === '1 (1) 2 (2) 3 (3) 4 (4) 5 (5) [back ?]', 'RED (the turn begun meanwhile taken for the last that stood): what went still stands on the page', r);
  // another conversation's message, sent to this one while it was idle: its card is written after its turn began
  const p = start('else-peer'); await three(p); p.send({ type: 'peer-message', text: ask(4), fromName: 'alpha', cardText: null, kind: 'peer' }); await until(() => ended(p) >= 4 && p.events('peer_message_result').length > 0, 8000);
  const card = p.recs.map((x) => x.payload).find((x) => x && x.webui_peer) || {}, own = p.events('user_turn').find((x) => x.msg_id === card.webui_queue_id) || {}; p.send(frame('vsr-p', begun(p)[2])); await until(() => answersOf(p).length > 0, 6000);
  ok(!!card.webui_queue_id && own.turn_id === begun(p)[3] && own.began === true && page(live(p).messages) === '1 (1) 2 (2) ~3~ ~(3)~ ~(4)~ ~4~ [back 4/1]', 'its turn is said as a person\'s message\'s is, and its card goes with it', { card, own, live: page(live(p).messages) });
  await p.end();
});

await runSections(SECTIONS, [[0, 1, 2], [3, 4, 5]], ok);
{ const met = ALL.filter((w) => w.inputLost && w.inputLost.length).map((w) => ({ scene: path.basename(w.d), met: w.inputLost }));
  ok(met.length === 0, `every frame a leg wrote went to a wrapper still to read it (${ALL.length} scenes)`, met); }
report();
