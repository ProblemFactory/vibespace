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
//   ② TWO CONVERSATIONS WHOSE DISK DOES NOT ANSWER, ③ THE COUNT ITSELF: test-channel-count-reads (moved word for word, B-7e49; the numbers stay).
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
//      stored wakes its watcher once, and not again as a copy. RED the release's: nobody was ever told. One whose account is REMOVED while its page
//      is written makes no row behind the removal (主开发 r17097). RED the release's: the row is made again, the message's words in it.
//      Nor does a pass that begins while the removal is on its way (its rows are taken once more behind the record, its live entry with them), nor a pushed
//      reaction whose look for its message ends behind it. RED each with its line cut.
// In process: made-up messages, a scripted service; no vendor is asked; no clock is judged.
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { checker } from './lib/check.mjs';
import {
  REPO, require, CH, M, ENG, ENG_SRC, PL_SRC, ST_SRC, ENG_REL, PL_REL, read, F, J, MIN, T0, NOW, A, ROOM, sleep, until, seam, gate, readOver, counted, msg, talk, byLine, AGP, AG, rowKey, UNREAD, world, placeOf, look, overStore, overPlaces, engineWith,
} from './channel-files-world.mjs';   // the one world of this suite, test-channel-count-reads and test-channel-send-reads

const { ok, report } = checker();
const { makeConversation } = require(path.join(REPO, 'src/channel-record.js'));
const PL = require(path.join(REPO, PL_REL)), CALL = require(path.join(REPO, 'src/cli-call.js'));

const ONE = ['one', [[ROOM, talk(ROOM), byLine(ROOM)]]];
/** the index refuses its one write whose text says `re`; every other is written */
function refuseOnce(w, re) {
  const ix = w.eng.store.index, real = ix.update, o = { no: 0, back: () => { ix.update = real; } };
  ix.update = (fn, ...more) => (o.no || !re.test(String(fn)) ? real.call(ix, fn, ...more) : (o.no++, Promise.reject(Object.assign(new Error('made up'), { code: 'EMADEUP' }))));
  return o;
}
/** an agent is woken for what `rule` takes, and nothing has woken it yet → was it all granted? THE FIRST BATCH OF A ROOM SINCE THE START IS OVER by then: its log is
 *  counted once, a quarter of a second behind the message (flushPushBatch), and a scene that counts what opens the log would count that too where it is slow (`early`) */
async function watch(w, rule, { early = false } = {}) {
  const fr = await w.eng.setFilter(A, ROOM, { rules: [rule] }), scope = { kind: 'conversation', convId: ROOM };
  const ac = await w.eng.setAccess(A, scope, [{ principal: AGP, authority: 'draft' }]);
  const first = () => w.push(ROOM, msg(ROOM, 'warm', 19, 'ada', 'nothing to it'));   // the ids a writer judges by are kept — and no watcher yet, whose rule would have asked the index
  const over = early ? !!(await first()) : await readOver(w, w.file[ROOM].log, first);
  const wt = await w.eng.setWatchers(A, scope, [{ principal: AGP, notify: 'wake', mode: 'filtered', filterId: fr.filter && fr.filter.id, dailyWakeCap: 100 }]);
  await w.eng.settleWakes(); w.woke.length = 0;
  return !!(over && fr.ok && ac.ok && wt.ok);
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
  const x = await run(overPlaces(anchored(PL_SRC, 'got = await store.readTailSettled(adapterId, convId, { limit: L.records, ...(apart(adapterId) ? { beside: L.beside } : {}), windowBytes: L.windowBytes, maxBytes: L.tailBytes, placed: true });', 'got = { records: store.readTail(adapterId, convId, { limit: L.records }), whole: true };', 'the index over a read on the loop'), 'index-on-loop'), 'cold-index');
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
    const w = await world(E, tag, ONE, { limits: { waitMs: 4000, pageMs: 4000, records: 4, beside: 0 } }), f = w.file[ROOM], on = `${ROOM}-m3`;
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
  const run = async (E, tag, rule, rec, { early = false } = {}) => {
    const w = await world(E, tag, ONE, { limits: { waitMs: 50, pageMs: 50 }, settings: { 'channels.pushCoalesceSeconds': 0 } });
    const out = { set: await watch(w, rule, { early }) };
    const h = gate(w.file[ROOM].log);
    await w.push(ROOM, rec); await w.eng.settleWakes(); if (early) await until(() => seam.opens.get(w.file[ROOM].log) > 0);
    out.asked = seam.opens.get(w.file[ROOM].log) || 0; out.woke = w.woke.length; out.why = w.woke.some((x) => x.text.includes(F.WHY_UNPLACED));
    h.go(); await sleep(60); await w.eng.settleWakes(); out.after = w.woke.length;
    await w.end(); return out;
  };
  const answer = msg(ROOM, 'answer', 25, 'brook', 'an answer to something', { replyTo: `${ROOM}-m3` }), plain = msg(ROOM, 'plain', 25, 'brook', 'a word about the outage');
  const PLACE = { kind: 'reply-to-mine' }, WORD = { kind: 'keyword', value: 'outage' };
  const [g, k, n, a, s] = await Promise.all([
    run(ENG, 'watch', PLACE, answer), run(ENG, 'watch-word', WORD, plain),
    run(engineWith('unsaid', 'placesUnknown = !at.ix;', 'placesUnknown = false;'), 'watch-red', PLACE, answer), run(engineWith('always-asked', 'if (order.some(asksPlaces)) {', 'if (order.length) {'), 'watch-word-red', WORD, plain),
    run(ENG, 'watch-word-early', WORD, plain, { early: true }),
  ]);
  ok(g.set && g.woke === 1 && g.why && g.after === 1, 'where the answer stands is not known at the bound: one turn, the line that says why in it, and none when the places come', g);
  ok(k.set && k.woke === 1 && !k.why && k.asked === 0, `a batch whose rules ask no place reads no index (${k.asked} opens)`, k);
  ok(n.set && n.woke === 0, 'RED, the rule judged as if the places were known: nobody is told', n);
  ok(a.set && a.asked > 0, `RED, asked for every batch: ${a.asked} opens`, a);
  ok(s.set && s.woke === 1 && s.asked > 0, `CONTROL: the room's first batch not waited for, its count of the log is an open that no rule asked for (${s.asked} opens)`, s);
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
      'appendIn appendRecords 1': GROUP, 'clearMessages appendRecords 1': GROUP, 'readFolded readTail 1': 'what memory does not hold of a group (src/group-tails.js) and who asks cannot wait for · what was asked for and as many as were cleared', 'readRaw readTail 1': 'a store without the awaited reader (none here)',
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

  // …and a fetch whose ACCOUNT is removed while its page is written: the account's rows are out of the index, its record not gone yet. Each step waits for the one before it, none for a time
  const held = () => { const h = {}; h.p = new Promise((r) => { h.go = r; }); return h; };
  /** the removal's own write of the accounts' file waits once its rows are out: `o.rowsOut`, then `record.go()` */
  const recordHeld = (st, o, record) => { const records = st.adapters.update; st.adapters.update = async (...a) => { if (!o.rowsOut && !st.index.has(rowKey(ROOM))) { o.rowsOut = true; await record.p; } return records.apply(st.adapters, a); }; };
  const removal = (w) => w.eng.remove(A).then((r) => r.ok === true, (e) => e.code || String(e));
  const removedUnderIt = async (E, tag) => {
    const w = await world(E, tag, ONE, { verbs: () => ({ history: async () => ({ records: [msg(ROOM, 'late', 25, 'brook', 'a word about the outage')], anchor: 'a1', reachedAnchor: true, complete: true }) }) });
    const st = w.eng.store, key = rowKey(ROOM), append = st.appendRecords, count = st.index.update, page = held(), record = held(), o = { stood: st.index.has(key) };
    st.appendRecords = async (...a) => { const r = await append.apply(st, a); o.written = r.appended; await page.p; return r; };
    st.index.update = (fn, ...more) => { const p = count.call(st.index, fn, ...more), said = () => { o.counted = true; }; if (/freshRecs\.length/.test(String(fn))) p.then(said, said); return p; };
    recordHeld(st, o, record);
    const fetched = w.eng.refresh(A, ROOM).then(() => 0, () => 0); await until(() => o.written === 1);
    const removed = removal(w); await until(() => o.rowsOut); page.go(); await until(() => o.counted);
    o.born = st.index.has(key); o.words = J(st.index.live()).includes('about the outage'); record.go(); o.removed = await removed; await fetched; o.row = st.index.has(key); await w.end(); return o;
  };
  const [lt, ltr] = await Promise.all([removedUnderIt(ENG, 'removed-under-it'), removedUnderIt(engineWith('a-row-behind-the-removal', '(cut || takenAway(rec, e)) && !store.index.has(key)', 'cut && !store.index.has(key)'), 'removed-under-it-red')]), whole = (x) => x.stood && x.written === 1 && x.rowsOut && x.counted && x.removed === true;
  ok(whole(lt) && !lt.born && !lt.words && !lt.row, 'an account removed while a page of it is written: the page makes no row behind the removal, and none stands afterwards', lt);
  ok(whole(ltr) && ltr.born && ltr.words, 'RED, the removal not asked: the row is made again, the message\'s words in it', ltr);

  // …a pass that BEGINS while the removal is on its way: between its rows' leaving and its record's the account stands, a tick makes it a live entry and lists its conversations
  const passUnderIt = async (E, tag, caps = {}) => {
    const listed = makeConversation({ id: ROOM, vendorId: ROOM, title: 'listed again', kind: 'group', participants: 'Ada', lastAt: null });
    const w = await world(E, tag, ONE, { caps, verbs: () => ({ listConversations: async () => ({ conversations: [listed], cursor: null, complete: true }) }) });
    const st = w.eng.store, key = rowKey(ROOM), record = held(), o = {};
    recordHeld(st, o, record);
    const removed = removal(w); await until(() => o.rowsOut);
    await w.eng.pass(A, { force: true }); o.again = st.index.has(key); o.entry = !!w.eng.liveMemSizes(A); record.go();
    o.removed = await removed; o.text = ['index.json', 'index-acts.ndjson'].filter((f) => { try { return fs.readFileSync(path.join(st.dir, f), 'utf8').includes('listed again'); } catch { return false; } });
    o.row = st.index.has(key); o.live = !!w.eng.liveMemSizes(A); await w.end(); return o;
  };
  const LATE = '{ const late = live.get(rec.id); if (late && late.record === rec) {', TAKEN = "stood = store.index.rowsOf(rec.id).some((en) => en.adapterId === rec.id); rowsOut(ix);";
  const [pt, ptr] = await Promise.all([passUnderIt(ENG, 'pass-under-it'), passUnderIt(M.load(ENG_REL, anchored(anchored(ENG_SRC, LATE, '{ const late = null; if (late) {', 'the late entry left'), TAKEN, '', 'its rows left'), 'pass-under-it-red'), 'pass-under-it-red')]), passed = (x) => x.rowsOut && x.again && x.entry && x.removed === true;
  ok(passed(pt) && !pt.row && !pt.live, 'a pass that began while the removal was on its way made the row and a live entry: both are gone with the record', pt);
  ok(passed(ptr) && ptr.row && ptr.live, 'RED, no second look behind the record: the row stands and the entry lives on, of an account that is gone', ptr);

  // …the same for a kind that PURGES at a removal: what such a row said is in neither of the index's two files when the answer is there
  const PURGES = { retention: 'purge-on-remove' }, [pp, ppr] = await Promise.all([passUnderIt(ENG, 'purged-under-it', PURGES), passUnderIt(engineWith('its-text-left', 'if (stood && purgesOnRemove(rec) && ', 'if (false && '), 'purged-under-it-red', PURGES)]);
  ok(passed(pp) && !pp.row && !pp.live && !pp.text.length, '…and where the account\'s kind purges, no word of that row is on the disk when the removal has answered', pp);
  ok(passed(ppr) && !ppr.row && ppr.text.length > 0, 'RED, no whole write behind the second look: the row is gone, its words stand on the disk', ppr);

  // …and a pushed reaction whose look for its message ends when the account is gone
  const reactedUnderIt = async (E, tag) => {
    const w = await world(E, tag, ONE), st = w.eng.store, g = gate(w.file[ROOM].log), o = {};
    const said = w.onEvent({ kind: 'side', eventId: 'rx-1', convId: ROOM, side: { k: 'rx', msg: `${ROOM}-m2`, at: NOW - 1000, form: 'delta', op: 'add', key: 'THUMBSUP', actor: { id: 'u-z', name: '' }, src: 'event' } }).then((r) => r.dropped || (r.persisted ? 'kept' : 'not kept'), (e) => e.code || String(e));
    const looks = () => (seam.opens.get(w.file[ROOM].log) || 0) > 0;   // (`gate` counts from nought)
    await until(looks); o.looked = looks(); o.removed = await removal(w); o.out = !st.index.has(rowKey(ROOM)); g.go();
    o.said = await said; o.row = st.index.has(rowKey(ROOM)); await w.end(); return o;
  };
  const [re, rer] = await Promise.all([reactedUnderIt(ENG, 'reacted-under-it'), reactedUnderIt(engineWith('a-row-by-a-late-push', 'if (takenAway(rec, e) && !store.index.has(key)) return; const en', 'const en'), 'reacted-under-it-red')]), late = (x) => x.looked && x.removed === true && x.out;
  ok(late(re) && !re.row && re.said === 'account-removed', 'a pushed reaction whose look ends behind the removal makes no row, and says so to its lane', re);
  ok(late(rer) && rer.row, 'RED, the removal not asked: a bare row of an account that is gone', rer);
}
report();
