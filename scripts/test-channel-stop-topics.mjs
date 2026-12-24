#!/usr/bin/env node
// test-channel-stop-topics.mjs — THE TOPICS OF A LONG STOP (Lark; row B-7169, second half): the change feed never looks further back than an hour, and no listing of a chat names a reply in a topic.
//   ① the span before that hour is searched once for them (RED: not searched, they never come); where not all of it is looked through, the account's card says so for a day (RED, a card that does not
//      draw it). A page that is refused ends it one day (RED: counted anew from each first page); a reply of now keeps its place
//   ② ONE LONG STOP IS ONE WAKE (主开发 r17456), also where its replies lie in twelve topics: the hearing waits while the search is not done (RED), and while the row still owes a topic that it named (RED)
//   ③ three tries, a minute and then five between them: a line that drops for a minute and a half loses nothing (RED: asked again at once, all three are spent on it); three failures end the search
//      though it has pages left (RED: it goes on for as long as it has)
// The REAL engine and store over a folder; a scripted service. In process; no vendor.
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import { checker } from './lib/check.mjs';
import { require, REPO, CH, M, ENG, ENG_SRC, ENG_REL, J, MIN, T0, NOW, A, ROOM, msg, byLine, world, engineWith } from './channel-files-world.mjs';
import { inOrder } from './channel-stretch-world.mjs';
import { followed, HELD } from './channel-old-gaps-world.mjs';

const { ok, report } = checker();
const CC = require(`${REPO}/src/channel-caps.js`), FD = require(`${REPO}/src/channel-feed.js`), FEED_REL = 'src/channel-feed.js';
/** the engine over a copy of the feed's rules */
const withFeed = (tag, from, to) => M.load(ENG_REL, anchored(ENG_SRC, "require('../channel-feed.js')", `require(${J(M.write(FEED_REL, anchored(fs.readFileSync(`${REPO}/${FEED_REL}`, 'utf8'), from, to, tag), tag, { esm: false }))})`, 'the engine over those rules'), `${tag}-engine`);

const TOP = `${ROOM}-top`, FEED = { via: 'search', scope: null, option: null, pageSize: 30, pagesPerPass: 5, perMin: 10, maxWindowSec: 3600, catchUp: { chatType: 'p2p', pagesMax: 20, topicPages: 2 }, describes: false, timeUnit: 'ms' };
const place = { threadKey: TOP, root: `${ROOM}-m1`, replyTo: `${ROOM}-m1` }, replies = Array.from({ length: 6 }, (_, i) => msg(ROOM, `late${i}`, 6060 + i, 'brook', `${i === 3 ? 'urgent, ' : ''}late ${i}`, place)), before = Array.from({ length: 4 }, (_, i) => msg(ROOM, `before${i}`, 1.2 + i / 10, 'brook', `urgent, before ${i}`, place));
/** `n` topics of old, the question of each held */
const asks = (n) => Array.from({ length: n }, (_, i) => msg(ROOM, `q${i}`, 12 + i, 'ada', `question ${i}`, { threadKey: `${ROOM}-t${i}` })), answers = (n) => Array.from({ length: n }, (_, i) => msg(ROOM, `a${i}`, 6060 + i, 'brook', `urgent, answer ${i}`, { threadKey: `${ROOM}-t${i}`, root: `${ROOM}-q${i}`, replyTo: `${ROOM}-q${i}` }));
/** ten hours without the program: six replies in a topic of old, and `plain` other messages after them. That topic was never walked: of the four said before the one that is held none is. `topics` = so many replies
 *  instead, each in a topic of its own; `down` = for so long the line is gone when that search asks; `then` = so many minutes later, a reply of now */
const stop = async (E, tag, plain = 0, { refuse = null, more = 0, topics = 0, down = 0, pages = 2, size = 30, each = 5, then = 0 } = {}) => {
  const late = topics ? answers(topics) : replies, held = topics ? [...HELD, ...asks(topics)] : HELD, all = held.slice(), asked = []; let gone = null;
  const w = await world(E, tag, [`topics-${topics}`, [[ROOM, held, byLine(ROOM)]]], { cold: true, caps: { changeFeed: { ...FEED, pageSize: size, pagesPerPass: each, catchUp: { ...FEED.catchUp, topicPages: pages } } }, verbs: () => ({
    changes: async ({ from, to, pageToken, chatType, pageSize }) => {
      const hours = Math.round((to - from) / 3600e3); asked.push({ hours, chatType, at: w.now });
      if (down && hours > 1 && chatType !== 'p2p') { gone = gone || w.now; if (w.now - gone < down) throw new CH.ChannelError('transport', 'made up: no line', { retryable: true }); }
      if (refuse === 'many' && hours > 1 && chatType !== 'p2p') throw new CH.ChannelError('rate-limited', 'made up: too many', { retryable: true });
      if (refuse === 'token' && hours > 1 && pageToken) throw new CH.ChannelError('vendor-error', 'made up: that token', { retryable: true });
      if (refuse === 'range' && hours > 1 && chatType !== 'p2p') return { hits: [{ convId: ROOM, vendorId: `${ROOM}-m1`, at: T0 - 900 * MIN, updatedAt: null, threadKey: null, isP2p: false, fromId: 'x' }], more: false, pageToken: null, total: 1, malformed: 0 };
      const list = chatType === 'p2p' ? [] : inOrder(all).reverse().filter((x) => x.at >= from && x.at <= to), off = Number(pageToken) || 0, more = off + pageSize < list.length;
      return { hits: list.slice(off, off + pageSize).map((x) => ({ convId: ROOM, vendorId: x.vendorId, at: x.at, updatedAt: null, threadKey: x.threadKey || null, isP2p: false, fromId: x.author.id })), more, pageToken: more ? String(off + pageSize) : null, total: list.length, malformed: 0 };
    },
    threadHistory: async (_c, key, { anchor }) => { const list = inOrder(all).filter((x) => x.threadKey === key), i = list.findIndex((x) => x.vendorId === anchor); return { records: list.slice(i + 1), anchor: list.at(-1).vendorId, reachedAnchor: true, complete: true }; },
  }) });
  await followed(w); const run = async (n) => { for (let i = 0; i < n; i++) { w.now = (w.now || NOW) + 31e3; w.eng.tick(); await w.eng.idle(A); await w.eng.settleWakes(); } };   // each look and what it brought: half a minute lies between two
  await run(4); const first = asked.filter((x) => x.hours > 1 && x.chatType === null).length;
  all.push(...(topics ? [] : before), ...late, ...Array.from({ length: plain }, (_, i) => msg(ROOM, `plain${i}`, 6100 + i, 'ada', `plain ${i}`))); w.now += 600 * MIN; await run(8); if (more) await run(more);
  if (then) { for (let i = 0; i < 2; i++) { w.now += then * MIN / 2; await run(1); } all.push(msg(ROOM, 'now0', (w.now - T0) / MIN, 'brook', 'urgent, now', place)); await run(6); }
  const ids = fs.readFileSync(w.file[ROOM].log, 'utf8').split('\n').filter(Boolean).map((x) => JSON.parse(x).vendorId), card = w.eng.digest().adapters.find((a) => a.id === A) || {};
  const out = { first, wakes: w.woke.filter((x) => !x.stash).length, owed: Object.keys(w.row(ROOM).threadOwed || {}).length, came: late.filter((x) => ids.includes(x.vendorId)).length, asked: asked.filter((x) => x.hours > 1 && x.chatType === null).length, woken: w.woke.filter((x) => !x.stash).map((x) => (/before \d/.test(x.text) ? 'of old' : /late 3/.test(x.text) ? 'late' : 'other')).join(), line: CC.feedTopicsText(card.feed, { now: w.now }), later: CC.feedTopicsText(card.feed, { now: w.now + 25 * 3600e3 }), parked: !!(card.feed && card.feed.refused) || /parked/.test(J(card.feed && card.feed.mode)), last: asked.at(-1).hours };
  await w.end(); return out;
};

console.log('① the span before the last hour');
{
  const a = await stop(ENG, 'topics-w'), b = await stop(ENG, 'topics-many', 100), r = await stop(engineWith('topics-unasked', 'if (w.gap && decl.catchUp && decl.catchUp.topicPages &&', 'if (false &&'), 'topics-red');
  ok(a.first === 0 && a.asked === 1 && a.came === 6 && a.line === '', 'ten hours off: that span is asked for once more, one page, and the six replies in a topic of old come; a first run asks nothing of it', a);
  ok(a.woken === 'late', 'an agent that follows it hears of what was said during the stop; the older replies that the same walk brought wake nobody', a.woken);
  ok(b.asked === 2 && b.came === 0 && /^Not every message between .+ and .+ could be looked through for replies in threads\. Open a thread to load what it misses$/.test(b.line) && b.later === '', 'more than is looked through: it ends after its pages, and the account says so for a day', b);
  ok(r.asked === 0 && r.came === 0, 'RED, that span not asked: not one of the six comes', r);
  const k = await stop(ENG, 'topics-token', 100, { refuse: 'token', more: 24 }), kr = await stop(engineWith('topics-for-ever', 'if (!token) f.topics.run = 0;', 'if (!token) { f.topics.run = 0; f.topics.pages = 0; f.topics.fails = 0; }'), 'topics-token-red', 100, { refuse: 'token', more: 48 });
  ok(k.asked <= 4 && k.line && kr.asked > 8, `its second page refused each time: it ends after its pages, ${k.asked} calls, and says so. RED, counted anew from each first page: ${kr.asked} calls so far`, { k, kr });
  const g = await stop(ENG, 'topics-range', 0, { refuse: 'range', more: 4 });
  ok(g.asked === 1 && g.line && !g.parked && g.last <= 1, 'an answer from outside the span ends that search alone, asked once: the feed goes on with what is said now', g);
  const PANEL = fs.readFileSync(`${REPO}/src/lib/channels-panel.js`, 'utf8'), drawn = (txt) => /\n      const tl = chanCaps\.feedTopicsText\(a\.feed, \{ t, [^\n]*\n      if \(tl\) out\.push\(noteLine\('chan-sec-note', tl\)\);\n/.test(txt);
  ok(drawn(PANEL) && !drawn(anchored(PANEL, "      if (tl) out.push(noteLine('chan-sec-note', tl));\n", '', 'not drawn')), 'the account\'s card draws that line. RED, a card that does not');
  const full = Object.fromEntries(Array.from({ length: FD.THREAD_OWED_MAX - 2 }, (_, i) => [`live${i}`, 100])), fit = FD.topicsFit(full, new Map([['old1', 5], ['live0', 6], ['old2', 9], ['old3', 7]]));
  ok([...fit.take.keys()].join() === 'live0,old2,old3' && fit.dropped === 1 && FD.topicsFit(null, new Map([['x', 1]])).take.size === 1, 'a topic of the stop takes a free place, the newest first; none is taken from a reply of now', { take: [...fit.take.keys()], dropped: fit.dropped });
}

console.log('② one long stop, one wake');
{
  // two pages a look: one is for what is said now, one for that search, and a page of it names five of the twelve
  const many = { topics: 12, pages: 20, size: 5, each: 2, more: 24 };
  const a = await stop(ENG, 'topics-one', 0, many), s = await stop(engineWith('told-while-searched', '(at) => (s.marks || []).includes(at)) : feedStateOf(rec, t).on &&', '(at) => (s.marks || []).includes(at)) : false &&'), 'topics-one-red', 0, many);
  const o = await stop(engineWith('told-while-owed', 'return s.done ? t - (Number(s.doneAt)', 'return s.done ? s.done !== true && t - (Number(s.doneAt)'), 'topics-owed-red', 0, many);
  ok(a.came === 12 && a.wakes === 1 && a.owed === 0, 'twelve replies in twelve topics, named over several looks and read one after another: one wake, with the last of them', a);
  ok(s.came === 12 && s.wakes > 1, `RED, told while the search still goes on: ${s.wakes} wakes`, s);
  ok(o.came === 12 && o.wakes > 1, `RED, told while the row still owes some that it named: ${o.wakes} wakes`, o);
  const busy = { refuse: 'many', then: 80 }, m = await stop(ENG, 'topics-busy', 0, busy), mr = await stop(engineWith('held-without-end', ' && t - Number(s.to) < 2 * HEAR_HOLD_MS;', ';'), 'topics-busy-red', 0, busy);
  ok(m.asked > 8 && m.wakes === 1 && mr.wakes === 0, 'a search that only ever hears «too many» comes to no end: an hour after it began it holds nothing, and a reply of now is told at once. RED, held by it: that reply waits for an hour of its own', { m, mr });
}

console.log('③ a search that fails');
{
  const drop = { down: 90e3, more: 24 }, d = await stop(ENG, 'topics-drop', 0, drop), dr = await stop(withFeed('no-wait', 'Object.freeze([60e3, 5 * 60e3])', 'Object.freeze([0, 0])'), 'topics-drop-red', 0, drop);
  ok(d.asked === 3 && d.came === 6 && d.line === '', 'the line is gone for a minute and a half when that search asks: its third try finds all six, and the account has nothing to say', d);
  ok(dr.came === 0 && !!dr.line, 'RED, asked again at once: its three tries are spent before the line is back', dr);
  const left = { refuse: 'token', pages: 20, more: 40 }, t = await stop(ENG, 'topics-thrice', 100, left), tr = await stop(withFeed('no-end', 'const TOPICS_TRIES = 3,', 'const TOPICS_TRIES = 99,'), 'topics-thrice-red', 100, left);
  ok(t.asked === 6 && !!t.line, 'its second page refused three times, with seventeen pages left: it ends there, and says so', t);
  ok(tr.asked > 6, `RED, the failures not counted: ${tr.asked} calls so far`, tr);
}
report();
