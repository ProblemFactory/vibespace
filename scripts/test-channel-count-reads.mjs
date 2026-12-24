#!/usr/bin/env node
// A CONVERSATION's COUNT IS READ OFF THE HUB's LOOP, AND COUNTS EACH MESSAGE ONCE (fast; B-54e3, 主开发 r16185 / r16209 / r16347): parts ② and ③ of
// test-channel-loop-files, moved here word for word (B-7e49: that suite read 19.6 s alone, nearly all of it waiting) — what a badge says while
// the log it is counted from is read, and what stands when a disk does not answer. The one world of both is scripts/channel-files-world.mjs.
//   ② TWO CONVERSATIONS WHOSE DISK DOES NOT ANSWER, AND A THIRD THAT IS WELL: opened (the page and the mark-read), a message pushed, one sent, one
//      answered, their threads asked for — no read on the loop; what cannot be told is told by its name; who asks again starts no second read;
//      the third is answered whole. RED: the mark's count and the pushed batch's count on the loop; a read that keeps its place in the line.
//   ③ THE COUNT ITSELF: a plain mark stands at the newest message (also where more than a window of old replies stands behind it in the log; the window's pages, each up to the first, then hold every message in the order it was said, and a catch-up stands in the log in that order, or its pages do where it was filed newest first), and not behind the last other press nor an own message of the meantime (a walk that sets the row's instant is neither); a message that lands while the mark is read stays unread; one that stands in what was read is counted once, whether its push
//      waits for its flush, its writer has no answer yet, or its fetch asks for another page; one that no batch brings is counted all the same: its
//      fetch refused at the next page, its write told as failed, the count itself not read, its ids let go; a log that cannot be read marks nothing
//      and says so, and the next press works. RED each.
// EVERY SCENE BEGINS AT ONCE, each in a world of its own (its folder, its engine), and is judged in its order: a red here is a count that must be seen
// not to come (about a second), and ②'s disks are waited for up to their bound — one after another those waits were the whole of the time.
// In process: made-up messages, a scripted service; no vendor is asked; no clock is judged.
import fs from 'node:fs';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import {
  require, NOW, CH, M, ENG, ENG_SRC, PL_SRC, ST_SRC, ENG_REL, MIN, T0, A, ROOM, SLOW, SLOW2, WELL, sleep, until, seam, gate, land, readOver, tally, msg, talk, byLine, UNREAD, world, placeOf, look, overPlaces, overStore, engineWith,
} from './channel-files-world.mjs';   // the one world of this suite, test-channel-loop-files and test-channel-send-reads

const { ok, report } = checker();
const THREE = ['three', [SLOW, SLOW2, WELL].map((c) => [c, talk(c), byLine(c)])];
const ONE = ['one', [[ROOM, talk(ROOM), byLine(ROOM)]]];
/** the index refuses its one write whose text says `re`; every other is written */
function refuseOnce(w, re) {
  const ix = w.eng.store.index, real = ix.update, o = { no: 0, back: () => { ix.update = real; } };
  ix.update = (fn, ...more) => (o.no || !re.test(String(fn)) ? real.call(ix, fn, ...more) : (o.no++, Promise.reject(Object.assign(new Error('made up'), { code: 'EMADEUP' }))));
  return o;
}

const stalled = (() => {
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
  return Promise.all([
    run(ENG, 'stalled'),
    run(engineWith('mark-on-loop', 't = await readWithin(`count ${key}`, () => store.readTailSettled(adapterId, convId, { limit, reach, maxBytes: COUNT_BYTES, cold: true }));', 't = { records: store.readTail(adapterId, convId, { limit }), whole: true };'), 'stalled-mark', { upTo: 'open' }),
    run(engineWith('batch-on-loop', 'en.unread = (Number(en.unread) || 0) + unreadPast(uncounted(en.key, b.fresh), Number(en.readAt) || 0, selfIdOf(rec));', 'en.unread = unreadSince(rec.id, convId, Number(en.readAt) || 0);'), 'stalled-batch', { upTo: 'push' }),
    run(overPlaces(anchored(PL_SRC, 'const over = () => { if (out.size < L.out) { out.add(b); leave(); } else wait(); };', 'const over = () => {};', 'a read that keeps its place'), 'no-way-past'), 'stalled-line', { pageMs: 700 }),
  ]);
})();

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
  const all1 = Promise.all([during(ENG, 'count-during'), during(engineWith('no-ear', 'await write(t.records, () => others(heard), ', 'await write(t.records, () => [], '), 'count-during-red')]);

  // where a plain mark comes to stand: at the newest message, also from a mark that stood later — and not behind the last mark written while it read
  const marks = async (E, tag) => {
    const w = await world(E, tag, ONE); await firstIn(w, 12);
    await w.eng.markRead(A, ROOM, T0 + 40 * MIN); const far = w.row(ROOM).readAt === T0 + 40 * MIN;
    await w.eng.markRead(A, ROOM); const back = w.row(ROOM).readAt === T0 + 12 * MIN;
    await w.push(ROOM, msg(ROOM, 'behind', 20, 'ada', 'written before that later mark')); const heard = await until(() => w.row(ROOM).lane.firstSeenTotal === 2), news = w.row(ROOM).unread;
    const h = gate(w.file[ROOM].log, { at: 'close', only: true }), p = look(w.eng.markRead(A, ROOM)), held = await until(() => h.holds());
    await w.eng.markRead(A, ROOM, T0 + 50 * MIN); h.go(); await until(() => p.ended);
    const out = { far, back, heard, news, held, marked: p.value, stays: w.row(ROOM).readAt === T0 + 50 * MIN }; await w.end(); return out;
  };
  const LEAST = '(Number(newest.at) || 0) : (Number(en.readAt) || 0), marked(), selfAtOf(heard, self));', NEVER = engineWith('mark-never-back', LEAST, '(Number(newest.at) || 0) : 0, Number(en.readAt) || 0, selfAtOf(heard, self));');
  const ALWAYS = engineWith('mark-always-back', LEAST, LEAST.replace(' marked(),', '')), NOT_OWN = engineWith('mark-before-own', LEAST, LEAST.replace(', selfAtOf(heard, self)', ''));
  const all0 = Promise.all([marks(ENG, 'count-marks'), marks(NEVER, 'count-marks-red'), marks(ALWAYS, 'count-marks-twice')]);
  // what happens while a plain mark reads, and whether that is another mark: then a message from minute 20 is brought — unread where the mark stands before it
  const under = async (E, tag, { before = async () => {}, act, verbs }) => {
    const w = await world(E, tag, ONE, { verbs }); await firstIn(w, 12); await before(w);
    const h = gate(w.file[ROOM].log, { at: 'close', only: true }), p = look(w.eng.markRead(A, ROOM)), held = await until(() => h.holds()), acted = await act(w);
    h.go(); await until(() => p.ended);
    const at = (w.row(ROOM).readAt - T0) / MIN, unread = w.row(ROOM).unread, n = w.row(ROOM).lane.firstSeenTotal;
    await w.push(ROOM, msg(ROOM, 'behind', 20, 'ada', 'brought later')); const heard = await until(() => w.row(ROOM).lane.firstSeenTotal === n + 1);
    const out = { held, acted, marked: p.value, at, unread, heard, then: w.row(ROOM).unread - unread }; await w.end(); return out;
  };
  const WALK = {   // a first walk gives a row that has no mark its link's instant
    before: async (w) => { w.eng.adapterRecords().adapters.find((r) => r.id === A).linkedAt = T0 + 40 * MIN; await w.eng.store.index.update(() => { delete w.eng.store.index.entry(A, ROOM).readAt; }); },
    act: async (w) => { await w.eng.refresh(A, ROOM); return w.row(ROOM).readAt === T0 + 40 * MIN; },
  };
  const SAME = { before: (w) => w.eng.markRead(A, ROOM, T0 + 40 * MIN), act: (w) => w.eng.markRead(A, ROOM, T0 + 40 * MIN) };   // a second mark writes the very instant that stood
  const PRESS = { act: async (w) => { await w.push(ROOM, msg(ROOM, 'late', 30, 'ada', 'between the two presses')); return await until(() => w.row(ROOM).unread === UNREAD + 2) && w.eng.markRead(A, ROOM); } };
  const OWN = { act: async (w) => { await w.push(ROOM, msg(ROOM, 'mine', 25, 'own', 'said from the phone')); return until(() => w.row(ROOM).readAt === T0 + 25 * MIN); } };
  // …and one of its own in the log, its batch not come yet, that the account finds the moment its own id is known again (`settleSelf`)
  const settle = () => {
    let known = false, lift = null, asked = 0;
    return {
      verbs: () => ({ selfId: () => (known ? 'u-own' : null), history: async () => ({ records: asked++ ? [] : [msg(ROOM, 'noted', 11.5, 'ada', 'come while the own id is unknown')], anchor: 'a1', reachedAnchor: true, complete: true }) }),
      before: async (w) => { const st = w.eng.store; st.peopleHeld = () => true; st.onPeopleLift = (_id, fn) => { lift = fn; return () => { }; }; await w.eng.refresh(A, ROOM); },
      act: async (w) => {
        await w.eng.store.appendRecords(A, ROOM, [msg(ROOM, 'mine', 25, 'own', 'said from the phone', { author: { id: 'u-own', name: 'Me', isSelf: false, isBot: false } })]);
        known = true; if (!lift) return 'nothing was noted'; lift(); return until(() => w.row(ROOM).readAt === T0 + 25 * MIN);
      },
    };
  };
  const NOT_HEARD = engineWith('settle-not-heard', 'heardCounted(en.key, recs);', '');
  const INSTANT = M.load(ENG_REL, anchored(anchored(ENG_SRC, 'const upTo = Number.isFinite(at) ? at : null;', 'const upTo = Number.isFinite(at) ? at : null, stood = Number((store.index.live()[`${adapterId}/${convId}`] || {}).readAt) || 0;', 'the instant that stood'),
    LEAST, '(Number(newest.at) || 0) : 0, newest && Number(en.readAt) === stood ? 0 : Number(en.readAt) || 0, selfAtOf(heard, self));', 'a mark told by the instant having changed'), 'mark-by-instant');
  const all10 = Promise.all([under(ENG, 'mark-walk', WALK), under(INSTANT, 'mark-walk-red', WALK), under(ENG, 'mark-same', SAME), under(INSTANT, 'mark-same-red', SAME),
    under(ENG, 'mark-press', PRESS), under(ALWAYS, 'mark-press-red', PRESS), under(ENG, 'mark-own', OWN), under(NOT_OWN, 'mark-own-red', OWN), under(ENG, 'mark-settle', settle()), under(NOT_HEARD, 'mark-settle-red', settle())]);
  // a mark that was told ends with that read: the next plain press of the row hears of none, and stands at the newest message again
  const once = async (E, tag) => {
    const w = await world(E, tag, ONE); await firstIn(w, 12);
    const h = gate(w.file[ROOM].log, { at: 'close', only: true }), p = look(w.eng.markRead(A, ROOM)), held = await until(() => h.holds());
    await w.eng.markRead(A, ROOM, T0 + 50 * MIN); h.go(); await until(() => p.ended); const told = (w.row(ROOM).readAt - T0) / MIN;
    await w.eng.markRead(A, ROOM); const out = { held, told, next: (w.row(ROOM).readAt - T0) / MIN }; await w.end(); return out;
  };
  const LASTS = M.load(ENG_REL, anchored(anchored(ENG_SRC, 'l.mark = at; };', 'l.mark = at; countEars.told = at; };', 'a mark kept'), '() => heard.mark || 0);', '() => heard.mark || countEars.told || 0);', 'a mark kept past the read it was told to'), 'mark-lasts');
  const all12 = Promise.all([once(ENG, 'mark-once'), once(LASTS, 'mark-once-red')]);
  // a conversation with nothing in its log, and another press under the read of it: there is no message to stand at, the mark that stands holds
  const empty = async (E, tag) => {
    const BARE = 'bare', w = await world(E, tag, ONE), st = w.eng.store, real = st.readTailSettled, at = () => (st.index.live()[`${A}/${BARE}`].readAt - T0) / MIN;
    await st.index.update(() => { Object.assign(st.index.entry(A, BARE), { title: BARE, kind: 'group', lastAt: T0, unread: 0, readAt: T0 + 10 * MIN }); });
    let go, n = 0; const wait = new Promise((r) => { go = r; });
    st.readTailSettled = async (a, c, o) => { const r = await real.call(st, a, c, o); if (c === BARE && ++n === 1) await wait; return r; };
    const p = look(w.eng.markRead(A, BARE)), held = await until(() => n === 1), second = await w.eng.markRead(A, BARE, T0 + 50 * MIN), under = at();
    const early = p.ended; go(); await until(() => p.ended); const after = at(); await w.eng.markRead(A, BARE);
    const out = { held, second, under, early, marked: p.value, after, alone: at() }; await w.end(); return out;
  };
  const all13 = Promise.all([empty(ENG, 'mark-bare'), empty(engineWith('mark-bare-falls', LEAST, '(Number(newest.at) || 0) : 0, selfAtOf(heard, self));'), 'mark-bare-red')]);
  // the whole story: a conversation found by the listing, its first message brought, a plain press, and one from between that message and the link brought
  const born = async (E, tag) => {
    const NEW = 'born', w = await world(E, tag, ONE, { verbs: () => ({ listConversations: async () => ({ conversations: [{ id: NEW, vendorId: NEW, title: NEW, kind: 'group', participants: [], lastAt: T0 + 12 * MIN }], cursor: null, complete: true }) }) });
    w.eng.adapterRecords().adapters.find((r) => r.id === A).linkedAt = T0 + 40 * MIN;
    await w.eng.pass(A, { force: true }); const listed = await until(() => !!w.row(NEW)) && w.row(NEW).readAt === T0 + 40 * MIN;
    const n = () => ((w.row(NEW) || {}).lane || {}).firstSeenTotal || 0, bring = async (id, at) => { const was = n(); await w.push(NEW, msg(NEW, id, at, 'ada', id)); return until(() => n() === was + 1); };
    const first = await bring('first', 12) && w.row(NEW).unread === 0, marked = await w.eng.markRead(A, NEW), at = (w.row(NEW).readAt - T0) / MIN;
    const later = await bring('later', 20), out = { listed, first, marked, at, later, unread: w.row(NEW).unread }; await w.end(); return out;
  };
  const all11 = Promise.all([born(ENG, 'mark-born'), born(NEVER, 'mark-born-red')]);

  // B-9692: MORE THAN ONE WINDOW OF OLD REPLIES STANDS BEHIND THE NEWEST MESSAGES (a long thread was opened: its walk writes them at the log's end).
  // The window's newest page holds the newest message, a plain press reads the row up to it, and the program started again counts nothing of it as unread
  const REPLIES = 150, LONG = 'a long reply. '.repeat(1170), WINDOW = 2 * 1024 * 1024;   // 16 KB each: more than one window, less than two, and one window holds more than a page
  const thread = (n) => Array.from({ length: n }, (_, i) => msg(ROOM, `old${i}`, 1 + (i + 1) / 1000, 'cass', LONG, { threadKey: `${ROOM}-top`, root: `${ROOM}-m1`, replyTo: `${ROOM}-m1` }));
  /** as the services answer a walk: the newest page first, and never more than was asked (an answer that holds more is refused whole) */
  const pagesOf = (n) => { const left = thread(n); return async (_conv, _key, { limit }) => ({ records: left.splice(-limit), anchor: `${ROOM}-old${n - 1}`, reachedAnchor: !left.length, complete: !left.length }); };
  const withThread = async (E, tag, n = REPLIES) => {
    const w = await world(E, tag, ONE, { verbs: () => ({ threadHistory: pagesOf(n) }) });
    await readOver(w, w.file[ROOM].log, () => w.push(ROOM, msg(ROOM, 'first', 12, 'ada', 'the first, and it names you', { mentions: [{ id: 'u-own', name: 'Me' }] })));
    return w;
  };
  /** the thread walked: how many it stored, or the name it was refused by (then the scene is not what it says) */
  const walk = async (w) => { const r = await w.eng.threadRefresh(A, ROOM, `${ROOM}-m1`); return r.ok ? r.appended : r.code; };
  const named = (w) => (w.eng.digest({ keys: [`${A}/${ROOM}`] }).conversations[0].atYouAts || []).length;   // as a person's list shows the row
  /** what a person does, and how many windows of the log it read (`cold`: the count's read, else the page's) */
  const windowsOf = async (w, cold, fn) => {
    const st = w.eng.store, real = st.readTailSettled; let bytes = 0;
    st.readTailSettled = async (a, c, o) => { const r = await real.call(st, a, c, o); if (cold ? o && o.cold : o && o.limit === 50) bytes += r.bytes || 0; return r; };
    try { const r = await fn(); return { r, windows: Math.ceil(bytes / WINDOW) }; } finally { st.readTailSettled = real; }
  };
  /** a plain press: where the mark stands then */
  const press = async (w) => { const { r, windows } = await windowsOf(w, true, () => w.eng.markRead(A, ROOM)); return { marked: r, at: (w.row(ROOM).readAt - T0) / MIN, windows }; };
  /** the window opened, or the page `before` a boundary: its last message, and whether the newest message before the walk is on it */
  const page = async (w, before = {}) => { const { r, windows } = await windowsOf(w, false, () => w.eng.messagesAsync(A, ROOM, { limit: 50, ...before })); return { n: r.length, last: String(r.at(-1).vendorId).slice(ROOM.length + 1), holds: r.some((x) => x.vendorId === `${ROOM}-first`), windows }; };
  const ASKED_AGAIN = { before: T0 + 12 * MIN + 1 }, ABOVE = { before: T0 + 12 * MIN, beforeId: `${ROOM}-first` };   // the newest page asked again for its places (channel-window's notePlaces) · the page above it
  const behind = async (E, tag) => {
    const w = await withThread(E, tag), asked = named(w), walked = await walk(w), before = w.row(ROOM).unread, shows = await page(w), again = await page(w, ASKED_AGAIN), above = await page(w, ABOVE), p = await press(w);
    const out = { asked, walked, before, shows, again, above, ...p, unread: w.row(ROOM).unread, named: named(w) };
    await w.restart(); out.stands = w.row(ROOM).unread;
    await readOver(w, w.file[ROOM].log, () => w.push(ROOM, msg(ROOM, 'next', 30, 'ada', 'one after the start')));   // the first message since the start: its log is counted anew
    out.after = w.row(ROOM).unread; out.next = await press(w); out.then = await page(w); out.thenAgain = await page(w, ASKED_AGAIN); await w.end(); return out;
  };
  // …what is no message is not the newest one, as in the row's own time: a notice of the service and an unsent draft stand behind the old replies, both later than the newest message
  const noticed = async (E, tag, rec) => {
    const w = await withThread(E, tag), walked = await walk(w); await w.eng.store.appendRecords(A, ROOM, [rec]);
    const out = { walked, shows: await page(w), windows: (await press(w)).windows }; await w.end(); return out;
  };
  // …A PAGE COUNTS ITS OWN MESSAGES, NOT THE OLD REPLIES BEHIND THEM: the window scrolled up from its newest page to the first message, each page asked for by the
  // boundary of the one before. `later` = as many messages said after the thread was opened (more than one window of them): then the way up to a page is longer than the bound.
  // They are said two at one instant, so that an edge between two pages falls between the two of a pair (`tied`)
  const SAID = 110, says = (id, from, n) => Array.from({ length: n }, (_, i) => msg(ROOM, `${id}${i}`, from + Math.floor((i + 1) / 2) / 10, 'ada', LONG));
  const inTime = (...recs) => recs.flat().sort((a, b) => a.at - b.at || (a.vendorId < b.vendorId ? -1 : 1)).map((x) => x.vendorId), FIRST = { vendorId: `${ROOM}-first`, at: T0 + 12 * MIN };
  /** the window scrolled up from its newest page until nothing is above: what it met beside `all`, the conversation's messages in the order they were said */
  const scrollUp = async (w, all) => {
    const met = []; let before = {}, pages = 0, tied = 0;
    for (; pages < 20; pages++) { const r = await w.eng.messagesAsync(A, ROOM, { limit: 50, ...before }); if (!r.length) break; if (r.at(-1).at === before.before) tied++; met.unshift(...r.map((x) => x.vendorId)); before = { before: r[0].at, beforeId: r[0].vendorId }; }
    return { all: all.length, met: met.length, pages, tied, inOrder: met.join() === all.join(), missed: all.filter((x) => !met.includes(x)).length };
  };
  const scrolled = async (E, tag, later = 0) => {
    const w = await withThread(E, tag, SAID), st = w.eng.store, said = says('said', 13, SAID), after = says('later', 40, later); await st.appendRecords(A, ROOM, said);
    const walked = await walk(w); if (later) await st.appendRecords(A, ROOM, after);
    const out = { walked, newest: await page(w), ...await scrollUp(w, inTime(talk(ROOM), FIRST, said, thread(SAID), after)) }; await w.end(); return out;
  };
  // …A CATCH-UP THAT LIES THE WRONG WAY ROUND: three pages of missed messages filed newest first, as until 2.369.457, then a thread opened, the edge of the last
  // window inside the second page. That window holds more than a page of the conversation's own messages, and not the newest one, nor the next ones above
  const caught = async (E, tag) => {
    const w = await withThread(E, tag, 60), st = w.eng.store, missed = says('missed', 13, 150), newest = missed.at(-1).at;
    for (const from of [100, 50, 0]) await st.appendRecords(A, ROOM, missed.slice(from, from + 50));
    await st.index.update(() => { st.index.entry(A, ROOM).lastAt = newest; });   // what a catch-up leaves on its row
    const out = { walked: await walk(w), shows: await page(w), again: await page(w, { before: newest + 1 }), ...await scrollUp(w, inTime(talk(ROOM), FIRST, missed, thread(60))) }; await w.end(); return out;
  };
  // …AND ONE THAT THE SERVICE BRINGS NOW, newest page first: how it stands in the log. `cut` = its second page is refused, the account is switched off there, or the first page
  // spent the minute; then the next pass. `reacts` = somebody reacts to a message of the first page while the second is asked for, and the event comes again after the walk
  const caughtUp = async (E, tag, cut = null, { reacts = false } = {}) => {
    const missed = says('missed', 13, 150), heard = []; let asks = 0, left = null, w = null, meter = null;
    const react = () => w.onEvent({ kind: 'side', eventId: 'rx-walk', side: { k: 'rx', msg: `${ROOM}-missed140`, at: NOW - 1000, form: 'delta', op: 'add', key: 'THUMBSUP', actor: { id: 'u-z', name: '' }, src: 'event' } }).then((r) => (r.persisted ? 'kept' : r.why || 'not kept'), (e) => e.code);
    const history = async (_conv, { anchor, limit }) => {
      if (anchor !== 'top') left = missed.slice();   // a new walk: from the newest message back
      if (++asks === 2 && cut === 'refused') throw new CH.ChannelError('transport', 'made up', { retryable: true });
      if (asks === 2 && cut === 'off') await w.eng.setEnabled(A, false);
      if (asks === 2 && reacts) heard.push(await react());
      if (asks === 1 && cut === 'spent') meter(600);
      return { records: left.splice(-limit), anchor: 'top', reachedAnchor: !left.length, complete: !left.length, newestFirst: true };
    };
    w = await world(E, tag, ONE, { verbs: (_w, deps) => { meter = deps.meter; return { history }; } });
    const stands = () => fs.readFileSync(w.file[ROOM].log, 'utf8').split('\n').filter(Boolean).map((x) => JSON.parse(x).vendorId).filter((x) => x.includes('missed')).map((x) => Number(x.split('missed')[1]));
    const runs = () => stands().reduce((out, n, i, a) => (i && n === a[i - 1] + 1 ? out : [...out, n]), []).join();   // where each stretch in order begins
    const told = (await w.eng.refresh(A, ROOM)).ok, out = { told, asks, first: runs(), held: stands().length, unread: w.row(ROOM).unread, shown: (await page(w)).last };
    if (reacts) { heard.push(await react()); out.heard = heard.join(); }
    if (cut) { out.asks = asks; if (cut === 'off') await w.eng.setEnabled(A, true); w.now = NOW + 60 * MIN; out.again = (await w.eng.refresh(A, ROOM)).ok; }
    Object.assign(out, { stands: runs(), in: stands().length, unreadThen: w.row(ROOM).unread, ...await scrollUp(w, inTime(talk(ROOM), missed)) }); await w.end(); return out;
  };
  const NOTICE = msg(ROOM, 'joined', 14, 'ada', 'joined', { kind: 'system', systemKind: 'join', author: {} }), DRAFT = msg(ROOM, 'unsent', 15, 'own', 'not sent', { kind: 'draft' });
  const storeOf = (from, to, tag) => overStore(anchored(ST_SRC, from, to, 'taken for the newest message'), tag);
  // …the read has its bound (a copy of the store whose bound is one window): it ends there, and stands at the newest that it found
  const [ONE_WINDOW, TWO_WINDOWS] = [2, 4].map((n) => anchored(ST_SRC, 'const REACH_BYTES = 8 * 1024 * 1024;', `const REACH_BYTES = ${n} * 1024 * 1024;`, 'a smaller bound'));
  const bound = async (E, tag) => { const w = await withThread(E, tag), walked = await walk(w), out = { walked, shows: await page(w), ...await press(w) }; await w.end(); return out; };
  // …a listing tells of a message that is not stored yet: the whole log is read, and the mark stands at the newest that is there, not at what was told
  const ahead = async (E, tag) => {
    const w = await world(E, tag, ONE); await firstIn(w, 12);
    await w.eng.store.index.update(() => { w.eng.store.index.entry(A, ROOM).lastAt = T0 + 60 * MIN; });
    const p = await press(w); await w.push(ROOM, msg(ROOM, 'behind', 20, 'ada', 'brought later')); const heard = await until(() => w.row(ROOM).lane.firstSeenTotal === 2);
    const out = { ...p, heard, unread: w.row(ROOM).unread }; await w.end(); return out;
  };
  const OF_A_PAGE = "return rec && threadsRow(registry.capsOf(rec.kind)).listing === 'separate' ? { ...opts, apart: true, reach: Math.min(newestKnown(adapterId, convId), upTo) } : opts;";
  const FIFTY = anchored(ST_SRC, 'need = apart ? want + CATCH_UP_MAX : 0;', 'need = apart ? want : 0;', 'a page of its own messages taken for enough');
  const COUNTS_ALL = engineWith('page-counts-replies', OF_A_PAGE, 'return opts;'), FULL_IS_ENOUGH = overStore(FIFTY, 'page-full-is-enough', anchored(ENG_SRC, OF_A_PAGE, OF_A_PAGE.replace(', reach: Math.min(newestKnown(adapterId, convId), upTo)', ''), 'the newest message not asked for'));
  const BY_TIME_ALONE = storeOf('if (before !== null && !ordersBefore(r, before, beforeId)) { if (!reply) past = read; behind++; continue; }', 'if (before !== null && !ordersBefore(r, before, null)) { if (!reply) past = read; behind++; continue; }', 'edge-by-time');
  const all16 = Promise.all([caught(ENG, 'page-caught'), caught(FULL_IS_ENOUGH, 'page-caught-red'), scrolled(BY_TIME_ALONE, 'page-tied-red'), caught(overStore(FIFTY, 'page-fifty'), 'page-fifty-red')]);
  const AS_IT_CAME = engineWith('pages-as-they-came', 'if (!r.newestFirst) return r;', 'if (r) return { ...r, newestFirst: false };');
  const all17 = Promise.all([caughtUp(ENG, 'caught-up'), caughtUp(AS_IT_CAME, 'caught-up-red'), caughtUp(ENG, 'caught-refused', 'refused'), caughtUp(overStore(FIFTY, 'refused-fifty'), 'caught-refused-red', 'refused'), caughtUp(ENG, 'caught-off', 'off'),
    caughtUp(ENG, 'caught-spent', 'spent'), caughtUp(engineWith('spent-asks-on', ' && pages + 1 < MAX_PAGES && affordable(rec, e)) {', ' && pages + 1 < MAX_PAGES) {'), 'caught-spent-red', 'spent'),
    caughtUp(ENG, 'caught-reacts', null, { reacts: true }), caughtUp(engineWith('held-by-nobody', 'if (!held) landing.add(held = { adapterId: rec.id, convId });', ''), 'caught-reacts-red', null, { reacts: true })]);
  const all15 = Promise.all([scrolled(ENG, 'page-scroll'), scrolled(COUNTS_ALL, 'page-scroll-red'),
    scrolled(overStore(TWO_WINDOWS, 'two-windows'), 'page-far', 130), scrolled(overStore(anchored(TWO_WINDOWS, 'read - past < REACH_BYTES', 'read < REACH_BYTES', 'the bound taken from the end'), 'bound-from-end'), 'page-far-red', 130)]);   // stale-pins: kept — the red plants the bound as it was before the page's own
  const all14 = Promise.all([behind(ENG, 'mark-behind'),
    behind(engineWith('mark-last-window', 'upTo === null ? newestKnown(adapterId, convId) : -Infinity', '-Infinity'), 'mark-behind-red'),
    behind(COUNTS_ALL, 'page-behind-red'),
    bound(overStore(ONE_WINDOW, 'one-window'), 'mark-bound'),
    noticed(ENG, 'notice-behind', NOTICE), noticed(storeOf('newest && !isSystemRecord(r) && ', 'newest && ', 'notice-newest'), 'notice-behind-red', NOTICE),
    noticed(ENG, 'draft-behind', DRAFT), noticed(storeOf('newest && !isSystemRecord(r) && !isDraftRecord(r))', 'newest && !isSystemRecord(r))', 'draft-newest'), 'draft-behind-red', DRAFT),
    ahead(ENG, 'mark-ahead'), ahead(engineWith('mark-at-the-told', '(Number(newest.at) || 0) : (Number(en.readAt) || 0), marked(), ', '(Number(newest.at) || 0) : (Number(en.readAt) || 0), newestKnown(adapterId, convId), marked(), '), 'mark-ahead-red')]);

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
  const all2 = Promise.all([own(ENG, 'count-own'), own(engineWith('twice', 'others = (list) => { const seen = new Set(has); return list.filter((r) => r && !seen.has(String(r.vendorId)) && seen.add(String(r.vendorId))); };', 'others = (list) => list;'), 'count-own-red')]);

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
  const all3 = Promise.all([landing(ENG, 'count-landing'), landing(engineWith('flush-adds-all', 'unreadPast(uncounted(en.key, b.fresh), ', 'unreadPast(b.fresh, '), 'count-landing-red')]);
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
  const all4 = Promise.all([paged(ENG, 'count-paged'), paged(engineWith('fetch-adds-all', 'unreadPast(uncounted(`${rec.id}/${convId}`, fresh), ', 'unreadPast(fresh, '), 'count-paged-red')]);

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
  const all5 = Promise.all([
    refused(ENG, 'count-refused'), refused(engineWith('cut-not-counted', 'if (stored) countOwed(rec, convId); if (!freshRecs.length || removedUnder(rec)) throw err; cut = { err }; complete = false; }', 'throw err; }'), 'count-refused-red'), failed(ENG, 'count-failed'), failed(FORGOT, 'count-failed-red'),
    unread(ENG, 'count-unread'), unread(engineWith('not-owed-again', 'if (store.index.has(key)) owedCounts.add(key); if (!err', 'if (!err'), 'count-unread-red'),
    letGo(engineWith('ids-of-one', ...NONE), 'count-let-go'), letGo(M.load(ENG_REL, anchored(anchored(ENG_SRC, ...NONE, 'the ids of one'), 'logCounted.delete(k); owedCounts.add(k); }', 'logCounted.delete(k); }', 'let go and not owed'), 'let-go-red'), 'count-let-go-red'),
  ]);
  const all6 = Promise.all([
    refused(ENG, 'count-off', { off: true }), refused(engineWith('off-not-counted', 'if (freshRecs.length && !removedUnder(rec)) { cut = { ended: true }; complete = false; break; } ', ''), 'count-off-red', { off: true }),
    crowd(ENG, 'count-crowd'), crowd(engineWith('each-its-own', 'if (recounting.has(key)) { recounting.set(key, true); return; }', ''), 'count-crowd-red'),
    older(ENG, 'count-older'), older(engineWith('own-read-alone', 'for (const l of ears) if (l !== heard) l.push(...t.records);', ''), 'count-older-red'),
    older(engineWith('heard-twice', '!seen.has(String(r.vendorId)) && seen.add(String(r.vendorId))', '!seen.has(String(r.vendorId))'), 'count-older-twice'),
    unwritten(ENG, 'count-unwritten'), unwritten(engineWith('refused-not-owed', '.catch(orOwed(rec, batch.keys()))', ''), 'count-unwritten-red'),
  ]);
  const all7 = Promise.all([
    stores(ENG, 'count-fetch-row', { road: 'fetch' }), stores(engineWith('fetch-row-not-owed', 'return orOwed(rec, freshRecs.length ? [convId] : [])((cut && cut.err) || err);', 'throw err;'), 'count-fetch-row-red', { road: 'fetch' }),
    stores(ENG, 'count-walk-row', { road: 'walk' }), stores(engineWith('walk-row-not-owed', 'return orOwed(rec, landed.fresh.length ? [convId] : [])(err);', 'throw err;'), 'count-walk-row-red', { road: 'walk' }),
    stores(ENG, 'count-walk-page', { road: 'walk', refused: true }), stores(engineWith('walk-cut-not-counted', 'if (stored) countOwed(rec, convId); if (!fresh.length || removedUnder(rec)) throw err; cut = err; }', 'throw err; }'), 'count-walk-page-red', { road: 'walk', refused: true }),
  ]);
  const all8 = Promise.all([refused(ENG, 'count-page-write', { write: true }), refused(engineWith('page-write-not-owed', 'if (stored) countOwed(rec, convId); if (!freshRecs.length', 'if (!freshRecs.length'), 'count-page-write-red', { write: true })]);

  // a log that cannot be read
  const broken = async (E, tag) => {
    const w = await world(E, tag, ONE), h = gate(w.file[ROOM].log, { held: false, code: 'EIO' }), at = w.row(ROOM).readAt;
    let code = null, status = null, said = null; try { said = await w.eng.markRead(A, ROOM); } catch (e) { code = e.code; status = e.status; }
    const out = { code, status, said, kept: w.row(ROOM).unread === UNREAD && w.row(ROOM).readAt === at };
    h.go(); out.next = await w.eng.markRead(A, ROOM); out.unread = w.row(ROOM).unread;
    await w.end(); return out;
  };
  const all9 = Promise.all([broken(ENG, 'count-broken'), broken(engineWith('empty-read', 't = await readWithin(`count ${key}`, () => store.readTailSettled(adapterId, convId, { limit, reach, maxBytes: COUNT_BYTES, cold: true }));', 't = await store.readTailSettled(adapterId, convId, { limit, cold: true }).catch(() => ({ records: [], whole: true }));'), 'count-broken-red')]);

  const [g, n] = await all1;
  ok(g.counted0 && g.marked === true && g.unread === 1 && g.readAt, 'a message that lands while the mark is read stays unread', g);
  ok(n.counted0 && n.unread === 0, 'RED, what came meanwhile not heard: it is marked read by a press that never saw it', n);
  const [mk, mn, ma] = await all0;
  ok(mk.far && mk.back && mk.heard && mk.news === 1 && mk.held && mk.marked === true && mk.stays, 'a plain mark stands at the newest message, also from a mark that stood later: one from between the two, brought after it, is unread; a later mark written while it read stays', mk);
  ok(mn.far && !mn.back && mn.heard && mn.news === 0, 'RED, never back: a message that comes from before the later mark is read by nobody and in no count', mn);
  ok(ma.back && ma.held && !ma.stays, 'RED, always back: the later mark is undone by the one that read before it', ma);
  const [wk, wkr, sm, smr, tp, tpr, ow, owr, st, str] = await all10, [bn, bnr] = await all11, whole = (x) => x.held && x.acted === true && x.marked === true && x.heard;
  ok(whole(wk) && wk.at === 12 && wk.then === 1, 'a first walk that gives the row its link\'s instant while a plain mark reads is no mark: it stands at the newest message, and one brought later is unread', wk);
  ok(whole(wkr) && wkr.at === 40 && wkr.then === 0, 'RED, told by the instant having changed: it stays at the link\'s, and that message is in no count', wkr);
  ok(whole(sm) && sm.at === 40 && sm.then === 0, 'a second mark that writes the very instant that stood is a mark: it stays', sm);
  ok(whole(smr) && smr.at === 12 && smr.then === 1, 'RED, told by the instant having changed: it is not seen, and undone', smr);
  ok(whole(tp) && tp.at === 30 && tp.unread === 0 && tp.then === 0, 'two plain presses at once, a message between them: the row is read up to that message', tp);
  ok(whole(tpr) && tpr.at === 12 && tpr.unread === 1, 'RED, always back: the first press, answered last, makes it unread again', tpr);
  ok(whole(ow) && ow.at === 25 && ow.then === 0, 'an own message sent while the mark reads: the row is read up to it', ow);
  ok(whole(owr) && owr.at === 12 && owr.then === 1, 'RED, it is not looked for in what came meanwhile: the mark stands before it', owr);
  ok(whole(st) && st.at === 25 && st.then === 0, 'an own message the account finds in the log when its own id is known again, while the mark reads: the row is read up to it', st);
  ok(whole(str) && str.at === 12 && str.then === 1, 'RED, not told to the mark whose read is out: the mark stands before it', str);
  const [on, onr] = await all12, [em, emr] = await all13;
  ok(on.held && on.told === 50 && on.next === 12, 'a mark told to a press ends with its read: the next plain press stands at the newest message again', on);
  ok(onr.held && onr.told === 50 && onr.next === 50, 'RED, kept past that read: the next press stands where that mark was', onr);
  ok(em.held && em.second === true && em.under === 50 && !em.early && em.marked === true && em.after === 50 && em.alone === 50, 'nothing in the log and another press under the read: its mark holds, and a press alone moves nothing', em);
  ok(emr.held && emr.under === 50 && emr.after < 0, 'RED, no message taken for the instant nothing: the row is unread from its beginning', emr);
  ok(bn.listed && bn.first && bn.marked === true && bn.at === 12 && bn.later && bn.unread === 1, 'a conversation found by the listing, pressed read, then a message brought that is newer than what stood and older than the link: it is unread', bn);
  ok(bnr.listed && bnr.first && bnr.marked === true && bnr.at === 40 && bnr.later && bnr.unread === 0, 'RED, never back: the mark stays at the link, and that message is in no count', bnr);
  const [bh, bhr, pgr, bd, nt, ntr, df, dfr, ah, ahr] = await all14;
  ok(bh.walked === REPLIES && bh.asked === 1 && bh.before === UNREAD + 1 && bh.marked === true && bh.at === 12 && bh.unread === 0 && bh.named === 0, 'more than one window of old replies behind the newest messages: a plain mark stands at the newest message all the same, and the row names you no more', bh);
  ok(bh.stands === 0 && bh.after === 1, 'started again, the log counted anew with the next message: that one alone is unread', bh);
  ok(bh.shows.n === 50 && bh.shows.last === 'first', 'the window opened before the press: its page ends with that newest message', bh.shows);
  ok(bh.again.n === 50 && bh.again.last === 'first' && bh.again.windows === 2, 'that page asked again for its places is the same page', bh.again);
  ok(bh.above.last === 'm11' && bh.above.windows === 2, 'the page above it ends with the message before that one', bh.above);
  ok(bh.then.last === 'next' && bh.then.holds && bh.then.windows === 2 && bh.thenAgain.last === 'first', 'one more message landed behind the old replies: the page ends with it, and what was said before the thread was opened stands on it still', { then: bh.then, again: bh.thenAgain });
  ok([nt, df].every((x) => x.walked === REPLIES && x.shows.holds && x.shows.windows === 2 && x.windows === 2), 'a notice of the service, or an unsent draft, behind the old replies is not the newest message: the page and the mark read on past it', { notice: nt, draft: df });
  ok([ntr, dfr].every((x) => x.walked === REPLIES && x.windows === 1), 'RED, either taken for the newest message: the mark reads the last window alone', { notice: ntr, draft: dfr });
  ok(bh.windows === 2 && bh.shows.windows === 2 && bh.next.windows === 1 && bh.next.at === 30, 'both read on by one window, and the mark by none where the newest message stands in the last one', bh);
  ok(bhr.walked === REPLIES && bhr.unread === 0 && bhr.at < 2 && bhr.named === 1 && bhr.after === 12 && bhr.windows === 1, `RED, the mark by the last window alone: it stands at an old reply, the row still names you, and started again ${bhr.after} are unread`, bhr);
  ok([pgr.shows, pgr.again, pgr.above].every((x) => x.n === 50 && x.last === `old${REPLIES - 1}` && x.windows === 1) && pgr.then.last === 'next' && !pgr.then.holds && pgr.at === 12, 'RED, a page that counts the old replies too: they alone stand on the newest page, on that page asked again and on the one above, with the next message that one alone; and the mark passes the message no page shows', pgr);
  ok(bd.walked === REPLIES && bd.windows === 1 && bd.shows.windows === 1 && bd.at < 2, 'the read has a bound: a store whose bound is one window reads one, and the mark stands at the newest in it', bd);
  const [sc, scr, far, farr] = await all15;
  ok(sc.walked === SAID && sc.newest.last === `said${SAID - 1}` && sc.newest.windows === 2 && sc.inOrder && sc.met === sc.all && sc.tied > 0, 'the last window holds the newest few messages and the old replies: scrolled up from there to the first, the window meets every message once, in the order it was said, two of one instant on both sides of an edge too', sc);
  ok(scr.walked === SAID && scr.newest.windows === 1 && scr.missed > 50 && !scr.inOrder, `RED, a page that counts the old replies too: ${scr.missed} messages stand on no page`, scr);
  ok(far.walked === SAID && far.inOrder && far.met === far.all, 'the same behind more than one window of later messages, by a store whose bound is two windows: the bound begins where the page does, not at the end of the log', far);
  ok(farr.walked === SAID && farr.missed > 50, `RED, the bound taken from the end of the log: ${farr.missed} messages stand on no page`, farr);
  const [ct, ctr, tdr, ctf] = await all16;
  ok(tdr.walked === SAID && tdr.missed > 0, 'RED, an edge by its instant alone: the other message of that instant stands on no page', tdr);
  ok(ct.walked === 60 && [ct.shows, ct.again].every((x) => x.n === 50 && x.last === 'missed149' && x.windows === 2), 'a catch-up of three pages, filed newest page first, then a thread opened: the newest page ends with the newest message, and so does that page asked again', ct);
  ok(ctr.walked === 60 && [ctr.shows, ctr.again].every((x) => x.n === 50 && x.last === 'missed99' && x.windows === 1), 'RED, a full page of its own messages taken for enough: it ends fifty messages before the newest', ctr);
  ok(ct.inOrder && ct.met === ct.all, 'scrolled up from there, the window meets every message once, in the order it was said, though the log holds them the wrong way round', ct);
  ok(ctf.walked === 60 && ctf.shows.last === 'missed149' && ctf.missed > 0, `RED, fifty of its own messages taken for enough: ${ctf.missed} messages stand on no page`, ctf);
  const [cu, cur, cf, cfr, co, csp, cspr, rxw, rxwr] = await all17;
  const BOUND = Number((/const CATCH_UP_MAX = (\d+);/.exec(ST_SRC) || [])[1]);
  ok(['lark', 'slack'].every((k) => require(`../src/channels/${k}.js`).FIRST_INGEST_MAX === BOUND), `a walk of either service ends with the page that reaches ${BOUND} messages, the number a page reads on by`, BOUND);
  ok(cu.told && cu.asks === 3 && cu.first === '0' && cu.held === 150 && cu.unread === UNREAD + 150 && cu.shown === 'missed149' && cu.inOrder, 'a catch-up of three pages, given newest page first, stands in the log in the order it was said, counted once, and the window ends with its newest', cu);
  ok(cur.told && cur.asks === 3 && cur.first === '100,50,0' && cur.held === 150, 'RED, each page written as it came: the newest fifty stand first and the oldest last', cur);
  ok(!cf.told && cf.first === '100' && cf.held === 50 && cf.unread === UNREAD + 50 && cf.shown === 'missed149' && cf.again && cf.stands === '100,0' && cf.in === 150 && cf.unreadThen === UNREAD + 150, 'the service refuses its second page: the first stands and is shown; the next pass brings the older ones, each once, behind it', cf);
  ok(cf.inOrder && cf.met === cf.all, '…and the window meets every message once, in the order it was said', cf);
  ok(cfr.stands === '100,0' && cfr.missed > 0, `RED, fifty of its own messages taken for enough: ${cfr.missed} messages stand on no page`, cfr);
  ok(!co.told && co.asks === 2 && co.held === 0 && co.unread === UNREAD && co.again && co.stands === '0' && co.in === 150 && co.unreadThen === UNREAD + 150, 'the account switched off while the second page is asked for: nothing of the walk is written, and the next pass brings it whole, in its order', co);
  ok(csp.told && csp.asks === 1 && csp.first === '100' && csp.held === 50 && csp.unread === UNREAD + 50 && csp.again && csp.stands === '100,0' && csp.in === 150 && csp.unreadThen === UNREAD + 150 && csp.inOrder, 'the first page spends the minute: no second one is asked, the first stands, and the next pass brings the older ones, each once', csp);
  ok(cspr.asks === 3 && cspr.held === 150, 'RED, nobody asks what the minute has left: the walk goes on past its budget', cspr);
  ok(rxw.heard === 'saved-messages-unread,kept' && rxw.first === '0' && rxw.held === 150, 'a reaction that comes between two pages, on a message of the first: refused as being saved, and kept when it comes again', rxw);
  ok(rxwr.heard === 'missed,not kept' && rxwr.held === 150, 'RED, nobody says that pages are in hand: taken for one on a message nobody stored, and gone', rxwr);
  ok(ah.marked === true && ah.at === 12 && ah.heard && ah.unread === 1, 'a listing that tells of a message not stored yet: the mark stands at the newest that is there, and one brought later is unread', ah);
  ok(ahr.at === 60 && ahr.heard && ahr.unread === 0, 'RED, at the instant that was told: that message is in no count', ahr);
  const [o, t] = await all2;
  ok(o.zero && o.one && o.unread === 2, 'after an own message: the one the log holds past it, and the one that landed under the read — two', o);
  ok(t.zero && t.one && t.unread === 3, 'RED, what stands in the read counted once more: three', t);
  const [l, d] = await all3;
  ok(l.lies && l.both && l.heard && l.unread === UNREAD + 2, 'a message counted from the log before its own writer was answered is counted once', l);
  ok(d.lies && d.both && d.heard && d.unread === UNREAD + 3, 'RED, its batch added whole: counted twice', d);
  const [pg, pr] = await all4;
  ok(pg.lies && pg.both && pg.heard && pg.ok && pg.unread === UNREAD + 2, 'a fetched page counted from the log while the next one is asked for is counted once', pg);
  ok(pr.lies && pr.both && pr.heard && pr.unread === UNREAD + 3, 'RED, the fetch adds it whole: counted twice', pr);
  const [rf, rr, fa, fr, un, ur, lg, lr] = await all5;
  const [off, offr, cr, crr, ol, olr, olt, uw, uwr] = await all6;
  const [sf, sfr, sw, swr, sp, spr] = await all7;
  const [wt, wtr] = await all8;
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
  const [e, r] = await all9;
  ok(e.code === 'mark-unreadable' && e.status === 503 && e.kept && e.next === true && e.unread === 0, 'a log that cannot be read: «mark-unreadable», nothing is marked, and the next press works', e);
  ok(r.said === true && !r.kept, 'RED, a failed read taken for an empty log: the row is marked read', r);
}

console.log('② two conversations whose disk does not answer, and a third that is well');
{
  const [g, m, b, l] = await stalled;
  ok(g.before && g.pages.join() === 'page-unreadable,page-unreadable' && g.marks.join() === 'mark-unreadable,mark-unreadable' && g.openReads === '', 'both opened: the page and the mark-read end at their bound, each by its name, and neither reads a file in the loop\'s own turn', g);
  ok(g.again === 'page-unreadable' && g.begun === 0 && g.threads.join() === 'places-unread,places-unread', `asked again meanwhile: the same name at once, ${g.begun} reads begun; their threads: «${g.threads[0]}»`, g);
  ok(g.pushed && g.counted && g.pushReads === '' && g.pushAppends === `${SLOW} log`, 'a pushed message is on the disk and counted: one append, no read', g);
  ok(g.sent && g.sendReads === '' && g.replyWaits && g.after, 'a message is sent; an answer waits for the message it answers, off the loop, and goes when the disk does', g);
  ok(g.well.n === 12 && g.well.knows === 'topic-root' && g.well.later === null && g.well.marked === true && g.well.unread === 0 && g.healed === true, 'the third is answered whole, its places with it, and marked read', g.well);
  ok(m.openReads.includes(`${SLOW} log`), `RED, the mark's count on the loop: it reads ${m.openReads}`, m);
  ok(b.pushReads.includes(`${SLOW} log`), `RED, the pushed batch counted from the log on the loop: it reads ${b.pushReads}`, b);
  ok(l.well.n === 12 && l.well.knows === null && l.well.later === 'later', 'RED, two reads that keep the line\'s two places: the third is drawn without its places', l.well);
}
{
  // WHAT A PAGE COSTS A CONVERSATION THAT IS NEARLY ALL REPLIES (B-9692): one other message in four hundred, sixteen thousand of them, each filed as it was said. The read goes on
  // for the fifty others up to its bound, and the page is the one the last window alone gives. Alone, behind every other scene: its times are printed, none is judged
  const w = await world(ENG, 'nearly-all-replies', ONE), N = 16000, LINE = 'a reply of some length, as people write them. '.repeat(8);
  const said = Array.from({ length: N }, (_, i) => msg(ROOM, `n${i}`, 20 + i / 100, 'cass', LINE, i % 400 ? { threadKey: `${ROOM}-top`, root: `${ROOM}-m1`, replyTo: `${ROOM}-m1` } : {}));
  fs.appendFileSync(w.file[ROOM].log, said.map((r) => `${JSON.stringify(r)}\n`).join(''));
  const read = async (apart) => {
    let on = true, last = performance.now(), turn = 0; const from = last;
    const beat = () => { const t = performance.now(); turn = Math.max(turn, t - last); last = t; if (on) setImmediate(beat); }; setImmediate(beat);
    const r = await w.eng.store.readTailSettled(A, ROOM, { limit: 50, apart }), ms = performance.now() - from; on = false;
    return { mib: r.bytes / 1024 / 1024, page: r.records.map((x) => x.vendorId).join(), ms: Math.round(ms), turn: Math.round(turn) };
  };
  await read(true);   // the first read of a kind is the engine warming up
  const all = await read(false), own = await read(true); await w.end();
  console.log(`  (nearly all replies: ${own.mib} MiB read in ${own.ms} ms, the longest turn of the loop ${own.turn} ms; by the last window alone ${all.mib} MiB in ${all.ms} ms, ${all.turn} ms)`);
  ok(own.mib === 8 && all.mib === 2 && own.page === all.page && own.page.endsWith(`${ROOM}-n${N - 1}`), 'a conversation that is nearly all replies: a page reads 8 MiB and no more, and is the page that the last window gives', { own: own.mib, all: all.mib, same: own.page === all.page });
}
report();
