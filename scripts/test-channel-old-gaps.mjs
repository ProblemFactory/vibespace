#!/usr/bin/env node
// test-channel-old-gaps.mjs — WHAT WAS LEFT OUT BEFORE THE HUB SAID SO (row B-7169, second half). Until 2.369.457 a catch-up of Lark or Slack ended at two hundred messages, and nothing on
// the row told of the others. The log itself tells most of it: such a walk wrote its pages newest first.
//   ① the rules alone: what a log tells, in the order the former program wrote it. Four whole pages are a walk that ended by its count, three one that met its place; a message that came
//      by itself meanwhile changes nothing; a log that was sorted since cannot tell. RED each: what was held is asked for at the end of the log; a quote is passed by; the page is
//      told by the setting of now; two messages of one instant end a page
//   ② ONE LOOK at each log, at the start: what is missing comes by the road of the new ones, each at its own place; nobody is woken, nothing is unread again; an agent gets one line. A row is
//      looked at once. RED: at every start anew
//   ③ where the log cannot tell, what is held is asked for once more and compared by id. Nothing missing: nothing written and nothing said (RED: said all the same). A message that stands
//      deep in a long log is known too (RED: handed over by the landing's own ids alone, it stands there twice). The row refused once its pages were written: it alone is written later
//      (RED: the pages asked once more are known by their ids, and it is told of fewer)
//   ④ so many calls a day, over a start too (RED: the start begins the day anew); a new stretch waits for none of that, one that waits after a fault neither (RED: for the whole day)
//   ⑤ THE KEPT FILES (row B-9692): a page of the keeping is exact on any log (RED each: read from the log's end; its parts read as they stand), and the pass that had said «done» comes back
//      once, for those conversations alone (RED: for all)
//   ⑥ the line on the account's card
//   ⑦ a topic nobody walked, of which one reply is held that came by itself: its first walk takes the newest page and does not stop at that one (RED: the replies before it stand nowhere)
//   ⑧ what the service refused for good is asked for again when the right to read comes back, and once a sign-in (RED: never); a sign-in that failed is none (RED: it is asked for nothing)
//   ⑨ THE MARK ON THE ROW (B-321f): a busy chat is opened, and so marked read, before the rest of the night lands. Those that name the person stand on the chat's row, each on its own day, until the
//      line that tells of them was seen and marked read (RED: nowhere), also of a stretch that never comes to its end (RED: for good)
//   ⑩ A ROW THAT CARRIED NOTHING LEAVES (主开发 r17654): the built-in Agents account has a row for each session the hub starts, and takes it out again with the session where nothing was ever said.
//      What a walk by itself writes on it says nothing of that (RED: the look's mark counts as carried; and so would any field that a walk writes tomorrow)
// Who hears of it, which comes first, and what goes wrong on the way: test-channel-old-gaps-told; the topics of a long stop: test-channel-stop-topics.
// The REAL engine and store over a folder; a scripted service (scripts/channel-old-gaps-world.mjs). In process; no vendor.
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import { checker } from './lib/check.mjs';
import { require, REPO, CH, M, ENG, ROOT, ST_SRC, ST_REL, J, MIN, T0, NOW, A, ROOM, msg, talk, byLine, world, until, engineWith } from './channel-files-world.mjs';
import { S, PURE, OWN_SRC, PURE_SRC, inOrder, withOwn, withRules, scene as nightScene, NIGHT as MISSED } from './channel-stretch-world.mjs';
import { over, sixADay, said, walked, HELD, NIGHT, ALL, WAS, id, scene } from './channel-old-gaps-world.mjs';

const { ok, report } = checker();
const AA = require(`${REPO}/src/attachment-auto.js`), FO = require(`${REPO}/src/channel-focus.js`), HP = require(`${REPO}/src/server/channels-history-pager.js`), CC = require(`${REPO}/src/channel-caps.js`);
const tells = (log, page = 50, R = S, more = {}) => { const t = R.traces({ page, ...more }); for (const r of log) t.feed(r); return t.told(); };
const span = (g) => (g ? `${g.quiet ? 'quiet ' : ''}${String(g.from.id).replace(`${ROOM}-`, '')} ${String(g.to.id).replace(`${ROOM}-`, '')}` : '');

console.log('① what a log tells');
{
  const a = tells(walked(HELD, NIGHT));
  ok(a.gaps.length === 1 && span(a.gaps[0]) === 'm11 n0800' && a.blind === null, 'a night of a thousand: four whole pages, each older than the one before. From the last message held then to the oldest of the fourth page', a);
  const met = tells(walked(HELD, NIGHT.slice(0, 150))), short = tells(walked(HELD, NIGHT.slice(0, 180)));
  ok(!met.gaps.length && !met.blind && short.gaps.map(span).join() === 'quiet m11 n0000', 'three pages: that walk met its place, nothing is missing. A fourth that is not full: it may have, so that is asked by id and not said', { met, short });
  const two = tells(walked(walked(HELD, NIGHT.slice(0, 400)), NIGHT.slice(400)));
  ok(two.gaps.map(span).join() === 'm11 n0200,n0399 n0800', 'two such nights: two of them', two.gaps.map(span));
  const pushed = said(1, 5000, 'p'), by = tells(walked(HELD, NIGHT, { by: { 1: pushed } }).concat(said(3, 5100, 'q')));
  ok(by.gaps.length === 1 && span(by.gaps[0]) === 'm11 n0800', 'a message that came by itself between two of its pages, and others since, change nothing', by);
  const part = tells(walked([...HELD, ...NIGHT.slice(900, 931)], NIGHT.filter((_, i) => i < 900 || i > 930)));
  ok(part.gaps.map(span).join() === 'm11 n0769', 'thirty of them had come by themselves before: still one walk', part.gaps.map(span));
  const late = tells([...walked(HELD, NIGHT), msg(ROOM, 'late', 3.5, 'ada', 'late')]), gone = tells([...walked(HELD, NIGHT.slice(0, 150)), msg(ROOM, 'late', 3.5, 'ada', 'late')]);
  ok(late.gaps.map(span).join() === 'm11 n0800' && !gone.gaps.length, 'one old message by itself behind a walk is no page of it', { late, gone });
  const sorted = tells(inOrder(walked(HELD, NIGHT))), small = tells(inOrder(walked(HELD, NIGHT.slice(0, 150))));
  ok(!sorted.gaps.length && span(sorted.blind) === 'm0 n0999' && !small.blind, 'sorted since, it cannot tell: from its first message to its last; one of two hundred or fewer needs no asking', { sorted, small });
  const wide = tells(walked(HELD, NIGHT, { page: 200 }), 200);
  ok(!wide.gaps.length && span(wide.blind) === 'm0 n0999', 'nor where a page was two hundred: a walk of one page leaves no trace', wide);
  const mixed = tells(walked(inOrder([...HELD, ...said(300, 20, 'e')]), said(1000, 400, 'z')));
  ok(mixed.gaps.map(span).join() === 'e0299 z0800' && span(mixed.blind) === 'm0 e0299', 'in order up to where such a walk began: that first part cannot tell, the walk does', mixed);
  // what each former find would do to it
  const RULES = (tag, from, to) => M.load(PURE, anchored(PURE_SRC, from, to, tag), tag), later = [...walked(HELD, NIGHT), ...said(2000, 5000, 'since')], lost = tells(later, 50, RULES('held-at-the-end', "{ low: to, was: from } = r.blocks.at(-1)", "to = r.blocks.at(-1).low, from = held(to)"));
  ok(tells(later).gaps.map(span).join() === 'm11 n0800' && lost.gaps.map(span).join() !== 'm11 n0800', 'two thousand messages since the walk change nothing: what was held is asked for while its page is read. RED, asked for at the end: that gap is gone for good', { now: tells(later).gaps.map(span), lost: lost.gaps.map(span) });
  const L = NIGHT.map((x, i) => (i % 20 === 7 ? { ...x, replyTo: `${ROOM}-m3`, threadKey: `${ROOM}-m3`, root: `${ROOM}-m3` } : x)), topic = Array.from({ length: 30 }, (_, i) => msg(ROOM, `t${i}`, -500 + i, 'ada', 'in a topic', { threadKey: 'omt_1', root: `${ROOM}-m2`, replyTo: `${ROOM}-m2` })), LARK = { apart: true, quotes: true };
  const quoted = tells(walked(HELD, L, { by: { 1: topic } }), 50, S, LARK), noQuote = tells(walked(HELD, L, { by: { 1: topic } }), 50, S, { apart: true });
  ok(quoted.gaps.map(span).join() === 'm11 n0800' && noQuote.gaps.map(span).join() === 'quiet m11 n0800', 'a quote stands in the listing of a Lark chat, so it counts on its page; the replies of a topic came by a walk of their own and do not. RED, a quote passed by: that page is not full, and nobody is told', { quoted, noQuote });
  const slack = { raw: { subtype: 'thread_broadcast' }, threadKey: 'a', root: 'a', replyTo: 'a' };
  ok(S.listed(slack) && !S.listed({ ...slack, raw: {} }) && S.listed({ ...slack, raw: {} }, true) && !S.listed({ threadKey: 'omt', root: 'a', replyTo: 'a' }, true) && S.listed({ threadKey: 'a' }), 'a Slack reply that was shown in the channel too stands in its listing, the others do not');
  const other = tells(walked(HELD, NIGHT), 100), third = tells(walked(HELD, NIGHT, { page: 15 })), thirty = tells(walked(HELD, NIGHT, { page: 30 })), half = tells(walked(HELD, NIGHT.slice(0, 60), { page: 15 }));
  ok(other.gaps.map(span).join() === 'm11 n0800' && third.gaps.map(span).join() === 'm11 n0790' && thirty.gaps.map(span).join() === 'quiet m11 n0790' && !half.gaps.length, 'a page is as long as the walk made it, whatever the setting says now: fifty, or the fifteen that Slack gives some; of another length it is asked by id. A walk of four short pages met its place', { other, third, thirty, half });
  const pair = NIGHT.map((x, i) => (i % 50 === 20 ? { ...x, vendorId: NIGHT[i + 1].vendorId } : i % 50 === 21 ? { ...x, at: NIGHT[i - 1].at, vendorId: NIGHT[i - 1].vendorId } : x)), one0 = RULES('one-instant', 'if (b && p.at >= b.high.at &&', 'if (b && cmp(p, b.high) > 0 &&');
  ok(tells(walked(HELD, pair)).gaps.map(span).join() === 'm11 n0800' && tells(walked(HELD, pair), 50, one0).gaps.map(span).join() !== 'm11 n0800', 'two messages of one instant, in the service\'s order, stay on their page. RED, told by their ids: the walk falls apart', tells(walked(HELD, pair), 50, one0).gaps.map(span));
  const strays = tells([...ALL, ...[5, 4, 3, 2].map((i) => msg(ROOM, `stray${i}`, i + 0.5, 'ada', 'by itself'))]);
  ok(!strays.gaps.length, 'four old messages one by one, each older than the one before, are no walk', strays);
  const f = (list, told, since = 1) => S.filedOld(list, { ...told, since }), one = f([], a)[0];
  ok(one.old === true && one.n === 0 && !one.quiet && one.calls >= 14 && one.calls <= 20 && S.callsLeft(one) === one.calls && S.callsLeft({ ...one, to: { at: one.from.at + (one.to.at - one.from.at) / 2, id: 'x' } }) <= Math.ceil(one.calls / 2), 'on the row: one old stretch, and about how many calls it takes, fewer as it is walked', one);
  const linked = f([], a, T0 + 300 * MIN);
  ok(linked[0].from.at === T0 + 300 * MIN && linked[0].from.id === null && f([], a, T0 + 5000 * MIN).length === 0, 'what was said before the account was linked was not missed', linked);
  const nine = Array.from({ length: 9 }, (_, i) => ({ from: { at: T0 + i * 1000 * MIN, id: `a${i}` }, to: { at: T0 + (i * 1000 + 500) * MIN, id: `b${i}` } })), many = f([], { gaps: nine });
  ok(many.length === S.OLD_MAX && span(many[0]) === 'a0 b4' && many[0].joined && !many[1].joined && S.OLD_MAX < S.MAX, 'five at most: the oldest become one, what lies between them known by its id, and there is room for new ones beside them', many.map(span));
  const blinded = f([], { gaps: nine, blind: { from: { at: T0 - 5000 * MIN, id: 'first' }, to: { at: T0 - 10 * MIN, id: 'last' } } });
  ok(blinded.length === S.OLD_MAX && blinded.map(span).slice(0, 2).join() === 'quiet first last,a0 b5' && !blinded[1].quiet, 'the piece that cannot tell stays by itself: what the log told is said, that piece is not', blinded.map(span));
  const eight = Array.from({ length: 8 }, (_, i) => ({ from: { at: T0 + (20000 + i * 1000) * MIN, id: `c${i}` }, to: { at: T0 + (20500 + i * 1000) * MIN, id: `d${i}` }, top: { at: T0 + (20500 + i * 1000) * MIN, id: `d${i}` }, n: 0 })), full = f(eight, { gaps: nine.slice(0, 1) }), two8 = f(eight.slice(1), { gaps: nine.slice(0, 2) });
  ok(full.length === 8 && full.filter((s) => s.old).map(span).join() === 'a0 b0' && full.filter((s) => !s.old).map(span)[0] === 'c0 d1' && two8.length === 8 && two8.filter((s) => s.old).map(span).join() === 'a0 b1', 'past eight two of one kind become one: a new one never waits for the day of the old ones, nor takes their calls', { full: full.map(span), two8: two8.map(span) });
  const now1 = { from: { at: T0 + 200 * MIN, id: 'x' }, to: { at: T0 + 700 * MIN, id: 'y' }, top: { at: T0 + 700 * MIN, id: 'y' }, n: 0 };
  ok(f([now1], sorted).length === 2 && f([now1], sorted).find((s) => s.old).to.id === 'x', 'what a walk of now has left is brought by that one, and asked for once', f([now1], sorted).map(span));
  ok(S.nextOf([one, { ...now1 }]).to.id === 'y' && S.nextOf([one], null, { old: false }) === null && S.nextOf([one, { ...one, quiet: true, to: now1.to }]) === one, 'the next one: a new stretch before every old one, and what the log told before a newer piece that it could not tell; none where the day of the old ones is spent');
  ok(S.restOf([one], 0, 5000) === 5000 && S.restOf([one, { ...now1, again: 60 }], 0, 5000) === 60 && S.restOf([{ ...now1, state: 'done' }], 0, 5000) === null, 'how long until one of them is due: the day of the old ones holds no new one');
  const no = (s, code, stays = true) => S.failed([s], { start: one.to, code, stays }).list, hush = { ...one, quiet: true }, shut = no(hush, 'forbidden');
  ok(no(one, 'forbidden')[0].state === 'ended' && shut[0].state === 'ended' && S.spots({ stretches: shut }).length === 0 && no(hush, 'not-supported').length === 0 && no({ ...hush, tries: S.TRIES_MS.length }, null, false).length === 0, 'a refusal that stays: an old one is named as not to be had; a quiet one is said nowhere, for nobody knows that anything is missing. It stands on the row where a right may come back, and goes where none can', shut);
}

console.log('② one look at each log, and what it tells is brought');
{
  const w = await scene(ENG, 'told', 'former', WAS, ALL); await w.follow(); await w.start();
  const g = w.gaps(), card = w.eng.digest().adapters.find((a) => a.id === A) || {};
  ok(w.log().length === 212 && g.length === 1 && g[0].old && g[0].from.id === `${ROOM}-m11` && g[0].to.id === id(800) && w.v.asked.length === 0, 'the start looks at the log, a read and no call: the stretch stands on the row', { g, asked: w.v.asked.length });
  ok(card.missed && card.missed.days === 1 && card.missed.perDay === 480, 'the account says that it runs, and about how long', card.missed);
  ok((await w.spots()).some((s) => s.before === id(800) && s.state === 'open'), 'its spot is said as a new one is', await w.spots());
  await w.looks(); const h = w.holds(), done = w.gaps()[0] || {}, lines = w.woke.filter((x) => x.stash).map((x) => x.text);
  ok(h.n === 1012 && h.missing === 0 && h.twice === 0 && done.state === 'done' && done.n === 800, `the other eight hundred come, each once, for ${w.v.asked.length} calls`, { h, done });
  ok(w.row(ROOM).unread === 0 && !w.woke.some((x) => !x.stash), 'nobody is woken; what a person had read past is not unread again', { unread: w.row(ROOM).unread });
  ok(lines.length === 1 && /^800 earlier messages in «[^»]+» \(files\), missed between .* and .*, were brought; 80 match your rule\./.test(lines[0]), 'an agent that follows it gets one line, free', lines);
  ok(!(w.eng.digest().adapters.find((a) => a.id === A) || {}).missed, 'the line on the account goes when nothing is left', null);
  const asked = w.v.asked.length; await w.eng.markRead(A, ROOM, null, { seen: [id(800)] }); await w.again(); await w.looks();
  ok(w.v.asked.length === asked && w.gaps().length === 0, 'the next start looks at nothing', { asked, then: w.v.asked.length }); await w.end();
  const r = await scene(withOwn('looks-again', 'if (!en || en.looked) {', 'if (!en) {'), 'told-red', 'former', WAS, ALL); await r.start(); await r.looks(); const n = r.v.asked.length; await r.eng.markRead(A, ROOM, null, { seen: [id(800)] }); await r.again(); await until(() => r.gaps().some((s) => s.old), 200); await r.looks();
  ok(r.v.asked.length > n, `RED, looked at anew: ${r.v.asked.length - n} calls more at every start`, { n, then: r.v.asked.length }); await r.end();
}

console.log('③ where the log cannot tell');
{
  const quiet = async (E, tag, name, log) => {
    const w = await scene(E, tag, name, log, ALL); await w.follow({ all: true }); await w.start(); const spots = (await w.spots()).length, open = w.gaps().map(span).join(); await w.looks();
    const out = { open, spots, ...w.holds(), asked: w.v.asked.length, writes: w.writes.filter(Boolean).join(), over: w.writes.length, done: w.gaps().map((s) => `${s.state} ${s.n}`).join(), lines: w.woke.length }; await w.end(); return out;
  };
  const a = await quiet(ENG, 'sorted', 'sorted', inOrder(WAS)), b = await quiet(ENG, 'whole', 'whole', ALL);
  ok(a.open === 'quiet m0 n0999' && a.spots === 0 && a.missing === 0 && a.twice === 0 && a.n === 1012, 'sorted since: all that is held is asked for once more, without a word, and what is missing is written', a);
  ok(a.done === 'done 800' && a.lines === 1, 'then it is said how many came, there and to the agent', a);
  ok(b.asked >= 20 && b.over === 0 && b.done === '' && b.lines === 0 && b.n === 1012, `nothing was missing: ${b.asked} calls, the log is written over not once, and nobody reads a word of it`, b);
  const rowRefused = async (E, tag) => {
    const w = await scene(E, tag, 'sorted', inOrder(WAS), ALL), ix = w.eng.store.index, real = ix.update; await w.follow({ all: true }); await w.start(); let n = 0;
    ix.update = async (fn, o) => { if (o && o.durable && ++n === 2) throw Object.assign(new Error('made up'), { code: 'store-blocked' }); return real.call(ix, fn, o); };   // the first landing is held whole: the second one writes
    await w.looks(); const out = { ...w.holds(), asked: w.v.asked.length, done: w.gaps().map((s) => `${s.state} ${s.n}`).join(), lines: w.woke.length }; await w.end(); return out;
  };
  const c = await rowRefused(ENG, 'row-late'), cr = await rowRefused(over(anchored(OWN_SRC, 'hand.wrote = w; countOwed(rec, convId); throw err;', 'countOwed(rec, convId); hands.delete(rec.id); throw err;', 'the pages once more'), 'row-late-red'), 'row-late-red-w');
  ok(c.done === 'done 800' && c.missing === 0 && c.twice === 0 && c.asked === a.asked && c.lines === 1, 'its row is refused once two hundred stand in the log: the row alone is written later, and all eight hundred are told', c);
  ok(cr.missing === 0 && cr.done !== 'done 800', `RED, the pages asked once more: they are known by then, and it is said «${cr.done}»`, cr);
  const row = { stretches: [{ from: { at: 1, id: 'a' }, to: { at: 9, id: 'b' }, top: { at: 9, id: 'b' }, n: 0, old: true, quiet: true }] }, loud = M.load(PURE, anchored(PURE_SRC, 'read(en).filter((s) => !s.quiet).map(', 'read(en).map(', 'said anyway'), 'said-anyway');
  ok(S.spots(row).length === 0 && loud.spots(row).length === 1, 'RED, said all the same: a spot stands where maybe nothing is missing');
  // deep in a long log, that is in no order there: more behind it than the store knows by heart, more before it than a landing reads of the log's head
  const ST = require(`${REPO}/${ST_REL}`), deep = [...Array.from({ length: 280 }, (_, i) => msg(ROOM, `head${i}`, i, 'ada', 'x'.repeat(9e3))), msg(ROOM, 'early', 20000, 'ada', 'a later one that came first'), ...said(60, 400, 'mid'), ...said(8100, 1000, 'tail')], page = deep.slice(291, 331), gone = msg(ROOM, 'never', 420.5, 'ada', 'never held');
  const st = ST.createChannelStore({ dir: `${M.dir}/deep`, log: { log() {}, warn() {}, error() {} } }); await st.appendRecords(A, ROOM, deep);
  const left = (await st.notHeldAsync(A, ROOM, [...page, gone])).map((x) => x.vendorId).join(), r1 = await st.prependRecordsAsync(A, ROOM, page); st.close && await st.close();
  ok(left === gone.vendorId, 'a page out of the depth of a long log: what stands there is known, the one that is missing is found', left);
  ok(r1.appended === page.length, `RED, handed over unasked: ${r1.appended} messages stand there twice`, r1);
}

console.log('④ so many calls a day');
{
  const day = async (src, tag) => {
    const w = await scene(over(src, tag), `${tag}-w`, 'former', WAS, ALL); await w.start(); const wait = await w.till(3600e3), first = w.v.asked.length, held = w.log().length;
    await w.again(); const wait2 = await w.till(3600e3), then = w.v.asked.length;
    // a night comes while the old one waits for its day
    w.v.said = [...ALL, ...said(600, 2000, 'late')]; w.v.fault = true; w.now = (w.now || NOW) + MIN; const read = await w.eng.refresh(A, ROOM); await w.till(3600e3); const late = w.log().filter((x) => /-late/.test(x.vendorId)).length, old = w.log().filter((x) => /-n\d/.test(x.vendorId)).length;
    await w.looks(); const out = { wait, first, held, wait2, then, late, old, read: read.ok, ...w.holds() }; await w.end(); return out;
  };
  const d = await day(sixADay('short-day-rules'), 'short-day'), r = await day(sixADay('no-count-rules', anchored(OWN_SRC, 'oldSpent(rec); }', '}', 'counted nowhere')), 'no-count');
  ok(d.first === 6 && d.wait > 20 * 3600e3 && d.held > 212, 'the calls of a day are spent: what came is written, and the rest waits for the next one', d);
  ok(d.then === 6 && d.wait2 > 20 * 3600e3, 'a start in between does not begin the day anew', d);
  ok(d.late === 600 && d.old < 1000, 'a new stretch does not wait for it, nor does one that waits a minute after a fault', d);
  ok(d.missing === 0 && d.twice === 0, 'day by day all of it comes', d);
  ok(r.first > 6, `RED, counted nowhere: ${r.first} calls at once`, r);
  const x = await day(sixADay('whole-day-rules', anchored(OWN_SRC, 'const ms = Stretch.restOf(list, now(), day.left > 0 ? 0 : Math.max(1000, day.ms));', 'const ms = day.left > 0 ? Stretch.restOf(list, now()) : Math.max(1000, day.ms);', 'the day for all of them')), 'whole-day');
  ok(x.late < 600, `RED, all of them wait for that day: ${600 - x.late} messages of the night are not there yet`, x);
}

console.log('⑤ the kept files');
{
  // a long thread brought late: more than a window of its old replies stand at the log's end, and what was said last stands before them
  const long = Array.from({ length: 300 }, (_, i) => msg(ROOM, `old${String(i).padStart(3, '0')}`, -600 + i, 'ada', 'x'.repeat(9e3), { threadKey: `${ROOM}-long`, root: `${ROOM}-m0`, replyTo: `${ROOM}-m0` })), LOG = [...HELD, ...NIGHT.slice(0, 300), ...long];
  // …and one whose parts stand in no order at all: a part of old replies alone between two halves, some of one instant with what was said, a line that was cut
  const TANGLE = [...said(260, 60, 'early').map((x) => ({ ...x, text: 'y'.repeat(9e3) })), ...long.slice(0, 260).map((x) => ({ ...x, text: 'x'.repeat(18e3) })), ...said(20, 500, 'then').map((x, i) => ({ ...x, at: i < 10 ? x.at : long[i].at })), ...long.slice(260), msg(ROOM, 'huge', 330.5, 'ada', 'z'.repeat(25e5)), ...said(30, 200, 'mid')];
  const pages = async (X, tag, log, more = {}) => {
    const st = X.createChannelStore({ dir: `${M.dir}/${tag}`, log: { log() {}, warn() {}, error() {} } }); await st.appendRecords(A, ROOM, log);
    const ids = []; let before = null, beforeId = null, n = 0, road = null; const { torn = false, ...o } = more; if (torn) fs.appendFileSync(st.logPath(A, ROOM), '{"vendorId":"cut","at":');
    for (; n < 60; n++) { if (torn && n === 3) await st.appendRecords(A, ROOM, [msg(ROOM, 'now', 9000, 'ada', 'said meanwhile')]); const p = await st.readKeepPageSettled(A, ROOM, { before, beforeId, limit: 50, ...o }); road = road || p.road; if (!p.records.length) break; ids.push(...p.records.map((x) => x.vendorId).reverse()); before = p.records[0].at; beforeId = p.records[0].vendorId; }
    st.close && await st.close(); return { n: ids.length, once: new Set(ids).size === ids.length, right: ids.join() === inOrder(log).map((x) => x.vendorId).reverse().join(), road };
  };
  const ST = require(`${REPO}/${ST_REL}`), g = await pages(ST, 'keep-long', LOG);
  ok(g.right && g.once && g.n === LOG.length, 'the pages of the keeping hand every message once, newest first, though a long thread stands behind them', g);
  const RX = M.load(ST_REL, anchored(ST_SRC, ".filter((p) => before === null || p.oldest <= (Number(before) || 0)).sort((x, y) => y.newest - x.newest);", '.slice(-1);', 'the last window alone'), 'last-window'), r = await pages(RX, 'keep-long-red', LOG);
  ok(!r.right && r.n < LOG.length, `RED, read from the log's end: ${LOG.length - r.n} messages stand on no page`, r);
  const t = await pages(ST, 'keep-tangle', TANGLE, { torn: true }), RP = M.load(ST_REL, anchored(ST_SRC, '.sort((x, y) => y.newest - x.newest);', ';', 'the parts as they stand'), 'as-they-stand'), s = await pages(RP, 'keep-tangle-red', TANGLE, { torn: true });
  ok(t.right && t.once && t.n === TANGLE.length && !s.right, 'whatever order its parts stand in, with two messages of one instant in two of them, one that is longer than a part, a line that was cut, and one said between two pages. RED, the parts read as they stand: messages are passed by', { t, s: { n: s.n, right: s.right } });
  const p = await pages(ST, 'keep-ordered', NIGHT, { again: true }), q = await pages(ST, 'keep-again', LOG, { again: true });
  ok(p.n === 0 && p.road === 'passed' && q.right, 'the pass that comes back once: a conversation that was read right answers nothing at its first page; the other is read whole', { p, q });
  // the account's own state
  const place = (k, c) => ({ start: k, c }), was = { v: 3, pass: null, owed: null, queued: null, retry: null, round: 4, mb: 200, by: 'update' };
  const s0 = AA.keepStep(AA.keepRead(was), { t: 'start' }), s1 = AA.keepStep(s0.state, { t: 'take', place: place(1, 0) }), s2 = AA.keepStep(s1.state, { t: 'page', place: place(1, 1), done: false }), s3 = AA.keepStep(s2.state, { t: 'page', place: place(1, 2), done: true });
  ok(s0.asks.take && s1.state.pass.again === true && s1.state.pass.from === null && s2.state.pass.again === true && AA.keepRead(JSON.parse(J(s2.state))).pass.again === true, 'an account whose pass had said «done» is given one more, which knows what it is, over a start too', s1.state);
  ok(!s3.asks.take && s3.state.again === 'done' && !AA.keepStep(AA.keepRead(JSON.parse(J(s3.state))), { t: 'start' }).asks.take, 'at its end it is done for good', s3.state);
  const o1 = AA.keepStep({ ...was, owed: { from: 900, to: 800 } }, { t: 'take', place: place(1, 0) }), o2 = AA.keepStep(o1.state, { t: 'page', place: place(1, 1), done: true }), nw = AA.keepStep(null, { t: 'start' }), nt = AA.keepStep(nw.state, { t: 'take', place: place(1, 0) });
  ok(!o1.state.pass.again && o1.state.pass.to === 800 && o2.asks.take && nw.state.again === 'done' && !nt.state.pass.again, 'what is owed otherwise goes first; an account made new, whose whole history is still to come, needs none', { o1: o1.state, nw: nw.state });
  // the walk over two conversations: only the one that was not read right hands anything
  const handed = async (again) => {
    const st = ST.createChannelStore({ dir: `${M.dir}/keep-pass-${again}`, log: { log() {}, warn() {}, error() {} } }); await st.appendRecords(A, ROOM, LOG); await st.appendRecords(A, 'fine', NIGHT.slice(0, 200).map((x) => ({ ...x, convId: 'fine' })));
    await st.index.update(() => { for (const [c, t] of [[ROOM, NIGHT[299].at], ['fine', NIGHT[199].at]]) Object.assign(st.index.entry(A, c), { title: c, lastAt: t }); });
    const pager = HP.createHistoryPager({ index: st.index, pageOf: HP.coldPageOf(st), page: 50 }), by = {}; let pl = HP.startPlace(NOW), done = false, n = 0;
    for (; n < 200 && !done; n++) { const s = await pager.step(A, { from: null, again }, pl); for (const x of s.records || []) by[s.convId] = (by[s.convId] || 0) + 1; pl = s.place; done = s.done; }
    st.close && await st.close(); return { done, long: by[ROOM] || 0, fine: by.fine || 0 };
  };
  const ha = await handed(true), hw = await handed(false);
  ok(ha.done && ha.long === LOG.length && ha.fine === 0, 'that pass over the account: the conversation behind a long thread is handed whole, one that was read right not at all', ha);
  ok(hw.done && hw.fine === 200, `RED, without the word: ${hw.fine} messages of the other are looked through again`, hw);
}

console.log('⑥ the line on the account');
{
  const w = (a) => CC.missedLineText({ enabled: true, auth: { state: 'connected' }, missed: { days: 9, perDay: 480 }, ...a });
  ok(w() === 'Fetching messages missed earlier — about 9 days (at most 480 requests a day).' && w({ missed: { days: 1, perDay: 480 } }) === 'Fetching messages missed earlier — less than a day (at most 480 requests a day).', 'that it runs, and about how long', w());
  ok(w({ enabled: false }) === 'Messages missed earlier wait: this account is turned off.' && w({ auth: { state: 'vault-locked' } }) === 'Messages missed earlier wait: the vault is locked.' && /sign in to this account again/.test(w({ auth: { state: 'needs-reauth' } })), 'a hold that a person must lift is said by its name');
  const c = (n, a) => w({ missed: { days: n, perDay: 480, checking: true }, ...a });
  ok(c(9) === 'Checking whether messages were missed earlier — about 9 days (at most 480 requests a day).' && /^Checking whether .* less than a day/.test(c(1)) && c(9, { enabled: false }) === '', 'of none of it is it known that anything was missed: the line says no more than that');
  ok(w({ missed: null }) === '' && w({ missed: { days: 0 } }) === '' && CC.missedLineText(null) === '', 'nothing left: no line');
  const PANEL = fs.readFileSync(`${REPO}/src/lib/channels-panel.js`, 'utf8'), drawn = (txt) => /\n  const missed = \(\) => \{ const text = chanCaps\.missedLineText\(a, \{ t \}\); return text \? \[noteLine\('chan-sec-note', text\)\] : \[\]; \};/.test(txt) && txt.split('out.push(...missed());').length === 3;
  ok(drawn(PANEL) && !drawn(anchored(PANEL, '\n  out.push(...missed());\n', '\n', 'not drawn')), 'the card draws it, of an account that is on and of one that is off. RED, a card that does not');
}

console.log('⑦ a topic of which one reply came by itself');
{
  const KEY = `${ROOM}-topic`, ROOT = msg(ROOM, 'root', 20, 'ada', 'the question', { threadKey: KEY }), R = Array.from({ length: 120 }, (_, i) => msg(ROOM, `r${String(i).padStart(3, '0')}`, 30 + i, 'brook', `an answer ${i}`, { threadKey: KEY, root: ROOT.vendorId, replyTo: ROOT.vendorId }));
  /** `n` replies at the service, listed from the newest back; the one at `held` stands in the log */
  const lone = async (E, tag, n, held) => {
    let walk = null, calls = 0;
    const w = await world(E, tag, ['topics', [[ROOM, HELD, byLine(ROOM)]]], { cold: true, verbs: () => ({ threadHistory: async (_c, _k, { anchor, limit, initialMax = null, stopAt = null, stopTime = null }) => {
      calls++; if (!walk || walk.newest !== anchor) walk = { stop: stopAt || anchor, time: Number(stopTime) || 0, end: n, newest: null, n: 0, max: stopTime ? Infinity : initialMax || 200 };
      const k = walk, page = R.slice(Math.max(0, k.end - limit), k.end), i = page.findLastIndex((x) => x.vendorId === k.stop || x.at < k.time), fresh = page.slice(i + 1); k.end -= page.length; k.n += fresh.length; if (!k.newest && fresh.length) k.newest = fresh.at(-1).vendorId;
      const done = i >= 0 || k.end <= 0 || k.n >= k.max; if (done) walk = null;
      return { records: fresh, anchor: k.newest || k.stop, reachedAnchor: done, complete: done, ...(done && i < 0 && k.end > 0 ? { bounded: true } : {}) };
    } }) });
    await w.eng.store.appendRecords(A, ROOM, [ROOT, R[held]]);
    const got = () => new Set(fs.readFileSync(w.file[ROOM].log, 'utf8').split('\n').filter((x) => x.includes('-r')).map((x) => JSON.parse(x).vendorId).filter((x) => /-r\d/.test(x))).size;
    const r = await w.eng.threadRefresh(A, ROOM, ROOT.vendorId), out = { ok: r.ok, calls, got: got(), gaps: ((await w.eng.threadRead(A, ROOM, ROOT.vendorId, { limit: 200 })).gaps || []).map((g) => g.before) };
    w.now = NOW + 5 * MIN; await w.eng.pass(A, { force: true }); Object.assign(out, { then: got(), left: ((await w.eng.threadRead(A, ROOM, ROOT.vendorId, { limit: 200 })).gaps || []).length }); await w.end(); return out;
  };
  const a = await lone(ENG, 'lone-w', 40, 20), b = await lone(ENG, 'lone-far', 120, 10), r = await lone(engineWith('stops-at-the-lone-one', 'const first = !past && !onward', 'const first = false && !onward'), 'lone-red', 40, 20);
  ok(a.ok && a.calls === 1 && a.got === 40 && !a.gaps.length, 'its first walk brings the newest page, those said before the one that is held among them: one call', a);
  ok(b.got === 51 && b.gaps.join() === R[70].vendorId && b.then === 110 && b.left === 0, 'where that page does not reach the one that is held, the thread says that replies are missing between the two, and the hub brings them', b);
  ok(r.got === 20 && !r.gaps.length, `RED, stopped at it: ${40 - r.got} replies are not there, and nothing says so`, r);
}

console.log('⑧ a right that comes back');
{
  const back = async (E, tag) => {
    const w = await scene(E, tag, 'former', WAS, ALL), said = () => w.gaps().map((s) => s.state || 'open').join(), pass = async () => { w.now = (w.now || NOW) + 10 * MIN; await w.eng.pass(A, { force: true }); await w.looks(); };
    w.v.shut = 'older'; await w.start(); await w.looks(); const out = { ended: said(), asked: w.v.asked.length };
    await pass(); out.still = `${said()} ${w.v.asked.length - out.asked}`;
    Object.assign(w.eng.adapterRecords().adapters[0], { lastAuthAt: (w.now += MIN), lastAuthError: 'made up: it was cancelled' }); await pass(); out.failed = `${said()} ${w.v.asked.length - out.asked}`;
    Object.assign(w.eng.adapterRecords().adapters[0], { lastAuthAt: (w.now += MIN), lastAuthError: null }); await pass(); await pass(); out.signedIn = `${said()} ${w.v.asked.length - out.asked}`;
    w.v.shut = 'all'; await pass(); w.v.shut = null; await pass(); await pass(); Object.assign(out, { then: said(), missing: w.holds().missing }); await w.end(); return out;
  };
  const a = await back(ENG, 'back-w'), r = await back(engineWith('never-again', 'if (stretches.readAgain(rec, en, refusedOf(en))) askAgain = true;', ''), 'back-red');
  ok(a.ended === 'ended' && a.asked === 1 && a.still === 'ended 0', 'refused for good, it is named so; the conversation being read as before asks nothing again', a);
  ok(a.failed === 'ended 0', 'a sign-in that failed gave no right: nothing is asked', a);
  ok(a.signedIn === 'ended 1', 'the account signed in anew: once more, and once only', a);
  ok(a.then === 'done' && a.missing === 0, 'the conversation refused, then read again: it is asked for and comes whole', a);
  ok(r.then === 'ended' && r.missing > 0, `RED, never asked again: ${r.missing} stay missing`, r);
}

console.log('⑨ the mark on the row');
{
  const marks = async (E, tag) => {
    const w = await nightScene(E, tag, MISSED), at = MISSED.at(-1).at + MIN, row = () => w.eng.digest({ keys: [`${A}/${ROOM}`] }).conversations[0], n = () => FO.atYouOf(row(), at), raw = () => FO.atYouOf(w.row(ROOM), at);
    await w.catch(); const out = { first: n() }; await w.eng.markRead(A, ROOM); out.opened = n(); await w.looks(); const r = row(), g = w.gaps()[0] || {};
    Object.assign(out, { late: n(), raw: raw(), unread: r.unread, days: (r.atYouLate || []).join() === MISSED.filter((x, i) => i < 800 && x.mentions && x.mentions.length).map((x) => x.at).join(), listed: FO.candidateOf(w.row(ROOM), null, at) && !!FO.attentionRowOf(r, at), gone: FO.atYouOf(r, at + 25 * 3600e3) });
    await w.eng.markRead(A, ROOM); out.unseen = n(); await w.restart(); out.start = n(); await w.eng.markRead(A, ROOM, null, { seen: [g.top && g.top.id] }); out.seen = n(); out.field = 'atYouLate' in w.row(ROOM); await w.end(); return out;
  };
  const m = await marks(ENG, 'row-mark'), r = await marks(withRules('row-mark-nowhere', 'const late = times(...list.map((s) => s.named));', 'const late = [];'), 'row-mark-red');
  ok(m.first === 2 && m.opened === 0 && m.late === 8 && m.raw === 8 && m.unread === 0, 'two of those that came at once name the person, and the opening of the chat marks them read; of the rest eight do, and the chat\'s row says so, though nothing is unread', m);
  ok(m.days && m.listed && m.gone === 0, 'each with its own day: the row stands among what needs the person, and no longer than a day after they were said', m);
  ok(m.unseen === 8 && m.start === 8 && m.seen === 0 && !m.field, 'a Mark read before the line was seen leaves the mark, a start too; the first one after it takes it off', m);
  ok(r.late === 0 && r.first === 2, 'RED, not written beside the stretch: the row says nothing of those eight', r);
  /** four pages came, two of them naming the person, and the service refuses the rest for good */
  const halfway = async (E, tag) => {
    const w = await nightScene(E, tag, MISSED), at = MISSED.at(-1).at + MIN, n = () => FO.atYouOf(w.row(ROOM), at); await w.catch(); await w.eng.markRead(A, ROOM);
    w.v.refuse = (i) => (i > 4 ? new CH.ChannelError('forbidden', 'made up', { retryable: false }) : null); await w.looks(); const s = S.spots(w.row(ROOM))[0] || {}, out = { says: `${s.state} ${s.n} ${s.you}`, late: n() };
    await w.eng.markRead(A, ROOM, null, { seen: [s.key, `${s.key}@1`] }); out.other = n(); await w.eng.markRead(A, ROOM, null, { seen: [`${s.key}@2`] }); out.seen = n(); const t = S.spots(w.row(ROOM))[0] || {}; out.stays = `${t.state} ${t.n} ${t.you}`; await w.end(); return out;
  };
  const h = await halfway(ENG, 'row-mark-ended'), hr = await halfway(engineWith('row-mark-for-good', 'Stretch.markedRead(was, seen)', "Stretch.markedRead(was, seen.filter((x) => !x.includes('@')))"), 'row-mark-ended-red');
  ok(h.says === 'ended 200 2' && h.late === 2 && h.other === 2 && h.seen === 0 && h.stays === h.says, 'one that never comes to its end: once its line was seen with that number, the mark goes and the line stays; a line that told of fewer takes nothing off', h);
  ok(hr.late === 2 && hr.seen === 2, 'RED, taken off with a finished line alone: that chat stands among what needs the person until the day is over', hr);
  const p = (at, id) => ({ at, id }), one = (i, more) => ({ from: p(i * 100 + 1, `a${i}`), to: p(i * 100 + 50, `b${i}`), top: p(i * 100 + 50, `b${i}`), n: 1, ...more }), two = S.bounded([...Array.from({ length: 9 }, (_, i) => one(i, { you: 1, named: [i * 100 + 20] }))])[0], en = {};
  S.put(en, [two]); const both = J(en.atYouLate); S.put(en, []);
  const full9 = S.bounded([one(0, { state: 'done', you: 1, named: [20] }), one(1, { state: 'done' }), ...Array.from({ length: 7 }, (_, i) => one(i + 2, {}))]).map((s) => s.to.id).join();
  ok(full9 === 'b0,b2,b3,b4,b5,b6,b7,b8', 'past eight a finished one that names nobody goes before an older one that does', full9);
  ok(two.you === 2 && both === '[20,120]' && !('stretches' in en) && !('atYouLate' in en), 'two that become one keep the days of both; no stretch, no mark', { two, both, en });
}

console.log('⑩ a session in which nothing was said takes its row with it');
{
  /** two sessions of the hub's own begin, their rows are walked twice as a hub's tick does, and both end; in one of them something had been said */
  const ended = async (E, tag) => {
    const live = [{ cid: 'c-brief', name: 'Brief', groups: ['T-a'] }, { cid: 'c-said', name: 'Said', groups: ['T-a'] }], dir = `${ROOT}/${tag}`; fs.mkdirSync(dir, { recursive: true });
    const eng = E.create({ dataDir: dir, env: {}, broadcast: () => {}, log: { log() {}, warn() {}, error() {} }, liveSessions: () => live }), row = (c) => eng.store.index.peek(`agents/${c}`), moved = async () => { eng.membershipChanged(); await eng.rosterPass(); };
    await moved(); const born = Object.keys(row('c-brief') || {});
    for (let i = 0; i < 2; i++) await eng.pass('agents', { force: true });
    const r = row('c-brief') || {}, out = { born: born.length > 0, walked: Number(r.walkedAt) > 0, wrote: Object.keys(r).filter((k) => !born.includes(k)) };
    await eng.store.index.update(() => { const s = eng.store.index.entry('agents', 'c-said'); s.lastAt = NOW; s.unread = 1; });
    live.length = 0; await moved();
    out.brief = row('c-brief') === null ? 'gone' : 'stays'; out.said = Number((row('c-said') || {}).unlistedAt) > 0 ? 'marked' : 'gone'; await eng.stop(); return out;
  };
  const e = await ended(ENG, 'bare-row'), word = await ended(engineWith('bare-row-look', "'walkedAt', 'looked', ...Object.keys(ROSTER_BIRTH)", "'walkedAt', ...Object.keys(ROSTER_BIRTH)"), 'bare-row-look-red');
  const any = await ended(engineWith('bare-row-any', 'if (firstWalk) en.looked = 1;', 'if (firstWalk) en.looked = en.tomorrow = 1;'), 'bare-row-any-red');
  ok(e.born && e.walked && e.wrote.includes('looked') && e.brief === 'gone' && e.said === 'marked', 'its row was walked, with all that a walk writes, and leaves the index when it ends; one that carried a message is marked and stays', e);
  ok(word.walked && word.brief === 'stays', "RED, the look's mark taken for something it carried: the row stays for good, and so does that of every session", word);
  ok(any.wrote.includes('tomorrow') && any.brief === 'stays', 'RED, a walk that writes a field the list does not name: this leg says so, whatever its name', any);
}
report();
