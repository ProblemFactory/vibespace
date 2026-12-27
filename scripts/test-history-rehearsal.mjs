#!/usr/bin/env node
// test-history-rehearsal — THE TRIM's FIRST STEP TOWARDS BEING ON (src/server/history-trim.js; E8 cut (ii), part D; 主开发 r18227; lane lg-vault-file): while its switch is off it is rehearsed over the hub's own long
// conversations, once an hour, and nothing goes; an hour's line says what it found and what the older pages did; and it stops by itself. In-process, over made-up transcripts, the real step and the transcript pool's
// workers. The step's own rehearsal, against the same step taken, is test-history-floor's §5b; the trim itself is test-history-trim's.
//   §1 ONE CONVERSATION REHEARSED: it stands as it did, field by field; what the rehearsal says is what the trim then does; one whose cards know no line learns them, and nothing else; one the search index was handed nothing of
//      is weighed as if it had been; the same of a list that was cut before; what the trims keep for themselves is not moved by it
//   §2 BY THE MINUTE: from the tenth of an hour on, one conversation behind another, one file a minute; those a word stops are counted by it; somebody's load puts it off, also one that comes meanwhile; the switch put on ends it;
//      a list with many cards to look for takes several minutes; one that waits for a turn's end is asked again behind the others; what an hour does not reach is the next one's first
//   §3 THE HOUR's LINE: its figures, no conversation's name in it, the hour begins anew; one that was cut in part stands under one word alone; the longest turn of the reading is the reading's and not its waits
//   §4 THE OLDER PAGES, by the hub's own route: how many were asked for, and how each was answered, a reader that refuses among them; what is no page is not counted
//   §5 IT STOPS BY ITSELF, till the hub starts again: a step that throws, one no page heard of, the third over the bound within a day, a page above a cut that its file does not give; the rehearsal's own slow steps end the
//      rehearsal alone
//   §6 THE PILE BESIDE THE LIST in a long conversation: what makes it grow, and how large it gets (printed; its bound is decided on the days of the rehearsal)
//   §7 A FILE THAT DOES NOT ANSWER: one look into it, not one an hour, till a read of it was answered; the second in a row ends the hour, one nobody looked into in between or not; a turn's end looks all the same; one of which nobody knows where it begins
//   The red copies stand beside their legs.
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import { checker } from './lib/check.mjs';
import { J, photo, differ, mod, N, CX, FL, LINES, LIVE, pool, momentsOf, KINDS, KEPT_BY_NONE, SAID_AGAIN, MUT, changed, routes, ask, when, chat, LONG, loaded, born } from './lib/floor-hub.mjs';
import { T, MUTE, hub, weightOf, marksFor, floorsOf, uncut } from './lib/trim-hub.mjs';

const { ok, report } = checker(), LL = mod('src/server/load-line.js'), HOMES = mod('src/card-homes.js'), HW = mod('src/history-weight.js');
const section = async (fn) => { try { await fn(); } catch (e) { ok(false, `the section threw, its later legs did not run: ${e && e.stack}`); } finally { hub.on = true; hub.live.clear(); T.seams(); } };
const N6 = 600, M = 1048576, MINUTES = [33, 120, 301, 555];
const fill = (s) => momentsOf(MINUTES, (k, m, at, word) => KINDS[k].fill(s, at, word));
const seams = (of, more) => { hub.lines.length = 0; of.seams({ journal: (l) => hub.lines.push(l), ...more }); };
/** `n` minutes of the census, each to its end → what each began: a pass, a minute of the rehearsal (true), or nothing */
const minutes = async (of, n) => { const out = []; for (let i = 0; i < n; i++) { const p = of.tick(); out.push(!!p); await p; } return out; };
/** while `fn` runs, the walks over a file that say where a list could begin are counted (`at.n`), and `then(w)` is done when one was read */
const walks = async (fn, then = () => { }) => { const real = LINES.recordsAt, at = { n: 0 }; LINES.recordsAt = async (...a) => { at.n++; const r = await real(...a); then(at.n); return r; }; try { return await fn(at); } finally { LINES.recordsAt = real; } };
/** while `fn` runs, somebody waits for a conversation to be read, as long as `busy.on` */
const loading = async (fn) => { const stats = LL.stats, busy = { on: false }; LL.stats = () => ({ waiting: busy.on ? 1 : 0, inMaking: 0 }); try { return await fn(busy); } finally { LL.stats = stats; } };

try {
  console.log('§1 ONE CONVERSATION REHEARSED');
  await section(async () => {
    const pileOf = (x) => [...(x.mm().olderDues || new Map()).values()].filter((d) => d.c.type === N.KEPT_CARD).map((d) => d.c.card);
    /** rehearsed, and then trimmed (`x`: the same conversation, or its twin that was not rehearsed), by the same marks and the same steps */
    const both = async (w, x = w, of = T) => {
      const marks = marksFor(w, 150), set = { window: marks, portion: 60, clock: () => 0 }, was = photo(w.session), n = w.list().length, ops = w.ops.length, held = w.list().slice(), all = x.list().slice(), floors = floorsOf(x).length, had = pileOf(x);
      hub.on = false; seams(of, set); hub.owes.length = hub.facts.length = 0;
      const trial = of.trialOf(), why = await of.trim(w.session, w.sid, trial), now = photo(w.session);
      const quiet = { moved: now === was ? [] : differ(was, now), ops: w.ops.slice(ops).map((o) => o.op), told: hub.owes.length + hub.facts.length + hub.lines.length, cards: w.list().length === n && w.list().every((m, i) => m === held[i]) };
      hub.on = true; seams(T, set); const then = await T.trim(x.session, x.sid), left = all.slice(0, all.length - x.list().length), pile = pileOf(x).filter((c) => !had.includes(c));
      return { quiet, why, then, says: [trial.cards, trial.steps, trial.chars, trial.beside, trial.besideChars], did: [left.length, floorsOf(x).length - floors, weightOf(left), pile.length, weightOf(pile)] };
    };
    const lists = { 'loaded from its file\'s tail, with cards of the stores': () => loaded(chat(N6), { from: 20, stores: fill }), 'told live, with cards that nothing gives back': () => born(chat(N6), { at: (i, w) => { if (i % 50 === 13) KEPT_BY_NONE['a record no table knows'](w, i); if (MINUTES.includes(i)) momentsOf([i], (k, m, at, word) => KINDS[k].tell(w.session, at, word)); } }) };
    for (const [name, make] of Object.entries(lists)) {
      const w = await make(), g = await both(w);
      ok(g.quiet.moved.length === 0 && g.quiet.ops.length === 0 && g.quiet.told === 0 && g.quiet.cards, `${name}: rehearsed, it stands as it did, field by field; no page, no index and no line is told`, g.quiet);
      ok(g.why === null && g.then === null && J(g.says) === J(g.did) && g.did[0] > 200 && g.did[1] >= 3 && (name.startsWith('told') ? g.did[3] > 3 : true), `${name}: what it says would go is what the trim then lets go: ${g.did[0]} cards in ${g.did[1]} steps, ${g.did[3]} of them beside the list`, g);
    }
    // A LIST THAT WAS CUT BEFORE (the switch was on, and is off again): it stands as it did, floor and pile, and what would go is counted behind what left
    const cut1 = await lists['told live, with cards that nothing gives back'](); hub.on = true; seams(T, { window: marksFor(cut1, 320), portion: 60, clock: () => 0 }); await T.trim(cut1.session, cut1.sid); const first = [cut1.session._historyFloor.at, pileOf(cut1).length], g1 = await both(cut1);
    ok(first[0] > 100 && first[1] > 1 && g1.quiet.moved.length === 0 && g1.quiet.ops.length === 0 && g1.quiet.told === 0 && g1.quiet.cards && g1.why === null && J(g1.says) === J(g1.did) && g1.did[0] > 80 && g1.did[3] > 1, `a list that begins at a floor: rehearsed, it stands as it did, and what it says is what the next trim then does (${J(g1.did)})`, { first, g1 });
    // WHAT THE TRIMS KEEP FOR THEMSELVES is not moved by it: a file that gave no place leaves the conversation alone for no minute of theirs, and the portion is their own
    const apart = async (of = T) => {
      const x = await loaded(chat(N6), { from: 20 }), real = LINES.recordsAt; hub.live.clear(); hub.live.set(x.sid, x.session); hub.on = false; seams(of, { window: marksFor(x, 150), portion: 60, clock: () => 0 });
      LINES.recordsAt = async () => ({ said: 'not-read' }); try { await minutes(of, of.BEGIN); } finally { LINES.recordsAt = real; } const vain = J(of.stats().round.stops); await minutes(of, of.HOUR); const grown = [of.stats().round.steps > 2, of.stats().portion];
      hub.on = true; await minutes(of, 1); return { vain, grown, cut: !!x.session._historyFloor };
    };
    const own = await apart(), rests = await apart(MUTE('rests', [['if (trial) return word; const n =', 'const n =']])), lent = await apart(MUTE('lent', [['finally { dry = portion; portion = was; }', 'finally { dry = portion; }']]));
    ok(J(own) === J({ vain: '{"not-read":1}', grown: [true, 60], cut: true }), 'a rehearsal whose file gave no place, and one whose steps grew: the first minute of the trims cuts, and by a portion of their own', own);
    ok(rests.cut === false && lent.grown[1] > 60, 'RED (left alone as behind a trim to no end): the first minute cuts nothing; RED (the portion not put back): the trims begin with the rehearsal\'s', { rests, lent });
    // none of its cards knows a line yet: they learn them, as at a turn's end, and the list holds the same cards
    // (what they learn is a little of what they weigh: so the trim is a twin's, whose cards know none either)
    const w = await born(chat(N6), { lines: false }), bare = () => w.list().filter((m) => HOMES.fileLine(m) === null).length, b0 = bare(), g = await both(w, await born(chat(N6), { lines: false })), few = (r) => [r[0], r[1], r[3]];
    ok(b0 > 400 && g.quiet.cards && g.quiet.ops.length > 0 && g.quiet.ops.every((o) => o === 'lines') && g.quiet.told === 0 && bare() < b0 && J(few(g.says)) === J(few(g.did)) && Math.abs(g.says[2] - g.did[2]) < g.did[2] / 100 && g.did[0] > 200, 'told live, none of its cards with a line: a rehearsal has them learnt, and that is all it leaves', { b0, b1: bare(), g });
    // THE SEARCH INDEX was handed none of its cards (nothing was said in it since it was loaded): a trim asks the index and cuts later; a rehearsal asks nobody, and says what the trim would come to
    const idle = async (of = T) => { const x = await loaded(chat(N6), { from: 20 }), set = { window: marksFor(x, 150), portion: 60, clock: () => 0 }; hub.sent = () => 0; hub.owes.length = 0; try { hub.on = false; seams(of, set); const trial = of.trialOf(), why = await of.trim(x.session, x.sid, trial), asked = hub.owes.length; hub.on = true; seams(T, set); return { why, unsent: trial.unsent, cards: trial.cards, asked, real: await T.trim(x.session, x.sid), owes: hub.owes.length, whole: uncut(x, x.list().length) }; } finally { hub.sent = () => Infinity; } };
    const un = await idle(), asIs = await idle(MUTE('index-asked', [['const sent = trial ? Infinity : SEARCH.sentTo(session);\n', 'const sent = SEARCH.sentTo(session);\n']]));   // stale-pins: kept — the red copy's own line, as a trim asks
    const heardOf = async (sent) => { const x = await loaded(chat(N6), { from: 20 }); hub.sent = () => sent; hub.live.clear(); hub.live.set(x.sid, x.session); hub.on = false; try { seams(T, { window: marksFor(x, 150) }); await minutes(T, T.HOUR); return hub.lines.filter((l) => l.includes(' of 1 the search index has first to be handed the messages;')).length; } finally { hub.sent = () => Infinity; } };
    ok(await heardOf(0) === 1 && await heardOf(Infinity) === 0, 'the hour\'s line says so of it, and says nothing of one that was');
    ok(un.why === null && un.unsent === true && un.cards > 200 && un.asked === 0 && un.real === 'little' && un.owes === 1 && un.whole, 'one whose cards the search index was not handed yet: the rehearsal says what would go, and that the index has to be handed them first; the trim itself asks the index, and cuts nothing in that minute', un);
    ok(asIs.why === 'little' && asIs.cards === 0, 'RED (the index asked as a trim asks it): «little», each hour, though it holds more than the mark', asIs);
    const real = FL.cutHead, F = MUT.load('src/server/history-floor.js', changed('src/server/history-floor.js', [['  if (trial) {   // …and here a rehearsal ends.', '  if (false) {   // …and here a rehearsal ends.']], 'rehearsal-writes'), 'rehearsal-writes');
    let red; FL.cutHead = F.cutHead; try { const x = await loaded(chat(N6), { from: 20 }); hub.on = false; seams(T, { window: marksFor(x, 150), portion: 60, clock: () => 0 }); const n = x.list().length; await T.trim(x.session, x.sid, T.trialOf()); red = [n, x.list().length]; } finally { FL.cutHead = real; }
    ok(red[1] < red[0], 'RED (a step that goes on into its writes): the switch is off, and cards are gone', red);
  });

  console.log('§2 BY THE MINUTE');
  await section(async () => {
    /** four that live: a long one, a short one, a long one, a long one of a paired machine's; the marks are the first one's */
    const four = async () => {
      const a = await loaded(chat(N6), { from: 20 }), small = await loaded(chat(LONG), { from: 20 }), b = await loaded(chat(N6), { from: 20 }), far = await loaded(chat(N6), { from: 20, session: { name: 'A Hidden Title' } });
      far.session.host = 'machine-b'; hub.live.clear(); for (const w of [a, small, b, far]) hub.live.set(w.sid, w.session);
      return { all: [a, small, b, far], whole: ((n) => () => [a, small, b, far].every((w, i) => uncut(w, n[i])))([a, small, b, far].map((w) => w.list().length)), window: marksFor(a, 150) };
    };
    const hour = async (of = T) => { const s = await four(); hub.on = false; seams(of, { window: s.window, clock: () => 0 }); return walks(async (at) => { const out = [], left = []; for (let i = 1; i <= of.HOUR; i++) { const k = at.n, [ran] = await minutes(of, 1), r = of.stats().round; if (ran || at.n > k) { out.push([i, at.n - k]); left.push(r ? r.left.length : null); } } return { out, left, whole: s.whole(), line: hub.lines.slice(), s }; }); };
    const h = await hour(), B = T.BEGIN;
    ok(T.HOUR === 60 && B === 10 && J(h.out) === J([[B, 1], [B + 1, 1], [B + 2, 0]]) && J(h.left) === '[3,1,0]' && h.whole, 'from the tenth minute on, one file read a minute, a short one passed on the way; each stands whole at the end of the hour', { out: h.out, left: h.left, whole: h.whole });
    ok(h.line.length === 1 && h.line[0].startsWith('[history-trim] the last hour: rehearsed, nothing was let go: 3 conversations hold more than ') && h.line[0].includes(', 2 could be cut: ') && h.line[0].includes('not cut for: another machine\'s conversation (1); 0 not reached, put off 0 times for a load; lines known from the load itself: 0 messages of 0 loaded conversations'), 'the sixtieth says it in one line: three long ones, two of them could be cut, the third by its word', h.line);
    const two = await hour(MUTE('two-files', [['      if (trial.read) return;\n', '']]));
    ok(J(two.out) === J([[B, 2]]), 'RED (it goes on behind a file that was read): both files in one minute', two.out);
    // SOMEBODY's LOAD: out at the minute, and one that comes while the file is read
    const put = async (of = T) => loading(async (busy) => {
      const s = await four(); hub.on = false; seams(of, { window: s.window }); await minutes(of, of.BEGIN - 1); const seen = [];
      busy.on = true; await minutes(of, 1); seen.push([of.stats().round.left.length, of.stats().round.putOff]);
      busy.on = false; await walks(() => minutes(of, 1), () => { busy.on = true; }); seen.push([of.stats().round.left.length, of.stats().round.putOff]);
      busy.on = false; await minutes(of, 1); seen.push([of.stats().round.left.length, of.stats().round.putOff]);
      return { seen, whole: s.whole(), asked: of.stats().round.asked };
    });
    const load = await put(), heedless = await put(MUTE('load-unheard', [['(trial ? !isOn() && !loadBusy() : isOn())', '(trial ? !isOn() : isOn())']]));
    ok(J(load) === J({ seen: [[4, 1], [4, 2], [3, 2]], whole: true, asked: 1 }), 'while somebody waits for a conversation to be read it is put off, also where that comes while its file is read; a minute later the same one is asked anew', load);
    ok(heedless.seen[1][0] === 3, 'RED (not asked again meanwhile): it goes to its end beside the load', heedless.seen);
    // MORE CARDS WITHOUT A LINE than one asking takes: so many a minute, each card asked for once, and the same conversation goes on a minute later
    const lineless = async (of = T) => { const w = await born(chat(2000), { lines: false }), real = LINES.linesLeft, asks = []; hub.live.clear(); hub.live.set(w.sid, w.session); hub.on = false; seams(of, { window: marksFor(w, 150) }); await minutes(of, of.BEGIN - 1); LINES.linesLeft = (s, over, o) => { asks.push(o); return real(s, over, o); }; const seen = []; try { for (let i = 0; i < 3; i++) { const k = asks.length; await minutes(of, 1); const r = of.stats().round; seen.push([asks.length - k, r.left.length, r.asked, r.could]); } } finally { LINES.linesLeft = real; } return { seen, one: new Set(asks.map((o) => o.looked)).size, holds: asks.map((o) => o.holds) }; };
    const many = await lineless(), rush = await lineless(MUTE('all-at-once', [["    if (trial && n) return 'unfinished';", "    if (false) return 'unfinished';"]]));
    ok(J(many) === J({ seen: [[1, 1, 0, 0], [1, 0, 1, 1], [0, 0, 1, 1]], one: 1, holds: [false, false] }), 'a list with more cards without a line than one asking takes: one asking a minute, and it is counted once, when it is through', many);
    ok(J(rush.seen[0]) === '[2,0,1,1]', 'RED (all of them in one minute): two askings, one behind the other', rush);
    // A TURN's END ASKS FOR THE VERY LINES: the next one has its turn, and this one is asked again behind the others. What the hour did not reach is the next one's first
    const three = await four(), [f1, , f3] = three.all, plain = LINES.linesLeft, bare = await born(chat(N6), { lines: false }); hub.live.clear(); for (const w of [bare, f1, f3]) hub.live.set(w.sid, w.session); hub.on = false; seams(T, { window: marksFor(bare, 150) }); await minutes(T, T.BEGIN - 1);
    LINES.linesLeft = async () => ({ placed: 0, rekeyed: 0, said: 'busy' }); let turnOut; try { await minutes(T, 1); turnOut = T.stats().round.left.slice(); } finally { LINES.linesLeft = plain; }
    await minutes(T, 1); const nextUp = T.stats().round.left.slice(); while (T.stats().round) await minutes(T, 1); const cutShort = hub.lines.filter((l) => l.includes('the last hour')).length;
    ok(J(turnOut) === J([f1.sid, f3.sid, bare.sid]) && J(nextUp) === J([f3.sid, bare.sid]) && cutShort === 1, 'one whose turn\'s end is asking for these very lines is asked again behind the others', { turnOut, nextUp, cutShort });
    const reach = async (of = T) => { hub.on = false; seams(of, { window: three.window }); await minutes(of, of.BEGIN); await loading(async (busy) => { busy.on = true; await minutes(of, of.HOUR - of.BEGIN); }); await loading(async (busy) => { busy.on = true; await minutes(of, of.BEGIN); }); return of.stats().round.left.slice(); };
    hub.live.clear(); for (const w of [f1, f3, bare]) hub.live.set(w.sid, w.session); const rest = await reach(), anew = await reach(MUTE('from-the-top', [['[...unreached.filter((sid) => deps.activeSessions.has(sid)), ...deps.activeSessions.keys()]', '[...deps.activeSessions.keys()]']]));
    ok(J(rest) === J([f3.sid, bare.sid, f1.sid]), 'the ones an hour did not reach are the next hour\'s first', rest);
    ok(anew[0] === f1.sid, 'RED (from the top each hour): the first is rehearsed again, and the last ones may never be', anew);
    // THE SWITCH PUT ON while a file is read: the rehearsal ends there, and the next minute is the trim's
    const s = await four(), n = s.all[0].list().length; hub.on = false; seams(T, { window: s.window }); await minutes(T, T.BEGIN - 1);
    await walks(() => minutes(T, 1), () => { hub.on = true; }); const mid = [s.whole(), T.stats().trims]; await minutes(T, 1); const st = T.stats();
    ok(J(mid) === '[true,0]' && s.all[0].list().length < n && !!s.all[2].session._historyFloor && st.trims === 2 && st.round.could === 0, 'the switch put on while a file is read: nothing goes in that minute; the next one is the trim\'s', { mid, trims: st.trims, round: st.round });
    hub.on = true; seams(T, { window: { keep: 1e12, trimAt: 1e13 } }); await minutes(T, T.BEGIN + 2); ok(T.stats().round === null && T.stats().passes === T.BEGIN + 2, 'with the switch on there is no rehearsal', T.stats());
  });

  console.log('§3 THE HOUR\'S LINE');
  await section(async () => {
    // both halves in one hour: rehearsed for an half, then on; and an older page
    const recs = chat(N6), a = await loaded(recs, { from: 20 }), b = await born(chat(N6), { at: (i, w) => { if (i % 50 === 13) KEPT_BY_NONE['a record no table knows'](w, i); } }), n = [a, b].map((w) => w.list().length);
    b.session.name = 'A Hidden Title'; hub.live.clear(); for (const w of [a, b]) hub.live.set(w.sid, w.session);
    const window = marksFor(a, 150); hub.on = false; seams(T, { window, clock: () => 0 }); await minutes(T, 30); const r = T.stats().round; hub.on = true; await minutes(T, 1); const st = T.stats();
    T.paged(a.session); T.paged(a.session, 'late'); T.paged(null, 'refused'); T.paged(null, 'busy'); await minutes(T, 28); const before = hub.lines.length; await minutes(T, 1);
    const line = hub.lines.slice(before).find((l) => l.includes('the last hour')) || '', want = [`rehearsed, nothing was let go: 2 conversations hold more than ${Math.round(window.trimAt / 104857.6) / 10} M characters, 2 could be cut: ${r.cards} messages, `, ' 0 past 50 ms; ', `; ${r.beside} of them (`, `; 2 trims let ${st.cards} messages go in ${st.steps} steps, the longest `, '; pages of older cards: 4 asked, 1 by the short road (their file was not read in time), 1 while the reader was starting or busy, 1 refused'];
    ok(r.beside > 3 && st.cards === n[0] + n[1] - a.list().length - b.list().length && r.cards === st.cards && want.every((w) => line.includes(w)) && !line.includes('undefined') && !line.includes('NaN'), 'what was rehearsed, what the trims did and what the older pages were, in the hour\'s one line; the rehearsal said what the trims then did', { line, want, r: { ...r, left: r.left.length } });
    const NAMES = [a, b].flatMap((w) => [w.sid, w.conv, w.fp]).concat('A Hidden Title', 'harbour', 'question');
    ok(line.length > 0 && !NAMES.some((x) => line.includes(x)), 'no conversation is named in it: not by an id, a file, a title or a word', line);
    const anew = T.stats(); ok(anew.trims === 0 && anew.round === null && anew.pages.asked === 0, 'the hour begins anew', anew);
    // A CONVERSATION CUT IN PART stands under what its cut stopped at, and not under what let nothing go: each is in one of the two (主开发 r18274)
    const part = async (on, of = T) => {
      const w = await loaded(chat(N6), { from: 20 }); let s = 0; hub.live.clear(); hub.live.set(w.sid, w.session); hub.on = on; seams(of, { window: marksFor(w, 150), portion: 60, clock: () => (s += 60) });
      await minutes(of, on ? 1 : of.BEGIN); const at = on ? of.stats() : of.stats().round, out = [on ? at.trims : at.could, J(at.short), J(at.stops)]; if (!on) await minutes(of, of.HOUR - of.BEGIN); return { out, line: hub.lines.find((l) => l.includes('the last hour')) || '' };
    };
    const inPart = [await part(false), await part(true)], twice = [await part(false, MUTE('both-words', [['      else if (why && (trial.asked', '      if (why && (trial.asked']])), await part(true, MUTE('both-words-cut', [['add(st.trims === cuts ? st.stops : st.short, why)', 'add(st.stops, why)']]))];
    ok(inPart.every((p) => J(p.out) === J([1, '{"slow":1}', '{}'])) && inPart[0].line.includes(' cut less far for: a step was slow and none smaller could be made (1); not cut for: nothing;'), 'one whose slow step ended it, rehearsed and trimmed: cut less far, by that word, and in no count of those that were not cut', inPart);
    ok(twice.every((p) => p.out[0] === 1 && p.out[2] === '{"slow":1}'), 'RED (the word counted whatever was cut): the same conversation is cut, and «not cut»', twice);
    // nothing to say: no line
    hub.live.clear(); hub.on = false; seams(T, {}); await minutes(T, T.HOUR); ok(hub.lines.length === 0, 'an hour with nothing to say has no line', hub.lines);
    // THE LONGEST TURN is the reading's own: by a clock that a card's weighing moves by one, and a wait for the file by five thousand
    const turnOf = async (of = T) => {
      const w = await loaded(chat(N6), { from: 20 }), window = marksFor(w, 150), weigh = HW.recordWeight, real = LINES.recordsAt; let t = 0; hub.live.clear(); hub.live.set(w.sid, w.session); hub.on = false;
      HW.recordWeight = (m, o) => { t++; return weigh(m, o); }; LINES.recordsAt = (s, ids, over) => over((async () => { const r = await real(s, ids); t += 5000; return r; })());
      try { seams(of, { window, clock: () => t }); await minutes(of, of.BEGIN); return of.stats().round.turn; } finally { HW.recordWeight = weigh; LINES.recordsAt = real; }
    };
    const own = await turnOf(), wait = await turnOf(MUTE('wait-counted', [['finally { turn.from = clock(); } };', 'finally { } };']]));
    ok(own >= 8 && own < 20, 'the longest turn of the reading: its slices of eight milliseconds, and no wait for the file', own);
    ok(wait >= 5000, 'RED (the wait not taken off): the walk in the worker is said to hold the loop', wait);
  });

  console.log('§4 THE OLDER PAGES');
  await section(async () => {
    const w = await loaded(chat(N6), { from: 20 }); seams(T, { window: marksFor(w, 150) }); await T.trim(w.session, w.sid); const line = w.session._historyFloor.line, pages = () => { const p = T.stats().pages; return [p.asked, p.late, p.refused]; };
    const HUB4 = routes('page-patient', [['const PAGE_WAIT_MS = 500;', 'const PAGE_WAIT_MS = 60000;']]), page = (z, from, to, on = true, route = HUB4) => ask(z, { endLine: String(to), count: String(to - from) }, on, route);   // a loaded machine's reading is no late one here
    const seen = {}; await page(w, line - 40, line); await page(w, line - 80, line - 40, false); seen.drawn = pages();
    for (const q of [{ info: '1' }, { search: 'answer', page: '1' }]) await ask(w, q); seen.none = pages();   // where a list begins, a search: no page of cards
    const LATE = routes('page-late', [['const PAGE_WAIT_MS = 500;', 'const PAGE_WAIT_MS = 0;']]), x = await loaded(chat(N6), { from: 20 }), late = await page(x, 0, 20); // a page of one never cut
    const y = await loaded(chat(N6), { from: 20 }), slow = await ask(y, { endLine: '20', count: '20' }, true, LATE); seen.late = [pages(), late.cards, slow.cards];
    ok(J(seen) === J({ drawn: [2, 0, 0], none: [2, 0, 0], late: [[4, 1, 0], 'range', 'late'] }) && T.stats().off === null, 'by the hub\'s own route: each older page is counted, the one drawn by the short road for its file was not read in time as well; a search, and where a list begins, are none', seen);
    // the file cannot be read, above a list that was cut and above one that never was
    let now = 0; const fresh = () => { now = 0; seams(T, { clock: () => now }); }, off = () => T.stats().off;
    const away = async (z) => { const was = T.stats().pages.refused; fs.renameSync(z.fp, `${z.fp}.away`); try { await page(z, 0, 20); } finally { fs.renameSync(`${z.fp}.away`, z.fp); } return T.stats().pages.refused - was; };
    fresh(); const plain = [await away(y), (now += T.AGAIN_MS, await away(y)), off()], above = (fresh(), [await away(w), off(), (now += T.AGAIN_MS - 1, await away(w)), off(), (now++, await away(w)), off()]);
    ok(!y.session._historyFloor && J(plain) === '[0,0,null]', 'the file of a conversation that was never cut is not there: no page above its list, and no fault of the trim\'s', plain);
    ok(!!w.session._historyFloor && J(above) === '[1,null,1,null,1,"page"]' && hub.lines.some((l) => l.includes('it stops by itself') && l.includes('the file did not give an older page above a cut')), 'above a list that was cut it is a fault of the cut\'s when it is not there a minute later either: the trim stops by itself', { above, lines: hub.lines });
    fresh(); const passing = [await away(w), (await page(w, line - 40, line), now += T.AGAIN_MS, await away(w)), off()];
    ok(J(passing) === '[1,1,null]', 'a page that its file gave in between: the cause had passed', passing);
    // THE READER REFUSES: its storage does not answer (the call ran out its bound), or it is only starting again; and a page whose own cards' places nobody knows, for its session ended (主开发 r18274)
    const refusing = async (z, err, fn, spare = null) => { const real = pool.call; pool.call = (op, p, o) => (p && p.fp === z.fp && op !== spare && !(o && o.lane === 'look') ? Promise.reject(err()) : real.call(pool, op, p, o)); try { return await fn(); } finally { pool.call = real; } };
    const HUNG = () => Object.assign(new Error('late'), { status: 503, safeFsTimeout: true, deadline: true }), STARTS = () => Object.assign(new Error('no worker'), { status: 503, code: 'no-worker' });
    const twiceOf = async (err, route = HUB4) => { fresh(); const one = await refusing(w, err, () => page(w, line - 40, line, true, route)), at = off(); now += T.AGAIN_MS; await refusing(w, err, () => page(w, line - 40, line, true, route)); const p = T.stats().pages, out = [one.status, one.storageHung, p.asked, p.refused, p.busy, at, off()]; await page(w, line - 40, line); return out; };
    const hung = await twiceOf(HUNG), starts = await twiceOf(STARTS), harmless = await twiceOf(HUNG, routes('page-harmless', [['const PAGE_WAIT_MS = 500;', 'const PAGE_WAIT_MS = 60000;']], [["e.readerGone || e.final) ? 'refused' : 'busy');", "e.readerGone || e.final) ? 'busy' : 'busy');"]]));
    ok(J(hung) === '[503,true,2,2,0,null,"page"]' && J(starts) === '[503,false,2,0,2,null,null]', 'a storage that does not answer is a page refused, and a fault of a cut\'s when it is met again a minute later; a reader that starts is neither', { hung, starts });
    ok(J(harmless) === '[503,true,2,0,2,null,null]', 'RED (every refusal of the reader taken for its start): a storage that hung reads as a start, and stops nothing', harmless);
    // …a reader that is gone for good, and a file that no asking gives (one too large to unpack), come by the same code as a reader that starts
    const gone = async (route) => { pool._closed = true; try { return await twiceOf(() => Object.assign(new Error('safeFs closed'), { status: 503 }), route); } finally { pool._closed = false; await page(w, line - 40, line); } }, never = (route) => twiceOf(() => Object.assign(new Error('too large'), { code: 'EZSTBIG' }), route);
    const ARMS = "(e.storageHung || e.readerGone || e.final)", less = (tag, arms) => routes(tag, [['const PAGE_WAIT_MS = 500;', 'const PAGE_WAIT_MS = 60000;']], [[ARMS, arms]]), arms = [await gone(), await never()], armsRed = [await gone(less('page-gone', '(e.storageHung || e.final)')), await never(less('page-never', '(e.storageHung || e.readerGone)'))];
    ok(arms.every((r) => J(r) === '[503,false,2,2,0,null,"page"]') && armsRed.every((r) => J(r) === '[503,false,2,0,2,null,null]'), 'a reader that is gone for good, and a file no asking gives: refused, and a fault of a cut\'s when it is met again; RED (each without its word at the route): a reader that starts', { arms, armsRed });
    // …at each of the three places where the route can be refused: where the file begins and ends, the line of a card it is asked by, the page's own lines
    const PLACES = [[{ endLine: String(line), count: '40' }, null], [{ before: w.list()[0].uuid, count: '20' }, 'gapInfo'], [{ endLine: String(line), count: '40' }, 'gapInfo']];
    const places = async (route = HUB4) => { const out = []; for (const [q, spare] of PLACES) { fresh(); const r = await refusing(w, HUNG, () => ask(w, q, true, route), spare), p = T.stats().pages; out.push([r.status, r.storageHung, p.refused, p.busy]); await page(w, line - 40, line); } return J(out); };
    const DOORS = [["(e.code === 'transcript_reader_restarting') { unread(e); return readerRefused(e); } paged('refused');", "(e.code === 'transcript_reader_restarting') { paged('busy'); return readerRefused(e); } paged('refused');"], ["(e.code === 'transcript_reader_restarting') { unread(e); return readerRefused(e); } paged(causeOf(e)", "(e.code === 'transcript_reader_restarting') { paged('busy'); return readerRefused(e); } paged(causeOf(e)"]].map(([a, b]) => [a.replace('(e.code', '(e && e.code'), b.replace('(e.code', '(e && e.code')]);
    const each = await places(), eachRed = await places(routes('page-doors', [['const PAGE_WAIT_MS = 500;', 'const PAGE_WAIT_MS = 60000;']], DOORS));
    ok(each === '[[503,true,1,0],[503,true,1,0],[503,true,1,0]]' && eachRed === '[[503,true,1,0],[503,true,0,1],[503,true,0,1]]', 'a storage that hung is a page refused at each of the three places where the route asks the file; RED (the later two take it for a start): there it reads as one', { each, eachRed });
    const left = await born(chat(N6), { at: (i, x) => { if (i % 50 === 13) KEPT_BY_NONE['a record no table knows'](x, i); } }); seams(T, { window: marksFor(left, 150) }); await T.trim(left.session, left.sid); const end = left.session._historyFloor.line; fresh();
    LIVE.delete(left.sid); const alone = await page(left, end - 40, end), bareOf = T.stats().pages; ok(alone.ownCards === 'unread' && bareOf.asked === 1 && bareOf.bare === 1 && off() === null, 'what a window asks whose session ended is counted too: its page came, without the cards kept beside the list', { alone: alone.ownCards, bareOf });
    // …and by the cards a page names (its file moved, or it knows no line): none of them in the file, the topmost ones not in it; and a line of another file
    const NOBODY = '7c000000-0000-4000-8000-0000000000aa', top = w.list()[0].uuid, how = async (q) => { fresh(); const r = await ask(w, { count: '20', ...q }, true, HUB4), p = T.stats().pages; return [r.anchor || r.refused || (r.messages || []).length > 0, r.missing || 0, Object.entries(p).filter(([, n]) => n).map(([k, n]) => `${k} ${n}`).join(', '), off()]; };
    const named = { none: await how({ before: NOBODY }), top: await how({ before: `${NOBODY},${top}` }), all: await how({ before: top }), moved: await how({ endLine: String(line), file: 'another' }) };
    ok(J(named) === J({ none: ['unplaced', 0, 'asked 1, refused 1', 'page'], top: [true, 1, 'asked 1, deeper 1', null], all: [true, 0, 'asked 1', null], moved: ['file-moved', 0, 'asked 1, moved 1', null] }), 'none of the cards a page names stands in the file: the trim stops at once; the topmost of them alone, or a line of another file: counted, and the page goes on', named);
  });

  console.log('§5 IT STOPS BY ITSELF');
  await section(async () => {
    /** three long conversations and the switch on; `scene(ws)` lays a fault → what stopped it, whom it cut in that pass, and whom a pass, or an hour of the rehearsal, still touches afterwards */
    const stops = async (scene, of = T, set = {}) => {
      const ws = [await loaded(chat(N6), { from: 20 }), await loaded(chat(N6), { from: 20 }), await loaded(chat(N6), { from: 20 }), await loaded(chat(N6), { from: 20 })], step = FL.cutHead;
      hub.live.clear(); for (const w of ws) hub.live.set(w.sid, w.session); hub.on = true; seams(of, { window: marksFor(ws[0], 150), ...set });
      const cut = () => ws.map((w) => (w.session._historyFloor ? 1 : 0)).join('');
      try { scene(ws, step); await minutes(of, 1); } finally { FL.cutHead = step; }
      const first = cut(), off = of.stats().off, said = hub.lines.filter((l) => l.includes('it stops by itself')); const on = await minutes(of, 2); hub.on = false; const quiet = await minutes(of, of.HOUR - 3);
      const line = hub.lines.filter((l) => l.includes('the last hour')).pop() || '';
      return { off, first, after: cut(), ran: on.concat(quiet).filter(Boolean).length, said, hour: line.slice(line.lastIndexOf(';') + 2) };
    };
    const threw = await stops((ws, step) => { let k = 0; FL.cutHead = (...a) => { if (k++ === 0) throw Object.assign(new Error('a word of a person'), { code: 'EIO' }); return step(...a); }; });
    ok(J(threw) === J({ off: 'threw', first: '0000', after: '0000', ran: 0, said: ['[history-trim] it stops by itself, till the hub starts again: a step threw (EIO)'], hour: 'it stopped by itself: a step threw' }), 'a step that throws is the last: no other conversation is cut or rehearsed; one line says it, by the error\'s code, and the hour\'s says it again', threw);
    // …and a REHEARSED step that throws, which is the one that can while the switch is off: no other is rehearsed, and none is cut when it is put on. A conversation that throws beside the steps is counted, and the next one has its turn
    const dryThrew = async (of = T) => { const ws = [await loaded(chat(N6), { from: 20 }), await loaded(chat(N6), { from: 20 })], step = FL.cutHead; let k = 0; hub.live.clear(); for (const w of ws) hub.live.set(w.sid, w.session); hub.on = false; seams(of, { window: marksFor(ws[0], 150) }); FL.cutHead = () => { k++; throw Object.assign(new Error('a word of a person'), { code: 'EIO' }); };
      let ran; try { ran = await minutes(of, of.BEGIN + 5); } finally { FL.cutHead = step; } const at = of.stats().off, said = hub.lines.slice(); await minutes(of, of.HOUR - of.BEGIN - 5); const line = hub.lines.at(-1); hub.on = true; const then = await minutes(of, 3); return { off: at, steps: k, ran: ran.filter(Boolean).length, said, line: line.slice(line.lastIndexOf(';') + 2), then: then.some(Boolean), whole: ws.every((w) => !w.session._historyFloor) }; };
    const dt = await dryThrew(); ok(J(dt) === J({ off: 'threw', steps: 1, ran: 1, said: ['[history-trim] it stops by itself, till the hub starts again: a step threw (EIO)'], line: 'it stopped by itself: a step threw', then: false, whole: true }), 'a rehearsed step that throws is the last of both: one line by the error\'s code, no other rehearsed, and with the switch on none is cut', dt);
    const goesOn = await dryThrew(MUTE('threw-goes-on', [["catch (e) { r = { refused: 'threw' }; quit('threw', (e && (e.code || e.name)) || 'an error'); }", "catch { r = { refused: 'threw' }; }"]]));
    ok(goesOn.off === null && goesOn.steps === 2 && goesOn.said.length === 0 && goesOn.then && !goesOn.whole, 'RED (the throw is a word like any): the next one is rehearsed, nobody is told, and with the switch on it cuts', goesOn);
    const badOf = async (of = T) => { const w = await loaded(chat(N6), { from: 20 }); hub.live.clear(); hub.live.set('bad', { get _normalizer() { throw new Error('a store'); } }); hub.live.set(w.sid, w.session); hub.on = false; seams(of, { window: marksFor(w, 150), clock: () => 0 }); await minutes(of, of.BEGIN + 2); const r = of.stats().round; return [r.could, J(r.stops), of.stats().off]; }, bad = await badOf(), badRed = await badOf(MUTE('throws-on', [["await trim(session, sid, trial).catch(() => 'threw')", 'await trim(session, sid, trial)']]));
    ok(J(bad) === J([1, '{"threw":1}', null]), 'a conversation that throws beside the steps is counted by its word, the next one is rehearsed, and nothing stops', bad);
    ok(J(badRed) === J([0, '{}', null]), 'RED (its throw ends the minute): each minute begins with it again, and no other is ever rehearsed', badRed);
    const deaf = (ws) => { ws[1].mm().onOp((op) => { if (op.op === 'historyFloor') throw Object.assign(new Error('a word of a person'), { code: 'EPIPE' }); }); };
    const untold = await stops(deaf);
    ok(untold.off === 'untold' && untold.first === '1100' && untold.after === '1100' && untold.ran === 0 && J(untold.said) === J(['[history-trim] it stops by itself, till the hub starts again: a page did not hear of a step (EPIPE)']), 'a cut whose word a page did not hear is the last', untold);
    // each step over the bound, and no nearer place: one a conversation
    let t = 0; const slow = await stops(() => { }, T, { portion: 60, clock: () => (t += 60) });
    ok(slow.off === 'slow' && slow.first.replace(/0+$/, '').length < 4 && slow.after === slow.first && slow.ran === 0 && slow.said[0].endsWith('3 steps within a day held the loop past 50 ms'), 'the third step within a day that holds the loop past the bound is the last', slow);
    // …but three on three days are not
    const days = async (gap) => { const ws = [await loaded(chat(N6), { from: 20 }), await loaded(chat(N6), { from: 20 }), await loaded(chat(N6), { from: 20 })]; let s = 0; hub.on = true; seams(T, { window: marksFor(ws[0], 150), portion: 1000, clock: () => (s += 60) }); for (const w of ws) { await T.trim(w.session, w.sid); s += gap; } return [T.stats().off, T.stats().slow]; };
    const near = await days(0), far = await days(86400000);
    // THE REHEARSAL's OWN SLOW STEPS: nothing leaves a rehearsed list, so the same step is slow each hour. A conversation is one of the three, once a day, and what they end is the rehearsal
    const dry = async (n, of = T) => {
      const ws = []; for (let i = 0; i < n; i++) ws.push(await loaded(chat(N6), { from: 20 }));
      let s = 0; hub.live.clear(); for (const w of ws) hub.live.set(w.sid, w.session); hub.on = false; seams(of, { window: marksFor(ws[0], 150), portion: 60, clock: () => (s += 60) });
      const hours = []; for (let h = 0; h < 4; h++) { await minutes(of, of.BEGIN + n); const r = of.stats().round; hours.push(r ? [r.asked, r.slow > 0, r.rested] : null); await minutes(of, of.HOUR - of.BEGIN - n); }
      const quiet = [of.stats().still, of.stats().off, hub.lines.filter((l) => l.includes('the rehearsal stopped by itself') && !l.includes('the last hour')).length]; hub.on = true; await minutes(of, 1); const cut = ws.filter((w) => w.session._historyFloor).length;
      return { hours, quiet, cut };
    };
    const one = await dry(1), all3 = await dry(3), each = await dry(1, MUTE('each-hour', [['      if (session && slowAt.has(session) && clock() - slowAt.get(session) < DAY_MS) {', '      if (false) {']]));
    ok(J(one) === J({ hours: [[1, true, 0], [0, false, 1], [0, false, 1], [0, false, 1]], quiet: [false, null, 0], cut: 1 }), 'one conversation with slow steps is rehearsed once that day, and is no three; the trim itself is not stopped by it', one);
    ok(all3.hours[0][0] === 3 && all3.hours.slice(1).every((h) => h === null) && J(all3.quiet) === '[true,null,1]' && all3.cut >= 1, 'three of them within a day end the rehearsal, with one line; the trims count their own', all3);
    ok(each.quiet[0] === true, 'RED (measured again each hour): the same step of the same conversation is three', each);
    // …also where somebody's load comes behind its slow step: it is not asked a second and a third time that day, and is no three
    const met = async (of = T) => loading(async (busy) => { const w = await loaded(chat(N6), { from: 20 }), step = FL.cutHead; let s = 0; hub.live.clear(); hub.live.set(w.sid, w.session); hub.on = false; seams(of, { window: marksFor(w, 150), portion: 60, clock: () => (s += 60) });
      FL.cutHead = (...a) => { const r = step(...a); busy.on = true; return r; }; try { await minutes(of, of.BEGIN - 1); for (let i = 0; i < 3; i++) { busy.on = false; await minutes(of, 1); } } finally { FL.cutHead = step; } const { still, round } = of.stats(); return [still, round.putOff, round.rested]; });
    const metOnce = await met(), metThrice = await met(MUTE('noted-late', [['      if (trial.slow) slowAt.set(session, clock());   // before any return: asked three times, it is one\n', '']]));
    ok(J(metOnce) === '[false,1,1]' && metThrice[0] === true, 'a load behind its slow step: it is left alone for the day all the same; RED (not noted before the return): three times the same one ends the rehearsal', { metOnce, metThrice });
    ok(J(near) === '["slow",3]' && far[0] === null && far[1] >= 3, 'three of them on three days are not', { near, far });
    // the older pages above a cut, by how each was answered; and what is no fault of a cut's
    const HOWS = [null, 'late', 'busy', 'moved', 'deeper', 'bare', 'refused', 'none', 'lost'], cutAt = () => ({ _historyFloor: { at: 1 } }), by = (session, how, again = false, between = undefined) => { let t0 = 0; seams(T, { clock: () => t0 }); T.paged(session, how); if (between !== undefined) T.paged(session, between); if (again) { t0 = T.AGAIN_MS; T.paged(session, how); } return T.stats().off; };
    ok(J(HOWS.map((how) => by(cutAt(), how))) === J([null, null, null, null, null, null, null, null, 'page']) && J(HOWS.map((how) => by(cutAt(), how, true))) === J([null, null, null, null, null, null, 'page', 'page', 'page']), 'a page above a cut whose cards its file has not stops it at once; one not given for a cause that may pass, when it is not given a minute later either; no other does');
    ok(by(cutAt(), 'refused', true, null) === null && by(cutAt(), 'refused', true, 'busy') === 'page' && HOWS.every((how) => by({}, how, true) === null && by(null, how, true) === null), '…nor one with a page given in between, nor any above a list that was never cut');
    // RED: the word is said and nobody asks for it
    const goes = await stops(deaf, MUTE('goes-on', [['if (stopped || off || !isOn() || loadBusy()) break;', 'if (stopped || !isOn() || loadBusy()) break;'], ["const goes = () => !stopped && !off && (trial", "const goes = () => !stopped && (trial"], ['const go = off ? null : on ? pass', 'const go = on ? pass']]));   // stale-pins: kept — the red copy's own line, as it was before the trim could stop by itself
    ok(goes.off === 'untold' && goes.first === '1111', 'RED (said, and nobody asks): the pass goes on over the others', goes);
  });

  console.log('§6 THE PILE BESIDE THE LIST');
  await section(async () => {
    // one conversation a kind, and one of all: three hundred turns (1 500 records), the kind told once a turn; how much of what would leave stands beside the list as it is
    const TURNS = 300, all = Object.entries(KEPT_BY_NONE), rows = [];
    const scene = async (name, tells) => {
      const w = await born(chat(TURNS * 5), { at: (i, x) => { if (i % 5 === 3) for (const tell of tells) tell(x, i); } }), n = w.list().length, held = weightOf(w.list());
      hub.on = false; seams(T, { window: marksFor(w, 150), clock: () => 0 }); const trial = T.trialOf(); await T.trim(w.session, w.sid, trial);
      rows.push({ name, cards: trial.cards, chars: trial.chars, beside: trial.beside, besideChars: trial.besideChars, n, held });
    };
    for (const [name, tell] of all) await scene(name, [tell]);
    await scene('all of them, each turn', all.map(([, tell]) => tell));
    await scene('none', []);
    for (const r of rows) console.log(`  · ${r.name}: ${r.beside} of ${r.cards} cards that would leave stand beside the list, ${Math.round(r.besideChars / 1024)} K of ${Math.round(r.chars / 1024)} K characters (${r.chars ? Math.round(r.besideChars * 100 / r.chars) : 0} %)`);
    const none = rows.at(-1), whole = rows.at(-2);
    await scene('the first record said again as it was, each turn', [SAID_AGAIN]); const again = rows.pop();
    ok(again.beside === 1 && again.cards - none.cards < 5, 'the program\'s first record, said again each turn as it was, makes no pile: its one card (主开发 r18270)', again);
    ok(none.beside === 0 && none.cards > TURNS * 2 && rows.slice(0, -2).every((r) => r.beside > TURNS / 2 && r.besideChars < r.chars) && whole.beside > TURNS / 2 * all.length, 'the pile grows by what the stream told and no file nor store gives back, a card each, and by nothing else', rows.map((r) => [r.name, r.beside, r.cards]));
    ok(rows.every((r) => r.chars < 100 * M), 'a premise: these conversations are made up, and small beside the hub\'s marks');
  });

  console.log('§7 A FILE THAT DOES NOT ANSWER');
  await section(async () => {
    /** while `fn` runs, a look into one of these files runs out its bound at once, as the pool says it (src/safe-fs.js), and no thread is parked for it; `sent`: the looks that went into them */
    const silent = async (fps, fn) => { const real = pool.call, sent = []; pool.call = (op, p, o) => (o && o.lane === 'look' && op !== 'ready' && p && fps.has(p.fp) ? (sent.push(p.fp), Promise.reject(Object.assign(new Error('late'), { status: 503, safeFsTimeout: true, deadline: true }))) : real.call(pool, op, p, o)); try { return await fn(sent); } finally { pool.call = real; } };
    const some = async (n) => { const ws = []; for (let i = 0; i < n; i++) ws.push(await loaded(chat(N6), { from: 20 })); hub.live.clear(); for (const w of ws) hub.live.set(w.sid, w.session); hub.on = false; return ws; };
    /** the hours of a night over four long ones: how many looks each sent, whether it ended early, and what it says */
    const night = async (hours, of = T) => { const ws = await some(4); seams(of, { window: marksFor(ws[0], 150), clock: () => 0 }); const out = [];
      await silent(new Set(ws.map((w) => w.fp)), async (sent) => { for (let h = 0; h < hours; h++) { const n = sent.length; await minutes(of, of.BEGIN + 5); const r = of.stats().round; out.push([sent.length - n, r.ended, r.left.length]); await minutes(of, of.HOUR - of.BEGIN - 5); } out.push(new Set(sent).size === sent.length); }); return { ws, out, line: hub.lines[0] || '' }; };
    const dark = await night(4);
    ok(J(dark.out) === J([[2, true, 2], [1, true, 3], [1, true, 3], [0, false, 0], true]) && dark.ws.every((w) => !w.session._historyFloor), 'a storage that is silent for a night: the second file in a row that does not answer ends the hour, the next hours\' first one too, and no file is looked at twice', dark.out);
    ok(dark.line.includes(' not cut for: its file could not be read (2); it ended early, for 2 files in a row did not answer (counted over the hours); 2 not reached'), 'the hour\'s line says so', dark.line);
    // the storage answers again: a read of a file that was answered lets its conversation be rehearsed; the others wait for theirs
    const [a] = dark.ws; await CX.jsonlGapInfoAsync(a.fp, null, { always: true }); await minutes(T, T.BEGIN + 5); const dawn = T.stats().round;
    ok(dawn.could === 1 && J(dawn.stops) === '{"look-held":3}' && !dawn.ended, 'a read of one of them that was answered: that one is rehearsed again', { ...dawn, left: dawn.left.length });
    await minutes(T, T.HOUR - T.BEGIN - 5); const after = hub.lines.at(-1);
    ok(after.includes('not cut for: its file did not answer before, and is not asked again until a read of it was answered (3); 0 not reached'), '…and the line says of the others that they were not asked, not that their files were silent this hour', after);
    const again = async (of) => {
      const [w] = await some(1), folds = CX.transcriptFoldsAsync; if (of !== CX) { of._setTranscriptPoolForTest(pool); CX.transcriptFoldsAsync = of.transcriptFoldsAsync; } seams(T, { window: marksFor(w, 150), clock: () => 0 });
      try { await silent(new Set([w.fp]), () => minutes(T, T.HOUR)); await of.jsonlGapInfoAsync(w.fp, null, { always: true }); await minutes(T, T.BEGIN); const r = T.stats().round; return [r.could, J(r.stops)]; } finally { CX.transcriptFoldsAsync = folds; if (of !== CX) of._setTranscriptPoolForTest(null); }
    };
    const lifted = [await again(CX), await again(MUT.load('src/adapters/codex.js', changed('src/adapters/codex.js', [['_lookHeld.delete(fp); _trialHeld.delete(fp); if (_lookOut', '_lookHeld.delete(fp); if (_lookOut']], 'never-lifted'), 'never-lifted'))];
    ok(J(lifted) === J([[1, '{}'], [0, '{"look-held":1}']]), 'one alone, silent for an hour and read in the next: rehearsed; RED (an answered read lifts nothing): held till the hub starts again', lifted);
    const heedless = await night(1, MUTE('to-its-end', [["      r.ended = trial.file === 'silent' && silent >= SILENT_MOST;\n", '']]));
    ok(J(heedless.out[0]) === '[4,false,0]', 'RED (it goes on): a thread for every conversation, in the one hour', heedless.out);
    // not two IN A ROW: one that answers stands between them
    const ws = await some(4); seams(T, { window: marksFor(ws[0], 150), clock: () => 0 }); const mixed = await silent(new Set([ws[0].fp, ws[2].fp]), async (sent) => { await minutes(T, T.BEGIN + 5); const r = T.stats().round; return [sent.length, r.ended, r.could, r.left.length]; });
    ok(J(mixed) === '[2,false,2,0]', 'one that answers between two that do not: the hour goes to its end', mixed);
    // …AND ONE THAT NOBODY LOOKED INTO IS NO ANSWER (主开发 r18274): between two that are silent stands one the reader holds, or one that has no place to look from. The second silent one ends the hour all the same
    const between = async (make, of = T) => { const ws = await some(4); make(ws[1]); seams(of, { window: marksFor(ws[0], 150), clock: () => 0 }); return silent(new Set([ws[0].fp, ws[2].fp]), async (sent) => { await minutes(of, of.BEGIN + 5); const r = of.stats().round; return [sent.length, r.ended, J(r.stops), r.left.length]; }); };
    const HELD = (w) => { CX._lookForTest().trial.set(w.fp, 1); }, NOWHERE = (w) => { w.session._residentStart = null; }, placeless = new WeakSet(), firstOf = FL.firstOfRecord, NOPLACE = (w) => { for (const m of w.list()) placeless.add(m); };
    FL.firstOfRecord = (m) => !placeless.has(m) && firstOf(m);   // a list in which no record's first card stands by itself
    const unasked = [await between(HELD), await between(NOWHERE), await between(NOPLACE)], ANY = await between(NOWHERE, MUTE('any-counts', [["silent = trial.file === 'silent' ? silent + 1 : trial.file ? 0 : silent;", "silent = trial.file === 'silent' ? silent + 1 : 0;"]]));
    ok(J(unasked) === J([[2, true, '{"not-read":2,"look-held":1}', 1], [2, true, '{"not-read":2,"no-stamp":1}', 1], [2, true, '{"not-read":2,"no-place":1}', 1]]) && ANY[1] === false, 'a file nobody looked into between two that do not answer: the hour ends at the second; RED (taken for an answer): it goes on', { unasked, ANY });
    const minute = async (of = T) => { const ws = await some(2); NOPLACE(ws[0]); seams(of, { window: marksFor(ws[0], 150), clock: () => 0 }); return walks(async (at) => { await minutes(of, of.BEGIN); const r = of.stats().round; return [at.n, J(r.stops), r.could]; }); };
    const spared = await minute(), spent = await minute(MUTE('asked-for-nothing', [["  if (!places.length) return toNoEnd('no-place');   // …and its file is not asked\n", '']])); FL.firstOfRecord = firstOf;
    ok(J(spared) === '[1,"{\\"no-place\\":1}",1]' && J(spent) === '[1,"{\\"no-place\\":1}",0]', 'a list with no place to begin at asks its file for nothing: the next one has that minute; RED (asked for none): the minute is spent on it', { spared, spent });
    // A LIST OF WHICH NOBODY KNOWS WHERE IT BEGINS IN ITS FILE, whose cards know no line (a chat that was begun by `--continue`): that is what is said of it, rehearsed and trimmed, and not what its file has
    const unseated = async (on) => { const [w] = await some(1); w.session._residentStart = null; for (const m of w.list()) m.srcLine = null; hub.on = on; seams(T, { window: marksFor(w, 150), clock: () => 0 }); await minutes(T, on ? 1 : T.BEGIN); const s = on ? T.stats() : T.stats().round; if (!on) await minutes(T, T.HOUR - T.BEGIN); return [J(s.stops), on || hub.lines.at(-1).includes('not cut for: where it begins in its file is not known (1);')]; };
    const words = LINES.UNREAD, known = [await unseated(false), await unseated(true)]; let guessed; try { LINES.UNREAD = words.slice(0, 3); guessed = await unseated(true); } finally { LINES.UNREAD = words; }
    ok(known.every((r) => J(r) === J(['{"no-stamp":1}', true])) && guessed[0] === '{"not-in-file":1}', 'one of which nobody knows where it begins in its file is said to be that; RED (its word not known here): a message its file has no record of', { known, guessed });
    // THE READER's THREAD THAT NEVER COMES UP (its own program stands on the storage that is silent): it is parked like any, so it is counted like any, and no file is held for it
    const unborn = async (of = CX) => { const ws = await some(4); seams(T, { window: marksFor(ws[0], 150), clock: () => 0 }); let n = 0; const real = pool.call, folds = CX.transcriptFoldsAsync; if (of !== CX) of._setTranscriptPoolForTest(pool); CX.transcriptFoldsAsync = of.transcriptFoldsAsync;
      pool.call = (op, p, o) => (o && o.lane === 'look' && op === 'ready' ? (n++, Promise.reject(Object.assign(new Error('late'), { status: 503, safeFsTimeout: true, deadline: true }))) : real.call(pool, op, p, o));
      try { await minutes(T, T.BEGIN + 5); } finally { pool.call = real; CX.transcriptFoldsAsync = folds; if (of !== CX) of._setTranscriptPoolForTest(null); } const r = T.stats().round; return [n, r.ended, ws.some((w) => CX._lookForTest().trial.has(w.fp))]; };
    const MUTEREADY = MUT.load('src/adapters/codex.js', changed('src/adapters/codex.js', [['.catch((e) => { if (e && e.deadline === true) e.silent = true; throw e; });', ';']], 'ready-mute'), 'ready-mute'), up = [await unborn(), await unborn(MUTEREADY)];
    ok(J(up) === J([[2, true, false], [4, false, false]]), 'a thread of the reader that never comes up, twice in a row: the hour is over, and no file is held; RED (it says nothing): one more for every long conversation', up);
    // A TURN's END looks into such a file all the same, once: it is held for the rehearsals alone
    const [first] = ws, bare = (w, from) => { const m = w.list().find((x, i) => i >= from && x.role === 'assistant' && Number.isInteger(x.srcLine)); m.srcLine = null; return m; };
    /** a turn's end, to the end of what it asks of the file */
    const turnEnd = async (w) => { const real = CX.transcriptFoldsAsync; let asked = null; CX.transcriptFoldsAsync = (...a) => (asked = real(...a)); try { LINES.turnEnded(w.session); await Promise.resolve(asked).catch(() => { }); for (let i = 0; i < 4; i++) await new Promise((r) => setImmediate(r)); return !!asked; } finally { CX.transcriptFoldsAsync = real; } };
    bare(first, 440); const ends = await silent(new Set([first.fp]), async (sent) => { const n = []; for (let i = 0; i < 2; i++) n.push(await turnEnd(first), sent.length); return n; });
    ok(J(ends) === '[true,1,true,1]', 'the turn\'s end of a conversation whose rehearsal met the silence sends its own look, and then none till a read of the file was answered', ends);
    // ONE LOOK, NOT TWO: a line is missing above the place, and the look for it was not read: it does not go on to the places
    const twoLooks = async (of = T) => { const [w] = await some(1); bare(w, 300); seams(of, { window: marksFor(w, 150), clock: () => 0 }); return silent(new Set([w.fp]), (sent) => walks(async (at) => { await minutes(of, of.BEGIN); return [sent.length, at.n, J(of.stats().round.stops)]; })); };
    const single = await twoLooks(), second = await twoLooks(MUTE('asks-on', [['  if (trial && unread()) return unread();   // …and is not asked for the places either\n', '']]));
    ok(J(single) === J([1, 0, '{"not-read":1}']) && second[1] === 1, 'a file whose look for a missing line was not read is not asked for the places; RED (asked on): it is', { single, second });
    // THAT IT IS A REHEARSAL's LOOK is said to the reader itself, for the lines and for the places; a trim's holds the file as any
    const handed = async (on) => { const [w] = await some(1), real = CX.transcriptFoldsAsync, said = []; bare(w, 300); hub.on = on; seams(T, { window: marksFor(w, 150), clock: () => 0 }); CX.transcriptFoldsAsync = (fp, b, q, s, o) => { if (q && q.kind === 'keysAt') said.push([o && o.background, o && o.holds]); return real(fp, b, q, s, o); }; try { await minutes(T, on ? 1 : T.BEGIN); return J(said); } finally { CX.transcriptFoldsAsync = real; } };
    const DROPS = MUT.load('src/server/card-lines.js', changed('src/server/card-lines.js', [['left: true, over, looked, holds })', 'left: true, over, looked })'], ['null, { background: true, holds }))', 'null, { background: true }))']], 'holds-dropped'), 'holds-dropped');
    const word = [await handed(false), await handed(true)], own = [LINES.linesLeft, LINES.recordsAt]; let dropped; Object.assign(LINES, { linesLeft: DROPS.linesLeft, recordsAt: DROPS.recordsAt }); try { dropped = await handed(false); } finally { [LINES.linesLeft, LINES.recordsAt] = own; }
    ok(J(word) === J(['[[true,false],[true,false]]', '[[true,true],[true,true]]']) && !dropped.includes('false'), 'both asks of a rehearsal say to the reader that nobody but a rehearsal wants them, a trim\'s do not; RED (not handed on): they hold the file for the turn\'s ends', { word, dropped });
  });
} catch (e) { ok(false, `the suite threw: ${e && e.stack}`); } finally { try { pool.close(); } catch { } }
report();
