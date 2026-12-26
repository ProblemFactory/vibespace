#!/usr/bin/env node
// test-history-trim — THE HUB LETS THE OLDEST CARDS OF A LONG CONVERSATION GO (src/server/history-trim.js; E8 cut (ii), unit 14; 主开发 r17547, r17699, r17826; lane lg-vault-file).
// The step that cuts, with its verdicts, is test-history-floor's; here: when it is asked, how far, in what portions, and what it asks of the file before.
//   §1 WHO IS NOT CUT, each by its word: the switch off, a paired machine's, an agent whose cards name no record, a page that cannot read about a floor, one that holds less than the mark (weighed once, not each minute)
//   §2 DOWN TO THE NEWEST PART, for a list loaded from its file's tail, one loaded whole and one told live, none of whose cards knows its line yet: what stays is at least `keep`, begins at a turn's own first card,
//      and the older pages and the list are the conversation that was never cut; the kept reading and the search index are told
//   §3 IN PORTIONS, a turn of the loop each: they grow while a step is quick and are halved where one was slow; and how long a step holds the loop over a hundred thousand cards (printed)
//   §4 WHAT ENDS IT ABOVE THAT: a call that still runs, the last turn, what the search index was not sent; each gone, the next pass goes on
//   §5 WHAT CHANGES MEANWHILE: a page without the word, the switch, a list read anew, a place the file does not know, a step that throws
//   §6 RED COPIES
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import { checker } from './lib/check.mjs';
import { J, mod, SS, N, FL, LINES, pool, MUT, changed, upward, when, uid, typed, said, call, result, chat, LONG, bytesTo, loaded, born, say, sigs, cardAt } from './lib/floor-hub.mjs';

const { ok, report } = checker(), TRIM = 'src/server/history-trim.js', T = mod(TRIM), HW = mod('src/history-weight.js'), SEARCH = mod('src/server/search-index.js'), HC = mod('src/history-census.js');
const section = async (fn) => { try { await fn(); } catch (e) { ok(false, `the section threw, its later legs did not run: ${e && e.stack}`); } };

// ── the hub round it: the live set, the switch, the search index that has been sent everything, the kept reading ──
const hub = { on: true, live: new Map(), sent: () => Infinity, owes: [], facts: [], lines: [] };
const deps = { activeSessions: hub.live, serverSetting: (k) => (k === 'history.trimWindow' ? hub.on : undefined) };
SEARCH.use({ sentTo: (s) => hub.sent(s), noteLive: (s) => { hub.owes.push(s); } });
SS.trimFacts = async (id) => { hub.facts.push(id); };
T.wire(deps);
const weightOf = (cards) => cards.reduce((n, m) => n + HW.recordWeight(m), 0);
/** marks by which the newest `stay` cards of this list are kept, and it holds more than it may */
const marksFor = (w, stay) => ({ keep: weightOf(w.list().slice(-stay)), trimAt: Math.round(weightOf(w.list()) * 0.8) });
/** one pass over this conversation alone, by these marks → the word that ended it */
const trim = async (w, { stay = 150, of = T, marks = marksFor(w, stay), ...seams } = {}) => { hub.owes.length = hub.facts.length = hub.lines.length = 0; of.seams({ window: marks, journal: (l) => hub.lines.push(l), ...seams }); return of.trim(w.session, w.sid); };
const N6 = 600, floorsOf = (w) => w.ops.filter((o) => o.op === 'historyFloor').map((o) => o.historyFloor);
const begins = (w) => w.list()[0].srcLine, uncut = (w, n) => w.list().length === n && !w.session._historyFloor && floorsOf(w).length === 0;
/** what is wrong with the older pages and then the list, against the conversation that was never cut */
const seamOf = async (w, W) => { const pages = await upward(w, w.session._historyFloor.line, 60, true), got = sigs(w, [...pages.flatMap((r) => r.messages || []), ...w.list()]), want = sigs(W, W.list()); return J(got) === J(want) ? [] : [got.length, want.length, want.find((s, i) => s !== got[i])]; };

try {
  console.log('§1 WHO IS NOT CUT');
  await section(async () => {
    const recs = chat(N6), w = await loaded(recs, { from: 20 }), n = w.list().length, words = {};
    hub.live.clear(); hub.live.set(w.sid, w.session);
    hub.on = false; T.seams({ window: marksFor(w, 150) });
    ok(T.isOn() === false && T.tick() === null && uncut(w, n), 'the switch off, as it ships: a minute asks nothing');
    hub.on = undefined; ok(T.isOn() === false, '…and where nobody ever set it');
    hub.on = true;
    w.session.host = 'machine-b'; words['other-machine'] = await trim(w); delete w.session.host;
    const own = w.session._normalizer, other = N.createMessageManager('codex', w.sid, {}); w.session._normalizer = other; words['no-record-ids'] = await trim(w, { marks: { keep: 1, trimAt: 2 } }); w.session._normalizer = own;
    w.session._historyLoaded = false; words['no-list'] = await trim(w); w.session._historyLoaded = true;
    FL.markWordless(w.session, []); words['page-without-the-word'] = await trim(w); w.session._floorWordless = null;
    ok(Object.entries(words).every(([k, v]) => k === v) && Object.keys(words).length === 4 && uncut(w, n), 'each by its word, and its list is whole', words);
    // less than the mark: weighed once; asked again a minute later, nothing is walked, till it was told as much as it may still hold
    const weigh = HW.recordWeight, held = weightOf(w.list()), marks = { keep: held, trimAt: held + 2000 }, asked = [];
    let walks = 0; HW.recordWeight = (m, o) => { walks++; return weigh(m, o); };
    try {
      T.seams({ window: marks });
      for (let i = 0; i < 2; i++) { walks = 0; const why = await T.trim(w.session); asked.push([why, walks]); }
      say(w, typed(when(N6), 'a word more')); say(w, said(when(N6 + 1), 'msg_long', 'x'.repeat(5000))); walks = 0; asked.push([await T.trim(w.session), walks > 100]);
    } finally { HW.recordWeight = weigh; }
    ok(w.mm().fedChars > marks.trimAt && J(asked.slice(0, 2)) === J([['under', n], ['under', 0]]) && asked[2][1] === true, 'one that holds less than the mark is weighed to its end once, and not again before it was told what it may still hold', { asked, n, fed: w.mm().fedChars, marks });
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
    ok(slow.why === null && slow.sizes[0] > 300 && slow.sizes[0] <= 400 && slow.sizes[1] <= 200 && slow.sizes.at(-2) <= 110 && slow.sizes.length > quick.sizes.length && T.stats().portion === T.PORTION.least, 'a step that takes long halves the next one, down to the least', slow);
    const red = await steps(MUTE('fixed', [['portion = Math.max(PORTION.least, Math.floor(portion / 2));', ';']]), { portion: 400, clock: () => (t += 40) });
    ok(red.sizes[1] > 300, 'RED (the portion left as it is): the next step is as large', red);
    // THE LOOP over a hundred thousand cards: ten lines' cards over and over, each with names of its own. Their places are said by hand: no file holds them
    const wide = await loaded(chat(LONG), { from: 20 }), block = wide.list().filter((m) => m.srcLine >= 60 && m.srcLine < 70), many = [], m9 = wide.mm();
    for (let k = 0; many.length < 100000; k++) for (const m of block) { const mid = m.meta && m.meta.msgId ? `${m.meta.msgId}_${k}` : null, tool = m.toolCallId ? `${m.toolCallId}_${k}` : null, uuid = m.uuid ? `${m.uuid.slice(0, 24)}${k.toString(16).padStart(8, '0')}${m.uuid.slice(32)}` : undefined; many.push({ ...m, id: `${wide.sid}:${tool ? `t:${tool}` : mid && /:m:/.test(m.id) ? `m:${mid}` : `u:${uuid}`}`, uuid, toolCallId: tool, meta: mid ? { ...m.meta, msgId: mid } : m.meta, srcLine: m.srcLine - 40 + k * 10 }); }
    m9.messages = many; m9.messageIndex = new Map(many.map((m) => [m.id, m])); m9.fedChars = 1e12;
    const real = LINES.recordsAt; LINES.recordsAt = async (s, ids) => ids.map((id) => ({ line: m9.messageIndex.get(id).srcLine, byte: bytesTo(wide.recs, 20), ino: wide.st.ino, dev: wide.st.dev }));
    let why; try { why = await trim(wide, { stay: 25000 }); } finally { LINES.recordsAt = real; }
    const st = T.stats();
    console.log(`  · ${st.cards} of 100000 cards left in ${st.steps} steps: the longest held the loop ${Math.round(st.longest * 10) / 10} ms (bound ${T.HOLD_MS}; the portion ended at ${st.portion})`);
    ok(why === null && st.steps > 3 && m9.messages.length >= 25000 && m9.messages.length < 30000 && m9.messageIndex.size === m9.messages.length && wide.session._historyFloor.at === st.cards, 'a list of a hundred thousand cards is cut to its newest quarter, step by step (its time is printed, not judged)', { why, st, stay: m9.messages.length });
  });

  console.log('§4 WHAT ENDS IT ABOVE THAT');
  await section(async () => {
    // a call that still runs: the list begins no lower than it. Its end comes: the next pass goes on
    const open = { 302: (t) => call(t, 'msg_open', 'toolu_open'), 303: (t) => said(t, 'msg_after', 'it runs still') };
    const running = async (of = T) => { const w = await loaded(chat(N6, open), { from: 20 }), marks = marksFor(w, 150), one = [await trim(w, { of, marks }), begins(w)]; w.mm().processLive(result(when(N6), 'toolu_open')); const two = [await trim(w, { of, marks }), begins(w)]; return [one, two]; };
    const run = await running();
    ok(run[0][1] > 220 && run[0][1] <= 302 && run[1][0] === null && run[1][1] > 380, 'a call that still runs stays, and what stands above it goes; it ends, and the next pass goes on to the newest part', run);
    // the last turn, however long
    const long = chat(N6, Object.fromEntries(Array.from({ length: 399 }, (_, k) => [201 + k, (t) => (k % 2 ? result(t, `toolu_l${k - 1}`) : call(t, `msg_l${k}`, `toolu_l${k}`))]))), inTurn = async (of = T) => { const w = await loaded(long, { from: 20 }); return [await trim(w, { of, stay: 120 }), begins(w), w.list().length]; };
    const last = await inTurn();
    ok(last[1] <= 200 && last[1] > 150, 'the last turn is never cut into, however long it is: the list begins at it, or above', last);
    // the search index: what it was not sent stays; asked to be sent, it goes at a later pass
    const s = await loaded(chat(N6), { from: 20 }), n = s.list().length, marks = marksFor(s, 150);
    hub.sent = () => 0; const none = [await trim(s, { marks }), uncut(s, n), hub.owes.length];
    hub.sent = () => s.mm().posOf(0) + 130; const part = [await trim(s, { marks }), n - s.list().length <= 130 && n - s.list().length > 70];
    hub.sent = () => Infinity; const rest = [await trim(s, { marks }), begins(s) > 380];
    ok(J(none) === '["little",true,1]' && J(part) === '[null,true]' && J(rest) === '[null,true]', 'what the search index was not sent yet stays: it is asked to take it, and the next pass goes on', { none, part, rest });
    // RED COPIES of these
    const bySearch = async (of) => { const w = await loaded(chat(N6), { from: 20 }); hub.sent = () => w.mm().posOf(130); try { await trim(w, { of }); return w.session._historyFloor.at; } finally { hub.sent = () => Infinity; } };
    const reds = [await inTurn(MUTE('into-turn', [['lastTurn(mm.messages), ', '']])), await bySearch(T), await bySearch(MUTE('unsent', [[', mm.idxOf(sent));', ');']]))];
    ok(reds[0][1] > 250, 'RED (the last turn not looked for): the list begins inside it', reds[0]);
    ok(reds[1] <= 130 && reds[2] > 200, 'RED (the search index not asked): cards leave that it was never sent', reds.slice(1));
  });

  console.log('§5 WHAT CHANGES MEANWHILE');
  await section(async () => {
    /** a trim in small steps; `then(w)` is done when its first step's word goes out → why it ended, how many steps it made */
    const during = async (then, of = T) => { const w = await loaded(chat(1200), { from: 20 }); let first = true; w.mm().onOp((op) => { if (op.op === 'historyFloor' && first) { first = false; then(w); } }); try { return [await trim(w, { of, portion: 60, clock: () => 0 }), floorsOf(w).length]; } finally { hub.on = true; } };
    const got = { page: await during((w) => FL.markWordless(w.session, [])), off: await during(() => { hub.on = false; }), rebuilt: await during((w) => { w.session._rebuildQueue = [{}]; }) };
    ok(Object.values(got).every((x) => J(x) === '["changed",1]'), 'a page that cannot read about a floor, the switch, a list that is read anew: no step follows', got);
    const deaf = await during((w) => FL.markWordless(w.session, []), MUTE('deaf', [["    if (!goes()) { done.why = 'changed'; break; }\n", '']]));
    ok(deaf[1] > 1, 'RED (not asked again before each step): the steps go on over such a page', deaf);
    // while the file is read
    const real = LINES.recordsAt, reading = async (answer) => { const w = await loaded(chat(N6), { from: 20 }), n = w.list().length; LINES.recordsAt = async (s, ids) => answer(w, await real(s, ids)); try { return [await trim(w), n - w.list().length, w]; } finally { LINES.recordsAt = real; } };
    const swapped = await reading((w, r) => { w.session._normalizer = N.createMessageManager('claude', w.sid, { threadId: w.conv }); return r; }), unread = await reading(() => ({ said: 'not-read' }));
    ok(J([swapped, unread].map((x) => x.slice(0, 2))) === J([['changed', swapped[1]], ['not-read', 0]]) && !swapped[2].session._historyFloor, 'a list replaced while the file is read, and a file that is not read: nothing is cut', [swapped, unread].map((x) => x.slice(0, 2)));
    const whole = await reading((w, r) => r), lame = await reading((w, r) => r.map((x, i) => (i === r.length - 1 ? { said: 'twice' } : x)));
    ok(whole[0] === null && lame[0] === null && lame[1] < whole[1] && lame[1] > whole[1] - 120, 'a place the file does not know is passed over: the list begins at the one above', [whole[1], lame[1]]);
    // the step itself: a throw, and a place it refuses
    const step = FL.cutHead, byStep = async (f) => { const w = await loaded(chat(N6), { from: 20 }), n = w.list().length; let k = 0; FL.cutHead = (...a) => f(k++, () => step(...a)); try { return [await trim(w), n - w.list().length, k]; } finally { FL.cutHead = step; } };
    const threw = await byStep(() => { throw new Error('a store'); }), once = await byStep((k, go) => (k ? go() : { refused: 'other-line' }));
    ok(J(threw) === '["threw",0,1]' && once[0] === null && once[1] < whole[1] && once[1] > whole[1] - 120 && once[2] === 2, 'a step that throws ends the trim, nothing cut; a place it refuses is left, and the one above is taken', { threw, once });
  });
} catch (e) { ok(false, `the suite threw: ${e && e.stack}`); } finally { try { pool.close(); } catch { } }
report();

/** a copy of the trim with these edits, wired as the hub's own */
function MUTE(tag, edits) { const C = MUT.load(TRIM, changed(TRIM, edits, tag), tag); C.wire(deps); return C; }
