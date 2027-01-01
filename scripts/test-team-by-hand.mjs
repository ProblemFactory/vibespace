#!/usr/bin/env node
// test-team-by-hand — THE PERSON'S OWN PRESSES ON THE PAGE OF A TEAM (the page that they accepted on 2027-01-01): a new one is opened with its first task, one that is there is put into the team, and who was there and went is listed (src/server/team-acts.js openByYou, takeInByYou; src/team-went.js, src/server/team-went.js).
// In this process, the product's own: the Task Group store with its book of decisions, the rights, the labels, the values, the tasks, the spec of an opening. Stood in for: the create itself, the words typed in a chat, the clock of the programs.
//   ① a new one: where, in which mode, for what · ② its first task · ③ what stands against it · ④ one that is there · ⑤ who went, and where to · ⑥ the lines of the book that say it · ⑦ an opening that a person pressed is no turn nobody typed
// Run: node scripts/test-team-by-hand.mjs
import { scratchDir, scratchHome, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), J = (v) => JSON.stringify(v);
const require = createRequire(import.meta.url), file = (f) => path.join(REPO, f), at = (f) => require(file(f)), text = (f) => fs.readFileSync(file(f), 'utf8');
const { ok, report } = checker(), say = console.log.bind(console), same = (a, b) => J(a) === J(b);
process.env.HOME = scratchHome('by-hand-home');
const AF = 'src/server/team-acts.js', PF = 'src/team-went.js', WF = 'src/server/trail-worker.js', OF = 'src/server/conversation-ops.js';
const TR = at('src/team-record.js'), TA = at(AF), WORK = at('src/server/team-tasks.js'), WENT = at('src/server/team-went.js'), W1 = at(PF), WK = at(WF), WHO = at('src/server/who-acts.js'), TRAIL = at('src/server/trail.js'), TT = at('src/trail-team.js'), { TaskGroupManager } = at('src/task-groups.js');
const M = mutantCopies('team-by-hand', REPO), without = (f, from, to, name) => M.load(f, anchored(text(f), from, to, name), name);
const scene = async (run) => { try { await run(); } catch (e) { ok(false, 'the scene runs to its end', String((e && e.stack) || e).split('\n').slice(0, 4).join(' | ')); } };
const red = async (name, make, run, want) => { let got; const copy = await make(); try { got = await run(copy); } catch (e) { got = `it throws: ${e && e.message}`; } ok(!same(got, want) && !/^it throws: ANCHOR/.test(got), `RED (${name}): the leg sees it`, got); };
const K = (n) => `claude:c-${n}`, LEAD = K('lead'), A = K('ada'), B = K('bea'), OUT = K('out'), NAMES = { [LEAD]: 'The lead', [A]: 'Ada', [B]: 'Bea', [OUT]: 'Old hand' }, YOU1 = (fn) => WHO.as(WHO.ofFrontend({ id: 'desk', name: 'My desk' }), fn, 'a suite'), BY = (k, fn) => WHO.as(WHO.again({ kind: 'agent', id: k.slice(7), name: NAMES[k] }), fn, 'a suite');

let made = 0; const ends = [];
/** ONE HUB: a team of a lead and two, and one outside it. `O`: a changed copy of the acts */
async function hub({ O = TA, idless = false } = {}) {
  const dir = scratchDir(`by-hand-${++made}`), tg = new TaskGroupManager({ dataDir: dir, homeDir: path.join(dir, 'home') }), live = new Map(), keyOf = (s) => (s.id ? `${s.backend}:${s.id}` : null), x = { dir, tg, live, opened: [], typed: [], pressed: [], clock: 1000 };
  for (const k of Object.keys(NAMES)) live.set(`w-${k}`, { backend: 'claude', id: k.slice(7), name: NAMES[k], mode: 'chat', cwd: `/work/${NAMES[k].toLowerCase().replace(/\W/g, '-')}`, _permissionMode: 'auto', _pickedModel: 'opus', _modelOrigin: 'chosen' }); const T = x.T = tg.createTeam({ title: 'Harbour works' }).id; for (const k of [LEAD, A, B]) tg.bind(T, k); tg.setTeamLead(T, LEAD);
  const verbs = { 'conversations.open': async (spec, ctx) => { const key = `claude:c-new${x.opened.length}`; x.opened.push([spec, ctx]); if (!idless) tg.bind(T, key, { says: { ...ctx.says, by: ctx.caller.sessionKey } }); if (ctx.over) ctx.over(); return { ok: true, sessionId: `w-${key}`, sessionKey: idless ? null : key, pending: idless }; } };
  x.w = WORK.create({ dataDir: dir, tasks: () => tg, sessions: () => live, keyOf, nameOf: (k) => NAMES[k] || 'Newcomer', send: async () => ({ ok: true, woke: [] }), log() { } }); x.w.sweep(); await new Promise((r) => setImmediate(r));
  x.a = O.create({ press: async (f) => { x.pressed.push(f); const s = live.get(f.sessionId); if (s && f.type === 'set-permission-mode') s._permissionMode = f.mode; return { ok: true }; }, tasks: () => tg, verbs, sessions: () => live, keyOf, programs: () => ['claude', 'codex'], modelOf: (s) => s._pickedModel, agentFacts: (p) => ({ chat: true, model: 'opus', rows: [{ id: 'opus' }, { id: 'sonnet' }], accountId: null, accountType: async () => 'subscription', takesOf: () => ['low', 'medium', 'high'], fixedOf: () => null }), realpath: async (p) => p, rowOf: () => ({ asks: 0, turn: 'idle' }), work: () => x.w, belt: (t, n) => String(t).slice(0, n), block: (t) => String(t), when: (ms) => String(ms), zoneMin: () => 0 });
  tg.onCameIn((T1, keys, how) => x.a.cameIn(T1, keys, how)); x.went = WENT.create({ tasks: () => tg, book: () => TRAIL.of(dir), nameOf: (k) => NAMES[k] || null, work: () => x.w });
  x.says = async (key, t) => { x.typed.push([key, t]); return { ok: true, sent: [key] }; }; x.open = (o) => YOU1(() => x.a.openByYou(T, o, { by: 'human:local', says: x.says })); x.takein = (o) => YOU1(() => x.a.takeInByYou(T, o)); x.led = () => tg.ledOf(T); x.id = (n) => (x.led().labels.find((l) => l.name === n) || {}).id; x.row = (k) => x.led().members.find((m) => m.key === k) || {};
  x.label = (by, act, o) => BY(by, () => x.a.label({ act, ...o }, { sessionKey: by })); x.move = (by, members, to) => BY(by, () => x.a.move({ members, to }, { sessionKey: by })); ends.push(() => x.w.stop()); return x;
}

say('① a new one, where it stands and what it may');
await scene(async () => {
  const h = await hub(); await h.label(LEAD, 'new', { name: 'Web' }); await h.move(LEAD, ['Ada'], 'Web'); await h.label(LEAD, 'lead', { label: 'Web', lead: 'Ada' }); await h.a.set({ label: 'Web', models: 'sonnet', mode: 'acceptEdits' }, { sessionKey: LEAD });
  const r = await h.open({ label: h.id('Web'), text: 'The price list is on the page\nIt lies in prices.md' }), [spec, ctx] = h.opened[0]; ok(r.ok && r.key === 'claude:c-new0' && r.name === 'The price list is on the page' && r.label === 'Web' && !('name' in spec) && spec.cwd === '/work/ada' && spec.backend === 'claude' && spec.model === 'sonnet' && spec.permission === 'acceptEdits' && ctx.press === 'human:local' && ctx.says.lid === h.id('Web') && ctx.says.for === 'The price list is on the page', 'under the label: in the folder of whoever leads there, on its model and in its mode, for the first line of what was said; no name is given to it', { r, spec });
  ok(h.row('claude:c-new0').by === null && !(h.led().values || []).some((v) => v.at === 'claude:c-new0'), 'nobody of the team opened it, and the model that its label gave it is no pick of the person\'s', h.row('claude:c-new0')); await h.open({ text: 'the quay is swept' }); ok(h.opened[1][0].cwd === '/work/the-lead' && h.opened[1][0].permission === 'auto' && !h.row('claude:c-new1').lid, 'under none: as whoever leads the team would open it');
  const g = await hub(); g.tg.setTeamLead(g.T, null); await g.open({ text: 'x' }); ok(g.opened.length === 1 && !('permission' in g.opened[0][0]) && g.opened[0][0].cwd === '/work/the-lead', 'nobody leads: in the mode that the settings give, in the folder of one that works there', g.opened[0] && g.opened[0][0]); g.tg.writeLed(g.T, 'x', (led) => TR.withLimits(led, { alone: 'ask' })); await g.open({ text: 'y' }); ok(g.opened[1][0].permission === 'default', 'and where each of them asks before each step, so does this one', g.opened[1] && g.opened[1][0]);
});

say('② its first task');
const first = async (O) => { const h = await hub({ O }); await h.open({ text: 'sweep the quay' }); const t = (await h.w.one(h.T, '1')); return [h.typed.map(([k, w]) => [k, /^Task 1 is yours:\nsweep the quay/.test(w)]), t.ok && t.task.by.map((b) => b.key), t.ok && t.life[0].who.you === true]; };
await scene(async () => {
  const want = [[['claude:c-new0', true]], ['claude:c-new0'], true], got = await first(TA); ok(same(got, want), 'these words are its first task, made by the person, and reach it as typed in its chat', got); await red('they are for nobody', () => without(AF, '...(key ? { to: key } : { lid, why:', '...({ lid, why:', 'for-nobody'), first, want);
  const h = await hub({ idless: true }); await h.label(LEAD, 'new', { name: 'Web' }); const r = await h.open({ label: h.id('Web'), text: 'sweep' }); ok(r.ok && r.taskWaits === true && r.key === 'webui:w-claude:c-new0' && h.typed.length === 1 && h.typed[0][0] === LEAD && /it is for "sweep", which the user opened just now/.test(h.typed[0][1]) && (await h.w.one(h.T, r.task)).ok, 'one that has no id yet: the task lies with the label, is said to wait, and whoever leads hears for whom it is', [r, h.typed]);
});

say('③ what stands against it');
await scene(async () => {
  const h = await hub(), c = async (o) => (await h.open(o)).code; ok(await c({ text: '  \n' }) === 'text_missing' && await c({ label: 'l-none', text: 'x' }) === 'no_label' && !h.opened.length, 'nothing to do, a label that is not there: nothing is opened'); h.tg.writeLed(h.T, 'x', (led) => TR.withLimits(led, { most: 2 })); const full = await h.open({ text: 'x' }); ok(full.code === 'team_full' && /vibespace:\/\/team\//.test(full.door || '') && !h.opened.length && !(await h.w.list(h.T)).tasks.length, 'the person\'s own limits of the team hold for it too, with the address of the setting; and no task stands for one that was not opened', full);
  const long = async (O) => { const y = await hub({ O }), r = await y.open({ text: 'x'.repeat(8001) }); return [r.code || 'opened', y.opened.length]; }, want = ['text_too_long', 0], got = await long(TA); ok(same(got, want), 'words that no task holds are refused before a chat is opened for them: the person still has them in the page', got); await red('the chat stands, and its task nowhere', () => without(AF, 'if (!fits.ok) return fits;', '', 'opens-first'), long, want);
  const m = await hub(); for (let i = 0; i < 500; i++) await m.w.act(m.T, 'you', 'new', { text: `t${i}` }); const many = await m.open({ text: 'one more' }); ok(many.code === 'too_many' && !m.opened.length, 'so where the team has as many open tasks as there may be', many);
});

say('④ one that is there');
await scene(async () => {
  const h = await hub(); await h.label(LEAD, 'new', { name: 'Web' }); const r = await h.takein({ member: OUT, label: h.id('Web') }); ok(r.ok && r.key === OUT && r.name === 'Old hand' && r.label === 'Web' && h.tg.get(h.T).sessions.includes(OUT) && h.row(OUT).lid === h.id('Web'), 'it is in the team, under that label', r); ok((h.led().values || []).some((v) => v.at === OUT && v.k === 'model' && v.by === null && v.v === 'opus'), 'and what the person had picked for it stands');
  const c = async (o) => (await h.takein(o)).code; h.tg.createTeam({ title: 'Other' }); ok(await c({ member: OUT }) === 'in_it_already' && await c({ member: '' }) === 'bad_args' && await c({ member: K('x'), label: 'l-none' }) === 'no_label', 'twice, nobody, a label that is not there'); h.tg.writeLed(h.T, 'x', (led) => TR.withLimits(led, { most: 3 })); ok(await c({ member: K('y') }) === 'team_full', 'the number the person set holds');
  const mode = async (O) => { const y = await hub({ O }); y.live.get(`w-${LEAD}`)._permissionMode = 'default'; await y.a.tighten(y.T); y.pressed.length = 0; const was = y.live.get(`w-${OUT}`)._permissionMode; await y.takein({ member: OUT }); await new Promise((r) => { setTimeout(r, 20); }); return [was, y.pressed.filter((f) => f.type === 'set-permission-mode').map((f) => [f.sessionId, f.mode]), y.live.get(`w-${OUT}`)._permissionMode]; }, want = ['auto', [[`w-${OUT}`, 'default']], 'default'], got = await mode(TA);
  ok(same(got, want), 'one that did more by itself than its new lead may is put under that at once', got); await red('it goes on so until the list of the sessions changes', () => without(AF, 'setImmediate(() => { tighten(T).catch(', 'setImmediate(() => { (async () => { })().catch(', 'late-mode'), mode, want);
});

say('⑤ who went, and where to');
const wentOf = async (x, q = {}) => { await x.tg.persisted(); const r = await x.went.ended(x.T, q); return r.ok ? r.ended.map((e) => [e.name, e.to ? e.to.name || 'none' : 'out', e.endedBy === 'you' ? 'you' : NAMES[e.endedBy] || e.endedBy]) : r.code; };
await scene(async () => {
  const h = await hub(); await h.label(LEAD, 'new', { name: 'Web' }); await h.label(LEAD, 'new', { name: 'Print' }); const web = h.id('Web'); await h.move(LEAD, ['Ada', 'Bea'], 'Web'); await BY(LEAD, () => h.w.act(h.T, LEAD, 'new', { text: 'the quay is swept', to: B }));
  await h.move(LEAD, ['Ada'], 'Print'); await YOU1(async () => { h.tg.unbind(h.T, B); }); ok(same(await wentOf(h, { label: web }), [['Bea', 'out', 'you'], ['Ada', 'Print', 'The lead']]), 'under a label: one went to another, one out of the team; each with who did it, the newest first', await wentOf(h, { label: web }));
  const [one] = (await h.went.ended(h.T, { label: web })).ended; ok(one.key === B && one.lid === web && one.label === 'Web' && one.at > 0 && one.ended >= one.at && one.task === '1' && one.what === 'the quay is swept' && Number.isSafeInteger(one.n), 'a row says since when it stood there, what it did last, and the line of the book', one); ok(same(await wentOf(h), [['Bea', 'out', 'you']]) && same(await wentOf(h, { member: A }), []) && same(await wentOf(h, { member: B }), [['Bea', 'out', 'you']]), 'of the whole team: who left it, and no move inside; or one alone');
  await YOU1(async () => { h.tg.bind(h.T, B); }); await h.move(LEAD, ['Ada'], 'Web'); ok(same(await wentOf(h, { label: web }), []) && same(await wentOf(h), []), 'whoever is back is no row any more', [await wentOf(h, { label: web }), await wentOf(h)]); ok(await wentOf(h, { label: 'l-none' }) === 'no_label' && (await h.went.ended('T-none')).code === 'no_team', 'a label, or a team, that is not there');
});

say('⑥ the lines that say it');
await scene(async () => {
  const L = (n, k, from, to) => ({ k: `${k}`, line: { n, at: n * 10, by: { kind: 'person' } }, set: { from, to } }), U = (c) => `under|T|${c}`, I = (c) => `in|T|${c}`, of = (X, lines, now = {}, label = 'l-a') => X.wentFrom({ lines, now: new Map(Object.entries(now)), label }).map((r) => [r.cid, r.to && r.to.lid, r.from, r.n]);
  const all = [L(1, U('a'), null, 'l-a'), L(2, U('a'), 'l-a', 'l-b'), L(3, U('a'), 'l-b', 'l-a'), L(4, U('a'), 'l-a', null), L(5, U('b'), 'l-a', 'l-b'), L(6, U('c'), null, 'l-a'), L(7, I('c'), true, null), L(7, U('c'), 'l-a', null), L(8, U('d'), null, 'l-a'), L(9, U('e'), 'l-b', 'l-c')], now = { a: null, b: 'l-b', d: 'l-a', e: 'l-c' }, want = [['c', null, 60, 7], ['b', 'l-b', 0, 5], ['a', null, 30, 4]];
  ok(same(of(W1, all, now), want) && same(W1.wentFrom({ lines: all, now: new Map(Object.entries(now)), label: 'l-a' }).map((r) => r.to === null), [true, false, false]), 'more than once: the last time; a label that falls with the going out is no move; where the lines begin later it is not known since when; who stands there, or never did, is no row', of(W1, all, now)); await red('whoever stands there is listed', () => without(PF, 'if (now.has(cid) && (label === null || now.get(cid) === label)) continue; l.sort', 'l.sort', 'who-stands-there'), (X) => of(X, [L(1, U('a'), 'l-a', 'l-b')], { a: 'l-a' }), []);
  const dir = scratchDir('by-hand-book'), f = path.join(dir, 'trail.jsonl'), row = (n, sets, more = {}) => J({ n, at: n * 10, act: 'group', by: { kind: 'person' }, sets, ...more }); fs.writeFileSync(f, `${[row(1, [{ k: I('a'), from: null, to: true }]), row(2, [{ k: I('a'), from: true, to: null }, { k: 'in|U|a', from: null, to: true }], { why: 'done' }), row(3, [{ k: U('b'), from: null, to: 'l-a' }]), J({ n: 4, at: 40, act: 'renamed', by: { kind: 'hub', id: 'id-change' }, sets: [{ from: 'b', to: 'b2' }] })].join('\n')}\n`);
  const ask = (X, p) => X.runOp('since', { path: f, heads: [TT.headOf('in', 'T'), TT.headOf('under', 'T')], ...p }).lines.map((x) => [x.k, x.line.n, x.line.why || '']); const want2 = [[U('b2'), 3, ''], [I('a'), 2, 'done'], [I('a'), 1, '']]; ok(same(ask(WK, {}), want2) && same(ask(WK, { since: 20 }), want2.slice(0, 2)) && same(ask(WK, { only: 'b2' }), want2.slice(0, 1)) && same(ask(WK, { only: 'zz' }), []), 'the book gives every line of these keys, from an hour on, of one alone, under the name it has now, and none of another team', ask(WK, {})); await red('the hour is not asked', () => without(WF, 'if (l.at < since) continue; const set', 'const set', 'every-hour'), (X) => ask(X, { since: 20 }), want2.slice(0, 2));
});

say('⑦ a person pressed: no turn that nobody typed');
await scene(async () => {
  const P = at('src/server/open-by-press.js'), asked = [], tables = at(OF).specTables ? at(OF).specTables() : null, lend = { createHeadless: async (...a) => { asked.push(a); return { ok: true, sessionId: 'w-1' }; }, tables: tables || { byBackend: {} }, ready: () => true }, spec = { cwd: '/work', backend: 'claude', mode: 'chat' };
  const no = await P.open(lend, spec, 'agent:claude:c-lead'), none = await P.open(lend, spec, null); ok(no.code === 'bad_by' && none.code === 'bad_by' && !asked.length, 'only by a person, whom it names', [no, none]);
  const o = text(OF), R = text('src/routes/teams.js'), A = text(AF); ok(/const r = press \? await O\(\)\.openPressed\(spec, press, \{ birthBy, modeNamed, pick, judgedOn \}\) : await O\(\)\.openConversation\(/.test(o) && (A.match(/press: you\.by/g) || []).length === 1 && !/unattended/.test(text('src/server/open-by-press.js')), 'a press takes its own road, an agent\'s opening the one that asks the gate of spending');
  ok(/app\.post\('\/api\/teams\/:id\/open', person\(/.test(R) && /app\.post\('\/api\/teams\/:id\/takein', person\(/.test(R) && !/openByYou|takeInByYou/.test(text('src/routes/team-agent.js')), 'both stand behind the person\'s own page, and no agent\'s door leads to them');
});
for (const f of ends) f(); report();
