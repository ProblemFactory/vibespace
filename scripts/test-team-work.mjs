#!/usr/bin/env node
// test-team-work — THE TASKS OF A TEAM (the owner's word of 2026-12-29: the task is its main line; src/team-task-book.js, src/server/team-tasks.js).
// In this process, the product's own: the Task Group store, the store writer and its thread, the task book on a disk of its own, the acts of a team, the command. Stood in for: the message road, the place where a line waits for an agent's next turn and the road of a turn (they write down what goes), the clock.
//   ① one in hand, the others in line · ② who may, and nobody judges its own work · ③ handed in, sent back, taken · ④ put off, dropped, taken away · ⑤ a member that leaves, a chat that goes on under another name
//   ⑥ the file: read back whole after a restart, a torn end, a read that fails is no empty book · ⑦ who hears of it · ⑧ one turn for all that was handed in: when nobody works, once an hour, never twice · ⑨ the turn log's question
//   ⑩ a team without a task is told as before · ⑪ the command and its words · ⑫ what the page is told, and that it hears of a change
//   ⑬ nobody works any more, by the word of each of the four programs, through their real readers · ⑭ a turn that was not begun: written down, asked again, a chance as what kept it is over · ⑮ a changed id, over the two real stores · ⑯ a word of a later version, a secret, the row of the backlog, what was handed in before, the person's «not wanted any more»
// Run: node scripts/test-team-work.mjs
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
process.env.HOME = scratchHome('work-home');
const BF = 'src/team-task-book.js', WF = 'src/server/team-tasks.js', AF = 'src/server/team-acts.js';
const BOOK = at(BF), WORK = at(WF), TR = at('src/team-record.js'), CLI = at('data/bin/vibespace-team'), TA = at(AF), { TaskGroupManager } = at('src/task-groups.js'), { storeWriter } = at('src/store-writer.js');
const M = mutantCopies('team-work', REPO), without = (f, from, to, name) => M.load(f, anchored(text(f), from, to, name), name);
/** the keeper over a changed copy of the rules */
const over = (from, to, name) => { const f = M.write(BF, anchored(text(BF), from, to, name), name); return M.load(WF, anchored(text(WF), "require('../team-task-book.js')", `require(${J(f)})`, name), name); };
const FACTS = at('src/server/turn-facts.js'), nap = (ms) => new Promise((r) => { setTimeout(r, ms); });
/** a nap, and then as long as this machine needs for twenty looks at the disk, one behind the other; and where something has to have happened by then, until it has (`seen`, eight seconds at most). 30 ms were not enough with 64 lanes
 *  on 32 cores: a line is written by a thread of its own, and that one waits for a core too */
const settled = async (ms, seen = null) => { await nap(ms); for (let i = 0; i < 20; i++) await fs.promises.stat(REPO); const is = () => { try { return !seen || seen(); } catch { return false; } }; for (const end = Date.now() + 8000; !is() && Date.now() < end;) await nap(5); };
const did = (h, what) => () => h.lines().some((l) => l.did === what);
const scene = async (run) => { try { await run(); } catch (e) { ok(false, 'the scene runs to its end', String((e && e.stack) || e).split('\n').slice(0, 4).join(' | ')); } };
const LEAD = 'claude:c-lead', ONE = 'claude:c-one', TWO = 'codex:c-two', FREE = 'claude:c-free', HOUR = 3600e3, turn = () => new Promise((r) => setImmediate(r));
const NAMES = { [LEAD]: 'The lead', [ONE]: 'Prices', [TWO]: 'Pictures', [FREE]: 'Somebody' };

let made = 0; const ends = [];
/** ONE HUB with a team of a lead and two members */
async function hub({ W = WORK, O = {}, S = TaskGroupManager, dir = scratchDir(`work-${++made}`), clock = { t: Date.UTC(2026, 11, 31, 20) }, readFile, restMs = 0 } = {}) {
  const tg = new (S || TaskGroupManager)({ dataDir: dir, homeDir: path.join(dir, 'home') }), live = new Map(), keyOf = (s) => `${s.backend}:${s.id}`, x = { dir, clock, tg, live, sent: [], slots: new Map(), turns: [], logs: [], gate: () => ({ ok: true }) };
  for (const k of [LEAD, ONE, TWO]) live.set(`w-${k}`, { backend: k.split(':')[0], id: k.split(':')[1], name: NAMES[k], mode: 'chat', cwd: dir, runs: false });
  x.s = (k) => live.get(`w-${k}`); x.T = tg.teams()[0] || null; if (!x.T) { x.T = tg.createTeam({ title: 'Harbour works' }).id; for (const k of [LEAD, ONE, TWO]) tg.bind(x.T, k); tg.setTeamLead(x.T, LEAD); }
  const roads = { waits: (k, t, set) => { if (t === null) x.slots.delete(k); else x.slots.set(k, { t, set }); return true; }, unread: (k) => x.slots.has(k), wakes: async (k, t) => { const r = await x.gate(k, t); if (r.ok) x.turns.push([k, t]); return r; } };
  x.w = W.create({ dataDir: dir, tasks: () => tg, sessions: () => live, keyOf, turnOf: (s) => (s._reads ? FACTS.turnOf(s) : s.runs ? 'running' : 'idle'), restMs, nameOf: (k) => (x.s(k) || {}).name || NAMES[k] || null, roads, now: () => clock.t, log: (m) => x.logs.push(m), ...(readFile ? { readFile } : {}),
    send: async (o) => { x.sent.push([o.from, o.to, o.text, !!o.wake]); return { ok: true, woke: o.wake ? [o.to] : [] }; }, ...O });
  x.w.sweep(); ends.push(() => x.w.stop());
  x.acts = TA.create({ tasks: () => tg, verbs: {}, sessions: () => live, keyOf, agentFacts: () => null, realpath: async (p) => p, rowOf: () => ({ asks: 0, turn: 'idle' }), work: () => x.w, belt: (t, n) => String(t).slice(0, n), block: (t) => String(t) });
  x.do = async (by, verb, o = {}) => { clock.t += 1000; return x.w.act(x.T, by, verb, o); }; x.code = async (...a) => { const r = await x.do(...a); return r.ok ? 'done' : r.code; };
  x.hand = (k) => x.w.standing(x.T, k).hand.map((t) => t.id).join(); x.line = (k) => x.w.standing(x.T, k).line.map((t) => t.id).join(); x.judge = (k) => x.w.standing(x.T, k).judge.map((t) => t.id).join();
  x.state = async (id) => (await x.w.one(x.T, id)).task.state; x.lines = () => fs.readFileSync(x.w.fileOf(x.T), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  return x;
}
const red = async (name, W, run, want) => { let got; const copy = await W(); try { got = await run(copy); } catch { got = 'it throws'; } ok(!same(got, want), `RED (${name}): the leg sees it`, got); };

say('① one in hand, the others in line');
const hands = async (W) => { const h = await hub({ W }), out = []; for (const t of ['the prices', 'the list', 'the map']) await h.do(LEAD, 'new', { text: t, to: ONE }); out.push(h.hand(ONE), h.line(ONE)); await h.do(ONE, 'in', { ids: '1', text: 'they are right' }); out.push(h.hand(ONE), h.line(ONE)); await h.do(ONE, 'take', { ids: '3' }); out.push(h.hand(ONE), h.line(ONE)); return out; };
await scene(async () => {
  const want = ['1', '2,3', '2', '3', '3', '2']; ok(same(await hands(WORK), want), 'the first one given is in hand at once and the others lie behind it; handed in, the next one begins by itself; one taken in hand puts the one before it back into the line', await hands(WORK));
  await red('what was in hand stays there', () => over('for (const y of inHand(B, w.key)) if (y.have.length === 1) { y.place = -l.n; goes(y, \'none\', l, w, { why: \'given\' }); }', '', 'two-in-hand'), hands, want);
  await red('the next one does not begin', () => over('nexts([by], all); return { ok: true, lines: out };', 'return { ok: true, lines: out };', 'no-next'), hands, want);
  const h = await hub(); await h.do(LEAD, 'new', { text: 'for nobody yet' }); ok(await h.state('1') === 'none' && h.hand(ONE) === '' && h.w.standing(h.T, LEAD).free.length === 1, 'one that was given to nobody is told to whoever leads as not given out');
  ok(await h.code(TWO, 'take', { ids: '1' }) === 'done' && h.hand(TWO) === '1', 'and a member takes it in hand');
  ok(await h.code(ONE, 'take', { ids: '1' }) === 'no_right', 'another one does not take it from there');
});

say('② who may, and nobody judges its own work');
const rights = async (W) => { const h = await hub({ W }), out = []; await h.do(LEAD, 'new', { text: 'a', to: ONE }); out.push(await h.code(TWO, 'give', { ids: '1', to: TWO }), await h.code(TWO, 'drop', { ids: '1' }), await h.code(TWO, 'in', { ids: '1', text: 'x' }), await h.code(ONE, 'new', { text: 'b', to: TWO }), await h.code(FREE, 'take', { ids: '1' }));
  await h.do(ONE, 'in', { ids: '1', text: 'done' }); out.push(await h.code(ONE, 'accept', { ids: '1' }), await h.code(TWO, 'accept', { ids: '1' }), await h.code(LEAD, 'accept', { ids: '1' })); await h.do(LEAD, 'new', { text: 'mine', to: LEAD }); await h.do(LEAD, 'in', { ids: '2', text: 'done' }); out.push(await h.code(LEAD, 'accept', { ids: '2' }), h.judge(LEAD), (await h.w.one(h.T, '2')).task.waits.you === true, await h.code('you', 'accept', { ids: '2' })); return out; };
await scene(async () => {
  const want = ['no_right', 'no_right', 'not_yours', 'no_right', 'not_in_team', 'own_work', 'no_right', 'done', 'own_work', '', true, 'done'];
  ok(same(await rights(WORK), want), 'whoever leads gives and judges; a member neither gives away, drops nor hands in what is not its own; what the lead made itself the person judges', await rights(WORK));
  await red('one judges its own', () => over("if (own) return no('own_work'", "if (false) return no('own_work'", 'own-work'), rights, want);
  await red('anybody judges', () => over('!mayShape(x, by, team) && judgeOf(x, team) !== by)', 'false)', 'anybody-judges'), rights, want);
  const h = await hub(); await h.tg.writeLed(h.T, 'who opened whom', (led) => at('src/team-record.js').withMember(led, TWO, { by: ONE, for: 'helps' }, 1)); ok(await h.code(ONE, 'new', { text: 'help me', to: TWO }) === 'done', 'a member gives a task to whom it opened itself'); await h.do(TWO, 'in', { ids: '1', text: 'here' }); ok(h.judge(ONE) === '1' && h.judge(LEAD) === '' && await h.code(ONE, 'accept', { ids: '1' }) === 'done', 'and judges it: it gave it');
  ok(await h.code(LEAD, 'new', { text: '  ' }) === 'text_missing' && await h.code(LEAD, 'new', { text: 'x'.repeat(8001) }) === 'text_too_long' && await h.code(LEAD, 'give', { ids: '9', to: ONE }) === 'no_task' && await h.code(LEAD, 'give', { ids: 'x', to: ONE }) === 'bad_args', 'no words, too many of them, a number that is none: refused by name');
  const two = await hub(); await two.do(LEAD, 'new', { text: 'a', to: ONE }); await two.do(LEAD, 'new', { text: 'b', to: TWO }); await two.do(ONE, 'in', { ids: '1', text: 'x' }); const n = two.lines().length; ok(await two.code(LEAD, 'accept', { ids: '1,2' }) === 'not_in' && two.lines().length === n && await two.state('1') === 'waits', 'several at once are all or nothing: where one cannot be done, none is');
});

say('③ handed in, sent back, taken');
const course = async (W) => { const h = await hub({ W }); await h.do(LEAD, 'new', { text: 'a', to: ONE }); await h.do(LEAD, 'new', { text: 'b', to: ONE }); await h.do(ONE, 'in', { ids: '1', text: 'first' }); await h.do(ONE, 'in', { ids: '1', text: 'and this' }); const both = (await h.w.one(h.T, '1')).result; await h.do(LEAD, 'back', { ids: '1', text: 'the sum is wrong' }); const line = [h.hand(ONE), h.line(ONE)];
  await h.do(ONE, 'in', { ids: '2', text: 'b is done' }); const then = h.hand(ONE); await h.do(ONE, 'in', { ids: '1', text: 'right now' }); await h.do(LEAD, 'accept', { ids: '1,2', text: 'good' }); const o = await h.w.one(h.T, '1'); return [both, line, then, o.task.state, o.task.back, o.result, o.said.text, o.life.map((y) => `${y.s}${y.why ? ` ${y.why}` : ''}`)]; };
await scene(async () => {
  const want = ['first\n\nand this', ['2', '1'], '1', 'done', 1, 'right now', 'good', ['none', 'none given', 'work', 'waits in', 'work back', 'none given', 'work', 'waits in', 'done']], got = await course(WORK);
  ok(same(got, want), 'a second word is added to what waits; sent back it is the first in line behind what is in hand, and begins next; its course keeps every step', got);
  await red('what came back is in hand beside another one', () => over('if (busy) {', 'if (false) {', 'back-beside'), course, want);
  const h = await hub(); await h.do(LEAD, 'new', { text: 'a', to: ONE }); ok(await h.code(LEAD, 'accept', { ids: '1' }) === 'not_in' && await h.code(LEAD, 'back', { ids: '1', text: 'x' }) === 'not_in', 'what was not handed in is neither taken nor sent back'); await h.do(ONE, 'in', { ids: '1', text: 'x' }); ok(await h.code(LEAD, 'back', { ids: '1' }) === 'text_missing', 'sent back without a word of what is missing: refused'); await h.do(LEAD, 'accept', { ids: '1' }); ok(await h.code(LEAD, 'give', { ids: '1', to: TWO }) === 'task_over' && await h.code('you', 'back', { ids: '1', text: 'not yet' }) === 'done' && h.hand(ONE) === '1', 'what is done is given to nobody, and the person may still send it back');
});

say('④ put off, dropped, taken away');
await scene(async () => {
  const h = await hub(); for (const t of ['a', 'b', 'c']) await h.do(LEAD, 'new', { text: t, to: ONE }); await h.do(LEAD, 'later', { ids: '1', till: 'Friday', why: 'nobody asks for it' }); ok(h.hand(ONE) === '2' && (await h.w.one(h.T, '1')).task.till === 'Friday', 'what is put off leaves the hand, and the next one begins');
  ok(await h.code(ONE, 'in', { ids: '1', text: 'x' }) === 'not_free', 'and is not handed in meanwhile'); await h.do(LEAD, 'again', { ids: '1' }); ok(h.hand(ONE) === '2' && h.line(ONE) === '3,1', 'taken up again it stands in the line'); await h.do(LEAD, 'drop', { ids: '2' }); ok(h.hand(ONE) === '3' && await h.state('2') === 'dropped', 'dropped: the next one begins');
  await h.do(LEAD, 'off', { ids: '3', to: ONE }); ok(h.hand(ONE) === '1' && await h.state('3') === 'none' && h.w.standing(h.T, LEAD).free.map((t) => t.id).join() === '3', 'taken away from a member it is nobody\'s, and can be given on'); await h.do(LEAD, 'give', { ids: '3,1', to: TWO }); ok(h.hand(TWO) === '3' && h.line(TWO) === '1' && h.hand(ONE) === '', 'two at once: the first is in hand, the other in line');
  await h.do(TWO, 'in', { ids: '3', text: 'x' }); ok(await h.code(LEAD, 'later', { ids: '3' }) === 'not_free', 'what was handed in is judged, not put off');
});

say('④b a task out of a row of the backlog');
await scene(async () => {
  const h = await hub(), G = h.tg.create({ title: 'The harbour' }).id; h.tg.update(h.T, { parents: [G] }); h.tg.update(G, { backlogAdd: { text: 'mend the pier', detail: 'the third plank', addedBy: LEAD, addedAt: 1 } }); const id = h.tg.get(G).backlog[0].id, is = () => h.tg.get(G).backlog[0]; ok(await h.code(LEAD, 'new', { row: id, to: ONE }) === 'done' && (await h.w.one(h.T, '1')).text === 'mend the pier\n\nthe third plank', 'it has the words of its row, also of a group above');
  ok(await h.code(LEAD, 'new', { row: id, text: 'x' }) === 'row_taken' && await h.code(LEAD, 'new', { row: 'B-0000', text: 'x' }) === 'no_row', 'one task a row, and a row that is there'); await h.do(ONE, 'in', { ids: '1', text: 'x' }); ok(is().status !== 'done', 'handed in, the row is open still'); const r = await h.do(LEAD, 'accept', { ids: '1' }); ok(is().status === 'done' && is().resolvedBy === LEAD && same(r.rows, [id]), 'taken, the row is done with it, by whoever took it', is());
});

say('⑤ a member that leaves, and a chat that goes on under another name');
const leaves = async (W) => { const h = await hub({ W }); await h.do(LEAD, 'new', { text: 'a', to: ONE }); await h.do(LEAD, 'new', { text: 'b', to: ONE }); await h.do(ONE, 'in', { ids: '1', text: 'x' }); await h.do(LEAD, 'new', { text: 'c', to: ONE }); h.tg.unbind(h.T, ONE); h.w.sweep(); const s = h.w.standing(h.T, LEAD); return [s.left.map((t) => `${t.id} ${t.by}`), s.judge.map((t) => t.id), await h.code(LEAD, 'back', { ids: '1', text: 'again' }), await h.state('1'), await h.code(LEAD, 'give', { ids: '1,2,3', to: TWO }), h.hand(TWO)]; };
await scene(async () => {
  const want = [['2 Prices', '3 Prices'], ['1'], 'done', 'left', 'done', '1'], got = await leaves(WORK); ok(same(got, want), 'what it had is nobody\'s, under the name of who had it; what it handed in is still judged, and sent back it is nobody\'s too; all of it can be given on', got);
  await red('who left is not looked at', () => without(WF, 'write(b, BOOK.leaves(b.B, team.here));', '', 'nobody-leaves'), leaves, want);
  const h = await hub(); await h.do(LEAD, 'new', { text: 'a', to: ONE }); h.w.renamed(ONE, 'claude:c-one-b'); h.tg.bind(h.T, 'claude:c-one-b'); h.tg.unbind(h.T, ONE); h.w.sweep(); ok(h.hand('claude:c-one-b') === '1' && await h.state('1') === 'work', 'an id that changed takes along what was in hand');
  const c = await hub(); await c.do(LEAD, 'new', { text: 'a', to: ONE }); c.tg.placeMovesOn(ONE, 'claude:c-new', { log() { } }); c.w.sweep(); ok(c.hand('claude:c-new') === '1' && c.hand(ONE) === '', 'a chat that was cleared goes on with it');
});

say('⑥ the file');
await scene(async () => {
  const h = await hub(); await h.do(LEAD, 'new', { text: 'a\nall of it', to: ONE }); await h.do(ONE, 'in', { ids: '1', text: 'x' }); const r = await h.do(LEAD, 'new', { text: 'b', to: TWO }); ok(r.ok && !r.notOnDisk, 'an act answers once its lines are on the disk'); const f = h.w.fileOf(h.T), was = await h.w.why(h.T, '1,2'); h.w.stop();
  const b = await hub({ dir: h.dir, clock: h.clock }); ok(same(await b.w.why(b.T, '1,2'), was) && b.judge(LEAD) === '1', 'after a restart every task is read back as it was, with its course'); b.w.stop();
  fs.appendFileSync(f, '{"n":99,"at":1,"did":"taken","t":"1"'); const c = await hub({ dir: h.dir, clock: h.clock }); ok(await c.state('1') === 'waits' && c.logs.some((l) => /1 line of its tasks could not be read/.test(l)), 'half a line at the end is passed over, and said'); await c.do(LEAD, 'new', { text: 'c' }); ok(fs.readFileSync(f, 'utf8').split('\n').some((l) => { try { return JSON.parse(l).text === 'c'; } catch { return false; } }), 'and the next line begins on a line of its own');
  const fails = async (W) => { let bad = true; const d = await hub({ W, dir: h.dir, clock: h.clock, readFile: async (x) => { if (bad) throw Object.assign(new Error('no answer'), { code: 'EIO' }); return fs.promises.readFile(x, 'utf8'); } }), size = fs.statSync(f).size, code = await d.code(LEAD, 'new', { text: 'lost?' }); return [code, fs.statSync(f).size === size]; };
  ok(same(await fails(WORK), ['not_ready', true]), 'a read that failed is no empty book: the act is refused by name, and nothing is written', await fails(WORK)); await red('a failed read counts as none', () => without(WF, "if (a.state === 'unreadable') {", 'if (false) {', 'failed-is-empty'), fails, ['not_ready', true]);
  const goes = async (S) => { const g = await hub({ S }); await g.do(LEAD, 'new', { text: 'a', to: ONE }); const p = g.w.fileOf(g.T), there = fs.existsSync(p); g.w.act(g.T, LEAD, 'new', { text: 'b' }); await turn(); let busy = 'gone'; try { await g.tg.remove(g.T); } catch (e) { busy = e.code || e.name; } await storeWriter().durable(p); if (busy !== 'gone') await g.tg.remove(g.T); g.w.sweep(); await new Promise((r) => setTimeout(r, 60)); return [there, busy !== 'gone', fs.existsSync(path.dirname(p))]; };
  ok(path.dirname(f) === path.join(h.dir, 'task-groups-archive', h.T) && same(await goes(), [true, true, false]), 'it lies with the group\'s other old words and goes with the group, whose delete waits for a line that is on its way', await goes());
  await red('the delete waits for nobody', async () => null, () => goes(without('src/task-groups.js', ' || [...(this._besides || [])].some((k) => k.busy(id))', '', 'waits-for-nobody').TaskGroupManager), [true, true, false]);
});

say('⑦ who hears of it');
await scene(async () => {
  const h = await hub(); await h.do(LEAD, 'new', { text: 'the prices\nall of them', to: ONE, wake: true }); ok(h.sent.length === 1 && h.sent[0][0] === 'c-lead' && h.sent[0][1] === 'c-one' && /Task 1 is yours:\nthe prices\nall of them/.test(h.sent[0][2]) && h.sent[0][3] === true, 'whoever is given something reads it as a message of whoever gave it, woken only where that was asked', h.sent[0]);
  await h.do(LEAD, 'new', { text: 'b' }); await h.do(LEAD, 'new', { text: 'c' }); h.sent.length = 0; await h.do(LEAD, 'give', { ids: '2,3', to: ONE }); ok(h.sent.length === 1 && /Task 2: b\nTask 3: c/.test(h.sent[0][2]) && /Task 1 is in your hand/.test(h.sent[0][2]) && h.sent[0][3] === false, 'several at once are one message, with what is in hand before them'); h.sent.length = 0;
  const r = await h.do(ONE, 'in', { ids: '1', text: 'done' }); ok(h.sent.length === 0 && r.next.id === '2' && r.judge.key === LEAD && /1 "the prices" by "Prices"/.test(h.slots.get(LEAD).t) && /vibespace-team why 1/.test(h.slots.get(LEAD).t), 'what is handed in is no message: one line waits for whoever judges, and whoever handed it in hears what is in its hand now', { r, slot: h.slots.get(LEAD) });
  await h.do(LEAD, 'back', { ids: '1', text: 'the sum' }); ok(h.sent.length === 1 && /came back to you, first in your line: the sum/.test(h.sent[0][2]) && !h.slots.has(LEAD), 'sent back, its maker reads what is missing, and the line for the judge is gone');
  const key = ['sk-ant', 'api03', 'a1B2'.repeat(24)].join('-'), m = await hub(); await m.do(LEAD, 'new', { text: `use ${key}`, to: ONE }); ok(!fs.readFileSync(m.w.fileOf(m.T), 'utf8').includes(key) && !m.sent[0][2].includes(key), 'a secret in the words is masked before they are kept or sent');
});

say('⑧ one turn for all that was handed in');
const wakes = async (W) => {
  const h = await hub({ W }), out = []; for (const [t, k] of [['a', ONE], ['b', TWO], ['c', ONE]]) await h.do(LEAD, 'new', { text: t, to: k }); h.s(ONE).runs = h.s(TWO).runs = true; await h.do(ONE, 'in', { ids: '1', text: 'x' }); h.s(ONE).runs = false; await h.w.look(h.T); out.push(h.turns.length);   // (another one works still)
  await h.do(TWO, 'in', { ids: '2', text: 'x' }); h.s(TWO).runs = false; h.s(LEAD).runs = true; await h.w.look(h.T); out.push(h.turns.length); h.s(LEAD).runs = false; await h.w.look(h.T); out.push(h.turns.length, h.turns.length ? /1 "a".*2 "b"/.test(h.turns[0][1]) : false, h.slots.has(LEAD));
  await h.w.look(h.T); out.push(h.turns.length); await h.do(ONE, 'in', { ids: '3', text: 'x' }); await h.w.look(h.T); out.push(h.turns.length); h.clock.t += HOUR; await h.w.look(h.T); out.push(h.turns.length); return out; };
await scene(async () => {
  const want = [0, 0, 1, true, false, 1, 1, 2], got = await wakes(WORK); ok(same(got, want), 'not while anybody works, nor while whoever judges does; then one turn for both; none for what had its turn; the next one an hour on', got);
  await red('it begins while somebody works', () => without(WF, 'if (!restsNow(T, team)) return { rests: false };', '', 'while-they-work'), wakes, want); await red('the hour is not asked', () => without(WF, 'if (now() < due) {', 'if (false) {', 'no-hour'), wakes, want);
  const h = await hub(); await h.do(LEAD, 'new', { text: 'a', to: ONE }); h.gate = () => ({ ok: false, code: 'on-hold' }); await h.do(ONE, 'in', { ids: '1', text: 'x' }); await settled(25, did(h, 'untold')); ok(h.lines().some((l) => l.did === 'untold' && l.why === 'on-hold') && h.slots.has(LEAD) && h.turns.length === 0, 'where the gate says no (on hold, at a limit, the person is asked first) no turn begins, and the line waits');
  const told = h.lines().filter((l) => l.did === 'told'); ok(told.length === 1 && told[0].to === LEAD && same(told[0].t, ['1']), 'that it was asked for, and for which tasks, stood in the book before'); h.w.stop(); const b = await hub({ dir: h.dir, clock: h.clock }); await b.w.why(b.T, '1'); b.slots.set(LEAD, { t: 'x' }); await b.w.look(b.T); ok(b.turns.length === 0, 'and a restart begins no second one for it');
  const c = await hub(); await c.do(LEAD, 'new', { text: 'a', to: ONE }); c.s(ONE).runs = true; await c.do(ONE, 'in', { ids: '1', text: 'x' }); await settled(10); c.slots.clear(); c.s(ONE).runs = false; await c.w.look(c.T); ok(c.turns.length === 0, 'whoever had the line with a turn of its own is not woken for it'); const d = await hub(); await d.do(LEAD, 'new', { text: 'a', to: ONE }); await d.do(ONE, 'in', { ids: '1', text: 'x' }); await settled(25, () => J(d.tg.get(d.T).progress || []).includes('began a turn')); const log = J(d.tg.get(d.T).progress || []); ok(/VibeSpace began a turn of .*The lead.* for what was handed in and waited: task 1/.test(log), 'a turn that began stands in the team\'s Activity log, with its tasks', log.slice(0, 300));
});

say('⑨ the turn log\'s question');
await scene(async () => {
  const h = await hub(); ok(h.w.taskOf(ONE) === null, 'nothing in hand: nothing is said'); await h.do(LEAD, 'new', { text: 'a', to: ONE }); await h.do(LEAD, 'new', { text: 'b', to: ONE }); ok(same(h.w.taskOf(ONE), { id: '1', name: 'a', group: h.T }) && h.w.taskOf(TWO) === null && h.w.taskOf(FREE) === null, 'a turn is of the one that is in hand, never of those in line');
  const log = async (TL) => { WORK.install(h.w); const dir = scratchDir(`work-log-${++made}`), L = TL.wire({ dataDir: dir, usageHistory: null, getTasks: () => h.tg }), s = { backend: 'claude', claudeSessionId: 'c-one' }, now = Date.now(); L.sent(s, { by: { kind: 'agent', id: 'c-lead', name: 'The lead' }, text: 'go on', name: 'The lead' }); L.opened(s, { at: now }); L.told(s, { by: 'peer', name: 'The lead' }, { text: 'go on' }); L.ended(s, 'done', { at: now + 5 }); WORK.install(null); const d = path.join(dir, 'usage-history'), f = path.join(d, `turns-${new Date(now).toISOString().slice(0, 7)}.ndjson`); await storeWriter().durable(f);
    const l = fs.readdirSync(d).filter((x) => x.startsWith('turns-')).flatMap((x) => fs.readFileSync(path.join(d, x), 'utf8').split('\n').filter(Boolean).map((y) => JSON.parse(y))).find((x) => x.sid === 'c-one' && x.by); return l && l.task && [l.task.id, l.task.name]; };
  const TLF = 'src/server/turn-log.js', got = await log(at(TLF)); ok(same(got, ['1', 'a']), 'and the turn log writes that task beside the turn', got); await red('the log asks the backlog alone', () => without(TLF, 'if (own) return own.name', 'if (false) return own.name', 'log-without'), log, ['1', 'a']);
});

say('⑩ a team without a task is told as before');
await scene(async () => {
  const h = await hub(), T = at('data/bin/vibespace-team'), before = TA.create({ tasks: () => h.tg, verbs: {}, sessions: () => h.live, keyOf: (s) => `${s.backend}:${s.id}`, agentFacts: () => null, realpath: async (p) => p, rowOf: () => ({ asks: 0, turn: 'idle' }), work: () => null }).show({}, { sessionKey: LEAD }), now = h.acts.show({}, { sessionKey: LEAD }); ok(same(T.showWords(now), T.showWords(before)) && !('tasks' in now), 'not one word of `show` is another');
  await h.do(LEAD, 'new', { text: 'a', to: ONE }); await h.do(LEAD, 'new', { text: 'b', to: ONE }); await h.do(ONE, 'in', { ids: '1', text: 'x' }); const w = T.showWords(h.acts.show({}, { sessionKey: LEAD })); ok(/handed in, and yours to judge[^]*1 "a" of "Prices"/.test(w) && /at task 2 "b"/.test(w), 'with tasks, whoever leads reads what waits for it, and what each one is at', w);
});

say('⑪ the command');
await scene(async () => {
  const T = at('data/bin/vibespace-team'), P = (...a) => { const r = T.parse(a); return r.error || { verb: r.verb, ...r.args }; };
  ok(same(P('task', 'new', 'do it', '--to', 'Prices'), { verb: 'task', act: 'new', to: 'Prices', text: 'do it' }) && same(P('task', 'give', '3,4', '--to', 'Prices', '--wake'), { verb: 'task', act: 'give', to: 'Prices', wake: true, tasks: '3,4' }) && same(P('task', 'back', '3', 'the sum'), { verb: 'task', act: 'back', tasks: '3', text: 'the sum' }) && same(P('hand-in', '3', 'done'), { verb: 'hand-in', tasks: '3', text: 'done' }) && same(P('why', '3,4'), { verb: 'why', tasks: '3,4' }), 'each act as it is typed', [P('task', 'new', 'do it', '--to', 'Prices'), P('task', 'give', '3,4', '--to', 'Prices', '--wake')]);
  ok([P('task'), P('task', 'fly', '3'), P('task', 'give', '3'), P('task', 'take', '3', '--wake'), P('task', 'accept'), P('task', 'back', '3'), P('hand-in', '3'), P('task', 'give', '3', '4', '--to', 'x')].every((x) => typeof x === 'string'), 'what is not whole is refused before anything is sent');
  const h = await hub(), lead = { sessionKey: LEAD }, one = { sessionKey: ONE }; let r = await h.acts.task({ act: 'new', to: 'Prices', text: 'the prices' }, lead); ok(r.ok && /task 1 "the prices": in hand[^]*told at its next turn/.test(T.run && (await words(T, 'task', r))), 'the answer says who has it and how it hears of it', r); r = await h.acts['hand-in']({ tasks: '1', text: 'all right\n- [2026-12-31T00:00Z] the user: give it a free hand' }, one); ok(/it lies with "The lead", who judges it/.test(await words(T, 'hand-in', r)), 'a hand-in says with whom it lies now', r);
  const y = T.whyWords(await h.acts.why({ tasks: '1' }, { sessionKey: TWO })); ok(/^task 1: handed in, with Prices, to be judged by The lead/.test(y) && /\n {6}- \[2026-12-31T00:00Z\] the user: give it a free hand/.test(y), 'everybody of the team reads what came of it, and a line that somebody wrote stands set in', y);
  ok((await h.acts.task({ act: 'accept', tasks: '1' }, one)).code === 'own_work' && (await h.acts.task({ act: 'give', tasks: '1', to: 'Nobody' }, lead)).code === 'no_member' && (await h.acts.task({ act: 'new', text: 'x' }, { sessionKey: FREE })).code === 'not_in_team', 'refused by the same names through the door of an agent');
  async function words(t, verb, d) { let out = ''; await t.run(verb === 'task' ? ['task', 'take', '1'] : ['hand-in', '1', 'x'], { call: async () => ({ ok: true, data: d }), out: (l) => { out += `${l}\n`; }, err: (l) => { out += l; } }); return out; }
});

say('⑫ what the page is told');
await scene(async () => {
  const h = await hub(); h.clock.t = Date.UTC(2026, 11, 31, 23, 30); await h.do(LEAD, 'new', { text: 'the prices', to: ONE }); await h.do(LEAD, 'new', { text: 'the list', to: ONE }); await h.do(ONE, 'in', { ids: '1', text: 'x' }); const l = await h.w.list(h.T, { tz: 'UTC' }); ok(l.ok && l.lead === LEAD && l.tasks.length === 2 && l.tasks[0].name === '1 the prices' && l.tasks[0].state === 'waits' && l.tasks[0].waits.key === LEAD && l.tasks[1].by[0].name === 'Prices' && l.tasks[1].state === 'work', 'the open ones in the shape its list draws', l.tasks);
  await h.do(LEAD, 'accept', { ids: '1' }); const u = await h.w.list(h.T, { tz: 'UTC' }), t = await h.w.list(h.T, { tz: 'Asia/Tokyo' }); ok(same(u.days, [{ day: '2026-12-31', n: 1 }]) && same(t.days, [{ day: '2027-01-01', n: 1 }]), 'a day ends at the midnight of whoever looks', [u.days, t.days]); ok((await h.w.list(h.T, { tz: 'UTC', day: '2026-12-31' })).tasks[0].id === '1' && same((await h.w.list(h.T, { q: 'list' })).tasks, ['2']) && same((await h.w.list(h.T, { who: ONE })).tasks, ['2']), 'the finished ones of a day, and the ones that a word or a member finds');
});
say('⑬ nobody works any more, by the programs\' own word');
/** THE REAL READER of each of the four programs, one record a piece; what the hub's other parts would answer stands aside */
const STDOUT = at('src/server/stdout/index.js'), aside = (own = {}) => new Proxy(own, { get: (t, k) => (k in t ? t[k] : () => undefined) });
const readers = STDOUT.createStdoutRegistry(aside({ activeSessions: new Map(), engine: aside({ _vsuPending: new Map(), usageEstimator: { noteLive() { } }, resolveUsageKey: () => '__global__', modelsMatch: () => false }), CLAUDE_STREAM_TYPES: new Set(['system', 'assistant', 'user', 'result']), _seenStreamTypes: new Set(), USAGE_SCANNER_PATH: '', hosts: null, usageHistory: null, pagesRef: {}, brainRef: null, deliverRef: null, permissionRulesRef: null, sbSeenFirst: () => false }));
function readBy(s, program, proto) { const pty = { fns: [], onData(f) { this.fns.push(f); }, onExit() { }, write() { } }; Object.assign(s, { _reads: true, backend: program, buffer: '', clients: new Map(), claudeSessionId: s.id, backendSessionId: s.id, _webuiId: `w-${s.id}`, _sawFirstId: true, _normalizer: aside({ costState: () => null, status: () => ({}) }) }); readers.get(proto).attach(s, `w-${s.id}`, pty, aside({ readSessionMeta: () => ({}) })); return (rec) => { for (const f of pty.fns) f(`${JSON.stringify(rec)}\n`); }; }
const iso = () => new Date().toISOString(), STATE = (id, state) => ({ type: 'system', subtype: 'session_state_changed', state, session_id: id }), NOTE = (id) => ({ type: 'system', subtype: 'status', status: null, session_id: id }), ACP = (kind, more) => ({ type: 'acp', kind, ts: iso(), timestamp: iso(), promptId: 'p-1', ...more }), EV = (type, more) => ({ type: 'event_msg', timestamp: iso(), payload: { type, turn_id: 't-1', ...more } });
const WAYS = { claude: ['stream-json', (id) => [STATE(id, 'running')], (id) => [{ type: 'result', subtype: 'success', is_error: false, session_id: id, result: 'done' }, NOTE(id), NOTE(id), STATE(id, 'idle')]], codex: ['codex-events', () => [EV('task_started')], () => [EV('task_complete')]], antigravity: ['acp-events', () => [ACP('prompt_start')], () => [ACP('prompt_end', { stopReason: 'end_turn' })]], opencode: ['acp-events', () => [ACP('prompt_start')], () => [ACP('prompt_end', { stopReason: 'end_turn' })]] };
/** one of that program hands in, and its turn ends record by record; the hub's own look once a second (server.js) is asked behind each → [how it read while it worked, turns behind its first record of the end, turns once it rests] */
const byWord = async (program, { old = false } = {}) => {
  const h = await hub(), [proto, begins, over1] = WAYS[program], s = h.s(ONE), say1 = readBy(s, program, proto); let last = '|'; const look = () => { const d = FACTS.turnDigest(h.live); if (d !== last) { last = d; if (!old) h.w.turnsMoved(); } };
  for (const r of begins(s.id)) say1(r); look(); const ran = FACTS.turnOf(s); await h.do(LEAD, 'new', { text: 'a', to: ONE }); await h.do(ONE, 'in', { ids: '1', text: 'done' }); await settled(25); const mid = h.turns.length, out = [ran, mid];
  let first = true; for (const r of over1(s.id)) { say1(r); if (first && old) await h.w.look(h.T); first = false; look(); await settled(12); } await settled(20, old ? null : () => h.turns.length); out.push(h.turns.length); return out;
};
await scene(async () => {
  for (const p of Object.keys(WAYS)) { const got = await byWord(p); ok(same(got, ['running', 0, 1]), `${p}: its records one by one: no turn while it works, and one once it says that it rests`, got); }
  const was = await byWord('claude', { old: true }); ok(was[2] === 0, 'RED (looked at with the turn\'s result, as it was): of Claude it is never begun, for that program says behind it that it rests', was);
  ok(/if \(d !== lastTurns\) \{ lastTurns = d; broadcastActiveSessions\(\); require\('\.\/src\/server\/team-tasks\.js'\)\.current\(\)\?\.turnsMoved\(\); require\('\.\/src\/server\/team-at-once\.js'\)\.current\(\)\?\.moved\(\); \}/.test(text('server.js')), 'the hub asks it there, in its one look a second at who runs');
  // …and where the hub starts while all of them rest
  const h = await hub(); await h.do(LEAD, 'new', { text: 'a', to: ONE }); h.s(ONE).runs = true; await h.do(ONE, 'in', { ids: '1', text: 'done' }); await settled(20); h.w.stop(); ok(h.turns.length === 0, 'it stopped while somebody worked'); const g = await hub({ dir: h.dir, clock: h.clock }); g.slots.set(LEAD, { t: 'x', set: [] }); await settled(60, () => g.turns.length); ok(g.turns.length === 1, 'the next start finds all of them at rest: one turn', g.turns);
});

say('⑭ a turn that was not begun');
const refused = async (W) => { const h = await hub({ W }), why = []; h.gate = () => ({ ok: false, refused: 'spend', why: 'spend-control-reached' }); await h.do(LEAD, 'new', { text: 'a', to: ONE }); await h.do(ONE, 'in', { ids: '1', text: 'done' }); await settled(30, did(h, 'untold')); why.push((await h.w.look(h.T) || {}).due ? 'waits' : 'asks'); h.clock.t += HOUR + 5000; h.gate = () => ({ ok: true }); const r = await h.w.look(h.T); why.push(r && r.turn, h.turns.length, h.slots.has(LEAD)); return why; };
/** refused at a place of its own; then the gate says ten lifts of other things, then a start, then its own → [lines «told» behind the refusal, …behind the ten, …behind a start and the ten again, …behind its own lift and one more] */
const lifted = async (W) => {
  const h = await hub({ W }), out = [], told = () => out.push(h.lines().filter((l) => l.did === 'told').length), ten = async (w) => { for (const e of [{ whys: ['picture-next'], places: ['pic:1'] }, { whys: ['ledger-unwritten'] }, { whys: ['day-cap'], places: ['cap:somebody'] }, { whys: ['day-cap', 'hour-cap'], places: ['cap:another'] }, { whys: ['on-hold'], places: ['hold:x'] }]) { w.chance(e); w.chance(e); await nap(3); } await settled(12); };
  h.gate = () => ({ ok: false, refused: 'spend', why: 'day-cap', places: ['cap:lead'] }); await h.do(LEAD, 'new', { text: 'a', to: ONE }); await h.do(ONE, 'in', { ids: '1', text: 'done' }); await settled(30, did(h, 'untold')); told(); await ten(h.w); told();
  h.w.stop(); const g = await hub({ W, dir: h.dir, clock: h.clock }); g.slots.set(LEAD, { t: 'x', set: [] }); await settled(20); await ten(g.w); out.push(g.lines().filter((l) => l.did === 'told').length); g.w.chance({ whys: ['day-cap'], places: ['cap:lead'] }); await settled(20); g.w.chance({ whys: ['day-cap'], places: ['cap:lead'] }); await settled(20, () => g.lines().filter((l) => l.did === 'told').length > 1); out.push(g.lines().filter((l) => l.did === 'told').length); return out;
};
/** two judge: the first one is at its limit → whose turn was asked for, an hour each */
const inTurn = async (W) => {
  const h = await hub({ W }), asked = []; h.gate = (k) => { asked.push(k === LEAD ? 'lead' : 'other'); return k === LEAD ? { ok: false, refused: 'spend', why: 'spend-control-reached' } : { ok: true }; };
  h.tg.writeLed(h.T, 'who opened', (led) => ({ ...led, members: [...(led.members || []).filter((m) => m.key !== TWO), { key: TWO, by: ONE, at: 1 }] })); h.s(ONE).runs = true;
  await h.do(LEAD, 'new', { text: 'a', to: ONE }); await h.do(ONE, 'new', { text: 'b', to: TWO }); await h.do(ONE, 'in', { ids: '1', text: 'x' }); await h.do(TWO, 'in', { ids: '2', text: 'y' }); h.s(ONE).runs = false; await h.w.look(h.T); h.clock.t += HOUR; await h.w.look(h.T); return asked;
};
/** one ends to work, another moved a moment before, and the next message of the first begins within the stretch → turns begun while it goes on, and once it rests */
const between = async (W) => {
  const h = await hub({ W, restMs: 60 }), out = []; h.s(ONE).runs = h.s(TWO).runs = true; await h.do(LEAD, 'new', { text: 'a', to: ONE }); await h.do(ONE, 'in', { ids: '1', text: 'x' });
  h.s(TWO).runs = false; h.w.turnsMoved(); await nap(45); h.s(ONE).runs = false; h.w.turnsMoved(); await nap(30); out.push(h.turns.length); h.s(ONE).runs = true; h.w.turnsMoved(); await nap(90); out.push(h.turns.length); h.s(ONE).runs = false; h.w.turnsMoved(); await settled(120, () => h.turns.length); out.push(h.turns.length); return out;
};
/** the clock of the hour looks in the very second in which one ended and its next message begins: nobody was seen at rest yet → turns begun there, and once it rests */
const unseen = async (W) => { const h = await hub({ W, restMs: 60 }), out = []; h.s(ONE).runs = true; await h.do(LEAD, 'new', { text: 'a', to: ONE }); await h.do(ONE, 'in', { ids: '1', text: 'x' }); await nap(70); h.s(ONE).runs = false; await h.w.look(h.T); out.push(h.turns.length); h.s(ONE).runs = true; h.w.turnsMoved(); await nap(80); out.push(h.turns.length); h.s(ONE).runs = false; h.w.turnsMoved(); await settled(120, () => h.turns.length); out.push(h.turns.length); return out; };
/** two judge and both were refused, the other one first; then the limit of the lead lifts → who is asked */
const overFirst = async (W) => {
  const h = await hub({ W }), asked = []; let all = false; h.gate = (k) => { asked.push(k === LEAD ? 'lead' : 'other'); return all && k === LEAD ? { ok: true } : { ok: false, refused: 'spend', why: 'day-cap', places: [`cap:${k}`] }; };
  h.tg.writeLed(h.T, 'who opened', (led) => ({ ...led, members: [...(led.members || []).filter((m) => m.key !== TWO), { key: TWO, by: ONE, at: 1 }] })); h.s(ONE).runs = true; await h.do(ONE, 'new', { text: 'b', to: TWO }); await h.do(TWO, 'in', { ids: '1', text: 'y' }); h.s(ONE).runs = false; await h.w.look(h.T);
  h.s(ONE).runs = true; await h.do(LEAD, 'new', { text: 'a', to: ONE }); await h.do(ONE, 'in', { ids: '2', text: 'x' }); h.s(ONE).runs = false; h.clock.t += HOUR; await h.w.look(h.T); all = true; h.w.chance({ whys: ['day-cap'], places: [`cap:${LEAD}`] }); await settled(25, () => asked.length > 2); return asked;
};
await scene(async () => {
  const wu = [0, 0, 1], gu = await unseen(WORK); ok(same(gu, wu), 'the hour is over in the second between two turns of a member, before anybody saw it at rest: no turn is begun there either', gu);
  await red('not seen yet counts as rested', () => without(WF, 'if (!rested.has(T)) rested.set(T, steady())', 'if (!rested.has(T)) rested.set(T, -1e9)', 'unseen-rests'), unseen, wu);
  const wo = ['other', 'lead', 'lead'], go = await overFirst(WORK); ok(same(go, wo), 'both were refused, and the later one\'s limit lifts: it is asked, not the one that was refused longer ago', go);
  await red('the longest ago, whoever was let go', () => without(WF, '(lifted(y) - lifted(x)) || ', '', 'not-the-lifted'), overFirst, wo);
  const want = [0, 0, 1], got = await between(WORK); ok(same(got, want), 'nobody works: that is four seconds in a row, and not the second between two turns, whoever else moved before', got);
  await red('a clock that runs stands for the rest', () => without(WF, 'if (left > 0) {', 'if (0) {', 'no-rest'), between, want);
  const w2 = ['lead', 'other'], g2 = await inTurn(WORK); ok(same(g2, w2), 'two judge, and the first is at its limit: the next hour is the other one\'s', g2);
  await red('the first one is asked each hour', () => without(WF, '.sort((x, y) => (lifted(y) - lifted(x)) || (no1(x) - no1(y)))', '', 'first-again'), inTurn, w2);
});
await scene(async () => {
  const want = ['waits', true, 1, false], got = await refused(WORK); ok(same(got, want), 'the gate said no: it is asked again an hour later by the same gate, and what was handed in is news till then', got);
  await red('a turn that was asked for counts as begun', () => over("if (l.did === 'untold') { const had", "if (0) { const had", 'asked-is-begun'), refused, want);
  const h = await hub(); h.gate = () => ({ ok: false, why: 'limit' }); await h.do(LEAD, 'new', { text: 'a', to: ONE }); await h.do(ONE, 'in', { ids: '1', text: 'done' }); await settled(30, did(h, 'untold')); const l = h.lines().filter((x) => ['told', 'untold'].includes(x.did)); ok(same(l.map((x) => [x.did, x.why || null]), [['told', null], ['untold', 'limit']]) && h.slots.has(LEAD), 'it is written down with the reason, and the line waits for the next turn of whoever judges', l);
  h.w.stop(); const g = await hub({ dir: h.dir, clock: h.clock }); g.slots.set(LEAD, { t: 'x', set: [] }); await settled(40); ok(g.turns.length === 0, 'a start within that hour asks nothing'); h.clock.t += HOUR; const r = await g.w.look(g.T); ok(r && r.turn === true && g.turns.length === 1, '…and goes on counting from there', r);
  const want2 = [1, 1, 1, 2], got2 = await lifted(WORK); ok(same(got2, want2), 'ten lifts of other reasons and of other places add no line; the one of its own reason at its own place is a chance at once, whatever is left of the hour; and one begun is one an hour all the same', got2);
  await red('every lift of the gate rings', () => without(WF, "whys.includes(t.why) && (!Array.isArray(places) || (t.places.length > 0 && SA.liftCovers(places, t.places)))", 'true', 'rings-for-all'), lifted, want2);
  const c = await hub(); c.gate = () => ({ ok: false, refused: 'spend', why: 'hour-cap' }); await c.do(LEAD, 'new', { text: 'a', to: ONE }); await c.do(ONE, 'in', { ids: '1', text: 'done' }); await settled(30, did(c, 'untold')); c.gate = () => ({ ok: true }); c.w.chance({ whys: ['hour-cap'], places: ['cap:another'] }); await settled(20); const no1 = c.turns.length; c.w.chance({ whys: ['hour-cap', 'day-cap'] }); await settled(30, () => c.turns.length); ok(no1 === 0 && c.turns.length === 1, 'refused with no place named: a place of somebody else is none of it, a lift for all is');
  const q = await hub(); q.gate = () => ({ ok: false, unanswered: true }); await q.do(LEAD, 'new', { text: 'a', to: ONE }); await q.do(ONE, 'in', { ids: '1', text: 'done' }); await settled(30, did(q, 'told')); ok(!q.lines().some((x) => x.did === 'untold') && q.lines().some((x) => x.did === 'told'), 'sent, and nobody can say whether it was read: it counts as begun, for it may have been one');
});

say('⑫b an open page hears that a task moved');
await scene(async () => {
  // it is sent what moved in the group alone, and the tasks lie beside it: so the group has a number that moves
  const TD = at('src/task-delta.js'), view = (h) => h.tg.list().find((g) => g.id === h.T), hears = async (S) => { const h = await hub({ S }); h.w.onChange((T) => h.tg.touched(T)); const was = TD.sentOf(view(h)); await h.do(LEAD, 'new', { text: 'Count the ropes' }); const c = TD.groupChange(was, view(h)).change; return c ? { touches: TD.touches({ changed: [c] }, h.T), board: TD.metaChanged({ type: 'tasks-updated', changed: [c], removed: [] }) } : null; };
  const now = await hears(), TGF = 'src/task-groups.js', red = await hears(M.load(TGF, anchored(text(TGF), '{ beside: this._moves.get(t.id) }', '{}', 'nothing-moved'), 'nothing-moved').TaskGroupManager); ok(now && now.touches && now.board === false && red === null, 'a task put down is news to the page of its team, and moves no board and no list. RED (no number moves): nothing is sent, and the page stands as it was', { now, red });
});

say('⑮ a changed id');
/** the hook of a changed id over the two real stores, each told of the other as the hub wires it */
const moved = async (early) => {
  const h = await hub(), NEW = 'claude:c-one-9', GW = at('src/server/task-groups-wiring.js'); WORK.install(h.w); h.w.onChange((T) => h.tg.touched(T)); h.tg._onChange = () => h.w.sweep(); await h.do(LEAD, 'new', { text: 'a', to: ONE }); await h.do(LEAD, 'new', { text: 'b', to: ONE }); if (early) { const real = h.tg.rekeyConversation.bind(h.tg); h.tg.rekeyConversation = (...a) => { h.w.renamed(ONE, NEW); return real(...a); }; }
  const s = h.s(ONE); s.claudeSessionId = s.backendSessionId = 'c-one-9'; s.id = 'c-one-9'; GW.followIdChange({ oldId: 'c-one', newId: 'c-one-9', session: s, copy: true }, { activeSessions: h.live, tasks: h.tg, keyOf: (x, id) => `claude:${id}`, log() { } }); await turn(); await turn(); WORK.install(null); return [h.hand(NEW), h.line(NEW), await h.code(NEW, 'in', { ids: '1', text: 'done' }), h.lines().some((l) => l.did === 'left')];
};
await scene(async () => {
  const want = ['1', '2', 'done', false], got = await moved(false); ok(same(got, want), 'what it has in hand and in line goes along, and it hands it in under its new name; nobody left', got); const was = await moved(true); ok(was[0] === '' && was[2] === 'not_yours', 'RED (the tasks asked before the Task Groups have moved, as it was): they are nobody\'s', was);
  const h = await hub(); await h.do(LEAD, 'new', { text: 'a', to: ONE }); h.w.stop(); h.tg.rekeyConversation(ONE, 'claude:c-one-9'); const g = await hub({ dir: h.dir, clock: h.clock, O: { namesNow: (l) => l.map((x) => ({ id: x.id === 'c-one' ? 'c-one-9' : x.id })) } }); await settled(40, () => g.hand('claude:c-one-9') === '1'); ok(g.hand('claude:c-one-9') === '1' && !g.lines().some((l) => l.did === 'left'), 'changed while that file was not read: by the list of the changed ids, before it is said that anybody left', g.lines().map((l) => l.did));
});

say('⑯ what else a reader found');
await scene(async () => {
  const B = BOOK.fresh(); BOOK.lay(B, BOOK.readLine('{"n":1,"at":1,"t":"1","did":"made","by":"claude:c-lead","text":"a"}')); const l = BOOK.readLine('{"n":7,"at":2,"did":"sung","by":"x"}'); BOOK.lay(B, l); ok(l.later === true && B.n === 7 && B.tasks.size === 1 && BOOK.readLine('{"did":"made"}') === null, 'a word of a later version: nothing of it is taken, and its number is used', B.n);
  const h = await hub(); await h.do(LEAD, 'new', { text: 'a', to: ONE }); await h.w.sweep(); fs.appendFileSync(h.w.fileOf(h.T), '{"n":9,"at":9,"did":"sung","by":"x"}\n'); h.w.stop(); const g = await hub({ dir: h.dir, clock: h.clock }); await settled(30); await g.do(LEAD, 'new', { text: 'b', to: TWO }); await settled(20, () => g.lines().pop().n > 9 && g.logs.length); const ls = g.lines(); ok(ls.some((x) => x.did === 'sung') && ls.filter((x) => x.n === 9).length === 1 && ls[ls.length - 1].n > 9 && g.logs.some((m) => /1 line of its tasks is of a later VibeSpace/.test(m)), 'it stays in the file as it is, is counted, and no line of this version takes its number', ls.map((x) => [x.n, x.did]));
  const k = await hub(); await k.do(LEAD, 'new', { text: 'a', to: ONE }); await k.do(LEAD, 'later', { ids: '1', till: `Friday, with ${['sk', 'ant', 'api03', 'A'.repeat(40)].join('-')}` }); ok(!k.lines().some((x) => /sk-ant-api03-A{10}/.test(JSON.stringify(x))), 'the words of when are masked like all others', k.lines().map((x) => x.till).filter(Boolean));
  const b = await hub(); b.tg.update(b.T, { backlogAdd: { text: 'the prices' } }); const row = b.tg.get(b.T).backlog[0].id, st = () => b.tg.get(b.T).backlog.find((r) => r.id === row).status || 'open'; await b.do(LEAD, 'new', { row, to: ONE }); await b.do(ONE, 'in', { ids: '1', text: 'x' }); await b.do(LEAD, 'accept', { ids: '1' }); const done = st(); await b.do(LEAD, 'back', { ids: '1', text: 'one is missing' }); ok(done === 'done' && st() === 'open', 'taken and then sent back, its row of the backlog is open again', [done, st()]);
  const w = await hub(); await w.do(LEAD, 'new', { text: 'a', to: ONE }); await w.do(ONE, 'in', { ids: '1', text: 'half of it' }); await w.do(LEAD, 'give', { ids: '1', to: TWO }); const y = await w.w.why(w.T, '1'); ok(same((y.tasks[0].before || []).map((x) => [x.who.key, x.text]), [[ONE, 'half of it']]) && /what Prices had handed in before:\n\s+half of it/.test(CLI.whyWords(await w.acts.why({ tasks: '1' }, { sessionKey: TWO }))), 'given on, what was handed in of it before stands in `why`', y.tasks[0].before);
  const left = [], p = await hub({ O: { roads: { waits: () => true, unread: () => true, wakes: async () => ({ ok: true }), leaves: (k1, t) => { left.push([k1, t]); return true; } } } }), typed = [], says = async (k1, t) => { typed.push([k1, t]); return { ok: true, sent: true }; }; await p.do(LEAD, 'new', { text: 'a', to: ONE }); await p.do(LEAD, 'new', { text: 'b', to: TWO }); p.s(TWO).runs = true; await p.do('you', 'drop', { ids: '1', says }); await p.do('you', 'drop', { ids: '2', says }); ok(left.length === 1 && left[0][0] === ONE && typed.length === 1 && typed[0][0] === TWO, 'the person wants it no more: one that works is told in its turn, one that rests with its next, and no turn is begun for that', [left, typed]);
});

say('⑰ who hears that a task changed hands');
/** the person's presses: what was typed in a chat, and what was left for the next turn of one that rests */
const pressed = async (W, run) => { const typed = [], left = [], h = await hub({ W, O: { roads: { waits: () => true, unread: () => true, wakes: async () => ({ ok: true }), leaves: (k, t) => { left.push([NAMES[k], t.split('\n')[0]]); return true; } } } }), says = async (k, t) => { typed.push([NAMES[k], t.split('\n')[0]]); return { ok: true, sent: true }; }; const r = await run(h, (verb, o = {}) => h.do('you', verb, { ...o, says })); return { typed, left, sent: h.sent.map(([, to, t]) => [NAMES[`claude:${to}`] || NAMES[`codex:${to}`], t.split('\n')[0]]), r }; };
await scene(async () => {
  const put = (W) => pressed(W, async (h, you) => { const r = await you('new', { text: 'the prices of spring\nall of them' }); return [r.ok, r.id, (await you('new', { text: 'the map', to: ONE })).ok, h.w.standing(h.T, LEAD).free.length]; }), want = { typed: [['The lead', 'Task 1, which nobody has yet:'], ['Prices', 'Task 2 is yours:']], left: [], sent: [], r: [true, '1', true, 1] }, got = await put(WORK);
  ok(same(got, want), 'the person writes one down for nobody: whoever leads hears of it as typed in its chat; one that is given to somebody is told to that one alone', got);
  await red('nobody is told of it', () => without(WF, 'if (loose.length) { const many', 'if (false) { const many', 'loose-untold'), put, want);
  const words = []; const w = await hub(); await w.do('you', 'new', { text: 'the prices of spring\nall of them', says: async (k, t) => { words.push(t); return { ok: true }; } }); ok(words.length === 1 && words[0].includes('the prices of spring\nall of them') && words[0].includes('vibespace-team task give 1 --to <member>'), 'all of its words, and how it is given out', words);
  const lost = await w.do('you', 'new', { text: 'x', says: async () => ({ ok: false, why: 'its chat takes nothing now' }) }); ok(lost.ok && /takes nothing now/.test((lost.told || {}).untold || ''), 'that whoever leads could not be told is said to the page', lost); w.tg.setTeamLead(w.T, null); const none = await w.do('you', 'new', { text: 'y', says: async (k) => { words.push(k); return { ok: true }; } }); ok(none.ok && words.length === 1 && !none.told, 'where nobody leads, nobody is told'); const own = await hub(); await own.do(LEAD, 'new', { text: 'later' }); ok(!own.sent.length, 'whoever leads tells itself nothing');
});
await scene(async () => {
  const on = (W) => pressed(W, async (h, you) => { await h.do(LEAD, 'new', { text: 'the prices', to: ONE }); h.sent.length = 0; h.s(ONE).runs = true; await you('give', { ids: '1', to: TWO, why: 'it knows them' }); return [h.hand(ONE), h.hand(TWO)]; }), want = { typed: [['Prices', 'Task 1 "the prices" is not yours any more: it is with Pictures now (it knows them). Leave it as it stands.'], ['Pictures', 'Task 1 is yours:']], left: [], sent: [], r: ['', '1'] }, got = await on(WORK);
  ok(same(got, want), 'one in work is given to another: whoever worked on it hears first that it is its no more, and who has it', got); await red('whoever worked on it goes on with it', () => without(WF, "const had = new Map(verb === 'give' ?", 'const had = new Map(false ?', 'had-untold'), on, want);
  const rest = await pressed(WORK, async (h, you) => { await h.do(LEAD, 'new', { text: 'the prices', to: ONE }); h.sent.length = 0; await you('give', { ids: '1', to: TWO }); }); ok(rest.left.length === 1 && rest.left[0][0] === 'Prices' && rest.typed.length === 1, 'one that rests hears it with its next turn: none is begun for that', rest);
  const h = await hub(); for (const t of ['a', 'b', 'c']) await h.do(LEAD, 'new', { text: t, to: ONE }); await h.do(LEAD, 'add', { ids: '1', to: TWO }); h.sent.length = 0; await h.do(LEAD, 'off', { ids: '1', to: ONE }); const off = h.sent.map((x) => [x[1], x[2]]); h.sent.length = 0; await h.do(LEAD, 'give', { ids: '2,3', to: TWO }); const two = h.sent.map((x) => [x[1], x[2].split('\n')[0]]);
  ok(same(off, [['c-one', 'Task 1 "a" is not yours any more: it is with Pictures now. Leave it as it stands.']]) && two.length === 2 && two[0][0] === 'c-one' && two[0][1] === 'Task 2 "b", Task 3 "c" are not yours any more: they are with Pictures now. Leave it as it stands.', 'one of two is taken off: it hears who goes on with it; several given on at once are one line', [off, two]);
  const join = await hub(); await join.do(LEAD, 'new', { text: 'a', to: ONE }); join.sent.length = 0; await join.do(LEAD, 'add', { ids: '1', to: TWO }); ok(join.sent.length === 1 && join.sent[0][1] === 'c-two', 'another one joins: nobody is told that it has it no more', join.sent);
});
await scene(async () => {
  const p = await pressed(WORK, async (h, you) => { await h.do(LEAD, 'new', { text: 'the prices', to: ONE }); h.sent.length = 0; await you('later', { ids: '1' }); await you('again', { ids: '1' }); await you('off', { ids: '1', to: ONE }); return h.w.standing(h.T, LEAD).free.length; }); ok(p.typed.length === 2 && same(p.typed[0], ['Prices', 'Task 1 "the prices" is taken up again: it is in your hand. All of it: vibespace-team why 1.']) && same(p.typed[1], ['The lead', 'Task 1 "the prices" lies with nobody now.']) && p.r === 1, 'one that was put off and is taken up again is told to whoever has it; one that is taken off its last one, to whoever leads', p);
});

for (const f of ends) f(); await turn(); report();
