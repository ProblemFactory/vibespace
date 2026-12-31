#!/usr/bin/env node
// test-team-question — A MEMBER'S QUESTION LIES WITH ITS LEAD, OR WITH THE PERSON (row B-5418; src/team-question.js, src/server/team-questions.js, src/agent-routes/status.js).
// In this process, the product's own: the Task Group store, the list For you and the board, each on a disk of its own, the two doors of an agent's question, the acts of a team, the message groups' engine (⑨). Stood in for: the message road of ①–⑧ (it writes down what goes, and says what a leg has it say), the
// stash of an agent's next turn, the verbs that end a conversation, the clock.
//   ① whom it goes to · ② it lies with the lead: the person's list has none of it · ③ what stays the person's · ④ urgent · ⑤ answered · ⑥ passed on, and the person's answer is told to the lead · ⑦ what waits is looked at anew
//   ⑧ the board · ⑨ a real message · ⑩ a restart, a cleared item, another id · ⑪ the words: the commands, `show`, the refusal to put a member away
// Run: node scripts/test-team-question.mjs
import { scratchDir, scratchHome, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), J = (v) => JSON.stringify(v);
const require = createRequire(import.meta.url), file = (f) => path.join(REPO, f), at = (f) => require(file(f)), text = (f) => fs.readFileSync(file(f), 'utf8');
const { ok, report } = checker({ log: console.log.bind(console), err: console.error.bind(console) }), say = console.log.bind(console), same = (a, b) => J(a) === J(b);
process.env.HOME = scratchHome('tasks-home');
const PF = 'src/team-question.js', QF = 'src/server/team-questions.js', UF = 'src/user-todos.js', AF = 'src/server/team-acts.js', RF = 'src/agent-routes/status.js';
const TQ = at(PF), QS = at(QF), TA = at(AF), TR = at('src/team-record.js'), TOLD = at('src/team-told.js'), ROUTE = at(RF), { TaskGroupManager } = at('src/task-groups.js'), { UserTodoManager } = at(UF), { SessionStatusManager } = at('src/session-status.js');
const M = mutantCopies('team-question', REPO), without = (f, from, to, name) => M.load(f, anchored(text(f), from, to, name), name);
/** `f` as it is, with the changed copy `own` in the place of the file `dep` that it asks */
const over = (dep, own, f) => { const was = [dep, f].map((x) => [file(x), require.cache[file(x)]]); try { require.cache[file(dep)] = { id: file(dep), filename: file(dep), loaded: true, exports: own, children: [], paths: [] }; delete require.cache[file(f)]; return require(file(f)); } finally { for (const [k, m] of was) if (m) require.cache[k] = m; else delete require.cache[k]; } };
const scene = async (run) => { try { await run(); } catch (e) { ok(false, 'the scene runs to its end', String((e && e.stack) || e).split('\n').slice(0, 4).join(' | ')); } };
const LEAD = 'claude:c-lead', ONE = 'claude:c-one', TWO = 'claude:c-two', FREE = 'claude:c-free', MIN = 60 * 1000, turn = () => new Promise((r) => setImmediate(r));

let made = 0; const ends = [];
/** ONE HUB with a team of three and a conversation in none. `Q`, `U`, `A`, `R`: a changed copy of the questions, of the list For you, of the acts, of the doors */
async function hub({ Q = QS, U = UserTodoManager, A = TA, R = ROUTE, dir = scratchDir(`tasks-${++made}`), begun = () => null, clock = { t: Date.UTC(2026, 11, 31, 20) } } = {}) {
  const tg = new TaskGroupManager({ dataDir: dir, homeDir: path.join(dir, 'home') }), u = new U({ dataDir: dir, onChange: () => { }, now: () => clock.t }), st = new SessionStatusManager({ dataDir: dir, onChange: () => { } });
  const live = new Map(), keyOf = (s) => `${s.backend}:${s.backendSessionId}`, x = { dir, clock, tg, u, st, live, sent: [], told: [], reply: () => ({ ok: true, woke: [], refused: [], later: [], queued: [] }) };
  for (const [k, name] of [[LEAD, 'The lead'], [ONE, 'Prices'], [TWO, 'Pictures'], [FREE, 'Somebody']]) live.set(`w-${k.slice(9)}`, { backend: 'claude', backendSessionId: k.slice(7), name, mode: 'chat', cwd: dir, _isStreaming: false });
  x.s = (k) => live.get(`w-${k.slice(9)}`); x.T = tg.teams()[0] || null; if (!x.T) { x.T = tg.createTeam({ title: 'Harbour works' }).id; for (const k of [LEAD, ONE, TWO]) tg.bind(x.T, k); tg.setTeamLead(x.T, LEAD); }
  x.q = QS.install(Q.create({ tasks: () => tg, userTodos: () => u, statuses: () => st, sessions: () => live, keyOf, begun, now: () => clock.t, deliver: { stashFor: (conv, e) => { x.told.push([conv, e.text]); return { stored: true }; } },
    send: async (o) => { x.sent.push(o); const r = await x.reply(o); return o.wake && r.ok && !r.woke.length && !r.stay ? { ...r, woke: [o.to] } : r; } })); await turn(); ends.push(() => { x.q.stop(); u.stop(); });
  const doors = {}, app = { get() { }, post: (p, fn) => { doors[p] = fn; } }; R.register(app, { activeSessions: live, sessionStatus: st, userTodos: u, sessionStatusKey: (s) => keyOf(s), clearAsAgent() { }, agentSession: (req) => [live.get(req.who), req.who], toolOn: () => true, toolDisabled() { }, bookkept() { }, handoverItems: () => [] });
  const knock = (p, k, body) => new Promise((done) => { QS.install(x.q); let code = 200; const who = `w-${k.slice(9)}`, res = { status: (n) => { code = n; return res; }, set: () => res, json: (d) => { done({ code, ...d }); return res; } }; doors[p]({ who, body, headers: { authorization: `Bearer vsst_${who}` }, app: { locals: {} } }, res); });
  for (const [id, s] of live) s.agentToken = `vsst_${id}`;
  x.ask = (k, words, more = {}) => knock('/api/agent/user-todo', k, { add: { text: words, ...more } }); x.door = (k, body) => knock('/api/agent/user-todo', k, body); x.status = (k, state, more = {}) => knock('/api/agent/session-status', k, { state, reason: `${state} it is`, detail: 'and why', ...more });
  x.verbs = { 'conversations.archive': async () => ({ ok: false, code: 'asks_open', why: 'open asks' }), 'conversations.end': async () => ({ ok: true }) };
  x.acts = A.create({ tasks: () => tg, verbs: x.verbs, sessions: () => live, keyOf, agentFacts: () => null, realpath: async (p) => p, rowOf: (id) => ({ asks: u.forSession([keyOf(live.get(id))]).length, turn: 'idle' }), questions: () => x.q });
  x.as = (k) => ({ sessionKey: k }); x.give = (k, acts) => x.acts.give({ member: k, what: `manage:${acts}` }, x.as(LEAD)); x.open = () => u.snapshot().open.map((i) => i.text); x.atLead = () => (u.snapshot().withLead || []).map((i) => i.text);
  x.go = async (ms) => { clock.t += ms; x.q.sweep(); await turn(); await turn(); }; x.lead = (more) => Object.assign(x.s(LEAD), more);
  return x;
}

say('① whom it goes to');
await scene(async () => {
  const here = [LEAD, ONE, TWO], team = TR.read({ lead: LEAD, members: [], manage: [{ act: 'ask', to: TWO, over: [], pass: false, by: null }] }, here), runs = { runs: true, limited: false, terminal: false }, go = (o, P = TQ) => { const v = P.goesTo({ team, here, asker: ONE, lead: runs, ...o }); return !v ? 'person' : v.right ? 'right' : v.with === 'lead' ? 'lead' : v.why; };
  const table = (P) => [go({}, P), go({ asker: TWO }, P), go({ asker: LEAD }, P), go({ team: null }, P), go({ act: true }, P), go({ team: { ...team, lead: null } }, P), go({ lead: { runs: false } }, P), go({ lead: { ...runs, limited: true } }, P), go({ lead: { ...runs, terminal: true } }, P), go({ lead: { ...runs, terminal: true }, urgency: 'high' }, P), go({ lead: null }, P), go({ asker: FREE }, P)];
  const want = ['lead', 'right', 'person', 'person', 'person', 'nobody_leads', 'lead_stopped', 'lead_at_limit', 'lead', 'lead_in_terminal', 'lead_stopped', 'person'];
  ok(same(table(TQ), want), 'a member asks its lead; with the right, as the lead itself, in no team, or with an ask that carries an act, the person; and the person where nobody leads, the lead does not run, stands at its limit, or is in a terminal and it is urgent', table(TQ));
  for (const [from, to, i, name] of [["if (s.has(me, 'ask')) return { right: true, lead: s.lead };", '', 1, 'the right is not asked'], ['if (!team || act) return null;', 'if (!team) return null;', 4, 'an act is a question like any other'], ["if (!lead || lead.runs !== true) return 'lead_stopped';", '', 6, 'whether the lead runs is not asked'], ["if (lead.limited) return 'lead_at_limit';", '', 7, 'nor its limit'], ["return urgent && lead.terminal ? 'lead_in_terminal' : null;", 'return null;', 9, 'nor that nothing starts a turn in a terminal']]) {
    let got; try { got = table(without(PF, from, to, name.replace(/\W+/g, '-')))[i]; } catch { got = 'it throws'; } ok(got !== want[i], `RED (${name}): it goes somewhere else`, got);
  }
  ok(TQ.normalizeLies({ team: 'T', with: 'nobody' }) === null && TQ.normalizeLies({ team: 'T', with: 'lead' }) === null && TQ.normalizeLies('lead') === null && !TQ.withLead({ lies: null }) && TQ.normalizeLies({ team: 'T', with: 'person' }).why === 'not_told', 'a word on a question that cannot be read keeps nothing from the person');
});

say('② it lies with the lead');
await scene(async () => {
  const x = await hub(), a = await x.ask(ONE, 'Which price list holds?', { detail: 'The old or the new one. I would take the new.', options: ['old', 'new'] }), id = a.item.id;
  ok(a.success && a.goes.with === 'lead' && !a.tray && !a.card && !a.filed && /went to your lead/.test(a.goes.words) && /--urgency high/.test(a.goes.words) && a.chars === 23, 'whoever asks hears that its lead has it, and nothing of the user\'s tray', a);
  ok(same(x.open(), []) && same(x.atLead(), ['Which price list holds?']) && !x.u.openItems().length && x.u.forSession([ONE]).length === 1 && x.u.snapshot().withLead[0].lies.lead === LEAD, 'the person\'s list has none of it, nor what the paid judge and a phone read; the team\'s page has it, and it is still its member\'s own open question');
  const m = x.sent[0]; ok(x.sent.length === 1 && m.from === 'c-one' && m.to === 'c-lead' && m.wake === false && m.plain === true && m.text.includes(id) && m.text.includes('  Which price list holds?\n  The old or the new one.') && m.text.includes('old | new') && m.text.includes(`vibespace-team answer ${id} "..."`) && m.text.includes(`vibespace-team pass ${id}`), 'the lead has it as a message of that member, with the two commands, and is not woken for it', m);
  await x.ask(ONE, 'Which price list holds?', { detail: 'The old or the new one. I would take the new.', options: ['old', 'new'] }); ok(x.sent.length === 1 && x.atLead().length === 1, 'the same words once more are the same question, and the lead is not told twice');
  await x.ask(ONE, 'Which price list holds?', { detail: 'It is the new one that has a hole.' }); ok(x.sent.length === 2 && x.atLead().length === 1, '…other words beside it are told');
  const list = await x.door(ONE, { list: true }), shown = await x.door(ONE, { show: id }), done = await x.door(ONE, { resolve: id }); ok(list.items.length === 1 && shown.item.id === id && done.item.status === 'done' && !x.atLead().length && x.told.some(([c, t]) => c === 'c-lead' && t.includes('took back')), 'list, show and resolve hold as they are, and the lead hears that it is taken back', { list, told: x.told });
  const y = await hub({ U: without(UF, "const open = this._state.items.filter((i) => i.status === 'open' && !TQ.withLead(i)).sort(", "const open = this._state.items.filter((i) => i.status === 'open').sort(", 'on-both-lists').UserTodoManager }); await y.ask(ONE, 'Which?'); ok(same(y.open(), ['Which?']), 'RED (the person\'s list is every open item): it waits for the person as well');
  const z = await hub({ U: without(UF, "openItems() { return this._state.items.filter((i) => i.status === 'open' && !TQ.withLead(i))", "openItems() { return this._state.items.filter((i) => i.status === 'open')", 'the-judge-reads-it').UserTodoManager }); await z.ask(ONE, 'Which?'); ok(z.u.openItems().length === 1, 'RED (what waits for the person is every open item): a paid judge and a phone read it');
  const n = await x.ask(ONE, 'The page is up', { kind: 'notice' }); ok(n.goes.with === 'lead' && !x.open().length && !x.atLead().length && x.sent.at(-1).text.startsWith('For your information') && !/vibespace-team answer/.test(x.sent.at(-1).text), 'a word for information is told to the lead and is over with that', { n, last: x.sent.at(-1) });
});

say('③ what stays the person\'s');
await scene(async () => {
  const x = await hub(), before = await x.ask(LEAD, 'Shall it go out?'), alone = await x.ask(FREE, 'And mine?'); ok(!before.goes && before.tray && !alone.goes && x.open().length === 2 && !x.sent.length, 'the lead\'s own, and one of nobody\'s team, as ever');
  const g = await x.give(ONE, 'ask'), a = await x.ask(ONE, 'May I spend it?'); ok(g.ok && same(g.may, [{ act: 'ask', pass: false }]) && !a.goes && a.tray && x.open().includes('May I spend it?') && !x.atLead().length, 'with the right `ask` a member\'s question is before the person as today', { g, a });
  ok(x.sent.length === 1 && x.sent[0].to === 'c-lead' && !x.sent[0].wake && /I asked the user this/.test(x.sent[0].text), '…and the lead reads it too, at no cost', x.sent);
  const row = x.tg.ledOf(x.T).manage[0]; ok(row.act === 'ask' && row.by === null && row.at > 0, 'the right stands in the record with whoever gave it and when, as every other', row);
  await x.acts.take({ member: ONE, what: 'manage:ask' }, x.as(LEAD)); await x.ask(ONE, 'And this?'); ok(same(x.atLead(), ['And this?']) && x.open().includes('May I spend it?'), 'taken back: the next one goes to the lead, and the one that is before the person stays there');
  const y = await hub(); y.u.add(ONE, { text: 'From before', by: 'agent', origin: 'agent' }); const again = await y.ask(ONE, 'From before'); ok(!again.goes && same(y.open(), ['From before']) && !y.sent.length, 'one that was open with the person when this came stays there, asked again as well', { again });
  const z = await hub({ R: over(QF, { ...QS, current: () => ({ ...QS.current(), put: () => null }) }, RF) }); await z.ask(ONE, 'Which?'); ok(same(z.open(), ['Which?']), 'RED (the door does not ask with whom it lies): the person has every question of every member');
});

say('④ urgent');
await scene(async () => {
  const x = await hub(), a = await x.ask(ONE, 'It burns', { urgency: 'high' }); ok(x.sent[0].wake === true && /was woken for it/.test(a.goes.words) && same(x.atLead(), ['It burns']), 'an urgent one wakes the lead, once', { a, sent: x.sent });
  await x.ask(ONE, 'It burns', { urgency: 'high' }); await x.ask(ONE, 'Later', { urgency: 'normal' }); await x.ask(ONE, 'Later', { urgency: 'urgent' }); ok(same(x.sent.map((m) => m.wake), [true, false, true]), '…not again for the same words; one that was not urgent and is so now wakes it', x.sent.map((m) => m.wake));
  const no = await hub(); no.reply = () => ({ ok: true, stay: true, woke: [], queued: [], later: [], refused: [{ reason: 'the ceiling' }] }); const b = await no.ask(ONE, 'It burns', { urgency: 'high' }); ok(same(no.open(), ['It burns']) && !no.atLead().length && b.goes.with === 'person' && !!b.tray, 'an urgent one that wakes nobody is before the person at once', b);
  const kept = await hub(); kept.reply = () => ({ ok: true, stay: true, woke: [], queued: [], later: [], refused: [{ reason: 'the pace', parked: true }] }); await kept.ask(ONE, 'It burns', { urgency: 'high' }); ok(same(kept.atLead(), ['It burns']), '…one whose wake is only held for its pace goes out by itself, and stays');
  const deaf = await hub(); deaf.reply = () => ({ ok: false, code: 'store-blocked', error: 'paused' }); await deaf.ask(ONE, 'Which?'); ok(same(deaf.open(), ['Which?']) && deaf.u.snapshot().open[0].lies.why === 'not_told', 'one whose message does not go out is the person\'s, and says why');
  const red = await hub({ Q: without(QF, "if (!heard) { log(", "if (false) { log(", 'nobody-heard-it') }); red.reply = deaf.reply; await red.ask(ONE, 'Which?'); ok(!red.open().length && red.atLead().length === 1, 'RED (whether it went out is not looked at): it lies with a lead that never heard of it');
});

say('⑤ answered');
await scene(async () => {
  const x = await hub(), id = (await x.ask(ONE, 'Which price list?')).item.id; x.sent.length = 0;
  const no = [await x.acts.answer({ question: id, text: 'the new' }, x.as(TWO)), await x.acts.answer({ question: 'ut-nothing', text: 'x' }, x.as(LEAD)), await x.acts.answer({ question: id, text: ' ' }, x.as(LEAD)), await x.acts.answer({ question: id, text: 'x' }, x.as(FREE))]; ok(same(no.map((r) => r.code), ['no_right', 'no_question', 'bad_args', 'not_in_team']) && no[1].why.includes(id) && !x.sent.length && x.atLead().length === 1, 'nobody but whoever leads, none that is not there (the open ones are named), none without words', no);
  const r = await x.acts.answer({ question: id, text: 'The new one.' }, x.as(LEAD)), it = x.u.get(id), m = x.sent[0]; ok(r.ok && r.woke && r.member === ONE && m.from === 'c-lead' && m.to === 'c-one' && m.wake && m.text.includes(id) && m.text.includes('  The new one.') && it.status === 'done' && it.resolvedBy === 'lead' && it.answer.by === LEAD && it.answer.name === 'The lead' && it.answer.text === 'The new one.' && it.answer.at === x.clock.t, 'the lead answers: the member is woken with it, and the question is over, with who answered, what and when', { r, m, it });
  ok(!x.told.length && (await x.acts.answer({ question: id, text: 'again' }, x.as(LEAD))).code === 'question_over' && x.sent.length === 1, 'a second answer is none, and the lead is told nothing of its own answer');
  const b = (await x.ask(TWO, 'And the picture?')).item.id; await x.acts.answer({ question: b.slice(0, 8), text: 'the blue', 'no-wake': true }, x.as(LEAD)); ok(x.sent.at(-1).wake === false && x.u.get(b).status === 'done', 'by the beginning of its name, and with --no-wake at the member\'s next turn');
  const c = (await x.ask(TWO, 'Third?')).item.id; x.reply = () => ({ ok: false, code: 'ended', error: 'it is gone' }); const lost = await x.acts.answer({ question: c, text: 'yes' }, x.as(LEAD)); ok(!lost.ok && lost.code === 'ended' && /stays open/.test(lost.why) && x.u.get(c).status === 'open', 'an answer that does not reach the member closes nothing', lost);
  const y = await hub({ Q: without(QF, 'if (!r.ok) return no(String(r.code', 'if (false) return no(String(r.code', 'gone-is-answered') }), d = (await y.ask(TWO, 'Third?')).item.id; y.reply = x.reply; await y.acts.answer({ question: d, text: 'yes' }, y.as(LEAD)); ok(y.u.get(d).status === 'done', 'RED (whether it reached the member is not looked at): the question is over and nobody has the answer');
});

say('⑥ passed on');
await scene(async () => {
  const x = await hub(), id = (await x.ask(ONE, 'May I buy it?')).item.id; await x.status(ONE, 'needs-input'); x.sent.length = 0; const p = await x.acts.pass({ question: id, text: 'I would say yes.' }, x.as(LEAD)), it = x.u.snapshot().open[0] || {};
  ok(p.ok && same(x.open(), ['May I buy it?']) && !x.atLead().length && it.sessionKey === ONE && it.id === id && it.lies.with === 'person' && it.lies.why === 'passed' && it.lies.passed.by === LEAD && it.lies.passed.name === 'The lead' && it.lies.passed.said === 'I would say yes.', 'it is before the person now: the member\'s own question, with who passed it on and its line', it);
  ok(x.sent.length === 1 && x.sent[0].to === 'c-one' && !x.sent[0].wake && /before the user now/.test(x.sent[0].text) && x.st.get(ONE).lies.with === 'person', 'the member is told, and woken for nothing; its board says that it waits for the person', x.sent);
  ok((await x.acts.pass({ question: id }, x.as(LEAD))).already && (await x.acts.pass({ question: id }, x.as(TWO))).code === 'no_right', 'a second time changes nothing, and nobody else may');
  x.u.resolveByReply(id, 'Yes, up to a hundred.'); ok(x.told.length === 1 && x.told[0][0] === 'c-lead' && x.told[0][1].includes(id) && x.told[0][1].includes('Yes, up to a hundred.') && x.told[0][1].includes('"Prices"'), 'the person\'s answer goes to the member, and the lead hears it at its next turn, at no cost', x.told);
  await x.give(TWO, 'ask'); const mine = (await x.ask(TWO, 'Mine?')).item.id; x.u.resolveByReply(mine, 'No.'); ok(x.told.length === 2 && x.told[1][1].includes('No.'), '…of a question by a right as well'); x.u.setStatus((await x.ask(TWO, 'Another?')).item.id, 'dismissed', 'user'); ok(/closed .* without an answer/.test(x.told[2][1]), '…and that it was closed without one', x.told[2]);
  const f = (await x.ask(FREE, 'Not of a team')).item.id, l = (await x.ask(LEAD, 'The lead\'s own')).item.id; x.u.resolveByReply(f, 'a'); x.u.resolveByReply(l, 'b'); ok(x.told.length === 3, 'one of nobody\'s team, and the lead\'s own, are told to nobody else');
  const y = await hub({ Q: without(QF, 'userTodos()?.onStatus?.(over);', '', 'the-lead-hears-nothing') }), q = (await y.ask(ONE, 'May I?')).item.id; await y.acts.pass({ question: q }, y.as(LEAD)); y.u.resolveByReply(q, 'Yes.'); ok(!y.told.length, 'RED (the end of a question is not listened for): the lead goes on without knowing what the person said');
});

say('⑦ what waits is looked at anew');
await scene(async () => {
  const put = async (o) => { const x = await hub(o); await x.ask(ONE, 'Which?'); return x; }, lies = (x) => { const s = x.u.snapshot(), i = [...s.open, ...(s.withLead || [])][0]; return i && (i.lies.why || i.lies.with); };
  const gone = await put(), s = gone.s(LEAD); gone.live.delete('w-lead'); await gone.go(1000); const soon = lies(gone); await gone.go(QS.GRACE_MS); ok(soon === 'lead' && lies(gone) === 'lead_stopped' && gone.open().length === 1, 'the lead does not run any more: after two minutes the question is the person\'s', { soon, then: lies(gone) });
  gone.live.set('w-back', s); await gone.go(MIN); ok(lies(gone) === 'lead_stopped' && gone.sent.length === 1, '…and stays theirs once the lead is back');
  const brief = await put(), b = brief.s(LEAD), slot = [...brief.live].find(([, v]) => v === b)[0]; brief.live.delete(slot); await brief.go(MIN); brief.live.set(slot, b); await brief.go(MIN); brief.live.delete(slot); await brief.go(MIN + 1); ok(lies(brief) === 'lead', 'a lead that is away for a moment, twice, is not gone');
  const hasty = await put({ Q: without(QF, 't - had.at >= GRACE_MS) {', 'true) {', 'at-once') }), h = hasty.s(LEAD), hs = [...hasty.live].find(([, v]) => v === h)[0]; hasty.live.delete(hs); await hasty.go(1000); await hasty.go(1000); ok(lies(hasty) === 'lead_stopped', 'RED (no moment is given): a restart of the lead takes every question from it');
  const wall = await put(); wall.lead({ _stoppedBy: { kind: 'quota', at: wall.clock.t, said: 'limit' } }); await wall.go(1000); await wall.go(QS.GRACE_MS); ok(lies(wall) === 'lead_at_limit', 'the lead stands at its limit: the person\'s', lies(wall));
  const rest = await put(); await rest.go(29 * MIN); const early = lies(rest); await rest.go(MIN); ok(early === 'lead' && lies(rest) === 'lead_rests' && rest.sent.length === 1, 'a lead that has had no turn for half an hour: the person\'s, and no turn was started for it', { early, then: lies(rest) });
  const works = await put(); works.lead({ _isStreaming: true }); await works.go(60 * MIN); const busy = lies(works); works.lead({ _isStreaming: false }); await works.go(29 * MIN); const after = lies(works); await works.go(2 * MIN); ok(busy === 'lead' && after === 'lead' && lies(works) === 'lead_rests', 'one that is at work has it for as long as it works, and half an hour from then', { busy, after, then: lies(works) });
  const short = await put(); await short.go(20 * MIN); short.lead({ _machineInputAt: short.clock.t }); await short.go(20 * MIN); ok(lies(short) === 'lead', 'a turn that began and ended between two looks counts as well');
  const never = await put({ Q: over(PF, without(PF, "return rests !== null && now - Math.max(rests, lies.since) >= REST_MS ? { why: 'lead_rests' } : null;", 'return null;', 'it-waits-for-good'), QF) }); await never.go(600 * MIN); ok(lies(never) === 'lead', 'RED (that the lead rests is not looked at): the question waits for good, and nobody sees it');
  const other = await put(); other.tg.setTeamLead(other.T, TWO); await other.go(1000); const it = other.u.snapshot().withLead[0]; ok(it.lies.lead === TWO && it.lies.since === other.clock.t && other.sent.length === 2 && other.sent[1].to === 'c-two', 'another one leads: it has the question, and is told of it', other.sent);
  const none = await put(); none.tg.setTeamLead(none.T, null); await none.go(1000); await none.go(QS.GRACE_MS); const away = await put(); away.tg.update(away.T, { archived: true }); await away.go(1000); await away.go(QS.GRACE_MS); ok(lies(none) === 'nobody_leads' && lies(away) === 'left_team', 'nobody leads, or the team is put away: the person\'s', { none: lies(none), away: lies(away) });
  const held = await put(); held.tg.isHeldUnread = () => true; await held.go(600 * MIN); ok(lies(held) === 'lead', 'while the Task Groups cannot be read nothing is moved'); delete held.tg.isHeldUnread;
});

say('⑧ the board');
await scene(async () => {
  const x = await hub(), r = await x.status(ONE, 'blocked', { reason: 'No key for the shop', detail: 'I looked in the folder.' }), it = (x.u.snapshot().withLead || [])[0] || {}; ok(r.success && r.goes.with === 'lead' && r.goes.words.includes(it.id) && x.st.get(ONE).lies.with === 'lead' && it.text === 'No key for the shop' && it.detail === 'I looked in the folder.' && x.sent.length === 1, 'a member that is blocked waits for its lead: the board says so, and its words are a question to that lead', { r, it });
  await x.status(ONE, 'blocked', { reason: 'No key for the shop', detail: 'I looked in the folder.' }); ok(x.atLead().length === 1 && x.sent.length === 1, 'said again it is the same one');
  await x.ask(ONE, 'Where is the key?'); ok(same(x.atLead(), ['Where is the key?']) && x.sent.length === 2, 'the question that follows takes its place'); await x.status(ONE, 'needs-input'); ok(same(x.atLead(), ['Where is the key?']) && x.sent.length === 2, '…and the word on the board beside it is no second one');
  const y = await hub(); await y.status(ONE, 'needs-input'); await y.status(ONE, 'working'); ok(!y.atLead().length && !y.st.get(ONE).lies && !y.told.length, 'it works again: nothing is asked any more');
  const w = await hub(); await w.status(ONE, 'needs-input'); await w.go(31 * MIN); ok(w.st.get(ONE).lies.with === 'person' && w.st.get(ONE).lies.why === 'lead_rests', 'the board goes where the question goes');
  const z = await hub(); const free = await z.status(FREE, 'blocked'), lead = await z.status(LEAD, 'blocked'), rev = await z.status(ONE, 'review'); ok(!free.goes && !lead.goes && !rev.goes && !z.st.get(LEAD).lies && !z.u.snapshot().withLead && !z.open().length, 'of the lead itself, of nobody\'s team, and «review»: as ever');
  await z.acts.give({ member: ONE, what: 'manage:ask' }, z.as(LEAD)); await z.status(ONE, 'blocked'); ok(!z.st.get(ONE).lies && !z.sent.length, 'with the right it waits for the person, as ever');
  const red = await hub({ Q: without(QF, "if (to.lies) closeBoard(item.sessionKey);", '', 'two-for-one') }); await red.status(ONE, 'blocked'); await red.ask(ONE, 'Where is it?'); ok(red.atLead().length === 2, 'RED (the board\'s own is left standing): the lead has two questions for one');
});

say('⑨ a real message');
await scene(async () => {
  const dir = scratchDir(`tasks-${++made}`), NONE = { info() { }, warn() { }, error() { }, log() { } }, woke = [], [A, B] = ['a', 'b'].map((c) => `${c.repeat(8)}-0000-4000-8000-000000000000`), run = async (E) => {
    const store = at('src/channel-store.js').createChannelStore({ dir: path.join(dir, `channels-${++made}`), log: NONE }), eng = E.create({ store, broadcast() { }, roster: () => [A, B].map((cid) => ({ cid, name: `name-${cid[0]}`, webuiId: `w-${cid[0]}`, groups: ['T-1'], host: null, backend: 'claude', ext: 'none' })), groupSetting: () => 'none', teamOf: () => 'T-1', leadNow: () => B, speaksFirst: () => false, memberKey: (c) => `claude:${c}`, teamsNow: () => [], sessionAt: () => null, now: Date.now, log: NONE,
      deliver: { emitPeerCard() { }, queuedEntries: () => [], owedEntries: () => [], flush() { }, endedEntries: () => [], deliverToConversation: async (cid) => { woke.push(cid); return { ok: true, lane: 'x' }; } } });
    return eng.sendToAgent({ from: A, to: B, text: TQ.toLead({ id: 'ut-1', text: 'Is it @types/node or @nobody-here?', kind: 'action' }), plain: true });
  };
  const GF = 'src/server/groups-engine.js', r = await run(at(GF)); ok(r.ok && r.message.text.includes('@types/node or @nobody-here') && !(r.message.mentions || []).length && !woke.length, 'a question with an @ in it reaches the lead as it was asked, and calls nobody', r.ok ? r.message : r);
  const red = await run(M.load(GF, anchored(anchored(text(GF), 'const atNo = told || plain ? null :', 'const atNo = told ? null :', 'the refusal'), 'const scan = told || plain ? { mentions: [] } :', 'const scan = told ? { mentions: [] } :', 'the scan'), 'an-at-is-a-name')); ok(!red.ok, 'RED (its words are read for names): the question is refused for an @ that names nobody', red.ok ? red.message : red.code);
});

say('⑩ a restart, a cleared item, another id');
await scene(async () => {
  const x = await hub(), id = (await x.ask(ONE, 'Which?')).item.id; x.u.flush(); await x.u.whenWritten(); await x.tg.persisted(); x.q.stop();
  let up; const y = await hub({ dir: x.dir, clock: { t: x.clock.t + 40 * MIN }, begun: () => new Promise((r) => { up = r; }) }), s = y.s(LEAD), slot = [...y.live].find(([, v]) => v === s)[0]; y.live.delete(slot); await y.go(10 * MIN); const before = y.atLead().length; y.live.set(slot, s); up(); await turn(); await turn(); y.q.sweep(); ok(before === 1 && same(y.atLead(), ['Which?']), 'VibeSpace starts again: the question lies where it lay, and a lead that is not back on the list yet is not gone', { before, now: y.atLead(), open: y.open() });
  ok((await y.acts.answer({ question: id, text: 'That one.' }, y.as(LEAD))).ok && y.u.get(id).resolvedBy === 'lead', '…and is answered as if nothing had been');
  const z = await hub(); z.reply = () => new Promise(() => { }); z.ask(ONE, 'Lost?'); await turn(); z.u.flush(); await z.u.whenWritten(); await z.tg.persisted(); z.q.stop(); const w = await hub({ dir: z.dir, clock: { t: z.clock.t } }); await w.go(2 * MIN); ok(w.sent.length === 1 && w.sent[0].text.includes('Lost?') && !!w.u.snapshot().withLead[0].lies.told, 'it stopped between the filing and the message: the lead is told after the start', w.sent);
  const v = await hub({ dir: scratchDir(`tasks-${++made}`), Q: without(QF, 'if (!it.lies.told && t - it.lies.since > UNTOLD_MS) tell(it.id).catch(() => { });', '', 'told-once-or-never') }); v.u.add(ONE, { text: 'Lost?', by: 'agent', origin: 'agent', via: 'ask', lies: { team: v.T, with: 'lead', lead: LEAD, since: v.clock.t } }); await v.go(2 * MIN); ok(!v.sent.length, 'RED (whether the lead was told is not looked at): it hears nothing of it');
  const c = await hub(), k = (await c.ask(ONE, 'A secret name')).item.id; await c.acts.pass({ question: k, text: 'the name is Harbour' }, c.as(LEAD)); const k2 = (await c.ask(TWO, 'Another')).item.id; await c.acts.answer({ question: k2, text: 'words of an answer' }, c.as(LEAD)); c.u.clearItems([k, k2]); const raw = J([c.u.get(k), c.u.get(k2)]); ok(!/Harbour|words of an answer|secret name/.test(raw), '«Clear content…» takes the lead\'s line and its answer along', raw);
  const m = await hub(); await m.ask(ONE, 'Whose?'); m.u.rekey(LEAD, 'claude:c-lead-2'); m.u.rekey(ONE, 'claude:c-one-2'); const i = m.u.snapshot().withLead[0]; ok(i.sessionKey === 'claude:c-one-2' && i.lies.lead === 'claude:c-lead-2', 'a conversation that goes by another id keeps its place on the question, on either side');
});

say('⑪ the words');
await scene(async () => {
  const CLI = at('data/bin/vibespace-team'), sent = [], run = async (argv, answer) => { const out = []; const code = await CLI.run(argv, { call: async (_, route, body) => { sent.push([route, body]); return { ok: true, data: answer }; }, out: (t) => out.push(t), err: (t) => out.push(t) }); return [code, out.join('\n')]; };
  const a = await run(['answer', 'ut-1a2b3c', 'The new one.'], { ok: true, question: 'ut-1a2b3c', name: 'Prices', woke: true }), p = await run(['pass', 'ut-1a2b3c'], { ok: true, question: 'ut-1a2b3c', name: 'Prices' }), bad = await run(['answer', 'ut-1a2b3c'], {}); ok(a[0] === 0 && /answered ut-1a2b3c: "Prices" was woken/.test(a[1]) && p[0] === 0 && /before the user now/.test(p[1]) && bad[0] === 2 && same(sent, [['/api/agent/team/answer', { question: 'ut-1a2b3c', text: 'The new one.' }], ['/api/agent/team/pass', { question: 'ut-1a2b3c' }]]), 'the two commands send what their door takes, and say what came of it; an answer without words is not sent', { a, p, bad, sent });
  const D = at('src/routes/team-agent.js'); ok(Object.entries({ answer: ['question', 'text', 'no-wake'], pass: ['question', 'text'] }).every(([v, l]) => same(Object.keys(D.TAKES[v]), l)) && D.argsOf('answer', { question: 'x', text: 'y'.repeat(9000) }).ok, 'the door takes them, an answer as long as a message');
  const x = await hub(), id = (await x.ask(ONE, 'Which price list?', { urgency: 'high' })).item.id, own = x.acts.show({}, x.as(LEAD)), hers = x.acts.show({}, x.as(ONE)), others = x.acts.show({}, x.as(TWO)), state = (r) => r.members.find((m) => m.key === ONE).state;
  ok(own.questions.length === 1 && own.questions[0].id === id && own.questions[0].urgent && hers.questions.length === 1 && !others.questions && [own, hers, others].every((r) => state(r) === 'waits for its lead'), '`show`: whoever leads sees the open questions, a member its own, and everybody that this one waits for its lead', { own: own.questions, others: others.questions, state: state(own) });
  ok(/open questions of the members/.test(CLI.showWords(own)) && CLI.showWords(own).includes(`${id} from "Prices", waits for you`) && /what you asked/.test(CLI.showWords(hers)), '…in words'); await x.acts.pass({ question: id }, x.as(LEAD)); ok(state(x.acts.show({}, x.as(LEAD))) === 'waits for the person', 'passed on, it waits for the person');
  const y = await hub(), q = (await y.ask(ONE, 'Which price list?')).item.id, no = await y.acts.archive({ member: ONE }, y.as(LEAD)); ok(no.code === 'asks_open' && no.why.includes(q) && no.why.includes('Which price list?') && no.why.includes(`vibespace-team answer ${q} "..."`), 'a member with an open question is not put away, and the refusal names the question and the command that answers it', no.why);
  const o = { id: 'T-1', title: 'Harbour works', leads: false, lead: { key: LEAD, name: 'The lead' } }, plain = TOLD.told(o), may = TOLD.told({ ...o, may: ['ask'] }), lead = TOLD.told({ ...o, leads: true, lead: null }); ok(/goes to your lead, who answers it or passes it on/.test(plain.text) && !/goes to your lead/.test(may.text) && /Your questions go to the user/.test(may.text) && plain.mark !== may.mark && /vibespace-team answer/.test(lead.text) && !/goes to your lead/.test(TOLD.told({ ...o, lead: null }).text), 'a member is told whom its questions go to, a change of that right is another place, and whoever leads knows the two commands', { plain: plain.text, may: may.text });
});
QS.install(null); for (const end of ends) end();
report();
