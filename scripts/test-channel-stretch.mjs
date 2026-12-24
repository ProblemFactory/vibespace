#!/usr/bin/env node
// test-channel-stretch.mjs — WHAT A CATCH-UP LEFT OUT IS BROUGHT, AND SAID AT ITS SPOT UNTIL THEN (row B-7169). Lark and Slack give a catch-up two hundred messages at most,
// newest first: after a night of a thousand the other eight hundred were asked by nobody and told to nobody.
//   ① a night of a thousand: the first two hundred come at once, the spot between stands in the window's page and in an agent's read; then the rest is brought behind
//      everything else, each once, at its own place; nobody is woken, the unread count and the mark of who is named are true, an agent that follows it gets one line.
//      A Mark read takes the words away, once a person saw them. RED: no stretch left. Who spoke since stays in front of who spoke then; a thread that began among them is found. A red each
//   ② the program ends between the log and the row, or with pages in its hand: nothing twice, nothing missing, and all of it told, counted and marked. RED: what
//      stood in the log already is told to nobody; a page that stands deep in the log is written again. The hub ends between two pages of a catch-up, and more than two
//      hundred are said until it starts: all of them come. The computer sleeps between two pages: the walk goes on (RED: the page is asked as a new one, and the rest is lost)
//   ③ the old place is gone at the service: the end is judged by the time. RED: by the message
//   ④ a topic of Lark's: three hundred missed replies, one pushed meanwhile; a walk cut half way says so in the thread. RED: the walk stops at the newest reply held.
//      Cut, it goes on where it was though others came, one that nobody told of is looked for by the next, three passes that bring it no further end it, and «load
//      older» buries nothing. The hub's own walk takes five pages a pass; what «load older» brought past the spot is owed no more. A red each
//   ⑤ the rules alone: eight at most, then the two oldest become one; a page that moves nothing down ends; where a spot is drawn
// What the service, the disk and a push do to it: test-channel-stretch-refusals. The REAL engine and store over a folder; a scripted service that gives what Lark and
// Slack give (scripts/channel-stretch-world.mjs). In process; no vendor.
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import { checker } from './lib/check.mjs';
import { require, CH, M, ENG, ENG_SRC, ENG_REL, ST_SRC, PL_SRC, MIN, T0, NOW, A, ROOM, AG, UNREAD, msg, until, overStore, overPlaces, engineWith } from './channel-files-world.mjs';
import { S, PURE, PURE_SRC, withOwn, withRules, night, NIGHT, id, scene } from './channel-stretch-world.mjs';

const { ok, report } = checker();
const { ChannelError } = CH;

console.log('① a night of a thousand messages');
{
  const w = await scene(ENG, 'night', NIGHT), follows = await w.follow();
  const r = await w.catch(), first = w.holds(), gap = w.gaps()[0] || null; await w.eng.settleWakes();
  const woke = w.heard(), un0 = w.row(ROOM).unread;
  ok(follows && r.ok && first.n === 212 && first.missing === 800 && un0 === UNREAD + 200, 'the catch-up brings the newest two hundred, as before', { r, first, un0 });
  ok(gap && w.gaps().length === 1 && gap.from.id === `${ROOM}-m11` && gap.from.at === T0 + 11 * MIN && gap.to.id === id(800) && gap.n === 0, 'and leaves a stretch on the row: from the last message held before to the first one held after', gap);
  const up = await w.page({ before: T0 + (60 + 810) * MIN, beforeId: id(810) }), ag = await w.eng.readForAsync(AG, A, ROOM, { limit: 200 }), at = ag.records.findIndex((x) => x.gapBefore);
  ok(up.gaps.length === 1 && up.gaps[0].before === id(800) && up.gaps[0].from === T0 + 11 * MIN && up.gaps[0].to === T0 + 860 * MIN && up.gaps[0].state === 'open', 'a page of the window names the spot: before which message, from when to when', up.gaps);
  ok(at >= 0 && ag.records[at].vendorId === id(800) && /^\(messages from 2026-12-01 09:11Z to 2026-12-01 23:20Z are still being brought/.test(ag.records[at].gapBefore) && ag.records.filter((x) => x.gapBefore).length === 1, 'an agent that reads it meets the same words at the same spot', at >= 0 ? ag.records[at].gapBefore : null);
  const ends = (await w.eng.readForAsync(AG, A, ROOM, { limit: 5, beforeAt: T0 + 500 * MIN })).records;
  ok(ends.length === 5 && /are still being brought/.test(ends.at(-1).gapAfter || '') && ends.slice(0, -1).every((x) => !x.gapAfter), 'a read of what was said before an instant inside it ends with the same words', ends.at(-1));
  const writes = []; const real = w.eng.store.prependRecordsAsync; w.eng.store.prependRecordsAsync = async (...a) => { const o = await real(...a); writes.push(o.appended); return o; };
  const looks = await w.looks(), h = w.holds(), row = w.row(ROOM), done = w.gaps()[0] || null;
  ok(h.n === 1012 && h.missing === 0 && h.twice === 0 && h.inOrder, `then the other eight hundred come, each once, at their own places (${looks} looks)`, h);
  ok(w.v.asked.length === 17 && writes.join() === '200,200,200,200', `for ${w.v.asked.length} requests, and the log is written over ${writes.length} times: four pages at a time`, { asked: w.v.asked.length, writes });
  ok(w.waits.every((x) => x >= 0) && w.waits.filter((x) => x >= 1500).length >= w.v.asked.length, 'one page at a time, in the background share', w.waits.slice(0, 8));
  ok(row.unread === UNREAD + 1000 && row.lastAt === NIGHT.at(-1).at, 'they are counted unread, and the row stays where it stood: its last message is the newest one', { unread: row.unread });
  ok(row.atYouAts.length === 10 && NIGHT.filter((_, i) => i % 100 === 50).every((x) => row.atYouAts.includes(x.at)) && row.atYouLast.at === NIGHT[950].at, 'the ten that name the person are counted among those that do, each at its own time; the newest of them stays the one that is quoted', { n: row.atYouAts.length, last: row.atYouLast });
  ok(done && done.state === 'done' && done.n === 800 && done.to.id === id(0), 'the stretch is whole and says how many came', done);
  const say = w.heard(), line = say.lines[0] || '';
  ok(woke.turns === 1 && say.turns === 0, 'the agent was woken once, by the news; what was brought later wakes nobody', { woke: woke.turns, say: say.turns });
  ok(say.lines.length === 1 && /^800 earlier messages in «[^»]+» \(files\), said from .* to .* while this computer was not reading, were brought; 80 match your rule\. Read them: vibespace-channels read files\/room --before-at \d+$/.test(line), 'one line for it, free, with its next turn: how many came, how many match its rule, how to read them', say.lines);
  ok(!/ada|brook|said \d|urgent/i.test(line.replace(/«[^»]+»/, '')), '…with the conversation by its own title, no one who spoke in it and no word of a message', line);
  const spot = (await w.page({ before: T0 + 71 * MIN, beforeId: id(11) })).gaps;
  ok(spot.length === 1 && spot[0].state === 'done' && spot[0].n === 800 && spot[0].before === id(0) && spot[0].to === T0 + 860 * MIN && spot[0].you === 8, 'the spot now says that eight hundred were brought later, and that eight of them name the person', spot);
  await w.eng.markRead(A, ROOM, null, { seen: [spot[0].key] });
  ok(w.gaps().length === 0 && w.row(ROOM).unread === 0 && !(await w.page()).gaps.length, 'a Mark read of one who saw them takes the words away', w.row(ROOM).stretches);
  ok(!w.timers.some((x) => x.key.startsWith('stretch:')) && (await w.catch()).ok && w.gaps().length === 0, 'nothing is asked any more, and the next catch-up leaves none', w.timers.length);
  await w.end();
  // a long thread was brought meanwhile: its old replies stand behind everything else in the log, more than one window of them
  const counts = async (E, tag) => {
    const x = await scene(E, tag, NIGHT.slice(0, 400)); await x.follow(); await x.catch(); await x.eng.settleWakes(); x.heard();
    await x.eng.store.appendRecords(A, ROOM, Array.from({ length: 260 }, (_, i) => msg(ROOM, `old${i}`, -600 + i, 'ada', 'x'.repeat(9e3), { threadKey: `${ROOM}-long`, root: `${ROOM}-m0`, replyTo: `${ROOM}-m0` })));
    await x.looks(); const said = (x.heard().lines[0] || '').replace(/^.* brought(.*?)\. Read them.*$/, '$1'); await x.end(); return said;
  };
  const ct = await counts(ENG, 'counts'), ctr = await counts(withOwn('counts-the-last-lines', 'engineCtx.askedApart(rec.id, convId, { limit: 200, before: at.at, beforeId: at.id })', '{ limit: 200, before: at.at, beforeId: at.id }'), 'counts-red');
  ok(ct === '; 20 match your rule', "how many match is counted over the messages as they were said, though a long thread's old replies stand behind them", ct);
  ok(ctr !== ct, `RED, over the last lines of the log: «${ctr}»`, ctr);
  const red = await scene(engineWith('leaves-none', 'if (r.bounded && r.complete && !firstWalk)', 'if (false && r.bounded)'), 'night-red', NIGHT);
  await red.catch(); await red.looks(); const rh = red.holds(), rg = (await red.page({ before: T0 + 870 * MIN })).gaps;
  ok(rh.missing === 800 && !rg.length, `RED, no stretch left: ${rh.missing} messages are missing and nothing says so`, { rh, rg });
  await red.end();
  // the rows' other facts: who spoke, and the threads of the conversation, whose index stands already and is full
  const many = NIGHT.map((x, i) => (i >= 800 ? x : { ...x, author: { ...x.author, id: `u-p${i % 40}`, name: `Old ${i % 40}` }, ...(i === 100 ? { threadKey: `${ROOM}-late` } : i === 101 ? { threadKey: `${ROOM}-late`, root: id(100), replyTo: id(100) } : {}) }));
  const facts = async (E, tag) => {
    const w = await scene(E, tag, many, { limits: { records: 205 } }); await w.catch(); await w.eng.threadRead(A, ROOM, `${ROOM}-m9`, { limit: 10 });
    await w.looks(); const th = await w.eng.threadRead(A, ROOM, id(100), { limit: 10 }), out = { n: w.holds().n, first: w.row(ROOM).authors.slice(0, 2).map((x) => x.id).sort().join(), authors: w.row(ROOM).authors.length, thread: th.code || 'ok' }; await w.end(); return out;
  };
  const f = await facts(ENG, 'facts'), fr = await facts(withOwn('old-in-front', ', { behind: true })', ')'), 'facts-authors'), ft = await facts(overPlaces(anchored(PL_SRC, '.slice(-room) : []), ...inside];', '.slice(-room) : [])];', 'a page inside'), 'page-inside'), 'facts-thread');
  ok(f.n === 1012 && f.first === 'u-ada,u-brook' && f.authors === 30, 'forty who spoke in that night push nobody out who spoke since', f);
  ok(f.thread === 'ok', 'a thread that began among them is found, though the index of the threads stood before they came', f);
  ok(fr.first !== 'u-ada,u-brook' && ft.thread === 'thread-not-loaded', 'RED each: put in front, they do; a page that lands in the middle not taken into the index, the thread is «not loaded»', { fr, ft });
}

console.log('② the program ends on the way');
{
  const cut = async (E, tag) => {
    const w = await scene(E, tag, NIGHT); await w.catch();
    // four pages written into the log, the row not: the program ends there
    const real = w.eng.store.index.update; let stop = false;
    w.eng.store.index.update = (fn, o) => (stop && o && o.durable ? new Promise(() => { stop = 'held'; }) : real.call(w.eng.store.index, fn, o));
    stop = true; const p = w.looks(); await until(() => stop === 'held'); void p;
    const out = { log: w.log().length, says: w.gaps()[0] && w.gaps()[0].to.id };
    w.v.asked.length = 0; await w.again(); await w.looks(); await until(() => w.row(ROOM).unread === UNREAD + 1000, 100); Object.assign(out, w.holds(), { n: w.log().length, stretch: w.gaps()[0] || null, unread: w.row(ROOM).unread, marks: w.row(ROOM).atYouAts.length, asked: w.v.asked.length }); await w.end(); return out;
  };
  const g = await cut(ENG, 'cut'), red = await cut(withOwn('told-to-nobody', "const known = hand.records.filter((r) => !came.has(String(r.vendorId)) && Number(r.at) > hand.from.at)", 'const known = []'), 'cut-red');
  ok(g.log === 412 && g.says === id(800) && g.n === 1012 && g.twice === 0 && g.missing === 0 && g.inOrder, 'four pages stand in the log and the row does not know it: asked once more after the start, and nothing stands twice', g);
  ok(g.stretch && g.stretch.state === 'done' && g.stretch.n === 800 && g.unread === UNREAD + 1000 && g.marks === 10, '…the stretch is whole, and what the row says of it is true: how many came, how many are unread, how many name the person', g);
  ok(red.n === 1012 && red.stretch.n === 600 && red.unread === UNREAD + 800 && red.marks === 8, 'RED, those that stood there already are told to nobody: two hundred came without a word', red);
  // the same, deeper in the log than what the store knows by heart: 2 MiB of older messages before it, eight thousand newer ones behind it
  const deep = async (E, tag) => {
    const w = await scene(E, tag, []), put = (list) => w.eng.store.appendRecords(A, ROOM, list), long = 'x'.repeat(60e3);
    for (let i = 0; i < 40; i += 10) await put(Array.from({ length: 10 }, (_, k) => msg(ROOM, `long${i + k}`, 20 + i + k, 'ada', long)));
    const mid = Array.from({ length: 200 }, (_, i) => msg(ROOM, `mid${String(i).padStart(3, '0')}`, 100 + i, 'ada', `mid ${i}`)); await put(mid.filter((_, i) => i % 4));
    for (let i = 0; i < 8100; i += 900) await put(Array.from({ length: 900 }, (_, k) => msg(ROOM, `new${i + k}`, 400 + (i + k) / 10, 'brook', 'new')));
    const o = await w.eng.store.prependRecordsAsync(A, ROOM, mid), ids = w.log().map((x) => x.vendorId), out = { appended: o.appended, fresh: (o.fresh || []).length, twice: ids.length - new Set(ids).size, inOrder: ids.filter((x) => x.includes('-mid')).join() === mid.map((x) => x.vendorId).join() }; await w.end(); return out;
  };
  const dg = await deep(ENG, 'deep'), dr = await deep(overStore(anchored(ST_SRC, 'if (c < 0) out.push(JSON.stringify(page[fi])); else if (page[fi].vendorId) stand.add(String(page[fi].vendorId));', 'out.push(JSON.stringify(page[fi]));', 'what stands is written again'), 'writes-again'), 'deep-red');
  ok(dg.appended === 50 && dg.fresh === 50 && dg.twice === 0 && dg.inOrder, 'a page of which most stands deep in the log: the fifty that do not are written, each at its place', dg);
  ok(dr.twice === 150, `RED, not looked at where it lands: ${dr.twice} messages stand twice`, dr);
  const w = await scene(ENG, 'in-hand', NIGHT); await w.catch(); await w.asks(3); const had = w.log().length;
  await w.again(); await w.looks(); const h = w.holds();
  ok(had === 212 && h.missing === 0 && h.twice === 0 && w.gaps()[0].n === 800, 'with pages in its hand that were not written: they are asked once more', { had, h });
  await w.end();
  // the hub ends between two pages of a catch-up itself, which keeps what it has in hand; four hundred and fifty more are said until it starts
  const d = await scene(ENG, 'dropped', NIGHT.slice(0, 150)), real = d.v.history; let open = null, calls = 0;
  d.v.history = async (c, o) => { if (++calls === 2) await new Promise((r) => { open = r; }); return real(c, o); };
  const p = d.catch().catch(() => {}); await until(() => open); d.eng.stop(); open(); await p;
  const kept = d.log().length; d.v.said.push(...NIGHT.slice(150, 600)); await d.restart(); d.eng.start(); await d.eng.pass(A, { force: true }); await d.catch(); const gap = d.gaps()[0] || {}; await d.looks(); const dh = d.holds();
  ok(kept === 12 && (gap.from || {}).id === `${ROOM}-m11` && dh.missing === 0 && dh.twice === 0 && d.gaps()[0].state === 'done' && d.gaps()[0].n === 400, 'it ends between two pages of a catch-up, and more than two hundred are said until it starts: nothing of the first half was written, and all six hundred come', { kept, gap, dh });
  await d.end();
  // the computer sleeps between two pages. An adapter that is not told that the walk goes on begins a new one from the newest message in hand: nothing is newer, and it calls that complete
  const slept = async (E, tag) => {
    const x = await scene(E, tag, NIGHT), page = x.v.history;
    x.v.history = async (c, o) => (o.goesOn || o.anchor === `${ROOM}-m11` ? page(c, o) : { records: [], anchor: o.anchor, reachedAnchor: true, complete: true, newestFirst: true });
    await x.catch(); await x.looks(); const out = { ...x.holds(), gaps: x.gaps().length }; await x.end(); return out;
  };
  const s = await slept(ENG, 'slept'), sr = await slept(engineWith('asked-as-new', 'anchor: r.anchor || opts.anchor, goesOn: true };', 'anchor: r.anchor || opts.anchor };'), 'slept-red');
  ok(s.missing === 0 && s.twice === 0, 'the computer sleeps between two pages of a catch-up: the walk goes on where it was', s);
  ok(sr.missing === 950 && sr.gaps === 0, `RED, the next page asked like a first one: ${sr.missing} messages are missing and nothing says so`, sr);
  // …and where the adapter does not know that walk any more: what is in hand is written, and the next catch-up brings the rest
  const l = await scene(ENG, 'walk-lost', NIGHT), first = l.v.history; let n = 0; l.v.history = async (c, o) => { if (++n === 2) throw CH.walkLost(); return first(c, o); };
  await l.catch(); const inHand = l.log().length; await l.catch(); await l.looks(); const lh = l.holds();
  ok(inHand === 62 && lh.missing === 0 && lh.twice === 0, 'a walk that the adapter does not know any more: what came is written, and the next catch-up brings the rest', { inHand, lh }); await l.end();
}

console.log('③ the old place is gone at the service');
{
  const gone = async (E, tag) => {
    const w = await scene(E, tag, [...night(200, -300, 'old'), ...NIGHT.slice(0, 400)]); w.v.said = w.v.said.filter((x) => x.vendorId !== `${ROOM}-m11`);
    await w.catch(); const at = w.gaps()[0] || null; await w.looks(60); const out = { at, asked: w.v.asked.length, state: (w.gaps()[0] || {}).state || null, came: w.log().filter((x) => x.vendorId.includes('-n')).length, older: w.log().filter((x) => x.vendorId.includes('-old')).length }; await w.end(); return out;
  };
  const g = await gone(ENG, 'gone'), red = await gone(withRules('by-the-message', 'const past = (r) => num(r.at) < num(from.at) || ', 'const past = (r) => '), 'gone-red');
  ok(g.at && g.at.from.at === T0 + 11 * MIN && g.state === 'done' && g.came === 400 && g.older === 0 && g.asked === 5, 'the end is judged by the time: the walk stops there', g);
  ok(red.older > 0, `RED, judged by the message alone: ${red.older} messages older than the old place are brought`, red);
}

console.log('④ a topic of three hundred missed replies');
{
  const KEY = `${ROOM}-topic`, ROOT = msg(ROOM, 'root', 20, 'ada', 'the question', { threadKey: KEY });
  const reply = (i) => msg(ROOM, `r${String(i).padStart(4, '0')}`, 30 + i, 'brook', `an answer ${i}`, { threadKey: KEY, root: ROOT.vendorId, replyTo: ROOT.vendorId });
  const ALL = Array.from({ length: 1430 }, (_, i) => reply(i));
  /** Lark's own way: from the newest reply back, to `stopAt` or `stopTime`, and two hundred at most where no time is named */
  const lark = (n) => { const t = { n, walk: null, calls: 0, refuse: 0, cost: 0, more: [], on: null }; t.read = async (_c, _k, { anchor, limit, initialMax = null, stopAt = null, stopTime = null }) => {
    if (++t.calls === t.refuse) throw new ChannelError('transport', 'made up', { retryable: true });
    if (t.on) await t.on();
    const list = [...ALL.slice(0, t.n), ...t.more];
    if (!t.walk || t.walk.newest !== anchor) t.walk = { stop: stopTime ? stopAt : stopAt || anchor, time: Number(stopTime) || 0, end: list.length, newest: null, n: 0, max: stopTime ? Infinity : initialMax || 200 };
    const w = t.walk, page = list.slice(Math.max(0, w.end - limit), w.end), i = page.findLastIndex((x) => x.vendorId === w.stop || x.at < w.time), fresh = page.slice(i + 1);
    w.end -= page.length; w.n += fresh.length; if (!w.newest && fresh.length) w.newest = fresh.at(-1).vendorId;
    const done = i >= 0 || w.end <= 0 || w.n >= w.max; if (done) t.walk = null;
    return { records: fresh, anchor: w.newest || w.stop, reachedAnchor: done, complete: done, ...(done && i < 0 && w.end > 0 ? { bounded: true } : {}) };
  }; return t; };
  const topic = async (E, tag, { refuse = 0 } = {}) => {
    const t = lark(30), w = await scene(E, tag, [], { verbs: { threadHistory: t.read } });
    await w.eng.store.appendRecords(A, ROOM, [ROOT, ...ALL.slice(0, 30)]); w.now = T0 + 70 * MIN; const one = await w.eng.threadRefresh(A, ROOM, ROOT.vendorId);
    w.now = NOW; t.n = 330; await w.push(ROOM, ALL[329]); await until(() => w.log().some((x) => x.vendorId === ALL[329].vendorId));   // the last one comes by itself, before anybody asks
    if (refuse) t.refuse = t.calls + refuse;
    const r = await w.eng.threadRefresh(A, ROOM, ROOT.vendorId), th = await w.eng.threadRead(A, ROOM, ROOT.vendorId, { limit: 200 }), ag = (await w.eng.readThreadFor(AG, A, ROOM, ROOT.vendorId)) || {};
    const n = () => new Set(w.log().filter((x) => x.vendorId.includes('-r0')).map((x) => x.vendorId)).size, out = { one: one.ok, r: r.code || 'ok', got: n(), gaps: th.gaps || [], agent: (ag.records || []).filter((x) => x.gapBefore).map((x) => [x.vendorId, x.gapBefore]) };
    w.now += 5 * MIN; await w.eng.pass(A, { force: true }); const after = await w.eng.threadRead(A, ROOM, ROOT.vendorId, { limit: 200 });
    Object.assign(out, { then: n(), gapsThen: after.gaps || [], count: after.thread.count }); await w.end(); return out;
  };
  const g = await topic(ENG, 'topic'), c = await topic(ENG, 'topic-cut', { refuse: 3 }), red = await topic(engineWith('newest-reply-held', 'const hole = onward ? null : cut0', 'const hole = true ? null : cut0'), 'topic-red');
  ok(g.one && g.r === 'ok' && g.got === 330 && g.count === 330 && !g.gaps.length, 'one of three hundred was pushed and stands alone: the walk goes back to where the last one ended, and brings them all', g);
  ok(c.r === 'transport' && c.got === 131 - 1 && c.gaps.length === 1 && c.gaps[0].before === ALL[230].vendorId && c.gaps[0].from === ALL[29].at && c.gaps[0].state === 'open', 'its third page is refused: the thread says from when to when replies are missing, right before the oldest one that came', { r: c.r, got: c.got, gaps: c.gaps });
  ok(c.then === 330 && !c.gapsThen.length, 'the hub goes on by itself, and the words are gone', { then: c.then, gaps: c.gapsThen });
  /** a topic held up to its thirtieth reply and walked then, `n` said since: the last of them was pushed */
  const missed = async (E, tag, n) => {
    const t = lark(30), w = await scene(E, tag, [], { verbs: (_x, deps) => ({ threadHistory: (...a) => { deps.meter(t.cost); return t.read(...a); } }) });
    await w.eng.store.appendRecords(A, ROOM, [ROOT, ...ALL.slice(0, 30)]); w.now = T0 + 70 * MIN; await w.eng.threadRefresh(A, ROOM, ROOT.vendorId); w.now = NOW; t.n = n; t.calls = 0;
    await w.push(ROOM, ALL[n - 1]); await until(() => w.log().some((x) => x.vendorId === ALL[n - 1].vendorId));
    const held = () => new Set(w.log().map((x) => x.vendorId)), missing = () => { const h = held(); return [...ALL.slice(0, n), ...t.more].filter((x) => !h.has(x.vendorId)).length; };
    const gaps = async () => (await w.eng.threadRead(A, ROOM, ROOT.vendorId, { limit: 200 })).gaps || [], pass = async (min = 5) => { w.now += min * MIN; await w.eng.pass(A, { force: true }); };
    return { t, w, missing, gaps, pass };
  };
  // another comes by itself while the walk is cut, and one before it that no push told of
  const meanwhile = async (E, tag) => {
    const { t, w, missing, pass } = await missed(E, tag, 330); t.refuse = 4; await w.eng.threadRefresh(A, ROOM, ROOT.vendorId); const was = t.calls;
    const at = (x) => Math.round((NOW - T0) / MIN) + x, [p, q] = [msg(ROOM, 'r9001', at(1), 'brook', 'told', { threadKey: KEY, root: ROOT.vendorId, replyTo: ROOT.vendorId }), msg(ROOM, 'r9000', at(0.5), 'brook', 'not told', { threadKey: KEY, root: ROOT.vendorId, replyTo: ROOT.vendorId })];
    t.more = [q, p]; w.now = NOW + MIN; await w.push(ROOM, p); await until(() => w.log().some((x) => x.vendorId === p.vendorId));
    await pass(4); const out = { calls: t.calls - was, left: missing() }; w.now += 10 * MIN; await w.eng.threadRefresh(A, ROOM, ROOT.vendorId); out.then = missing(); await w.end(); return out;
  };
  const m1 = await meanwhile(ENG, 'topic-on'), m2 = await meanwhile(engineWith('from-the-newest-again', '!older && cut0 && cut0.newest || anchor', 'anchor'), 'topic-on-red'), m3 = await meanwhile(engineWith('as-of-its-end', 'asOf = Number(cut0.began);', ';'), 'topic-asof-red');
  ok(m1.calls === 4 && m1.left === 1 && m2.calls === 5, `another reply came while the walk was cut: it goes on where it was, ${m1.calls} pages. RED, it begins at the newest again: a whole pass of ${m2.calls}`, { m1, m2 });
  ok(m1.then === 0 && m3.then === 1, 'one that nobody told of, said after that walk began: the next walk still looks for it. RED, the walk stamped with its end: it is passed over for good', { m1, m3 });
  // fourteen hundred, and a listing that cannot be taken up again: a pass ends before it is through, and the next begins at the newest once more
  const endless = async (E, tag) => { const { t, w, gaps, pass } = await missed(E, tag, 1430), anew = async (min) => { t.walk = null; await pass(min); }; await w.eng.threadRefresh(A, ROOM, ROOT.vendorId); const n = []; for (let i = 0; i < 6; i++) { await anew(); n.push(t.calls); } const out = { n, gaps: await gaps() };
    w.now += 10 * MIN; t.walk = null; await w.eng.threadRefresh(A, ROOM, ROOT.vendorId); for (let i = 0; i < 4; i++) await anew(10); out.opened = t.calls - n.at(-1); await w.end(); return out; };
  const e1 = await endless(ENG, 'topic-far'), e2 = await endless(engineWith('without-an-end', 'const THREAD_IDLE_MAX = 3;', 'const THREAD_IDLE_MAX = Infinity;'), 'topic-far-red');
  ok(e1.n.join() === '25,45,65,85,85,85' && e1.gaps.length === 1 && e1.gaps[0].state === 'ended' && e1.gaps[0].code === 'too-far' && /are missing: the hub stopped asking for them \[too-far\]\)$/.test(S.agentLine(e1.gaps[0])), 'passes that bring it no further end it (the first of five pages, those after it of twenty), and the spot says that the hub stopped asking', e1);
  const e3 = await endless(engineWith('owed-by-the-old-walk', 'if (tooFar && Feed.owedSatisfied((en.threadOwed || {})[key], landed.began,', 'if (tooFar && Feed.owedSatisfied((en.threadOwed || {})[key], landed.asOf,'), 'topic-far-opened-red');
  ok(e1.opened === 20 && e3.opened > 60, `opened by a person after that: asked once more, twenty pages, and then no more. RED, what is owed judged by the walk of before: every pass asks again (${e3.opened})`, { e1, e3 });
  ok(e2.n.at(-1) === 125, `RED, no end: every pass asks twenty pages again (${e2.n.at(-1)} so far)`, e2);
  // a pass is four pages here. After three of them the listing is let go (a start): the next ones begin at the newest reply again and have that way to go once more
  const SHORT = anchored(ENG_SRC, 'const MAX_PAGES = 20;', 'const MAX_PAGES = 4;', 'four pages a pass');
  const again = async (E, tag) => { const { t, w, missing, gaps, pass } = await missed(E, tag, 1430); await w.eng.threadRefresh(A, ROOM, ROOT.vendorId); await pass(); await pass(); t.walk = null; for (let i = 0; i < 14 && missing(); i++) await pass(); await pass(); const out = { left: missing(), calls: t.calls, gaps: await gaps() }; await w.end(); return out; };
  const a1 = await again(M.load(ENG_REL, SHORT, 'four-a-pass'), 'topic-short'), a2 = await again(M.load(ENG_REL, anchored(SHORT, '(below(cut0.end) ? 0 : 1)', '1', 'every pass counted'), 'four-a-pass-red'), 'topic-short-red');
  ok(a1.left === 0 && !a1.gaps.length, `a listing begun again on the way: passes that go further down than the one before are on their way, and it is brought whole (${a1.calls} pages)`, a1);
  ok(a2.left > 0 && (a2.gaps[0] || {}).code === 'too-far', `RED, each of them counted as one that brings nothing: ${a2.left} replies are «not to be had»`, a2);
  // the minute's budget ends the walk; a person presses «load older», and that one comes past the spot
  const pressed = async (E, tag, { named = false } = {}) => {
    const { t, w, missing } = await missed(E, tag, 330), follows = await w.follow([{ kind: 'keyword', value: 'answer' }]);
    t.cost = 300; const r = await w.eng.threadRefresh(A, ROOM, ROOT.vendorId); await w.eng.settleWakes(); const out = { follows, more: !!r.more, left: missing(), first: w.heard().turns };
    if (named) t.on = async () => { t.on = null; w.now += MIN; await w.eng.store.index.update(() => { const en = w.eng.store.index.entry(A, ROOM); en.threadOwed = Object.fromEntries(Object.keys(en.threadOwed).map((k) => [k, w.now])); }); };   // a reply is named while that one runs
    t.cost = 0; w.now += 2 * MIN; const o = await w.eng.threadRefresh(A, ROOM, ROOT.vendorId, { older: true, depth: 331 }); await w.eng.settleWakes(); Object.assign(out, { ok: !!o.ok, then: missing(), heard: w.heard().turns }); const n = t.calls; w.now += 5 * MIN; await w.eng.pass(A, { force: true }); out.after = t.calls - n; await w.end(); return out;
  };
  const b1 = await pressed(ENG, 'topic-pressed'), b2 = await pressed(engineWith('older-is-backlog', 'older ? hole && (hole.line || hole.stopTime) || backlogTo : ', 'older ? backlogTo : '), 'topic-pressed-red');
  ok(b1.follows && b1.more && b1.left === 200 && b1.first === 1, 'a walk that the budget ends says that more is being brought', b1);
  ok(b1.ok && b1.then === 0 && b1.heard === 1, '…and what «load older» brings of the missing ones is news to the agent that follows the chat, as it would have been without the press', b1);
  ok(b2.then === 0 && b2.heard === 0, 'RED, taken for old ones since the cut walk began after them: two hundred came, and nobody is told', b2);
  const b3 = await pressed(engineWith('owed-all-the-same', 'if (closed && older && !landed.cut &&', 'if (false && closed && older &&'), 'topic-pressed-owed-red');
  ok(b1.after === 0 && b3.after === 1, 'it came down past the spot: the thread is owed no walk any more. RED, the mark left standing: the hub asks once more for nothing', { b1, b3 });
  const b4 = await pressed(ENG, 'topic-named-meanwhile', { named: true }), b5 = await pressed(engineWith('named-meanwhile-too', ", landed.began, { skewMs: 0 })) unoweThread(en, key);   // «load older»", ", Number.MAX_SAFE_INTEGER, { skewMs: 0 })) unoweThread(en, key);   // «load older»"), 'topic-named-meanwhile-red', { named: true });
  ok(b4.then === 0 && b4.after === 1 && b5.after === 0, 'a reply named while it ran is owed a walk still. RED, taken for one it had read: that reply is asked for by nobody', { b4, b5 });
  // the hub's own walk of a long one
  const paces = async (E, tag) => { const { t, w, missing, pass } = await missed(E, tag, 1430); await w.eng.threadRefresh(A, ROOM, ROOT.vendorId); const n = [t.calls]; for (let i = 0; i < 4 && missing(); i++) { await pass(); n.push(t.calls); } const out = { n: n.join(), left: missing() }; await w.end(); return out; };
  const q1 = await paces(ENG, 'topic-pace'), q2 = await paces(engineWith('twenty-a-pass', "(by === 'timer' && !(cut0 && cut0.idle) ? HUB_THREAD_PAGES : MAX_PAGES)", 'MAX_PAGES'), 'topic-pace-red');
  ok(q1.n === '20,25,29' && q1.left === 0 && q2.n === '20,29', 'the hub goes on with a long one five pages a pass, so that the live channels keep their share of the minute. RED, twenty: it is asked for in one', { q1, q2 });
  // «load older» pressed before the walk: it takes the newest eighty, and three hundred lie between those and what was held
  const older = async (E, tag) => { const { w, missing, gaps, pass } = await missed(E, tag, 330); await w.eng.threadRefresh(A, ROOM, ROOT.vendorId, { older: true, depth: 81 }); const out = { left: missing(), gaps: await gaps() }; await pass(); await pass(); Object.assign(out, { then: missing(), gapsThen: await gaps() }); await w.end(); return out; };
  const l1 = await older(ENG, 'topic-older'), l2 = await older(engineWith('older-buries', 'const hole = onward ? null : cut0', 'const hole = onward || older ? null : cut0'), 'topic-older-red');
  ok(l1.left > 0 && l1.gaps.length === 1 && l1.gaps[0].from === ALL[29].at && l1.gaps[0].before === ALL[230].vendorId && l1.then === 0 && !l1.gapsThen.length, '«load older» that ends before it reaches what is held names what lies between, and the hub brings it', l1);
  ok(l2.left > 0 && !l2.gaps.length && l2.then > 0, `RED, not looked at: ${l2.then} replies never come, and nothing says so`, l2);
  ok(red.got === 31 && !red.gaps.length, `RED, the walk stops at the newest reply held: ${330 - red.got} replies never come, and nothing says so`, { got: red.got, then: red.then });
}

console.log('⑤ the rules alone');
{
  const p = (m, x) => ({ at: T0 + m * MIN, id: x }), nine = Array.from({ length: 9 }, (_, i) => ({ from: p(i * 100, `a${i}`), to: p(i * 100 + 50, `b${i}`) }));
  const list = nine.reduce((l, s) => S.filed(l, s), []);
  ok(list.length === S.MAX && list[0].from.id === 'a0' && list[0].to.id === 'b1' && list[0].joined && list[1].from.id === 'a2', 'eight at most: past it the two oldest become one', list.map((s) => `${s.from.id}-${s.to.id}`));
  const done = [{ ...list[3], state: 'done', n: 5 }, ...list.filter((_, i) => i !== 3)], ten = S.filed(done, { from: p(2000, 'a9'), to: p(2050, 'b9') });
  ok(ten.length === S.MAX && !ten.some((s) => s.state === 'done') && !ten.slice(1).some((s) => s.joined), 'one that is whole makes room first', ten.length);
  ok(S.filed([], { from: p(5, 'x'), to: p(5, 'x') }).length === 0 && S.filed([], { from: p(5, 'x'), to: p(4, 'w') }).length === 0, 'nothing between the two: no stretch');
  const rec = (m, x, more = {}) => ({ at: T0 + m * MIN, vendorId: x, ...more }), from = p(10, 'h');
  const one = S.judged(from, p(50, 'k'), [rec(10, 'h'), rec(12, 'b'), rec(50, 'k'), rec(60, 'z')]), same = S.judged(from, p(50, 'k'), [rec(50, 'k')]);
  ok(one.whole && one.keep.map((x) => x.vendorId).join() === 'b' && one.below.id === 'h', 'a page is judged: what lies between is kept, the old place ends it', one);
  ok(!same.whole && same.below.at < T0 + 50 * MIN && same.keep.length === 0, 'a page that moves nothing down goes on from the second before', same);
  const moved = S.landed([{ from: p(0, 'a'), to: p(90, 'q'), top: p(90, 'q'), n: 0, joined: true }], { start: p(40, 'k'), to: p(30, 'j'), n: 7, whole: true });
  const T = T0 + 9000 * MIN, st = [{ from: p(0, 'a'), to: p(9, 'b') }, { from: p(20, 'c'), to: p(30, 'd') }], f1 = S.failed(st, { start: p(30, 'd'), now: T }), six = Array.from({ length: 6 }).reduce((r) => S.failed(r.list, { start: p(30, 'd'), now: T }), f1);
  ok(S.nextOf(f1.list, T).to.id === 'b' && S.nextOf(f1.list, T + MIN).to.id === 'd' && S.restOf(f1.list, T) === 0 && S.restOf([f1.list[1]], T) === MIN && S.restOf([], T) === null, 'one that failed waits a minute, the other one is next', f1);
  ok(six.wait === 0 && six.list[1].state === 'ended' && six.list[1].code === 'vendor-error' && !six.list[0].state, 'the seventh fault in a row ends it by its name, and that one alone', six);
  const line = Array.from({ length: 9 }).reduce((r) => S.failed(r.list, { start: p(30, 'd'), code: 'transport', line: true, now: T }), { list: st }), then = S.failed(line.list, { start: p(30, 'd'), now: T });
  ok(line.wait === S.LINE_MS && !line.list[1].state && then.wait === MIN && !then.list[1].state && then.list[1].tries === 1, 'a line that breaks nine times (this computer had no network for days) ends nothing: asked every two hours, and the first fault of the service after it is its first', { line, then });
  ok(moved.length === 1 && moved[0].n === 7 && moved[0].to.id === 'q' && !moved[0].state, 'one that became part of another meanwhile: its count goes there, and that one asks again', moved);
  // what push had brought before the stretch was filed
  const h0 = S.filed([], { from: p(0, 'a'), to: p(90, 'q'), held: 60, quiet: true }), h1 = S.landed(h0, { start: p(90, 'q'), to: p(40, 'k'), known: 50 }), h2 = S.landed(h1, { start: p(40, 'k'), to: p(1, 'b'), known: 10, whole: true }), h3 = S.landed(h1, { start: p(40, 'k'), to: p(1, 'b'), n: 5, known: 12, you: 2, youKnown: 3, whole: true });
  ok(h1[0].back === 50 && h1[0].n === 0 && h1[0].quiet && !S.spots({ stretches: h1 }).length && h2.length === 0, 'sixty of a stretch stood in the log when it was filed: they are not counted, and where nothing else came nothing is said', { h1, h2 });
  ok(h3[0].n === 7 && h3[0].you === 2 && !h3[0].quiet && S.spots({ stretches: h3 })[0].you === 2, 'five came, and two more than those sixty stood there: seven, and it is said', h3);
  const qe = S.failed(h1, { start: p(40, 'k'), code: 'forbidden', stays: true, now: T }), qj = S.filed(Array.from({ length: 8 }, (_, i) => ({ from: p(i * 100, `a${i}`), to: p(i * 100 + 50, `b${i}`), n: 1, you: 1, held: 4 })), { from: p(900, 'a9'), to: p(950, 'b9') })[0];
  ok(qe.list.length === 0 && qj.joined && qj.n === 2 && qj.you === 2 && !('held' in qj), 'of a quiet one that the service refuses nobody knows that anything is missing: it goes without a word. Two that become one keep both counts', { qe, qj });
  ok(/; up to 3 match your rule\./.test(S.newsLine({ n: 9, from: T0, to: T0 + MIN, m: 3, most: true })) && S.markedRead([{ to: p(1, 'x'), state: 'done' }], ['y']).length === 1 && S.markedRead([{ to: p(1, 'x'), state: 'done' }], ['x']).length === 0, "an agent's line says «up to» where some had come before; a finished one goes with the Mark read of who saw it", null);
  const rows = [p(1, 'a'), p(2, 'b'), p(5, 'e')];
  ok(S.spotIn(rows, { at: T0 + 2 * MIN, before: 'b' }).i === 1 && S.spotIn(rows, { at: T0 + 3 * MIN, before: 'c' }).behind === true && S.spotIn(rows, { at: T0, before: '0' }) === null && S.spotIn(rows, { at: T0 + 9 * MIN, before: 'z' }) === null, 'a spot is drawn right before its message; behind rows that were brought since; not where it lies further up or down');
  // ten were missing between 5 and 16; the list stands from 3 on, and the page that is read back goes past its beginning
  const page = Array.from({ length: 15 }, (_, i) => rec(i + 1, `m${i + 1}`)), stood = new Set(['m3', 'm4', 'm5', 'm16']), got = (X, first) => X.among(page, stood, first).map((x) => x.vendorId).join(), want = Array.from({ length: 10 }, (_, i) => `m${i + 6}`).join();
  const all = require(M.write(PURE, anchored(PURE_SRC, ' && !(first && cmp(placeOf(r), first) < 0));', ');', 'the list has no beginning'), 'no-beginning', { esm: false }));
  ok(got(S, p(3, 'm3')) === want && S.among(page, new Set(), null).length === 15 && S.among(null, stood).length === 0, 'a page read back for rows that stand: the ten that are not drawn, none from before the first row', got(S, p(3, 'm3')));
  ok(got(all, p(3, 'm3')) === `m1,m2,${want}`, 'RED, without that: two from before the list began stand in its middle', got(all, p(3, 'm3')));
  ok(S.read({ stretches: [null, 5, { from: {}, to: {} }, { from: p(1, 'a'), to: p(2, 'b') }] }).length === 1 && S.read({ stretches: 'x' }).length === 0 && S.read(null).length === 0, 'a row written otherwise by hand is no stretch');
}
report();
