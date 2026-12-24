#!/usr/bin/env node
// test-channel-stretch-told.mjs — WHO IS TOLD OF WHAT A CATCH-UP LEFT OUT (row B-7169): the person's line, and the free line of an agent that follows the chat. The one wake for a long topic: test-channel-topic-wake.
//   ① what push had brought is not counted (RED: it is told as missing), and where nothing was missing nothing is said to anybody (RED: the window says it); a copy that a cut catch-up had left is no such sign
//      (RED: hundreds are missing and nothing says so)
//   ② a person opens the chat before the rest lands: the finished line says how many name them and stays until they saw it (RED: the next Mark read takes it); an agent whose rule matches none gets no line (RED: it does),
//      and one line where only the newest were asked (RED: none)
// The REAL engine and store over a folder; a scripted service (scripts/channel-stretch-world.mjs). In process; no vendor.
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { CH, F, ENG, NOW, A, ROOM, msg, until, engineWith } from './channel-files-world.mjs';
import { OWN_SRC, withOwn, night, NIGHT, id, scene } from './channel-stretch-world.mjs';

const { ok, report } = checker();
const { ChannelError } = CH;

console.log('① what push had brought');
{
  /** one came by itself and a whole walk followed: from there on push carries it. Then sixty more came so, and nothing for a night; or all of the two hundred and sixty did */
  const carried = async (E, tag, { night: out, replies = 0 }) => {
    const w = await scene(E, tag, []), by = NIGHT.slice(0, out ? 61 : 261); await w.follow();
    w.v.said.push(by[0]); await w.push(ROOM, by[0]); await w.eng.refresh(A, ROOM);
    w.v.said.push(...by.slice(1)); for (const x of by.slice(1)) await w.push(ROOM, x);
    for (let i = 0; i < replies; i++) await w.push(ROOM, msg(ROOM, `a${i}`, 62 + i, 'brook', `an answer ${i}`, { threadKey: `${ROOM}-topic`, root: by[0].vendorId, replyTo: by[0].vendorId }));   // no page of the chat lists these
    await until(() => w.row(ROOM).lastAt === by.at(-1).at); if (out) w.v.said.push(...NIGHT.slice(61));
    w.now = NOW + 30e3; await w.eng.refresh(A, ROOM);   // within the time in which the lane was heard of
    await w.eng.settleWakes(); w.heard(); const g = w.gaps()[0] || {}, says = async () => (await w.page()).gaps.map((s) => `${s.state} ${s.n}`).join(), o = { held: g.held || 0, quiet: !!g.quiet, open: await says(), line: 0 };
    await w.looks(); Object.assign(o, { missing: w.holds().missing, then: await says(), lines: w.heard().lines.map((x) => x.replace(/^(\d+) earlier.* brought(.*?)\. Read them.*$/, '$1$2')) }); await w.end(); return o;
  };
  const c1 = await carried(ENG, 'carried', { night: false, replies: 40 }), c2 = await carried(ENG, 'carried-night', { night: true });
  ok(c1.held === 60 && c1.quiet && c1.open === '' && c1.missing === 0 && c1.then === '' && !c1.lines.length, 'two hundred and sixty came by themselves between two reads: nothing is missing, and nothing says so, to a person or an agent; forty replies of a topic came beside them, and no page of the chat lists those', c1);
  ok(c2.held === 60 && !c2.quiet && c2.open === 'open 0' && c2.missing === 0 && c2.then === 'done 739' && c2.lines.join() === '739; up to 79 match your rule', 'sixty came by themselves, then a night was missed: it is said, and those sixty are not counted', c2);
  const r1 = await carried(withOwn('as-if-missing', '(await spanOf(rec, convId, { top: to, from })).filter((r) => !apart || Stretch.listed(r, quotes)).length', '0'), 'carried-count-red', { night: true }), r2 = await carried(engineWith('said-all-the-same', '{ quiet: carriedSince(rec, before, lane)', '{ quiet: false'), 'carried-said-red', { night: false });
  ok(r1.then === 'done 799' && r1.lines.length === 1, `RED, not counted when it was filed: «${r1.lines[0]}» is told, and sixty of those were there`, r1);
  const r3 = await carried(withOwn('replies-too', '.filter((r) => !apart || Stretch.listed(r, quotes)).length', '.length'), 'carried-replies-red', { night: false, replies: 40 });
  ok(r3.held === 100, 'RED, taken with the rest: they are waited for among its messages', r3);
  ok(r2.open === 'open 0' && r2.then === '', 'RED, not asked whether its oldest message was there: the window says that messages are missing', r2);
  /** a night was missed, then push is there again; the first catch-up was cut after three pages, sixty more were said, and the next one ends within what the first had brought */
  const cutBefore = async (E, tag) => {
    const w = await scene(E, tag, NIGHT), more = night(61, 1100, 'z'), real = w.v.history, says = async () => (await w.page()).gaps.map((s) => `${s.state} ${s.n}`).join(); let n = 0;
    w.v.said.push(more[0]); await w.push(ROOM, more[0]); w.v.history = async (...a) => { if (++n === 4) throw new ChannelError('vendor-error', 'made up', { retryable: true }); return real(...a); };
    await w.eng.refresh(A, ROOM).catch(() => null); const o = { first: w.log().length, none: w.gaps().length }; w.v.said.push(...more.slice(1)); w.now = NOW + 30e3; await w.eng.refresh(A, ROOM);
    const g = w.gaps()[0] || {}; Object.assign(o, { oldest: (g.to || {}).id, held: g.held, open: await says() }); w.v.refuse = () => new ChannelError('forbidden', 'made up', { retryable: false }); await until(() => (w.row(ROOM).lane || {}).lastPushAt); await w.looks(); o.asked = w.v.asked.length; o.ended = await says(); await w.end(); return o;   // what push brought is live work until its batch is counted (a quarter of a second, by the real clock), and no look goes before it
  };
  const k1 = await cutBefore(ENG, 'cut-before'), k2 = await cutBefore(engineWith('a-copy-is-enough', ' && Number(laneOf(row).walkStartedAt) >= since;', ';'), 'cut-before-red');
  ok(k1.first === 162 && k1.none === 0 && k1.oldest === id(861) && k1.held === 10 && k1.open === 'open 0' && k1.asked === 1 && k1.ended === 'ended 0', 'the oldest message of a catch-up stands there because the one before it was cut: messages are missing, and it is said, also where the service refuses them', k1);
  ok(k2.oldest === id(861) && k2.open === '' && k2.asked === 1 && k2.ended === '', 'RED, a copy taken for one that came by itself: eight hundred and fifty are missing and nothing ever says so', k2);
}

console.log('② who opens it before the rest lands');
{
  const opened = async (E, tag) => {
    const w = await scene(E, tag, NIGHT); await w.catch(); await w.eng.markRead(A, ROOM); await w.looks();
    const spots = async () => (await w.page()).gaps, s = (await spots())[0] || {}, out = { unread: w.row(ROOM).unread, n: s.n, you: s.you }; await w.eng.markRead(A, ROOM); out.stays = (await spots()).length; await w.eng.markRead(A, ROOM, null, { seen: ['another'] }); out.other = (await spots()).length;
    await w.eng.markRead(A, ROOM, null, { seen: [s.key] }); out.goes = (await spots()).length; await w.end(); return out;
  };
  const o1 = await opened(ENG, 'opened'), o2 = await opened(engineWith('any-mark-read', 'Stretch.markedRead(was, seen)', "was.filter((s) => s.state !== 'done')"), 'opened-red');
  ok(o1.unread === 0 && o1.n === 800 && o1.you === 8, 'the chat was opened, and so marked read, before the rest came: the finished line alone says that eight hundred came and that eight of them name the person', o1);
  ok(o1.stays === 1 && o1.other === 1 && o1.goes === 0, 'it outlives a Mark read of one who has not seen it, and goes with the first one after that', o1);
  ok(o2.stays === 0, 'RED, gone with the next Mark read: nobody ever hears of those eight', o2);
  const hears = async (E, tag, rules, said = NIGHT.slice(0, 400)) => { const w = await scene(E, tag, said), follows = await w.follow(rules); await w.catch(); await w.eng.settleWakes(); w.heard(); await w.looks(); const out = { follows, lines: w.heard().lines.map((x) => x.replace(/^(\d+) earlier.* brought(.*?)\. Read them.*$/, '$1$2')).join() }; await w.end(); return out; };
  const NO = [{ kind: 'keyword', value: 'nowhere' }], h1 = await hears(ENG, 'matches-none', NO), h2 = await hears(withOwn('told-of-none', 'if (m === 0 && !judged.size && !cut) continue;', ';'), 'matches-none-red', NO), h3 = await hears(ENG, 'matches-perhaps', [...NO, { kind: F.PLACE_RULE_KINDS[0] }]);
  ok(h1.follows && h1.lines === '' && h2.lines === '200; 0 match your rule', 'none of them matches the rule of an agent that follows the chat: no line for it. RED, not looked at: «0 match your rule»', { h1, h2 });
  const few = anchored(OWN_SRC, 'const COUNT_MAX = 5000;', 'const COUNT_MAX = 200;', 'a small count'), OLD = [{ kind: 'keyword', value: 'urgent 100' }], h4 = await hears(withOwn('counts-few', 'const COUNT_MAX = 5000;', 'const COUNT_MAX = 200;'), 'matches-older', OLD, NIGHT), h5 = await hears(withOwn('counts-few-says-none', ' && !cut) continue;', ') continue;', few), 'matches-older-red', OLD, NIGHT);
  ok(h4.lines === '800; 0 of the newest 200 match your rule' && h5.lines === '', 'a stretch longer than what is asked: the line goes, and says of how many. RED, taken for all of them: one matches further down, and the agent hears nothing', { h4, h5 });
  ok(h3.follows && h3.lines === '200; 0 match your rule (only its parts that need no judge and no place were asked)', 'where a part of the rule was not asked, the line goes and says so', h3);
}

report();
