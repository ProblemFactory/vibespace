#!/usr/bin/env node
// A RECORD IS READ ONCE, WHOEVER ASKS (E8, row B-54e3, unit B commit (b); lane lg-vault-file, 主开发 r16307 / r16542 / r17127): the other half of scripts/test-read-once-pages.mjs (the pages above the
// list), over the same world, scripts/lib/read-once-world.mjs: its windows, its judge and its twin, and how a red is made.
//   §1 A REWIND strikes on a page what it strikes in the list of the whole file, and its notice says as many: by the message it names, by the last one kept alone, healed or not
//   §2 A JUMP: its pages hold each record at its first line, and it lands there whatever line it was sent to
//   §3 THE MAP AND THE SEARCH; whose list a hit is looked for in, and when no list is read
//   §4 THE FACT'S LIFE on the hub: asked behind an answer, asked again, another file, one written anew under its own number, a look that fails; an ask keeps the fact it began with; who has none
//   §5 A PAGE READ ON where every card of it went
//   §6 RED COPIES
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import { uid, mint, when, again, typed, said, call, result, stretch, near, file, line, laterOf } from './lib/twice-written.mjs';
import { quiet, THIRD, ok, report, J, pause, mod, read, ONCE, FILE, CX, SS, N, SEAM, TSV, LINES, CWD, ALL, MUT, changed, doorWith, DOOR, TOLD, ask, known, answers, windowOn, windowNear, placesOf, partOf, wordsOf, sigOf, sigs, twinOf, firstsAbove, upward, downward, differs, section, beginsOf, PLAIN, LONG, PARTED, FAR_OFF, AROUND, JOINED } from './lib/read-once-world.mjs';

const rewindRow = (o) => ({ type: 'last-prompt', lastPrompt: 'and the bell', explicit: true, sessionId: 'x', rewound: true, ...o });
/** the program took back all from a message on that was written again: the list has it, and what was said behind it stands on the page above */
const TAKEN = () => { const S = stretch('back'), recs = file(near('r1'), S, near('r2'), () => again(S), near('r3')); recs.push(rewindRow({ leafUuid: S[4].uuid, cutUuid: S[5].uuid }), ...file(near('r4')).map((r, i) => ({ ...r, timestamp: when(60 + i) }))); return recs; };
await section('§1 a rewind', async () => {
  const recs = TAKEN(), W = await windowOn(recs, { from: 0 }), w = await windowNear(recs, { from: 13 }); await known(w);
  const marks = (cards) => cards.filter((m) => m.noticeKind !== 'rewound').map((m) => `${partOf(m)}${m.rewound ? ' gone' : ''}`), whole = new Set(marks(W.list())), got = [];
  for (const on of [false, true]) { const p = await upward(w, 2000, { on }); got.push({ marks: marks(p.flatMap((x) => x.messages)), said: p.map((x) => x.takenBack || null).filter(Boolean) }); }
  ok(w.begin === 14 && got.every((g, i) => g.said.length === 0 && g.marks.length === [4, 12][i] && g.marks.every((m) => whole.has(m)) && g.marks.filter((m) => m.endsWith(' gone')).length === [2, 6][i]), 'the message it names is the list\'s, its first line above it left out: what was said behind that line is struck on the page, as it is in the list of the whole file; and with the range\'s cards, where the page has the stretch too', { got, whole: [...whole] });
  // ITS NOTICE SAYS AS MANY AS ARE STRUCK, each record at its one place, and A ROW THAT NAMES ONLY THE LAST MESSAGE KEPT takes back what was said behind the place that is shown. The judge: the same
  // file loaded whole, whose list holds each record once. `then` = the program's plain row right behind the rewind's: of the message kept it says nothing new, of one taken back that the cut was not made
  const laidOut = (recs, rows, ...then) => [...recs, ...rows.map(rewindRow), ...file(...then).map((r, i) => ({ ...r, timestamp: r.timestamp > when(59) ? r.timestamp : when(60 + i) }))], plainRow = (r) => ({ rewound: false, leafUuid: r.uuid });
  const file1 = (names, then = null, more = () => []) => { const S = stretch('cut'); return laidOut(file(near('c1'), S, near('c2'), () => again(S), near('c3')), [names(S), ...(then ? [{ rewound: false, leafUuid: then(S) }] : [])], near('c4'), more(S), near('c5')); };
  const kept = (S) => ({ leafUuid: S[4].uuid }), named = (S) => ({ leafUuid: S[4].uuid, cutUuid: S[5].uuid }), last = (S) => S[9].uuid, same = (S) => S[4].uuid;
  const ROWS = { 'by its message': [file1(named), 8], 'by the last one kept': [file1(kept), 8], 'by its message, the kept one named again': [file1(named, same), 8], 'by the last one kept, that one named again': [file1(kept, same), 8], 'by its message, and healed': [file1(named, last), 0], 'by the last one kept, and healed': [file1(kept, last), 0] };
  const told = (cards) => cards.filter((m) => m.noticeKind === 'rewound').map((m) => [m.content[0].text, m.content[0].rewindData]);
  const read1 = async ([recs, n], { on = false, door = DOOR, from = recs.length - 2, count = 2000 } = {}) => {
    const T = (await windowOn(recs, { from: 0 })).list(), x = await windowNear(recs, { from }); await known(x, door);
    const cards = [...(await upward(x, count, { on, door })).flatMap((p) => p.messages), ...x.list()], order = (l) => (from === recs.length - 2 ? l : l.slice().sort((a, b) => (sigOf(a) < sigOf(b) ? -1 : 1))), [a, b] = [order(cards), order(T)].map(marks), gone = a.filter((m) => m.endsWith(' gone')), words = [told(cards), told(T)].map(J);
    return { same: J(a) === J(b) && words[0] === words[1], marks: J(a) === J(b), notices: told(cards).length === told(T).length, struck: gone.length === n, n: gone.length, over: gone.filter((m) => !b.includes(m)).length, said: told(cards).map(([, d]) => d.taken).join(), due: told(T).map(([, d]) => d.taken).join() };
  };
  // NAMED (kb-file-structure «src/server/read-once-file.js»): the range's cards wear the whole-file pass's own strike, which begins behind the last line of the message kept, and takes a row behind it that
  // names that message for a healed cut. With them on (off, as shipped) the three rows below strike fewer cards there, and none that the list of the whole file does not
  const all = {}, LESS = ['by the last one kept', 'by its message, the kept one named again', 'by the last one kept, that one named again'].map((k) => `${k}, range`); for (const [name, x] of Object.entries(ROWS)) for (const on of [false, true]) all[`${name}${on ? ', range' : ''}`] = await read1(x, { on });
  const bad1 = Object.entries(all).filter(([k, x]) => (LESS.includes(k) ? x.over || !(x.n < 8) : !x.same || !x.struck));
  ok(bad1.length === 0 && all['by its message'].said === '8' && all['by its message, range'].said === '8' && all['by its message, and healed'].said === '', 'a rewind behind a stretch that was written again, by the message it names and by the last one kept alone: the page strikes and says what the list of the whole file does, eight cards; a healed one nothing', bad1);
  const N1 = { keep: [["require('./card-lines.js').countAgain(back.cards, ONCE.onePlace(back.cards, by, next.apart))", 'ONCE.onePlace(back.cards, by, next.apart)']] }, count = doorWith('both-places-counted', N1), counted = [await read1(ROWS['by its message'], { door: count }), await read1(ROWS['by its message'], { door: count, on: true })];
  ok(counted.every((x) => x.struck && !x.same && Number(x.said) > 8), 'RED (the number as the strike left it): the notice says both places of what it took', counted);
  const again1 = 'by its message, the kept one named again', last1 = doorWith('behind-its-last-line', { lines: [['all.filter((l) => once.own(l) && once.above(l)).slice(-1)', 'all.slice(-1)']] }), behind = await read1(ROWS['by the last one kept'], { door: last1 });
  const healed = await read1(ROWS[again1], { door: doorWith('healed-by-any-line', { lines: [['inside(once ? heals.slice(0, 1) : heals)', 'inside(heals)']] }) }), unasked = await read1(ROWS[again1], { door: doorWith('misread-unasked', { lines: [['r.misread = on && misread;', 'r.misread = false;']] }) });
  ok(!behind.same && behind.n < 8, 'RED (the cut begun behind the kept message\'s last line): what was said right behind it stands', behind);
  ok(healed.n === 0 && healed.said === '', 'RED (the row behind judged by any line of its message): the kept one\'s second place lies in the cut, and nothing is struck', healed);
  ok(unasked.n === 0 && unasked.said === '', 'RED (the page\'s own conversion believed, which has both places before it): it took the row for a healed one, and nothing is struck', unasked);
  // …WHERE THE LIST HOLDS THE KEPT MESSAGE: written once more behind a later compaction, or with the row itself in the list. The page above shows it nowhere, and what was said behind its first line is struck
  // there all the same (the list's own notice counts the list's own cards)
  const later1 = [file1(kept, null, (S) => again(S.slice(0, 5))), 8], third = later1[0].length - 8, inside1 = [file1(kept), 8], inList = [await read1(later1, { from: third }), await read1(later1, { from: third, door: last1 }), await read1(inside1, { from: 13 }), await read1(inside1, { from: 13, door: last1 })];
  ok(inList[0].same && inList[0].struck && inList[2].marks && inList[2].struck && inList[1].n < 8 && inList[3].n < 8, 'a kept message that the list holds, the row above the list and in it: the page strikes what was said behind its first place; RED (behind its last line): that stands', inList);
  // BEFORE THE FILE'S FACT IS KNOWN the look goes by every line, as ever: the message kept stands on both sides of the page
  const E1 = file1(kept), e1 = await windowNear(E1, { from: E1.length - 2 }), some1 = N.createMessageManager('claude', 'gap'), allLines = MUT.load('src/server/card-lines.js', changed('src/server/card-lines.js', [['.slice(-1) : all, at =', '.slice(-1) : r.cutUuid ? all : all.slice(-1), at =']], 'one-line-ever'), 'one-line-ever');
  some1.convertHistory(E1.slice(7, 12).map((r, i) => Object.defineProperty(JSON.parse(J(r)), '__line', { value: 7 + i }))); const unknown = []; for (const L of [LINES, allLines]) { const r = await L.takenBack({ fp: e1.fp, backend: 'claude', from: 7, to: 12, cards: some1.messages }, { waitMs: 60000 }); unknown.push([r.cards.length, r.cards.filter((m) => m.rewound).length, r.said]); }
  ok(J(unknown) === J([[4, 4, null], [4, 0, null]]), 'a page drawn before the fact is known, the kept message above it and below: what was said behind it is struck; RED (its last line alone): it stands', unknown);
  // OTHER WAYS A SECOND PLACE MISLEADS THE PAGE's OWN CONVERSION, on pages of any length: new words right behind the kept message's copy, written into its card; two rewinds in a row; no turn left behind the
  // copy, or a page that begins between the two first places (a twin, by its own marks); and THE UNCUT TIP, which the program names where a cut was not made, though it is a second place
  const say1 = (w) => [typed(`${w}: ask`), said(`msg_${w}`, `${w}: told`)], U = (w) => [1, 2, 3].flatMap((i) => say1(`${w}${i}`)), leaf = (r) => ({ leafUuid: r.uuid }), cut1 = (r, r0) => ({ cutUuid: r.uuid, leafUuid: r0.uuid }), ends = [near('e1'), near('e2')];
  const a1 = U('new'), a2 = U('two'), a3 = U('told'), a4 = U('none'), a5 = U('tip'), a6 = U('both'), a7 = U('deep'), a8 = U('other'), a9 = U('last'), more9 = said('msg_last9', 'last: and more'), otherwise = (S) => again(S, (r) => (r.uuid === S[1].uuid ? { ...r, message: { ...r.message, content: [{ type: 'text', text: 'other1: told in other words' }] } } : r)), tipOf = (S, rows) => laidOut(file(near('e0'), S, () => again(S.slice(0, 2))), rows, ...ends);
  const WAYS = {
    'new words behind the copy': [laidOut(file(near('e0'), a1.slice(0, 4), () => again(a1.slice(0, 2)), [said('msg_new9', 'new: and more')], near('e3')), [leaf(a1[1])], ...ends), 5],
    'two in a row, by the last ones kept': [laidOut(file(near('e0'), a2, near('e4'), () => again(a2)), [leaf(a2[3]), leaf(a2[1])], ...ends), 6],
    'two in a row, by their messages': [laidOut(file(near('e0'), a3, near('e5'), () => again(a3)), [cut1(a3[4], a3[3]), cut1(a3[2], a3[1])], ...ends), 6],
    'no turn left behind the copy': [tipOf(a4, [leaf(a4[1])]), 4],
    'the uncut tip named, by the message': [tipOf(a5, [cut1(a5[2], a5[1]), plainRow(a5[1])]), 0],
    'the uncut tip named, by the last one kept': [tipOf(a6, [leaf(a6[1]), plainRow(a6[1])]), 0],
    'the uncut tip named, far above its row': [laidOut(file(near('e0'), a7, () => again(a7.slice(0, 2)), quiet(70)), [leaf(a7[1]), plainRow(a7[1])], ...ends), 0],
    'the kept one again in other words': [laidOut(file(near('e0'), a8, () => otherwise(a8.slice(0, 4)), near('e6')), [leaf(a8[1])], ...ends), 2],
    'the kept one is the new words behind a copy': [laidOut(file(near('e0'), a9.slice(0, 2), () => again(a9.slice(0, 2)), [more9], near('e7')), [leaf(more9)], ...ends), 2],
  };
  const walk1 = async (door, only = null) => { const off = {}; for (const [name, x] of Object.entries(WAYS)) for (const count of [2000, 4, 3]) { if (only && !only.includes(`${name}, ${count}`)) continue; const r = await read1(x, { count, door }); if (!(count === 2000 ? r.same : r.marks && r.notices) || !r.struck) off[`${name}, ${count}`] = r; } return off; }, ways = await walk1(DOOR);
  ok(Object.keys(ways).length === 0, 'the same, for new words behind the copy, two rewinds in a row, no turn left behind the copy, the uncut tip, the kept message written again in other words and one that is itself the new words: each page strikes and says what the list of the whole file does, whole and three or four lines long', ways);
  const lineRed = async (tag, from, to, due) => [Object.keys(await walk1(doorWith(tag, { lines: [[from, to]] }), due)), due], REDS1 = {   // each asked of the ways it is due in alone
    'the copy of the kept message left as it was': await lineRed('copies-left', 'again.filter((m) => !m.rewound && mayBe(m.id))', '[]', ['two in a row, by the last ones kept, 2000']),
    'the page believed where it saw both places': await lineRed('misread-heals-alone', '(all.length > 1 || inside(heals))', 'inside(heals)', ['no turn left behind the copy, 2000']),
    'the uncut tip looked for in the lines right above its row alone': await lineRed('tip-near', 'r.line - a < TURN_LINES', 'r.line - a < HEAL_NEAR', ['the uncut tip named, far above its row, 2000']),
    'the uncut tip of the newest record alone': await lineRed('tip-by-record', '[ids, ids.filter(turn)]', '[ids]', ['the uncut tip named, far above its row, 2000']),
    'the first line of the kept one, whatever it says': await lineRed('first-of-both', 'all.filter((l) => once.own(l) && once.above(l)).slice(-1)', '[]', ['the kept one again in other words, 2000']),
    'the new words behind a copy not looked for': await lineRed('came-unasked', 'const own = came && ', 'const own = false && ', ['the kept one is the new words behind a copy, 2000']),
    'the uncut tip not asked': await lineRed('tip-unasked', '(!!once && !!r.tip) || ', '', ['the uncut tip named, by the message, 2000', 'the uncut tip named, by the last one kept, 2000']),
  };
  ok(Object.values(REDS1).every(([got, due]) => due.every((k) => got.includes(k))), `RED, seven of them (${Object.keys(REDS1).join('; ')}): the page says something else than the list`, REDS1);
  // THE COUNT, by itself: what a notice took and stays, and a card that came in by its own records among them
  const P1 = (id, srcLine, x = {}) => ({ id, srcLine, role: 'user', content: [{ type: 'text', text: id }], rewound: 'rollback', ...x }), bell = P1('n', 9, { role: 'system', noticeKind: 'rewound', rewound: undefined, content: [{ type: 'system_info', text: '', rewindData: { harness: 'claude', taken: 3, prompts: 3, placed: true } }] });
  const says = (L) => { const c = L.countAgain([P1('z', 1), P1('a', 2), P1('b', 4), P1('c', 6), bell], [P1('z', 1), P1('a', 2), P1('x', 5, { role: 'assistant' }), bell]).pop().content[0]; return [c.text, c.rewindData.taken, c.rewindData.prompts]; }, noNew = MUT.load('src/server/card-lines.js', changed('src/server/card-lines.js', [['came = now.filter((m) => !place.has(m.id)', 'came = [].filter((m) => !place.has(m.id)']], 'came-uncounted'), 'came-uncounted');
  ok(J(says(LINES)) === J(['Rewound to before your message — 2 messages taken back (files unchanged)', 2, 1]) && says(noNew)[1] === 1, 'a notice counts the cards of its own that stay, and one that came in among them; RED (that one not counted): one too few', [says(LINES), says(noNew)]);
});

await section('§2 a jump', async () => {
  const bad = [], landed = []; let asks = 0;
  for (const name of ['a stretch copied whole', 'three places', 'a copy that ends inside a message; compacted', 'rows with no id']) for (const on of [false, true]) {
    const recs = ALL[name], w = await windowNear(recs, { from: recs.length - 6 }), place = placesOf(recs), due = twinOf(recs, place), at = on ? { at: '1' } : {}; await known(w);
    // the pages of a jump, read downward from the file's first line to its end
    const cards = await downward(w, 7, { on });
    if (J(sigs(cards)) !== J(due)) bad.push([name, on, sigs(cards).filter((s) => !due.includes(s)).slice(0, 2), due.filter((s) => !sigs(cards).includes(s)).slice(0, 2), [cards.length, due.length]]);
    // …and upward again, as the page above a jump's page is asked
    const up = []; for (let end = recs.length, i = 0; end > 0 && i < 60; i++) { const r = await ask(w, { ...at, endLine: String(end), count: '9', whole: '1' }, { on }); up.unshift(...r.messages); if (!(r.fromLine < end)) break; end = r.fromLine; }
    if (J(sigs(up)) !== J(due)) bad.push([name, on, 'up', [up.length, due.length]]);
    // EACH LINE JUMPED TO, as the map or a hit names it: the page is that of its record's first line, and says so
    for (let l = 0; l < recs.length; l++) {
      if (!(recs[l].type === 'user' || recs[l].type === 'assistant') || answers(recs[l])) continue; asks++;
      const start = Math.max(0, l - 3), one = place(l), go = (x) => ask(w, { ...at, startLine: String(start), count: '7', whole: '1', want: String(l), ...x }, { on }); let r = await go({});
      if (r.fromLine > one) r = await go({ follows: '1' });   // as the page asks again for a message begun above its first line
      if ((one === l ? r.landed !== undefined : r.landed !== one) || !(r.fromLine <= one && one < r.toLine)) landed.push([name, on, l, one, r.landed, r.fromLine, r.toLine]);
    }
  }
  ok(bad.length === 0, 'the pages of a jump, down the whole file and up again: each record once, at its first line', bad.slice(0, 3));
  ok(landed.length === 0 && asks > 100, `${asks} jumps, one to each message of a person's or the agent's: the page holds its record's first line, and names it where another was asked for`, landed.slice(0, 4));
});

const BARE = { route: [["places = FILE.placesOf({ fp, gap, backend: ref.backend, host: ref.host || null }),", 'places = null,']] };
await section('§3 the map and the search', async () => {
  const none = doorWith('as-released', BARE), bad = []; let passed = 0;
  for (const name of ['a stretch copied whole', 'three places', 'a compaction that keeps its last turns']) for (const from of beginsOf(ALL[name])) {
    const recs = ALL[name], w = await windowNear(recs, { from }), place = placesOf(recs, w.begin, w.end); await known(w);
    const rows = async (door) => ({ map: (await ask(w, { fullturnmap: '1' }, { door })).fullTurns.map((x) => x.line), four: (await ask(w, { search: 'four', page: '1' }, { door })).hits.map((h) => h.line).sort((a, b) => a - b), hits: (await ask(w, { search: 'lamp', page: '1' }, { door })).hits.map((h) => h.line).sort((a, b) => a - b), more: (await ask(w, { search: 'rang', page: '1' }, { door })).hits.map((h) => h.line).sort((a, b) => a - b) });
    const all = await rows(none), got = await rows(DOOR), due = Object.fromEntries(Object.entries(all).map(([k, v]) => [k, v.filter((l) => place(l) === l)]));
    passed += Object.keys(all).reduce((n, k) => n + all[k].length - due[k].length, 0);
    if (J(got) !== J(due) || !got.map.length || !got.hits.length) bad.push([name, w.begin, got, due]);
    const m = await ask(w, { fullturnmap: '1' }), at = m.fullTurns.map((x) => x.ts); if (m.firstTs !== Math.min(...at) || m.lastTs !== Math.max(...at) || !(m.lastTs > 0)) bad.push([name, 'the times', m.firstTs, m.lastTs, at]);
  }
  ok(bad.length === 0 && passed > 15, `the map's rows and a search's hits: each record at its one place for the window (${passed} rows and hits of a second place are not told); the map begins and ends with the oldest and the newest of its rows`, bad.slice(0, 2));
  // …BUT WHAT THE LIST's CARD LACKS: an answer that was not written again is found on the page above, whose card has it
  const P = PARTED(), p = await windowNear(P.recs, { from: P.from }), lines = async (q) => (await ask(p, { search: q, page: '1' })).hits.map((h) => h.line).sort((a, b) => a - b); await known(p);
  const four = await lines('four'), it = await lines('raising it');
  ok(J(four) === J([9, 19]) && it.length === 1, 'the answer of a call that the list holds with none: found, at the call above the list; the one the list has: once, there', { four, it });
  // A COPY THAT BEGINS INSIDE A MESSAGE numbers that one's cards from there: the hit of each place is of one message all the same
  const I = (() => { const S = stretch('inside'); return file(near('i1'), S, near('i2'), () => again(S.slice(4)), near('i3'), near('i4')); })(), inn = await windowNear(I, { from: I.length - 2 }), whole2 = doorWith('whole-name', { service: [["partOf = (id) => cardKeyOf(id).replace(/@L\\d+/, '').replace(/\\.\\d+$/, '')", "partOf = (id) => cardKeyOf(id).replace(/@L\\d+/, '')"]] }); await known(inn); await known(inn, whole2);
  const hangs = async (door) => (await ask(inn, { search: 'hangs', page: '1' }, { door })).hits.map((h) => h.line), hung = [await hangs(DOOR), await hangs(whole2)];
  ok(J(hung[0]) === J([6]) && hung[1].length === 2, 'a copy that begins inside a message: one hit, at the first line; RED (the whole name compared): two', hung);
  // WHOSE LIST A HIT IS LOOKED FOR IN: a View's own, by its mark. One that cannot be had, or a window that names none: every hit stays, never one less
  const V = PLAIN('whose').recs, live = await windowNear(V, { from: 13 }), v = await windowNear(V, { from: 13, view: true }), found1 = async (w) => (await ask(w, { search: 'lamp', page: '1' })).hits.map((h) => h.line).sort((a, b) => a - b); await known(live); await known(v);
  const bare1 = await found1(v); v.rs = SS.noteViewStamp(v.sid, v.conv, v.stamp, await TSV.ownListOf({ id: v.sid, conv: v.conv, cwd: CWD, stamp: v.stamp }));
  const whose = { live: await found1(live), own: await found1(v), none: bare1 };
  ok(typeof v.rs === 'string' && whose.live.length === 1 && J(whose.own) === J(whose.live) && whose.none.length === 2 && whose.none.includes(whose.live[0]), 'a hit whose record the list holds: told once, from a live window and from a View by its own list; a View whose list cannot be had: both places stay', whose);
  // A PAGE OF HITS THAT LIES WHOLLY ABOVE A LIST NOBODY HOLDS reads none for it; a live window's stands in memory
  const far1 = LONG(), pagesOf = async (w, door) => {
    const R = SS.SessionMessages.prototype, was = R.readOwn, out = []; let reads = 0, before1 = null; R.readOwn = function (...a) { reads++; return was.apply(this, a); };
    try { for (let i = 0; i < 9; i++) { reads = 0; const r = await ask(w, { search: 'raise the lamp', page: '1', ...(before1 === null ? {} : { before: String(before1) }) }, { door }); out.push([reads > 0, r.hits.length, r.covered[1] <= w.begin]); if (!r.more) break; before1 = r.before; } } finally { R.readOwn = was; }
    return out;
  };
  const near1 = await windowNear(far1, { from: 301 }), open1 = await windowNear(far1, { from: 301, view: true }), always = doorWith('list-read-anyway', { service: [[' && (!above || (!own && liveWithHistory(norm(ref))))) try', ') try']] }); open1.rs = SS.noteViewStamp(open1.sid, open1.conv, open1.stamp, await TSV.ownListOf({ id: open1.sid, conv: open1.conv, cwd: CWD, stamp: open1.stamp })); await known(near1); await known(open1); await known(open1, always);
  const above1 = { live: await pagesOf(near1, DOOR), view: await pagesOf(open1, DOOR), always: await pagesOf(open1, always) };
  ok(J(above1.live) === J([[false, 30, false], [false, 0, true]]) && J(above1.view) === J([[true, 30, false], [false, 10, true]]), 'thirty messages the list holds, each written above it too: a live window\'s hits are the list\'s; a View\'s second page, wholly above its list, reads no list, and its ten hits stay', above1);
  ok(J(above1.always) === J([[true, 30, false], [true, 0, true]]), 'RED (the list read whatever the page covers): it is read and drawn whole once more for a page above it', above1.always);
  // THE NEWEST HITS FIRST, fifty a page: a second place whose first one a later page will find is told at that one already, and the bar keeps the two as one by their name
  const L = LONG(), q = await windowNear(L, { from: L.length - 2 }), sets = []; await known(q); let before = null;
  for (let i = 0; i < 9; i++) { const r = await ask(q, { search: 'raise the lamp', page: '1', ...(before === null ? {} : { before: String(before) }) }); sets.push(r); if (!r.more) break; before = r.before; }
  const found = new Map(sets.flatMap((r) => r.hits).map((h) => [partOf(h), h.line])), due1 = L.map((_, l) => l).filter((l) => l < 300 && l % 10 === 0), early = sets[0].hits.filter((h) => h.line < sets[0].covered[0]).length;
  ok(sets.length > 1 && !sets[sets.length - 1].more && early > 5 && sets.flatMap((r) => r.hits).every((h) => h.line < 300) && J([...found.values()].sort((a, b) => a - b)) === J(due1), 'thirty messages, each written twice, found by pages: a hit is told at its record\'s first line on the first page too, thirty in all', { pages: sets.map((r) => [r.hits.length, r.covered, r.more]), early });
});

await section('§4 the fact\'s life on the hub', async () => {
  const { S, recs } = PLAIN('life'), w = await windowNear(recs, { from: recs.length - 2 }), row = await known(w), more = file(near('l4')).concat(again(S)), was = row.mark.line;
  // THE FILE GREW: asked again behind the next answer once a minute has passed, and what was told stays told meanwhile
  fs.appendFileSync(w.fp, more.map(line).join('')); let looks = 0; const real = CX.transcriptFoldsAsync; CX.transcriptFoldsAsync = (fp, b, q, ...a) => { if (q.kind === 'repeats') looks++; return real(fp, b, q, ...a); };
  let soon, then; try { soon = await known(w); const n = looks; soon = [n, soon.mark.line]; row.at = -Infinity; then = await known(w); then = [looks, then.mark.line]; await known(w); then.push(looks); } finally { CX.transcriptFoldsAsync = real; }
  ok(J(soon) === J([0, was]) && J(then) === J([1, recs.length + more.length, 1]), 'a file that grew is looked at again, at most once a minute; one that did not is never', { soon, then });
  // ANOTHER FILE under its name, as long, each line begun where the old one's was, and nothing in it written again: nothing the old one told is said of it, for its number is another
  const all = recs.concat(more), copied = laterOf(all), other = all.map((r, l) => (copied.has(l) ? mint({ ...JSON.parse(J(r)), uuid: uid() }) : r)), named = doorWith('any-number', { keep: [[' && String(m.dev) === String(at.fid.dev) && String(m.ino) === String(at.fid.ino)', '']] }); await known(w, named);
  fs.writeFileSync(`${w.fp}.new`, other.map(line).join('')); fs.renameSync(`${w.fp}.new`, w.fp);
  const jump = await ask(w, { at: '1', startLine: '0', count: '100', whole: '1' }, { on: true }), place = placesOf(other), guess = await ask(w, { at: '1', startLine: '0', count: '100', whole: '1' }, { on: true, door: named });   // asked by the road of ids: a file held whole that is not the stamp's has no gap otherwise
  ok(copied.size > 15 && jump.toLine === other.length && J(sigs(jump.messages)) === J(twinOf(other, place)) && place(all.length - 1) === all.length - 1, 'another file under the same name, its lines begun at the same bytes: each of them is shown, whatever the old one\'s were', [jump.messages && jump.messages.length, jump.toLine]);
  ok(guess.toLine === other.length && guess.messages.length > 5 && guess.messages.length < jump.messages.length, 'RED (its number not asked): what the old file told is said of the new one, and messages are missing', [guess.messages && guess.messages.length, jump.messages && jump.messages.length]);
  // AN ASK KEEPS THE FACT IT BEGAN WITH: another look came home while it was on its way. The fact and what it was told of are one object, and the reader is handed four numbers of it
  const k = await windowNear(PLAIN('pair').recs, { from: 13 }), held1 = await known(k), first1 = held1.mark, gapNow = { totalLines: k.recs.length, read: { fid: { dev: first1.dev, ino: first1.ino }, held: [k.begin, k.end], told: first1 } }, newer = Object.freeze(Object.defineProperty({ ...first1 }, 'runs', { value: [] }));
  const under = (F) => { F._keptForTest.set(k.fp, { ...held1, mark: newer }); const p = F.placesOf({ fp: k.fp, gap: gapNow, backend: 'claude' }); return p && p.list.at(3); }, newest = MUT.load('src/server/read-once-file.js', changed('src/server/read-once-file.js', [['m = at.told, same', 'm = row.mark, same']], 'newest-fact'), 'newest-fact');   // stale-pins: kept — the red copy's own text
  const pair = [under(FILE), under(newest), Object.keys(first1), Object.isFrozen(first1), first1.runs.length > 0];
  ok(J(pair) === J([placesOf(k.recs, k.begin, k.end)(3), null, ['dev', 'ino', 'line', 'byte'], true, true]) && pair[0] > 3, 'an ask under way when a newer look comes home is judged by the fact it began with; RED (by the newest there is): by one its file was never held against', pair);
  // THE SAME FILE WRITTEN ANEW under its own number, one line less at its head: every line that was told is another's now
  const n = await windowNear(PLAIN('anew').recs, { from: 14 }), less = n.recs.slice(1), whole = async (door = DOOR) => { const r = await ask(n, { startLine: '0', count: '100', whole: '1' }, { door }); return [r.toLine, J(sigs(r.messages))]; }, blind = doorWith('blind', { keep: [['m = at.told, same', 'm = row.mark, same']] });   // stale-pins: kept — the red copy's own text
  const old = await known(n), was1 = [old.mark.line, old.mark.byte]; await known(n, blind); fs.writeFileSync(n.fp, less.map(line).join(''));
  const wrong = await whole(blind), now = await whole(), every = J(twinOf(less, (l) => l)); old.at = -Infinity; const told1 = await known(n), then1 = await whole();
  ok(now[0] === less.length && now[1] === every && told1.mark.line === less.length && told1.mark.byte !== was1[1] && then1[1] === J(twinOf(less, placesOf(less))), 'a file written anew under its own number: each of its lines is shown until it is looked at again, then each record once', { was1, mark: told1.mark, now: now[1] === every });
  ok(wrong[1] !== every && wrong[1] !== then1[1] && JSON.parse(wrong[1]).length > 3, 'RED (the number alone asked): the old lines are said of the new ones, and messages are missing', wrong[0]);
  // A LOOK THAT FAILS: both places are shown, and the journal says it once a file
  const f = await windowNear(PLAIN('fails').recs, { from: 14 }), warn = console.warn, told = []; console.warn = (...x) => { told.push(String(x[0])); };
  CX.transcriptFoldsAsync = (fp, b, q, ...a) => (q.kind === 'repeats' ? Promise.reject(Object.assign(new Error(`cannot read ${fp}`), { code: 'EIO' })) : real(fp, b, q, ...a)); let shown;
  try { const r = await known(f); r.at = -Infinity; await known(f); shown = differs(f, await upward(f, 2000)); } finally { CX.transcriptFoldsAsync = real; console.warn = warn; }
  const lines = told.filter((x) => /written twice/.test(x));
  ok(!!shown && shown.lostN === 0 && shown.twiceN > 0 && lines.length === 1 && lines[0].includes('EIO') && !lines[0].includes(f.conv) && !lines[0].includes(CWD), 'a look that fails twice: the page shows both places, one line in the journal with the cause and no name of the file', { shown, lines });
  // WHO HAS NONE, and no more files than the bound are kept
  const gap = { read: { fid: { dev: 1, ino: 2 }, held: null }, totalLines: 9 }, ask1 = async (x) => { let n = 0; CX.transcriptFoldsAsync = () => { n++; return Promise.resolve(null); }; try { const got = FILE.placesOf({ fp: '/nowhere/one', gap, backend: 'claude', ...x }); await pause(1); return [got, n]; } finally { CX.transcriptFoldsAsync = real; } };   // a look is sent behind the answer
  const noOne = []; for (const x of [{ host: 'a-machine' }, { backend: 'codex' }, { gap: { ...gap, parts: [] } }, { gap: { totalLines: 9 } }, { gap: null }, { fp: null }]) noOne.push(await ask1(x)); const some = await ask1({ fp: '/nowhere/two' });
  CX.transcriptFoldsAsync = () => Promise.resolve(null); try { for (let i = 0; i < 300; i++) FILE.placesOf({ fp: `/nowhere/${i}`, gap, backend: 'claude' }); await pause(1); } finally { CX.transcriptFoldsAsync = real; }
  ok(noOne.every(([x, n]) => x === null && n === 0) && J(some) === J([null, 1]) && !FILE._keptForTest.has('/nowhere/one') && FILE._keptForTest.size === 256, 'a paired machine\'s file, an agent whose cards name no record, a conversation in several files, a gap that says no file: nothing is looked for; of three hundred files two hundred and fifty-six are kept', [noOne.length, FILE._keptForTest.size]);
  const inner = ['read', 'held', 'still', 'apart', 'load', 'runs', 'fid'].filter((k) => TOLD.has(k));
  ok(inner.length === 0 && ['messages', 'fromLine', 'landed', 'gap', 'tailStartLine', 'hits'].every((k) => TOLD.has(k)), 'what the hub knows of the file\'s lines stays on it: no answer names it', [inner, [...TOLD]]);
  // WHICH BYTES A LIST WAS READ FROM: its load's word; a View's list goes on, and says itself how far; none said, none taken
  ok(J([SEAM.loadOf({ byte: 9, load: { from: 5, to: 7 } }), SEAM.loadOf({ byte: 9, load: { from: 5, to: 7 } }, { end: { at: 12 } }), SEAM.loadOf({ byte: 9 }, { end: { at: 12 } }), SEAM.loadOf({ byte: 9 }), SEAM.loadOf(null, { end: { at: 3 } })]) === J([{ from: 5, to: 7 }, { from: 5, to: 12 }, { from: 9, to: 12 }, null, null]), 'the bytes a list was read from: its stamp\'s word, a View\'s own end, or none');
});

await section('§4 the loop turns before each conversion of a page', async () => {
  const MM = mod('src/message-manager.js').MessageManager.prototype, was = MM.convertHistory, w = await windowNear(PLAIN('turns').recs, { from: 14 }), atOnce = doorWith('no-turn', { service: [['await new Promise((res) => setImmediate(res)); const mm', 'const mm']] }); await known(w); await known(w, atOnce);
  const turnsOf = async (door, on) => { const at = []; let turn = 0, go = true; const tick = () => { turn++; if (go) setImmediate(tick); }; tick(); MM.convertHistory = function (...a) { at.push(turn); return was.apply(this, a); }; try { await ask(w, { ...(on ? { at: '1' } : {}), endLine: String(w.begin), count: '2000' }, { on, door }); } finally { go = false; MM.convertHistory = was; } return at; };
  const [slab, range, red] = [await turnsOf(DOOR, false), await turnsOf(DOOR, true), await turnsOf(atOnce, false)], apart = (l) => l.length > 1 && new Set(l).size === l.length;
  ok(apart(slab) && apart(range), 'a page is converted whole and once more by its own records, each in a turn of the loop of its own', { slab, range });
  ok(red.length === slab.length && !apart(red), 'RED (no turn between): two conversions hold the loop as one', red);
});

/** a reader of made-up pages of ten lines, a card a line; `once` as the rule says it */
const pageRead = async (P, once, { from = 100, down = false, end = 100, refuse = 0, said = {} } = {}) => {
  let asks = 0; const read1 = async (at) => {
    if (++asks === refuse) return { refused: 'range-not-ready' };
    const a = at === null ? from : at, lo = down ? a : Math.max(0, a - 10), hi = down ? Math.min(end, a + 10) : a, page = { messages: Array.from({ length: hi - lo }, (_, i) => ({ id: `x:${lo + i}`, srcLine: lo + i })), fromLine: lo, toLine: hi, n: asks };
    return Object.defineProperty(page, 'apart', { value: { calls: new Set() } });
  };
  const r = await P.pageOf(once, read1, async (p) => ({ cards: p.messages, said: said[p.n] || null }), down ? { down, end } : {});
  return [asks, r.page && r.page.fromLine, r.page && r.page.toLine, r.cards && r.cards.length, r.said];
};
await section('§5 a page read on', async () => {
  const some = (...l) => ({ own: (x) => l.includes(x) }), got = { plain: await pageRead(FILE, null), once: await pageRead(FILE, some(95, 3)), on: await pageRead(FILE, some(75, 3), { said: { 1: 'unread' } }), four: await pageRead(FILE, some(3)), last: await pageRead(FILE, some()), down: await pageRead(FILE, some(35, 90), { down: true, from: 0 }), refused: await pageRead(FILE, some(3), { refuse: 1 }), later: await pageRead(FILE, some(3), { refuse: 2 }) };
  ok(J(got) === J({ plain: [1, 90, 100, 10, null], once: [1, 90, 100, 1, null], on: [3, 70, 100, 1, 'unread'], four: [4, 60, 100, 0, null], last: [1, 0, 100, 0, null], down: [4, 0, 40, 1, null], refused: [1, undefined, undefined, null, null], later: [2, 90, 100, 0, null] }), 'a page whose cards all went is read on, four pages at most, and says the lines covered in all; nothing left behind it: it says so; a refusal keeps its name, one that comes later ends the page where it was', got);
  const L = (once, at, n, o) => { const x = ONCE.pageLines(once, at, n, o); return [x.from, x.to]; }, few = some(3, 4, 9), far = some(10, 200), down = (end) => ({ down: true, end });
  const read1 = [L(few, 20, 5), L(few, 9, 2), L(few, 3, 2), L(few, 0, 2), L(few, 10, 3, down(20)), L(few, 5, 9, down(12)), L(far, 130, 5), L(far, 150, 5), L(far, 50, 5, down(300)), L(far, 150, 5, down(300)), L(some(), 90, 5), L(some(30000), 29000, 5), L(some(30000), 100, 5, down(40000))];
  ok(ONCE.EDGE === 64 && J(read1) === J([[5, 10], [7, 9], [1, 3], [0, 0], [20, 20], [5, 12], [6, 11], [145, 150], [136, 141], [150, 155], [0, 0], [8995, 9000], [20036, 20041]]), 'the lines a page reads: a stretch that has its place elsewhere is passed over, up and down, but for the sixty-four lines of it before one that has its own, and twenty thousand of them at most; nothing is read where nothing is left', read1);
});

await section('§6 red copies', async () => {
  const { recs } = PLAIN('reds'), w = await windowNear(recs, { from: 14 }), walk = async (door, x = w) => { await known(x, door); return differs(x, await upward(x, 2000, { door })); };
  const bare = differs(w, await upward(w, 2000, { door: doorWith('bare', BARE) }));
  ok(!!bare && bare.lostN === 0 && bare.twiceN === 7, 'RED (as released): the stretch stands on the page and in the list', bare);
  const late = await windowNear(PLAIN('reds2').recs, { from: 12, upTo: 14 }), cut = twinOf(late.recs.slice(0, 14), (l) => l), endless = doorWith('no-end', { keep: [['begin: at.held[0], end: at.held[1] }', 'begin: at.held[0], end: Infinity }']] }); await known(late, endless);
  const lost = differs(late, await upward(late, 2000, { door: endless }), cut);
  ok(!!lost && lost.lostN > 0, 'RED (a list\'s end not asked): what was written again after the load is on no page and in no list', lost);
  const P = PARTED(), p = await windowNear(P.recs, { from: P.from }), names = doorWith('no-calls', { rule: [['(calls.has(c.toolCallId) ? [c] : [])', '[]']] }), joined = doorWith('not-apart', { keep: [['ONCE.onePlace(back.cards, by, next.apart)', 'ONCE.onePlace(back.cards, by, { calls: next.apart.calls })']] }); await known(p, names); await known(p, joined);
  const [cards, whole1] = await Promise.all([names, joined].map(async (door) => (await upward(p, 2000, { door })).flatMap((x) => x.messages)));
  ok(cards.length > 4 && !cards.some((m) => partOf(m) === `t:${P.call}`) && cards.some((m) => wordsOf(m) === 'part: raising it'), 'RED (each card by its first record alone): the call\'s answer is nowhere', cards.map(sigOf).slice(-6));
  ok(whole1.length > 4 && whole1.some((m) => partOf(m) === `t:${P.call}`) && !whole1.some((m) => wordsOf(m) === 'part: raising it'), 'RED (its own records not read apart): the words written into a card that goes are nowhere', whole1.map(sigOf).slice(-6));
  const gone = {}; for (const [name, make] of Object.entries(JOINED)) for (const on of [false, true]) { const recs1 = make(), x = await windowNear(recs1, { from: recs1.length - 2 }); await known(x, joined); const d = differs(x, await upward(x, 2000, { on, door: joined }), firstsAbove(recs1, x.begin), []); gone[`${name}${on ? ' range' : ''}`] = d && d.lostN; }
  // (two pictures with a stretch between them stand on two cards of the page by themselves)
  const apart = Object.keys(gone).filter((k) => k.startsWith('pictures around')); ok(Object.values(gone).length === 12 && apart.every((k) => gone[k] === null) && Object.entries(gone).every(([k, n]) => apart.includes(k) || n > 0), 'RED (the same, on the other files, by both roads): a message, words or a picture stand nowhere', gone);
  // …THE MESSAGE WITH ITS WORDS NINETY LINES ABOVE, by the range's cards: looked for among the near lines alone, it is on no page
  const f = await windowNear(FAR_OFF(), { from: FAR_OFF().length - 2 }), short = doorWith('near-alone', { service: [['rc.fromLine - ONCE.FAR)', 'rc.fromLine - ONCE.EDGE)']] }); await known(f); await known(f, short);
  const miss = differs(f, await upward(f, 7, { on: true, door: short }), firstsAbove(f.recs, f.begin), []);
  ok(!!miss && miss.lostN === 2 && miss.twiceN === 0 && miss.missing.join() === 'user far: go on,assistant far: farther.', 'RED (looked for in the near lines alone): a message sent in the middle of a turn, and the answer behind it, are on no page', miss);
  // …THE ANSWER ALONE, where a page downward begins with it: its words went into the card of an answer ninety lines above, which says them where it stands
  const k = await windowNear(THIRD(), { from: THIRD().length - 2 }); await known(k);
  const asks1 = doorWith('messages-alone', { service: [['ONCE.intoAbove(rc.messages, all, once, rc)', "ONCE.intoAbove(rc.messages, all.filter((c) => c.role === 'user'), once, rc)"]] }); await known(k, asks1);
  const homes = []; for (const door of [DOOR, asks1]) homes.push(sigs(await downward(k, 7, { on: true, end: k.begin, door })).filter((s) => s === 'assistant third: and home').length);
  ok(homes.join() === '1,2', 'the last words of an answer, ninety lines behind the card they went into: once on the pages of a jump; RED (a message alone asked after): twice', homes);
  // …THE WORDS THAT STAND FAR BELOW, written into the page's last card: the lines close by do not tell it
  const flat = doorWith('near-below', { service: [['!ONCE.sameWords(rc.messages, all, once)', 'false']] }); await known(f, flat); const over = differs(f, await upward(f, 7, { on: true, door: flat }), firstsAbove(f.recs, f.begin), []);
  ok(!!over && over.lostN === 0 && over.twiceN === 1 && /far: farther/.test(over.more[0]), 'RED (the page\'s last card not looked at farther down): it says the words of a message ninety lines below beside its own, and they stand twice', over);
  const c1 = (line, role = 'user') => ({ id: `s:u:${line}`, srcLine: line, role, content: [{ type: 'text', text: 'a' }] }), into = (page, near, own = () => true) => ONCE.intoAbove(page, near, { own }, { fromLine: 3, toLine: 6 });
  const asked = [into([], [c1(3)]), into([c1(3)], [c1(3)]), into([c1(3)], [c1(3), c1(3)]), into([c1(4)], [c1(4), c1(5, 'assistant')]), into([], [c1(2), c1(6)]), into([], [c1(3)], (l) => l !== 3), into([], [c1(3, 'system')]), into([], [c1(3, 'tool')])];
  ok(J(asked) === J([true, false, true, true, false, false, false, false]), 'whether the lines above are read on: where the lines read draw a message or words on a line of the page where the page has none; not for a line that is no place of its record, one beside the page, a notice or a call', asked);
  // …A CARD OF PICTURES IS CLOSED BY WHAT WAS PASSED OVER, as an answer is: by its own records alone too the second picture makes a card of its own
  const A = AROUND(), other = new Set([...laterOf(A).keys()].map((l) => A[l])), cardsOf = (MM) => { const mm = new MM('around'); mm.convertHistory(ONCE.listFacts(A, other, { whole: true })); return mm.messages.filter((m) => m.imageAttachment).map((m) => m.content.map((b) => b.data)); };
  const open = MUT.load('src/message-manager.js', changed('src/message-manager.js', [['    if (this._listFacts) this._listFacts.shut = this._lastPlaced() || null;\n', '']], 'open-pictures'), 'open-pictures').MessageManager, pics = [cardsOf(mod('src/message-manager.js').MessageManager), cardsOf(open)];
  ok(J(pics) === J([[['DDDD'], ['EEEE']], [['DDDD', 'EEEE']]]), 'RED (a card of pictures left open): both pictures on the first card, and the second once more on its own', pics);
  // …AND A TURN'S FIGURE, written on the last card there was: a copied answer's, which goes; the page's own answer has it by its own records
  const X = (id, srcLine, meta) => ({ id, srcLine, role: 'assistant', content: [{ type: 'text', text: id }], meta }), two = (M) => [...M.readApart([X('a', 1), X('b', 2, { turn: 7 })], [X('a', 1, { turn: 7 })], { own: (l) => l === 1 }).words.values()].map((c) => c.meta), wordsOnly = MUT.load('src/read-once.js', changed('src/read-once.js', [[' || !equal(one.meta, c.meta)', '']], 'words-only'), 'words-only');
  ok(J([two(ONCE), two(wordsOnly)]) === J([[{ turn: 7 }], []]), 'a turn\'s figure that a copied answer had taken stands on the page\'s own; RED (words alone compared): it is on no card', [two(ONCE), two(wordsOnly)]);
  const t = await windowNear(TAKEN(), { from: 13 }), early = doorWith('strike-behind', { keep: [['    back = await wear(next, by, by && next.apart.extra);\n', '    if (by) next.messages = ONCE.onePlace(next.messages, by, next.apart);\n    back = await wear(next, by, by && next.apart.extra);\n']] }); await known(t, early);
  const drawn = (await upward(t, 2000, { door: early })).flatMap((x) => x.messages), struck = drawn.filter((m) => m.rewound).length;
  ok(drawn.length > 2 && struck === 0, 'RED (left out before the strike): the message a rewind names is no longer there to count from, and what was said behind it stands', struck);
  const stay = doorWith('where-asked', { route: [['landed = places && want >= 0 && !places.alone.own(want) ? places.alone.at(want) : null;', 'landed = null;']] }); await known(w, stay);
  const j = await ask(w, { startLine: '17', count: '4', whole: '1', want: '19' }, { door: stay });
  ok(j.landed === undefined && j.messages.length > 0 && !j.messages.some((m) => m.srcLine === 7 || m.srcLine === 19), 'RED (the page of the line asked for): the message jumped to is not on it', j.messages.map((m) => m.srcLine));
  const wall = MUT.load('src/server/read-once-file.js', changed('src/server/read-once-file.js', [['const PAGES = 4;', 'const PAGES = 1;']], 'one-page'), 'one-page');
  ok(J(await pageRead(wall, { own: (l) => l === 75 })) === J([1, 90, 100, 0, null]), 'RED (one page and no more): a person who scrolled up is given an empty one');
  const waits = doorWith('first-only', { rule: [['return held.get(f) ?? f; };', 'return f; };']] }), d = await walk(waits);
  ok(!!d && d.twiceN === 4 && d.lostN === 0, 'RED (a record\'s first line, whatever the list holds): the pages repeat the list', d);
  // THE LIST's RULE for what the whole file's conversion draws: it draws a call at its first line and at no other
  const oneRule = doorWith('one-rule', { route: [['req.query.whole || wholeDraws ? places.alone : places.list', 'places.list']] }); await known(w); await known(w, oneRule);
  const tools = async (door) => { const cards = []; for (let end = recs.length, i = 0; end > 0 && i < 9; i++) { const r = await ask(w, { at: '1', endLine: String(end), count: '9', whole: '1' }, { on: true, door }); cards.push(...r.messages.filter((m) => m.role === 'tool').map(partOf)); if (!(r.fromLine < end)) break; end = r.fromLine; } return new Set(cards).size; }, calls = [await tools(DOOR), await tools(oneRule)];
  ok(calls[0] === 2 && calls[1] === 1, 'RED (one rule for all): a call whose second place the list holds is on no page of the range\'s cards', calls);
  // …AND WHERE A CALL's CARD STAYS, by the records: one of the list whose answer stands above it, not one whose answer the list has, nor one read further up, nor one that stands here in its own place
  const at = (l, r) => Object.defineProperty(JSON.parse(J(r)), '__line', { value: l }), R = (id, words) => result(id, words), OWN = (own, above) => ({ own: (l) => own.includes(l), above: (l) => above.includes(l) });
  const CASES = [[[at(3, call('msg_s', 'toolu_s1')), at(4, R('toolu_s1'))], OWN([4], [4])], [[at(3, call('msg_s', 'toolu_s1')), at(40, R('toolu_s1'))], OWN([40], [])], [[at(3, call('msg_s', 'toolu_s1')), at(4, R('toolu_s1'))], OWN([4], [3, 4])], [[at(3, call('msg_s', 'toolu_s1')), at(4, R('toolu_s1'))], OWN([3, 4], [3, 4])]];
  const stays = (M) => CASES.map(([recs1, once]) => [...M.callsKept(recs1, once)]), any = MUT.load('src/read-once.js', changed('src/read-once.js', [['} else if (above(line)) for', '} else for']], 'any-answer'), 'any-answer');
  ok(J(stays(ONCE)) === J([['toolu_s1'], [], [], []]), 'which calls stay though their record has its place elsewhere: four cases', stays(ONCE));
  ok(J(stays(any)[1]) === '["toolu_s1"]', 'RED (any answer keeps its call on the page): a call the list holds with its answer stands twice', stays(any));
  // A CARD THAT STANDS ONLY BY ITS OWN RECORDS: where it comes in, what it wears, and its name: its line's above the list, its record's in the list's own part
  const C = (id, srcLine, x = {}) => ({ id: `g:${id}`, srcLine, role: 'assistant', content: [{ type: 'text', text: id }], turnIndex: 1, ...x }), own = { own: (l) => l !== 2 && l !== 5 };
  const lay = (held, mark) => ONCE.onePlace([C('m:a', 1, { turnIndex: 4, ...mark }), C('m:b', 2, { turnIndex: 5, ...mark }), C('m:c', 6)], own, { calls: new Set(), words: new Map(), extra: new Map([['x', C('m:d', 3)], ['y', C('m:c', 4)]]), held }).map((c) => [c.id.slice(2), c.turnIndex, c.rewound || '']);
  ok(J(lay(9, { rewound: 'rollback' })) === J([['m:a', 4, 'rollback'], ['m:d@L3', 5, 'rollback'], ['m:c@L4', 5, 'rollback'], ['m:c', 1, '']]) && J(lay(3, { rewound: 'superseded' })) === J([['m:a', 4, 'superseded'], ['m:d', 5, ''], ['m:c@L4', 5, ''], ['m:c', 1, '']]), 'a card that comes in at its line\'s place counts with the turn before it and is taken back with it; its name is its line\'s, and in the list\'s part its record\'s, but where that one is worn', [lay(9, { rewound: 'rollback' }), lay(3, { rewound: 'superseded' })]);
  // …AND THE EDGE of a stretch: a page of one line ends between the call and its answer
  const E = PARTED(), e = await windowNear(E.recs, { from: E.from }), bold = doorWith('no-edge', { rule: [['SKIP_MAX = 20000, EDGE = 64,', 'SKIP_MAX = 20000, EDGE = 0,']] }); await known(e, bold);
  const told = async (door) => (await upward(e, 1, { door })).flatMap((p1) => p1.messages).filter((m) => partOf(m) === `t:${E.call}`).map((m) => m.status), edge = [await told(DOOR), await told(bold)];
  ok(J(edge) === J([['complete'], []]), 'RED (a stretch passed over to its very end): the call and its answer are on no page', edge);
});
report();
