#!/usr/bin/env node
// test-channel-stretch.mjs — WHAT A CATCH-UP LEFT OUT IS BROUGHT, AND SAID AT ITS SPOT UNTIL THEN (row B-7169). Lark and Slack give a catch-up two hundred messages at most,
// newest first: after a night of a thousand the other eight hundred were asked by nobody and told to nobody.
//   ① a night of a thousand: the first two hundred come at once, the spot between stands in the window's page and in an agent's read; then the rest is brought behind
//      everything else, each once, at its own place; nobody is woken, the unread count and the mark of who is named are true, an agent that follows it gets one line.
//      A Mark read takes the words away. RED: no stretch left. Who spoke since stays in front of who spoke then; a thread that began among them is found. A red each
//   ② the program ends between the log and the row, or with pages in its hand: nothing twice, nothing missing, and all of it told, counted and marked. RED: what
//      stood in the log already is told to nobody; a page that stands deep in the log is written again. The hub ends between two pages of a catch-up, and more than two
//      hundred are said until it starts: all of them come. The computer sleeps between two pages: the walk goes on (RED: the page is asked as a new one, and the rest is lost)
//   ③ the old place is gone at the service: the end is judged by the time. RED: by the message
//   ④ «too many» is waited out whole, three in a day end the day, the hub's own measure ends none; what came before it is shown at once. A red each. A refusal that stays is said at the spot; a fault that passes is asked again, and holds no
//      other conversation back. RED: the account waits with it. After a start it is asked again, at its time (RED: never)
//   ⑤ kept 90 days only: what would be cut away again is not asked for, and the finished words begin where that ends (RED: at the old place); a message the service has withdrawn is not brought
//   ⑥ a conversation just linked and a catch-up that reaches its place leave none; an account switched off, a conversation that is paused:
//      asked nothing, they keep their stretch, and nobody reads that it is being brought. RED: asked and said all the same
//   ⑦ a topic of Lark's: three hundred missed replies, one pushed meanwhile; a walk cut half way says so in the thread. RED: the walk stops at the newest reply held.
//      Cut, it goes on where it was though others came, one that nobody told of is looked for by the next, three passes that bring it no further end it, and «load
//      older» buries nothing. A red each
//   ⑧ the rules alone: eight at most, then the two oldest become one; a page that moves nothing down ends; where a spot is drawn
// The REAL engine and store over a folder; a scripted service that gives what Lark and Slack give. In process; no vendor.
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import { checker } from './lib/check.mjs';
import { require, REPO, CH, M, ENG, ENG_SRC, ENG_REL, ST_SRC, PL_SRC, J, MIN, T0, NOW, A, ROOM, AGP, AG, UNREAD, msg, talk, byLine, world, until, overStore, overPlaces, engineWith } from './channel-files-world.mjs';

const { ok, report } = checker();
const S = require(`${REPO}/src/channel-stretch.js`), OWN = 'src/server/channels-stretch.js', PURE = 'src/channel-stretch.js';
const OWN_SRC = fs.readFileSync(`${REPO}/${OWN}`, 'utf8'), PURE_SRC = fs.readFileSync(`${REPO}/${PURE}`, 'utf8');
const { ChannelError } = CH;
/** the engine over a copy of the part under test */
const withOwn = (tag, from, to) => M.load(ENG_REL, anchored(ENG_SRC, "require('./channels-stretch.js')", `require(${J(M.write(OWN, anchored(OWN_SRC, from, to, tag), tag, { esm: false }))})`, 'the engine over that copy'), `${tag}-engine`);
const withRules = (tag, from, to) => { const rules = M.write(PURE, anchored(PURE_SRC, from, to, tag), tag, { esm: false }); return withOwn(`${tag}-own`, "require('../channel-stretch.js')", `require(${J(rules)})`); };

const inOrder = (list) => list.slice().sort((a, b) => a.at - b.at || (a.vendorId < b.vendorId ? -1 : 1));
/** A service that lists the newest message first and ends a catch-up at two hundred. `asked` = the places a page older than was asked from, `refuse` = (n) → the fault of that request */
function service(said) {
  let walk = null;
  const s = { said, asked: [], refuse: null, catches: 0 };
  s.history = async (_conv, { anchor, limit }) => {
    s.catches++;
    const list = inOrder(s.said);
    if (!walk || walk.newest !== anchor) walk = { stop: anchor, end: list.length, newest: null, n: 0 };
    const w = walk, page = list.slice(Math.max(0, w.end - limit), w.end), i = page.findIndex((x) => x.vendorId === w.stop), fresh = i < 0 ? page : page.slice(i + 1);
    w.end -= page.length; w.n += fresh.length; if (!w.newest && fresh.length) w.newest = fresh.at(-1).vendorId;
    const reached = i >= 0, next = w.end > 0, done = reached || !next || w.n >= 200;
    if (done) walk = null;
    return { records: fresh, anchor: w.newest || w.stop, reachedAnchor: done, complete: done, newestFirst: true, ...(done && !reached && next ? { bounded: true } : {}) };
  };
  s.older = async (_conv, { before, limit }) => {
    s.asked.push(before);
    const no = s.refuse && s.refuse(s.asked.length); if (no) throw no;
    const list = inOrder(s.said).filter((x) => x.at < before.at || (x.at === before.at && x.vendorId < (before.vendorId || '')));
    return { records: list.slice(-limit), exhausted: list.length <= limit };
  };
  return s;
}
/** `n` messages, one a minute from minute `from` on; every hundredth names the person */
const night = (n, from = 60, id = 'n') => Array.from({ length: n }, (_, i) => msg(ROOM, `${id}${String(i).padStart(4, '0')}`, from + i, ['ada', 'brook'][i % 2], `${i % 10 ? 'said' : 'urgent'} ${i}`, i % 100 === 50 ? { mentions: [{ id: 'u-own', name: 'Me' }] } : {}));
const ONE = ['stretch', [[ROOM, talk(ROOM), byLine(ROOM)]]];
const SIDE = 'side', TWO = ['stretch-two', [[ROOM, talk(ROOM), byLine(ROOM)], [SIDE, talk(SIDE), byLine(SIDE)]]];
const LIMIT = { olderHistory: 'page', walk: 'older-pager' };

/** the conversation held up to the twelfth message, and what the service has beside */
async function scene(E, tag, said, { settings = {}, anchor = `${ROOM}-m11`, caps = {}, verbs = {}, beside = null, limits = null } = {}) {
  const v = service([...talk(ROOM), ...said]), v2 = beside && service([...talk(SIDE), ...beside]), timers = [], of = (c) => (c === SIDE ? v2 : v);
  const w = await world(E, tag, beside ? TWO : ONE, { settings: { 'channels.pushCoalesceSeconds': 0, ...settings }, caps: { ...LIMIT, ...caps }, limits, verbs: (x, deps) => ({ history: (c, o) => of(c).history(c, o), older: (c, o) => of(c).older(c, o), ...(typeof verbs === 'function' ? verbs(x, deps) : verbs) }),
    deps: { walkLater: (key, ms, run) => { const i = key.startsWith('stretch:') ? timers.findIndex((x) => x.key === key) : -1; timers.splice(i < 0 ? timers.length : i, i < 0 ? 0 : 1, { key, ms, run }); }, diskRead: () => ({ free: 1e12, total: 2e12 }) } });
  Object.assign(w, { v, v2, timers, waits: [] });
  await w.eng.store.index.update(() => { const en = w.eng.store.index.entry(A, ROOM); if (anchor) Object.assign(en, { anchor, walkedAt: T0 + 12 * MIN }); else { delete en.anchor; delete en.walkedAt; } if (beside) Object.assign(w.eng.store.index.entry(A, SIDE), { anchor: `${SIDE}-m11`, walkedAt: T0 + 12 * MIN }); });
  /** the looks of this part run one after another, the clock moved on by what each waits; at most `most` */
  w.looks = async (most = 200) => { let n = 0; for (; n < most; n++) { const i = timers.findIndex((x) => x.key.startsWith('stretch:')); if (i < 0) break; const [x] = timers.splice(i, 1); w.waits.push(x.ms); w.now = (w.now || NOW) + x.ms; await x.run(); } await w.eng.settleWakes(); return n; };
  /** …until the service was asked `n` times (a look that waits asks nothing) */
  w.asks = async (n) => { for (let i = 0; i < 20 && v.asked.length < n; i++) await w.looks(1); return v.asked.length; };
  w.next = () => (timers.find((x) => x.key.startsWith('stretch:')) || {}).ms;
  /** the program is started again: what stands is what was written, and its first pass is over (live work goes first) */
  w.again = async () => { timers.length = 0; await w.restart(); w.eng.start(); await until(() => w.next() !== undefined); await w.eng.pass(A, { force: true }); };
  w.catch = async (c = ROOM) => { w.now = (w.now || NOW) + 5 * MIN; return w.eng.refresh(A, c); };
  /** the messages as they stand in the log */
  w.log = () => fs.readFileSync(w.file[ROOM].log, 'utf8').split('\n').filter(Boolean).map((x) => JSON.parse(x));
  w.holds = () => { const got = w.log(), ids = got.map((x) => x.vendorId), all = inOrder(v.said).map((x) => x.vendorId); return { n: ids.length, twice: ids.length - new Set(ids).size, missing: all.filter((x) => !ids.includes(x)).length, inOrder: ids.join() === inOrder(got).map((x) => x.vendorId).join() }; };
  w.gaps = () => S.read(w.row(ROOM));
  w.page = async (more = {}) => { const r = await w.eng.messagesAsync(A, ROOM, { limit: 50, ...more }); return { ids: r.map((x) => x.vendorId), gaps: r.gaps || [], first: r[0] }; };
  /** an agent follows the conversation: a message that says «urgent» wakes it */
  w.follow = async (rules = [{ kind: 'keyword', value: 'urgent' }]) => {
    const fr = await w.eng.setFilter(A, ROOM, { rules }), scope = { kind: 'conversation', convId: ROOM };
    const ac = await w.eng.setAccess(A, scope, [{ principal: AGP, authority: 'draft' }]), wt = await w.eng.setWatchers(A, scope, [{ principal: AGP, notify: 'wake', mode: 'filtered', filterId: fr.filter && fr.filter.id, dailyWakeCap: 100 }]);
    await w.eng.settleWakes(); w.woke.length = 0; return !!(fr.ok && ac.ok && wt.ok);
  };
  w.heard = () => { const out = { turns: w.woke.filter((x) => !x.stash).length, lines: w.woke.filter((x) => x.stash).map((x) => x.text) }; w.woke.length = 0; return out; };
  return w;
}
const NIGHT = night(1000), id = (i) => `${ROOM}-n${String(i).padStart(4, '0')}`;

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
  ok(spot.length === 1 && spot[0].state === 'done' && spot[0].n === 800 && spot[0].before === id(0) && spot[0].to === T0 + 860 * MIN, 'the spot now says that eight hundred were brought later', spot);
  await w.eng.markRead(A, ROOM);
  ok(w.gaps().length === 0 && w.row(ROOM).unread === 0 && !(await w.page()).gaps.length, 'a Mark read takes the words away', w.row(ROOM).stretches);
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

console.log('④ the service refuses');
{
  const slow = new ChannelError('rate-limited', 'made up', { retryable: true, detail: { retryAfterSec: 900 } });
  const slowed = async (E, tag) => {
    const w = await scene(E, tag, NIGHT); await w.catch(); let no = 1; w.v.refuse = (n) => (n === 2 && no-- > 0 ? slow : null);
    const out = { asked: await w.asks(2), next: w.next(), log: w.log().length }; await w.looks(); out.missing = w.holds().missing; await w.end(); return out;
  };
  const s1 = await slowed(ENG, 'slow'), s2 = await slowed(withOwn('kept-from-the-reader', "slow.set(rec.id, s);\n      await putDown(rec, hand);", 'slow.set(rec.id, s);'), 'slow-red');
  ok(s1.asked === 2 && s1.next === 900e3 && s1.missing === 0, '«too many, wait fifteen minutes»: nothing is asked for fifteen minutes, then it goes on', s1);
  ok(s1.log === 262 && s2.log === 212, `the page that came before that word does not wait with it. RED, kept in hand: ${s2.log} stand in the log for those fifteen minutes`, { s1, s2 });
  const d = await scene(ENG, 'slow-day', NIGHT); await d.catch(); d.v.refuse = (n) => (n <= 3 ? slow : null);
  await d.asks(3); const day = d.next();
  ok(d.v.asked.length === 3 && Math.abs(day + 2 * 900e3 - 86400e3) < 1000, 'three times on one day end that day', { asked: d.v.asked.length, day });
  await d.looks(); ok(d.holds().missing === 0, '…and the next day brings the rest', d.holds()); await d.end();
  // the hub's own measure of so many a minute, spent by the live asks: no word of the service's
  const own = new ChannelError('rate-limited', 'made up', { retryable: true, detail: { why: 'minute', retryAfterSec: 60, bucket: true } });
  const spent = async (E, tag) => { const w = await scene(E, tag, NIGHT); await w.catch(); w.v.refuse = (n) => (n <= 4 ? own : null); const at = w.now; await w.looks(); const out = { missing: w.holds().missing, took: w.now - at }; await w.end(); return out; };
  const o1 = await spent(ENG, 'own'), o2 = await spent(withOwn('own-is-theirs', "if (own === 'rate-limited' && d.bucket && d.why !== 'vendor-hold')", 'if (false)'), 'own-red');
  ok(o1.missing === 0 && o1.took < 30 * MIN && o2.took > 86000e3, `refused four times by the hub's own measure: a minute each, and no day ends. RED, taken for the service's word: it takes ${Math.round(o2.took / 3600e3)} hours`, { o1, o2 });

  const f = await scene(ENG, 'refused', NIGHT); await f.follow(); await f.catch(); f.v.refuse = (n) => (n > 5 ? new ChannelError('forbidden', 'made up', { retryable: false }) : null);
  await f.eng.settleWakes(); f.heard(); await f.looks(); const st = f.gaps()[0], sp = (await f.page({ before: T0 + 670 * MIN })).gaps[0], ag = (await f.eng.readForAsync(AG, A, ROOM, { limit: 200, before: id(620) })).records.find((x) => x.gapBefore);
  ok(st.state === 'ended' && st.code === 'forbidden' && st.n === 250 && st.to.id === id(550) && f.v.asked.length === 6, 'a refusal that stays: what came before it stands, and it is not asked again', st);
  ok(sp && sp.state === 'ended' && sp.before === id(550) && ag && ag.vendorId === id(550) && /are missing: the service does not give them \[forbidden\]/.test(ag.gapBefore), 'the spot says that the service does not give them, to the window and to an agent', { sp, ag: ag && ag.gapBefore });
  await f.eng.markRead(A, ROOM); ok(f.gaps().length === 1 && f.heard().lines.length === 0, 'a Mark read does not take that away, and no agent is told that it is whole', f.gaps());
  await f.end();
  const b = await scene(ENG, 'broken', NIGHT.slice(0, 300)); await b.catch(); b.v.refuse = (n) => (n === 1 || n === 2 ? new ChannelError('transport', 'made up', { retryable: true }) : null);
  await b.looks(); const near = (ms) => b.waits.some((x) => x > ms - 5000 && x <= ms);
  ok(b.holds().missing === 0 && near(MIN) && near(5 * MIN) && !('again' in b.gaps()[0]), 'a line that breaks is asked again a minute later, then five', { waits: b.waits, gap: b.gaps()[0] }); await b.end();
  // the same word where the service answered (a 502): that is a try, and the last one ends it
  const answered = async (E, tag) => { const x = await scene(E, tag, NIGHT.slice(0, 300)); await x.catch(); x.v.refuse = () => new ChannelError('transport', 'made up', { retryable: true, detail: { status: 502 } }); await x.looks(40); const g = x.gaps()[0]; await x.end(); return `${g.state || 'open'} ${g.tries || 0} ${g.breaks || 0} ${x.v.asked.length}`; };
  const an = await answered(ENG, 'answered'), anr = await answered(withOwn('no-word-of-its', "line: own === 'transport' && !(Number(d.status) > 0),", "line: own === 'transport',"), 'answered-red');
  ok(an === 'ended 6 0 7', `a service that answers every page with a 502 is asked seven times, and then it is said (${an})`, an);
  ok(/^open 0 7 (?:[89]|[1-9]\d)$/.test(anr), `RED, taken for a broken line: asked every two hours without an end (${anr})`, anr);

  // two conversations of one account: the one asked first fails every time
  const both = async (E, tag) => {
    const w = await scene(E, tag, NIGHT.slice(0, 300), { beside: NIGHT.slice(0, 300).map((x) => ({ ...x, convId: SIDE, vendorId: x.vendorId.replace(ROOM, SIDE) })) }), broken = new ChannelError('transport', 'made up', { retryable: true });
    await w.catch(SIDE); await w.catch(ROOM); w.v.refuse = () => broken; const at = w.now, open = () => S.read(w.row(SIDE)).some((s) => s.state !== 'done');
    for (let i = 0; i < 40 && open(); i++) await w.looks(1);
    const out = { left: open(), took: w.now - at, tries: w.v.asked.length, broken: w.gaps()[0] };
    for (let i = 0; i < 20 && !(w.next() > 20 * MIN); i++) await w.looks(1);
    out.rest = w.next();
    w.v2.said.push(...night(260, 400, 'late').map((x) => ({ ...x, convId: SIDE, vendorId: x.vendorId.replace(ROOM, SIDE) }))); await w.catch(SIDE); out.then = w.next();
    await w.again(); const n = w.v.asked.length; await w.looks(1); await w.looks(1); out.early = w.v.asked.length - n;
    for (let i = 0; i < 20 && w.v.asked.length === n; i++) await w.looks(1); out.later = w.v.asked.length - n;
    await w.end(); return out;
  };
  const g2 = await both(ENG, 'two'), r2 = await both(withOwn('holds-all', 'return walkGapMs(rec);   // this one waits by its own time (`again`); the account goes on with the next', 'return Math.max(walkGapMs(rec), wait);'), 'two-red');
  ok(!g2.left && g2.tries === 1 && g2.took < MIN && g2.broken.breaks === 1 && !('tries' in g2.broken) && g2.broken.again > 0, 'one that fails waits by itself: the next conversation is brought within that minute', g2);
  ok(g2.rest > 20 * MIN && g2.rest <= 30 * MIN && g2.then < 5000, 'its third fault in a row: with nothing else left the account rests half an hour, and a new one is not kept waiting for that', { rest: g2.rest, then: g2.then });
  const r3 = await both(withOwn('never-again', 'want(rec.id, en.id);', 'want(rec.id, en.convId);'), 'two-start-red');
  ok(g2.early === 0 && g2.later === 1, 'a start in between does not ask it before its time, and then it does', { early: g2.early, later: g2.later });
  ok(r3.later === 0, 'RED, the rows looked through at the start give it no name: it is never asked again', { later: r3.later });
  ok(r2.took >= MIN, `RED, the account waits with it: the other conversation stands still for ${Math.round(r2.took / 1000)} s`, r2);
}

console.log('⑤ what is not asked for, and not brought');
{
  // kept 90 days, five thousand a conversation: the night lies 95 to 89 days back
  const old = Array.from({ length: 700 }, (_, i) => msg(ROOM, `n${String(i).padStart(4, '0')}`, 60 + i * 12, 'ada', `said ${i}`));
  const bound = async (E, tag) => { const w = await scene(E, tag, old, { settings: { 'channels.retention': 'bounds' } }); w.now = T0 + 11 * MIN + 92 * 86400e3; await w.catch(); await w.looks(); const floor = w.now - 90 * 86400e3, held = w.log().filter((x) => x.vendorId.includes('-n')), out = { asked: w.v.asked.length, held: held.length, stays: old.filter((x) => x.at > floor).length, past: held.filter((x) => x.at <= floor).length, floor, gap: w.gaps()[0] || {} }; await w.end(); return out; };
  const b1 = await bound(ENG, 'bounds'), b2 = await bound(withRules('from-the-old-place', "...(from && cmp(from, s.from) > 0 ? {", '...(false ? {'), 'bounds-red');
  ok(b1.asked === 6 && b1.held === b1.stays && b1.past === 0 && b1.gap.state === 'done', 'kept 90 days: only the part of the stretch that stays is asked for', b1);
  ok(b1.gap.from.at > T0 + 60 * MIN && b1.gap.from.at <= b1.floor && b2.gap.from.at === T0 + 11 * MIN, 'the finished words begin where that part does. RED, from the old place: they speak of messages that never came', { from: b1.gap.from, floor: b1.floor, red: b2.gap.from });
  const none = await scene(ENG, 'bounds-none', NIGHT, { settings: { 'channels.retention': 'bounds' } }); none.now = NOW + 200 * 86400e3; await none.catch(); await none.looks();
  ok(none.v.asked.length === 0 && none.gaps().length === 0, 'a stretch that lies whole before that is not asked for at all, and nothing is said of it', { asked: none.v.asked.length, gaps: none.gaps() }); await none.end();
  const said = NIGHT.slice(0, 400).map((x, i) => (i === 120 ? { ...x, text: '', facts: [{ k: 'recalled', v: true }] } : x)), c = await scene(ENG, 'withdrawn', said); await c.catch(); await c.looks();
  ok(!c.log().some((x) => x.vendorId === id(120)) && c.holds().missing === 1 && c.gaps()[0].state === 'done' && c.gaps()[0].n === 199, 'a message the service has withdrawn stays away when a page names it', c.holds()); await c.end();
}

console.log('⑥ where none is left');
{
  const first = await scene(ENG, 'linked', NIGHT, { anchor: null }); await first.catch(); ok(first.gaps().length === 0 && first.holds().n > 12 && !first.timers.some((x) => x.key.startsWith('stretch:')), 'a conversation walked for the first time has no old place: what is older is its history', first.holds()); await first.end();
  const few = await scene(ENG, 'few', NIGHT.slice(0, 150)); await few.catch(); ok(few.gaps().length === 0 && few.holds().missing === 0, 'a catch-up that reaches its place leaves none', few.holds()); await few.end();
  const w = await scene(ENG, 'again', NIGHT); await w.catch(); await w.asks(2); await w.eng.setEnabled(A, false); const at = w.v.asked.length; await w.looks(5);
  ok(w.v.asked.length === at && w.gaps().length === 1, 'an account switched off is asked nothing, and its stretch stands', { at, asked: w.v.asked.length });
  await w.eng.setEnabled(A, true); await w.looks(); ok(w.holds().missing === 0 && w.gaps()[0].state === 'done', 'switched on again it goes on', w.holds()); await w.end();
  const signedOut = async (E, tag) => {
    const OK = { state: 'connected', expiresAt: null, scopes: ['x'], why: null }; let st = OK;
    const x = await scene(E, tag, NIGHT.slice(0, 400), { verbs: { auth: { state: async () => st } } }), spot = async () => ((await x.page({ before: x.gaps()[0].to.at + 5 * MIN })).gaps[0] || {}).state; await x.catch();
    const says = []; for (const now of [{ ...OK, state: 'unknown', why: 'never-authenticated' }, { ...OK, state: 'vault-locked', why: 'vault-locked' }, { ...OK, state: 'needs-credentials', why: 'app' }, OK]) { st = now; await x.eng.pass(A, { force: true }); says.push(await spot()); }
    await x.looks(); const out = { says: says.join(), missing: x.holds().missing }; await x.end(); return out;
  };
  const so = await signedOut(ENG, 'signed-out'), sor = await signedOut(engineWith('asks-no-account', ' && !cannotAsk((live.get(rec.id) || {}).authState)', ''), 'signed-out-red');
  ok(so.says === 'waits,waits,waits,open' && so.missing === 0, 'an account that was disconnected, whose vault is locked, or whose application is gone: nothing says that they are being brought, until it can ask again', so);
  ok(sor.says === 'open,open,open,open', 'RED, the account not asked: it says so all the while', sor);
  const paused = async (E, tag) => {
    const x = await scene(E, tag, NIGHT), follows = await x.follow(); await x.catch(); await x.asks(5);
    const from = x.v.asked.length, says = async () => { const top = x.gaps()[0].to, p = await x.page({ before: top.at + 5 * MIN }), a = await x.eng.readForAsync(AG, A, ROOM, { limit: 5, beforeAt: top.at + MIN }); return [(p.gaps[0] || {}).state, (a.records.find((r) => r.gapBefore) || {}).gapBefore || null]; };
    await x.eng.setRefresh(A, ROOM, 'paused'); await x.looks(5); const out = { follows, asked: x.v.asked.length - from, n: x.log().length, paused: await says() };
    await x.eng.setRefresh(A, ROOM, null); out.on = await says(); await x.looks(); out.missing = x.holds().missing; await x.end(); return out;
  };
  const p = await paused(ENG, 'paused'), pr = await paused(engineWith('reads-it-all-the-same', " && !(en.refresh && en.refresh.every === 'paused');", ';'), 'paused-red');
  ok(p.follows && p.asked === 0 && p.n === 462 && p.paused[0] === 'waits' && /are missing: this conversation is not being read now, they come once it is\)$/.test(p.paused[1] || ''), 'paused by its person: nothing more is asked, what was in hand is written, and the spot says that they come once it is read again', p);
  ok(p.on[0] === 'open' && /are still being brought/.test(p.on[1] || '') && p.missing === 0, 'read again, it says that they are being brought, and they are', p);
  ok(pr.asked > 0 && pr.paused[0] !== 'waits', 'RED, not looked at: it goes on asking, and says so', pr);
}

console.log('⑦ a topic of three hundred missed replies');
{
  const KEY = `${ROOM}-topic`, ROOT = msg(ROOM, 'root', 20, 'ada', 'the question', { threadKey: KEY });
  const reply = (i) => msg(ROOM, `r${String(i).padStart(4, '0')}`, 30 + i, 'brook', `an answer ${i}`, { threadKey: KEY, root: ROOT.vendorId, replyTo: ROOT.vendorId });
  const ALL = Array.from({ length: 1430 }, (_, i) => reply(i));
  /** Lark's own way: from the newest reply back, to `stopAt` or `stopTime`, and two hundred at most where no time is named */
  const lark = (n) => { const t = { n, walk: null, calls: 0, refuse: 0, cost: 0, more: [], forgets: false }; t.read = async (_c, _k, { anchor, limit, initialMax = null, stopAt = null, stopTime = null }) => {
    if (++t.calls === t.refuse) throw new ChannelError('transport', 'made up', { retryable: true });
    const list = [...ALL.slice(0, t.n), ...t.more], fits = (x) => (t.forgets && t.calls % 20 === 1 ? false : x);   // `forgets`: a pass is twenty pages, and none knows the walk of the one before
    if (!fits(true) || !t.walk || t.walk.newest !== anchor) t.walk = { stop: stopTime ? stopAt : stopAt || anchor, time: Number(stopTime) || 0, end: list.length, newest: null, n: 0, max: stopTime ? Infinity : initialMax || 200 };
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
  ok(m1.calls === 4 && m1.left === 1 && m2.calls === 7, `another reply came while the walk was cut: it goes on where it was, ${m1.calls} pages. RED, it begins at the newest again: ${m2.calls}`, { m1, m2 });
  ok(m1.then === 0 && m3.then === 1, 'one that nobody told of, said after that walk began: the next walk still looks for it. RED, the walk stamped with its end: it is passed over for good', { m1, m3 });
  // fourteen hundred, and a listing that cannot be taken up again: a pass ends before it is through, and the next begins at the newest once more
  const endless = async (E, tag) => { const { t, w, gaps, pass } = await missed(E, tag, 1430); t.forgets = true; await w.eng.threadRefresh(A, ROOM, ROOT.vendorId); const n = []; for (let i = 0; i < 6; i++) { await pass(); n.push(t.calls); } const out = { n, gaps: await gaps() };
    w.now += 10 * MIN; await w.eng.threadRefresh(A, ROOM, ROOT.vendorId); for (let i = 0; i < 4; i++) await pass(10); out.opened = t.calls - n.at(-1); await w.end(); return out; };
  const e1 = await endless(ENG, 'topic-far'), e2 = await endless(engineWith('without-an-end', 'const THREAD_IDLE_MAX = 3;', 'const THREAD_IDLE_MAX = Infinity;'), 'topic-far-red');
  ok(e1.n.join() === '40,60,80,80,80,80' && e1.gaps.length === 1 && e1.gaps[0].state === 'ended' && e1.gaps[0].code === 'too-far', 'three passes that bring it no further end it, and the spot says that those are not to be had', e1);
  const e3 = await endless(engineWith('owed-by-the-old-walk', 'landed.began, { skewMs: 0 })) unoweThread', 'landed.asOf, { skewMs: 0 })) unoweThread'), 'topic-far-opened-red');
  ok(e1.opened === 20 && e3.opened > 60, `opened by a person after that: asked once more, twenty pages, and then no more. RED, what is owed judged by the walk of before: every pass asks again (${e3.opened})`, { e1, e3 });
  ok(e2.n.at(-1) === 140, `RED, no end: every pass asks twenty pages again (${e2.n.at(-1)} so far)`, e2);
  // a pass is four pages here. After three of them the listing is let go (a start): the next ones begin at the newest reply again and have that way to go once more
  const SHORT = anchored(ENG_SRC, 'const MAX_PAGES = 20;', 'const MAX_PAGES = 4;', 'four pages a pass');
  const again = async (E, tag) => { const { t, w, missing, gaps, pass } = await missed(E, tag, 1430); await w.eng.threadRefresh(A, ROOM, ROOT.vendorId); await pass(); await pass(); t.walk = null; for (let i = 0; i < 14 && missing(); i++) await pass(); await pass(); const out = { left: missing(), calls: t.calls, gaps: await gaps() }; await w.end(); return out; };
  const a1 = await again(M.load(ENG_REL, SHORT, 'four-a-pass'), 'topic-short'), a2 = await again(M.load(ENG_REL, anchored(SHORT, '(below(cut0.end) ? 0 : 1)', '1', 'every pass counted'), 'four-a-pass-red'), 'topic-short-red');
  ok(a1.left === 0 && !a1.gaps.length, `a listing begun again on the way: passes that go further down than the one before are on their way, and it is brought whole (${a1.calls} pages)`, a1);
  ok(a2.left > 0 && (a2.gaps[0] || {}).code === 'too-far', `RED, each of them counted as one that brings nothing: ${a2.left} replies are «not to be had»`, a2);
  // the minute's budget ends the walk; a person presses «load older», and that one comes past the spot
  const pressed = async (E, tag) => {
    const { t, w, missing } = await missed(E, tag, 330), follows = await w.follow([{ kind: 'keyword', value: 'answer' }]);
    t.cost = 300; const r = await w.eng.threadRefresh(A, ROOM, ROOT.vendorId); await w.eng.settleWakes(); const out = { follows, more: !!r.more, left: missing(), first: w.heard().turns };
    t.cost = 0; w.now += 2 * MIN; const o = await w.eng.threadRefresh(A, ROOM, ROOT.vendorId, { older: true, depth: 331 }); await w.eng.settleWakes(); Object.assign(out, { ok: !!o.ok, then: missing(), heard: w.heard().turns }); await w.end(); return out;
  };
  const b1 = await pressed(ENG, 'topic-pressed'), b2 = await pressed(engineWith('older-is-backlog', 'older ? hole && (hole.line || hole.stopTime) || backlogTo : ', 'older ? backlogTo : '), 'topic-pressed-red');
  ok(b1.follows && b1.more && b1.left === 200 && b1.first === 1, 'a walk that the budget ends says that more is being brought', b1);
  ok(b1.ok && b1.then === 0 && b1.heard === 1, '…and what «load older» brings of the missing ones is news to the agent that follows the chat, as it would have been without the press', b1);
  ok(b2.then === 0 && b2.heard === 0, 'RED, taken for old ones since the cut walk began after them: two hundred came, and nobody is told', b2);
  // «load older» pressed before the walk: it takes the newest eighty, and three hundred lie between those and what was held
  const older = async (E, tag) => { const { w, missing, gaps, pass } = await missed(E, tag, 330); await w.eng.threadRefresh(A, ROOM, ROOT.vendorId, { older: true, depth: 81 }); const out = { left: missing(), gaps: await gaps() }; await pass(); Object.assign(out, { then: missing(), gapsThen: await gaps() }); await w.end(); return out; };
  const l1 = await older(ENG, 'topic-older'), l2 = await older(engineWith('older-buries', 'const hole = onward ? null : cut0', 'const hole = onward || older ? null : cut0'), 'topic-older-red');
  ok(l1.left > 0 && l1.gaps.length === 1 && l1.gaps[0].from === ALL[29].at && l1.gaps[0].before === ALL[230].vendorId && l1.then === 0 && !l1.gapsThen.length, '«load older» that ends before it reaches what is held names what lies between, and the hub brings it', l1);
  ok(l2.left > 0 && !l2.gaps.length && l2.then > 0, `RED, not looked at: ${l2.then} replies never come, and nothing says so`, l2);
  ok(red.got === 31 && !red.gaps.length, `RED, the walk stops at the newest reply held: ${330 - red.got} replies never come, and nothing says so`, { got: red.got, then: red.then });
}

console.log('⑧ the rules alone');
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
