#!/usr/bin/env node
// test-member-hold-roads — WHAT COMES FOR A MEMBER THAT IS ON HOLD IS KEPT, AND GOES IN WHEN THE HOLD ENDS, TOGETHER (piece 3 of spending; src/server/member-holds.js). The roads that keep something waiting, over the
// one world of the packets (scripts/lib/urgent-packets-world.mjs: the real gate, ladder, hand-over, jobs, groups, a clock of the suite's own) with a real team and the real keeper of its holds:
//   ① a job's notices, an urgent one, a message without a park of its own and a group's: none starts a turn, nobody asks again meanwhile, and the end of the hold brings them in one turn
//   ② more than a conversation keeps, held for days: nothing is dropped; a hub that starts meanwhile keeps all of it, and the hold; it still hands over at the end what has no park of its own
//   ③ the sender hears what it is and until when; the user's press goes through, and ends the hold · ④ the user's own words end it; from the one box of the team, and in any group, only where it is named by itself; «Resume all» passes it over
// FAST, in process. Run: node scripts/test-member-hold-roads.mjs
import './scratch.mjs';
import { MIN, HOUR, SG, CD, C, ok, part, done, copyOf, inPlace, hub, clock, sleep } from './lib/urgent-packets-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), MH = require('../src/server/member-holds.js'), { TaskGroupManager } = require('../src/task-groups.js'), J = JSON.stringify;
const LEAD = 'claude:c0ffee00-0000-4000-8000-0000000000aa', hush = async (f) => { const l = console.log, w = console.warn; console.log = console.warn = () => { }; try { return await f(); } finally { console.log = l; console.warn = w; } };

const teamDir = (H) => { const d = path.join(H.dir, 'team'); fs.mkdirSync(d, { recursive: true }); return d; };
/** a hub whose first conversation is a member of a team; `H.hold(ms)` puts it on hold, `H.lift()` ends that */
async function team(name, { at = clock(6, 9), unread = false, ...o } = {}) {
  C.t = at; const H = await hub(name, { convs: 2, ...o }), tg = new TaskGroupManager({ dataDir: teamDir(H), writer: H.writer }), key = 'claude:' + H.cids[0];
  let T = tg.teams()[0]; if (!T) { T = tg.createTeam({ title: 'Harbour' }).id; tg.setTeamLead(T, LEAD); for (const c of H.cids) tg.bind(T, 'claude:' + c, { by: 'person' }); }
  const keeper = MH.configure({ tasks: () => tg, keyOf: (s) => (s.claudeSessionId ? 'claude:' + s.claudeSessionId : null), now: () => C.t, log: () => { }, setTimer: (fn, ms) => { const t = { at: C.t + ms, fn: async () => { fn(); for (let i = 0; i < 20; i++) await sleep(1); } }; H.timers.push(t); return t; }, clearTimer: (t) => { if (t) t.dead = true; } });
  Object.assign(H, { T, keeper, hold: (ms = null, why = 'later') => hush(() => keeper.put(T, key, { until: ms === null ? null : C.t + ms, how: ms === null ? 'resume' : 'time', by: LEAD, why })), lift: async () => { await hush(() => keeper.lift(T, key, { by: 'lead' })); await H.quiet(); await H.to(C.t + 5000); await H.quiet(); }, mine: () => H.posts.filter((p) => p.to === H.cids[0]), asks: () => H.asked.filter((a) => a.cid === H.cids[0]).length,
    peer: (text, more = {}) => H.deliver.deliverToConversation(H.cids[0], text, { fromName: 'Lead', kind: 'peer', spendReason: 'peer-message', ...more }) });
  if (unread) { const real = tg.isHeldUnread.bind(tg); let dark = true; tg.isHeldUnread = () => dark || real(); H.reads = () => { dark = false; keeper.look(); }; } keeper.start(); return H;
}
const over = (H) => { H.keeper.stop(); H.dies(); };
/** what each road left there while it was held, then the lift */
const words = (H) => H.mine().map((p) => p.text).join('\n'), count = (H, t) => words(H).split(t).length - 1;
const scene = async (mods = {}, urgent = true) => {
  const H = await team('roads', { mods }); await H.hold(3 * 24 * HOUR);
  const said = [await H.say('the first count is in', {}), await H.say('the gate is down', { urgent })]; await H.to(C.t + 2 * MIN);
  const peer = await H.peer('the lead asks for the list'); if (!peer.ok && !peer.parked) H.deliver.stashFor(H.cids[0], { source: 'agent', kind: 'peer', fromName: 'Lead', text: 'the lead asks for the list', ts: C.t }); await H.quiet();
  const asks = H.asks(), first = H.mine().length; await H.to(C.t + 90 * MIN); await H.quiet(); const meanwhile = { first, posts: H.mine().length - first, asks: H.asks() - asks };
  const shown = H.todos.items.filter((x) => x.status === 'open').map((x) => J(x)).join(); await H.lift(); const turns = H.mine().length; await H.to(C.t + 10 * MIN); await H.quiet();
  const out = { said, peer: { why: peer.why, at: peer.retryAfter - C.t > 0 }, meanwhile, turns, later: H.mine().length - turns, has: ['the first count is in', 'the gate is down', 'the lead asks for the list'].map((t) => count(H, t)), shown }; over(H); return out;
};
await part('① what comes for one that is on hold', async () => {
  const r = await scene();
  ok(r.meanwhile.first === 0 && r.meanwhile.posts === 0 && r.meanwhile.asks <= 2, 'a job\'s notice, an urgent one and a message of another agent wait, past every clock of theirs, and nobody asks the gate again meanwhile', r);
  ok(r.turns === 1 && r.later === 0 && J(r.has) === '[1,1,1]', '…the end of the hold brings all of them in ONE turn, each once', r);
  ok(/not heard yet: it is on hold in its team until about \d{4}-\d\d-\d\d \d\d:\d\d UTC/.test(r.said[0]) && /NOT heard yet: .*on hold in its team/.test(r.said[1]) && r.peer.why === 'on-hold' && r.peer.at, '…whoever sent it hears at once that it is kept, why, and until when', [r.said, r.peer]);
  ok(/"detail":"It says: the gate is down\\nIt is on hold in its team/.test(r.shown), '…and the user sees the urgent one at once, with that reason', r.shown);
});
/** …a group's, beside a job's: the floor of a group's own pace is asked nothing at the lift */
const grouped = async (mods = {}, jump = null) => {
  const H = await team('group', { mods }); for (const s of H.sessions.values()) s._turnTold = true;   // (its turn is over, and its wrapper said so: of one of which nobody can say that, a jump is handed on or refused, test-msg-jump §6)
  await H.hold(3 * 24 * HOUR); const g = await H.groups.sendToAgent({ from: H.cids[1], to: H.cids[0], text: 'the other member counted nine', wake: true, ...(jump ? { jump } : {}) }); await H.say('the first count is in', {}); await H.quiet(); await H.to(C.t + 90 * MIN);
  const before = H.mine().length, asks = H.asks(); await H.lift(); await H.to(C.t + 10 * MIN); await H.quiet();
  const out = { said: String((g.refused[0] || {}).reason), parked: !!(g.refused[0] || {}).parked, before, asks, turns: H.mine().length, has: ['the other member counted nine', 'the first count is in'].map((t) => count(H, t)) }; over(H); return out;
};
await part('…and a group\'s message', async () => {
  const r = await grouped(); ok(r.parked && /^it is on hold in its team until about .* UTC/.test(r.said) && r.before === 0 && r.asks <= 2 && r.turns === 1 && J(r.has) === '[1,1]', 'a wake by a group waits as they do, its sender told until when; it comes with what a job had, in one turn', r);
  const jumps = [await grouped({}, 'gap'), await grouped({}, 'now')]; ok(jumps.every((x) => x.parked && /^it is on hold in its team until about/.test(x.said) && x.before === 0 && x.turns === 1 && J(x.has) === '[1,1]'), '…so does one that asked to jump the queue there, at either level: its sender is told the same, and it goes in with the rest', jumps);
  const red = await grouped({ groups: copyOf('src/server/groups-engine.js', [['&& (!jump || isHoldWhy(r.why)) ? {', '&& !jump ? {']], 'a-jump-waits-for-nothing') }, 'gap'); ok(!red.parked, 'RED CONTROL (a jump waits for nothing): it is owed to no end, and its sender read that it goes in then', red);
});
/** forty-five of them, over a day, and a hub that starts in the middle of it */
const many = async (mods = {}, restart = true, unread = false) => {
  let H = await team('many', { mods }); await H.hold(); for (let i = 0; i < 20; i++) { await H.say(`count number ${100 + i} is in`, {}); await H.to(C.t + 3 * MIN); }
  if (restart) { const dir = H.dir; over(H); C.t += 5 * HOUR; const now = C.t; H = await team('many', { mods, dir, at: now, unread }); if (unread) { await H.to(C.t + 10 * MIN); await H.quiet(); H.blind = H.mine().length; H.reads(); await H.quiet(); } }
  const held = !!H.keeper.heldNow(null, H.cids[0]); for (let i = 20; i < 45; i++) { await H.say(`count number ${100 + i} is in`, {}); await H.to(C.t + MIN); }
  const before = H.mine().length; await H.lift(); for (let i = 0; i < 6; i++) { await H.to(C.t + MIN); await H.quiet(); }
  const each = Array.from({ length: 45 }, (_, i) => count(H, `count number ${100 + i} is in`)), out = { held, before, lost: each.filter((n) => n === 0).length, twice: each.filter((n) => n > 1).length, turns: H.mine().length, ...(unread ? { blind: H.blind } : {}) }; over(H); return out;
};
await part('② more than a conversation keeps', async () => {
  const r = await many();
  ok(r.held && r.before === 0 && r.lost === 0 && r.twice === 0, 'forty-five notices over a hold that a start of the hub lies in: the hold stands, none is dropped and none told twice', r);
  ok(r.turns <= 3, '…in no more turns than their length asks for', r);
  const u = await many({}, true, true); ok(u.blind === 0 && u.held && u.lost === 0 && u.twice === 0, 'the Task Groups cannot be read as the hub starts, for ten minutes: nobody can say who is on hold, and what waited for a hold waits on', u);
});
/** a word without a park of its own (a watched chat's; another agent's by the direct road), filed in the list while it is held; a hub that starts meanwhile; the hold ends by its lead or by its hour */
const filed = async (mods = {}, { how = 'chat', ends = 'lead' } = {}) => {
  let H = await team('filed', { mods }); await H.hold(ends === 'hour' ? 6 * HOUR : null); const text = 'the gate of dock nine is down', from = how === 'chat' ? { source: 'channel', kind: 'notification', fromName: 'Dock watch' } : { source: 'agent', kind: 'peer', fromName: 'Lead' };
  const r = how === 'chat' ? await H.peer(text, { kind: 'notification', spendReason: 'channel-message', fromName: 'Dock watch', owesLift: true }) : await H.peer(text), st = r.ok || r.parked ? null : H.deliver.stashFor(H.cids[0], { ...from, text }); await H.quiet();
  const dir = H.dir; over(H); C.t += 2 * HOUR; H = await team('filed', { mods, dir, at: C.t }); await H.to(C.t + 30 * MIN); await H.quiet(); const before = H.mine().length;
  if (ends === 'lead') await H.lift(); else await H.to(C.t + 4 * HOUR); for (let i = 0; i < 6; i++) { await H.to(C.t + MIN); await H.quiet(); }
  const out = { why: r.why, lift: !!(st && st.lift), before, turns: H.mine().length, has: count(H, text), left: H.deliver.stashPeek(H.cids[0], { memory: true }).length }; over(H); return out;
};
await part('…and what has no park of its own, over a start of the hub', async () => {
  const all = []; for (const how of ['chat', 'agent']) for (const ends of ['lead', 'hour']) all.push(await filed({}, { how, ends }));
  ok(all.every((r) => J(r) === J({ why: 'on-hold', lift: true, before: 0, turns: 1, has: 1, left: 0 })), 'a word of a watched chat and another agent\'s, each filed in the list while it is held: a hub that started meanwhile still hands it over at the end of the hold, by the lead or by the hour, once', all);
  const red = await filed({ deliver: copyOf('src/server/conversation-deliver.js', [['(tried && tried.lift && SA.isHoldWhy(tried.lift.why) ? tried.lift : null)', 'null']], 'in-memory-alone') }); ok(red.lift && red.turns === 0 && red.left === 1, 'RED CONTROL (what it waits for is in memory alone): it lies there behind the start until somebody writes', red);
});
/** forty-five of those over a hold, `length` letters each; `pulls`: the agent reads what found no room in the turn it has; `back`: its program hands each frame back */
const filedMany = async (mods = {}, { length = 0, n = 45, pulls = false, back = false } = {}) => {
  const H = await team('filed-many', { mods }), cid = H.cids[0], word = (i) => `crate number ${1000 + i} is in`; await H.hold(); H.deliver.registerFrameRestorer((c, text, m) => H.view.restoreHandedOver(c, text, m));
  const chat = async (text) => { const r = await H.peer(text, { kind: 'notification', spendReason: 'channel-message', fromName: 'Dock watch', owesLift: true }); if (!r.ok && !r.parked) H.deliver.stashFor(cid, { source: 'channel', kind: 'notification', fromName: 'Dock watch', text }); };
  await hush(async () => { for (let i = 0; i < n; i++) { await chat(word(i).padEnd(length, '.')); C.t += 10 * 1000; } }); await H.quiet(); const kept = H.deliver.stashPeek(cid, { memory: true }).length, dropped = H.deliver.droppedOf(cid), before = H.mine().length; await H.lift(); const first = H.mine().length, seen = H.mine().map((p) => p.text).join('\n');
  if (pulls) { const d = H.deliver.stashEntries(cid); H.deliver.drainStash(cid, d); } for (let i = 0; i < 30; i++) { if (back) { const last = H.mine().at(-1); H.deliver.restoreFrame(cid, last.text, { kind: 'notification' }); } await H.to(C.t + MIN); await H.quiet(); }
  const parts = H.mine().map((p) => [...p.text.matchAll(/crate number (\d+) is in/g)].map((m) => Number(m[1]))), all = parts.flat(), behind = H.mine().map((p) => Number((/\((\d+) newer message\(s\) wait behind these and follow by themselves, part by part\. .*read them before you act on it, in this turn: vibespace-msg stash\)/.exec(p.text) || [])[1] || 0));
  const inOrder = all.every((x, i) => !i || all[i - 1] < x), told = behind.every((x, i) => x === n - parts.slice(0, i + 1).flat().length);
  const each = Array.from({ length: n }, (_, i) => count(H, word(i))), out = { kept, dropped: dropped ? { n: dropped.person.n, cap: dropped.person.cap } : null, before, first, said: /newer message\(s\) wait behind these/.test(seen), inOrder, told, lost: each.filter((x) => !x).length, twice: each.filter((x) => x > 1).length, turns: H.mine().length, left: H.deliver.stashPeek(cid, { memory: true }).length }; over(H); return out;
};
await part('…and more of those than the list keeps', async () => {
  const short = await filedMany(), long = await filedMany({}, { length: 900 }), read = await filedMany({}, { length: 900, pulls: true }), many = await filedMany({}, { n: 303 });
  ok(J(short) === J({ kept: 45, dropped: null, before: 0, first: 1, said: false, inOrder: true, told: true, lost: 0, twice: 0, turns: 1, left: 0 }), 'forty-five short words of a watched chat over a hold: none is dropped, and its end brings all of them in one turn', short);
  ok(long.kept === 45 && long.first === 1 && long.said && long.inOrder && long.told && long.lost === 0 && long.twice === 0 && long.left === 0 && long.turns === 4, 'longer than one message holds: they go in from the oldest on, each part says how many newer ones stand behind it and to read them first, and the rest follows by itself, each once, in no more turns than the length asks for', long);
  ok(read.first === 1 && read.turns === 1 && read.left === 0, '…read by the agent in the turn it has, and no further turn is begun for it', read);
  ok(many.kept === 300 && J(many.dropped) === J({ n: 3, cap: 300 }) && many.lost === 3 && many.twice === 0 && many.left === 0, 'of more than three hundred the oldest fall, and who reads of it reads that number', many);
  const red = (file, ...cuts) => copyOf(file, cuts, cuts[0][1].slice(0, 20).replace(/[^a-z]/gi, '') || 'cut'), D1 = 'src/server/conversation-deliver.js', S1 = 'src/server/stash-handover.js';
  const thirty = await filedMany({ deliver: red(D1, ['e.held.capHeld === true) || holdE(e);', 'e.held.capHeld === true);']) }); ok(thirty.lost === 15, 'RED CONTROL (what waits for a hold is of the thirty): fifteen are gone', thirty);
  const stays = await filedMany({ stash: red(S1, ['if (r && r.ok) passed.push(...pastFrame(cid));', '']) }, { length: 900 }); ok(stays.turns === 1 && stays.left > 0, 'RED CONTROL (nothing comes back for the rest): it lies there until somebody writes', stays);
  const once = await filedMany({ stash: red(S1, ['if (SA.filedForHold(e) && !e.ho) continue; else ', '']) }, { length: 900 }); ok(once.turns === 2 && once.left > 0, 'RED CONTROL (the rest of the rest is let go): the third part lies there', once);
  const newest = await filedMany({ routes: red('src/agent-routes.js', ["const held0 = keep === 'newest' && entries.some(filedForHold);", 'const held0 = false;']) }, { length: 900 }); ok(!newest.inOrder && !newest.said && newest.lost === 0, 'RED CONTROL (as any other rest, the newest first): the oldest words come last, and a member does what it read last', newest);
  const back = await filedMany({}, { length: 900, back: true }); ok(back.turns <= 5 && back.turns >= 2 && back.lost === 0, 'its program hands each of them back: what was in a frame is not posted again and again, and the rest comes all the same', back);
  const again = await filedMany({ stash: red(S1, [', behind: (e) => cameBack.has(e) });', ' });']) }, { length: 900, back: true }); ok(again.twice > 0 && again.turns > back.turns, 'RED CONTROL (what came back is as old as it was): the same words again in each further turn', { again, back });
  // …and with them notices of its jobs, which lie in a store of their own: in one order, and none stays behind
  const mixed = async (mods = {}, takes = 0) => { const H = await team('mixed', { mods }), cid = H.cids[0], texts = [], s = H.sessions.get('w0'), answer = H.answer; await H.hold();
    if (takes) H.answer = async (...a) => { const r = await answer(...a); if (r.ok) { s._isStreaming = true; H.timers.push({ at: C.t + takes, fn: async () => { s._isStreaming = false; H.deliver.noteTurnEnd(s); } }); } return r; };   // (`takes`: how long each of its turns runs)
    const put = async (i) => { const t = `load number ${1000 + i} is in`; texts.push(t); const text = t.padEnd(900, '.'); if (i % 4 === 3 || i > 20) await H.say(text, {}); else { const r = await H.peer(text, { kind: 'notification', spendReason: 'channel-message', fromName: 'Dock watch', owesLift: true }); if (!r.ok && !r.parked) H.deliver.stashFor(cid, { source: 'channel', kind: 'notification', fromName: 'Dock watch', text }); } C.t += 10 * 1000; };
    await hush(async () => { for (let i = 0; i < 36; i++) await put(i); }); await H.quiet(); const before = H.mine().length; await H.lift(); for (let i = 0; i < 40; i++) { await H.to(C.t + MIN); await H.quiet(); } const got = H.mine().flatMap((p) => [...p.text.matchAll(/load number (\d+) is in/g)].map((m) => Number(m[1]))), out = { before, lost: texts.filter((t) => !count(H, t)).length, twice: texts.filter((t) => count(H, t) > 1).length, inOrder: got.every((x, i) => !i || got[i - 1] < x), turns: H.mine().length }; over(H); return out; };
  const both = await mixed(), stay = await mixed({ stash: red(S1, ['if (went ? leftOf(cid).length || pastFrame(cid).some((e) => !cameBack.has(e)) : !due) return;', 'if (went || !due) return;']) }); ok(both.before === 0 && both.lost === 0 && both.twice === 0 && both.inOrder && stay.lost > 0, 'a watched chat\'s words and the notices of its own jobs, more than one message holds: all of them go in, each once, in the order they came. RED CONTROL (the jobs\' store is not told its lift behind a frame that went): some of them stay there', { both, stay });
  const busy = await mixed({}, MIN), early = await mixed({ stash: red(S1, [' || pastFrame(cid).some((e) => !cameBack.has(e))', '']) }, MIN); ok(busy.lost === 0 && busy.twice === 0 && busy.inOrder && !early.inOrder && early.lost === 0, '…and where each turn takes a minute: the same order. RED CONTROL (asked before the rest is noted): the jobs\' newer notices go in with the first turn\'s end, before older words', { busy, early });
  // …at the other two doors too: a prompt of the user takes the first of them along, and so does the agent's own look
  const filedOnes = Array.from({ length: 9 }, (_, i) => ({ source: 'agent', fromName: 'Lead', text: `word ${i}`, ts: 9000 - i * 1000, owes: { why: 'on-hold', places: null } })), R = require('../src/agent-routes.js').renderMsgStash, door = R(filedOnes), look = R(filedOnes, { restWords: 'pull' }), plain = R(filedOnes.map(({ owes, ...e }) => e).reverse()); ok(J(door.shown.map((e) => e.text)) === J(['word 8', 'word 7', 'word 6', 'word 5', 'word 4', 'word 3']) && /\(3 newer message\(s\) wait behind these/.test(door.text) && J(look.shown.map((e) => e.text)) === J(door.shown.map((e) => e.text)) && /\(3 more wait — run vibespace-msg stash again/.test(look.text) && J(plain.shown.map((e) => e.text)) === J(['word 5', 'word 4', 'word 3', 'word 2', 'word 1', 'word 0']) && /\(3 older message\(s\) held for your next turn\)/.test(plain.text), 'the same at a prompt and at the agent\'s own look; what waited for anything else goes the newest first, as ever', { door: door.text, look: look.text, plain: plain.text });
});
/** a frame of ours that went out before the hold, with a message in it (and, `job`, a job's notice), comes back undelivered while it stands (its program gave its queue back) */
const cameBack = async (mods = {}, job = false) => {
  const H = await team('came-back', { mods }), cid = H.cids[0]; H.deliver.registerFrameRestorer((c, text, m) => H.view.restoreHandedOver(c, text, m)); if (job) H.jm._stashNotif(cid, H.job(0), { what: 'the third count is in' }, 'the rate floor', { held: { kind: 'rate-floor' } }); H.deliver.stashFor(cid, { source: 'agent', kind: 'peer', fromName: 'Lead', text: 'the lead asks for the map', ts: C.t }); await H.quiet();
  const r = await H.view.handOver('w0', {}); await H.quiet(); const frame = (H.mine().at(-1) || {}).text || ''; await H.to(C.t + 5 * MIN); await H.hold(3 * HOUR); const back = H.deliver.restoreFrame(cid, frame, { kind: 'notification' }); await H.quiet();
  const first = H.mine().length, asks = H.asks(); await H.to(C.t + 60 * MIN); const meanwhile = H.mine().length - first; await H.lift(); await H.to(C.t + 5 * MIN); await H.quiet(); const later = H.mine().slice(first).map((p) => p.text).join('\n');
  const out = { went: !!(r && r.ok), back, meanwhile, turns: H.mine().length - first, has: ['the third count is in', 'the lead asks for the map'].map((t) => later.split(t).length - 1) }; over(H); return out;
};
await part('…and what its program gave back while it is held', async () => {
  const r = await cameBack({}, true), alone = await cameBack(); ok([r, alone].every((x) => x.went && x.meanwhile === 0 && x.turns === 1) && r.back === 2 && alone.back === 1 && J([r.has, alone.has]) === '[[1,1],[0,1]]', 'a job\'s notice and a message that went out together and came back go in with the end of the hold, in one turn, each once; so does a message alone, which no wake is owed to', { r, alone });
  const left = await cameBack({ stash: copyOf('src/server/stash-handover.js', [['    if (k > 0 && lift) comesBackHeld(cid, lift, Math.max(...its.map(tsOf)));\n', '']], 'waits-for-a-prompt') }); ok(left.back === 1 && left.turns === 0, 'RED CONTROL (it is owed to no end): it lies there until somebody writes', left);
});
/** a dispatch that asks for a compaction first */
const sent = async (WD = require('../src/server/worker-dispatch.js')) => {
  const H = await team('dispatch'), typed = [], w = WD.create({ activeSessions: H.sessions, getGroups: () => H.groups, getSendUserInput: () => (wid, text) => { typed.push([wid, text]); return { ok: false, error: 'not in this scene' }; }, authorizeSpend: (q) => H.guard.authorize(q), now: () => C.t }); await H.hold(3 * HOUR);
  const r = await w.dispatch({ from: H.cids[1], target: { cid: H.cids[0] }, text: 'count the crates of dock nine', compactFirst: true, mayWake: () => true }); await H.quiet(); const before = H.mine().length, owed = w._owedCompactions.size; await H.lift(); await H.to(C.t + 10 * MIN); await H.quiet();
  const out = { ok: r.ok, said: /on hold in its team/.test(J(r)), before, owed, compacted: typed.length, turns: H.mine().length, has: count(H, 'count the crates of dock nine') }; w.close(); over(H); return out;
};
await part('…and a dispatch that asks for a compaction first', async () => {
  const r = await sent(), old = await sent(copyOf('src/server/worker-dispatch.js', [['if (v && v.ok === false && SA.isHoldWhy(v.why)) onHold = true;\n      else if', 'if']], 'compaction-owed'));
  ok(r.ok && r.said && r.before === 0 && r.owed === 0 && r.compacted === 0 && r.turns === 1 && r.has === 1, 'its brief is kept and its sender told so; it goes in with the end of the hold, in that turn, and no compaction is made for it', r); ok(old.owed === 1 && old.compacted === 1, 'RED CONTROL (a compaction is owed to that end): it is asked for beside the turn that brings what waited', old);
});
await part('④ the user\'s own words', async () => {
  const H = await team('words'); await H.hold(); await H.say('the first count is in', {}); const s = [...H.sessions.values()][0], other = MH.wrote([...H.sessions.values()][1]), it = MH.wrote(s), twice = MH.wrote(s); for (let i = 0; i < 20; i++) await sleep(1); await H.quiet(); await H.to(C.t + 5000); await H.quiet();
  ok(!other && it && !H.keeper.heldNow(null, H.cids[0]) && H.mine().length === 1 && count(H, 'the first count is in') === 1, 'the user writes to it: the hold is over, and what waited goes in; whoever is not held is not touched', { other, it, twice, n: H.mine().length }); over(H);
  // every road by which a user's words reach a conversation of the hub says so in the step that marks them as the user's
  const src = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), roads = { 'src/server/user-input.js': 1, 'src/ws-handler.js': 1, 'src/server/interactive-door.js': 1, 'src/server/interactive-hand.js': 1 }, said = Object.fromEntries(Object.keys(roads).map((f) => [f, src(f).split("member-holds.js').wrote(session)").length - 1]));
  ok(J(said) === J(roads), 'a message, a line in a terminal, and both hands of the interactive form each say it', said);
  const hand = src('src/server/interactive-hand.js'), typed = src('src/server/user-input.js'); ok(hand.includes("if (r.ok && data.act === 'say') require('./member-holds.js').wrote(session);") && typed.indexOf("member-holds.js').wrote(session)") > typed.indexOf('try { held = writeSessionInput(session, payloadLine,'), 'only words end it: a Stop or a word taken back in the interactive form does not, nor a message that was refused before it was written');
});
/** what the user writes from the one box of its team (src/server/team-said.js, private-rooms.js), typed by the real road of every message */
const fromTheBox = async (TS = require('../src/server/team-said.js')) => {
  const H = await team('box'); await H.hold(); await H.say('the first count is in', {}); const got = {}, said = [], ids = [...H.sessions.keys()], ones = H.cids.map((cid, i) => ({ id: `g${i}`, key: 'claude:' + cid, cid, backend: 'claude', lead: false })), dir = path.join(H.dir, 'box'); fs.mkdirSync(dir, { recursive: true });
  for (const [id, s] of H.sessions) Object.assign(s, { mode: 'chat', backend: 'claude', pty: { write() { } } }); const send = require('../src/server/user-input.js').createUserInputSender({ activeSessions: H.sessions, adapterRegistry: { get: () => ({ formatChatInput: (text) => ({ stdinPayload: J({ text }), userMsg: { type: 'user', message: { role: 'user', content: text } } }) }) }, BUFFERS_DIR: dir, broadcastToSession() { }, feedLive() { }, autoResume: null, reattachLocalPty() { }, ptyQuietSince: () => false, writeSessionInput: (s, l) => { const id = ids.find((x) => H.sessions.get(x) === s); (got[id] = got[id] || []).push(l); return false; }, log() { }, framesDir: dir }).send;
  const rooms = require('../src/server/private-rooms.js').create({ aloneAt: (g) => { const o = ones.find((x) => x.id === g); return o ? { id: g, backend: 'claude', member: o.cid, name: g, spans: [[0, Infinity]], archived: false, ended: false, ids: [[o.cid, Infinity]] } : null; }, readGroup: () => ({ ok: true, records: [] }), sessions: () => H.sessions, typeIn: () => send }), hub_ = TS.create({ talksOf: () => ({ ones, among: [] }), readGroup: () => null, teamOf: () => null, privateRooms: rooms, cidOf: () => null, warn: (m) => { said.push(m); } });
  const says = async (o) => { const r = await hush(() => hub_.write({ team: 'T', text: 'how far are you?', ...o })); for (let i = 0; i < 20; i++) await sleep(1); await H.quiet(); return { ok: r.ok, not: (r.not || []).map((x) => x.code), lines: ids.map((id) => (got[id] || []).length), held: !!H.keeper.heldNow(null, H.cids[0]) }; };
  const out = { all: await says({ to: ones.map((o) => o.key), named: [] }), one: await says({ to: [ones[0].key], named: [ones[0].key] }) }; await H.to(C.t + 5000); await H.quiet(); out.brought = count(H, 'the first count is in'); if (said.length) out.said = said; over(H); return out;
};
await part('…and from the one box of its team', async () => {
  const r = await fromTheBox(), red = await fromTheBox(copyOf('src/server/team-said.js', [['alone.includes(r.key) || !heldNow(r.key)', 'true']], 'not-asked'));
  ok(J(r.all) === J({ ok: true, not: ['held'], lines: [0, 1], held: true }), 'what goes to everybody is not typed there, and the hold stands', r); ok(J(r.one) === J({ ok: true, not: [], lines: [1, 1], held: false }) && r.brought === 1, 'named by itself it gets it, the hold is over, and what waited goes in', r); ok(red.all.held === false, 'RED CONTROL (nobody asks who is on hold): a word to everybody ends it', red.all);
});
/** what the user writes in an ordinary group that two of a team are in, one of them on hold: as a page sends it, with the count that the page said; then the hold ends */
const VIEW = await import('../src/lib/channel-groups-view.js'), WORDS = await import('../src/lib/channel-words.js'), PRESS = require('../src/write-origin.js').pressOf({ headers: { 'sec-fetch-site': 'same-origin' } });
const inGroup = async (mods = {}, { text = 'thank you all', hears = null, only = false, wake = true, stale = false } = {}) => {
  const H = await team('group-of-the-user', { mods }), [A, B] = H.cids, made = await H.groups.create({ by: 'user', name: 'harbour', members: [A, B], quiet: true }), gid = made.group.id; if (only) await H.groups.kick({ by: 'user', group: gid, member: B }); if (hears) await H.groups.setNotify({ by: 'user', group: gid, member: A, notify: hears });
  const before = H.groups.get(gid); await H.hold(); const seen = stale ? before : H.groups.get(gid), asked = [], plan = VIEW.wakePreview(seen, text).length + (wake ? seen.members.filter((m) => !m.held && !VIEW.wakePreview(seen, text).some((x) => x.member === m.member)).length : 0);
  const r = await H.groups.post({ group: gid, from: 'user', text, wake, pressed: PRESS, consent: (n) => { asked.push(n); return n === plan; } }); await H.quiet(); await H.to(C.t + 5 * MIN); await H.quiet();
  const held = !!H.keeper.heldNow(null, A), turns = H.posts.filter((p) => p.to === A).length, other = H.posts.filter((p) => p.to === B).length, line = WORDS.holdsText(VIEW.holdsPreview(seen, text)); await H.lift(); await H.to(C.t + 10 * MIN); await H.quiet();
  const out = { ok: r.ok, asked, held, turns, other, onHold: (r.onHold || []).length, later: H.mine().length - turns, unread: J(H.groups.reportsForTurn(A, { preview: true })).includes(text), line }; over(H); return out;
};
await part('…and in an ordinary group', async () => {
  const all = await inGroup(), hears = await inGroup({}, { hears: 'always', wake: false }), named = await inGroup({}, { text: '@Talk-0 how far are you?', wake: false }), both = await inGroup({}, { text: 'thank you, @Talk-1', wake: true }), one = await inGroup({}, { only: true, hears: 'always', wake: false, text: 'how far are you?' }), old = await inGroup({}, { stale: true });
  ok(J({ ...all, line: 0 }) === J({ ok: true, asked: [1], held: true, turns: 0, other: 1, onHold: 1, later: 0, unread: true, line: 0 }), 'a word of the user\'s to everybody wakes the other one and passes over whoever is on hold: the hold stands, no turn is begun there, none is owed to its end, and the word stands there unread', all);
  ok(hears.ok && hears.held && hears.turns === 0 && hears.onHold === 1 && /Talk-0/.test(hears.line) && /next turn/.test(hears.line), 'so does a word that names nobody where that one is woken by every message, and the line says so before it is sent', hears);
  ok(both.ok && both.held && both.turns === 0 && both.other === 1, '…and one that names somebody else', both);
  ok(named.ok && !named.held && named.turns === 1 && named.onHold === 0 && /Ends the hold of Talk-0/.test(named.line), 'named by itself it gets it in one turn, the hold is over, and the line said that as well', named); ok(one.ok && !one.held && one.turns === 1, '…as where nobody else is in that group', one);
  ok(old.ok && old.held && old.turns === 0 && old.other === 1 && J(old.asked) === '[1,2]', 'a page that had not heard of the hold (one of the release before, open since) counts one more: what it confirmed is more than it gets, so the word goes, and the hold stands', old);
  { const H = await team('another-count'); const made = await H.groups.create({ by: 'user', name: 'harbour', members: H.cids, quiet: true }); await H.hold(); const r = await H.groups.post({ group: made.group.id, from: 'user', text: 'thank you all', wake: true, pressed: PRESS, consent: (n) => n === 3 }); ok(!r.ok && r.wakes === 1 && !!H.keeper.heldNow(null, H.cids[0]), '…and any other count is refused as ever, with the count that stands', r); over(H); }
  const red = await inGroup({ groups: copyOf('src/server/groups-engine.js', [['&& !G.namesAlone(g, member, rec) && isHeld(member);', '&& false;']], 'nobody-asks-who-is-held') }, { stale: true }); ok(red.ok && !red.held && red.turns === 1, 'RED CONTROL (nobody asks who is on hold): a word of thanks ends the hold', red);
  const made = async (mods = {}) => { const H = await team('made-by-the-user', { mods }); await H.hold(); const asked = [], r = await H.groups.create({ by: 'user', name: 'quay', members: H.cids, pressed: PRESS, consent: (n) => { asked.push(n); return true; } }); await H.quiet(); const out = { ok: r.ok, asked, onHold: (r.onHold || []).length, held: !!H.keeper.heldNow(null, H.cids[0]), turns: H.mine().length, roster: H.groups.liveRoster().filter((x) => x.held).length }; over(H); return out; }, inv = await made();
  ok(J(inv) === J({ ok: true, asked: [1], onHold: 1, held: true, turns: 0, roster: 1 }), 'an invitation ends no hold either, and the list that the dialog picks from says who is on hold', inv);
});
/** with no sign-in set the user's own wakes are paced. They write to one by name; its lead holds it a moment later; they write to it by name again within the pace */
await part('…and a word by name that the pace keeps for some seconds', async () => {
  const run = async (mods = {}) => { const H = await team('paced', { mods }), [A, B] = H.cids, made = await H.groups.create({ by: B, name: 'the list', members: [A], context: 'x', quiet: true, mayWake: () => true }), gid = made.group.id; await H.quiet(); await H.to(C.t + 10 * MIN);
    const post = (text) => H.groups.post({ group: gid, from: 'user', pressed: PRESS, text, consent: () => true, mayWake: H.groups.pacerFor('user') }); await post('@Talk-0 WORD-A look at the gate'); await H.quiet(); await H.to(C.t + 20e3); await H.hold(72 * HOUR); await H.to(C.t + 5e3); const r = await post('@Talk-0 WORD-B stop that, do the roof'); await H.quiet();
    await H.to(C.t + 30 * MIN); await H.quiet(); const out = { paced: (r.refused || []).map((x) => x.refused).join(), held: !!H.keeper.heldNow(null, A), in: count(H, 'WORD-B') }; over(H); return out; };
  const r = await run(), red = await run({ groups: copyOf('src/server/groups-engine.js', [['if (pace !== true && pressedByOwner(rec, pressed) && isHeld(m)) endsHold(m);', '']], 'the-pace-keeps-the-hold') });
  ok(J(r) === J({ paced: 'rate-floor', held: false, in: 1 }), 'the hold is over with the press, as the line under the box said, and the word goes in some seconds later', r); ok(red.held && red.in === 0, 'RED CONTROL (the pace alone has it): sent by a clock it is nobody\'s press, and waits for the hold\'s own end', red);
});
/** «Resume all» of what a limit stopped, one of them on hold */
await part('…and «Resume all»', async () => {
  const run = async (AR) => { const H = await team('resume-all'); for (const s of H.sessions.values()) s._stoppedBy = { kind: 'overload', at: C.t - HOUR }; await H.hold(6 * HOUR); const sent = [], own = path.join(H.dir, 'ar'); fs.mkdirSync(own, { recursive: true }); const ar = await hush(() => AR.create({ dataDir: own, activeSessions: H.sessions, serverSetting: () => undefined, sendToSession: (id) => { sent.push(id); return true; }, fireIdentity: () => ({ key: 'acct-1', name: 'Work' }), wallVerdict: () => null, bulkPaceMs: 1, previewSpendBatch: () => ({ refusedSlots: [] }), authorizeSpendBatch: (items) => ({ ok: true, holds: items.map((x) => ({ sessionId: x.id, identity: x.identity, hold: null })), skipped: [] }), noteBatchSpend() { }, renewSpend() { }, releaseSpend() { } }));
    const tries = ['w0', 'w1'].filter((id) => ar.canTry(id)).join(), plan = ar.stoppedPlan(C.t), r = await hush(async () => { const x = ar.resumeBatch({ pressed: PRESS }); for (let i = 0; i < 200 && !(ar.batchStatus(x.batchId) || {}).done; i++) await sleep(5); return ar.batchStatus(x.batchId); }); const out = { plan: plan.eligible.map((e) => e.id).join(), skipped: plan.skipped.map((x) => `${x.id} ${x.why} ${x.until > C.t}`).join(), sent: sent.join(), held: !!H.keeper.heldNow(null, H.cids[0]), done: !!r && r.done, tries }; await hush(() => ar.stop && ar.stop()); over(H); return out; };
  const r = await run(require('../src/server/auto-resume.js')), red = await run(copyOf('src/server/auto-resume.js', [["return s ? require('./member-holds.js').heldNow(s, null) : null;", 'return null;']], 'starts-it-too'));
  ok(J(r) === J({ plan: 'w1', skipped: 'w0 on-hold true', sent: 'w1', held: true, done: true, tries: 'w1' }), 'whoever is on hold is none of those it starts, and the dialog says so before the press, with its hour; nor is it the one that a mark «this account has begun anew» tries with', r); ok(red.sent === 'w0,w1' && red.tries === 'w0,w1', 'RED CONTROL (nobody asks who is on hold): it is started under its hold', red);
});
/** a continue that a limit stopped waits for the same hold: nothing else is there, or a turn that brings what waited begins first */
const continues = async (AR, begins) => {
  const d = fs.mkdtempSync(path.join((process.env.TMPDIR || '/tmp'), 'vs-hold-ar-')), s = { mode: 'chat', backend: 'claude', pty: {}, _isStreaming: false }, sent = []; let held = true, asks = 0; MH.configure({ tasks: () => null, log: () => { } });   // (nobody can say that this hold is over but the scene)
  const ar = await hush(() => AR.create({ behindHoldMs: 40, dataDir: d, activeSessions: new Map([['s1', s]]), serverSetting: (k) => (k === 'claude.autoResumeOnLimit' ? true : undefined), sendToSession: (id, x, text) => { sent.push(text); return true; }, authorizeSpend: () => (asks++, held ? { ok: false, why: 'on-hold', places: ['hold:hold-1'] } : { ok: true, hold: null }) }));
  await hush(async () => { ar.start(); ar.armIfEnabled('s1', s, Date.now() + HOUR, '5h limit'); ar.fireNow('s1', 'the wall is gone'); await sleep(30); }); const meanwhile = sent.length; held = false; asks = 0;
  await hush(async () => { SG.noteGateFree(['on-hold'], Date.now(), ['hold:hold-1']); if (begins) { await sleep(5); s._isStreaming = true; } await sleep(1500); ar.stop(); }); fs.rmSync(d, { recursive: true, force: true }); return { meanwhile, sent: sent.length, ...(begins ? { asks } : {}) };
};
await part('…and a continue behind a limit, beside what waits', async () => {
  const AR = require('../src/server/auto-resume.js'), alone = await continues(AR, false), beside = await continues(AR, true), RED = copyOf('src/server/auto-resume.js', [['if (t.unref) t.unref(); }\n  }', 'if (t.unref) t.unref(); }\n    askHeld(held);\n  }']], 'at-once'), both = await continues(RED, true);
  ok(J(alone) === J({ meanwhile: 0, sent: 1 }) && J(beside) === J({ meanwhile: 0, sent: 0, asks: 0 }), 'alone it goes on as the hold ends; where the turn that brings what waited has begun, it asks for none of its own', { alone, beside }); ok(both.asks > 0, 'RED CONTROL (it asks in the same moment): two are asked for at one end', both);
});
const rule = async (what, edits, run, is) => { const mods = {}; for (const [who, file, ...cuts] of edits) mods[who] = copyOf(file, cuts, what); const r = await run(mods); ok(is(r), `RED CONTROL (${what})`, r); };
const D = 'src/server/conversation-deliver.js', S = 'src/server/stash-handover.js';
await part('…each rule out, in a copy', async () => {
  await rule('the hand-over leaves the park\'s own to itself): they do not come in one', [['stash', S, ['const msg = [...retry, ...stashed];', 'const msg = [...stashed];']]], (m) => scene(m, false), (r) => r.has.includes(0) || r.turns + r.later > 1);
  await rule('a message without a park of its own is owed to no lift): it lies there for good', [['deliver', D, ['(SA.isPictureWhy(r.why) || SA.isHoldWhy(r.why) || (packs', '(SA.isPictureWhy(r.why) || (packs']]], scene, (r) => r.has[2] === 0);
  await rule('a group does not know this wait): its wake is owed to no lift', [['groups', 'src/server/groups-engine.js', ['(isPictureWhy(r.why) || isHoldWhy(r.why) || (isCapWhy', '(isPictureWhy(r.why) || (isCapWhy']]], grouped, (r) => r.has[0] === 0);
  await rule('a hold is no reason to keep more than thirty): the oldest are gone', [['deliver', D, ['&& !x.maybeDelivered && !keptByHold(cid, x));\n    if (waiting().length > RETRY_CAP) asideHeld(cid);   // B-f276 1a (the', '&& !x.maybeDelivered);\n    if (waiting().length > RETRY_CAP) asideHeld(cid);   // B-f276 1a (the']]], (m) => many(m, false), (r) => r.lost > 0);
  await rule('a start of the hub asks for all that waited): while nobody can say who is on hold, it goes in', [['deliver', D, ['.length) heldAtStart.add(cid);', '.length < 0) heldAtStart.add(cid);']]], (m) => many(m, true, true), (r) => r.blind > 0);
});
await part('③ the user\'s own press', async () => {
  const H = await team('press'); await H.hold(); await H.say('the first count is in', {}); const r = await H.peer('go on', { spendReason: 'outbox-wake-now' }); await H.quiet();
  ok(r.ok && /go on/.test(H.mine()[0].text) && !H.keeper.heldNow(null, H.cids[0]), 'a press of the user\'s ends the hold and goes in: its wrapper would stop it as another agent\'s (test-member-hold-programs)', { r, n: H.mine().length }); over(H);
});
done();
