#!/usr/bin/env node
// test-channel-topic-wake-meanwhile.mjs — WHILE A LONG TOPIC IS STILL COMING (row B-7169): what its first pass brought waits on the row for the rest (test-channel-topic-wake).
//   ① no list says that a wake is held (RED: it does), unless one was refused and waits with them (RED: it says nothing)
//   ② a wake that is on its way takes the waiting ones along, and those of the next pass are shown by the next one (RED: it shows none)
//   ③ a look between a pass's end and its rows: while the rules are asked it tells nobody (RED: one wake too many), for an hour at the longest (RED: without an end); while they are written it tells nobody,
//      the hour or not (RED: the last ones are told to nobody)
//   ④ an agent that is not woken but reads with its next turn has nothing to wait for (RED: it waits)
// The REAL engine and store over a folder; a scripted service (scripts/channel-stretch-world.mjs). In process; no vendor.
import './scratch.mjs';
import { checker } from './lib/check.mjs';
import { require, REPO, ENG, A, ROOM, msg, until, engineWith } from './channel-files-world.mjs';
import { hearing, shown } from './channel-stretch-world.mjs';

const { ok, report } = checker();
const FO = require(`${REPO}/src/channel-focus.js`);

console.log('① the lists');
{
  const tag = (w) => { const c = w.eng.digest().conversations.find((x) => x.key === `${A}/${ROOM}`); return { n: c.touch.pending, waits: FO.heldPending(c.touch, w.now, c.watchers), held: FO.heldOf(c.touch, w.now, c.watchers) }; }, looked = { passes: 1, then: async (w) => tag(w) };
  const c = await hearing(ENG, 'told-tag', looked), cr = await hearing(engineWith('the-rest-is-held', 'x.coming = true;', ';'), 'told-tag-red', looked);
  ok(c.then.n === 250 && c.then.held === false, 'two hundred and fifty wait for the rest of the topic: no list says that a wake is held', c);
  ok(cr.then.n === 250 && cr.then.held === true, 'RED, taken for held ones: the row says that the last wake did not get through', cr);
  // an answer is said in the chat itself, its wake is refused, and there is no place to leave it for the agent's next turn: it waits with the others
  const refused = { then: async (w, { said }) => { w.deaf = true; await w.push(ROOM, msg(ROOM, 'now', 1500, 'ada', 'the answer to all of it')); await until(() => tag(w).n > 250); const n = await said(), c = tag(w); w.deaf = false; return { n, ...c }; } };
  const d = await hearing(ENG, 'told-refused', refused), dr = await hearing(engineWith('one-word-for-all', '!own.has(p) && ', ''), 'told-refused-red', refused);
  ok(d.then.n === 251 && d.then.waits === 251 && d.turns === '0,1' && d.left === 0, 'a wake that was refused waits with them: the list says so, and the next one has them all', d);
  ok(dr.then.n === 251 && dr.then.waits === 0, 'RED, taken for part of the topic: the list knows of no wake that did not get through', dr);
}

console.log('② a wake that is on its way');
{
  /** an answer is said in the chat itself; its wake takes the waiting ones along, and is on its way while the next pass brings the rest */
  const flight = { passes: 1, then: async (w, { said, pass, words }) => {
    let land; w.ladder = new Promise((r) => { land = r; }); const from = words.length, past = () => Object.values(w.row(ROOM).pendingElidedBy).reduce((n, x) => n + x, 0), was = past();
    await w.push(ROOM, msg(ROOM, 'now', 1500, 'ada', 'the answer to all of it')); await until(() => w.woke.length); await pass(5); await until(() => past() > was); w.ladder = null; land();
    const n = await said(); return { n, first: /the answer to all of it/.test(words[from]), next: shown(words[from + 1]) };
  } };
  const f = await hearing(ENG, 'told-flight', flight), fr = await hearing(engineWith('bounded-with-what-leaves', '.filter((i) => stay.has(e2.pending[i]))', ''), 'told-flight-red', flight);
  ok(f.then.n === 2 && f.then.first && f.then.next === '174,175,176,177,178,179' && f.left === 0, 'a wake that is on its way has the waiting ones with it; those that the next pass brought are shown by the next one', f);
  ok(fr.then.n === 2 && fr.then.next === '', 'RED, reckoned among those that stay: the older ones go for their sake, they go with that wake, and the next one shows not a single message', fr);
}

console.log('③ a look before the last ones are on the row');
{
  /** the second pass has ended, what it brought is at the write that `at` names, and the clock's look comes, `hours` later. `told`: a wake is expected of it, so it is waited for (it goes over the
   *  disk of another thread); where none is, a short while must do */
  const between = (at, hours = 0, told = false) => ({ passes: 1, then: async (w, { said, pass }) => {
    const { index } = w.eng.store, real = index.update; let go, kept = 0; const page = new Promise((r) => { go = r; });
    index.update = async (fn, o) => { if (at.test(String(fn))) { kept++; await page; } return real.call(index, fn, o); };
    await pass(5); await until(() => kept); w.now += hours * 3600e3; w.eng.tick(); await until(() => w.woke.length, told ? undefined : 20); const before = w.woke.length; go(); return { kept, before, n: await said(), untold: w.row(ROOM).pending.length };
  } });
  const JUDGED = /stats\.hits\.push/, WRITTEN = /\{ walk: 1 \}/;
  const j = await hearing(ENG, 'told-judged', between(JUDGED)), jr = await hearing(engineWith('a-look-between', 'more = landingHears.has(id) || !!(e && e.hears);', 'more = !!(e && e.hears);'), 'told-judged-red', between(JUDGED, 0, true));
  ok(j.then.kept === 1 && j.then.before === 0 && j.then.n === 1 && j.then.untold === 0 && j.left === 0, 'a look while the rules are asked about the last ones waits for them: one wake, with all of them', j);
  ok(jr.then.before === 1 && jr.then.n === 2, 'RED, not asked: a wake for the first ones, and one more for the last', jr);
  const h = await hearing(ENG, 'told-judged-long', between(JUDGED, 1, true)), hr = await hearing(engineWith('judged-without-end', '!x.writing && (', '!x.writing && !more && ('), 'told-judged-long-red', between(JUDGED, 1));
  ok(h.then.before === 1 && h.then.n === 2 && h.then.untold === 0, 'where that takes longer than the hour, the first ones are told at the hour, and the last ones after them', h);
  ok(hr.then.before === 0, 'RED, held for as long as it takes: past the hour nobody has heard of the first ones', hr);
  const b = await hearing(ENG, 'told-between', between(WRITTEN, 1)), br = await hearing(engineWith('told-before-they-stand', ' && !x.writing && (', ' && ('), 'told-between-red', between(WRITTEN, 1));
  ok(b.then.kept === 1 && b.then.before === 0 && b.then.n === 1 && b.then.untold === 0 && b.left === 0, 'a look while the last ones are being written waits for them, the hour or not: one wake, with all of them', b);
  ok(br.then.kept === 1 && br.then.untold > 0, 'RED, not asked: the first ones are told without them, and nobody hears of the last ones', br);
}

console.log('④ an agent that is not woken');
{
  const free = { kind: { delivery: 'next-turn' } }, n = await hearing(ENG, 'told-next-turn', free), nr = await hearing(engineWith('a-free-one-waits', 'if (!free) held.keys.add(thread);', 'held.keys.add(thread);'), 'told-next-turn-red', free);
  ok(n.follows && n.turns === '1,1', 'an agent that is not woken, and reads them with its next turn, has them after each pass: nothing is billed for it', n);
  ok(nr.turns === '0,1', 'RED, kept waiting with the others: a turn it takes meanwhile knows nothing of them', nr);
}
report();
