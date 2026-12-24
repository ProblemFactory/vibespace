#!/usr/bin/env node
// test-task-group-reading-kept — WHO WAITS FOR WHOSE READ, AND WHAT IS OWED WHEN IT LANDS (row B-96a4, third piece; 主开发 r16057; lane bl-fleet). A row
// that leaves a Task Group out cannot say of a conversation whose folder is still being read whether it is of that group: what the row holds back (a
// wake, which is billed; the note that a message was recalled; the line about reactions; that a rule could not be judged) is kept, and judged again when
// that conversation's own read lands. Each waits for its own read alone, and nothing waits where no row leaves the group out; a wake that came to nobody
// meanwhile, or whose read began after the match, is owed and handed over by the hub itself, once; what is older than a day is asked about, never billed.
// test-task-group-archived-doors ⑧ holds the same over the real group store and roster; what becomes of the kept ones meanwhile: test-task-group-reading-told.
// FAST, in-process: the channels' real engine, a room of two conversations (scripts/lib/reading-wakes-world.mjs). No port, no program, no vendor.
// Run: node scripts/test-task-group-reading-kept.mjs
import './scratch.mjs';
import { anchored } from './scratch.mjs';
import { engineSource } from './channels-engine-src.mjs';
import { checker } from './lib/check.mjs';
import { readingWorld, sectionOf, FEED, ROOM, OTHER, g, everyone, REPO } from './lib/reading-wakes-world.mjs';

const { ok, report } = checker({ whole: true });
const { src, text, GM, M8, ENGINE, CREW, CREWS, HALF, FREE, MEMBER, both, DIGEST, NOTE, BUT, onFar, far1, free2, until, engineWith, room, ringing } = readingWorld({ name: 'reading-kept', ok });

await sectionOf(ok)('who waits for whose read', async () => {
  // each on its own: the read of one conversation's folder lands, the other's never does
  const apart = (ENG) => room({ 'conv-far': HALF, 'conv-near': HALF }, async (r) => { await r.fresh([r.last[0]]); await r.fresh([r.last[1]]); const then = r.counts(), said = r.kept('wake'); await r.landed('conv-far', FREE); const one = r.counts(); await r.landed('conv-near', FREE); return { then, said, one, two: r.counts() }; }, { ENG, ...BUT });
  const each = await apart(), ONE_FOR_ALL = await apart(engineWith('const pks = [...e0.pks].filter((pk) => !stays(look, pk, t));', 'const pks = [...e0.pks].some((pk) => stays(look, pk, t)) ? [] : [...e0.pks];', 'one holds back all')), LOUD = await apart(engineWith("first = who.filter((c) => !h.said.has(`${kind} ${c}`));", 'first = who;', 'said at every message'));
  ok(each.then === '0,0' && each.one === '1,0' && each.two === '1,1', 'two conversations are still being read and one of them never ends: the other\'s wake reaches it when its own read lands', each);
  ok(ONE_FOR_ALL.then === '0,0' && ONE_FOR_ALL.one === '0,0', 'RED (one holds back all, as it was): a folder that never answers keeps the other\'s wake too', ONE_FOR_ALL);
  ok(each.said === 1 && LOUD.said === 2, '«kept» is said once while the same conversations are being read, whatever comes meanwhile; RED: at every message', { said: each.said, LOUD: LOUD.said });

  // …and so is the line about reactions on what an agent sent
  const HIDDEN = { except: [g(CREW)], watchers: false }, liked = (ENG, ms = 2e3) => room({ 'conv-far': HALF, 'conv-near': HALF }, async (r) => {
    await r.sent({ 'conv-far': r.last[0], 'conv-near': r.last[1] }); if (!(await until(() => r.who('reaction digest') === both.join(), 2e3))) throw new Error('NOT FORMED: the line about the reactions is kept for each of the two');
    const then = r.given(DIGEST); await r.landed('conv-far', FREE); await until(() => r.given(DIGEST) !== '0,0', ms); return { then, one: r.given(DIGEST) };
  }, { ENG, ...HIDDEN });
  const likes = await liked(), LIKES = await liked(engineWith("if (!due.length) continue;   // still being read: kept (the digest's flush itself reads first)", 'if (due.length < h.vids.size) continue;', 'one line holds back all'), 400);
  ok(likes.then === '0,0' && likes.one === '1,0' && LIKES.one === '0,0', '…the line about reactions reaches the one whose read landed; RED: one that never ends keeps both', { likes, LIKES });

  // …and so is the once-a-day line that a rule could not be judged, for a conversation whose folder begins to be read meanwhile
  const RULES = 'Channels · judged rules', unjudged = (ENG) => room(free2(), async (r) => {
    const f = await r.eng.setFilter(FEED, ROOM, { rules: [{ kind: 'decision', condition: 'someone asks for help' }] }), s = f.ok ? await r.eng.setGrain(FEED, { kind: 'conversation', convId: ROOM }, { access: [{ principal: everyone, authority: 'draft' }], watchers: [{ principal: everyone, notify: 'wake', mode: 'filtered', filterId: f.filter.id }], ...BUT }) : f;
    if (!s.ok) throw new Error(`NOT FORMED: a rule that has to be judged (${JSON.stringify(s).slice(0, 300)})`);
    const push = r.lines.push; r.lines.push = (...l) => { if (l.some((x) => /decision rule .* not judged/.test(x))) r.rows['conv-far'] = HALF; return push.apply(r.lines, l); };
    await r.fresh([r.last[0]]); if (r.rows['conv-far'] !== HALF) throw new Error('NOT FORMED: the folder begins to be read while the rule is asked'); return { said: r.given(RULES), woken: r.counts() };
  }, { ENG, ...BUT });
  const quiet = await unjudged(), TOLD = await unjudged(engineWith('if (still.reading) continue;', 'if (false) continue;', 'told while it is being read'));
  ok(quiet.said === '0,1' && TOLD.said === '1,1' && quiet.woken === '0,0', '…and the line that a rule could not be judged is told to the other one alone; RED: to one that may be left out here too', { quiet, TOLD });

  // nobody is left out by a folder that is being read where no row leaves its group out: nothing waits for that read
  const calm = (ENG) => room({ 'conv-far': HALF, 'conv-near': FREE }, async (r) => { await r.fresh([r.last[0]]); const woken = r.counts(); await r.recall(r.last[0]); const note = r.given(NOTE); await r.sent({ 'conv-far': r.last[1] }); await until(() => r.given(DIGEST) !== '0,0' || r.kept('reaction digest') > 0, 2e3); return { woken, note, line: r.given(DIGEST), kept: r.kept('recall note') + r.kept('reaction digest') }; }, { ENG });
  const at_once = await calm(), WAITS = await calm(engineWith('    if (untold(x)) return true;\n    const ends = endsOf(x);\n', '    return true;\n    const ends = endsOf(x);\n', 'every read is waited for'));
  ok(at_once.woken === '1,1' && at_once.note === '1,1' && at_once.line === '1,0' && at_once.kept === 0, 'no row leaves out the group being read: the wake, the note that a message was recalled and the line about reactions come at once', at_once);
  ok(WAITS.note === '0,1' && WAITS.line === '0,0' && WAITS.kept === 2, 'RED (every read is waited for): the note and the line are held back for nothing', WAITS);

  // a room that wakes the crew, whose one member's folder is still being read: the message waits as a row of the crew's, and is owed when the read lands
  const crewed = (ENG) => room({ 'conv-far': HALF, 'conv-near': FREE }, async (r) => { await r.fresh([r.last[0]]); const then = r.counts(), early = r.owed(); await r.landed('conv-far', MEMBER); const owed = r.owed(); if (owed) { await r.eng.flushPending(FEED, ROOM, { kind: 'boot', pk: CREWS }); await r.eng.settleWakes(); } return { then, early, owed, after: r.counts() }; }, { ENG, to: g(CREW) });
  const due = await crewed(), FORGOT = await crewed(engineWith('      holdFlush(`${rec.id}/${convId}`, pk);\n      log.log(', '      log.log(', 'a wake that came to nobody is not owed'));
  ok(due.then === '0,0' && due.early === '' && due.owed === `boot ${CREWS}` && due.after === '1,0', '«wake the crew», its one member still being read: the message waits, and the hub hands it over by itself once the read lands', due);
  ok(FORGOT.then === '0,0' && FORGOT.owed === '' && FORGOT.after === '0,0', 'RED (not owed): it waits for the next message to that room', FORGOT);

  // the read begins between the match and the wake (the first one's turn is being started): the second is kept, not dropped
  const between = async (ENG) => { const rows = { 'conv-far': FREE, 'conv-near': FREE }; let other = null; return room(rows, async (r) => { await r.fresh([r.last[0]]); const then = r.counts(); if (!other) throw new Error('NOT FORMED: one of the two is woken first'); await r.landed(other, FREE); const owed = r.owed(); if (owed) { await r.eng.flushPending(FEED, ROOM, { kind: 'boot', pk: `everyone:*>${other}` }); await r.eng.settleWakes(); } return { then, owed: owed === `boot everyone:*>${other}`, after: r.counts() }; }, { ENG, ...BUT, on: (k, cid) => { if (k === 1) { other = both.find((c) => c !== cid); rows[other] = HALF; } } }); };
  const late = await between(), DROPPED = await between(engineWith('if (en && !item && heldBack(en, eff, pk, mind)) {', 'if (false) {', 'the second is dropped'));
  ok(/^(1,0|0,1)$/.test(late.then) && late.owed && late.after === '1,1', 'a read that begins after the message was matched: the wake is kept and owed too', late);
  ok(/^(1,0|0,1)$/.test(DROPPED.then) && !DROPPED.owed && DROPPED.after === DROPPED.then, 'RED (dropped): the second never hears of the message', DROPPED);

  // the read begins LATER still: the wake is with the conversation's program, which starts no turn; or the words are being laid beside the next turns
  const REMOVED = () => engineWith('targetGone: false, reading: heldBack(en, eff, pk, mind), away', 'targetGone: false, reading: false, away', 'being read is taken for removed');
  const refused = (ENG) => { const rows = free2(); let one = null; return room(rows, async (r) => { await r.fresh([r.last[0]]); if (!one) throw new Error('NOT FORMED: a wake is on its way'); const then = [r.parked(one), r.stashes()]; await r.landed(one, FREE); const owed = r.owed() === `boot ${onFar(one)}`; await r.boot(); return { then, owed, after: r.counts() }; }, { ENG, ...BUT, answer: (k) => k > 1, on: (k, cid) => { if (k === 1) { one = cid; rows[cid] = HALF; } } }); };
  const mid = await refused(), GONE_MID = await refused(REMOVED());
  ok(mid.then.join('|') === '1|0,0' && mid.owed && mid.after === '1,1', 'a read that begins while the wake is on its way, and no turn starts: the message is kept, laid beside no next turn, and handed over once the folder is read', mid);
  ok(GONE_MID.then.join('|') === '0|0,0' && !GONE_MID.owed && /^(1,0|0,1)$/.test(GONE_MID.after), 'RED (taken for a notification that was removed, as it was): the message is lost', GONE_MID);
  const beside = (ENG) => { const rows = free2(); let two = null; return room(rows, async (r) => { await r.fresh([r.last[0]]); if (!two) throw new Error('NOT FORMED: the words are laid beside the first one\'s next turn'); const then = r.stashes(); await r.landed(two, FREE); await r.boot(); return { then, after: r.stashes(), woken: r.counts() }; }, { ENG, ...BUT, delivery: 'next-turn', onStash: (k, cid) => { if (k === 1) { two = both.find((c) => c !== cid); rows[two] = HALF; } } }); };
  const next = await beside(), NEXT = await beside(REMOVED());
  ok(/^(1,0|0,1)$/.test(next.then) && next.after === '1,1' && next.woken === '0,0', '…the same for one that is told at its next turn: kept, and laid beside it once the folder is read; nobody is woken for it', next);
  ok(NEXT.after === NEXT.then, 'RED (taken for removed): it never hears of the message', NEXT);

  // one question when a thing is kept and when it is let go: a read no row names holds back nothing
  const ELSE = 'T-261222-else', TWO = { groups: [GM.markReading(CREW), GM.markReading(ELSE)], inherited: [], groupsReading: true }, STILL = { ...TWO, groups: [GM.markReading(ELSE)] };
  const beyond = (ENG) => room({ 'conv-far': TWO, 'conv-near': FREE }, async (r) => { await r.fresh([r.last[0]]); const then = r.counts(); await r.landed('conv-far', STILL); return { then, after: r.counts() }; }, { ENG, ...BUT });
  const mine1 = await beyond(), ANY = await beyond(engineWith('=> look.waits(pk) || (look.away(pk)', '=> unreadNow([cidOfPk(pk)]) || (look.away(pk)', 'any read holds it back'));
  ok(mine1.then === '0,1' && mine1.after === '1,1', 'the folder of the group that is left out is read, that of a group no row names never answers: the wake comes', mine1);
  ok(ANY.then === '0,1' && ANY.after === '0,1', 'RED (any read of its groups holds it back): it waits for a folder that decides nothing', ANY);

  // the groups above could not be read: nothing is known of what is left out there
  const ABOVE = { groups: ['T-261222-own'], inherited: null }, over = (ENG) => room({ 'conv-far': ABOVE, 'conv-near': FREE }, async (r) => { await r.fresh([r.last[0]]); const then = r.counts(); await r.landed('conv-far', { ...ABOVE, inherited: [] }); return { then, after: r.counts() }; }, { ENG, ...BUT });
  const lineage = await over(), NO_LINE = await over(engineWith('!!x.groupsReading || x.inherited === null)', '!!x.groupsReading)', 'the groups above are not asked about'));
  ok(lineage.then === '0,1' && lineage.after === '1,1' && NO_LINE.after === '0,1', 'the groups above its own could not be read: its wake is kept, and comes once they are; RED (not counted as unread): lost', { lineage, NO_LINE });

  // the conversation is started anew while its wake is kept
  const restarted = (ENG) => room(far1(), async (r) => { await r.fresh([r.last[0]]); await r.landed('conv-far', null); const away = r.counts(); await r.landed('conv-far', HALF); await r.landed('conv-far', FREE); return { away, after: r.counts() }; }, { ENG, ...BUT });
  const back = await restarted(), LEFT = await restarted(engineWith(' || (look.away(pk) && look.there(pk) && !look.stands(pk) && !goneLong(cidOfPk(pk), t));', ';', 'one that is not running counts as read'));
  ok(back.away === '0,1' && back.after === '1,1' && LEFT.after === '0,1', 'the conversation is not running for a moment: its wake is still there when it is back and read; RED (not running counts as read): lost without a word', { back, LEFT });
  const gone = await room(far1(), async (r) => { await r.fresh([r.last[0]]); await r.landed('conv-far', null); r.later(25 * 36e5); await r.look(); const said = r.lines.filter((l) => /what was kept for conv-far is DROPPED — not running for a day/.test(l)).length; await r.landed('conv-far', FREE); return { said, after: r.counts() }; }, BUT);
  ok(gone.said === 1 && gone.after === '0,1', '…not running for a day: what was kept for it goes, and that is said', gone);

  // a storage that was away for days: no turn starts by itself for what is older than a day; the person is asked, as after a restart
  const aged = (ENG) => room(far1(), async (r) => { await r.fresh([r.last[0]]); r.later(25 * 36e5); await r.landed('conv-far', FREE); await until(() => r.cards() > 0, ENG ? 100 : 2e3); return { after: r.counts(), cards: r.cards() }; }, { ENG, ...BUT });
  const old = await aged(), AGED = await aged(engineWith("if (origin === 'unread' && hits.every(", 'if (false && hits.every(', 'no age is asked'));
  ok(old.after === '0,1' && old.cards === 1, 'the read lands after more than a day: the conversation is not woken by itself, the person is asked whether to deliver', old);
  ok(AGED.after === '1,1' && AGED.cards === 0, 'RED (no age asked, as it was): it is woken, and billed, for an old message', AGED);

  // one digest of the whole account: the room that leaves the group out is owed, whatever the digest carries of the others
  const digest = (ENG) => ringing((ring) => { const rows = free2(); return room(rows, async (r) => {
    await r.fresh([r.last[0]]); await r.fresh(r.other, OTHER); rows['conv-far'] = HALF; await ring(r); const then = r.counts(); if (r.parked('conv-far') !== 1) throw new Error(`NOT FORMED: the digest leaves the room out that leaves the group out (${r.parked('conv-far')}, ${then})`);
    await r.landed('conv-far', FREE); const owed = r.owed(); await ring(r); return { then, owed: owed.includes(`boot ${onFar('conv-far')}`), after: r.counts() };
  }, { ENG, whole: true, notify: 'digest', except: [g(CREW)] }); });
  const part = await digest(), PART = await digest(engineWith('        if (!item) oweAt(en);\n', '', 'what a digest leaves out is forgotten'));
  ok(part.then === '1,1' && part.owed && part.after === '2,1', 'a digest of the account carries one room, the other leaves out a group that is being read: that one is handed over once the folder is read', part);
  ok(PART.then === '1,1' && !PART.owed && PART.after === '1,1', 'RED (forgotten): it waits for the next message', PART);

  // the group being read is the one that has the room: what is refused now may be let in
  const only = (ENG) => room({ 'conv-far': MEMBER, 'conv-near': FREE }, async (r) => { await r.fresh([r.last[0]]); const then = r.counts(); r.rows['conv-far'] = HALF; await r.recall(r.last[0]); const note = r.given(NOTE), kept = r.kept('recall note'); await r.landed('conv-far', MEMBER); return { then, note, kept, after: r.given(NOTE) }; }, { ENG, to: g(CREW) });
  const theirs1 = await only(), NONE_GIVEN = await only(engineWith('gives: (id) => CG.groupsGiven().has(id) && livesNow(id)', 'gives: () => false', 'only what is left out is asked'));
  ok(theirs1.then === '1,0' && theirs1.note === '0,0' && theirs1.kept === 1 && theirs1.after === '1,0', 'the room is given to the group being read: the note that a message was recalled is kept, and reaches its member', theirs1);
  ok(NONE_GIVEN.kept === 0 && NONE_GIVEN.after === '0,0', 'RED (only what a row leaves out is asked): it never hears that the message was recalled', NONE_GIVEN);

  // the hub starts while the folder is being read, with messages left waiting by the run before
  const started = async (ENG) => { const kept = await room(free2(), async (r) => { await r.fresh([r.last[0]]); return { dir: r.dir, grants: r.grants, parked: r.parked('conv-far') }; }, { ...BUT, notify: 'digest' }); if (kept.parked !== 1) throw new Error(`NOT FORMED: a message waits when the hub stops (${kept.parked})`); return room(far1(), async (r) => { const then = r.owed(); await r.landed('conv-far', FREE); return { then: then.includes(onFar('conv-far')), after: r.owed().includes(onFar('conv-far')) }; }, { ENG, again: kept }); };
  const start = await started(), START = await started(engineWith('if (ask.length && (mind || unreadNow())) asks.push([k, ask, stood]);', '', 'the start does not look'));
  ok(!start.then && start.after && !START.after, 'the hub starts while the folder is being read: what waited since the run before is handed over once it is read; RED (the start does not look): it waits for the next message', { start, START });

  // the account is switched off while the wake is kept
  const off = (ENG) => room(far1(), async (r) => { await r.fresh([r.last[0]]); await r.eng.setEnabled(FEED, false); await r.landed('conv-far', FREE); await r.look(); const then = r.counts(); await r.eng.setEnabled(FEED, true); await r.look(); return { then, after: r.counts() }; }, { ENG, ...BUT });
  const dark = await off(), LIT = await off(engineWith('        if (rec.enabled === false) continue;\n        const due = takeRead(', '        const due = takeRead(', 'an account that is off wakes'));
  ok(dark.then === '0,1' && dark.after === '1,1' && LIT.then === '1,1', 'the account is switched off meanwhile: nobody is woken for it, and what was kept comes when it is on again; RED: woken, and billed, for an account that is off', { dark, LIT });

  // …and no timer goes on for it meanwhile: the switching on asks at once
  const asleep = (ENG) => ringing((ring) => room(far1(), async (r) => { const none = ring.looks(); await r.fresh([r.last[0]]); const on = ring.looks() - none; await r.eng.setEnabled(FEED, false); await ring.look(r); const off = ring.looks() - none; r.rows['conv-far'] = FREE; await r.eng.setEnabled(FEED, true); await r.eng.settleWakes(); return { on, off, after: r.counts(), left: ring.looks() - none }; }, { ENG, ...BUT }));
  const sleeps = await asleep(), AWAKE = await asleep(engineWith('if (heldOfOn()) armHeldLook(); else if (heldTimer)', 'if (heldUnread.size || heldFlush.size) armHeldLook(); else if (heldTimer)', 'the look goes on for an account that is off')), DEAF = await asleep(M8.load(ENGINE, anchored(engineSource(REPO), 'if (enabled) heldLookNow();', '', 'the switching on asks nobody'), 'switched-on-in-silence'));
  ok(sleeps.on === 1 && sleeps.off === 0 && sleeps.after === '1,1' && sleeps.left === 0, '…the look that comes every 30 s ends while all that is kept is of an account that is off; it is switched on, and what was kept comes at once, no signal needed', sleeps);
  ok(AWAKE.off === 1 && DEAF.off === 0 && DEAF.after === '0,1', 'RED: the look goes on all the while; RED (the switching on asks nobody): what was kept waits for a signal that may never come', { AWAKE, DEAF });
  // …at each place of the accounts' file that switches one on, or takes one away: in the same step of memory, never after the write of it (its text is read: a door in another file, or one written otherwise, is not seen here)
  const AUTH = text('src/server/channels-auth.js'), doors = (t) => [...t.matchAll(/^.*(?:rec\.enabled = (?:true|!!enabled);|a\.adapters\.splice\(i, 1\);).*$/gm)].map((m) => ({ line: m[0].trim().slice(0, 90), asks: /(?:rec\.enabled = (?:true|!!enabled);|a\.adapters\.splice\(i, 1\);)(?: if \(enabled\))? heldLookNow\(\);/.test(m[0]) }));
  const asked3 = doors(AUTH), FEWER = doors(anchored(AUTH, 'rec.enabled = true; heldLookNow(); });', 'rec.enabled = true; });', 'the sign-in that switches one on asks nobody')), AFTER = doors(anchored(AUTH, 'a.adapters.splice(i, 1); heldLookNow(); } }); }', 'a.adapters.splice(i, 1); } }); heldLookNow(); }', 'the removal asks once its write has landed'));
  ok(asked3.length === 3 && asked3.every((d) => d.asks) && FEWER.filter((d) => !d.asks).length === 1 && AFTER.filter((d) => !d.asks).length === 1, 'the switch, a new sign-in of an account that is off, and its removal: each asks for what was kept at once; RED: the sign-in does not; RED: the removal asks once its write has landed, so never where that is refused', { asked3, FEWER, AFTER });
  // …and what is owed never stands with no look armed, however the one look that the switching on asks for goes: it throws; it does nothing, a file of the channels being held; the answer to the switch's own write is long in coming, and is a refusal
  const BROKEN = 'the look ends here', once = (on, name, inside, seen) => { const real = on[name]; on[name] = (...a) => { if (!seen.n && new RegExp(`\\b${inside}\\b`).test(new Error().stack)) { seen.n++; throw new Error(BROKEN); } return real(...a); }; return () => { on[name] = real; }; };
  const switched = (how, ENG) => ringing((ring) => room(far1(), async (r) => {
    const none = ring.looks(), st = r.eng.store, seen = { n: 0 }; await r.fresh([r.last[0]]); await r.eng.setEnabled(FEED, false); await ring.look(r);
    if (ring.looks() !== none) throw new Error('NOT FORMED: no look stands while the account is off');
    r.rows['conv-far'] = FREE; let undo, told = 'saved';
    if (how === 'throws') undo = once(st.index, 'peek', 'heldPass', seen);
    if (how === 'held') { const real = st.wallHeld; st.wallHeld = (n) => (n === 'heldPass' ? !!++seen.n : real(n)); undo = () => { st.wallHeld = real; }; }
    let write = () => { }; const waits = new Promise((go) => { write = go; });
    if (how === 'disk') { const real = st.adapters.update; st.adapters.update = async (f, o) => { const x = await real(f, o); if (seen.n || (o && o.paced)) return x; seen.n++; await waits; throw Object.assign(new Error('adapters.json not written (ENOSPC)'), { code: 'ENOSPC' }); }; undo = () => { st.adapters.update = real; }; }
    const pressed = r.eng.setEnabled(FEED, true).catch((e) => { told = e.code || String(e); }); if (how === 'disk') await until(() => seen.n, 2e3); else await pressed;
    await r.eng.settleWakes(); const early = r.counts(); write(); await pressed; await r.eng.settleWakes(); undo();
    if (!seen.n || r.eng.adapterRecords().adapters.find((x) => x.id === FEED).enabled !== true) throw new Error(`NOT FORMED: the account is on, and that look or that write went wrong (${how}, ${seen.n})`);
    const looks = ring.looks() - none, then = r.counts(); await ring.look(r); return { told, early, looks, then, after: r.counts() };
  }, { ENG, ...BUT }));
  const ARM = 'if (heldOfOn()) armHeldLook(); if (heldUnread.size', LAST = '      if (heldOfOn()) armHeldLook(); else if (heldTimer) { clearInterval(heldTimer); heldTimer = null; }\n    }\n    clearOverSaid(); tidyAway();\n', AT_END = '    }\n    clearOverSaid(); tidyAway();\n    if (heldOfOn()) armHeldLook(); else if (heldTimer) { clearInterval(heldTimer); heldTimer = null; }\n';
  const ends = engineWith(ARM, 'if (heldUnread.size', 'armed at the end of a look alone'), NEVER = M8.load(ENGINE, anchored(anchored(text(ENGINE), ARM, 'if (heldUnread.size', 'armed at the end of a look alone'), LAST, AT_END, 'a look that throws arms none'), 'a-look-that-throws-arms-none');
  const thrown = await switched('throws'), thrown1 = await switched('throws', ends), THROWN = await switched('throws', NEVER), stands = (x) => x.looks === 1 && x.then === '0,1' && x.after === '1,1', lost = (x) => x.looks === 0 && x.then === '0,1' && x.after === '0,1';
  ok(stands(thrown) && stands(thrown1) && lost(THROWN), 'the account is switched on, and the one look at what was kept throws: a look stands all the same, and hands it over; RED (armed after a look that ends well alone): what is owed stands with no look', { thrown, thrown1, THROWN });
  const walled = await switched('held'), WALLED = await switched('held', ends);
  ok(stands(walled) && lost(WALLED), '…the same where the look does nothing, a file of the channels being held then; RED (armed at the end of a look alone): no look stands', { walled, WALLED });
  const refused1 = await switched('disk'), REFUSED1 = await switched('disk', M8.load(ENGINE, anchored(engineSource(REPO), 'rec.enabled = !!enabled; if (enabled) heldLookNow(); });', 'rec.enabled = !!enabled; });\n    if (enabled) heldLookNow();', 'the look waits for the write'), 'the-look-waits-for-the-write'));
  ok(refused1.told === 'ENOSPC' && refused1.early === '1,1' && refused1.after === '1,1' && REFUSED1.told === 'ENOSPC' && REFUSED1.early === '0,1' && lost(REFUSED1), 'the answer to the switch\'s write is long in coming, and is a refusal: what was kept is handed over as soon as the account is on in memory, and the person is told of the refusal; RED (the look waits for the write): it waits, and no look stands', { refused1, REFUSED1 });
  // …and that look alone, with no signal of the store, hands over what a read let through
  const alone = (ENG) => ringing((ring) => room(far1(), async (r) => { await r.fresh([r.last[0]]); r.rows['conv-far'] = FREE; await r.eng.settleWakes(); const then = r.counts(); await ring.look(r); return { then, after: r.counts() }; }, { ENG, ...BUT }));
  const looked = await alone(), BLINK = await alone(engineWith('heldTimer = setInterval(() => { track(heldPass()); }, HELD_LOOK_MS)', 'heldTimer = setInterval(() => { }, HELD_LOOK_MS)', 'the look does not look'));
  ok(looked.then === '0,1' && looked.after === '1,1' && BLINK.after === '0,1', 'the folder is read and nobody says so: the look that comes every 30 s hands the wake over; RED (it does not look): never', { looked, BLINK });

  // the hub starts, and many conversations hold a message for one that is being read and for one that is not: what goes out is planned at once, as ever; who waits for a read is asked
  // for one conversation after another, and the loop runs between
  const names = (n) => Array.from({ length: n }, (_, i) => `crowd-${i + 1}`), crowd = (n, cids) => room(free2(), async (r) => { await r.eng.store.index.update(() => { for (const c of names(n)) r.eng.store.index.entry(FEED, c).pending = cids.map((cid) => ({ record: r.last[0], why: [], at: r.now(), road: 'wake', for: onFar(cid) })); }, { durable: true }); return { dir: r.dir, grants: r.grants }; }, { ...BUT, whole: true });
  /** the start over them: `quick` = the clock goes on by 30 ms at each look at it, so that each conversation is a whole step's work on any machine; `meanwhile` = what happens once the start
   *  gave the loop back. → `plan` = in how many turns of the loop each was read for the first time, `turns` = …was read at all, `held` = the longest the loop did not run (ms), `planned` = deliveries on their way after the
   *  start, `after` = …after the read landed, `late` = …after the next look at what is kept, `read` = the conversations read when that one pair was handed over */
  const walk = async (again, { ENG = src('server/channels-engine.js'), quick = false, meanwhile = null, rows = far1(), ...how }) => {
    const soon = globalThis.setImmediate, clock = Date.now, turns = new Set(), read = new Set(), first = new Map(); let turn = 0, on = true, back = 0, held = 0, at = performance.now();
    const next = () => { turn++; held = Math.max(held, performance.now() - at); at = performance.now(); if (on) soon(next); }, undo = () => { on = false; Date.now = clock; };
    const own = { create: (o) => { const e = ENG.create(o), ix = e.store.index, copy = ix.peek; ix.peek = (k) => { if (/crowd-/.test(k)) { read.add(k); if (on) { turns.add(turn); if (!first.has(k)) first.set(k, turn); } } return copy(k); }; return Object.create(e, { start: { value: () => { at = performance.now(); soon(next); if (quick) Date.now = () => clock() + (back += 30); e.start(); if (meanwhile) meanwhile(e, rows); } } }); } };
    const boots = (r) => r.eng.pendingWindows().filter((w) => w.kind === 'boot').length;
    try {
      return await room(rows, async (r) => {
        await r.eng.settleWakes(); undo(); const planned = boots(r), ways = turns.size; read.clear();
        await r.landed('conv-far', FREE); const after = boots(r), one = read.size; await r.look();
        return { planned, plan: new Set(first.values()).size, turns: ways, held: Math.round(held), read: one, after, late: boots(r) };
      }, { ENG: own, again, ...how });
    } finally { undo(); }
  };
  const ONE_STEP = () => engineWith('      if (Date.now() - sliceAt >= STEP_SLICE_MS) { await new Promise((r) => setImmediate(r)); if (stopped) return; sliceAt = Date.now(); }\n      const en = store', '      const en = store', 'the start is one step'), few = await crowd(6, both);
  const steps1 = await walk(few, { quick: true }), STEPS1 = await walk(few, { quick: true, ENG: ONE_STEP() });
  ok(steps1.planned === 6 && steps1.turns === STEPS1.turns + 6 && steps1.after === 12 && STEPS1.planned === 6 && STEPS1.turns > 0 && STEPS1.after === 12, 'the hub starts over six conversations that hold a message for each of two: what goes to the one that is known is planned in one step, and who waits for a read is asked in a step for each of the six, the loop between; it is handed over once that read lands; RED (one step, as it was): the loop is held for all of them', { steps1, STEPS1 });
  const PLAN2 = await walk(few, { quick: true, ENG: engineWith('      parkedKeys.add(k);   // lane stash-pending-live', '      await new Promise((r) => setImmediate(r)); parkedKeys.add(k);   // lane stash-pending-live', 'what goes out is planned in steps too') });
  ok(steps1.plan === 1 && STEPS1.plan === 1 && PLAN2.plan > 1, '…and what goes out is planned with no turn of the loop between two of them: no message that comes meanwhile is planned beside it; RED (planned in steps too)', { steps1, PLAN2 });
  // …the free ones first: an agent holds one message twice, as a member of a group that is woken and by itself for its next turn
  const near = { kind: 'agent', id: 'conv-near', name: 'near' }, twofold = async (ENG) => {
    const again = await room({ 'conv-near': MEMBER }, async (r) => {
      const set = await r.eng.setGrain(FEED, { kind: 'conversation', convId: ROOM }, { access: [g(CREW), near].map((principal) => ({ principal, authority: 'draft' })), watchers: [{ principal: g(CREW), notify: 'wake' }, { principal: near, notify: 'wake', delivery: 'next-turn' }] }); if (!set.ok) throw new Error(`NOT FORMED: a group that is woken, and one agent that is told at its next turn (${JSON.stringify(set).slice(0, 200)})`);
      await r.eng.store.index.update(() => { r.eng.store.index.entry(FEED, ROOM).pending = [CREWS, 'agent:conv-near'].map((pk) => ({ record: r.last[0], why: [], at: r.now(), road: 'wake', for: pk })); }, { durable: true }); return { dir: r.dir, grants: r.grants };
    }, { to: g(CREW) });
    return room({ 'conv-near': MEMBER }, async (r) => { await r.eng.settleWakes(); const order = r.owed(); await r.boot(); return { order, woken: r.counts(), told: r.stashes() }; }, { ENG, again });
  };
  const free1 = await twofold(), FREE1 = await twofold(engineWith('{ armBoot(key, () => flushPending(rec, en.id, { kind: \'boot\', pk, mind }), rec.id, [[k, pk]]); continue; }', '{ queueMicrotask(() => armBoot(key, () => flushPending(rec, en.id, { kind: \'boot\', pk, mind }), rec.id, [[k, pk]])); continue; }', 'the free ones come last'));
  ok(free1.order === `boot agent:conv-near,boot ${CREWS}` && free1.woken === '0,0' && free1.told === '0,1' && FREE1.order === `boot ${CREWS},boot agent:conv-near` && FREE1.woken === '0,1', 'the hub starts, and one agent holds a message both for its next turn and as a member of a group that is woken: the free one goes first, so nobody is woken, or billed, for it; RED (the free ones last): woken', { free1, FREE1 });
  // the read lands while they are being asked: those not asked yet stand by now, and no delivery was planned for them
  const lands = { quick: true, meanwhile: (e, rows) => { rows['conv-far'] = FREE; } }, PASSED = engineWith(' || (!stood.has(pk) && look.stands(pk)))) oweFlush(k, pk);', ')) oweFlush(k, pk);', 'one that stands by now is not asked for'), landed1 = await walk(few, lands), LANDED = await walk(few, { ...lands, ENG: PASSED });
  ok(landed1.planned === 6 && landed1.late === 12 && LANDED.planned === 6 && LANDED.late < 12, 'the read lands while the start is still asking: what waited for it goes out too; RED (one that stands by now is passed over): it waits for the next message', { landed1, LANDED });
  // …or the one that is being read stops just then: what waits for it is owed for its return
  const leaves = { quick: true, meanwhile: (e, rows) => { rows['conv-far'] = null; } }, gone1 = await walk(few, leaves), GONE = await walk(few, { ...leaves, ENG: engineWith('((mind || unread.has(cidOfPk(pk)) ? stays(', '((mind ? stays(', 'one that stops while they are asked is forgotten') });
  ok(gone1.planned === 6 && gone1.after === 12 && GONE.planned === 6 && GONE.after === 6, '…or it stops while the start is still asking: what waited for it goes out once it is back and read; RED (forgotten): with the next message', { gone1, GONE });
  // …and one that does not run as the hub starts, while a third conversation is being read, is owed nothing: what waits for it goes with the next message, as in the release
  const absent = (ENG, meanwhile = null) => { const rows = { 'conv-far': null, 'conv-near': FREE, 'conv-else': HALF }; return walk(few, { quick: true, rows, meanwhile, more: { liveSessions: () => Object.keys(rows).filter((c) => rows[c]).map((c) => ({ cid: c, name: c, ...rows[c] })) }, ...(ENG ? { ENG } : {}) }); };
  const away1 = await absent(), AWAY1 = await absent(engineWith('((mind || unread.has(cidOfPk(pk)) ? stays(', '((mind || cidOfPk(pk) !== null ? stays(', 'whoever does not run is owed'));
  ok(away1.planned === 6 && away1.after === 6 && AWAY1.planned === 6 && AWAY1.after === 12, '…one that did not run as the hub started, and does not run when it is asked about, is owed nothing by that look, though somebody else is being read; RED (whoever does not run is owed): it is', { away1, AWAY1 });
  const comes1 = await absent(undefined, lands.meanwhile), COMES1 = await absent(PASSED, lands.meanwhile);
  ok(comes1.planned === 6 && comes1.late === 12 && COMES1.planned === 6 && COMES1.late === 6, '…and one that comes to run before it is asked about, and may be told, is owed; RED (one that stands by now is passed over): it waits for the next message', { comes1, COMES1 });
  // …and a conversation that is gone by the time its row is read: it is passed over, and what the others hold goes out
  const less = (ENG) => ({ create: (o) => { const e = ENG.create(o), ix = e.store.index, copy = ix.peek; ix.peek = (k) => (/crowd-3$/.test(k) ? null : copy(k)); return e; } }), less1 = await walk(few, { ENG: less(src('server/channels-engine.js')) }), LESS1 = await walk(few, { ENG: less(engineWith('const rec = en && adapterRecords().adapters.find((r) => r.id === en.adapterId);\n      if (!rec) continue;', 'const rec = adapterRecords().adapters.find((r) => r.id === en.adapterId);\n      if (!rec) continue;', 'a row that is gone is not looked for')) });
  ok(less1.planned === 5 && less1.after === 10 && LESS1.planned === 0 && LESS1.after === 0, 'the hub starts, and one of the six is gone by the time it is read: the other five go out; RED (not looked for): that one ends the start\'s look, and nothing goes out', { less1, LESS1 });
  const pair1 = await walk(few, { bound: { pairs: 1 } }), PAIR1 = await walk(few, { bound: { pairs: 1 }, ENG: engineWith('      if (only && !here.length) continue;   // none of the pairs is of this one\n', '', 'every conversation is read for one pair') });
  ok(pair1.after === 7 && pair1.read === 1 && PAIR1.after === 7 && PAIR1.read === 6, 'one of them is owed when the read lands: that one alone is read; RED: all six, for one', { pair1, PAIR1 });
  const PEOPLE = Array.from({ length: 30 }, (_, i) => ({ cid: `conv-${i}`, name: `conv-${i}`, ...HALF })), many = await crowd(100, PEOPLE.slice(0, 4).map((x) => x.cid)), host = { more: { liveSessions: () => PEOPLE } }, m1 = await walk(many, host), M1 = await walk(many, { ...host, ENG: ONE_STEP() });
  console.log(`  NOTE ⏱ a start over 100 conversations that hold messages for 4 of 30 that are being read: the longest the loop did not run is ${m1.held} ms, ${M1.held} ms where it is one step`);   // a NOTE line comes home from a green run, too

  // what is owed: only what holds a message, and no more than the bound; one past it is said
  const bounded = (ENG) => { const rows = free2(); let one = null, two = null; return room(rows, async (r) => { await r.fresh([r.last[0]]); rows[one] = HALF; await r.eng.flushPending(FEED, ROOM, { kind: 'timer', pk: onFar(one) }); const said = r.lines.filter((l) => /past the bound of 1 deliveries owed/.test(l)).length; rows[one] = FREE; await r.landed(two, FREE); return { owed: r.owed() === `boot ${onFar(two)}`, said }; }, { ENG, ...BUT, bound: { pairs: 1 }, on: (k, cid) => { if (k === 1) { one = cid; two = both.find((c) => c !== cid); rows[two] = HALF; } } }); };
  const one1 = await bounded(), FULL = await bounded(engineWith('if (!waitersOf(en).includes(pk) || !(mind ? stays(', 'if (!(mind ? stays(', 'an empty window is owed too'));
  ok(one1.owed && one1.said === 0 && !FULL.owed && FULL.said === 1, 'a window that holds no message is not owed, so it takes no other\'s place; RED: it does, and the one that lost its place is said', { one1, FULL });

  // the person takes the notification away while the wake waits: nothing is kept for a read
  const WHOLE = { groups: [], inherited: [], groupsUnread: true }, taken = (ENG) => { const rows = free2(); let two = null; return room(rows, async (r) => { await r.fresh([r.last[0]]); if (!two) throw new Error('NOT FORMED: one of the two is woken first'); return { parked: r.parked(two) }; }, { ENG, ...BUT, on: async (k, cid, eng) => { if (k === 1) { two = both.find((c) => c !== cid); rows[two] = WHOLE; await eng.setGrain(FEED, { kind: 'conversation', convId: ROOM }, { watchers: [] }); } } }); };
  const unwatched = await taken(), KEPT = await taken(engineWith('&& !stands(pk) && there(pk) && (!endsOf(x)', '&& !stands(pk) && (!endsOf(x)', 'whether its row is there is not asked'));
  ok(unwatched.parked === 0 && KEPT.parked === 1, 'the notification is taken away while the wake waits: nothing is kept; RED (its row is not asked for): the message would ride a later wake', { unwatched, KEPT });

  // an old message that a new wake is carrying right now is no question to the person
  const riding = async (ENG, hours) => { const rows = free2(); let two = null; const seen = { on: false }; return room(rows, async (r) => {
    await r.fresh([r.last[0]]); if (!two || r.parked(two) !== 1) throw new Error('NOT FORMED: a message waits for the second one\'s read'); r.later(hours * 36e5); rows[two] = FREE; seen.on = true; await r.fresh([r.last[1]]); await r.eng.settleWakes(); const owed = r.owed(), of = (l) => l.split(',').map((n, i) => (both[i] === two ? `two ${n}` : `one ${n}`)).sort().join(), woken = of(r.counts()); await r.boot(); return { woken, cards: r.cards(), owed, after: of(r.counts()), left: r.parked(two) };
  }, { ENG, ...BUT, on: async (k, cid, eng) => { if (k === 1) { two = both.find((c) => c !== cid); rows[two] = HALF; } else if (seen.on && cid === two) await eng.heldPass(); } }); };
  const UNSEEN = engineWith('if (rec.enabled === false || onItsWay(o.key, o.pk) || stays(', 'if (rec.enabled === false || stays(', 'a wake under way is not looked for'), rides = await riding(undefined, 25), ASKED = await riding(UNSEEN, 25);
  ok(rides.woken === 'one 2,two 1' && rides.after === rides.woken && rides.cards === 0 && rides.left === 0 && ASKED.cards === 1, 'a wake is carrying the old message when the read lands: each is woken once for each message, and the person is not asked about it; RED: asked whether to deliver what is being delivered', { rides, ASKED });
  const young = await riding(undefined, 0), YOUNG = await riding(UNSEEN, 0);
  ok(young.woken === 'one 2,two 1' && young.owed === '' && young.after === young.woken && young.cards === 0 && young.left === 0 && YOUNG.owed !== '', '…the same for a message of just now: nothing more is planned for it, and nobody is woken, or billed, a second time; RED: a second delivery is planned beside the one on its way', { young, YOUNG });
});

report();
