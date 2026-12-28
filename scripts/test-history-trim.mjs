#!/usr/bin/env node
// test-history-trim — THE HUB LETS THE OLDEST CARDS OF A LONG CONVERSATION GO (src/server/history-trim.js; E8 cut (ii), unit 14; 主开发 r17547, r17699, r17826; lane lg-vault-file).
// The step that cuts, with its verdicts, is test-history-floor's; here: when it is asked, how far, in what portions, and what it asks of the file before.
//   §1 WHO IS NOT CUT, each by its word: the switch off, a paired machine's, an agent whose cards name no record, a page that cannot read about a floor, a rewind on its way, one that holds less than the mark (weighed
//      once, not each minute; and what a list was fed is no bound of what it holds)
//   §2 DOWN TO THE NEWEST PART, for a list loaded from its file's tail, one loaded whole and one told live, none of whose cards knows its line yet: what stays is at least `keep`, begins at a turn's own first card,
//      and the older pages and the list are the conversation that was never cut; the kept reading and the search index are told
//   §3 IN PORTIONS, a turn of the loop each: they grow while a step is quick and follow the time it took where it was not, one over the bound with no smaller one to be had ends the pass; and how long a step holds the loop over
//      a hundred thousand cards (printed)
//   §4 WHAT ENDS IT ABOVE THAT: a call that still runs, the last turn, what the search index was not sent; each gone, the next pass goes on. A place is no card that hangs together with the one above it
//   §5 WHAT CHANGES MEANWHILE: a page without the word, the switch, the hub's stop, a list read anew, a place the file does not know, a step that throws, one that names a card that stays, a batch the search index refused; a conversation whose file is
//      read to no end is left alone, longer each time; one that throws takes nobody's turn, and somebody who waits for a conversation goes before all of them
//   §6 THE HUB's OWN WIRING: the memory census's minute asks for the pass and tells the kept reading where a floor is, the socket's part hands the trim the live conversations and the switch, the hub's stop
//      reaches it; and the cards that left are held by nobody
//   The red copies stand beside their legs.
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import v8 from 'node:v8';
import vm from 'node:vm';
import { checker } from './lib/check.mjs';
import { J, mod, read, CWD, SS, N, FL, LINES, pool, KEPT_BY_NONE, MUT, changed, upward, when, uid, typed, said, call, result, chat, LONG, bytesTo, loaded, born, say, sigs, cardAt } from './lib/floor-hub.mjs';
import { T, MUTE, hub, deps, trimFacts, weightOf, marksFor, closeTo, floorsOf, uncut } from './lib/trim-hub.mjs';

const { ok, report } = checker(), HW = mod('src/history-weight.js'), HC = mod('src/history-census.js');
const section = async (fn) => { try { await fn(); } catch (e) { ok(false, `the section threw, its later legs did not run: ${e && e.stack}`); } };

/** one pass over this conversation alone, by these marks → the word that ended it */
const trim = async (w, { stay = 150, of = T, marks = marksFor(w, stay), ...seams } = {}) => { hub.owes.length = hub.facts.length = hub.lines.length = 0; of.seams({ window: marks, journal: (l) => hub.lines.push(l), ...seams }); return of.trim(w.session, w.sid); };
const N6 = 600, begins = (w) => w.list()[0].srcLine;
/** what is wrong with the older pages and then the list, against the conversation that was never cut */
const seamOf = async (w, W) => { const pages = await upward(w, w.session._historyFloor.line, 60, true), got = sigs(w, [...pages.flatMap((r) => r.messages || []), ...w.list()]), want = sigs(W, W.list()); return J(got) === J(want) ? [] : [got.length, want.length, want.find((s, i) => s !== got[i])]; };

try {
  console.log('§1 WHO IS NOT CUT');
  await section(async () => {
    const recs = chat(N6), w = await loaded(recs, { from: 20 }), n = w.list().length, words = {};
    hub.live.clear(); hub.live.set(w.sid, w.session);
    hub.on = false; T.seams({ window: marksFor(w, 150) });
    ok(T.isOn() === false && T.tick() === null && uncut(w, n), 'the switch off, as it ships: the first minutes of an hour ask nothing (from the tenth on: test-history-rehearsal)');
    hub.on = undefined; ok(T.isOn() === false, '…and where nobody ever set it');
    hub.on = true;
    w.session.host = 'machine-b'; words['other-machine'] = await trim(w); delete w.session.host;
    const own = w.session._normalizer, other = N.createMessageManager('codex', w.sid, {}); w.session._normalizer = other; words['no-record-ids'] = await trim(w, { marks: { keep: 1, trimAt: 2 } }); w.session._normalizer = own;
    w.session._historyLoaded = false; words['no-list'] = await trim(w); w.session._historyLoaded = true;
    w.session._rewindOut = { id: 'rq-1', at: Date.now() }; words['rewind-out'] = await trim(w); w.session._rewindOut = null;
    FL.markWordless(w.session, []); words['page-without-the-word'] = await trim(w); w.session._floorWordless = null;
    ok(Object.entries(words).every(([k, v]) => k === v) && Object.keys(words).length === 5 && uncut(w, n), 'each by its word, and its list is whole', words);
    // less than the mark: weighed once; asked again a minute later, nothing is walked, till it was told as much as it may still hold
    const weigh = HW.recordWeight, held = weightOf(w.list()), marks = { keep: held, trimAt: held + 2000 }, asked = [];
    let walks = 0; HW.recordWeight = (m, o) => { walks++; return weigh(m, o); };
    try {
      T.seams({ window: marks });
      for (let i = 0; i < 2; i++) { walks = 0; const why = await T.trim(w.session); asked.push([why, walks]); }
      say(w, typed(when(N6), 'a word more')); say(w, said(when(N6 + 1), 'msg_long', 'x'.repeat(5000))); walks = 0; asked.push([await T.trim(w.session), walks > 100]);
    } finally { HW.recordWeight = weigh; }
    ok(J(asked.slice(0, 2)) === J([['under', n], ['under', 0]]) && asked[2][1] === true, 'one that holds less than the mark is weighed to its end once, and not again before it was told what it may still hold', { asked, n, fed: w.mm().fedChars, marks });
    // WHAT A LIST WAS FED IS NO BOUND OF WHAT IT HOLDS: a card has names of its own, and some come from no record. One that was told less than the mark and holds more is cut all the same
    const lean = async (of = T) => { const x = await loaded(chat(N6), { from: 20 }), m = marksFor(x, 150); x.mm().fedChars = Math.round(m.trimAt * 0.7); return [await trim(x, { of, marks: m }), !!x.session._historyFloor]; };
    const more = await lean(), red = await lean(MUTE('fed-bound', [['PER_FED = 2;', 'PER_FED = 1;']]));
    ok(J(more) === '[null,true]', 'one that was fed less than the mark, whose cards hold more, is weighed and cut', more);
    ok(J(red) === '["under",false]', 'RED (what it was fed taken for a bound): it is never weighed', red);
    ok(HC.WINDOW.trimAt === 8 * 1048576 && HC.WINDOW.keep === 4 * 1048576, 'the hub\'s own marks are those of the reading over the cards', HC.WINDOW);
  });

  console.log('§2 DOWN TO THE NEWEST PART');
  await section(async () => {
    const lists = { 'loaded from its file\'s tail': (r) => loaded(r, { from: 20, lines: false }), 'loaded whole': (r) => loaded(r, { lines: false }), 'told live from its first message': (r) => born(r, { lines: false }) };
    for (const [name, make] of Object.entries(lists)) {
      const recs = chat(N6), W = await loaded(recs, { live: false }), w = await make(recs), n = w.list().length, marks = marksFor(w, 150), bare = w.list().filter((m) => !Number.isInteger(m.srcLine)).length;
      const why = await trim(w, { marks }), left = n - w.list().length, first = w.list()[0], bad = left ? await seamOf(w, W) : ['no cut'];
      ok(why === null && bare > n / 2 && left > 200 && w.list().length >= 150 && w.list().length <= 150 + 50 && weightOf(w.list()) >= marks.keep && w.session._historyFloor.at === left, `${name}: its cards learn their lines first, and it is cut to its newest part, no shorter than what is to be kept`, { why, bare, n, left, stay: w.list().length });
      ok(first.role === 'user' && Number.isInteger(first.srcLine) && first.srcLine % 5 === 0, `${name}: it begins at a turn's own first card`, first && first.srcLine);
      ok(bad.length === 0, `${name}: the older pages and then the list are the conversation that was never cut`, bad);
      ok(J(hub.facts) === J([w.conv]) && hub.owes.includes(w.session) && hub.lines.length === 1 && hub.lines[0].includes(`its oldest ${left} messages`), `${name}: the kept reading and the search index are told, and one line says it`, { facts: hub.facts, owes: hub.owes.length, lines: hub.lines });
      const again = await trim(w, { marks });
      ok(again === 'under' && w.list().length === n - left && hub.lines.length === 0, `${name}: asked again, it holds what it may`, again);
    }
    // THE BUDGET BY WHICH A HUB LETS WHOLE HISTORIES GO weighs a list by what it was fed, which never falls: it hears of a cut, and what the list is told later counts on top (主开发 r18227, c)
    const budget = async (of = T) => { const w = await loaded(chat(N6), { from: 20 }), weigh = () => HW.historyCensus([w.session]).chars, was = weigh(); await trim(w, { of }); const now = weigh(), held = weightOf(w.list()); say(w, said(when(N6 + 1), 'msg_more', 'y'.repeat(5000))); return { was, now, held, more: weigh() - now }; };
    const heard = await budget(), deaf = await budget(MUTE('budget-deaf', [['  mm.leftChars = Math.max(0, fed - holds - beside);\n', '']]));
    ok(heard.now === heard.held && heard.now < heard.was && heard.more >= 5000 && heard.more < 6000, 'behind a cut the budget of the loaded histories counts what the list still holds, and what is told later on top', heard);
    // …with what was kept beside the list, for that is in memory as well
    const told = await born(chat(N6), { at: (i, x) => { if (i % 50 === 13) KEPT_BY_NONE['a record no table knows'](x, i); } }); await trim(told); const beside = [...told.mm().olderDues.values()].filter((d) => d.c.type === N.KEPT_CARD).map((d) => d.c.card);
    ok(beside.length > 3 && HW.historyCensus([told.session]).chars === weightOf(told.list()) + weightOf(beside), 'the cards kept beside the list count with it', { n: beside.length, now: HW.historyCensus([told.session]).chars, list: weightOf(told.list()), beside: weightOf(beside) });
    ok(deaf.now === deaf.was && deaf.was > deaf.held, 'RED (not said beside the list): it counts all that was ever fed, and other conversations are let go for it', deaf);
    // by the minute's own road, over all that live
    const recs = chat(N6), a = await loaded(recs, { from: 20 }), b = await born(chat(N6)), small = await loaded(chat(LONG), { from: 20 });
    hub.live.clear(); for (const x of [a, small, b]) hub.live.set(x.sid, x.session);
    const na = a.list().length, ns = small.list().length; T.seams({ window: marksFor(a, 150), journal: () => { } });
    const p1 = T.tick(), p2 = T.tick(); await p1; const st = T.stats();
    ok(p1 && p1 === p2 && a.list().length < na && b.session._historyFloor && small.list().length === ns && st.passes === 1 && st.trims === 2, 'a minute\'s pass goes over all of them, one pass at a time, and leaves the short one alone', st);
    hub.live.clear();
  });

  console.log('§3 IN PORTIONS');
  await section(async () => {
    /** the floors of one trim, how many cards left at each, and which turn of the loop it was */
    const steps = async (of, seams) => {
      const w = await loaded(chat(1200), { from: 20 }), at = []; let turn = 0, go = true; const beat = () => { turn++; if (go) setImmediate(beat); }; setImmediate(beat);
      w.mm().onOp((op) => { if (op.op === 'historyFloor') at.push([op.historyFloor.at, turn]); });
      const why = await trim(w, { of, ...seams }); go = false;
      return { why, sizes: at.map(([x], i) => x - (i ? at[i - 1][0] : 0)), turns: new Set(at.map(([, t]) => t)).size === at.length };
    };
    const quick = await steps(T, { portion: 60, clock: () => 0 }), grown = quick.sizes.every((n, i) => i < 1 || i === quick.sizes.length - 1 || n > quick.sizes[i - 1] * 1.4);
    ok(quick.why === null && quick.sizes.length >= 3 && quick.sizes[0] <= 60 && grown && quick.turns, 'steps that take no time grow, each in a turn of the loop of its own', quick);
    let t = 0; const slow = await steps(T, { portion: 400, clock: () => (t += 40) });
    ok(slow.why === null && slow.sizes[0] > 300 && slow.sizes[0] <= 400 && slow.sizes[1] <= 200 && slow.sizes.at(-2) <= 110 && slow.sizes.length > quick.sizes.length && T.stats().portion === T.PORTION.least, 'a step that takes long makes the next one smaller, down to the least', slow);
    const red = await steps(MUTE('fixed', [['if (r.ok || next < portion) portion = next;', ';']]), { portion: 400, clock: () => (t += 40) });
    ok(red.sizes[1] > 300, 'RED (the portion left as it is): the next step is as large', red);
    // BY THE TIME A CARD COSTS (主开发 r18380 a): a clock that goes on by what the step before it cut. Its steps come to the time they are made for, whatever they began with, and none is twice that
    const priced = async (of, each, portion) => {
      const w = await loaded(chat(1200), { from: 20 }), step = FL.cutHead, took = []; let now = 0;
      FL.cutHead = (...a) => { const r = step(...a); if (r.ok) { took.push(r.gone * each); now += r.gone * each; } return r; };
      try { return { why: await trim(w, { of, portion, clock: () => now }), took: took.map((ms) => Math.round(ms)) }; } finally { FL.cutHead = step; }
    };
    const dear = await priced(T, 0.1, 60), cheap = await priced(T, 0.02, 60), blind = await priced(MUTE('by-count', [['ms > 0 ? Math.floor(cards * AIM_MS / ms) : Infinity', 'Infinity']]), 0.1, 60);
    ok(dear.why === null && dear.took.length > 5 && Math.max(...dear.took) < 25 && Math.max(...dear.took) >= 8 && cheap.took.length < dear.took.length && Math.max(...cheap.took) < 25, 'cards that cost much leave in more steps, and no step comes to 25 ms', { dear, cheap });
    ok(Math.max(...blind.took) >= 25, 'RED (twice as many each time, whatever it took): a step holds the loop past that', blind);
    // …and a conversation begins with no more than the first portion, whatever the one before it had come to
    const after = async (of) => { const a = await loaded(chat(1200), { from: 20 }), b = await loaded(chat(1200), { from: 20 }), at = []; b.mm().onOp((op) => { if (op.op === 'historyFloor') at.push(op.historyFloor.at); }); await trim(a, { of, portion: 60, clock: () => 0 }); const grew = of.stats().portion; await of.trim(b.session, b.sid); return { grew, first: at[0] }; };
    const anew = await after(T), kept = await after(MUTE('carried-on', [['  portion = Math.min(portion, first);   // another conversation\'s cards may cost more\n', '']]));
    ok(anew.grew > 200 && anew.first <= 60, 'the next conversation begins with the first portion again', anew);
    ok(kept.first > 60, 'RED (carried on): its first step takes what the last one\'s cards allowed', kept);
    // over the bound, and no nearer place to be had: the pass ends there, and it is counted
    const over = await steps(T, { portion: 60, clock: () => (t += 60) }), counted = T.stats().slow, on = await steps(MUTE('heedless', [['if (ms > HOLD_MS && k === 0)', 'if (false)']]), { portion: 60, clock: () => (t += 60), slowMost: Infinity });
    ok(over.why === 'slow' && over.sizes.length <= 2 && counted === over.sizes.length, 'a step over the bound with no nearer place ends the pass, and each over it is counted', { over, counted });
    ok(on.sizes.length > 3, 'RED (the bound not asked): step upon step holds the loop as long', on);
    // THE LOOP over a hundred thousand cards: ten lines' cards over and over, each with names of its own. Their places are said by hand: no file holds them
    const wide = await loaded(chat(LONG), { from: 20 }), block = wide.list().filter((m) => m.srcLine >= 60 && m.srcLine < 70), many = [], m9 = wide.mm();
    for (let k = 0; many.length < 100000; k++) for (const m of block) { const mid = m.meta && m.meta.msgId ? `${m.meta.msgId}_${k}` : null, tool = m.toolCallId ? `${m.toolCallId}_${k}` : null, uuid = m.uuid ? `${m.uuid.slice(0, 24)}${k.toString(16).padStart(8, '0')}${m.uuid.slice(32)}` : undefined; many.push({ ...m, id: `${wide.sid}:${tool ? `t:${tool}` : mid && /:m:/.test(m.id) ? `m:${mid}` : `u:${uuid}`}`, uuid, toolCallId: tool, meta: mid ? { ...m.meta, msgId: mid } : m.meta, srcLine: m.srcLine - 40 + k * 10 }); }
    m9.messages = many; m9.messageIndex = new Map(many.map((m) => [m.id, m])); m9.fedChars = 1e12;
    const real = LINES.recordsAt; LINES.recordsAt = async (s, ids) => ids.map((id) => ({ line: m9.messageIndex.get(id).srcLine, byte: bytesTo(wide.recs, 20), ino: wide.st.ino, dev: wide.st.dev }));
    // on a busy machine a step may pass the bound: the pass ends there, and the next minute's goes on; the mark stands close above what stays, so that no such pass leaves the list under it half-way
    const near = { ...marksFor(wide, 25000), trimAt: weightOf(many.slice(-26000)) };
    // THE REHEARSAL of the same trim before it, by its own road (the switch off, the minutes of an hour): how long it holds the loop, beside the trim. `slowMost`: a loaded machine's slow steps would end both
    const ms1 = (n) => Math.round(n * 10) / 10; let tried;
    hub.live.clear(); hub.live.set(wide.sid, wide.session); hub.on = false; T.seams({ window: near, journal: () => { }, slowMost: Infinity });
    try { for (let n = 1; n < T.BEGIN; n++) T.tick(); await T.tick(); tried = T.stats().round; } finally { hub.on = true; hub.live.clear(); }
    ok(tried.asked === 1 && tried.steps > 0 && tried.left.length === 0 && m9.messages.length === many.length && m9.messageIndex.size === many.length && !m9._leftRows && uncut(wide, many.length), 'a list of a hundred thousand cards, rehearsed: it stands as it was', { tried, stay: m9.messages.length });
    let why; try { why = await trim(wide, { marks: near, slowMost: Infinity }); for (let n = 0; why === 'slow' && n < 400; n++) why = await T.trim(wide.session, wide.sid); } finally { LINES.recordsAt = real; }
    const st = T.stats();
    console.log(`  · ${st.cards} of 100000 cards left in ${st.steps} steps: the longest held the loop ${ms1(st.longest)} ms (bound ${T.HOLD_MS}; the portion ended at ${st.portion}). Its rehearsal: ${tried.cards} cards in ${tried.steps} steps, the longest ${ms1(tried.longest)} ms, ${tried.slow} past the bound; the longest turn of its reading ${ms1(tried.turn)} ms`);
    ok(st.steps > 3 && m9.messages.length >= 25000 && m9.messages.length < 30000 && m9.messageIndex.size === m9.messages.length && wide.session._historyFloor.at === st.cards, 'a list of a hundred thousand cards is cut to its newest quarter, step by step (its time is printed, not judged)', { why, st, stay: m9.messages.length });
  });

  await section(async () => {
    // AN OLDER PAGE ABOVE SUCH A FLOOR, with cards laid on it that nothing gives back (a hook the stream told): «had the list that card?» goes through every row that left, so it is asked last, of the few the cheap questions leave (主开发 r18227, a)
    const ROWS = 25000, CARDS = 60, DUES = 40, END = 90, w = await loaded(chat(LONG), { from: 20 }), mm = w.mm(), rows = new (mod('src/history-rows.js').HistoryRows)({ lead: `${w.sid}:` });
    for (let i = 0; i < ROWS; i++) rows.stage({ id: `${w.sid}:u:f3000000-0000-4000-8000-${String(i).padStart(12, '0')}`, role: 'assistant', uuid: null }, 100 + i);
    rows.commit(); mm._leftRows = rows; mm.olderDues = new N.Dues();
    const hook = (id, i, more) => ({ id: `${w.sid}:${id}${i}`, role: 'system', ts: when(i), content: [{ type: 'system_info', text: 'a hook', hookData: { name: 'SessionStart', output: `the tide of ${i}` } }], ...more });
    for (let i = 0; i < DUES; i++) mm.olderDues.set(`${w.sid}:s${i}`, { id: `${w.sid}:s${i}`, c: { type: N.KEPT_CARD, card: hook('s', i) }, at: when(i), came: when(i), after: i, pos: i + 1, seat: i, told: true });
    // the page: sixty hooks of the file's own, an hour later each than those, but for the last three, which are three of them
    const page = Array.from({ length: CARDS }, (_, i) => hook('u:', i, { srcLine: i, ts: i < CARDS - 3 ? when(i + 1000) : when(i - CARDS + 3) }));
    const asked = (L) => { const find = rows.findId; let n = 0; rows.findId = function (...a) { n++; return find.apply(this, a); }; try { const t0 = performance.now(), r = L.ownCards(mm, page, { from: 0, to: CARDS, end: END }); return { n: n - DUES, cards: r.messages.length, ms: performance.now() - t0 }; } finally { delete rows.findId; } };   // one a due: was it taken back since
    const homes = MUT.write('src/card-homes.js', changed('src/card-homes.js', [['saysCut(c) && lineOf(c) === at : (cut ?', 'saysCut(c) && lineOf(c) === at : !knows(c.id) && (cut ?']], 'knows-first'), 'knows-first', { esm: false });   // stale-pins: kept — the red copy's own line, the order as it was
    const first = MUT.load('src/server/card-lines.js', changed('src/server/card-lines.js', [["const HOMES = require('../card-homes.js');", `const HOMES = require(${J(homes)});`]], 'knows-first'), 'knows-first');
    const last = asked(LINES), red = asked(first);
    console.log(`  · a page of ${CARDS} cards with ${DUES} kept beside the list, over ${ROWS} rows that left: ${last.n} of its cards were looked for among them, ${Math.round(last.ms * 10) / 10} ms; asked before the cheap questions, as it was: ${red.n}, ${Math.round(red.ms * 10) / 10} ms`);
    ok(last.n === 3 && last.cards === red.cards && last.cards === CARDS + DUES - 3, 'an older page looks for the few cards among the rows that left which could be one of its own', { last, red });
    ok(red.n > 1000, 'RED (asked first, as it was): for each card of the page and each one it lays', red);
  });

  console.log('§4 WHAT ENDS IT ABOVE THAT');
  await section(async () => {
    // a call that still runs: the list begins no lower than it. Its end comes: the next pass goes on
    const open = { 302: (t) => call(t, 'msg_open', 'toolu_open'), 303: (t) => said(t, 'msg_after', 'it runs still'), 304: (t) => typed(t, 'and now?') };   // no two answers one right behind the other: the program never writes that
    const running = async (of = T) => { const w = await loaded(chat(N6, open), { from: 20 }), marks = closeTo(w, 150), one = [await trim(w, { of, marks }), begins(w)]; w.mm().processLive(result(when(N6), 'toolu_open')); const two = [await trim(w, { of, marks }), begins(w)]; return [one, two]; };
    const run = await running();
    ok(run[0][1] > 220 && run[0][1] <= 302 && run[1][0] === null && run[1][1] > 380, 'a call that still runs stays, and what stands above it goes; it ends, and the next pass goes on to the newest part', run);
    // where so little stands above it that the file is not worth a look, it is asked again each minute, and nothing is read
    const high = await loaded(chat(N6, { 42: open[302], 43: open[303], 44: open[304] }), { from: 20 }), nh = high.list().length, look = LINES.recordsAt; let looks = 0; LINES.recordsAt = (...a) => { looks++; return look(...a); };
    let early; try { early = [await trim(high, { marks: closeTo(high, 150) }), await trim(high, { marks: closeTo(high, 150) }), uncut(high, nh), looks]; } finally { LINES.recordsAt = look; }
    ok(J(early) === '["still-open","still-open",true,0]', 'little above such a call: its word, and the file is not read', early);
    // the last turn, however long
    const long = chat(N6, Object.fromEntries(Array.from({ length: 399 }, (_, k) => [201 + k, (t) => (k % 2 ? result(t, `toolu_l${k - 1}`) : call(t, `msg_l${k}`, `toolu_l${k}`))]))), inTurn = async (of = T) => { const w = await loaded(long, { from: 20 }); return [await trim(w, { of, marks: closeTo(w, 120) }), begins(w), w.list().length]; };
    const last = await inTurn();
    ok(last[1] <= 200 && last[1] > 150, 'the last turn is never cut into, however long it is: the list begins at it, or above', last);
    // the search index: what it was not sent stays; asked to be sent, it goes at a later pass
    const s = await loaded(chat(N6), { from: 20 }), n = s.list().length, marks = closeTo(s, 150);
    hub.sent = () => 0; const none = [await trim(s, { marks }), uncut(s, n), hub.owes.length];
    hub.sent = () => s.mm().posOf(0) + 130; const part = [await trim(s, { marks }), n - s.list().length <= 130 && n - s.list().length > 70];
    hub.sent = () => Infinity; const rest = [await trim(s, { marks }), begins(s) > 380];
    ok(J(none) === '["little",true,1]' && J(part) === '[null,true]' && J(rest) === '[null,true]', 'what the search index was not sent yet stays: it is asked to take it, and the next pass goes on', { none, part, rest });
    // RED COPIES of these
    const bySearch = async (of) => { const w = await loaded(chat(N6), { from: 20 }); hub.sent = () => w.mm().posOf(130); try { await trim(w, { of, marks: closeTo(w, 150) }); return (w.session._historyFloor || { at: 0 }).at; } finally { hub.sent = () => Infinity; } };
    const reds = [await inTurn(MUTE('into-turn', [['lastTurn(mm.messages), ', '']])), await bySearch(T), await bySearch(MUTE('unsent', [[', mm.idxOf(sent));', ');'], ['    const sent = trial ? Infinity : SEARCH.sentTo(session); left = left.filter((p) => p.pos <= sent);\n', '']]))];
    ok(reds[0][1] > 250, 'RED (the last turn not looked for): the list begins inside it', reds[0]);
    ok(reds[1] > 0 && reds[1] <= 130 && reds[2] > 200, 'RED (the search index not asked): cards leave that it was never sent', reds.slice(1));
    // A PLACE NEVER HANGS TOGETHER WITH THE CARD ABOVE IT. A long turn: words and a call of one message on two lines, its result, over and over
    const triples = Object.fromEntries(Array.from({ length: 360 }, (_, k) => [101 + k, (t) => [said(t, `msg_p${k}`, `words ${k}`), call(t, `msg_p${k - 1}`, `toolu_p${k}`), result(t, `toolu_p${k - 1}`)][k % 3]]));
    const placed = async (of = T) => { const w = await loaded(chat(N6, triples), { from: 20 }), asked = []; LINES.recordsAt = async (s, ids) => { asked.push(...ids); return { said: 'not-read' }; }; try { await trim(w, { of, marks: closeTo(w, 60) }); } finally { LINES.recordsAt = look; }
      const at = asked.map((id) => w.list().findIndex((m) => m.id === id)); return { inTurn: at.filter((i) => w.list()[i].srcLine > 101 && w.list()[i].srcLine < 461).length, hang: at.filter((i) => FL.tied(w.list()[i], w.list()[i - 1])).length }; };
    const free = await placed(), hung = await placed(MUTE('tied', [[' || FLOOR.tied(list[i], list[i - 1])', '']]));
    ok(free.inTurn >= 3 && free.hang === 0, 'no place is asked for whose card hangs together with the one above it', free);
    ok(hung.hang > 0, 'RED (not looked at): a place is asked for that the step can only refuse', hung);
    // …nor any below a card that stays wherever it stands, by the keeper's own word: one of the part above the list's begin, which has no place in the order of the rows
    const stood = async (F = FL) => { const w = await loaded(chat(N6), { from: 20 }), at = 260, m = w.list()[at], keeper = FL.keeper, asked = []; m.saidAbove = true; FL.keeper = F.keeper; LINES.recordsAt = async (s, ids, ...a) => { asked.push(...ids.map((id) => w.list().findIndex((x) => x.id === id))); return look(s, ids, ...a); };
      try { const why = await trim(w), st = T.stats(); return [why, J(st.short), w.list().includes(m), Math.max(...asked) <= at]; } finally { LINES.recordsAt = look; FL.keeper = keeper; } };
    const stays = await stood(), low = await stood(MUT.load('src/server/history-floor.js', changed('src/server/history-floor.js', [["    if (m.saidAbove === true) return 'no-row';", "    if (false) return 'no-row';"]], 'keeps-not'), 'keeps-not'));
    ok(J(stays) === J([null, '{"no-row":1}', true, true]), 'a card that has no place in the order of the rows: the list is cut as far as it, by that word, and no place below it is asked of the file', stays);
    ok(low[2] === true && low[3] === false, 'RED (the keeper does not know it): the file is asked for places that the step can only refuse', low);
    // MORE CARDS WITHOUT A LINE THAN ONE ASK TAKES: they are asked for in rounds, in the same pass
    const rounds = async (of = T) => { const w = await born(chat(1800), { lines: false }), ask = LINES.linesLeft; let k = 0; LINES.linesLeft = (...a) => { k++; return ask(...a); }; try { return [await trim(w, { of, marks: closeTo(w, 100) }), k, begins(w)]; } finally { LINES.linesLeft = ask; } };
    const all = await rounds(), oneRound = await rounds(MUTE('one-round', [['const LINE_ROUNDS = 16;', 'const LINE_ROUNDS = 1;']]));
    ok(all[0] === null && all[1] === 2 && all[2] > 1600, 'fourteen hundred cards told live, none with a line: two asks, and it is cut to its newest part in the one pass', all);
    ok(oneRound[1] === 1 && oneRound[2] < 1300, 'RED (one ask a pass): it is cut only so far as that one reached', oneRound);
    // …the topmost of them has no record in the file: looked for once in the pass, and no other round goes for lines that move nothing. And one round that is not read: its cards are asked for again, by name or in the next one
    const FOLD = mod('src/adapters/codex.js'), folds = FOLD.transcriptFoldsAsync, walked = async (at, { miss = () => false, of = T } = {}) => { const w = await born(chat(1800), { lines: false, at }), ask = LINES.linesLeft; let k = 0, n = 0; FOLD.transcriptFoldsAsync = (fp, b, q, ...a) => (q && q.kind === 'keysAt' && miss(++n) ? Promise.reject(new Error('not read')) : folds(fp, b, q, ...a)); LINES.linesLeft = (...a) => { k++; return ask(...a); }; try { return [await trim(w, { of, marks: closeTo(w, 100) }), k, w.list().filter((m) => !Number.isInteger(m.srcLine)).length, begins(w)]; } finally { LINES.linesLeft = ask; FOLD.transcriptFoldsAsync = folds; } };
    const nobody = (i, w) => { if (i === 3) say(w, said(when(i), 'msg_nowhere', 'an answer its file has not')); }, one = await walked(nobody), many = await walked(nobody, { of: MUTE('goes-on', [[' && !looked.has(stop.card)', '']]) }), gap = await walked(() => { }, { miss: (n) => n === 2 });
    ok(one[0] === 'not-in-file' && one[1] === 1 && many[1] === 2, 'the card in the way is in no line of the file: one asking and no more; RED (not looked at): another one, for lines that move nothing', { one, many });
    ok(gap[0] === null && gap[3] > 1600, 'a walk that was not read counts for nothing: its cards are asked for again in the same pass, and it is cut to its newest part', gap);
  });

  console.log('§5 WHAT CHANGES MEANWHILE');
  await section(async () => {
    /** a trim in small steps; `then(w)` is done when its first step's word goes out → why it ended, how many steps it made */
    const during = async (then, of = T) => { const w = await loaded(chat(1200), { from: 20 }); let first = true; w.mm().onOp((op) => { if (op.op === 'historyFloor' && first) { first = false; then(w); } }); try { return [await trim(w, { of, portion: 60, clock: () => 0 }), floorsOf(w).length]; } finally { hub.on = true; } };
    const got = { page: await during((w) => FL.markWordless(w.session, [])), off: await during(() => { hub.on = false; }), rebuilt: await during((w) => { w.session._rebuildQueue = [{}]; }), stopped: await during(() => T.stop()) };
    ok(Object.values(got).every((x) => J(x) === '["changed",1]'), 'a page that cannot read about a floor, the switch, a list that is read anew, the hub that stops: no step follows', got);
    const deaf = await during((w) => FL.markWordless(w.session, []), MUTE('deaf', [["    if (!goes()) { done.why = 'changed'; break; }\n", '']]));
    ok(deaf[1] > 1, 'RED (not asked again before each step): the steps go on over such a page', deaf);
    // while the file is read
    const real = LINES.recordsAt, reading = async (answer) => { const w = await loaded(chat(N6), { from: 20 }), mm = w.mm(), n = w.list().length; LINES.recordsAt = async (s, ids) => answer(w, await real(s, ids)); try { return [await trim(w), n - mm.messages.length, w]; } finally { LINES.recordsAt = real; } };
    const swapped = await reading((w, r) => { w.session._normalizer = N.createMessageManager('claude', w.sid, { threadId: w.conv }); return r; }), unread = await reading(() => ({ said: 'not-read' }));
    ok(J([swapped, unread].map((x) => x.slice(0, 2))) === J([['changed', 0], ['not-read', 0]]) && !swapped[2].session._historyFloor, 'a list replaced while the file is read, and a file that is not read: nothing is cut', [swapped, unread].map((x) => x.slice(0, 2)));
    // the index refuses a batch while the file is read: its cards are owed, and stay
    const refused = async (of = T) => { const w = await loaded(chat(N6), { from: 20 }), n = w.list().length, far = w.mm().posOf(130); LINES.recordsAt = async (s, ids) => { const r = await real(s, ids); hub.sent = () => far; return r; }; try { return [await trim(w, { of }), n - w.list().length]; } finally { LINES.recordsAt = real; hub.sent = () => Infinity; } };
    const owes = await refused(), took = await refused(MUTE('sent-once', [['    const sent = trial ? Infinity : SEARCH.sentTo(session); left = left.filter((p) => p.pos <= sent);\n', '']]));
    ok(owes[1] <= 130 && owes[1] > 0 && took[1] > 130, 'what the search index was handed is asked again at the step: a batch refused while the file was read has its cards stay; RED (asked once): they leave, and nobody sends them', { owes, took });
    const whole = await reading((w, r) => r), lame = await reading((w, r) => r.map((x, i) => (i === r.length - 1 ? { said: 'twice' } : x)));
    ok(whole[0] === null && lame[0] === null && lame[1] < whole[1] && lame[1] > whole[1] - 120, 'a place the file does not know is passed over: the list begins at the one above', [whole[1], lame[1]]);
    // the step itself: a throw, and a place it refuses
    const step = FL.cutHead, byStep = async (f) => { const w = await loaded(chat(N6), { from: 20 }), n = w.list().length; let k = 0; FL.cutHead = (...a) => f(k++, () => step(...a)); try { return [await trim(w), n - w.list().length, k]; } finally { FL.cutHead = step; } };
    const threw = await byStep(() => { throw new Error('a store'); }), once = await byStep((k, go) => (k ? go() : { refused: 'other-line' }));
    ok(J(threw) === '["threw",0,1]' && once[0] === null && once[1] < whole[1] && once[1] > whole[1] - 120 && once[2] === 2, 'a step that throws ends the trim, nothing cut; a place it refuses is left, and the one above is taken', { threw, once });
    // the step names a card that stays: the next place asked for stands above it, not right above the refused one
    const names = async (of = T) => { const w = await loaded(chat(N6), { from: 20 }); let k = 0; FL.cutHead = (...a) => (k++ ? step(...a) : { refused: 'homeless', card: cardAt(w, 200).id }); try { return [await trim(w, { of }), k, begins(w)]; } finally { FL.cutHead = step; } };
    const stays = await names(), past = await names(MUTE('past-it', [['if (ABOVE.has(r.refused) && r.card)', 'if (false)'], ['else if (HERE.has(r.refused))', 'else if (true)']]));
    ok(stays[0] === null && stays[1] === 2 && stays[2] <= 200 && stays[2] > 120, 'a card that stays, named by the step: the list begins above it, at the second try', stays);
    ok(past[2] > 200, 'RED (its card not looked at): the next place asked for stands below it', past);
  });
  await section(async () => {
    // READ TO NO END: left alone for a pass, then two, then four; a cut ends that
    const real = LINES.recordsAt, passes = async (of = T) => {
      const w = await loaded(chat(N6), { from: 20 }), marks = closeTo(w, 250); let deaf = true; const said = [];
      LINES.recordsAt = async (s, ids) => (deaf ? { said: 'not-read' } : real(s, ids));
      const next = async (k, m = marks) => { for (let i = 0; i < k; i++) said.push(await trim(w, { of, marks: m })); };
      try { await next(9); deaf = false; await next(3); const cutNow = said.slice(-3), nearer = closeTo(w, 100); deaf = true; await next(3, nearer); return { first: said.slice(0, 9), cutNow, then: said.slice(-3) }; } finally { LINES.recordsAt = real; }
    };
    const R = 'not-read', r = 'resting', got = await passes();
    ok(J(got) === J({ first: [R, r, R, r, r, R, r, r, r], cutNow: [r, null, 'under'], then: [R, r, R] }), 'a conversation whose file is read to no end is left alone a pass, then two, then four; a cut, and it begins anew', got);
    const each = await passes(MUTE('each-minute', [['resting.set(mm, {', 'void ({']])), long = await passes(MUTE('for-good', [['  resting.delete(mm);\n', '']]));
    ok(each.first.every((x) => x === R), 'RED (not counted): its file is read each minute', each.first);
    ok(J(long.then) !== J(got.then), 'RED (a cut does not end it): the next look comes later', long.then);
    // A TURN's OWN PLACING IS OUT, which asks for these very lines: no read to no end, and a minute later it has them
    const ends = async (of = T) => { const w = await born(chat(N6), { lines: false }), marks = closeTo(w, 150), ask = LINES.linesLeft, out = []; LINES.linesLeft = async () => ({ placed: 0, rekeyed: 0, said: 'busy' }); try { for (let i = 0; i < 3; i++) out.push(await trim(w, { of, marks })); } finally { LINES.linesLeft = ask; } return [...out, await trim(w, { of, marks })]; };
    const out = await ends(), rests = await ends(MUTE('busy-rests', [["busy ? 'busy' : read ?", 'busy || read ?']]));
    ok(J(out) === '["busy","busy","busy",null]', 'while a turn\'s end places its cards, the trim asks again each minute, and cuts when it is through', out);
    ok(rests[1] === 'resting', 'RED (taken for a file read to no end): the conversation is left alone', rests);
    // ONE THAT THROWS takes nobody's turn
    const minute = async (of = T) => { const w = await loaded(chat(N6), { from: 20 }); hub.live.clear(); hub.live.set('bad', { get _normalizer() { throw new Error('a store'); } }); hub.live.set(w.sid, w.session); of.seams({ window: marksFor(w, 150), journal: () => { } }); await of.tick(); hub.live.clear(); return [!!w.session._historyFloor, of.stats().stops.threw || 0]; };
    const both = await minute(), alone = await minute(MUTE('one-for-all', [["trim(session, sid).catch(() => 'threw')", 'trim(session, sid)']]));
    ok(J(both) === '[true,1]', 'a conversation that throws is counted, and the next one is cut', both);
    ok(alone[0] === false, 'RED (its throw not caught): the next one is not reached', alone);
    // SOMEBODY WAITS FOR A CONVERSATION TO BE READ, or the hub stops: the minute ends before it began
    const LL = mod('src/server/load-line.js'), stats = LL.stats, waits = async (of = T) => { LL.stats = () => ({ waiting: 1, inMaking: 0 }); try { return (await minute(of))[0]; } finally { LL.stats = stats; } };
    ok(await waits() === false && await waits(MUTE('no-wait', [[' || loadBusy()) break;', ') break;']])) === true, 'somebody waits for a conversation to be read: nothing is cut that minute; RED (not asked): it is');
    T.seams(); T.stop(); ok(T.tick() === null, 'after the hub\'s stop a minute asks nothing'); T.seams();
  });

  console.log('§6 THE HUB\'S OWN WIRING');
  await section(async () => {
    // THE MINUTE, by the memory census's own tick: it asks for the pass, and tells the kept reading where a floor is. The kept reading's own cut this time: the legs above only hear it called
    const ENF = 'src/server/memory-enforce.js', enforce = (tag, edits) => MUT.load(ENF, changed(ENF, edits, tag), tag), heard = SS.trimFacts;
    const minute = async (E) => {
      const recs = chat(N6).map((r) => (r.type === 'assistant' ? { ...r, message: { ...r.message, usage: { input_tokens: 40, output_tokens: 4 } } } : r)), w = await loaded(recs, { from: 20 }), facts = () => (SS._tailFacts.of(w.conv) || { messages: [] }).messages.length;
      await SS.warmSessionJsonlAsync(w.conv, CWD); SS.parseSessionJsonl(w.conv, CWD); const kept = await SS.letTailGo(w.conv), n = facts(); let cut = null;
      SS.setFactsFloor(null); SS.trimFacts = (id) => (cut = trimFacts(id)); hub.live.clear(); hub.live.set(w.sid, w.session); T.seams({ window: marksFor(w, 150), journal: () => { } });
      try { E.tick({ activeSessions: new Map(hub.live) }); const began = T.stats().passes; if (began) await T.tick(); const line = (w.session._historyFloor || { line: 0 }).line; return [kept && n === N6, began, line > 300, await cut === line && line > 0, n - facts() === line]; }
      finally { SS.trimFacts = heard; hub.live.clear(); SS.setFactsFloor(null); SS.setFactsStanding(null); SS.setJsonlHeld(null); }
    };
    const asked = await minute(mod(ENF)), unasked = await minute(enforce('unasked', [['  try { historyTrim.tick(); } catch { }', '  ']])), untold = await minute(enforce('untold', [[' ss.setFactsFloor((id) => floorOf(activeSessions, id));', '']]));
    ok(J(asked) === '[true,1,true,true,true]', 'the memory census\'s minute asks for the pass: a long conversation is cut, and its kept reading begins at the same line', asked);
    ok(unasked[0] && unasked[1] === 0 && !unasked[2], 'RED (the minute without that line): no pass begins, nothing is cut', unasked);
    ok(untold[0] && untold[1] === 1 && untold[2] && !untold[3] && !untold[4], 'RED (the kept reading not told where a floor is): the list is cut, its kept reading stands whole', untold);
    // THE HANDING OVER, where the hub wires its socket: the live conversations and the switch, as they are read there
    const WSH = 'src/ws-handler.js', given = { activeSessions: new Map(), WS_OPEN: 1, BUFFERS_DIR: path.join(os.homedir(), 'data', 'buffers'), SOCKETS_DIR: path.join(os.homedir(), 'data', 'sockets'), fs, path, os, telemetry: { record() { } }, serverNotice() { }, activeSessionsPayload: () => [], resizeSessionToMin() { }, broadcastActiveSessions() { }, broadcastToSession() { }, refreshWebuiPids() { }, readSessionMeta: () => null, writeSessionMeta() { }, readLayouts: () => ({}), writeLayouts() { }, serverSetting: (k) => (k === 'history.trimWindow' ? true : undefined) };
    const wires = (M) => { T.wire(null); const before = T.isOn(); try { M.registerWsHandler({ _heartbeatTimer: true, clients: new Set(), on() { } }, new Proxy(given, { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) })); return [before, T.isOn()]; } finally { T.wire(deps); } };
    const wired = wires(mod(WSH)), loose = wires(MUT.load(WSH, changed(WSH, [["  require('./server/history-trim.js').wire({ activeSessions, serverSetting });", '  ']], 'loose'), 'loose'));
    ok(J([wired, loose]) === '[[false,true],[false,false]]', 'the socket\'s part of the hub hands the trim its switch; RED (without that line): it is off for good, whatever the switch says', { wired, loose });
    // THE STOP: in the hub's own shutdown(), before anything is waited for there
    const STOP = "try { require('./src/server/history-trim.js').stop(); } catch { }", stops = (t) => { const i = t.indexOf('function shutdown() {'), j = t.indexOf('function shutdownNow() {'), c = i >= 0 && j > i ? t.slice(i, j) : '', k = c.indexOf(STOP); return k >= 0 && k < c.indexOf('settleInFlight(') && !c.slice(c.lastIndexOf('\n', k) + 1, k).includes('//'); };
    ok(stops(read('server.js')) && !stops(changed('server.js', [[STOP, '']], 'no-stop')) && !stops(changed('server.js', [[STOP, `// ${STOP}`]], 'said-only')), 'the hub\'s stop reaches the trim before it waits for anything; RED (the line gone, or in a comment)');
    // WHAT LEFT IS GONE: the rows and the file stand for those cards, and nobody holds them any more
    v8.setFlagsFromString('--expose-gc'); const gc = vm.runInNewContext('gc'), stand = (refs) => refs.filter((r) => r.deref() !== undefined).length;   // in a call of its own: no frame that waits holds a card it asked about
    const freed = async (of = T) => {
      const w = await loaded(chat(N6), { from: 20 }), n = w.list().length, refs = (() => w.list().map((m) => new WeakRef(m)))(), why = await trim(w, { of }), left = refs.slice(0, n - w.list().length); let k = 0, still = left.length;
      for (; still && k < 100; k++) { await new Promise((r) => { setImmediate(r); }); gc(); still = stand(left); }
      return { why, left: left.length, still, turns: k };
    };
    const free = await freed(), KEEPS = MUTE('keeps', [['  const mm = session._normalizer, done = {', '  globalThis.__vsLeft = session._normalizer.messages.slice(); const mm = session._normalizer, done = {']]), held = await freed(KEEPS); delete globalThis.__vsLeft;
    ok(free.why === null && free.left > 200 && free.still === 0, `the ${free.left} cards that left are held by nobody, ${free.turns} turn(s) of the loop later`, free);
    ok(held.left > 200 && held.still === held.left, 'RED (one that keeps the list it cut): they all stand', held);
  });
} catch (e) { ok(false, `the suite threw: ${e && e.stack}`); } finally { try { pool.close(); } catch { } }
report();
