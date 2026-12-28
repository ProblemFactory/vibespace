#!/usr/bin/env node
// test-task-group-reading-told — WHAT IS KEPT FOR A FOLDER STILL BEING READ IS TOLD, OR IT GOES WITH A LINE IN THE JOURNAL (row B-96a4, third piece;
// 主开发 r16057, r16258; lane bl-fleet). test-task-group-reading-kept says who waits for whose read. Here is what may happen meanwhile: another read begins,
// the conversation stops (a day, counted from when it was seen to be gone), the room's access is saved, the account is switched off, the hub stops; and what
// has the same wait: the strip over a word beside a conversation's next turn (true of a file and of a folder, drawn again when the read lands, also where
// one page alone looked just before), a conversation picked to be woken, a receipt for a draft.
// FAST, in-process: the channels' real engine, a room of two conversations (scripts/lib/reading-wakes-world.mjs). No port, no program, no vendor.
// Run: node scripts/test-task-group-reading-told.mjs
import './scratch.mjs';
import { anchored } from './scratch.mjs';
import { engineSource } from './channels-engine-src.mjs';
import { checker } from './lib/check.mjs';
import { readingWorld, sectionOf, FEED, ROOM, g, everyone, cut, REPO } from './lib/reading-wakes-world.mjs';

const { ok, report } = checker({ whole: true });
const { src, text, dirOf, GM, M8, ENGINE, CREW, CREWS, HALF, FREE, MEMBER, both, DIGEST, NOTE, BUT, onFar, far1, free2, until, engineWith, room, ringing } = readingWorld({ name: 'reading-told', ok });

await sectionOf(ok)('what is kept is judged', async () => {
  // ── WHAT IS KEPT IS JUDGED, whatever happens meanwhile: it is told, or it goes with a line in the journal ──
  const familyWith = (from, to, why) => M8.load(ENGINE, anchored(engineSource(REPO), from, to, why), why.replace(/[^a-z]+/g, '-'));
  /** the second of the two is being read when its wake is about to start: its message waits as a row, and is owed. `then(r, two, ring)` goes on from there */
  const owedOne = (then, { ENG, on = () => { }, ...how } = {}) => ringing((ring) => { const rows = free2(); let two = null; return room(rows, async (r) => { await r.fresh([r.last[0]]); if (!two || r.parked(two) !== 1) throw new Error(`NOT FORMED: a message waits for the second one's read (${two}, ${two && r.parked(two)})`); return then(r, two, () => ring(r)); }, { ENG, ...BUT, ...how, on: (k, cid, eng) => { if (k === 1) { two = both.find((c) => c !== cid); rows[two] = HALF; on(eng); } } }); });

  // a read that begins while the message waits for another conversation's read
  const meanwhile = (ENG) => { const rows = { 'conv-far': FREE, 'conv-near': HALF }; let first = true; return room(rows, async (r) => { await r.fresh([r.last[0]]); if (first) throw new Error('NOT FORMED: the message waits for a read'); const then = r.counts(); await r.landed('conv-far', FREE); await r.landed('conv-near', FREE); return { then, after: r.counts() }; }, { ENG, ...BUT, more: { readMembership: async () => { if (first) { first = false; rows['conv-far'] = HALF; } return 1; } } }); };
  const began = await meanwhile(), MISSED = await meanwhile(engineWith('eff, unreadAudience(en), fresh0, owedFor);', 'eff, aud, fresh0, owedFor);', 'who was being read before the wait'));
  ok(began.then === '0,0' && began.after === '1,1' && MISSED.after === '0,1', 'a message waits for one conversation\'s read, and another begins to be read meanwhile: both wakes are kept, and both come; RED (who was being read before the wait): the other\'s is lost without a word', { began, MISSED });

  // the conversation stops while its kept wake is being handed over
  const stepped = (ENG) => { const rows = { 'conv-far': HALF, 'conv-near': HALF }; let looks = -1; return room(rows, async (r) => { await r.fresh([r.last[0]]); looks = 0; await r.landed('conv-far', FREE); if (looks < 2) throw new Error('NOT FORMED: it stops while its wake is being handed over'); const then = r.counts(); await r.landed('conv-far', FREE); return { then, after: r.counts() }; }, { ENG, ...BUT, more: { readMembership: async () => { if (looks >= 0 && ++looks === 2) rows['conv-far'] = null; return 1; } } }); };   // the first look is the pass's own, the second the hand-over's
  const step1 = await stepped(), STEP = await stepped(engineWith('(owedFor ? stays(look, pk, t) : look.waits(pk))', 'look.waits(pk)', 'one that has stopped is not waited for'));
  ok(step1.then === '0,0' && step1.after === '1,0' && STEP.after === '0,0', 'it stops just while its kept wake is handed over: the wake is kept again, and comes when it is back; RED: lost without a word', { step1, STEP });
  const handed = (ENG) => owedOne(async (r, two, ring) => { await r.landed(two, FREE); if (r.owed() !== `boot ${onFar(two)}`) throw new Error(`NOT FORMED: it is about to be handed over (${r.owed()})`); r.rows[two] = null; await ring(); const then = r.counts(); await r.landed(two, FREE); await ring(); return { then, after: r.counts() }; }, { ENG });
  const over1 = await handed(), OVER = await handed(engineWith('mind = !!only, asks', 'mind = false, asks', 'why it was owed is forgotten'));
  ok(/^(1,0|0,1)$/.test(over1.then) && over1.after === '1,1' && OVER.after === OVER.then, '…the same for a message that waits as a row, stopped in the seconds before it is handed over: owed again; RED (why it was owed is forgotten): it waits for the next message', { over1, OVER });
  // …and for one that is told at its next turn, which has stopped as the words are laid there: from the message that was kept, and from the row it waits as (there the roster is asked twice in one step, and answers otherwise the second time)
  const NEXT = { ...BUT, delivery: 'next-turn' }, within = (name) => { const was = Error.stackTraceLimit; Error.stackTraceLimit = 80; try { return new RegExp(`\\b${name}\\b`).test(new Error().stack); } finally { Error.stackTraceLimit = was; } };
  const laid = (ENG) => { const rows = { 'conv-far': HALF, 'conv-near': HALF }; let two = null; return room(rows, async (r) => {
    await r.fresh([r.last[0]]); if (r.stashes() !== '0,0' || r.who('wake') !== both.join()) throw new Error(`NOT FORMED: a message is kept for each of the two (${r.stashes()}, ${r.who('wake')})`);
    rows['conv-near'] = FREE; await r.landed('conv-far', FREE); if (!two) throw new Error('NOT FORMED: the words are laid beside the first one\'s next turn'); const then = r.stashes(); await r.landed(two, FREE); await r.boot(); return { then, after: r.stashes(), woken: r.counts() };
  }, { ENG, ...NEXT, onStash: (k, cid) => { if (k === 1) { two = both.find((c) => c !== cid); rows[two] = null; } } }); };
  const laid1 = await laid(), LAID = await laid(engineWith("{ item, pk, batch, mind: origin === 'unread' })); continue; }", '{ item, pk, batch })); continue; }', 'that it was kept is not said to the stash'));
  ok(/^(1,0|0,1)$/.test(laid1.then) && laid1.after === '1,1' && laid1.woken === '0,0' && LAID.then === laid1.then && LAID.after === LAID.then, '…kept for two that are told at their next turn, and one stops as the other is told: owed to it, and laid beside its next turn once it is back; RED (that it was kept is not said to the stash): it never hears of the message', { laid1, LAID });
  const lies = (ENG) => ringing((ring) => { const rows = free2(); let two = null, gap = false; return room(rows, async (r) => {
    await r.fresh([r.last[0]]); if (!two || r.parked(two) !== 1) throw new Error(`NOT FORMED: a message waits for the second one's read (${two})`); await r.landed(two, FREE); if (r.owed() !== `boot ${onFar(two)}`) throw new Error(`NOT FORMED: it is about to be laid beside its next turn (${r.owed()})`);
    gap = true; await ring(r); gap = false; if (rows[two] !== null) throw new Error('NOT FORMED: it stops between the two looks'); const then = r.stashes(); await r.landed(two, FREE); await ring(r); return { then, after: r.stashes(), woken: r.counts() };
  }, { ENG, ...NEXT, onStash: (k, cid) => { if (k === 1) { two = both.find((c) => c !== cid); rows[two] = HALF; } }, more: { liveSessions: () => { if (gap && within('stashPending')) rows[two] = null; return both.filter((c) => rows[c]).map((cid) => ({ cid, name: cid, ...rows[cid] })); } } }); });
  const lies1 = await lies(), LIES = await lies(engineWith('stashPending(rec, convId, item, p, pend, mind)', 'stashPending(rec, convId, item, p, pend)', 'why its row was owed is not said to the stash'));
  ok(/^(1,0|0,1)$/.test(lies1.then) && lies1.after === '1,1' && lies1.woken === '0,0' && LIES.then === lies1.then && LIES.after === LIES.then, '…and the same for its row: owed again; RED (why it was owed is not said to the stash): it waits for the next message', { lies1, LIES });
  const saved = (ENG) => owedOne(async (r, two) => { await r.landed(two, null); const s = await r.eng.setGrain(FEED, { kind: 'conversation', convId: ROOM }, { access: [everyone, g('T-261222-other')].map((principal) => ({ principal, authority: 'draft' })) }); if (!s.ok) throw new Error(`NOT FORMED: the room's access is saved (${JSON.stringify(s).slice(0, 200)})`); const kept = r.parked(two); await r.landed(two, FREE); return { kept, owed: r.owed() === `boot ${onFar(two)}` }; }, { ENG });
  const save1 = await saved(), SAVE = await saved(familyWith('!look.keeps(pk)', '!look.waits(pk)', 'a save clears what is owed'));
  ok(save1.kept === 1 && save1.owed && SAVE.kept === 0 && !SAVE.owed, '…and the room\'s access is saved while it is stopped: what is owed to it stays; RED: cleared away by the save', { save1, SAVE });

  // the day of one that has stopped counts from when it was seen to be gone, not from the message
  const dayOf = (ENG) => room(far1(), async (r) => { await r.fresh([r.last[0]]); r.later(25 * 36e5); await r.landed('conv-far', null); await r.landed('conv-far', HALF); await r.landed('conv-far', FREE); await until(() => r.cards() > 0, ENG ? 100 : 2e3); return { dropped: r.said(/what was kept for conv-far is DROPPED/), cards: r.cards() }; }, { ENG, ...BUT });
  const day1 = await dayOf(), DAY = await dayOf(engineWith('if (!awaySince.has(cid)) awaySince.set(cid, t);', 'if (!awaySince.has(cid)) awaySince.set(cid, 1);', 'the day is not counted from its stop'));
  ok(day1.dropped === 0 && day1.cards === 1 && DAY.dropped === 1 && DAY.cards === 0, 'kept for more than a day behind a mount, then the conversation is started anew: nothing is dropped, and the person is asked once its folder is read; RED (the day counted from the message): dropped, and the journal says a day it was not away', { day1, DAY });

  // a note and a line about reactions wait for one that has stopped as a wake does: a day, and then the drop is said
  const paused = (ENG, gone = false) => room({ 'conv-far': MEMBER, 'conv-near': FREE }, async (r) => {
    await r.fresh([r.last[0]]); r.rows['conv-far'] = HALF; await r.recall(r.last[0]); await r.sent({ 'conv-far': r.last[1] }); if (!(await until(() => r.kept('recall note') === 1 && r.kept('reaction digest') === 1, 2e3))) throw new Error(`NOT FORMED: a note and a line are kept for the crew's member (${r.kept('recall note')}, ${r.kept('reaction digest')})`);
    const got = () => [r.given(NOTE), r.given(DIGEST)].join('|'); await r.landed('conv-far', null); const then = got(); if (gone) { r.later(25 * 36e5); await r.landed('conv-far', null); } const said = r.said(/kept for conv-far is DROPPED — not running for a day/);
    await r.landed('conv-far', MEMBER);
    // a reaction on a message no agent sent leaves with the next batch: once the pages are told of it, whatever was to be told of the first has left too (an event, never a time)
    const early = r.early[0], r1 = await r.eng.react(FEED, ROOM, early.vendorId, 'rocket'); if (!r1 || r1.ok === false || !(await until(() => r.drew(early), 1e4))) throw new Error(`NOT FORMED: the batch after it has left (${JSON.stringify(r1)})`); return { then, said, after: got() };
  }, { ENG, to: g(CREW) });
  const rest = await paused(), REST = await paused(engineWith('const noteStays = (cid, may, t, en) => reachWaits(cid, may, en) || (!rosterRow(cid) && !may([], []) && !goneLong(cid, t));', 'const noteStays = (cid, may, t, en) => reachWaits(cid, may, en);', 'one that has stopped hears nothing')), days = await paused(undefined, true), DAYS = await paused(engineWith('if (out.length) notifySide(h.adapterId, h.convId, out);', 'notifySide(h.adapterId, h.convId, due);', 'a dropped line is handed on'), true);
  ok(rest.then === '0,0|0,0' && rest.said === 0 && rest.after === '1,0|1,0' && REST.after === '0,0|0,0', 'the note that a message was recalled, and the line about reactions, are kept for the crew\'s member while it stops for a moment: both reach it when it is back; RED: gone without a word', { rest, REST });
  ok(days.said === 2 && days.after === '0,0|0,0', '…stopped for more than a day: both go, each is said once, and neither is kept anew', days);
  ok(DAYS.said === 2 && DAYS.after === '0,0|1,0', 'RED (a dropped line is handed on): it comes a moment later, after the journal said it was dropped', DAYS);

  // two were woken by one message, and it is recalled while both are being read: one stops, and then the other's read lands. The first one's note stays
  const pair = (ENG) => room({ 'conv-far': MEMBER, 'conv-near': MEMBER }, async (r) => {
    const s = await r.eng.setGrain(FEED, { kind: 'conversation', convId: ROOM }, { access: [{ principal: g(CREW), authority: 'draft' }], watchers: both.map((id) => ({ principal: { kind: 'agent', id, name: id }, notify: 'wake' })) }); if (!s.ok) throw new Error(`NOT FORMED: two of the crew are woken by the room (${JSON.stringify(s).slice(0, 200)})`);
    await r.fresh([r.last[0]]); for (const c of both) r.rows[c] = HALF; await r.recall(r.last[0]); if (r.counts() !== '1,1' || r.given(NOTE) !== '0,0' || r.who('recall note') !== both.join()) throw new Error(`NOT FORMED: a note is kept for each of the two (${r.counts()}, ${r.given(NOTE)}, ${r.who('recall note')})`);
    await r.landed('conv-far', null); await r.landed('conv-near', MEMBER); const then = r.given(NOTE); await r.landed('conv-far', MEMBER); return { then, after: r.given(NOTE), dropped: r.said(/is DROPPED/) };
  }, { ENG, to: g(CREW), watchers: false });
  const two1 = await pair(), TWO1 = await pair(engineWith('((mind && mind.has(c)) || (waiting && waiting.has(c)) ? noteStays(', '(mind && mind.has(c) ? noteStays(', 'one it is kept for is asked as any other'));
  ok(two1.then === '0,1' && two1.after === '1,1' && two1.dropped === 0, 'the note is kept for two, one of them stops, and the other\'s read lands: that one is told, and the first is told when it is back', two1);
  ok(TWO1.then === '0,1' && TWO1.after === '0,1' && TWO1.dropped === 0, 'RED (the one that stopped is asked as if nothing were kept for it): it never hears of it, and no line says so', TWO1);

  // the account is switched off in the seconds before what is owed is handed over
  const switched = (ENG) => ringing((ring) => room({ 'conv-far': HALF, 'conv-near': FREE }, async (r) => { await r.fresh([r.last[0]]); await r.landed('conv-far', MEMBER); if (r.owed() !== `boot ${CREWS}`) throw new Error(`NOT FORMED: the crew's message is about to be handed over (${r.owed()})`); await r.eng.setEnabled(FEED, false); await ring(r); const then = r.counts(); await r.eng.setEnabled(FEED, true); await r.look(); await ring(r); return { then, after: r.counts() }; }, { ENG, to: g(CREW) }));
  const dim = await switched(), DIM = await switched(engineWith('      if (rec && rec.enabled === false) for (const [k, pk] of owes) oweFlush(k, pk);\n      else track(run());', '      track(run());', 'the timer does not ask'));
  ok(dim.then === '0,0' && dim.after === '1,0' && DIM.then === '1,0', 'the account is switched off after the read landed, before the message is handed over: nobody is woken for it, and it comes when the account is on again; RED: woken, and billed', { dim, DIM });

  // one that is known to be of the crew takes the crew's message: nobody else's folder is waited for
  const known = (ENG) => room({ 'conv-far': HALF, 'conv-near': HALF }, async (r) => { await r.fresh([r.last[0]]); const then = r.owed(); await r.landed('conv-far', MEMBER); return { then, owed: r.owed() }; }, { ENG, to: g(CREW) });
  const takes = await known(), TAKES = await known(engineWith("      if (rosterNow().some((x) => admit(String(x.cid), ...listsOf(x)))) return false;   // one that is known to be of it takes them: nobody else's folder is waited for\n", '', 'every folder is waited for'));
  ok(takes.then === '' && takes.owed === `boot ${CREWS}` && TAKES.owed === '', 'two may be of the crew, one is read and is of it, the other\'s folder never answers: the crew\'s message is handed over; RED (every folder is waited for): never', { takes, TAKES });

  // many groups at once: more ways the reads may end than are looked at, so nothing can be said, and it waits
  const FOUR = ['a', 'b', 'c', 'd'].map((x) => `T-261222-${x}`), MANY = { groups: FOUR.map(GM.markReading), inherited: [], groupsReading: true }, wide = { access: [everyone, ...FOUR.map(g)].map((principal) => ({ principal, authority: 'draft' })), watchExcept: FOUR.map(g) };
  const four = (ENG) => room({ 'conv-far': MANY, 'conv-near': FREE }, async (r) => { await r.fresh([r.last[0]]); const then = r.counts(); await r.landed('conv-far', FREE); return { then, after: r.counts() }; }, { ENG, ...wide });
  const wide1 = await four(), WIDE = await four(engineWith('(!endsOf(x) || atAnEnd(pk))', 'atAnEnd(pk)', 'what cannot be said is taken for no'));
  ok(wide1.then === '0,1' && wide1.after === '1,1' && WIDE.after === '0,1', 'four groups that a row gives to and leaves out, all still being read: the wake is kept, and comes; RED (what cannot be said is taken for «no»): lost', { wide1, WIDE });

  // what is kept keeps its age, whichever road it goes from there
  const aging = (ENG) => room(far1(), async (r) => { await r.fresh([r.last[0]]); r.later(11 * 36e5); await r.landed('conv-far', FREE); return r.hours('conv-far'); }, { ENG, ...BUT, notify: 'digest' });
  const age = await aging(), AGE = await aging(engineWith('at: h.since || now(), road', 'at: now(), road', 'the row is stamped anew'));
  ok(age === '11' && AGE === '0', 'a message kept for 11 hours, for one that is told in a digest: the row it waits as is 11 hours old (a digest of 30 minutes is too old at twelve, and the person is asked); RED (stamped anew): it would be told as new, half a day later still', { age, AGE });
  const turned = (ENG) => { const rows = far1(); let go = false; return room(rows, async (r) => { await r.fresh([r.last[0]]); r.later(23 * 36e5); go = true; await r.landed('conv-far', FREE); return r.hours('conv-far'); }, { ENG, ...BUT, answer: () => !go, on: (k, cid) => { if (go) rows[cid] = HALF; } }); };
  const turn1 = await turned(), TURN = await turned(engineWith("at: h.since || t, road: 'wake'", "at: t, road: 'wake'", 'a wake that came back is stamped anew'));
  ok(turn1 === '23' && TURN === '0', '…and where its wake starts no turn, for its folder begins to be read again: its row is 23 hours old; RED (stamped anew): its day starts again', { turn1, TURN });

  // …or because the conversation stops just then: the card says that, never that a group is being read
  const CAPS = src('channel-caps.js'), stopping = (ENG) => { const rows = far1(); let go = false; return room(rows, async (r) => { await r.fresh([r.last[0]]); go = true; await r.landed('conv-far', FREE); const w = ((r.eng.store.index.peek(`${FEED}/${ROOM}`) || {}).stats || { wakes: [] }).wakes.filter((x) => x.cid === 'conv-far').pop() || {}, held = r.parked('conv-far'), then = r.counts(); go = false; await r.landed('conv-far', FREE); await r.boot(); return { held, then, code: w.refused, why: w.why, card: CAPS.wakeRefusalText(w.refused), after: r.counts() }; }, { ENG, ...BUT, answer: () => !go, on: (k, cid) => { if (go) rows[cid] = null; } }); };
  const stop1 = await stopping(), STOP1 = await stopping(engineWith("(still.reading && still.away ? {", '(false ? {', 'why it is held is not asked'));
  ok(stop1.held === 1 && stop1.then === '0,1' && stop1.code === 'stopped-meanwhile' && /has stopped/.test(stop1.why) && /has stopped/.test(stop1.card) && !/being read/.test(stop1.why + stop1.card) && stop1.after === '1,1', '…or because it stops just then: its last wake was held «for its conversation has stopped», on the card and in the ledger, and it is woken once it is back', stop1);
  ok(STOP1.code === 'still-reading' && /being read/.test(STOP1.card), 'RED (not asked): the card says that a Task Group is still being read, where all of them are read', STOP1);

  // …and the same for a digest of the whole account
  const batch = (ENG) => ringing((ring) => { const rows = free2(); let go = false; return room(rows, async (r) => {
    await r.fresh([r.last[0]]); rows['conv-far'] = HALF; await ring(r); if (r.parked('conv-far') !== 1) throw new Error(`NOT FORMED: a digest is owed to the one that is being read (${r.parked('conv-far')})`);
    await r.landed('conv-far', FREE); go = true; await ring(r); const own = ((r.eng.store.index.table('accountAssignments') || {})[FEED] || {}).watchers || [], w = own.flatMap((x) => (((x.stats || {}).fan || {})['conv-far'] || {}).wakes || []).pop() || {}; return { held: r.parked('conv-far'), code: w.refused, said: r.said(/conv-far stopped while the digest was in flight .* held for its return/) };
  }, { ENG, whole: true, notify: 'digest', except: [g(CREW)], answer: () => !go, on: (k, cid) => { if (go) rows[cid] = null; } }); });
  const batch1 = await batch(), BATCH = await batch(engineWith('undefined, pk, mind)), away: awayNow(pk) };', 'undefined, pk, mind)) };', 'a digest does not ask why'));
  ok(batch1.held === 1 && batch1.code === 'stopped-meanwhile' && batch1.said === 1 && BATCH.held === 1 && BATCH.code === 'still-reading' && BATCH.said === 0, '…a digest of the whole account too, in the ledger and in the journal; RED (not asked there): «being read»', { batch1, BATCH });

  // the day of one that has stopped is over while another's read is waited for, and a look at the lines about reactions falls into that wait; `back` = it runs again for a moment just then
  const dayOver = (ENG, back = false) => { const rows = { 'conv-far': HALF, 'conv-near': HALF }; let inside = null, looks = 0; return room(rows, async (r) => {
    await r.fresh([r.last[0]]); await r.sent({ 'conv-near': r.last[1] }); if (!(await until(() => r.kept('reaction digest') === 1, 2e3)) || r.kept('wake') !== 1) throw new Error(`NOT FORMED: a wake is kept for the two, and a line for one (${r.kept('wake')}, ${r.kept('reaction digest')})`);
    await r.landed('conv-far', null); r.later(25 * 36e5); inside = r.eng; await r.look(); inside = null; if (!looks) throw new Error('NOT FORMED: another\'s read is waited for inside the look'); return { said: r.said(/what was kept for conv-far is DROPPED — not running for a day/), kept: r.kept('wake') };
  }, { ENG, except: [g(CREW)], more: { readMembership: async () => { if (inside) { looks++; if (back) rows['conv-far'] = HALF; inside.membershipChanged(); if (back) rows['conv-far'] = null; } return 1; } } }); };
  const GOES_ON = 'if (rosterRow(c) || (!heldBusy && !kept.has(c)))', ends1 = await dayOver(), ENDS1 = await dayOver(engineWith(GOES_ON, 'if (rosterRow(c) || !kept.has(c))', 'its day is forgotten inside the look'));
  ok(ends1.said === 1 && ends1.kept === 1 && ENDS1.said === 1 && ENDS1.kept === 2, '…dropped after its day, and said: it is not kept for another day by the same look; RED (its day forgotten meanwhile): kept anew, after the journal said it was dropped', { ends1, ENDS1 });
  const back1 = await dayOver(undefined, true), BACK1 = await dayOver(engineWith(GOES_ON, 'if (!heldBusy && (rosterRow(c) || !kept.has(c)))', 'nobody comes back inside the look'), true);
  ok(back1.said === 0 && BACK1.said === 1, '…and one that runs again for a moment inside that look: its day starts anew; RED (not seen): dropped, for a day it was not away', { back1, BACK1 });

  // a word that waits beside a conversation's next turn, kept while the read decides: what the strip over it says, and that it is drawn again when the read lands
  const WIRE = 'src/server/channels-wiring.js', DELIVER = 'src/server/conversation-deliver.js', AGAIN = " try { if (deliver && typeof deliver.rejudgeKept === 'function') deliver.rejudgeKept(); } catch { }";
  const strip = async ({ wire = text(WIRE), CD = src('server/conversation-deliver.js'), as = FREE, look = false } = {}) => {
    const drawn = [], mail = CD.create({ dataDir: dirOf('mail'), peerMsg: { findPeer: () => null, lookupPeer: () => null, postToPeer: async () => ({ ok: false }) }, getHosts: () => null, getConvIndex: () => null, serverSetting: () => false, activeSessions: new Map(), emitPeerCard: () => true, onStashChange: (cid) => drawn.push(cid), log() { } });
    return room(far1(), async (r) => {
      const signal = new Function('rosterPass', 'channels', 'deliver', 'roomsFollow', `return { ${cut(wire, 'rosterChanged: () => {', '}, rosterBuilds:', "what the hub does at the group store's signal").slice(0, -' rosterBuilds:'.length)} };`)({ invalidate() { } }, r.eng, mail, () => { }).rosterChanged;
      mail.stashFor('conv-far', { source: 'channel', fromName: 'Ops', text: 'a word', about: { keys: [`${FEED}/${ROOM}`], groups: [] } });
      const first = mail.stashKeptCount('conv-far'); drawn.length = 0; signal(); const still = drawn.length;
      r.rows['conv-far'] = as; if (look) mail.stashKeptCount('conv-far'); signal(); const landed = drawn.length; signal(); const again = drawn.length - landed; await r.eng.settleWakes();
      return { first, still, landed: landed > still, again, kept: mail.stashKeptCount('conv-far'), waits: mail.stashEntries('conv-far').map((e) => e.text).join() };
    }, { mail, except: [g(CREW)] }).finally(() => mail.flush());
  };
  const in1 = await strip(), out1 = await strip({ as: MEMBER }), UNTOLD = await strip({ wire: anchored(text(WIRE), AGAIN, '', 'the strip is not told') }), RESTLESS = await strip({ CD: M8.load(DELIVER, anchored(text(DELIVER), 'if (was.every((k) => sameKept(k, now))) continue;', '', 'drawn at every signal'), 'restless') });
  ok(in1.first === 1 && in1.still === 0 && in1.landed && in1.again === 0 && in1.kept === 0 && in1.waits === 'a word', 'a word kept beside the next turn while the folder is read: a signal that moves nothing draws nothing; the read lands, the word is let in and the strip is drawn again, once', in1);
  ok(out1.landed && out1.kept === 0 && out1.waits === '', '…and where the read leaves the conversation out: the word is gone, and the strip is drawn again', out1);
  ok(UNTOLD.first === 1 && !UNTOLD.landed && UNTOLD.waits === 'a word', 'RED (the strip is not told): the word waits for the next turn, and the strip still says that it cannot be judged', UNTOLD);
  ok(RESTLESS.first === 1 && RESTLESS.still === 1, 'RED (drawn at every signal): each draw is a signal of its own, so it would never end', RESTLESS);
  // a page connects just as the read landed, and is told how many wait: that look judges the queue too, and the other pages hear nothing of it
  const page1 = await strip({ look: true }), PAGE1 = await strip({ look: true, CD: M8.load(DELIVER, anchored(text(DELIVER), 'if (!keptDrawn.has(cid)) keptDrawn.set(cid, kept);', '', 'what the pages were drawn from is not kept'), 'one-page') });
  ok(page1.first === 1 && page1.still === 0 && page1.landed && page1.again === 0 && PAGE1.first === 1 && !PAGE1.landed, '…also where one page alone looked just before, once; RED (what the pages were drawn from is not kept): the others keep «cannot be judged yet»', { page1, PAGE1 });
  const SUM = 'src/stash-summary.js', linesOf = (S) => { const w = S.stashSummaryWords({ count: 0, kept: 1, items: [], reachable: false }, (s) => s, { reachable: false, kept: 1 }); return [w.head, w.held, w.noButton, w.title]; }, NAMES_A_FILE = /could not be read/;
  const said1 = linesOf(src('stash-summary.js')), SAID1 = linesOf(M8.load(SUM, anchored(text(SUM), 'whether they still reach this agent cannot be judged yet', 'a channels file could not be read', 'the strip names a file'), 'names-a-file'));
  ok(said1[1] === 'whether they still reach this agent cannot be judged yet — they are handed over once it can be' && !said1.some((l) => NAMES_A_FILE.test(l)) && SAID1.some((l) => NAMES_A_FILE.test(l)), 'the strip over it says what is so for a file and for a folder: not judged yet; RED (it names a file that could not be read): untrue of a folder', { said1, SAID1 });

  // the read says «left out»: what was owed is let go, and the journal says so
  const letGo = (ENG) => owedOne(async (r, two) => { await r.landed(two, MEMBER); return { said: r.said(/what everyone:\*>conv-(far|near) was owed is not handed over — its Task Groups are read, and it is not notified here/), owed: r.owed() }; }, { ENG });
  const goes = await letGo(), GOES = await letGo(engineWith('if (!look.stands(o.pk)) log.warn(', 'if (false) log.warn(', 'let go in silence'));
  ok(goes.said === 1 && goes.owed === '' && GOES.said === 0, 'the folder is read and the conversation is left out: what it was owed is not handed over, and the journal says it once; RED: in silence', { goes, GOES });

  // the hub stops while a wake is on its way, and the next one's folder begins to be read
  const ending = (ENG) => { const rows = free2(); let two = null; return room(rows, async (r) => { await r.fresh([r.last[0]]); if (!two) throw new Error('NOT FORMED: one of the two is woken first'); return { parked: r.parked(two) }; }, { ENG, ...BUT, on: (k, cid, eng) => { if (k === 1) { two = both.find((c) => c !== cid); rows[two] = HALF; eng.stop(); } } }); };
  const halt = await ending(), HALT = await ending(engineWith('if (en && !item && heldBack(en, eff, pk, mind)) {', 'if (en && !item && !stopped && heldBack(en, eff, pk, mind)) {', 'a stop is not asked about'));
  ok(halt.parked === 1 && HALT.parked === 0, 'the hub stops just then: the message waits as a row for the next start; RED: gone', { halt, HALT });

  // the person picks a conversation to be woken, whose way in is an archived group still being read
  const pick = async (ENG, shut) => room(far1(), async (r) => { const s = await r.eng.setGrain(FEED, { kind: 'conversation', convId: ROOM }, { access: [{ principal: g(CREW), authority: 'draft' }], watchers: [{ principal: { kind: 'agent', id: 'conv-far', name: 'far' }, notify: 'wake' }] }); return s.ok ? 'saved' : `${s.code} ${s.why || ''}`.trim(); }, { ENG, watchers: false, more: { groupsNow: (ids) => ({ ids: ids.map((id) => (shut ? GM.markOut(id) : id)), inherited: [] }) } });
  const chosen1 = [await pick(undefined, false), await pick(undefined, true)], CHOSEN = await pick(familyWith('cur.except, lives: readsHere.lives', 'cur.except, lives: null', 'the save does not ask whether it lives'), true);
  ok(chosen1.join() === 'watcher-needs-access groups-reading,watcher-needs-access' && CHOSEN === 'watcher-needs-access groups-reading', 'a conversation picked to be woken through a group that is still being read: «not known yet» for a living group, «no access» for an archived one; RED (not asked): «save it again later», which will never do', { chosen1, CHOSEN });

  // a decision on a draft, while it is not known whether its writer still has the room
  const me8 = { kind: 'agent', id: 'conv-far', name: 'far', groups: [], inheritedGroups: [], msgLevelFor: () => 'none' }, drafted = async (r) => { const p = await r.eng.propose(me8, FEED, ROOM, { text: 'a draft', why: 'x' }); if (!p.ok) throw new Error(`NOT FORMED: a draft waits for the person: ${JSON.stringify(p).slice(0, 200)}`); return p.proposal.id; };
  const refuse = async (r, id, deliver) => { const no = await r.eng.reject(id, { by: 'user', reason: 'not this week', deliver }); if (!no || !no.ok) throw new Error(`NOT FORMED: the person says no: ${JSON.stringify(no).slice(0, 200)}`); await r.eng.settleWakes(); };
  const draftOf = (ENG) => room(free2(), async (r) => {
    const me = me8, id = await drafted(r); r.rows['conv-far'] = HALF; await refuse(r, id, 'wake-now');
    const now8 = { ...me, groups: HALF.groups }, views = [r.eng.statusFor(now8, id).proposal, r.eng.proposalsListFor(now8, { all: true }).proposals[0]].map((v) => (!v || v.title || v.summary || v.text ? 'whole' : v.accessRemoved ? 'no longer' : v.accessUnread && /still being read/.test(v.note) ? 'not known yet' : 'silent')).join();
    const fate = src('channel-policy.js').receiptFateOf(r.eng.store.outbox.snapshot().proposals[id]) || {}, early = await r.eng.collectReceipt(me, id), told = r.words.join(' ¶ ');
    await r.landed('conv-far', FREE); const late = await r.eng.collectReceipt(me, id); return { views, woken: r.counts(), whole: /not this week/.test(told), untrue: /no longer ha/.test(told), fate: `${fate.kind} ${fate.wakeRefused}`, card: src('channel-policy.js').receiptFateText(fate, { refusalText: (c) => CAPS.wakeRefusalText(c) }), early: early.pending === true && !early.receiptText, late: late.pending !== true && /not this week/.test(late.receiptText || '') };
  }, { ENG, watchers: false, except: [g(CREW)] });
  const draft1 = await draftOf(), AGAIN8 = 'if (!waits && receiptWaits(cur)) {', DRAFT = await draftOf(M8.load(ENGINE, anchored(anchored(engineSource(REPO), 'let waits = receiptWaits(cur);', 'let waits = false;', 'a receipt does not wait'), AGAIN8, 'if (false) {', 'nor when asked again'), 'no-receipt-waits'));
  ok(draft1.woken === '0,0' && draft1.whole && !draft1.untrue && draft1.fate === 'waiting receipt-still-reading' && /not woken for this later/.test(draft1.card) && !/judged again/.test(draft1.card) && draft1.early && draft1.late, 'a draft is refused while its writer\'s folder is being read: the whole receipt waits beside its next turn, nobody is woken, its card says why and that it is not woken for it later (a wake on a message is judged again; this one is not), and the writer that asks hears «pending» until the folder is read', draft1);
  ok(DRAFT.woken === '1,0' && !DRAFT.whole && DRAFT.untrue, 'RED (a receipt does not wait, as it was): it is woken, and billed, to read that it «no longer has access»', DRAFT);
  const VIEWS = await draftOf(familyWith('const unread = receiptWaits(p);', 'const unread = false;', 'its own drafts are not asked about'));
  ok(draft1.views === 'not known yet,not known yet' && VIEWS.views === 'no longer,no longer', '…and its list of its own drafts, or one of them, says that its access is not known yet, and shows nothing of the room; RED (not asked): «you no longer have access»', { views: draft1.views, VIEWS: VIEWS.views });
  // …and where that read begins just as the wake is written down, or as the writer takes the receipt
  const justThen = (deliver, ENG, fails = false) => room(free2(), async (r) => {
    const id = await drafted(r), box = r.eng.store.outbox, write = box.update.bind(box), mine = () => box.snapshot().proposals[id] || {}, taking = deliver === 'wake-now' ? () => mine().receiptWake && mine().receiptWake.reserved : () => mine().receiptDelivery && mine().receiptDelivery.collected; let begun = false;
    box.update = async (...a) => { const out = await write(...a); if (!begun && taking()) { begun = true; r.rows['conv-far'] = HALF; if (fails) throw new Error('no space left on the disk'); } return out; };
    await refuse(r, id, deliver); const got = deliver === 'wake-now' ? r.words.join(' ¶ ') : String((await r.eng.collectReceipt(me8, id)).receiptText || ''); if (!begun) throw new Error('NOT FORMED: the read begins while that is being written');
    return { woken: r.counts(), whole: /not this week/.test(got), untrue: /no longer ha/.test(got), row: !!mine().receiptWake };
  }, { ENG, watchers: false, except: [g(CREW)], answer: () => deliver === 'wake-now' });
  const wake8 = await justThen('wake-now'), WAKE8 = await justThen('wake-now', familyWith(AGAIN8, 'if (false) {', 'asked once'));
  ok(wake8.woken === '0,0' && wake8.whole && !wake8.untrue && !wake8.row && WAKE8.woken === '1,0' && WAKE8.untrue, 'the read begins just as the writer\'s wake is written down: nobody is woken, the whole receipt waits, and the wake is not used up; RED (asked once): woken, and billed, for «no longer has access»', { wake8, WAKE8 });
  const full8 = await justThen('wake-now', undefined, true), FULL8 = await justThen('wake-now', familyWith(AGAIN8, 'if (wake && receiptWaits(cur)) {', 'asked only where it is written'), true);
  ok(full8.woken === '0,0' && full8.whole && !full8.untrue && !full8.row && FULL8.untrue && !FULL8.whole, '…and where that could not be written down: the whole receipt waits all the same; RED (asked only where it was written): «no longer has access», for good', { full8, FULL8 });
  const take8 = await justThen('next-turn'), TAKE8 = await justThen('next-turn', familyWith('receiptText: receiptWaits(fresh) ? told : renderReceiptText(', 'receiptText: renderReceiptText(', 'the words are made after the wait'));
  ok(take8.whole && !take8.untrue && TAKE8.untrue && !TAKE8.whole, '…or as the writer takes the receipt: it gets the words; RED (made after the wait): «no longer has access», for good', { take8, TAKE8 });
  // …or between the answer to a message that is sent at once, the receipt's words in it, and the command's «read it»
  const atOnce = (ENG) => ringing((ring) => room(free2(), async (r) => {
    const pol = await r.eng.setPolicy(FEED, ROOM, 'direct'), first = await r.eng.propose({ kind: 'user' }, FEED, ROOM, { text: 'the person writes here' }), may = await r.eng.setGrain(FEED, { kind: 'conversation', convId: ROOM }, { access: [{ principal: everyone, authority: 'send' }], except: [g(CREW)] });
    const p = await r.eng.propose(me8, FEED, ROOM, { text: 'sent at once' }, { collect: true }); if (!pol.ok || !first.ok || !may.ok || !p.ok || !/SENT/.test(p.receiptText || '') || r.words.length) throw new Error(`NOT FORMED: a message is sent at once, its receipt in the answer (${JSON.stringify([pol.ok, first.ok, may.ok, p]).slice(0, 400)})`);
    r.rows['conv-far'] = HALF; const cr = await r.eng.collectReceipt(me8, p.proposal.id); await ring(r); return { taken: cr.collected === true && !cr.pending, says: String(cr.receiptText || cr.note || ''), again: r.words.length };
  }, { ENG, watchers: false, except: [g(CREW)], more: { serverSetting: (k) => (k === 'channels.guardOffHours' ? false : undefined) } }));
  const once8 = await atOnce(), ONCE8 = await atOnce(familyWith('const had = receiptHanded.has(String(id));', 'const had = false;', 'what was told is forgotten'));
  ok(once8.taken && once8.says === '' && once8.again === 0 && !ONCE8.taken && ONCE8.again === 1, '…or between the answer that held the receipt and the command\'s «read it»: it is taken, and not told again; RED (forgotten): the same receipt comes a second time', { once8, ONCE8 });
  ok(/still being read/.test(ONCE8.says) && !/no longer ha/.test(ONCE8.says), '…a receipt that waits for that read is «pending», and the answer says why', ONCE8.says);
});

report();
