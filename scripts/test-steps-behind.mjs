#!/usr/bin/env node
// A WINDOW's FIRST ANSWER WAITS FOR NO LOOK THROUGH THE WHOLE FILE (lane lg-vault-file; 主开发 r19447, row B-512b) — in-process, over made-up claude transcripts: the product's own window door (src/ws-handler.js), session store and reader's
// worker, whose look for the steps is held on purpose. No server, no browser, no vendor call; no leg asks a clock:
//   §1 THE ANSWER COMES WHILE THE LOOK IS HELD, of a live conversation, of one that is only read, and of one that is resumed; it says that the steps are still looked for, never a list made of the file's end; behind it the pages are told, once
//   §2 WHO ASKS FOR THE STEPS THEMSELVES WAITS, whichever of the two asked first, and the tail it will read stays till then
//   §3 A SHORT LOOK IS WAITED FOR, by a window too: a small file, and what a conversation gained since
//   §4 WHAT WAS SAID MEANWHILE COUNTS MORE, and a window that came behind it hears it; a part said is made whole, by the words that the product says; a look that fails is asked for once more, and then the list of the file's newest part stands, for whoever asks
//   §5 ONE LOOK AFTER THE OTHER, the window opened last first; none for one whose pages are all gone; one that takes long holds nobody up; a list drawn anew meanwhile
//   §6 THE PAGE: what stands in its strip stays till the list is here, and that is no news; the reading from the press to the first card
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { J, mod, read, CWD, SS, N, HAT, LIVE, HUB, routes, through, pool, MUT, changed, chat, agent, result, when, uid, file, sessionOf } from './lib/floor-hub.mjs';
import { until, hubOf } from './lib/attach-hub.mjs';
import { Page, viewWithout } from './lib/floor-page.mjs';

const require = createRequire(import.meta.url), { ok, report } = checker(), SOCKET = 'src/ws-handler.js', STORE = 'src/session-store.js', BEHIND = 'src/server/steps-behind.js', SERVICE = 'src/transcript-service.js', TOLD = mod(BEHIND), CLAUDE = mod('src/harnesses').get('claude').store;
const section = async (title, f) => { console.log(title); const t0 = Date.now(); try { await f(); } catch (e) { ok(false, `${title}: threw`, String((e && e.stack) || e).slice(0, 700)); } console.log(`    (${Date.now() - t0} ms)`); };

// ── the reader's worker, whose looks for the steps wait for `go()`, or fail ──
const looks = { asked: [], ended: 0, hold: null, fail: false, refuse: false }, realCall = pool.call.bind(pool);
pool.call = async (op, payload, opts) => {
  if (looks.refuse === true || (looks.refuse && op !== 'taskLines')) throw Object.assign(new Error('no worker is free (a stand-in)'), { status: 503, code: 'busy' });   // the whole pool, whatever it is asked; or all but the look
  if (op !== 'taskLines') return realCall(op, payload, opts);
  looks.asked.push(payload.offset); if (looks.hold) await looks.hold; if (looks.fail) throw Object.assign(new Error('the reader is away (a stand-in)'), { code: 'EBUSY' });
  const r = await realCall(op, payload, opts); looks.ended++; return r;
};
const held = async (f) => { let go; looks.asked.length = 0; looks.ended = 0; looks.hold = new Promise((r) => { go = () => { looks.hold = null; r(); }; }); try { return await f(go); } finally { go(); } };
const turns = async (n = 20) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };

// ── a conversation whose steps were written near its first line, and six MiB said since; `small`: a hundred lines and no more ──
const steps = (...done) => ['count the boats', 'light the lamp', 'write the log'].map((content, i) => ({ content, activeForm: `${content}…`, status: done[i] || 'pending' }));
const writes = (list) => (t) => agent(t, `msg_steps${t}`, [{ type: 'tool_use', id: `toolu_steps${t}`, name: 'TodoWrite', input: { todos: list } }]);
const OLD = steps('completed', 'in_progress'), LOG = 'a line of the log\n'.repeat(58000), big = (i) => ({ ...result(when(i), `toolu_big${i}`), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: `toolu_big${i}`, content: LOG }] } });
const talk = (small, bare = false) => { const recs = chat(100, bare ? {} : { 6: writes(steps('in_progress')), 11: writes(OLD) }); return small ? recs : [...recs.slice(0, 50), ...Array.from({ length: 6 }, (_, i) => big(50 + i)), ...recs.slice(50)]; };
/** what the journal is told while `f` runs, not printed */
const journal = async (f) => { const lines = [], warn = console.warn; console.warn = (l) => { lines.push(String(l)); }; try { return [await f(), lines]; } finally { console.warn = warn; } };
/** …and one whose steps are of the Task tools: made by a call, numbered by its answer, ticked off by the number; the last of them was made after those six MiB */
const makes = (n, subject) => [(t) => agent(t, `msg_mk${n}`, [{ type: 'tool_use', id: `toolu_mk${n}`, name: 'TaskCreate', input: { subject, description: subject, activeForm: `${subject}…` } }]), (t) => ({ ...result(t, `toolu_mk${n}`), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: `toolu_mk${n}`, content: `Task #${n} created successfully: ${subject}` }] } })];
const ticks = (n) => (t) => agent(t, `msg_tick${n}`, [{ type: 'tool_use', id: `toolu_tick${n}`, name: 'TaskUpdate', input: { taskId: String(n), status: 'completed' } }]);
const numbered = () => { const [a, b, c] = ['count the boats', 'light the lamp', 'write the log'].map((s, i) => makes(i + 1, s)), recs = chat(100, { 6: a[0], 7: a[1], 8: b[0], 9: b[1], 60: c[0], 61: c[1] }); return [...recs.slice(0, 50), ...Array.from({ length: 6 }, (_, i) => big(50 + i)), ...recs.slice(50)]; };
const conv = (small = false, bare = false, recs = talk(small, bare)) => { const w = file(recs); w.session = sessionOf(w, N, { mode: 'chat', buffer: '', _normEpoch: 1000 }); LIVE.set(w.sid, w.session); w.ops = []; w.session._normalizer.onOp((op) => w.ops.push(op)); SS.jsonlCacheClear(); return w; };
const CAPS = [HAT.HISTORY_AT, HAT.HISTORY_FLOOR, HAT.FLOOR_REWIND], NOW = hubOf(), sizeOf = (w) => fs.statSync(w.fp).size;
/** a page asks for this window → its answer, however long it takes; `read` = one that is only read */
const asks = (w, open = NOW, { read = false } = {}) => { const page = open(); page.say(read ? { type: 'attach', sessionId: `view-${uid()}`, viewOnly: true, claudeSessionId: w.conv, backendSessionId: w.conv, cwd: CWD, caps: CAPS } : { type: 'attach', sessionId: w.sid, caps: CAPS }); const said = () => page.frames.find((f) => f.type === 'attached' || f.type === 'error') || null; return { page, said, came: () => until(said) }; };
/** …as one that a window shows, where no page asks through the door */
const shown = (w) => { w.session.clients.set({ readyState: 3, send() { } }, { cols: 80, rows: 24 }); return w; };
const lists = (w) => w.ops.filter((o) => o.op === 'meta' && o.subtype === 'todos').map((o) => [o.late === true, J(o.data) === J(OLD)]);
const wait = (tag, edits) => hubOf(MUT.load(SOCKET, changed(SOCKET, edits, tag), tag));
const storeWithout = (tag, edits) => MUT.load(STORE, changed(STORE, edits, tag), tag), behindWithout = (tag, edits) => require(MUT.write(BEHIND, changed(BEHIND, edits, tag), tag, { esm: false }));
/** the harness's own hook put back as it was: every road that reads a conversation waited for its steps */
const asBefore = async (f) => { const was = CLAUDE.warmTranscript; CLAUDE.warmTranscript = SS.warmSessionJsonlAsync; try { return await f(); } finally { CLAUDE.warmTranscript = was; } };

await section('§1 THE ANSWER COMES WHILE THE LOOK IS HELD', async () => {
  ok(SS.STEPS_SOON < 5e6 && SS.STEPS_SOON >= 1e6, 'premise: a look of more than some four MiB is a long one', SS.STEPS_SOON);
  const live = async (open) => held(async (go) => {
    const w = conv(), a = asks(w, open), first = await Promise.race([a.came(), (async () => { await until(() => looks.asked.length > 0); await turns(200); return a.said(); })()]), early = first && { type: first.type, due: first.taskState && first.taskState.stepsDue === true, list: first.taskState && first.taskState.todos.length, cards: (first.messages || []).length > 20 };
    const before = lists(w).length; go(); const f = await a.came(); await until(() => lists(w).length > 0 || !(f.taskState && f.taskState.stepsDue)); await turns(); return { size: sizeOf(w) > SS.STEPS_SOON, early, before, told: lists(w), looks: looks.asked.length, last: J(f.taskState && f.taskState.todos) === J(OLD) };
  });
  const good = await live(NOW), red = await live(wait('waits-for-it', [["short: SHORT.wants(session), steps: 'behind' })", 'short: SHORT.wants(session) })']]));
  ok(J(good) === J({ size: true, early: { type: 'attached', due: true, list: 0, cards: true }, before: 0, told: [[true, true]], looks: 1, last: false }), 'a live conversation: the answer is here while the look is held, its cards with it; it says that the steps are still looked for, and brings none; once the look is home the pages are told the whole file\'s, once', good);
  const red1 = await asBefore(() => live(NOW));
  ok([red, red1].every((r) => r.early === null && r.last === true && r.looks === 1), 'RED (either of its two reads asked as before): no answer until the whole file was looked through', { red, red1 });
  const reads = async (open) => held(async (go) => { const w = conv(), a = asks(w, open, { read: true }), first = await Promise.race([a.came(), (async () => { await until(() => looks.asked.length > 0); await turns(200); return a.said(); })()]), n = looks.asked.length; go(); const f = await a.came(); return [!!first && first.viewOnly === true && first.messages.length > 20, n, 'taskState' in f]; });
  const only = await reads(NOW), red2 = await asBefore(() => reads(NOW));
  ok(J(only) === '[true,0,false]' && J(red2) === '[false,1,false]', 'one that is only read: the answer holds no steps, so none are looked for; RED (its read asked as before): it waits for them', { only, red2 });
  const resumed = async (hub, more) => held(async (go) => { const w = conv(); let f = null; const p = through(hub.list, { backendSessionId: w.conv, webuiId: w.sid, withStatus: '1', ...more }).then((r) => { f = r; }); await Promise.race([p, (async () => { await until(() => looks.asked.length > 0); await turns(200); })()]); const early = f && [f.status, f.messages.length > 20, 'chatStatus' in f, f.taskState.stepsDue === true]; go(); await p; return [early, looks.asked.length]; });
  const back = await resumed(HUB, { steps: 'later' }), red3 = await resumed(HUB, {}), red4 = await resumed(routes('deaf-to-later', null, [["stepsLater: req.query.steps === 'later',", '']]), { steps: 'later' });
  ok(J(back) === '[[200,true,true,true],0]' && red3[0] === null && red4[0] === null && read('src/lib/session-lifecycle.js').includes('&withStatus=1&steps=later${hostId'), 'one that is resumed: its first page, asked for with its status and `steps=later`, waits for no look either; RED (the word not said, or not heard): it does', { back, red3, red4 });
});

await section('§2 WHO ASKS FOR THE STEPS THEMSELVES WAITS', async () => {
  const order = async (S, first) => held(async (go) => {
    const w = conv(), done = [], window = () => S.warmSessionJsonlAsync(w.conv, CWD, { steps: 'behind' }).then((r) => { done.push(`window ${r}`); }), service = () => S.warmSessionJsonlAsync(w.conv, CWD).then((r) => { done.push(`service ${r} ${looks.ended}`); });
    const both = first === 'window' ? [window(), service()] : [service(), window()]; await until(() => looks.asked.length > 0 && done.length > 0); await turns(100); const early = done.slice(); go(); await Promise.all(both); return [early, done, looks.asked.length];
  });
  const a = await order(SS, 'window'), b = await order(SS, 'service');
  ok(J(a) === '[["window true"],["window true","service true 1"],1]' && J(b) === J(a), 'a window and a service ask at one time, whichever is first: the window has its cards while the look is held, the service has the steps behind it; one look', { a, b });
  const LEFT = storeWithout('left-undone', [['  if (due) await warmTaskEvents(id, due.fp, due);\n}\n/** the look', '}\n/** the look']]);
  const none = await (async () => { looks.asked.length = 0; const w = conv(), p = LEFT.warmSessionJsonlAsync(w.conv, CWD, { steps: 'behind' }), q = LEFT.warmSessionJsonlAsync(w.conv, CWD); await Promise.all([p, q]); return [looks.asked.length, LEFT._taskEventCache.has(w.conv)]; })();
  ok(J(none) === '[0,false]', 'RED (the look that a warm noted not done for who asks for the steps): the service answers with none', none);
  const met = await held(async (go) => { const w = conv(), p = SS.warmSessionJsonlAsync(w.conv, CWD); await until(() => looks.asked.length > 0); const f = await asks(w).came(), early = [f.taskState.stepsDue === true, f.taskState.todos.length]; go(); await p; await until(() => lists(w).length > 0); return [early, lists(w), looks.asked.length]; });
  ok(J(met) === '[[true,0],[[true,true]],1]', 'a window opened while a service already waits for the look: its answer does not wait, says that they are looked for, and it is told; one look', met);
  // the tail that the waiting service reads next: a window's attach lets the tail go once it is drawn
  const tail = async (S) => held(async (go) => { const w = conv(), p = S.warmSessionJsonlAsync(w.conv, CWD).then(() => S.jsonlHas(w.conv)); await until(() => S.jsonlHas(w.conv) && looks.asked.length > 0); const gone = S.letTailGo(w.conv); await Promise.race([gone, turns(400)]); go(); const here = await p; return [here, await gone, S.jsonlHas(w.conv)]; });
  const stays = await tail(SS), HASTY = storeWithout('hasty', [['  p.then(over, over);\n', '  cards.then(over, over);\n']]), hasty = await tail(HASTY);
  ok(J(stays) === '[true,true,false]' && hasty[0] === false, 'the tail stays while somebody waits for the steps, for that one reads it next, and goes then; RED (let go once the records are here): it is gone, and is read again on the loop', { stays, hasty });
  const passes = async (S) => held(async (go) => { const w = conv(), p = S.warmSessionJsonlAsync(w.conv, CWD); await until(() => S.jsonlHas(w.conv) && looks.asked.length > 0); const gone = S.letTailGo(w.conv); await turns(); let done = false; const q = S.warmSessionJsonlAsync(w.conv, CWD, { standing: true, steps: 'behind' }).then(() => { done = true; }); await Promise.race([q, turns(20000)]); const early = done; go(); await Promise.all([p, gone, q]); return early; });
  const by = await passes(SS), stuck = await passes(storeWithout('stuck', [[' && !(_stepsDue.has(id) && warmsOf(id).length)', '']]));
  ok(by === true && stuck === false, 'a window that is answered again meanwhile takes that tail as it is; RED (it waits till the tail has gone): it waits for the service\'s look', { by, stuck });
});

await section('§3 A SHORT LOOK IS WAITED FOR', async () => {
  const small = async (S) => held(async (go) => { const w = conv(true); let done = false; const p = S.warmSessionJsonlAsync(w.conv, CWD, { steps: 'behind' }).then(() => { done = true; }); await until(() => looks.asked.length > 0 && S.jsonlHas(w.conv)); await turns(200); const early = done; go(); await p; return early; });
  const waits = await small(SS), rash = await small(storeWithout('rash', [['  await turn.steps;\n', '']]));
  ok(waits === false && rash === true, 'a window\'s own read of a small file ends with its steps; RED (begun and not waited for): it ends before them, and the answer would say an older list as the newest', { waits, rash });
  const w = conv(true), f = await asks(w).came(); await turns();
  ok(sizeOf(w) < SS.STEPS_SOON && !f.taskState.stepsDue && J(f.taskState.todos) === J(OLD) && lists(w).length === 0, 'a small conversation: its list is in the answer, as ever, and nobody is told anything behind it', { due: f.taskState.stepsDue, n: f.taskState.todos.length, told: lists(w) });
  const g = conv(), one = await asks(g).came(); await until(() => lists(g).length > 0); const NEW = steps('completed', 'completed', 'in_progress'); fs.appendFileSync(g.fp, `${J(writes(NEW)(when(300)))}\n`); looks.asked.length = 0;
  const two = await asks(g).came();
  ok(one.taskState.stepsDue === true && !two.taskState.stepsDue && J(two.taskState.todos) === J(NEW) && looks.asked.length === 1 && looks.asked[0] > SS.STEPS_SOON, 'a window opened later on a long one: what the file gained since the look is read before the answer, and that alone', { due: two.taskState.stepsDue, from: looks.asked, n: two.taskState.todos.length });
});

await section('§4 WHAT WAS SAID MEANWHILE COUNTS MORE', async () => {
  const SAID = steps('completed', 'completed', 'completed'), during = async (say, B = TOLD, then = SAID) => { const w = shown(conv()); let go; const p = B.behind(w.session, (s, again) => (again ? then : new Promise((r) => { go = () => r(OLD); }))); await until(() => go); say(w, B); go(); const told = await p; return [told, w.ops.filter((o) => o.op === 'meta' && o.subtype === 'todos').map((o) => `${o.late ? 'late' : 'live'} ${J(o.data) === J(OLD) ? 'old' : J(o.data) === J(SAID) ? 'said' : o.data.length}`)]; };
  const live = (w) => w.session._normalizer.processLive({ ...writes(SAID)(when(400)), session_id: 's' }), clear = (w) => { w.session._normalizer.recordsFromStart = false; w.session._normalizer.processLive({ type: 'system', subtype: 'vs_cleared', uuid: 'vscleared-next', of: 'next', before: { id: 'was', name: 'harbour' } }); };
  const quiet = await during(() => { }), wrote = await during(live), cleared = await during(clear), over = await during(live, behindWithout('deaf', [["if (op && op.op === 'meta' && op.subtype === 'todos' && op.late !== true) w.said = op.data;", '']]));
  ok(J(quiet) === '[true,["late old"]]' && J(wrote) === '[false,["live said"]]' && cleared[0] === false && !cleared[1].includes('late old') && J(over) === '[true,["live said","late old"]]', 'the agent writes its steps while the look is on its way, or the chat is cleared: that stands; RED (not heard): the older list over the newer one', { quiet, wrote, cleared, over });
  const second = (w, B) => { live(w); B.behind(w.session); }, came = await during(second), left = await during(second, behindWithout('left-out', [['    if (was.said) tell(session, was.said);\n', '']]));
  ok(J(came) === '[false,["live said","late said"]]' && J(left) === '[false,["live said"]]', 'a window that comes behind that word, whose answer said that the steps are looked for, hears the newer list at once; RED (left to the look): it never does', { came, left });
  const WHOLE = [...steps('completed', 'completed'), { content: 'mend the net', status: 'pending' }], tick = (w) => { w.session._normalizer._emit({ op: 'meta', subtype: 'todos', data: [{ content: '#2 light the lamp', status: 'completed' }] }); };
  const part1 = await during(tick, TOLD, WHOLE), behindIt = await during(tick, TOLD, OLD), keeps = await during(tick, behindWithout('held-back', [['(w.said && !holds(todos, w.said))', 'w.said']]), WHOLE);
  ok(J(part1) === '[true,["live 1","late 4"]]' && J(behindIt) === '[false,["live 1"]]' && J(keeps) === '[false,["live 1"]]', 'one step is ticked off, said with those alone that the loaded part of the file knows: the file is read on, and its longer list is told once it holds what was said, never before; RED (that word taken for the whole): the pages stay with the part', { part1, behindIt, keeps });
  const real = async (B) => {   // the same by the product's own words: the call, its answer and the tick, each as the live stream says it, while the file is looked through
    const w = shown(conv(false, false, numbered())), says = (r) => w.session._normalizer.processLive({ ...r, session_id: 's' }); for (const r of w.recs.slice(-45)) says(r); const known = w.ops.filter((o) => o.op === 'meta' && o.subtype === 'todos').map((o) => o.data.map((x) => x.content).join()).at(-1); w.ops.length = 0;
    await SS.warmSessionJsonlAsync(w.conv, CWD, { steps: 'behind' }); const told = await held(async (go) => { const p = B.behind(w.session); await until(() => looks.asked.length > 0); const r = ticks(3)(when(500)); fs.appendFileSync(w.fp, `${J(r)}\n`); says(r); go(); return p; });
    return [known, told, w.ops.filter((o) => o.op === 'meta' && o.subtype === 'todos').map((o) => `${o.late ? 'late' : 'live'} ${o.data.map((x) => `${x.content}: ${x.status}`).join(', ')}`)];
  };
  const whole3 = await real(TOLD), two = await real(behindWithout('two-names', [["(b.content === a.content || b.content === String(a.content).replace(/^#\\d+ /, ''))", 'b.content === a.content']]));
  ok(J(whole3) === J(['#3 write the log', true, ['live #3 write the log: completed', 'late count the boats: pending, light the lamp: pending, write the log: completed']]) && J(two) === J(['#3 write the log', false, ['live #3 write the log: completed']]), '…and by the words that the product says, a step with its number before its name: all three are told; RED (the two spellings compared as they are): the pages stay with the one', { whole3, two });
  const g = conv(), first = await SS.stepsHome(g.session); fs.appendFileSync(g.fp, `${J(writes(SAID)(when(300)))}\n`); const same = await SS.stepsHome(g.session), on = await SS.stepsHome(g.session, true);
  ok(J(first) === J(OLD) && J(same) === J(OLD) && J(on) === J(SAID), '…read on: what the file gained since the look is in it', { first: first.length, same: J(same) === J(OLD), on: J(on) === J(SAID) });
  const lines = [], failing = async (w) => { const [r, told] = await journal(() => held(async (go) => { looks.fail = true; try { const f = await asks(w).came(), p = TOLD.behind(w.session); go(); const sent = await p; return [f.taskState.stepsDue === true, sent, looks.asked.length]; } finally { looks.fail = false; } })); lines.push(...told); return r; };
  const w = conv(), part = await failing(w), again = await asks(w).came(); await until(() => lists(w).length > 1); const bare = conv(false, true), nothing = await failing(bare), said = lines.filter((l) => l.startsWith('[tasks]'));
  ok(J(part) === '[true,true,2]' && again.taskState.stepsDue === true && J(lists(w)) === '[[true,true],[true,true]]', 'the look fails: it is asked for once more, then the list of the file\'s newest part is told, as whoever asks for the steps is shown it; the next window has the file looked through again', { part, again: again.taskState.stepsDue, lists: lists(w) });
  ok(J(nothing) === '[true,false,2]' && lists(bare).length === 0 && said.length === 2 && said[0].includes(w.conv) && said[1].includes(bare.conv), 'it fails, and that part holds no steps: nobody can say, so no page is told of an empty list; the journal has one line of each conversation', { nothing, told: lists(bare), said });
  const asked = async (T) => { looks.fail = true; try { const c = conv(), f = await T.createTranscriptService({ activeSessions: LIVE, hosts: null, createSessionMessages: (x) => new SS.SessionMessages(x, undefined, {}) }).status({ backend: 'claude', sessionId: c.conv, cwd: CWD }); return [f.taskState.stepsDue === true, J(f.taskState.todos) === J(OLD)]; } finally { looks.fail = false; } };   // the status alone, as a paired machine's agent is asked it
  const status = await asked(mod(SERVICE)), owing = await asked(MUT.load(SERVICE, changed(SERVICE, [['statusOnly: true, steps: !r.stepsLater }', 'statusOnly: true }']], 'owing'), 'owing'));   // stale-pins: kept — the red copy's own text
  ok(J(status) === '[false,true]' && J(owing) === '[true,false]', 'whoever asks for a status then has the list of that part; RED (its second read notes the look anew, and nobody has it done): an empty one, at each ask', { status, owing });
  // …and the pool refuses the file itself too: a loaded conversation's kept facts are all there is
  const away = async (S) => { const c = conv(); c.session._historyLoaded = true; await S.warmSessionJsonlAsync(c.conv, CWD, { steps: 'behind' }); const gone = await S.letTailGo(c.conv); looks.refuse = true; try { const [list] = await journal(() => S.stepsHome(c.session)); return [gone, list && J(list) === J(OLD)]; } finally { looks.refuse = false; } };
  const kept = await away(SS), empty = await away(storeWithout('empty', [['return !this._stepsAsked && [', 'return ['], ['    if (!e && (behind || !_stepsDue.has(id))) return e;\n    await stepsFor(ask.turn, id, behind);\n', '    return e;\n']]));
  ok(J(kept) === '[true,true]' && J(empty) === '[true,null]', 'no worker reads the file at all for a moment: the list of the facts that are kept is told; RED (the look that is owed not asked for, and hiding the list): none', { kept, empty });
  // …or the file's end alone is refused, with nothing kept of it, and the look is owed still
  const unread = async (S) => { const c = conv(); c.session._historyLoaded = true; await S.warmSessionJsonlAsync(c.conv, CWD, { steps: 'behind' }); S.jsonlCacheClear(); looks.asked.length = looks.ended = 0; looks.refuse = 'all but the look'; try { const sm = new S.SessionMessages(c.session, undefined, {}); await journal(() => sm.rawAsync({ statusOnly: true, steps: true })); return [looks.ended, J(sm.taskState().todos) === J(OLD)]; } finally { looks.refuse = false; } };
  const owed = await unread(SS), hurried = await unread(storeWithout('hurried', [['    if (!e && (behind || !_stepsDue.has(id))) return e;\n', '    if (!e) return e;\n']]));
  ok(J(owed) === '[1,true]' && hurried[0] === 0, 'the read of the file\'s end brings nothing: who asks for the steps waits for the look that is owed all the same; RED (its reader goes on without): nobody looks, and what it has is shown as the whole', { owed, hurried });
});

await section('§5 ONE LOOK AFTER THE OTHER', async () => {
  // a window that is not on the screen, its history not loaded: its answer is made of the program's output alone, and says so
  const offScreen = async (open) => { const w = conv(); await SS.warmSessionJsonlAsync(w.conv, CWD, { steps: 'behind' }); looks.asked.length = 0; const page = open(); page.say({ type: 'attach', sessionId: w.sid, shown: false, caps: [...CAPS, 'history-on-show'] }); const f = await until(() => page.frames.find((x) => x.type === 'attached') || null); await turns(200); return [f.taskState.stepsDue === true, !!f.historyNotLoaded, looks.asked.length]; };
  const dark = await offScreen(NOW), lit = await offScreen(wait('unseen-too', [['if (!hidden && livePayload.taskState?.stepsDue === true)', 'if (livePayload.taskState?.stepsDue === true)']]));   // stale-pins: kept — the red copy's own text
  ok(J(dark) === '[true,true,0]' && J(lit) === '[true,true,1]', 'a window that nobody sees has the file looked through for nobody: it asks again as it is shown; RED (asked for all the same): the whole file is read', { dark, lit });
  // (a look of the scene before may still be on its way, and the three would stand in one line behind it: one more is asked for first, and waited for)
  const order = async (B, more = () => { }) => { await B.behind(shown(conv(true)).session, async () => OLD); await turns(); const said = [], ends = [], ws = ['a', 'b', 'c'].map((n) => [n, shown(conv(true))]), three = ws.map(([n, w]) => B.behind(w.session, () => { said.push(`${n} begins`); return new Promise((r) => ends.push(() => { said.push(`${n} ends`); r(OLD); })); })); more(ws); for (let i = 0; i < 3; i++) { await until(() => ends.length > i); await turns(); ends[i](); } await Promise.all(three); return said.join(', '); };
  const line = await order(TOLD), heap = await order(behindWithout('at-once', [['  if (busy) return;\n', '']])), queue = await order(behindWithout('in-turn', [['line.pop()()', 'line.shift()()']]));
  ok(line === 'a begins, a ends, c begins, c ends, b begins, b ends' && heap.startsWith('a begins, b begins, c begins') && queue === 'a begins, a ends, b begins, b ends, c begins, c ends', 'three windows opened one behind the other: one file is read at a time, the one opened last next; RED (all at once, or in their turn): beside the cards that are still asked for, and the one just opened behind them all', { line, heap, queue });
  const once = await order(TOLD, (ws) => { TOLD.behind(ws[1][1].session); });
  ok(once === 'a begins, a ends, b begins, b ends, c begins, c ends', 'one that waits in the line and is opened once more is next', once);
  const QUICK = ['const TURN_MS = 10000;', 'const TURN_MS = 20;'], RACE = ['await Promise.race([line.pop()(), new Promise((r) => { t = setTimeout(r, TURN_MS); })]);', 'await line.pop()();'];
  const hangs = async (B) => { const [a, b] = [shown(conv(true)), shown(conv(true))]; let began = false, end; const p = B.behind(a.session, () => new Promise((r) => { end = r; })), q = B.behind(b.session, () => { began = true; return OLD; }); await Promise.race([q, new Promise((r) => setTimeout(r, 400))]); const passed = began; end(OLD); return [passed, await p, await q, lists(a).length]; };
  const goes = await hangs(behindWithout('quick', [QUICK])), holdsAll = await hangs(behindWithout('held-by-one', [QUICK, RACE]));
  ok(J(goes) === '[true,true,true,1]' && holdsAll[0] === false, 'a look that takes long is left to itself and told when it is home, and the next begins (ten seconds; a fiftieth of one here); RED: one storage that does not answer holds the steps of every other window', { goes, holdsAll });
  const twice = async (w) => { let reads = 0; const go = [], read1 = () => { reads++; return new Promise((r) => go.push(() => r(OLD))); }, p = TOLD.behind(w.session, read1), q = TOLD.behind(w.session, read1); await turns(); go[0]?.(); return [reads, await p, await q, lists(w).length]; };
  const both = await twice(shown(conv(true))), unseen = await twice(conv(true));
  ok(J(both) === '[1,true,true,1]' && J(unseen) === '[0,false,false,0]', 'two windows of one conversation: one look, and one word to both; one whose pages are all gone is not looked through', { both, unseen });
  const anew = async (B) => { const w = shown(conv(true)), n = w.session._normalizer.listeners.length; let go; const p = B.behind(w.session, () => new Promise((r) => { go = () => r(OLD); })); await until(() => go); await N.rebuildHistory(w.session, w.sid, w.recs, { fromStart: true }); go(); return [await p, lists(w), w.session._normalizer.listeners.length - n]; };
  const drawn = await anew(TOLD), stays = await anew(behindWithout('stays', [['session._normalizer?.offOp(hear);', '']]));
  ok(J(drawn) === '[true,[[true,true]],0]' && stays[2] === 1, 'its list is drawn anew while the look is on its way: its pages are told all the same, and nothing goes on listening; RED: an ear for good on every list that follows', { drawn, stays });
});

await section('§6 THE PAGE', async () => {
  const page = (P) => { const calls = [], v = Object.assign(Object.create(P.prototype), { _messages: [], _statusBar: { setTasks: () => { calls.push('tasks'); }, render() { } }, _chatInput: { updateTodos: (list, o = {}) => { calls.push([list.length, o.news === true]); } } }); return { v, calls }; };
  const run = (P) => { const { v, calls } = page(P); v._applyTaskState({ tasks: {}, todos: OLD }); v._applyTaskState({ tasks: {}, todos: [], stepsDue: true }); return calls; };
  const WIPES = await viewWithout('wipes-the-strip', [["    if (taskState?.stepsDue === true) { this._statusBar.render(); return; }\n", '']]), good = run(Page), wiped = run(WIPES);
  ok(J(good) === '["tasks",[3,false],"tasks"]' && J(wiped) === '["tasks",[3,false],"tasks",[0,false]]', 'a window that is answered again (the hub started anew) while the steps are looked for: its strip stands; RED (the answer\'s empty list taken): it is gone, and comes back', { good, wiped });
  const hears = (op) => { const { v, calls } = page(Page); v._onMeta({ op: 'meta', subtype: 'todos', data: OLD, ...op }); return calls; }, late = hears({ late: true }), news = hears({});
  ok(J(late) === '[[3,false]]' && J(news) === '[[3,true]]', 'the list that comes behind the answer is no news, so a strip the person has put away stays away; one the agent wrote just now is', { late, news });
  const LF = await import('../src/lib/late-focus.js'), now = LF.openClock(), life = read('src/lib/session-lifecycle.js'), since = (o) => { const n = LF.waitedSince(o); return n === null ? null : n >= 700 && n < 60000; };
  ok(J([{ at: now - 700, by: 'act' }, { at: now - 700, by: 'road' }, { at: now - 700, by: null }, { at: LF.PAGE_START, by: null }, now - 700, null].map(since)) === '[true,true,null,null,null,null]', 'from the press to the first card: counted from the person\'s own press, or the one a road handed on; not of what the page opened by itself', since({ at: now - 700, by: 'act' }));
  ok(life.split('tellFirstCard(chatView, openAt').length === 4 && life.split(/chatView\.loadHistory\([^\n]*\); if \(!(?:data\.notLoaded|msg\.historyNotLoaded)\) tellFirstCard\(chatView, openAt/).length === 4 && life.includes("tellFirstCard(chatView, openAt, 'chat-first-card-resumed-ms')"), '…and told where the first answer is drawn: a live window\'s, a read one\'s, and by a name of its own a resumed one\'s; never of an answer whose history was refused, for that person waits still', life.split('tellFirstCard(chatView, openAt').length);
});

report();
