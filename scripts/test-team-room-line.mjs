#!/usr/bin/env node
// test-team-room-line — A TEAM'S LEAD HEARS ONCE THAT ROOM TURNS TIGHT (piece 4 of spending; PURE src/spend-room-line.js, ORCH src/server/team-room-watch.js). What `room` answers is made up here, in the form that src/server/team-acts.js
// gives it (test-spend-room-read judges the figures); the Task Groups, the delivery ladder and the gate are the real ones (scripts/lib/urgent-packets-world.mjs), and so is each file they write. No agent program, no maker, no timer.
//   ① what is news: up a step, once; what is not known changes nothing; a new week begins at the bottom; «room again» only where it was said that there is none · ② the words
//   ③ when it is looked: at the end of a member's turn, not oftener than its time; once for good, over a start of the hub; another lead hears it anew
//   ④ the road: the line waits for the lead's next turn, a newer one in its place; a turn is begun only where somebody has to be stopped, once in six hours, through the gate; what the gate refuses waits like any other
// FAST, in process. Run: node scripts/test-team-room-line.mjs
import './scratch.mjs';
import { MIN, HOUR, C, ok, part, done, copyOf, hub, clock, sleep } from './lib/urgent-packets-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), LF = 'src/spend-room-line.js', WF = 'src/server/team-room-watch.js', LINE = require('../src/spend-room-line.js'), RW = require('../src/server/team-room-watch.js'), TR = require('../src/team-record.js'), { TaskGroupManager } = require('../src/task-groups.js');
const J = JSON.stringify, same = (a, b) => J(a) === J(b), DAY = 24 * HOUR, hush = async (f) => { const l = console.log, w = console.warn; console.log = console.warn = () => { }; try { return await f(); } finally { console.log = l; console.warn = w; } };

// ── an answer of `room`, as a lead reads it ──
const T0 = clock(6, 9), said = (ms) => ({ at: new Date(ms).toISOString(), said: `<+${Math.round((ms - T0) / HOUR)} h>` });
const PEOPLE = { you: { you: true, name: 'Release' }, prices: { name: 'Prices' }, web: { name: 'Web page' }, held: { name: 'Pictures', held: true }, off: { name: 'Maps', stopped: true } };
const row = (state, o = {}) => ({ id: o.id || 'sub-main', name: o.name === undefined ? 'Main' : o.name, ...(o.more || {}), state, ...(o.until ? { until: said(o.until) } : {}), members: (o.on || ['you', 'prices', 'web']).map((k) => PEOPLE[k]), ...(o.stuck ? { stuck: o.stuck.map(([model, until, on]) => ({ model, ...(until ? { until: said(until) } : {}), on })) } : {}),
  weeks: o.left === undefined ? [] : [{ left: o.left, new: said(o.week || T0 + 50 * HOUR), read: new Date((o.at || C.t) - 12 * MIN).toISOString(), known: true, tight: state === 'tight', used: 24, whole: 30, lasts: 18 }], ...(o.by ? { by: o.by.map(([k, n]) => ({ ...PEOPLE[k], n })), elsewhere: 4 } : {}) });
const answer = (...rows) => ({ ok: true, at: new Date(C.t).toISOString(), decides: { you: true }, rows });
/** one after the other through the pure half → for each: what was news */
const goes = (L, answers) => { let was = {}; return answers.map((a) => { const r = L.changes(was, typeof a === 'function' ? a() : a); was = r.next; return r.news.map((n) => `${n.step}${n.model ? ` ${n.model.model}` : ''}`).join('+') || '-'; }).join(' '); };

await part('① what is news', async () => {
  C.t = T0; const tight = (left, o) => answer(row('tight', { left, ...o })), wide = answer(row('wide', { left: 80 })), W2 = { week: T0 + 200 * HOUR };
  const SCENES = {
    'it turns tight, and stays so': [[wide, tight(50), tight(48), tight(30)], '- tight - -'],
    'under 15 points, then nothing left': [[tight(50), tight(14), tight(9), answer(row('gone', { left: 0, until: T0 + 50 * HOUR })), answer(row('gone', { left: 0, until: T0 + 50 * HOUR }))], 'tight low - gone -'],
    'at once at the last step': [[answer(row('paid', { left: 0, until: T0 + 50 * HOUR }))], 'paid'],
    'billed by use, and that is switched off': [[answer(row('paid', { left: 0, until: T0 + 50 * HOUR })), answer(row('gone', { left: 0, until: T0 + 50 * HOUR })), answer(row('gone', { left: 0, until: T0 + 50 * HOUR }))], 'paid gone -'],
    'it ends, and turns tight once more': [[tight(50), wide, tight(40)], 'tight - tight'],
    'what nobody can tell now, and a limit of some hours, change nothing': [[tight(50), answer(row('unknown', { left: 45 })), answer(row('limit', { until: T0 + 2 * HOUR })), tight(44)], 'tight - - -'],
    'a new week begins at the bottom': [[tight(14), tight(60, W2), tight(12, W2)], 'low tight low'],
    'it serves again': [[answer(row('gone', { left: 0, until: T0 + 50 * HOUR })), wide, wide], 'gone none -'],
    'it was tight alone: that it is so no more is in the answer to «room»': [[tight(50), wide], 'tight -'],
    'a model\'s own week is gone, the account serves the others': [[answer(row('wide', { left: 80, stuck: [['Fable', T0 + 60 * HOUR, ['Prices']]] })), answer(row('wide', { left: 79, stuck: [['Fable', T0 + 60 * HOUR, ['Prices']]] })), wide], 'gone Fable - none Fable'],
    '…for some hours only': [[answer(row('wide', { left: 80, stuck: [['Fable', T0 + 2 * HOUR, ['Prices']]] }))], '-'],
    'nobody runs on it for a while': [[tight(50), answer(), tight(48)], 'tight - -'],
    'two of them at once': [[answer(row('tight', { left: 50 }), row('gone', { id: 'sub-two', name: 'Second', until: T0 + 90 * HOUR }))], 'tight+gone'],
    'an account billed by use, and one that is not the lead\'s to read': [[answer(row('by_use', { id: 'key-1' }), { yours: true, serves: false })], '-'],
  };
  const got = Object.fromEntries(Object.entries(SCENES).map(([k, [a]]) => [k, goes(LINE, a)])), want = Object.fromEntries(Object.entries(SCENES).map(([k, [, w]]) => [k, w]));
  ok(same(got, want), 'up a step is said once, down is not; a new week and an end begin anew; what is not known stays where it was', Object.fromEntries(Object.entries(got).filter(([k, v]) => v !== want[k])));
  const kept = LINE.changes({}, tight(50)).next, still = LINE.changes(kept, tight(49)); C.t = T0 + 9 * DAY; const gone = LINE.changes(kept, answer()); C.t = T0; ok(still.next === kept && same(gone.next, {}), 'where nothing moved the record is the very same, so nothing is written; what nobody runs on any more is forgotten after its week', [still.next, gone.next]);
  const RED = { 'each look is news': [['&& STEPS[s.step] <= STEPS[h.step] && !(', '&& false && !('], 'it turns tight, and stays so', '- tight tight tight'], 'a new week is no other one': [['if (h && !anew && ', 'if (h && '], 'a new week begins at the bottom', 'low - -'], 'what is not known ends it': [["x.state === 'wide' ? 'none' : null; if (step)", "'none'; if (step)"], 'what nobody can tell now, and a limit of some hours, change nothing', 'tight - - tight'] };
  for (const [why, [edit, scene, reads]] of Object.entries(RED)) { const r = goes(copyOf(LF, [edit], why), SCENES[scene][0]); ok(r === reads, `RED CONTROL (${why})`, r); }
});

await part('② the words', async () => {
  C.t = T0; const by = [['prices', 9], ['web', 6.4], ['you', 2]], text = (a, was = {}) => { const { news } = LINE.changes(was, a); return LINE.lineOf(news, a); }, one = (a, was) => text(a, was).split('\n'), HOLD = 'Putting somebody on hold frees room at once and loses nothing: vibespace-team hold <member> --why "…". Who uses what: vibespace-team room.', SEE = 'Who uses what: vibespace-team room.';
  const got = [one(answer(row('tight', { left: 50, by }))), one(answer(row('tight', { left: 12, by }))), one(answer(row('gone', { left: 0, until: T0 + 50 * HOUR, on: ['you', 'prices', 'held', 'off'] }))), one(answer(row('paid', { left: 0, until: T0 + 50 * HOUR }))), one(answer(row('wide', { left: 80, stuck: [['Fable', T0 + 60 * HOUR, ['Prices']]] }))),
    one(answer(row('wide', { left: 90 })), { 'sub-main': { step: 'gone', reset: T0, at: T0 - DAY } }), one(answer(row('gone', { name: '', more: { program: 'Claude Code', plan: 'max' }, on: ['held'] })))];
  const want = [['Room is tight: "Main" has 50 points of its week left until <+50 h> (read 12 min ago). About 24 a day are used, about 18 would last. By: "Prices" 9, "Web page" 6, you 2; elsewhere about 4.', SEE],
    ['Room is nearly gone: "Main" has 12 points of its week left until <+50 h> (read 12 min ago). About 24 a day are used, about 18 would last. By: "Prices" 9, "Web page" 6, you 2; elsewhere about 4.', HOLD],
    ['No room: "Main" cannot serve until <+50 h>. On it: "Prices", "Pictures" (on hold), "Maps" (stopped).', HOLD], ['"Main" has used up its own week and goes on BILLED BY USE until <+50 h>. On it: "Prices", "Web page".', HOLD], ['No room for Fable: "Main" cannot serve it until <+60 h>. On it: "Prices".', HOLD],
    ['Room again: "Main" serves.', SEE], ['No room: Claude Code max cannot serve now. On it: "Pictures" (on hold).', SEE]];
  ok(same(got, want), 'which account, how much of it, until when, how fast it goes and by whom; what frees room is said where somebody runs on; an account without a name is its program and plan', got.map((x, i) => (same(x, want[i]) ? 'as it should' : x)));
});

// ── ③ ④: a team whose lead is the first conversation, over the real ladder and gate ──
/** `asks`: what `room` answers now, or a function */
async function team(name, { dir = null, W = RW, limits, asks = null, refuses = false } = {}) {
  const H = await hub(name, { convs: 3, dir, ...(limits ? { limits } : {}) }), d = path.join(H.dir, 'team'); fs.mkdirSync(d, { recursive: true }); const tg = new TaskGroupManager({ dataDir: d, writer: H.writer }), key = (i) => `claude:${H.cids[i]}`;
  let T = tg.teams()[0]; if (!T) { T = tg.createTeam({ title: 'Harbour' }).id; tg.setTeamLead(T, key(0)); for (const i of [1, 2]) tg.bind(T, key(i), { by: 'person' }); }
  const X = { H, T, tg, key, asks, looks: 0, order: [] }, roads = W.roadsOver(H.deliver), rooms = async (lead) => { X.looks++; X.askedAs = lead; return typeof X.asks === 'function' ? X.asks() : X.asks; };
  const watch = W.create({ tasks: () => tg, keyOf: (s) => (s && s.claudeSessionId ? `claude:${s.claudeSessionId}` : null), roomOf: rooms, waits: (l, t, s) => { X.order.push(t === null ? 'taken back' : 'waits'); return roads.waits(l, t, s); }, unread: roads.unread, wakes: async (l, t) => { X.order.push(`turn, written ${TR.roomSaid(JSON.parse(fs.readFileSync(path.join(d, 'task-groups.json'), 'utf8')).tasks[T].led)?.woke > 0}`); return roads.wakes(l, t); }, clock: () => C.t, log: (m) => H.logs.push(m) });
  const talk = (i) => H.sessions.get('w' + i), waiting = (i = 0) => H.deliver.stashPeek(H.cids[i], { memory: true }).map((e) => e.text.split('\n')[0].slice(0, 60));
  return Object.assign(X, { watch, talk, waiting, ends: async (i = 1, o = {}) => { const live = setInterval(() => { }, 5); watch.turnEnded(talk(i), o); await hush(() => watch.rests()); clearInterval(live); await H.quiet(); }, turns: () => H.posts.filter((p) => p.to === H.cids[0]).length, led: () => TR.roomSaid(tg.get(T).led), dies: () => H.dies(), asked: () => H.asked.filter((a) => a.reason === 'team-room').map((a) => (a.ok ? 'yes' : a.why)) });
}
const TIGHT = () => answer(row('tight', { left: 50 })), LOW = () => answer(row('tight', { left: 12 })), GONE = () => answer(row('gone', { left: 0, until: T0 + 50 * HOUR, on: ['prices', 'web'] }), row('wide', { id: 'sub-two', name: 'Second', left: 70, on: ['you'] }));

await part('③ when it is looked, and once for good', async () => {
  C.t = T0; const X = await team('looks', { asks: TIGHT }); await X.ends(); const first = [X.looks, X.waiting(), X.turns(), X.askedAs === X.key(0)]; await X.ends(2); const soon = X.looks; C.t += 3 * MIN; await X.ends(1, { refused: true }); const refused = X.looks; C.t += 21 * MIN; await X.ends(); const later = X.looks;
  ok(same(first, [1, ['Room is tight: "Main" has 50 points of its week left until <'], 0, true]) && soon === 1 && refused === 2 && later === 3 && X.waiting().length === 1, 'the end of a member\'s turn looks, in the lead\'s name: the line waits, and no turn is begun; twenty minutes pass before the next look, two where a limit refused somebody; the same is not said again', { first, soon, refused, later, waits: X.waiting() });
  const file = path.join(X.H.dir, 'team', 'task-groups.json'), on = JSON.parse(fs.readFileSync(file, 'utf8')).tasks[X.T].led.room; await X.dies(); C.t += HOUR; const Y = await team('looks', { dir: X.H.dir, asks: TIGHT }); await Y.ends(); const after = [Y.looks, Y.order];
  ok(on && on.to === X.key(0) && same(after, [1, []]), 'what was said is on the disk with whom it was said to: a start of the hub looks, and says nothing again', { on, after });
  await hush(() => Y.tg.setTeamLead(Y.T, Y.key(2))); C.t += HOUR; await Y.ends(); const heir = [Y.askedAs === Y.key(2), Y.waiting(2).length, Y.order.length]; await hush(() => Y.tg.rekeyConversation(Y.key(2), 'claude:c0ffee00-0000-4000-8000-0000000000ff')); const moved = Y.led();
  ok(same(heir, [true, 1, 1]) && moved.to === 'claude:c0ffee00-0000-4000-8000-0000000000ff', 'another lead hears it anew; one whose id changed has heard it', { heir, moved });
  await hush(() => Y.tg.setTeamLead(Y.T, null)); C.t += HOUR; const n = Y.looks; await Y.ends(1); ok(Y.looks === n, 'where nobody leads, nobody is told and nothing is looked at', Y.looks - n); await Y.dies();
  const out = TR.fromOutside(JSON.parse(J({ lead: null, members: [], room: on }))); ok(!('room' in out), 'a team that another instance hands over brings none of it', out);
  C.t = T0; const B = await team('not-read', { asks: { ok: false, code: 'not_ready' } }); await B.ends(); C.t += 3 * MIN; B.asks = TIGHT; await B.ends(); ok(B.looks === 2 && B.waiting().length === 1, 'an answer that did not come is asked for again after two minutes, not after twenty', [B.looks, B.waiting()]); await B.dies();
});

await part('④ the road', async () => {
  const play = async (W, steps, o = {}) => { C.t = T0; const X = await team(o.name || 'road', { W, ...o }), out = []; for (const [asks, ms = 0] of steps) { C.t += ms || 21 * MIN; X.asks = asks; await X.ends(); await X.H.to(C.t + 5000); out.push(`turns ${X.turns()}, waits ${X.waiting().length}`); } const r = { out, asked: X.asked(), order: X.order, waits: X.waiting() }; await X.dies(); return r; };
  const slow = await play(RW, [[TIGHT], [LOW]]);
  ok(same(slow.out, ['turns 0, waits 1', 'turns 1, waits 0']) && slow.asked.at(-1) === 'yes' && same(slow.order, ['waits', 'waits', 'taken back', 'turn, written true']), 'tight waits for its next turn; under 15 points somebody has to be stopped, so a turn is begun, once, through the gate, and what waited goes: written down before it is asked for', slow);
  const NO_ONE = () => answer(row('tight', { left: 12, on: ['you', 'held', 'off'] })), SELF = () => answer(row('gone', { left: 0, until: T0 + 50 * HOUR })), cases = { held: await play(RW, [[NO_ONE]]), self: await play(RW, [[SELF]]), elsewhere: await play(RW, [[GONE]]), twice: await play(RW, [[LOW], [GONE], [() => answer(row('paid', { left: 0, until: T0 + 50 * HOUR })), 6 * HOUR]]) };
  ok(same(Object.fromEntries(Object.entries(cases).map(([k, v]) => [k, v.out])), { held: ['turns 0, waits 1'], self: ['turns 0, waits 1'], elsewhere: ['turns 1, waits 0'], twice: ['turns 1, waits 0', 'turns 1, waits 1', 'turns 2, waits 0'] }), 'no turn where nobody runs on that could be stopped, nor where the lead itself can take none; one where it can; and one in six hours, the next news waits', Object.fromEntries(Object.entries(cases).map(([k, v]) => [k, v.out])));
  const shut = await play(RW, [[LOW]], { limits: { perIdentityHour: 0, perIdentityDay: 0, perInstanceDay: 0 }, name: 'shut' }); ok(same(shut.out, ['turns 0, waits 1']) && shut.asked.length === 1 && shut.asked[0] !== 'yes', 'refused by the gate: the line waits for the lead\'s next turn', shut);
  const newer = await play(RW, [[TIGHT], [() => answer(row('tight', { left: 12, on: ['you', 'held'] }))]]); ok(same(newer.waits, ['Room is nearly gone: "Main" has 12 points of its week left u']), 'a newer line stands in the place of the one that was not read yet', newer.waits);
  // two accounts, and the lead has no turn between: what stood there is said again with the news, as it stands now
  const A = (left, on) => row('tight', { left, on }), B = (left) => row('tight', { id: 'sub-two', name: 'Second', left, on: ['web'] }), lines = (X) => X.H.deliver.stashPeek(X.H.cids[0], { memory: true }).flatMap((e) => e.text.split('\n')).filter((l) => /^(Room|No room)/.test(l)).map((l) => l.slice(0, l.indexOf(' points')));
  const two = async (W, { reads = false } = {}) => { C.t = T0; const X = await team('two', { W }), out = []; for (const [asks, ms] of [[() => answer(row('tight', { id: 'sub-three', name: 'Third', left: 9, on: ['prices'] })), 0], [() => answer(A(12)), HOUR], [() => answer(A(8), B(50)), 25 * MIN]]) { C.t += ms; X.asks = asks; await X.ends(); await X.H.to(C.t + 5000); if (reads && ms === HOUR) X.H.deliver.drainStash(X.H.cids[0]); out.push(lines(X)); } const before = X.turns(); C.t += 6 * HOUR; X.asks = () => answer(A(5), B(45)); await X.ends(); await X.H.to(C.t + 5000); const r = { out: out.slice(1), turns: [before, X.turns()], last: (X.H.posts.at(-1) || {}).text.split('\n').filter((l) => /Room is/.test(l)).map((l) => l.slice(l.indexOf('Room is'), l.indexOf(' points'))), left: X.waiting().length }; await X.dies(); return r; };
  const both = await two(RW), read = await two(RW, { reads: true });
  ok(same(both, { out: [['Room is nearly gone: "Main" has 12'], ['Room is tight: "Second" has 50', 'Room is nearly gone: "Main" has 8']], turns: [1, 2], last: ['Room is tight: "Second" has 45', 'Room is nearly gone: "Main" has 5'], left: 0 }), 'news of one account beside the unread news of another: both stand there, a line each, with the figures of now; and once the six hours are over a turn is begun for what waits, though nothing is new', both);
  ok(same(read.out, [['Room is nearly gone: "Main" has 12'].slice(1), ['Room is tight: "Second" has 50']]) && same(read.turns, [1, 1]), 'what the lead has read is not said again, and asks for no turn', read);
  const lost = await two(copyOf(WF, [['{ all, rows } = LINE.withUnread(news, mine.open, next, r)', 'all = news, rows = next']], 'only what is new')); ok(same(lost.out[1], ['Room is tight: "Second" has 50']) && same(lost.turns, [1, 1]), 'RED CONTROL (only what is new is said): the account that is nearly gone is lost under the other, for good', lost);
  // the line before is on its way to the lead: nothing is written down as said
  const amid = async () => { C.t = T0; const X = await team('amid', { asks: TIGHT }); await X.ends(); const slot = X.H.deliver.stashSlot; X.H.deliver.stashSlot = () => ({ filed: false, removed: false }); C.t += 21 * MIN; X.asks = () => answer(row('tight', { left: 40 }), B(50)); await X.ends(); const kept = Object.keys(X.led().rows); X.H.deliver.stashSlot = slot; C.t += 3 * MIN; await X.ends(); const r = [kept, Object.keys(X.led().rows).sort(), lines(X).length]; await X.dies(); return r; };
  const busy = await amid(); ok(same(busy, [['sub-main'], ['sub-main', 'sub-two'], 2]), 'while the line before is being handed over nothing is written down as said, and two minutes later it is', J(busy));
  // the lead begins a turn by itself while the record is on its way to the disk
  const itself = async (W) => { C.t = T0; const X = await team('itself', { W, asks: LOW }), was = X.tg.persisted.bind(X.tg); X.tg.persisted = async (...a) => { X.H.deliver.drainStash(X.H.cids[0]); return was(...a); }; await X.ends(); await X.H.to(C.t + 5000); const r = [X.turns(), X.waiting().length]; await X.dies(); return r; };
  const took = await itself(RW), beside = await itself(copyOf(WF, [[' || !unread(to)) return', ') return']], 'a turn beside its own')); ok(same(took, [0, 0]) && same(beside, [1, 0]), 'a turn that the lead began meanwhile took the line along: none is begun beside it. RED CONTROL (it is not looked at again): a second one says the same', { took, beside });
  // what stood there is another thing by now
  const now2 = (was, a) => { C.t = T0; const one = LINE.changes({}, was), two = LINE.changes(one.next, a), r = LINE.withUnread(two.news, one.news.map((n) => n.key), two.next, a); return [r.all.map((n) => n.step).join() || '-', Object.values(r.rows).map((x) => x.step).join() || '-']; }, PAID = answer(row('paid', { left: 0, until: T0 + 50 * HOUR })), DARK = answer(row('unknown', { left: 9 }));
  const turned = { 'billed by use, and that was switched off': now2(PAID, answer(row('gone', { left: 0, until: T0 + 50 * HOUR }))), 'billed by use, and it serves again': now2(PAID, answer(row('wide', { left: 90 }))), 'billed by use, and nobody can tell its pace now': now2(PAID, DARK), 'nearly gone, and nobody can tell its pace now': now2(LOW(), DARK), 'nearly gone, and nobody runs on it': now2(LOW(), answer()) };
  ok(same(turned, { 'billed by use, and that was switched off': ['gone', 'gone'], 'billed by use, and it serves again': ['-', '-'], 'billed by use, and nobody can tell its pace now': ['-', '-'], 'nearly gone, and nobody can tell its pace now': ['low', 'low'], 'nearly gone, and nobody runs on it': ['-', '-'] }), 'what is said again is said as it stands now; what is over is not said, and is news if it comes back', turned);
  // another lead, and back
  const swap = async (W) => { C.t = T0; const X = await team('swap', { W, asks: LOW }); await X.ends(); await X.H.to(C.t + 5000); const wakes = () => X.H.asked.filter((a) => a.reason === 'team-room' && a.ok).length, one = wakes(); await hush(() => X.tg.setTeamLead(X.T, X.key(1))); C.t += 30 * MIN; await X.ends(2); await hush(() => X.tg.setTeamLead(X.T, X.key(0))); C.t += 30 * MIN; await X.ends(2); await X.H.to(C.t + 5000); const r = [one, wakes()]; await X.dies(); return r; };
  const hands = await swap(RW), twice = await swap(copyOf(WF, [['woke: had ? had.woke : 0 }', 'woke: same ? had.woke : 0 }']], 'hours of each lead')); ok(same(hands, [1, 1]) && twice[1] > 1, 'the six hours are the team\'s: another lead and back begins no second turn. RED CONTROL (each lead has its own)', { hands, twice });
  const RED = { 'a turn for every line': [['turn = all.some(LINE.stops) && ', 'turn = '], [[TIGHT]], ['turns 1, waits 0']], 'no pause between two': [[' && now - mine.woke >= wakeMs', ''], [[LOW], [GONE]], ['turns 1, waits 0', 'turns 2, waits 0']], 'a lead that can take none is asked for one': [[' && LINE.leadServes(r)', ''], [[SELF]], ['turns 1, waits 0']], 'what the gate refused is dropped': [["if (!(went && went.ok)) waits(to, text, set);", ''], [[LOW]], ['turns 0, waits 0'], { limits: { perIdentityHour: 0, perIdentityDay: 0, perInstanceDay: 0 } }] };
  for (const [why, [edit, steps, want, o]] of Object.entries(RED)) { const r = await play(copyOf(WF, [edit], why), steps, o || {}); ok(same(r.out, want), `RED CONTROL (${why})`, r); }
});
done('test-team-room-line');
