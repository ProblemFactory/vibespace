#!/usr/bin/env node
// A CONVERSATION's TWO FILES ARE NOT READ ON THE HUB's LOOP (fast; B-54e3, 主开发 r16185 / r16209). A chat is two files on the disk: its messages,
// and what was said about them later (its side log: a thread's name, a reaction). A read of either in the hub's own turn holds every other
// conversation, and on a disk that does not answer it holds them for good. The REAL engine and the REAL store over a real folder; every
// synchronous call of `fs` that names one of the two files is COUNTED where the file is touched, and an awaited open of one is held back or
// made to fail by name.
//   ① NOTHING STANDS IN MEMORY (after a restart; 5,000 messages, a thread known by its side line alone): a window's page, an agent's read, a
//      reply to an older message read neither file on the loop, and each knows the thread. RED in copies: the places read on the loop (the
//      release's); the page's side lines (the release's); the index's records (the release's).
//      A MESSAGE THAT COMES IN THERE (r16194), pushed or fetched: what its writer judges by is read off the loop, a copy of a stored one adds
//      nothing. RED the release's read. A log that cannot be read: refused to its service, its fetch failed, nothing stored blind; stored once later.
//   ② TWO CONVERSATIONS WHOSE DISK DOES NOT ANSWER, AND A THIRD THAT IS WELL: opened (the page and the mark-read), a message pushed, one sent, one
//      answered, their threads asked for — no read on the loop; what cannot be told is told by its name; who asks again starts no second read;
//      the third is answered whole. RED: the mark's count and the pushed batch's count on the loop; a read that keeps its place in the line.
//   ③ THE COUNT ITSELF: a message that lands while the mark is read stays unread; one that stands in what was read is counted once, whether its push
//      waits for its flush, its writer has no answer yet, or its fetch asks for another page; one that no batch brings is counted all the same: its
//      fetch refused at the next page, its write told as failed, the count itself not read, its ids let go; a log that cannot be read marks nothing
//      and says so, and the next press works. RED each.
//   ④ A PAGE BEFORE ITS PLACES: it is drawn without them and says so; the word «landed» comes once, «unread» where they cannot be read. RED no word.
//      A THREAD opened past the bound is refused by name, and its window is told the same way (an agent's read owes no window a word). RED no word.
//      WHAT LANDS ON ITS MESSAGES WHILE IT WAITS (r16209 F 4) — a reaction, a place — is told before the page, so it is in the page, once. RED each.
//   ⑤ TAKEN AWAY MEANWHILE: a right to read withdrawn, a conversation gone while its places are read — nothing of it is answered. RED without the
//      second look. An agent whose command ended meanwhile: nothing is marked as read by it. RED. A thread's walk an agent asked for: its reach and its
//      share of the minute are looked at after the wait, before the service is asked. RED each.
//   ⑥ A WATCHER's PLACE RULE past the bound: woken once, with the line that says why, and not again when the places come; a batch no rule asks a place
//      for reads no index. RED each.
//   ⑦ THE CENSUS (r16209 A): no awaited function of the store reaches the synchronous read of the places; what still reads one of the two files on the
//      loop is a CLOSED LIST, each with its occasion and what bounds it. Controls planted.
//   ⑧ A SIDE LOG THAT MOVES UNDER ITS READ is read again; one that cannot be read widens nothing, trims nothing and hands no message on. RED each.
//   ⑨ A FETCH OR A THREAD'S WALK THAT DOES NOT COME TO ITS END (the next page refused, the account switched off, the row refused by the index): what it
//      stored wakes its watcher once, and not again as a copy. RED the release's: nobody was ever told.
// In process: made-up messages, a scripted service; no vendor is asked; no clock is judged.
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { checker } from './lib/check.mjs';
import {
  REPO, require, CH, M, ENG, ENG_SRC, PL_SRC, ST_SRC, ENG_REL, PL_REL, read, F, J, MIN, T0, NOW, A, ROOM, SLOW, SLOW2, WELL, sleep, until, seam, gate, land, readOver, tally, counted, msg, talk, byLine, AGP, AG, rowKey, UNREAD, world, placeOf, look, overStore, overPlaces, engineWith,
} from './channel-files-world.mjs';   // the one world of this suite and test-channel-send-reads

const { ok, report } = checker();
const PL = require(path.join(REPO, PL_REL)), CALL = require(path.join(REPO, 'src/cli-call.js'));

const THREE = ['three', [SLOW, SLOW2, WELL].map((c) => [c, talk(c), byLine(c)])];
const ONE = ['one', [[ROOM, talk(ROOM), byLine(ROOM)]]];
/** the index refuses its one write whose text says `re`; every other is written */
function refuseOnce(w, re) {
  const ix = w.eng.store.index, real = ix.update, o = { no: 0, back: () => { ix.update = real; } };
  ix.update = (fn, ...more) => (o.no || !re.test(String(fn)) ? real.call(ix, fn, ...more) : (o.no++, Promise.reject(Object.assign(new Error('made up'), { code: 'EMADEUP' }))));
  return o;
}
/** an agent is woken for what `rule` takes, and nothing has woken it yet → was it all granted? */
async function watch(w, rule) {
  const fr = await w.eng.setFilter(A, ROOM, { rules: [rule] }), scope = { kind: 'conversation', convId: ROOM };
  const ac = await w.eng.setAccess(A, scope, [{ principal: AGP, authority: 'draft' }]);
  await w.push(ROOM, msg(ROOM, 'warm', 19, 'ada', 'nothing to it'));   // the ids a writer judges by are kept — and no watcher yet, whose rule would have asked the index
  const wt = await w.eng.setWatchers(A, scope, [{ principal: AGP, notify: 'wake', mode: 'filtered', filterId: fr.filter && fr.filter.id, dailyWakeCap: 100 }]);
  await w.eng.settleWakes(); w.woke.length = 0;
  return !!(fr.ok && ac.ok && wt.ok);
}

console.log('① nothing stands in memory: a page, an agent\'s read, a reply');
{
  const many = Array.from({ length: 5000 }, (_, i) => msg(ROOM, `m${i}`, i, ['ada', 'brook', 'cass'][i % 3], `line ${i}`, i === 4975 ? { replyTo: `${ROOM}-m4970`, root: `${ROOM}-m4970` } : {}));
  const MADE = ['many', [[ROOM, many, byLine(ROOM, 'm4970')]]], HEAD = `${ROOM}-m4970`, UNDER = `${ROOM}-m4975`;   // an answer to a message whose thread the side log alone names
  const ROADS = {
    page: async (w) => { const r = await w.eng.messagesAsync(A, ROOM, { limit: 50 }); return { n: r.length, knows: (placeOf(r, UNDER) || {}).kind === 'topic-reply' }; },
    agent: async (w) => { const r = await w.eng.readForAsync(AG, A, ROOM, { limit: 50 }); const m = (r.records || []).find((x) => x.vendorId === UNDER); return { n: (r.records || []).length, knows: !!(m && m.placeText && String(m.placeText.line).includes(`in thread ${ROOM}-by-line`)) }; },
    reply: async (w) => { const r = await w.send(ROOM, { replyTo: HEAD }); return { n: w.sent.length, knows: !!(r && r.ok && r.proposal && r.proposal.placement === 'thread' && r.proposal.threadKey === `${ROOM}-by-line`) }; },
  };
  const run = async (E, tag) => {
    const out = {};
    for (const [road, ask] of Object.entries(ROADS)) {
      const w = await world(E, `${tag}-${road}`, MADE, { cold: true });
      if (road === 'agent') await w.eng.setReach(A, ROOM, { principal: AGP, level: 'visible' });
      const c = await counted(w, () => ask(w));
      out[road] = { reads: c.reads, of: c.of, ...c.r };
      await w.end();
    }
    return out;
  };
  const g = await run(ENG, 'cold');
  ok(g.page.n === 50 && g.agent.n === 50 && g.reply.n === 1 && g.page.knows && g.agent.knows && g.reply.knows, 'each is answered, and knows the thread that only the side log names', g);
  ok(g.page.reads === 0 && g.agent.reads === 0 && g.reply.reads === 0, `reads of the two files in the loop's own turns: ${g.page.reads}, ${g.agent.reads}, ${g.reply.reads}`, g);
  const p = await run(overStore(anchored(ST_SRC, '    if (placeCache.has(k)) return Promise.resolve(placesOf(adapterId, convId));', '    return Promise.resolve(placesOf(adapterId, convId));', 'the places read on the loop'), 'places-on-loop'), 'cold-places');
  ok(p.page.of === `${ROOM} side` && p.agent.of === `${ROOM} side` && p.reply.of === `${ROOM} side`, `RED, the places of an awaited read taken on the loop: the side log ${p.page.reads}, ${p.agent.reads}, ${p.reply.reads} calls`, p);
  const s = await run(engineWith('sides-on-loop', "return await readWithin(`side ${rec.id}/${convId}`, () => store.readSideSettled(rec.id, convId, { msgs }), ms);", 'return store.readSide(rec.id, convId, { msgs });'), 'cold-sides');
  ok(s.page.of === `${ROOM} side` && s.agent.of === `${ROOM} side` && s.reply.reads === 0, `RED, the release's read of a page's side lines: ${s.page.reads}, ${s.agent.reads} calls (a reply draws no page)`, s);
  const x = await run(overPlaces(anchored(PL_SRC, 'got = await store.readTailSettled(adapterId, convId, { limit: L.records, windowBytes: L.windowBytes, maxBytes: L.tailBytes, placed: true });', 'got = { records: store.readTail(adapterId, convId, { limit: L.records }), whole: true };', 'the index over a read on the loop'), 'index-on-loop'), 'cold-index');
  ok([x.page, x.agent, x.reply].every((r) => r.of.includes(`${ROOM} log`)), `RED, the release's read for the index: the log ${x.page.reads}, ${x.agent.reads}, ${x.reply.reads} calls`, x);

  // a message comes in: by push, by a fetch
  const comes = async (E, tag) => {
    const news = [msg(ROOM, 'pushed', 5001, 'ada', 'pushed'), msg(ROOM, 'fetched', 5002, 'brook', 'fetched')];
    const w = await world(E, tag, MADE, { cold: true, verbs: () => ({ history: async () => ({ records: [many[4999], news[1]], anchor: 'a1', reachedAnchor: true, complete: true }) }) });
    const c = await counted(w, async () => {
      const first = await w.push(ROOM, news[0]), old = await w.onEvent({ kind: 'record', eventId: 'again', convId: ROOM, record: many[7] }), fetched = await w.eng.refresh(A, ROOM);
      return { first: first.appended, old: old.duplicates, fetched: fetched.ok, unread: await until(() => w.row(ROOM).unread === UNREAD + 2, 400) };
    });
    await w.end(); return { reads: c.reads, of: c.of, ...c.r };
  };
  const SET = '({ set } = await dedupSetAsync(adapterId, convId)); } catch (e) { if (gone()) return removed(); throw e; }', ONLOOP = 'set = dedup.get(`${adapterId}/${convId}`); if (!set) keepSet(`${adapterId}/${convId}`, set = new Set(readTail(adapterId, convId, { limit: DEDUP_MAX, strict: true }).map((r) => r.vendorId)), new Map()); } catch (e) { if (gone()) return removed(); throw e; }';
  const [cg, cr] = await Promise.all([comes(ENG, 'cold-comes'), comes(overStore(anchored(ST_SRC, SET, ONLOOP, 'the ids read on the loop'), 'ids-on-loop'), 'cold-comes-red')]);
  ok(cg.first === 1 && cg.old === 1 && cg.fetched && cg.unread && cg.reads === 0, `a pushed message, a copy of an old one, a fetched page: stored, known, counted — ${cg.reads} reads of the two files in the loop's own turns`, cg);
  ok(cr.first === 1 && cr.old === 1 && cr.unread && cr.of === `${ROOM} log`, `RED, the release's read of the ids: the log, ${cr.reads} calls`, cr);
  // …and where the log cannot be read, nothing is stored blind
  const blind = async () => {
    const asked = [], one = msg(ROOM, 'pushed', 30, 'ada', 'pushed'), two = msg(ROOM, 'fetched', 31, 'brook', 'fetched');
    const w = await world(ENG, 'cold-blind', ONE, { cold: true, verbs: () => ({ history: async (c, o) => { asked.push(o.anchor || null); return { records: [two], anchor: 'a1', reachedAnchor: true, complete: true }; } }) });
    const before = w.lines(ROOM), h = gate(w.file[ROOM].log, { held: false, code: 'EIO' }), out = { code: null };
    const push = () => w.push(ROOM, one).then((r) => r.appended, (e) => { out.code = e.code; return null; });
    out.refused = await push(); out.fetch = (await w.eng.refresh(A, ROOM)).ok; out.more = w.lines(ROOM) - before; out.said = w.warned.filter((x) => x.includes('nothing new is stored in it')).length;
    h.go(); w.now = NOW + 3600e3; out.taken = await push(); out.again = (await w.eng.refresh(A, ROOM)).ok; out.stored = w.lines(ROOM) - before; out.asked = asked.slice(0, 2);
    out.unread = await until(() => w.row(ROOM).unread === UNREAD + 2, 400); await w.end(); return out;
  };
  const bl = await blind();
  ok(bl.refused === null && bl.code === 'EIO' && bl.fetch === false && bl.more === 0 && bl.said === 1, 'a log that cannot be read: the pushed message is refused to its service, the fetch fails, nothing is written, the journal says it once', bl);
  ok(bl.taken === 1 && bl.again === true && bl.stored === 2 && bl.asked.length === 2 && bl.asked.every((x) => x === null) && bl.unread, '…read again: both are offered again, from the same place, and stored once', bl);
}

console.log('② two conversations whose disk does not answer, and a third that is well');
{
  const run = async (E, tag, { upTo = 'end', pageMs = 4000 } = {}) => {
    const w = await world(E, tag, THREE, { limits: { waitMs: 1000, pageMs } });
    const out = {}, held = [];
    try {
      // a message each first: a batch's first one since the start counts the log, and that count is over
      // (the copy that counts in the loop's own turns opens nothing awaited: there the row says that its count is over)
      for (const c of [SLOW, SLOW2]) {
        const first = () => w.push(c, msg(c, 'n0', 20, 'ada', 'before'));
        if (upTo !== 'open') await readOver(w, w.file[c].log, first); else { await first(); await until(() => w.row(c).unread === UNREAD + 1); }
      }
      out.before = w.row(SLOW).unread === UNREAD + 1 && w.row(SLOW2).unread === UNREAD + 1;
      for (const c of [SLOW, SLOW2]) held.push(gate(w.file[c].log), gate(w.file[c].side));
      w.on = true;
      // opened: the page and the mark-read, both conversations at once
      const opened = [SLOW, SLOW2].map((c) => ({ page: look(w.eng.messagesAsync(A, c, { limit: 50 })), mark: look(w.eng.markRead(A, c)) }));
      await until(() => opened.every((o) => o.page.ended && o.mark.ended));
      out.pages = opened.map((o) => o.page.value && o.page.value.code); out.marks = opened.map((o) => o.mark.code);
      out.openReads = tally(w).of;
      if (upTo === 'open') return out;
      // asked again while the read is out: the same name, and no read begun
      const n = w.opens(SLOW), again = look(w.eng.messagesAsync(A, SLOW, { limit: 50 }));
      await until(() => again.ended); out.again = again.value && again.value.code; out.begun = w.opens(SLOW) - n;
      // their threads asked for: the read of each for the index is out, past its bound
      const threads = [SLOW, SLOW2].map((c) => look(w.eng.threadRead(A, c, `${c}-m1`)));
      await until(() => threads.every((x) => x.ended)); out.threads = threads.map((x) => x.value && x.value.code);
      // a message pushed, and counted
      w.calls = [];
      const pushed = look(w.push(SLOW, msg(SLOW, 'n1', 21, 'brook', 'and after')));
      out.counted = await until(() => w.row(SLOW).unread === UNREAD + 2); out.pushed = !!(pushed.value && pushed.value.persisted);
      { const t = tally(w); out.pushReads = t.of; out.pushAppends = t.appends; }
      if (upTo === 'push') return out;
      // one sent; one answered, which waits for the message it answers
      w.calls = [];
      const plain = look(w.send(SLOW)); await until(() => plain.ended); out.sent = !!(plain.value && plain.value.ok) && w.sent.length === 1;
      const reply = look(w.send(SLOW, { replyTo: `${SLOW}-m9` }));
      // the third, meanwhile
      const third = look(w.eng.messagesAsync(A, WELL, { limit: 50 })), mark = look(w.eng.markRead(A, WELL));
      await until(() => third.ended && mark.ended);
      const page = third.value || [];
      out.well = { n: page.length || 0, knows: (placeOf(page, `${WELL}-m9`) || {}).kind || null, later: page.places || null, marked: mark.value, unread: w.row(WELL).unread };
      out.sendReads = tally(w).of; out.replyWaits = !reply.ended;
      w.on = false;
      for (const h of held) h.go();
      out.after = (await until(() => reply.ended)) && !!(reply.value && reply.value.ok) && w.sent.length === 2;
      for (let i = 0; i < 100 && !out.healed; i++) { out.healed = Array.isArray(await w.eng.messagesAsync(A, SLOW, { limit: 50 })); if (!out.healed) await sleep(10); }
      return out;
    } finally { w.on = false; for (const h of held) h.go(); await w.end(); }
  };
  const [g, m, b, l] = await Promise.all([
    run(ENG, 'stalled'),
    run(engineWith('mark-on-loop', 't = await readWithin(`count ${key}`, () => store.readTailSettled(adapterId, convId, { limit, maxBytes: COUNT_BYTES, cold: true }));', 't = { records: store.readTail(adapterId, convId, { limit }), whole: true };'), 'stalled-mark', { upTo: 'open' }),
    run(engineWith('batch-on-loop', 'en.unread = (Number(en.unread) || 0) + unreadPast(uncounted(en.key, b.fresh), Number(en.readAt) || 0, selfIdOf(rec));', 'en.unread = unreadSince(rec.id, convId, Number(en.readAt) || 0);'), 'stalled-batch', { upTo: 'push' }),
    run(overPlaces(anchored(PL_SRC, 'const over = () => { if (out.size < L.out) { out.add(b); leave(); } else wait(); };', 'const over = () => {};', 'a read that keeps its place'), 'no-way-past'), 'stalled-line', { pageMs: 700 }),
  ]);
  ok(g.before && g.pages.join() === 'page-unreadable,page-unreadable' && g.marks.join() === 'mark-unreadable,mark-unreadable' && g.openReads === '', 'both opened: the page and the mark-read end at their bound, each by its name, and neither reads a file in the loop\'s own turn', g);
  ok(g.again === 'page-unreadable' && g.begun === 0 && g.threads.join() === 'places-unread,places-unread', `asked again meanwhile: the same name at once, ${g.begun} reads begun; their threads: «${g.threads[0]}»`, g);
  ok(g.pushed && g.counted && g.pushReads === '' && g.pushAppends === `${SLOW} log`, 'a pushed message is on the disk and counted: one append, no read', g);
  ok(g.sent && g.sendReads === '' && g.replyWaits && g.after, 'a message is sent; an answer waits for the message it answers, off the loop, and goes when the disk does', g);
  ok(g.well.n === 12 && g.well.knows === 'topic-root' && g.well.later === null && g.well.marked === true && g.well.unread === 0 && g.healed === true, 'the third is answered whole, its places with it, and marked read', g.well);
  ok(m.openReads.includes(`${SLOW} log`), `RED, the mark's count on the loop: it reads ${m.openReads}`, m);
  ok(b.pushReads.includes(`${SLOW} log`), `RED, the pushed batch counted from the log on the loop: it reads ${b.pushReads}`, b);
  ok(l.well.n === 12 && l.well.knows === null && l.well.later === 'later', 'RED, two reads that keep the line\'s two places: the third is drawn without its places', l.well);
}

console.log('③ the count itself');
{
  /** how long a fact is waited for: a red's never comes, so it is not waited for long */
  const tries = (tag) => (/-red$|-twice$/.test(tag) ? 200 : 2400);
  /** the first message of the start: its batch counts the log anew, and that count is over */
  const firstIn = (w, at) => readOver(w, w.file[ROOM].log, () => w.push(ROOM, msg(ROOM, 'first', at, 'ada', 'the first')));
  // a message lands while the mark is read: what was read is read, what came meanwhile is not
  const during = async (E, tag) => {
    const w = await world(E, tag, ONE); await firstIn(w, 12);
    const h = gate(w.file[ROOM].log, { at: 'close' }), mark = look(w.eng.markRead(A, ROOM));
    await until(() => h.holds());   // it holds what it read
    await w.push(ROOM, msg(ROOM, 'late', 30, 'ada', 'meanwhile'));
    const counted0 = await until(() => w.row(ROOM).unread === UNREAD + 2);
    h.go(); await until(() => mark.ended);
    const out = { counted0, marked: mark.value, unread: w.row(ROOM).unread, readAt: w.row(ROOM).readAt === T0 + 12 * MIN };
    await w.end(); return out;
  };
  const [g, n] = await Promise.all([during(ENG, 'count-during'), during(engineWith('no-ear', 'await write(t.records, () => others(heard));', 'await write(t.records, () => []);'), 'count-during-red')]);
  ok(g.counted0 && g.marked === true && g.unread === 1 && g.readAt, 'a message that lands while the mark is read stays unread', g);
  ok(n.counted0 && n.unread === 0, 'RED, what came meanwhile not heard: it is marked read by a press that never saw it', n);

  // the account's own message, from its phone: the row is counted again past it; one more lands under that read and stands in it
  const own = async (E, tag) => {
    const w = await world(E, tag, ONE), h = gate(w.file[ROOM].log);
    await w.push(ROOM, msg(ROOM, 'mine', 10.5, 'own', 'said from the phone'));   // older than the newest message in the log
    const zero = await until(() => w.row(ROOM).unread === 0 && (seam.opens.get(w.file[ROOM].log) || 0) > 0);
    await w.push(ROOM, msg(ROOM, 'more', 31, 'ada', 'one more'));
    const one = await until(() => w.row(ROOM).unread === 1);
    h.go(); await until(() => w.row(ROOM).unread > 1, 300); await sleep(20);
    const out = { zero, one, unread: w.row(ROOM).unread }; await w.end(); return out;
  };
  const [o, t] = await Promise.all([own(ENG, 'count-own'), own(engineWith('twice', 'others = (list) => { const seen = new Set(has); return list.filter((r) => r && !seen.has(String(r.vendorId)) && seen.add(String(r.vendorId))); };', 'others = (list) => list;'), 'count-own-red')]);
  ok(o.zero && o.one && o.unread === 2, 'after an own message: the one the log holds past it, and the one that landed under the read — two', o);
  ok(t.zero && t.one && t.unread === 3, 'RED, what stands in the read counted once more: three', t);

  // a message whose bytes are in the log and whose writer has no answer yet: the row is counted anew meanwhile, and has it already
  const landing = async (E, tag) => {
    const w = await world(E, tag, ONE), r = gate(w.file[ROOM].log);   // the first batch since the start: its count of the log waits
    await w.push(ROOM, msg(ROOM, 'first', 30, 'ada', 'the first'));
    const l = land(w.file[ROOM].log), p = look(w.push(ROOM, msg(ROOM, 'second', 31, 'ada', 'the second')));
    const lies = await until(() => l.holds());
    r.go(); const both = await until(() => w.row(ROOM).unread === UNREAD + 2);
    l.go(); const heard = await until(() => p.ended && w.row(ROOM).lane.firstSeenTotal === 2);
    const out = { lies, both, heard, unread: w.row(ROOM).unread }; await w.end(); return out;
  };
  const [l, d] = await Promise.all([landing(ENG, 'count-landing'), landing(engineWith('flush-adds-all', 'unreadPast(uncounted(en.key, b.fresh), ', 'unreadPast(b.fresh, '), 'count-landing-red')]);
  ok(l.lies && l.both && l.heard && l.unread === UNREAD + 2, 'a message counted from the log before its own writer was answered is counted once', l);
  ok(d.lies && d.both && d.heard && d.unread === UNREAD + 3, 'RED, its batch added whole: counted twice', d);
  // the same for a fetch: its first page is in the log while its second is still asked for
  const paged = async (E, tag) => {
    let ask = 0, page2; const second = new Promise((r) => { page2 = r; });
    const history = async () => (++ask === 1 ? { records: [msg(ROOM, 'page-one', 32, 'cass', 'on the first page')], anchor: 'a1', reachedAnchor: false, complete: true }
      : (await second, { records: [], anchor: 'a2', reachedAnchor: true, complete: true }));
    const w = await world(E, tag, ONE, { verbs: () => ({ history }) }), p = look(w.eng.refresh(A, ROOM));
    const lies = await until(() => ask === 2);
    await w.push(ROOM, msg(ROOM, 'pushed', 33, 'ada', 'pushed meanwhile'));
    const both = await until(() => w.row(ROOM).unread === UNREAD + 2);
    page2(); const heard = await until(() => p.ended);
    const out = { lies, both, heard, ok: !!(p.value && p.value.ok), unread: w.row(ROOM).unread }; await w.end(); return out;
  };
  const [pg, pr] = await Promise.all([paged(ENG, 'count-paged'), paged(engineWith('fetch-adds-all', 'unreadPast(uncounted(`${rec.id}/${convId}`, fresh), ', 'unreadPast(fresh, '), 'count-paged-red')]);
  ok(pg.lies && pg.both && pg.heard && pg.ok && pg.unread === UNREAD + 2, 'a fetched page counted from the log while the next one is asked for is counted once', pg);
  ok(pr.lies && pr.both && pr.heard && pr.unread === UNREAD + 3, 'RED, the fetch adds it whole: counted twice', pr);

  // in the log, and no batch brings it: (a) its fetch is refused at the next page, or the account is switched off there, (b) its write is told
  // as failed and the vendor sends it again
  const refused = async (E, tag, { off = false, write = false } = {}) => {
    let ask = 0, w = null, l = null; const history = async () => {
      if (++ask === 1) return { records: [msg(ROOM, 'page-one', 32, 'cass', 'on the first page')], anchor: 'a1', reachedAnchor: false, complete: true };
      if (write) { l = land(w.file[ROOM].log, { code: 'EIO' }); return { records: [msg(ROOM, 'page-two', 33, 'cass', 'on the second')], anchor: 'a2', reachedAnchor: true, complete: true }; }
      if (!off) throw new CH.ChannelError('transport', 'made up', { retryable: true });
      await w.eng.setEnabled(A, false); return { records: [], anchor: 'a2', reachedAnchor: true, complete: true };
    };
    w = await world(E, tag, ONE, { verbs: () => ({ history }) }); const r = await w.eng.refresh(A, ROOM); if (l) l.go();
    const counted = await until(() => w.row(ROOM).unread === UNREAD + (write ? 2 : 1), tries(tag));
    const out = { ask, told: r.ok, counted, unread: w.row(ROOM).unread }; await w.end(); return out;
  };
  const failed = async (E, tag) => {
    const w = await world(E, tag, ONE), before = await firstIn(w, 30) && w.row(ROOM).unread === UNREAD + 1;
    const l = land(w.file[ROOM].log, { code: 'EIO' }), rec = msg(ROOM, 'second', 31, 'ada', 'the second');
    let code = null; try { await w.push(ROOM, rec); } catch (e) { code = e.code; }
    l.go(); const again = await w.push(ROOM, rec), counted = await until(() => w.row(ROOM).unread === UNREAD + 2, tries(tag)); await sleep(400);   // past the batch that brings its copy
    const out = { before, code, again: again.duplicates, counted, unread: w.row(ROOM).unread }; await w.end(); return out;
  };
  // (c) the row's count could not be read after an own message, (d) the ids of a count were let go before the batch that was in it came
  const unread = async (E, tag) => {
    const w = await world(E, tag, ONE);
    await firstIn(w, 10.2);
    const h = gate(w.file[ROOM].log, { held: false, code: 'EIO' });
    const zero = await readOver(w, w.file[ROOM].log, () => w.push(ROOM, msg(ROOM, 'mine', 10.5, 'own', 'said from the phone'))) && w.row(ROOM).unread === 0;
    h.go(); await w.push(ROOM, msg(ROOM, 'more', 31, 'ada', 'one more'));
    const both = await until(() => w.row(ROOM).unread === 2, tries(tag)), out = { zero, both, unread: w.row(ROOM).unread }; await w.end(); return out;
  };
  const letGo = async (E, tag) => {
    const w = await world(E, tag, THREE), r = gate(w.file[WELL].log);
    await w.push(WELL, msg(WELL, 'first', 30, 'ada', 'the first'));
    const l = land(w.file[WELL].log), p = look(w.push(WELL, msg(WELL, 'second', 31, 'ada', 'the second')));
    await until(() => l.holds()); r.go(); const both = await until(() => w.row(WELL).unread === UNREAD + 2);
    const other = await readOver(w, w.file[SLOW].log, () => w.push(SLOW, msg(SLOW, 'other', 30, 'ada', 'elsewhere'))) && w.row(SLOW).unread === UNREAD + 1;   // its count of the log lets the first one's ids go
    l.go(); await until(() => p.ended && w.row(WELL).lane.firstSeenTotal === 2); const right = await until(() => w.row(WELL).unread === UNREAD + 2, tries(tag));
    const out = { both, other, right, unread: w.row(WELL).unread }; await w.end(); return out;
  };
  // (e) twenty writes told as failed while the count the first one asked for is read, (f) a mark that began to read before two of them and answers after
  const crowd = async (E, tag) => {
    const w = await world(E, tag, ONE), before = await firstIn(w, 30), l = land(w.file[ROOM].log, { code: 'EIO' }), st = w.eng.store, real = st.readTailSettled;
    let told = 0, reads = 0, go; const held = new Promise((r) => { go = r; });
    st.readTailSettled = async (a, c, o) => { if (!(o && o.cold)) return real.call(st, a, c, o); reads++; await held; return real.call(st, a, c, o); };   // the counts' reads alone: a writer told of a failure reads its ids again, and waits for nobody
    await Promise.all(Array.from({ length: 20 }, (_, i) => w.push(ROOM, msg(ROOM, `n${i}`, 31 + i, 'ada', `another ${i}`)).catch((e) => { if (e.code === 'EIO') told++; })));
    l.go(); go(); const counted = await until(() => w.row(ROOM).unread === UNREAD + 21, tries(tag)) && await until(() => reads > 1, tries(tag));
    const out = { before, told, counted, reads, unread: w.row(ROOM).unread }; await w.end(); return out;
  };
  const older = async (E, tag) => {
    const w = await world(E, tag, ONE), before = await firstIn(w, 30), f = w.file[ROOM].log, h = gate(f, { at: 'close', only: true }), p = look(w.eng.markRead(A, ROOM, T0 + 10 * MIN));
    const held = await until(() => h.holds()), l = land(f, { code: 'EIO' }), codes = [];
    for (const [i, id] of ['second', 'third'].entries()) { await readOver(w, f, () => w.push(ROOM, msg(ROOM, id, 31 + i, 'ada', `the ${id}`)).catch((e) => codes.push(e.code))); }
    const found = w.row(ROOM).unread; l.go(); h.go(); await until(() => p.ended);
    const out = { before, held, codes: codes.join(), found, marked: p.value, unread: w.row(ROOM).unread }; await w.end(); return out;
  };
  // (g) the index refuses the row a batch is counted into
  const unwritten = async (E, tag) => {
    const w = await world(E, tag, ONE), before = await firstIn(w, 30), o = refuseOnce(w, /\btake\(\);/);
    await w.push(ROOM, msg(ROOM, 'second', 31, 'ada', 'the second')); const refused = await until(() => o.no === 1, 400);
    o.back(); await w.push(ROOM, msg(ROOM, 'third', 32, 'ada', 'the third'));
    const heard = await until(() => w.row(ROOM).lane.firstSeenTotal === 2), counted = await until(() => w.row(ROOM).unread === UNREAD + 3, tries(tag));
    const out = { before, refused, heard, counted, unread: w.row(ROOM).unread }; await w.end(); return out;
  };
  // (h) the other two that store messages and then write the row: a fetch, and a thread's walk — the walk refused at its second page too
  const stores = async (E, tag, { road, refused = false }) => {
    let ask = 0; const one = msg(ROOM, 'stored', 31, 'cass', 'stored by it', road === 'walk' ? { threadKey: `${ROOM}-top`, root: `${ROOM}-m1`, replyTo: `${ROOM}-m1` } : {});
    const page = async () => { if (++ask > 1) throw new CH.ChannelError('transport', 'made up', { retryable: true }); return { records: [one], anchor: 'a1', reachedAnchor: !refused, complete: true }; };
    const w = await world(E, tag, ONE, { verbs: () => (road === 'walk' ? { threadHistory: page } : { history: page }) }), before = await firstIn(w, 30);
    const o = refused ? { no: 0, back() {} } : refuseOnce(w, road === 'walk' ? /threadWalks/ : /freshRecs\.length/);
    let code = null; try { const r = await (road === 'walk' ? w.eng.threadRefresh(A, ROOM, `${ROOM}-m1`) : w.eng.refresh(A, ROOM)); code = (r && r.code) || (r && r.why) || null; } catch (e) { code = e.code; }
    o.back(); if (!refused) await w.push(ROOM, msg(ROOM, 'next', 32, 'ada', 'the next'));
    const want = UNREAD + (refused ? 2 : 3), counted = await until(() => w.row(ROOM).unread === want, tries(tag));
    const out = { before, ask, no: o.no, code, counted, unread: w.row(ROOM).unread }; await w.end(); return out;
  };
  const NONE = ['const COUNTED_IDS = 20000, logCounted', 'const COUNTED_IDS = 0, logCounted'];
  const OWED = 'const countOwed = (rec, convId) => { owedCounts.add(`${rec.id}/${convId}`); if (!stopped) track(recount(rec, convId)); };', FORGOT = engineWith('nothing-owed', OWED, 'const countOwed = () => { };');
  const [rf, rr, fa, fr, un, ur, lg, lr] = await Promise.all([
    refused(ENG, 'count-refused'), refused(engineWith('cut-not-counted', 'if (stored) countOwed(rec, convId); if (!freshRecs.length || removedUnder(rec)) throw err; cut = { err }; complete = false; }', 'throw err; }'), 'count-refused-red'), failed(ENG, 'count-failed'), failed(FORGOT, 'count-failed-red'),
    unread(ENG, 'count-unread'), unread(engineWith('not-owed-again', 'if (store.index.has(key)) owedCounts.add(key); if (!err', 'if (!err'), 'count-unread-red'),
    letGo(engineWith('ids-of-one', ...NONE), 'count-let-go'), letGo(M.load(ENG_REL, anchored(anchored(ENG_SRC, ...NONE, 'the ids of one'), 'logCounted.delete(k); owedCounts.add(k); }', 'logCounted.delete(k); }', 'let go and not owed'), 'let-go-red'), 'count-let-go-red'),
  ]);
  const [off, offr, cr, crr, ol, olr, olt, uw, uwr] = await Promise.all([
    refused(ENG, 'count-off', { off: true }), refused(engineWith('off-not-counted', 'if (freshRecs.length && !removedUnder(rec)) { cut = { ended: true }; complete = false; break; } ', ''), 'count-off-red', { off: true }),
    crowd(ENG, 'count-crowd'), crowd(engineWith('each-its-own', 'if (recounting.has(key)) { recounting.set(key, true); return; }', ''), 'count-crowd-red'),
    older(ENG, 'count-older'), older(engineWith('own-read-alone', 'for (const l of ears) if (l !== heard) l.push(...t.records);', ''), 'count-older-red'),
    older(engineWith('heard-twice', '!seen.has(String(r.vendorId)) && seen.add(String(r.vendorId))', '!seen.has(String(r.vendorId))'), 'count-older-twice'),
    unwritten(ENG, 'count-unwritten'), unwritten(engineWith('refused-not-owed', '.catch(orOwed(rec, batch.keys()))', ''), 'count-unwritten-red'),
  ]);
  const [sf, sfr, sw, swr, sp, spr] = await Promise.all([
    stores(ENG, 'count-fetch-row', { road: 'fetch' }), stores(engineWith('fetch-row-not-owed', 'return orOwed(rec, freshRecs.length ? [convId] : [])((cut && cut.err) || err);', 'throw err;'), 'count-fetch-row-red', { road: 'fetch' }),
    stores(ENG, 'count-walk-row', { road: 'walk' }), stores(engineWith('walk-row-not-owed', 'return orOwed(rec, landed.fresh.length ? [convId] : [])(err);', 'throw err;'), 'count-walk-row-red', { road: 'walk' }),
    stores(ENG, 'count-walk-page', { road: 'walk', refused: true }), stores(engineWith('walk-cut-not-counted', 'if (stored) countOwed(rec, convId); if (!fresh.length || removedUnder(rec)) throw err; cut = err; }', 'throw err; }'), 'count-walk-page-red', { road: 'walk', refused: true }),
  ]);
  const [wt, wtr] = await Promise.all([refused(ENG, 'count-page-write', { write: true }), refused(engineWith('page-write-not-owed', 'if (stored) countOwed(rec, convId); if (!freshRecs.length', 'if (!freshRecs.length'), 'count-page-write-red', { write: true })]);
  ok(wt.ask === 2 && !wt.told && wt.counted, 'a fetch whose second page is told as not written, its bytes in the log: both messages are counted', wt);
  ok(wtr.ask === 2 && wtr.unread === UNREAD + 1, 'RED, nothing owed: the second one is in no count', wtr);
  ok(sf.before && sf.no === 1 && sf.counted && sw.before && sw.no === 1 && sw.counted, 'a fetch and a thread\'s walk whose row the index refused: what each stored is counted with the next message', { sf, sw });
  ok(sfr.no === 1 && sfr.unread === UNREAD + 2 && swr.no === 1 && swr.unread === UNREAD + 2, 'RED, not owed: it is in no count', { sfr, swr });
  ok(sp.before && sp.ask === 2 && sp.code === 'transport' && sp.counted, 'a thread\'s walk refused at its second page: the message of its first is counted', sp);
  ok(spr.ask === 2 && spr.unread === UNREAD + 1, 'RED, thrown as it came: it stands in the log and in no count', spr);
  ok(uw.before && uw.refused && uw.heard && uw.counted, 'a batch whose row the index refused: counted with the next message', uw);
  ok(uwr.refused && uwr.heard && uwr.unread === UNREAD + 2, 'RED, not owed: it is in no count', uwr);
  ok(off.ask === 2 && !off.told && off.counted, 'an account switched off while its second page is asked for: the message of the first is counted', off);
  ok(offr.ask === 2 && offr.unread === UNREAD, 'RED, left where it ended: it stands in the log and in no count', offr);
  ok(cr.before && cr.told === 20 && cr.counted && cr.reads === 2, `twenty writes told as failed while one count is read: ${cr.reads} reads of the log for them all, and each is counted`, cr);
  ok(crr.told === 20 && crr.reads === 20, `RED, each its own: ${crr.reads} reads at once`, crr);
  ok(ol.before && ol.held && ol.codes === 'EIO,EIO' && ol.found === UNREAD + 3 && ol.marked === true && ol.unread === 4, 'a mark-read that read before two such messages and answers after them: they are unread, once each', ol);
  ok(olr.held && olr.unread === 2, 'RED, what the other read found not told to it: they are in no count', olr);
  ok(olt.held && olt.unread === 5, 'RED, told of it twice: the first of them is counted twice', olt);
  ok(rf.ask === 2 && !rf.told && rf.counted, 'a fetch refused at its second page: the message of its first is counted', rf);
  ok(rr.ask === 2 && !rr.told && rr.unread === UNREAD, 'RED, thrown as it came: it stands in the log and in no count', rr);
  ok(fa.before && fa.code === 'EIO' && fa.again === 1 && fa.counted && fa.unread === UNREAD + 2, 'a write told as failed with its bytes in the log: the message is counted, once, and the copy sent again adds nothing', fa);
  ok(fr.before && fr.code === 'EIO' && fr.again === 1 && fr.unread === UNREAD + 1, 'RED, nothing owed: its copy is a duplicate, and it is in no count', fr);
  ok(un.zero && un.both, 'a count that could not be read is made with the next message', un);
  ok(ur.zero && ur.unread === 1, 'RED, not owed: the older message the log holds is in no count', ur);
  ok(lg.both && lg.other && lg.right, 'the ids of a count let go before the batch that was in it: counted anew, once each', lg);
  ok(lr.both && lr.other && lr.unread === UNREAD + 3, 'RED, let go and nothing owed: the batch adds what was counted', lr);

  // a log that cannot be read
  const broken = async (E, tag) => {
    const w = await world(E, tag, ONE), h = gate(w.file[ROOM].log, { held: false, code: 'EIO' }), at = w.row(ROOM).readAt;
    let code = null, status = null, said = null; try { said = await w.eng.markRead(A, ROOM); } catch (e) { code = e.code; status = e.status; }
    const out = { code, status, said, kept: w.row(ROOM).unread === UNREAD && w.row(ROOM).readAt === at };
    h.go(); out.next = await w.eng.markRead(A, ROOM); out.unread = w.row(ROOM).unread;
    await w.end(); return out;
  };
  const e = await broken(ENG, 'count-broken'), r = await broken(engineWith('empty-read', 't = await readWithin(`count ${key}`, () => store.readTailSettled(adapterId, convId, { limit, maxBytes: COUNT_BYTES, cold: true }));', 't = await store.readTailSettled(adapterId, convId, { limit, cold: true }).catch(() => ({ records: [], whole: true }));'), 'count-broken-red');
  ok(e.code === 'mark-unreadable' && e.status === 503 && e.kept && e.next === true && e.unread === 0, 'a log that cannot be read: «mark-unreadable», nothing is marked, and the next press works', e);
  ok(r.said === true && !r.kept, 'RED, a failed read taken for an empty log: the row is marked read', r);
}

console.log('④ a page before its places');
{
  const run = async (E, tag, { code = null, held = true, tries } = {}) => {
    const w = await world(E, tag, ONE, { limits: { waitMs: 4000, pageMs: held ? 40 : 4000 } });
    const h = gate(w.file[ROOM].log, { skip: 1, code, held });   // the page's own read comes back; the index's does not
    const page = await w.eng.messagesAsync(A, ROOM, { limit: 50 });
    const out = { n: page.length, says: page.places || null, drawn: placeOf(page, `${ROOM}-m2`), early: w.words(ROOM).length };
    h.go(); await until(() => w.words(ROOM).length > 0 || !held, tries); await sleep(60);
    out.told = w.words(ROOM);
    let again = null; for (let i = 0; i < 50 && (!again || again.places); i++) again = await w.eng.messagesAsync(A, ROOM, { limit: 50 });   // the bound of a page is short here: asked again as a window asks
    out.again = [again.places || null, (placeOf(again, `${ROOM}-m2`) || {}).kind || null];
    await w.end(); return out;
  };
  const [g, u, f, s] = await Promise.all([
    run(ENG, 'late'), run(ENG, 'late-lost', { code: 'EIO' }), run(ENG, 'lost', { code: 'EIO', held: false }),
    run(engineWith('no-word', '    if (later) places.owe(rec.id, convId, { page: true });\n', ''), 'late-silent', { tries: 60 }),
  ]);
  ok(g.n === 12 && g.says === 'later' && !g.drawn && g.early === 0, 'the page comes at its bound, every message in it, and says its places come later', g);
  ok(g.told.join() === 'landed' && g.again[0] === null && g.again[1] === 'topic-reply', 'then one word, «landed», and the page asked again has them', g);
  ok(u.says === 'later' && u.told.join() === 'unread' && u.again[1] === 'topic-reply', 'places that cannot be read after all: one word, «unread»', u);
  ok(f.says === 'unread' && f.told.length === 0, 'a log that fails at once: the page says «unread» itself, and nothing more is told', f);
  ok(s.says === 'later' && s.told.length === 0, 'RED, nothing owed: the window never hears that they came', s);

  // a thread opened: the read of the whole conversation is out, past the bound
  const opened = async (E, tag, { agent = false } = {}) => {
    const w = await world(E, tag, ONE, { limits: { waitMs: 40, pageMs: 4000 } }), h = gate(w.file[ROOM].log);
    const first = await w.eng.threadRead(A, ROOM, `${ROOM}-m1`, { agent }), out = { code: first.code || null, early: w.words(ROOM).length };
    h.go(); await until(() => w.words(ROOM).length > 0, 60); await sleep(60);
    out.told = w.words(ROOM);
    let then = null; for (let i = 0; i < 50 && (!then || !then.ok); i++) then = await w.eng.threadRead(A, ROOM, `${ROOM}-m1`);
    out.then = [!!then.ok, (then.records || []).length > 0];
    await w.end(); return out;
  };
  const [t, ta, tr] = await Promise.all([opened(ENG, 'thread-late'), opened(ENG, 'thread-late-agent', { agent: true }), opened(engineWith('no-thread-word', "if (!agent && (unknown === 'late' || unknown === 'moved')) places.owe(adapterId, convId, { page: true });", ''), 'thread-late-red')]);
  ok(t.code === 'places-unread' && t.early === 0 && t.told.join() === 'landed' && t.then[0] && t.then[1], 'a thread opened past the bound: refused by its name, one word «landed» when its conversation is read, and asked again it is answered', t);
  ok(ta.code === 'places-unread' && ta.told.length === 0, 'an agent asked: the same name, and no window is told', ta);
  ok(tr.code === 'places-unread' && tr.told.length === 0, 'RED, nothing owed: the open pane never hears that it can ask again', tr);

  // on the loop: a reaction taken back (three stood, one name of them known) and a place, both on messages older than what the index holds
  const meanwhile = async (E, tag, { at = 'close', agent = false } = {}) => {
    const w = await world(E, tag, ONE, { limits: { waitMs: 4000, pageMs: 4000, records: 4 } }), f = w.file[ROOM], on = `${ROOM}-m3`;
    if (agent) await w.eng.setReach(A, ROOM, { principal: AGP, level: 'visible' });
    await w.eng.store.appendSide(A, ROOM, [{ k: 'rx', msg: on, at: NOW - 5000, form: 'snapshot', list: [{ key: 'THUMBSUP', count: 3, by: ['u-x'] }], src: 'event' }]);
    const log = gate(f.log, { skip: 1 }), side = gate(f.side, { skip: 1, at });   // the page's own read comes back; its side lines wait, before they are read or after
    const p = look(agent ? w.eng.readForAsync(AG, A, ROOM, { limit: 50 }) : w.eng.messagesAsync(A, ROOM, { limit: 50 }));
    const waits = await until(() => (seam.opens.get(f.log) || 0) > 1 && (at === 'close' ? side.holds() : (seam.opens.get(f.side) || 0) > 1));
    await w.eng.appendSides(A, ROOM, [{ k: 'rx', msg: on, at: NOW - 1000, form: 'delta', op: 'remove', key: 'THUMBSUP', actor: { id: 'u-z', name: '' }, src: 'event' }]);
    await w.eng.store.widenPlaces(A, ROOM, [{ vendorId: `${ROOM}-m7`, threadKey: `${ROOM}-top` }], { src: 'walk' });
    const told = await until(() => w.told.some((m) => m && m.patches && m.patches[rowKey(ROOM)])), first = told && !p.ended;
    side.go(); log.go(); await until(() => p.ended);
    const list = agent ? (p.value && p.value.records) || [] : p.value || [], find = (id) => list.find((m) => m && m.vendorId === `${ROOM}-${id}`) || {};
    const head = find('m1').place, up = (find('m3').reactions || []).find((x) => x.key === 'THUMBSUP');
    const out = { waits, first, n: list.length, up: up ? up.count : 0, kind: (find('m7').place || {}).kind || null, replies: (head && head.thread && head.thread.count) || 0, line: String((find('m7').placeText || {}).line || '') };
    await w.end(); return out;
  };
  const [m, b, a, ns, tw, np] = await Promise.all([
    meanwhile(ENG, 'meanwhile'), meanwhile(ENG, 'meanwhile-read', { at: 'open' }), meanwhile(ENG, 'meanwhile-agent', { agent: true }),
    meanwhile(engineWith('side-unheard', 'if (sides && page.sides.length) {', 'if (false) {'), 'meanwhile-red-1'),
    meanwhile(engineWith('side-twice', 'page.sides.filter((x) => !read.has(sideKey(x)))', 'page.sides'), 'meanwhile-red-2', { at: 'open' }),
    meanwhile(engineWith('place-unheard', 'for (let n = 0; n < page.placed.length;) {', 'for (let n = 0; n < 0;) {'), 'meanwhile-red-3'),
  ]);
  ok(m.waits && m.first && m.n === 12 && m.up === 2 && m.kind === 'topic-reply', 'a reaction taken back and a place given while the page waits are told before the page — and are in it', m);
  ok(b.waits && b.first && b.up === 2, 'the same where the line stands in what was read: counted once', b);
  ok(a.waits && a.n === 12 && a.up === 2 && a.line.includes(`in thread ${ROOM}-top`), 'an agent\'s page the same', a);
  ok(ns.first && ns.up === 3 && ns.kind === 'topic-reply', `RED, the side lines not heard: the page comes after the word and still says ${ns.up}`, ns);
  ok(tw.first && tw.up === 1, `RED, a line heard and read laid on twice: ${tw.up}`, tw);
  ok(np.first && np.up === 2 && np.kind === null && np.replies === m.replies - 1, 'RED, the place not heard: the reply stands outside its thread, and the thread counts one fewer', { np, replies: m.replies });
}

console.log('⑤ taken away meanwhile');
{
  const run = async (E, tag, act, ask) => {
    const w = await world(E, tag, ONE, { limits: { waitMs: 4000, pageMs: 4000 } });
    await w.eng.setReach(A, ROOM, { principal: AGP, level: 'visible' });
    const h = gate(w.file[ROOM].log, { skip: 1 }), p = look(ask(w));
    await until(() => (seam.opens.get(w.file[ROOM].log) || 0) > 1);
    await act(w); h.go(); await until(() => p.ended);
    const v = p.value, out = { ended: p.ended, code: (v && v.code) || null, none: v === null, words: J(v || '').includes('line 9') };
    await w.end(); return out;
  };
  const agent = (w) => w.eng.readForAsync(AG, A, ROOM, { limit: 50 }), page = (w) => w.eng.messagesAsync(A, ROOM, { limit: 50 });
  const withdrawn = (w) => w.eng.setReach(A, ROOM, { principal: AGP, level: null });
  const gone = (w) => w.eng.store.index.update(() => { const rows = w.eng.store.index.rows(); w.eng.store.index.touch(rowKey(ROOM)); delete rows[rowKey(ROOM)]; });
  const NOLOOK = engineWith('no-second-look', '    const c = convFor(adapterId, convId);   // the grants again, after the await — before EVERY reply, «unreadable» too (follow r6617 R5)\n    if (!c.en || !c.rec || c.rec.enabled === false) return ACL.notFound();\n    if (!ACL.canSee(reachFor(ctx, c.rec, c.en).level)) return ACL.notFound();\n', '    const c = c0;\n');
  const STILL = engineWith('still-there', 'const there = known(rec.id, convId);', 'const there = true;');
  const [g, keeps, d, n, s] = await Promise.all([run(ENG, 'withdrawn', withdrawn, agent), run(ENG, 'kept', async () => {}, agent), run(ENG, 'gone', gone, page), run(NOLOOK, 'withdrawn-red', withdrawn, agent), run(STILL, 'gone-red', gone, page)]);
  ok(keeps.words && g.ended && g.code === 'not-found' && !g.words, 'an agent whose access is taken while its page waits is told «not found», and none of its words', { g, keeps });
  ok(d.ended && d.none, 'a window whose conversation is removed meanwhile is answered nothing', d);
  ok(n.words && s.words, 'RED, neither looked at again after the wait: both hand the words over', { n, s });

  // an agent whose command ended while its answer waited: handed to nobody, so nothing is marked as read by it
  const left = async (E, tag, ask) => {
    const w = await world(E, tag, ONE, { limits: { waitMs: 4000, pageMs: 4000 } }), end = new AbortController();
    await w.eng.setReach(A, ROOM, { principal: AGP, level: 'visible' });
    const h = gate(w.file[ROOM].log, { skip: ask === 'thread' ? 0 : 1 });
    const p = look(ask === 'thread' ? w.eng.readThreadFor(AG, A, ROOM, `${ROOM}-m1`, { signal: end.signal }) : w.eng.readForAsync(AG, A, ROOM, { limit: 50, signal: end.signal }));
    await until(() => (seam.opens.get(w.file[ROOM].log) || 0) > (ask === 'thread' ? 0 : 1));
    end.abort(); h.go(); await until(() => p.ended); await sleep(60);
    const out = { ended: p.ended, code: (p.value && p.value.code) || null, marked: (w.row(ROOM).agentReads || []).length }; await w.end(); return out;
  };
  const NOBODY = engineWith('nobody-asked', 'const askerLeft = (signal) => (signal && signal.aborted ?', 'const askerLeft = (signal) => (false ?');
  const [lp, lt, np, nt] = await Promise.all([left(ENG, 'left-page', 'page'), left(ENG, 'left-thread', 'thread'), left(NOBODY, 'left-page-red', 'page'), left(NOBODY, 'left-thread-red', 'thread')]);
  ok(lp.code === 'gone' && lp.marked === 0 && lt.code === 'gone' && lt.marked === 0, 'an agent whose command ended while its page, or its thread, waited: nothing is marked as read by it', { lp, lt });
  ok(np.marked === 1 && nt.marked === 1, 'RED, its leaving not looked at: the conversation says it read what nobody was handed', { np, nt });

  // a thread's walk an agent asked for waits for the places first, then spends a call of the service: what it may is looked at after that wait
  const walks = async (E, tag, { act = async () => {}, on = ['m1'], share = 100 } = {}) => {
    let calls = 0; const verbs = (_w, deps) => ({ threadHistory: async () => { calls++; deps.meter(1); return { records: [], anchor: null, reachedAnchor: true, complete: true }; } });
    const w = await world(E, tag, ONE, { limits: { waitMs: 60e3 }, verbs, settings: { 'channels.agentBudgetSharePct': share }, caps: { budget: { unit: 'request', default: 4, settingKey: null, metered: true } } });
    await w.eng.setReach(A, ROOM, { principal: AGP, level: 'visible' });
    const h = gate(w.file[ROOM].log), asks = on.map((id) => look(w.eng.agentThreadRefresh(AG, A, ROOM, `${ROOM}-${id}`)));
    await until(() => (seam.opens.get(w.file[ROOM].log) || 0) > 0);
    await act(w); h.go(); await until(() => asks.every((p) => p.ended));
    const out = { calls, said: asks.map((p) => (p.value && (p.value.ok ? 'walked' : p.value.code)) || p.code).sort().join() }; await w.end(); return out;
  };
  const SHARE = "    if (by === 'agent') { const sh = agentShareRefusal(rec, e); if (sh) return sh; }   // several asked together";
  const [wk, wd, wdr, sb, sbr] = await Promise.all([
    walks(ENG, 'walk-agent'), walks(ENG, 'walk-withdrawn', { act: withdrawn }), walks(engineWith('walk-any-reach', '    if (sees && !sees()) return ACL.notFound();', '    '), 'walk-withdrawn-red', { act: withdrawn }),
    walks(ENG, 'walk-share', { on: ['m1', 'm9'], share: 25 }), walks(engineWith('walk-any-share', SHARE, '    // several asked together'), 'walk-share-red', { on: ['m1', 'm9'], share: 25 }),
  ]);
  ok(wk.calls === 1 && wk.said === 'walked' && wd.calls === 0 && wd.said === 'not-found', 'an agent whose access is taken while its thread\'s walk waits: «not found», and the service is asked nothing', { wk, wd });
  ok(wdr.calls === 1 && wdr.said === 'not-found', 'RED, its reach looked at after the walk alone: a call is spent for an agent that may not read', wdr);
  ok(sb.calls === 1 && sb.said === 'vendor-budget,walked', 'two walks asked together by agents whose share of the minute is one call: one is made, the other told so', sb);
  ok(sbr.calls === 2 && sbr.said === 'walked,walked', 'RED, the share looked at before the wait alone: both are made', sbr);
  // the bound of an agent's own wait, the whole answer: where the messages stand, and their side lines
  const bound = async (E, tag, ask, file) => {
    const w = await world(E, tag, ONE, { limits: { waitMs: 60e3, pageMs: 60e3, agentMs: 60 } });
    await w.eng.setReach(A, ROOM, { principal: AGP, level: 'visible' });
    if (ask === 'thread' && file === 'side') await w.eng.messagesAsync(A, ROOM, { limit: 50 });   // its places stand: the side lines alone are waited for
    const h = gate(w.file[ROOM][file], { skip: ask === 'page' && file === 'log' ? 1 : 0 }), p = look(ask === 'thread' ? w.eng.readThreadFor(AG, A, ROOM, `${ROOM}-m1`) : w.eng.readForAsync(AG, A, ROOM, { limit: 50 }));
    const ended = await until(() => p.ended, 200), v = p.value || {}, out = { ended, code: v.code || null, says: String(v.placesNote || ''), n: (v.records || []).length };
    h.go(); await until(() => p.ended); await w.end(); return out;
  };
  // …and a person's thread asked for while that side log still stands: the agent's bound is the agent's
  const shared = async (E, tag) => {
    const w = await world(E, tag, ONE, { limits: { waitMs: 4000, pageMs: 4000, agentMs: 60 } }), on = `${ROOM}-m1`, f = w.file[ROOM].side;
    await w.eng.setReach(A, ROOM, { principal: AGP, level: 'visible' });
    await w.eng.store.appendSide(A, ROOM, [{ k: 'rx', msg: on, at: NOW - 5000, form: 'snapshot', list: [{ key: 'THUMBSUP', count: 3, by: ['u-x'] }], src: 'event' }]);
    await w.eng.messagesAsync(A, ROOM, { limit: 50 });   // its places stand
    const h = gate(f), a = look(w.eng.readThreadFor(AG, A, ROOM, on)), agent = await until(() => a.ended, 200);
    const p = look(w.eng.threadRead(A, ROOM, on)); await until(() => p.ended || seam.opens.get(f) > 1, 200);
    const waits = !p.ended; h.go(); await until(() => p.ended);
    const m = ((p.value && p.value.records) || []).find((r) => r.vendorId === on) || {}, up = (m.reactions || []).find((x) => x.key === 'THUMBSUP');
    const out = { agent, waits, up: up ? up.count : 0 }; await w.end(); return out;
  };
  const LONG = engineWith('a-page-s-bound', 'const agentWait = () => Math.min(places.LIMITS.waitMs, places.LIMITS.agentMs);', 'const agentWait = () => places.LIMITS.waitMs;');
  const [bp, bt, bs, rp, rt, rs, un, sh, shr] = await Promise.all([
    bound(ENG, 'bound-page', 'page', 'log'), bound(ENG, 'bound-thread', 'thread', 'log'), bound(ENG, 'bound-sides', 'thread', 'side'),
    bound(LONG, 'bound-page-red', 'page', 'log'), bound(LONG, 'bound-thread-red', 'thread', 'log'), bound(LONG, 'bound-sides-red', 'thread', 'side'),
    bound(engineWith('sides-unsaid', 'unsided: !sides', 'unsided: false'), 'bound-sides-unsaid', 'thread', 'side'),
    shared(ENG, 'bound-shared'), shared(engineWith('one-bound-for-all', 'lateMs = places.LIMITS.waitMs)', 'lateMs = ms)'), 'bound-shared-red'),
  ]);
  ok(sh.agent && sh.waits && sh.up === 3, 'a person\'s thread asked for while the side log an agent gave up on still stands: it waits its own bound, and has its reactions', sh);
  ok(shr.agent && !shr.waits && shr.up === 0, 'RED, the agent\'s bound taken for the read\'s: the person\'s thread comes without them', shr);
  ok(un.ended && un.n > 0 && !un.says, 'RED, side lines that did not come and nobody told: the agent reads a text as if it were never edited', un);
  ok(bp.ended && bp.says.includes('where these messages stand') && !bp.says.includes('edits') && bp.n === 12 && bt.ended && bt.code === 'places-unread' && bs.ended && bs.says.includes('edits') && !bs.says.includes('where these') && bs.n > 0, 'an agent\'s page, its thread, and a thread whose side lines do not come: each answered at the agent\'s bound, and says what it could not read', { bp, bt, bs });
  ok(!rp.ended && !rt.ended && !rs.ended, 'RED, a person\'s bound: none has answered by then', { rp, rt, rs });
  const route = (src) => { const at = src.indexOf("app.get('/api/agent/channels/read'"), body = src.slice(at, src.indexOf('\napp.', at + 10)); return at > 0 && body.split('signal: gone.signal').length === 4 && body.indexOf("res.on('close'") > 0 && body.indexOf("res.on('close'") < body.indexOf('await '); };
  const AR = read('src/agent-routes.js');
  ok(route(AR), 'the agents\' route listens for the end of the command before its first wait, and hands it to each of the three reads');
  ok(!route(anchored(AR, 'around, { signal: gone.signal })', 'around)', 'the read around one not told')) && !route(anchored(AR, "  const gone = new AbortController(); res.on('close', () => { if (!res.writableEnded) gone.abort(); });\n  if (!(await coldGate(eng, s, id, key, res))) return;\n", "  if (!(await coldGate(eng, s, id, key, res))) return;\n  const gone = new AbortController(); res.on('close', () => { if (!res.writableEnded) gone.abort(); });\n", 'listened for after a wait')), 'CONTROL: one read not told of it, and a listener put on after a wait, are named');
  ok(PL.LIMITS.agentMs < CALL.BUDGETS.read, `an agent waits for places (${PL.LIMITS.agentMs} ms) less than its command does (${CALL.BUDGETS.read} ms): it hears that they could not be read`, PL.LIMITS);
}

console.log('⑥ a watcher\'s place rule');
{
  const run = async (E, tag, rule, rec) => {
    const w = await world(E, tag, ONE, { limits: { waitMs: 50, pageMs: 50 }, settings: { 'channels.pushCoalesceSeconds': 0 } });
    const out = { set: await watch(w, rule) };
    const h = gate(w.file[ROOM].log);
    await w.push(ROOM, rec); await w.eng.settleWakes();
    out.asked = seam.opens.get(w.file[ROOM].log) || 0; out.woke = w.woke.length; out.why = w.woke.some((x) => x.text.includes(F.WHY_UNPLACED));
    h.go(); await sleep(60); await w.eng.settleWakes(); out.after = w.woke.length;
    await w.end(); return out;
  };
  const answer = msg(ROOM, 'answer', 25, 'brook', 'an answer to something', { replyTo: `${ROOM}-m3` }), plain = msg(ROOM, 'plain', 25, 'brook', 'a word about the outage');
  const PLACE = { kind: 'reply-to-mine' }, WORD = { kind: 'keyword', value: 'outage' };
  const [g, k, n, a] = await Promise.all([
    run(ENG, 'watch', PLACE, answer), run(ENG, 'watch-word', WORD, plain),
    run(engineWith('unsaid', 'placesUnknown = !at.ix;', 'placesUnknown = false;'), 'watch-red', PLACE, answer), run(engineWith('always-asked', 'if (order.some(asksPlaces)) {', 'if (order.length) {'), 'watch-word-red', WORD, plain),
  ]);
  ok(g.set && g.woke === 1 && g.why && g.after === 1, 'where the answer stands is not known at the bound: one turn, the line that says why in it, and none when the places come', g);
  ok(k.set && k.woke === 1 && !k.why && k.asked === 0, `a batch whose rules ask no place reads no index (${k.asked} opens)`, k);
  ok(n.set && n.woke === 0, 'RED, the rule judged as if the places were known: nobody is told', n);
  ok(a.set && a.asked > 0, `RED, asked for every batch: ${a.asked} opens`, a);
}

console.log('⑦ the census');
{
  // a function of a file = a line that opens one two spaces in, to the next such line; a comment is no code
  const START = /^ {2}(async )?function (\w+)|^ {2}const (\w+) = (async )?\(/;
  const code = (l) => (/^\s*(\*|\/\/|\/\*)/.test(l) ? '' : l.replace(/(^|\s)\/\/.*$/, ''));
  const functionsOf = (src) => {
    const out = []; let cur = null;
    for (const l of src.split('\n')) { const m = START.exec(l); if (m) { cur = { name: m[2] || m[3], awaits: !!(m[1] || m[4]), lines: [] }; out.push(cur); } if (cur) cur.lines.push(code(l)); }
    for (const f of out) if (f.lines.some((l) => l.includes('(async () =>'))) f.awaits = true;
    return out;
  };
  // THE STORE: an awaited function calls none that reads the log or the places on the loop; the trim takes them in hand. The ids a writer judges by
  // are made off the loop for every writer (r16194): no synchronous maker stands
  const READS = ['readTail', 'findRecord', 'findRecordsBounded', 'oldestRecord', 'countSince', 'patched', 'patchedOne', 'dedupSet', 'placesOf', 'sideLines'];
  const GIVEN = ['trim'];
  const storeFaults = (src) => functionsOf(src).filter((f) => f.awaits).flatMap((f) => f.lines.flatMap((l) => [
    ...READS.filter((n) => new RegExp(`(?<![\\w.$]|function )${n}\\(`).test(l) && !(f.name === 'placesFirst' && l.includes('if (placeCache.has(k)) return'))),
    ...GIVEN.filter((n) => new RegExp(`(?<![\\w.$])${n}\\(`).test(l) && !/\bplaces: /.test(l)),
  ].map((n) => `${f.name} → ${n}`)));
  const st = storeFaults(ST_SRC), awaited = functionsOf(ST_SRC).filter((f) => f.awaits).length;
  ok(awaited > 40 && !st.length && !/function dedupSet\(/.test(ST_SRC), `no awaited function of the store (${awaited}) reads the log or the places on the loop, a writer's ids among them`, st);
  const st1 = storeFaults(anchored(ST_SRC, 'async function oldestRecordAsync(', 'async function plantedReader(a, c) { return patchedOne(a, c, null); }\n  async function oldestRecordAsync(', 'a planted reader'));
  const st2 = storeFaults(anchored(ST_SRC, 'floorDays, places: await placesFirst(adapterId, convId) })', 'floorDays })', 'the trim without the places'));
  ok(st1.join() === 'plantedReader → patchedOne' && st2.join() === 'trimAsync → trim', 'CONTROL: a new awaited reader that patches on the loop is named, and a trim that is handed no places', { st1, st2 });

  // WHO STILL READS ONE OF THE TWO FILES ON THE LOOP — a closed list (r16209 B: listed here, judged by the hour's line): the function, what it calls, how
  // often it is written, on what occasion, and what bounds the read
  const SIDE = 'a side line that takes the side log past 1 MiB: its newest 2 MiB folded, one such rewrite a second for the whole hub', GROUP = 'none: a group\'s messages name no thread, so it has no side log';
  const APPEND = `a copy of a stored message that names its thread · ${SIDE}`;
  const STAYS = {
    'src/server/channels-engine.js': {
      'fetchMissing widenPlaces 1': `a copy of a stored message by its id · ${SIDE}`, 'landById appendRecords 1': APPEND, 'landById widenPlaces 1': SIDE, 'recheckOne widenPlaces 1': SIDE,
      'msgHeld findRecord 1': 'a card asks whether a message is stored · the log from its end to it', 'ingest appendRecords 1': APPEND, 'onPushEvent appendRecords 1': APPEND, 'onPushEvent appendSide 1': SIDE,
      'unreadSince countSince 1': 'a pass or an own send that moves the read mark · the log from its end to the mark', 'olderFlight prependRecords 1': 'a store without the awaited door (none here)',
      'olderPage oldestRecord 1': 'a scroll back past the log · one window at its head', 'ownerRecordOf readTail 1': 'a picture asked for · its newest 5,000', 'attachment readTail 1': 'a file asked for · its newest 5,000', 'attachment readSide 1': 'a file asked for · the newest 2 MiB of the side log',
      'messageFacts readSide 1': 'a message\'s facts asked for · the side log', 'messageFacts readTail 1': 'a message\'s facts asked for · its newest 5,000', 'messageFacts appendSide 1': SIDE,
      'reactionsFor readSide 1': 'side lines pushed, where the caller hands none · the side log', 'threadRefresh appendRecords 1': APPEND, 'revisionsPass readSide 1': 'the hourly recheck · the side log, a conversation', 'appendSides appendSide 1': SIDE, 'recallMessage readSide 1': 'a recall pressed · the side log',
      'authorIsOurs readTail 1': 'a face asked for that no row names · its newest 500', 'attentionTail readTail 1': 'the attention view · its newest 50', 'storedHit oldestRecord 1': 'a vendor\'s search hit · one window', 'storedHit findRecord 1': 'a vendor\'s search hit · the log from its end to it', 'vendorSearch findRecord 1': 'a vendor\'s search hit · the log from its end to it',
      'decisionTail readTail 1': 'a judged rule · the messages it shows', 'healSelfAt readTail 1': 'once a row whose own instant is not known · its newest messages',
    },
    'src/server/channels-access.js': { 'estimateScope readTail 1': 'a filter\'s preview · the cap a conversation', 'estimateFilter readTail 1': 'a filter\'s preview · its cap' },
    'src/server/channels-outbound.js': { 'proposeRecall readSide 1': 'a recall proposed · the side log', 'sharedSince readTail 1': 'a file sent in parts · its newest messages', 'reconcileRecall readSide 1': 'a recall found again · the side log' },
    'src/server/groups-engine.js': {   // an agent group's own log: the hub writes it itself, no side log
      'appendIn appendRecords 1': GROUP, 'clearMessages appendRecords 1': GROUP, 'readFolded readTail 1': 'a group\'s messages for one turn of an agent · what was asked for and as many as were cleared', 'readFoldedAsync readTail 1': 'a store without the awaited reader (none here)',
      'originalsOf findRecordsBounded 1': 'the messages a clear took · the walk\'s own bound', 'originalsOf findRecord 1': 'a store without the walk (none here)', 'originalsOfAsync findRecord 1': 'a store without the awaited reader (none here)',
    },
    [PL_REL]: {}, 'src/routes/channels.js': {}, 'src/agent-routes.js': {},
  };
  const CALL = /\bstore\.(readTail|findRecord|findRecordsBounded|oldestRecord|countSince|placesOf|appendRecords|prependRecords|trim|readSide|widenPlaces|appendSide|trimSide)\(/g;
  const sitesOf = (src) => { const m = new Map(); for (const f of functionsOf(src)) for (const l of f.lines) for (const c of l.matchAll(CALL)) { const k = `${f.name} ${c[1]}`; m.set(k, (m.get(k) || 0) + 1); } return [...m].map(([k, n]) => `${k} ${n}`).sort(); };
  const faults = (rel, src) => { const got = sitesOf(src), want = Object.keys(STAYS[rel]).sort(); return { more: got.filter((x) => !want.includes(x)), gone: want.filter((x) => !got.includes(x)) }; };
  const all = Object.keys(STAYS).map((rel) => ({ rel, ...faults(rel, read(rel)) })), bad = all.filter((x) => x.more.length || x.gone.length);
  ok(bad.length === 0, `who reads one of the two files on the loop is the closed list (${Object.values(STAYS).reduce((n, x) => n + Object.keys(x).length, 0)} places in ${Object.keys(STAYS).length} files)`, bad);
  const raw = read(ENG_REL), one = faults(ENG_REL, anchored(raw, '    const pg = await pageBefore(adapterId, convId, { before, beforeId, limit });\n    if (pg.failed) return { ok: false, code: \'page-unreadable\'', '    store.readSide(adapterId, convId, {});\n    const pg = await pageBefore(adapterId, convId, { before, beforeId, limit });\n    if (pg.failed) return { ok: false, code: \'page-unreadable\'', 'a page that reads'));
  ok(one.more.join() === 'messagesAsync readSide 1' && one.gone.length === 0, 'CONTROL: a window\'s page that reads the side log on the loop is named', one);
}

console.log('⑧ a side log that moves under its read, or cannot be read');
{
  const LATE = `${ROOM}-m7`, IN = `${ROOM}-late`, keyIn = (t) => ((t.records || []).find((r) => r.vendorId === LATE) || {}).threadKey || null;
  const moves = async (E, tag) => {
    const w = await world(E, tag, ONE), st = w.eng.store, h = gate(w.file[ROOM].side, { at: 'close', only: true }), first = look(st.readTailSettled(A, ROOM, { limit: 50 }));
    const holds = await until(() => h.holds());   // the side log is read and not answered yet: a place is written under it
    const wrote = (await st.appendSide(A, ROOM, [{ k: 'pl', msg: LATE, at: T0 + 100 * MIN, src: 'history', threadKey: IN, root: null }])).appended;
    h.go(); await until(() => first.ended);
    const out = { holds, wrote, then: keyIn(await st.readTailSettled(A, ROOM, { limit: 50 })) }; await w.end(); return out;
  };
  const SAYS = "    if (list.some((x) => x && x.k === 'pl')) sideMoves(`${adapterId}/${convId}`);";
  const [m, mr] = await Promise.all([moves(ENG, 'side-moves'), moves(overStore(anchored(ST_SRC, SAYS, '', 'a side line that says nothing', { count: 2 }), 'side-silent'), 'side-moves-red')]);
  ok(m.holds && m.wrote === 1 && m.then === IN, 'a place written while the side log is read: the next page has it', m);
  ok(mr.holds && mr.wrote === 1 && mr.then === null, 'RED, the read not told: what it read is kept, and the place is in no page', mr);

  // a place is not written over what could not be read, a trim changes nothing, and messages asked for by their ids are not handed on without their places
  const broken = async (E, tag) => {
    const w = await world(E, tag, ONE), st = w.eng.store, f = w.file[ROOM], now = () => [f.log, f.side].map((p) => fs.readFileSync(p, 'utf8')).join('|'), was = now();
    const h = gate(f.side, { held: false, code: 'EIO' }), codeOf = (p) => p.then(() => null, (e) => e.code);
    const widen = await codeOf(st.widenPlaces(A, ROOM, [{ vendorId: LATE, threadKey: IN }])), wide = now() === was;
    const many = await codeOf(st.findRecordsAsync(A, ROOM, [`${ROOM}-m1`, `${ROOM}-m9`]));
    const trim = await st.trimAsync(A, ROOM, { maxRecords: 6, floorDays: 0 }), same = now() === was;
    h.go(); const after = await st.trimAsync(A, ROOM, { maxRecords: 6, floorDays: 0 });
    const out = { widen, wide, many, removed: trim.removed, same, after: after.removed }; await w.end(); return out;
  };
  const b = await broken(ENG, 'side-broken'), r = await broken(overStore(anchored(anchored(anchored(ST_SRC,
    '    if (pm.unread) throw ', '    if (false) throw ', 'a widening over an unread side log'), '    if (pl.unread) throw ', '    if (false) throw ', 'messages without their places'), '    if (pl.unread) {\n', '    if (false) {\n', 'a trim over an unread side log'), 'side-unread-taken'), 'side-broken-red');
  ok(b.widen === 'EIO' && b.wide && b.many === 'ECHANGED' && b.removed === 0 && b.same, 'a side log that cannot be read: the widening says so and writes no line, the messages asked for by id are not handed on, the trim leaves both files as they are', b);
  ok(b.after > 0, 'CONTROL: read again, the same trim cuts the log', b);
  ok(r.widen === null && !r.wide && r.many === null && r.removed > 0 && !r.same, 'RED, a failed read taken for «no places»: a line is written, the messages come without them, and the trim cuts', r);
}
console.log('⑨ a fetch or a thread\'s walk that does not come to its end');
{
  // two pages, the second refused, or the account switched off while it is asked for; or one page, whose row the index refuses. The first one's
  // message stands in the log. Then the whole of it again, where that message is a copy
  const cut = async (E, tag, road, how) => {
    let asks = 0, w = null; const rec = msg(ROOM, 'cut', 25, 'brook', 'a word about the outage', road === 'walk' ? { threadKey: `${ROOM}-top`, root: `${ROOM}-m1`, replyTo: `${ROOM}-m1` } : {});
    const page = async () => {
      if (++asks !== 2 || how === 'row') return { records: [rec], anchor: 'a1', reachedAnchor: asks > 1 || how === 'row', complete: true };
      if (how === 'refused') throw new CH.ChannelError('transport', 'made up', { retryable: true });
      await w.eng.setEnabled(A, false); return { records: [], anchor: 'a2', reachedAnchor: true, complete: true };
    };
    w = await world(E, tag, ONE, { settings: { 'channels.pushCoalesceSeconds': 0 }, verbs: () => (road === 'walk' ? { threadHistory: page } : { history: page }) });
    const go = () => (road === 'walk' ? w.eng.threadRefresh(A, ROOM, `${ROOM}-m1`) : w.eng.refresh(A, ROOM)).then((r) => !!r.ok, () => false);
    const out = { set: await watch(w, { kind: 'keyword', value: 'outage' }) }, o = how === 'row' ? refuseOnce(w, road === 'walk' ? /threadWalks/ : /freshRecs\.length/) : null;
    out.first = await go(); if (o) { o.back(); out.no = o.no; }
    await w.eng.settleWakes(); out.woke = w.woke.length; out.place = w.row(ROOM).anchor || null;
    if (how === 'off') await w.eng.setEnabled(A, true);
    w.now = NOW + 10 * MIN; out.then = await go(); await w.eng.settleWakes(); out.asks = asks; out.after = w.woke.length;
    await w.end(); return out;
  };
  const CASES = [['fetch', 'refused', 3], ['fetch', 'off', 3], ['fetch', 'row', 2], ['walk', 'refused', 3], ['walk', 'off', 3], ['walk', 'row', 2]], says = (l) => l.map((x, i) => `${CASES[i].slice(0, 2).join(' ')} ${x.woke}/${x.after}`).join(', ');
  const SILENT = M.load(ENG_REL, [
    ['if (!freshRecs.length || removedUnder(rec)) throw err; cut = { err }; complete = false; }', 'throw err; }'], ['if (freshRecs.length && !removedUnder(rec)) { cut = { ended: true }; complete = false; break; } ', ''],
    ['if (!fresh.length || removedUnder(rec)) throw err; cut = err; }', 'throw err; }'], ['tell(); return orOwed(rec, freshRecs.length', 'return orOwed(rec, freshRecs.length'], ['tell(); return orOwed(rec, landed.fresh.length', 'return orOwed(rec, landed.fresh.length'],
  ].reduce((src, [was, is]) => anchored(src, was, is, 'what a cut fetch brought, told'), ENG_SRC), 'cut-in-silence');
  const [g, r] = await Promise.all([[ENG, 'cut'], [SILENT, 'cut-silent']].map(([E, tag]) => Promise.all(CASES.map(([road, how]) => cut(E, `${tag}-${road}-${how}`, road, how)))));
  // (a fetch whose account is switched off answers its asker at once and ends behind that answer: its wake is counted once the next fetch has come and gone)
  ok(g.every((x, i) => x.set && !x.first && x.then && x.asks >= CASES[i][2] && (CASES[i][1] !== 'row' || x.no === 1)) && g.every((x, i) => (x.woke === 1 || CASES[i].slice(0, 2).join() === 'fetch,off') && x.after === 1), `what it stored wakes its watcher, and the same message again as a copy does not: ${says(g)}`, g);
  ok(g.every((x) => x.place === null), 'its place in the conversation stays where it was: the next one asks from there', g);
  ok(r.every((x, i) => x.set && !x.first && x.then && x.asks >= CASES[i][2] && x.woke === 0 && x.after === 0), `RED, thrown as it came: nobody is ever told of it: ${says(r)}`, r);

  // …and one that came whole, on an account whose push misses messages: the note of that (checkDemotion) is written once the message is told, and a disk that refuses the note costs no wake
  const missed = async (E, tag, road) => {
    const rec = msg(ROOM, 'missed', 6000, 'brook', 'a word about the outage', road === 'walk' ? { threadKey: `${ROOM}-top`, root: `${ROOM}-m1`, replyTo: `${ROOM}-m1` } : {});
    let asks = 0; const page = async () => (road === 'fetch' && !asks++ ? { records: [], anchor: 'a0', reachedAnchor: true, complete: true } : { records: [rec], anchor: 'a1', reachedAnchor: true, complete: true });
    const w = await world(E, tag, ONE, { settings: { 'channels.pushCoalesceSeconds': 0 }, verbs: () => (road === 'walk' ? { threadHistory: page } : { history: page }) });
    const out = { set: await watch(w, { kind: 'keyword', value: 'outage' }) };
    if (road === 'fetch') { await w.eng.refresh(A, ROOM); w.now = NOW + MIN; }   // its place first: only a fetch from a place says what the push missed — and only while the push lane counts as alive (90 s after its last word)
    out.told = await (road === 'walk' ? w.eng.threadRefresh(A, ROOM, `${ROOM}-m1`) : w.eng.refresh(A, ROOM)).then((r) => (r.ok ? 'whole' : r.code), (e) => e.code);
    await w.eng.settleWakes(); out.woke = w.woke.length; await w.end(); return out;
  };
  const NOTE = ['  async function checkDemotion(rec) {\n', "  async function checkDemotion(rec) {\n    throw Object.assign(new Error('made up'), { code: 'EIO' });\n"];   // the note's write refused, whatever it would say
  const TOLD_AT = '    tell();   // P2: the funnel (B-54e3, 主开发 r16411: before the demotion\'s write, which a disk may refuse — that costs no wake)\n', THEN = '    if (judged) await (cut ? checkDemotion(rec).catch(noteUnwritten(rec)) : checkDemotion(rec));   // …and beside a cut it never takes the place of what cut the fetch (主开发 r16460 (b))\n';
  const AT_WALK = "    tell();\n    if (landed.fresh.length && lane.via === 'push' && lane.carryContent) {\n", END_WALK = '    notify([`${adapterId}/${convId}`]);\n    notifyThreads(adapterId, convId, [key]);\n';
  const noted = (more, tag) => M.load(ENG_REL, [NOTE, ...more].reduce((src, [was, is]) => anchored(src, was, is, 'the note of a push that misses, refused'), ENG_SRC), tag);
  const NOTED = noted([], 'note-refused'), NOTED_FIRST = noted([[TOLD_AT + THEN, THEN + TOLD_AT], [AT_WALK, AT_WALK.replace('    tell();\n', '')], [END_WALK, `    tell();\n${END_WALK}`]], 'note-before-the-telling');
  const [n, nr] = await Promise.all([[NOTED, 'noted'], [NOTED_FIRST, 'noted-red']].map(([E, tag]) => Promise.all(['fetch', 'walk'].map((road) => missed(E, `${tag}-${road}`, road)))));
  ok(n.every((x) => x.set && x.told !== 'whole' && x.woke === 1), 'a disk that refuses the note of a push that misses: the message wakes its watcher, by a fetch and by a walk', n);
  ok(nr.every((x) => x.set && x.told !== 'whole' && x.woke === 0), 'RED, the note first (the release): the message stands in the log and nobody is told', nr);

  // …and beside a CUT that note's refusal never takes the place of what cut it (主开发 r16460 (b)): the service's own refusal is what comes out, its time with it
  const both = async (E, tag, road) => {
    const rec = msg(ROOM, 'both', 6000, 'brook', 'a word about the outage', road === 'walk' ? { threadKey: `${ROOM}-top`, root: `${ROOM}-m1`, replyTo: `${ROOM}-m1` } : {}); let asks = road === 'walk' ? 1 : 0;
    const page = async () => {   // a fetch's place first, then the page with the message, then the refusal
      if (++asks === 1) return { records: [], anchor: 'a0', reachedAnchor: true, complete: true };
      if (asks === 2) return { records: [rec], anchor: 'a1', reachedAnchor: false, complete: true };
      throw new CH.ChannelError('rate-limited', 'made up', { retryable: true, detail: { retryAfterSec: 77 } });
    };
    const w = await world(E, tag, ONE, { settings: { 'channels.pushCoalesceSeconds': 0 }, verbs: () => (road === 'walk' ? { threadHistory: page } : { history: page }) }), out = { set: await watch(w, { kind: 'keyword', value: 'outage' }) };
    if (road === 'fetch') { await w.eng.refresh(A, ROOM); w.now = NOW + MIN; }
    const r = await (road === 'walk' ? w.eng.threadRefresh(A, ROOM, `${ROOM}-m1`) : w.eng.refresh(A, ROOM)).catch((e) => ({ threw: e.code }));
    out.says = r.threw || r.code || (r.ok ? 'whole' : 'none'); out.wait = r.retryAfterSec || null; out.asks = asks; await w.eng.settleWakes(); out.woke = w.woke.length; await w.end(); return out;
  };
  const INSTEAD = noted([['checkDemotion(rec).catch(noteUnwritten(rec)) : checkDemotion(rec));   // …and', 'checkDemotion(rec) : checkDemotion(rec));   // …and'], ['await (landed.cut ? checkDemotion(rec).catch(noteUnwritten(rec)) : checkDemotion(rec));', 'await checkDemotion(rec);']], 'note-in-place-of-the-cut');
  const [c, cr] = await Promise.all([[NOTED, 'both'], [INSTEAD, 'both-red']].map(([E, tag]) => Promise.all(['fetch', 'walk'].map((road) => both(E, `${tag}-${road}`, road)))));
  ok(c.every((x) => x.set && x.says === 'rate-limited' && x.asks === 3 && x.woke === 1) && c[0].wait === 77, 'a fetch and a walk cut by their service, the note refused by the disk beside it: each ends by the service\'s own refusal, and what it stored wakes its watcher', c);
  ok(cr.every((x) => x.set && x.says !== 'rate-limited' && x.asks === 3) && cr[0].wait !== 77, 'RED, the note\'s refusal thrown over it: the disk is named, and the service\'s time is lost', cr);

  // the walk's refusal names the SYSTEM's own word (`errno`: the timer owes that walk and the pass fails), never a fault of the program
  // (from the LOG: what an adapter throws is the vendor's by then, src/channels/index.js wrap)
  const named = async (E, tag, code) => {
    const rec = msg(ROOM, 'named', 26, 'brook', 'one more', { threadKey: `${ROOM}-top`, root: `${ROOM}-m1`, replyTo: `${ROOM}-m1` });
    const w = await world(E, tag, ONE, { verbs: () => ({ threadHistory: async () => ({ records: [rec], anchor: 'a1', reachedAnchor: true, complete: true }) }) });
    w.eng.store.appendRecords = async () => { throw Object.assign(new TypeError('made up'), { code }); };
    const r = await w.eng.threadRefresh(A, ROOM, `${ROOM}-m1`); await w.end(); return `${r.ok} ${r.errno || 'none'}`;
  };
  const ANY_E = engineWith('a-program-fault-is-a-disk', '/^E(?!RR_)[A-Z]/.test(String(err.code))', '/^E[A-Z]/.test(String(err.code))');
  const [disk, fault, faultRed] = await Promise.all([named(ENG, 'errno-disk', 'EIO'), named(ENG, 'errno-fault', 'ERR_INVALID_ARG_TYPE'), named(ANY_E, 'errno-red', 'ERR_INVALID_ARG_TYPE')]);
  ok(disk === 'false EIO' && fault === 'false none', 'a walk ended by the disk names it; one ended by a fault of the program names none', { disk, fault });
  ok(faultRed === 'false ERR_INVALID_ARG_TYPE', 'RED, any code that begins with E: the program\'s fault is taken for the disk\'s', faultRed);
}
report();
