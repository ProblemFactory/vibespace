#!/usr/bin/env node
// A RECORD IS READ ONCE, WHAT STANDS ABOVE THE LIST (E8, row B-54e3, unit B commit (b); lane lg-vault-file, 主开发 r16307 / r16542). The loaded list shows each record once
// (scripts/test-read-once.mjs), and which lines of a file are a second place is told by the folds (scripts/test-read-once-file.mjs). HERE both meet: THE PAGES ABOVE THE LIST, by the real route and
// service. The windows, the judge and the twin, and how a red is made: scripts/lib/read-once-world.mjs. THE OTHER HALF (a rewind, a jump, the map and the search, the fact's life): scripts/test-read-once-asks.mjs.
//   §1 THE PAGES ABOVE A LIST: every file, begun inside a stretch, between its places and behind them; whole and seven lines at a time; the range's cards and the old slab; a View
//   §2 A LIST HAS AN END TOO: a stretch written again after the load; the first page before the fact is known; how far a View's own list goes, and how far the window says; nothing but second
//      places above
//   §3 NEVER A WORD LESS: a call whose answer was not written again, words that were written over, pages of any length; a call answered in the list alone; one card of two records, one
//      of them shown elsewhere (words behind words, pictures behind pictures and around a stretch, the same words sent again, close by and far above); a helper's record among them, thinking beside
//      words; the lines about a page past their bound
//      What the list has from the output ring alone (the ring kept from before, the conversation since grown elsewhere) stands once
//   §4 THE ANCHOR that stands on two lines
//   §5 A LIST THAT LET ITS HEAD GO (a floor): what stood in it, and is written again below
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import { again, call, said as words, typed, result, stretch, near, file, FILES } from './lib/twice-written.mjs';
import { THIRD, EDGED, ok, report, J, pause, mod, read, CX, SS, N, LINES, TSV, VL, CWD, ALL, MUT, changed, doorWith, DOOR, ask, known, startsOf, windowOn, windowNear, placesOf, partOf, wordsOf, sigs, twinOf, firstsAbove, upward, downward, drawnBeside, differs, section, beginsOf, PLAIN, LONG, PARTED, OPEN, GOES_ON, HELPED, FAR_OFF, FAR_OVER, JOINED } from './lib/read-once-world.mjs';

await section('§1 the pages above a list', async () => {
  const bad = [], at = { windows: 0, walks: 0, pages: 0, range: 0, passed: 0 }, premises = [];
  for (const [name, recs] of Object.entries(ALL)) for (const [k, from] of beginsOf(recs).entries()) {
    const w = await windowNear(recs, { from, view: k === 1 }), place = placesOf(recs, w.begin, w.end), due = twinOf(recs, place), row = await known(w); at.windows++; at.passed += recs.filter((_, l) => l < w.begin && place(l) !== l).length;
    if (row.mark.line !== recs.length || row.mark.byte !== fs.statSync(w.fp).size || !row.mark.runs.length || J(w.stamp.load) !== J({ from: startsOf(recs)[w.begin], to: fs.statSync(w.fp).size })) premises.push([name, from, row.mark, w.stamp]);
    for (const [on, count] of k === 2 ? [[false, 7], [true, 2000]] : [[false, 2000], [true, 7]]) {
      const pages = await upward(w, count, { on }), d = differs(w, pages, due); at.walks++; at.pages += pages.length; at.range += pages.filter((p) => p.cards === 'range').length;
      if (d) bad.push([name, on ? 'range' : 'slab', count, d]);
    }
  }
  ok(premises.length === 0, `a premise: ${at.windows} windows, the fact of each file home, and each stamp says which bytes its list was read from`, premises.slice(0, 2));
  ok(bad.length === 0 && at.passed > 100 && at.range > 20 && at.pages > at.walks, `${Object.keys(ALL).length} files, ${at.windows} lists, ${at.walks} walks up in ${at.pages} pages (${at.range} of the range's cards): the pages and the list are the twin, card by card, whoever draws the pages; ${at.passed} lines above the lists have their place in them`, bad.slice(0, 3));
  // WHAT THE LIST HOLDS IS THE LIST's, ON BOTH ROADS (主开发 r18016): it was read with nothing of what stands above it, so it draws such a record itself, and the page above leaves it out though it has its first line
  const plain = await windowNear(FILES['three places'], { from: 25 }), firsts1 = doorWith('first-lines', { route: [['above = places && places.list,', 'above = places && places.alone,']] }); await known(plain); await known(plain, firsts1);
  const line1 = async (door, on) => { const p = await upward(plain, 2000, { door, on }); return [p.map((x) => x.cards || null), differs(plain, p)]; }, [mine1, own1, set1] = [await line1(DOOR, true), await line1(DOOR, false), await line1(firsts1, true)];
  ok(mine1[0].length > 0 && mine1[0].every((c) => c === 'range') && mine1[1] === null && own1[0].every((c) => c === 'lane') && own1[1] === null, 'what the list holds is on no page, drawn by the walk or by the hub itself, and each page says which', [mine1, own1]);
  ok(!!set1[1] && set1[1].twiceN > 0 && set1[1].lostN === 0, 'RED (a page of the walk by the first lines, whatever the list holds): the pages repeat the list', set1);
  // a conversation born here says no load: its list drew each record as it was said, at its first line, so the pages leave none out for it
  const one = await windowNear(FILES['three places'], { from: 25 }); await known(one); delete one.stamp.load; const born = await upward(one, 2000), all = differs(one, born, firstsAbove(one.recs, one.begin), []);
  ok(all === null && placesOf(one.recs, one.begin, one.end)(7) !== 7, 'a list that does not say which bytes it was read from: each record at its first line', all);
});

await section('§2 a list has an end too', async () => {
  // WRITTEN AGAIN AFTER THE LOAD: a live list draws nothing of it, so the record's place is the page above
  const { recs } = PLAIN('late'), w = await windowNear(recs, { from: 12, upTo: 14 }); await known(w);
  const got = [differs(w, await upward(w, 2000)), differs(w, await upward(w, 7, { on: true }))], place = placesOf(recs, w.begin, w.end), due = recs.map((_, l) => l).filter((l) => l < w.end && place(l) === l).length;
  // the twin ends where the load ended: what the program wrote later is the stream's to draw
  const cut = twinOf(recs.slice(0, w.end), placesOf(recs.slice(0, w.end), w.begin, w.end)), mine = [differs(w, await upward(w, 2000), cut), differs(w, await upward(w, 7, { on: true }), cut)];
  ok(due === w.end && mine.every((x) => x === null) && got.every((x) => x !== null && x.twiceN === 0), 'a stretch written again after the list was loaded: the pages above show each of its records, for the list does not', mine);
  // BEFORE THE FACT IS KNOWN nobody waits: the page shows what stands on its lines, both places of it; the next one, asked when it is known, each once
  // (the minute is made to be over while the look is out, and set back before the look may come home: an ask that begins before that and ends after it finds none out, and would send a second one, which this hold never lets go)
  const x = await windowNear(PLAIN('early').recs, { from: 14 }), row = () => DOOR.kept.get(x.fp), real = CX.transcriptFoldsAsync; let go = null, looks = 0;
  CX.transcriptFoldsAsync = (fp, b, q, ...a) => (q.kind === 'repeats' ? (looks++, new Promise((r) => { go = r; }).then(() => real(fp, b, q, ...a))) : real(fp, b, q, ...a));
  let early, twice; try { early = differs(x, await upward(x, 2000)); row().at = -Infinity; twice = differs(x, await upward(x, 2000)); row().at = performance.now(); go(); await known(x); } finally { CX.transcriptFoldsAsync = real; }
  ok(!!early && early.lostN === 0 && early.twiceN > 0 && J(early) === J(twice) && looks === 1 && row().mark.runs.length > 0 && differs(x, await upward(x, 2000)) === null, 'the look for them is still out: the page waits for nothing and shows both places, a word less nowhere; one look, however many pages ask; once it is home the page shows each record once', { early, looks });
  // ONE LOOK AT A TIME, however long it is out
  const z = await windowNear(PLAIN('two').recs, { from: 14 }), eager = doorWith('two-looks', { keep: [['if (!row.out && !(same', 'if (!(same']] }); let sentOut = 0;
  CX.transcriptFoldsAsync = (fp, b, q, ...a) => (q.kind === 'repeats' ? (sentOut++, Promise.resolve(null)) : real(fp, b, q, ...a));
  try { await upward(z, 2000, { door: eager }); sentOut = 0; const k = eager.kept.get(z.fp); Object.assign(k, { out: true, at: -Infinity }); await ask(z, { endLine: String(z.begin), count: '5' }, { door: eager }); } finally { CX.transcriptFoldsAsync = real; }
  ok(sentOut === 1, 'RED (asked by the minute alone): a second look while the first is out', sentOut);
  // …AND IN A LANE OF ITS OWN: the file's own is free for the page a person waits for
  const lane = async (door) => {
    const q1 = await windowNear(PLAIN('lane').recs, { from: 14 }), ways = []; CX.transcriptFoldsAsync = (fp, b, q, ...a) => { if (q.kind !== 'repeats') return real(fp, b, q, ...a); ways.push(a); return Promise.resolve(null); };
    try { await ask(q1, { endLine: String(q1.begin), count: '5' }, { door }); await pause(1); } finally { CX.transcriptFoldsAsync = real; }
    return ways;
  };
  const lanes = [await lane(DOOR), await lane(doorWith('in-the-files-lane', { keep: [["{ kind: 'repeats' }, null, { background: true })", "{ kind: 'repeats' }, null)"]] }))];
  ok(J(lanes) === J([[[null, { background: true }]], [[null]]]), 'the look goes the way of what is read behind an answer; RED (the word not said): it stands in the file\'s own lane, before the pages', lanes);
  // A VIEW'S OWN LIST GOES ON as its file grows (unit 11): it says itself how far, and what was written again behind its load is its too
  const V = PLAIN('goes').recs, v = await windowNear(V, { from: 12, upTo: 14, view: true }), own = await TSV.ownListOf({ id: v.sid, conv: v.conv, cwd: CWD, stamp: v.stamp }); v.rs = SS.noteViewStamp(v.sid, v.conv, v.stamp, own); own.end = { at: fs.statSync(v.fp).size };
  const unsaid = doorWith('view-end', { route: [['(viewOf() || {}).list', 'null']] }); await known(v); await known(v, unsaid);
  const part = twinOf(V, placesOf(V, v.begin, V.length), v.begin), went = differs(v, await upward(v, 2000), part, []), stood = differs(v, await upward(v, 2000, { door: unsaid }), part, []);
  ok(typeof v.rs === 'string' && went === null && placesOf(V, v.begin, V.length)(3) !== 3, 'a View whose list went on behind its load: the pages above leave out what that list holds by now', went);
  ok(!!stood && stood.twiceN > 0 && stood.lostN === 0, 'RED (its load\'s end alone asked): they stand on the page and in the list', stood);
  // …AND THE WINDOW SAYS HOW MANY CARDS OF IT IT COUNTS (`held`): the list goes on at any ask, another window's or a search's, and what it has since is on no screen of this window's
  const still = { n: own.n, laid: own.laid, state: own.state }, shows = twinOf(V, placesOf(V, v.begin, v.end), v.begin); own.end = null;
  VL.commit(own, { out: still, end: { at: v.stamp.load.to }, total: 5 }); VL.commit(own, { out: still, end: { at: fs.statSync(v.fp).size }, total: 9 });
  const counts = async (held, due, door = DOOR) => { v.held = held; try { return differs(v, await upward(v, 2000, { door }), due, []); } finally { delete v.held; } }, unheard = doorWith('count-unheard', { route: [["require('../view-list.js').heldBy((viewOf() || {}).list, req.query.held)", '(viewOf() || {}).list']] }); await known(v, unheard);
  const heard = [await counts(5, shows), await counts(8, shows), await counts(4, shows), await counts(9, part), await counts('', part)], deaf = await counts(5, shows, unheard);
  ok(shows.length > part.length && heard.every((x) => x === null), 'a View\'s list that went on behind the window\'s back: its pages above show what the window does not (cards that came late counted too; an older count than any: the load\'s own word), and leave it out once the window counts it', heard);
  ok(!!deaf && deaf.lostN > 0 && deaf.twiceN === 0, 'RED (the count not asked): messages stand on no page and in no window', deaf);
  // …AND A LIST THAT WAS LET GO (its places could be told no more) has no such answers: the ask goes by the bytes the window was loaded from, and is answered
  const VLM = MUT.write('src/view-list.js', changed('src/view-list.js', [['if (!L || !L.ends || ', 'if (!L || ']], 'let-go'), 'let-go', { esm: false }), thrown = doorWith('let-go', { route: [["require('../view-list.js').heldBy(", `require(${J(VLM)}).heldBy(`]] });
  SS.dropViewList(own); const letGo = await counts(5, shows), hung = await counts(5, shows, thrown).then(() => 'answered', (e) => e.name);
  ok(SS.viewListOf(v.conv, v.rs).gone === true && letGo === null && hung === 'TypeError', 'a View whose list was let go: its older lines are answered, by the load\'s own word; RED (its answers asked for): the ask throws, and nobody is answered', { letGo, hung });
  // NOTHING BUT WHAT THE LIST HOLDS above: three hundred lines, of which the sixty-four nearest are read; then the page says that it is the last one
  const L = LONG(), y = await windowNear(L, { from: 301 }); await known(y); const p = await upward(y, 8);
  ok(y.begin === 302 && p.length > 2 && p.length < 8 && p[0].fromLine === 0 && p[0].toLine > 200 && p.flatMap((r) => r.messages).length === 2 && differs(y, p) === null, 'three hundred lines above a page, each with its place in the list: pages of eight lines read the nearest of them, then one says that nothing is left', p.map((r) => [r.fromLine, r.toLine, r.messages.length]));
});

await section('§3 never a word less', async () => {
  const { recs, from, call } = PARTED(), w = await windowNear(recs, { from }); await known(w);
  const see = async (count, on) => { const pages = await upward(w, count, { on }), cards = pages.flatMap((p) => p.messages); return [cards.filter((m) => partOf(m) === `t:${call}`).map((m) => m.status), cards.filter((m) => partOf(m) === 'm:msg_pp').map(wordsOf), on ? ((d) => d && [d.twiceN, d.lostN, ...d.more])(differs(w, pages)) : cards.filter((m) => /part: (raise|raising\.|and)/.test(wordsOf(m))).length]; };
  const got = {}; for (const n of [2000, 7, 3, 1]) for (const on of [false, true]) got[`${n}${on ? ' range' : ''}`] = await see(n, on);
  ok(w.begin === 17 && Object.entries(got).every(([k, x]) => J(x) === J([['complete'], ['part: raising it'], k.endsWith('range') ? [1, 0, `tool t:${call} complete `] : 0])), 'pages of any length: a call that was written again without its answer stands on the page with it (the list has the call alone, and shows it too), and words with those written over them; what was written again whole is the list\'s alone', got);
  // A CALL ANSWERED BEHIND ITS SECOND PLACE ALONE: the list has both, so the page above has neither, though it finds the answer to draw the call with
  const o = await windowNear(OPEN(), { from: 6 }); await known(o); const up = [await upward(o, 2000), await upward(o, 1)];
  ok(o.list().some((m) => m.role === 'tool' && m.status === 'complete') && up.every((p) => differs(o, p) === null), 'a call answered behind its second place alone: it stands in the list with its answer, and on no page', up.map((p) => differs(o, p)));
  // AN ANSWER RIGHT BEHIND A SECOND PLACE writes its words into that one's card, on whatever page that is: they are shown, each once
  const g = await windowNear(GOES_ON(), { from: GOES_ON.end }), first = firstsAbove(g.recs, g.begin), bad = []; await known(g);
  for (const on of [false, true]) for (const n of [2000, 7, 2, 1]) { const d = differs(g, await upward(g, n, { on }), first, []); if (d) bad.push([on, n, d]); const j = await downward(g, n, { on, end: g.begin }); if (J(sigs(j)) !== J(first)) bad.push([on, n, 'down', sigs(j)]); }
  ok(first.filter((s) => /and more|ra$/.test(s)).length === 2 && bad.length === 0, 'an answer right behind a second place: its words stand once, on pages of any length, up and down', bad.slice(0, 3));
  // EACH RECORD'S OWN PART OF A CARD OF TWO, one of them shown elsewhere. The premise of the far one: the whole file's conversion draws the message sent last into the copy of the first
  const lost = [], far = FAR_OFF(), drawn = (() => { const mm = N.createMessageManager('claude', 'far'); mm.convertHistory(far.map((x) => JSON.parse(J(x)))); return mm.messages.filter((m) => wordsOf(m) === 'far: go on').length; })(); let walks = 0;
  for (const [name, make] of Object.entries(JOINED)) { const recs1 = make(), x = await windowNear(recs1, { from: recs1.length - 2 }), due = firstsAbove(recs1, x.begin); await known(x);
    for (const on of [false, true]) for (const n of make === FAR_OFF || make === FAR_OVER ? [2000, 7] : [2000, 7, 3, 1]) { walks++; const d = differs(x, await upward(x, n, { on }), due, []), j = await downward(x, n, { on, end: x.begin }); if (d || J(sigs(j)) !== J(due)) lost.push([name, on ? 'range' : 'slab', n, d, sigs(j).filter((s) => !due.includes(s)), due.filter((s) => !sigs(j).includes(s))]); } }
  ok(lost.length === 0 && walks === 40 && drawn === 2, `a card that two records make, one of them written again: words over words, close by and far above, a message sent again in the same words, pictures behind pictures, and with a stretch between them; each stands at its record's place with what is its own, ${walks} walks up and as many down`, lost.slice(0, 3));
  // A HELPER's RECORD stands among them in the file and on no page; thinking stands beside words. Read with the lines about a page, the helper's would close the copy's card, and what the pass wrote into it be missed
  const h = await windowNear(HELPED(), { from: HELPED().length - 2 }), mine = firstsAbove(h.recs, h.begin), off = [], both = doorWith('helpers-read', { service: [['return got && got.filter((rec) => !isSubagentMessage(rec)); }', 'return got; }']] }); await known(h); await known(h, both);
  for (const on of [false, true]) for (const n of [2000, 7, 2, 1]) { const d = differs(h, await upward(h, n, { on }), mine, []), j = sigs(await downward(h, n, { on, end: h.begin })); if (d || J(j) !== J(mine)) off.push([on, n, d, j]); }
  ok(mine.filter((s) => /which rope|help: ra$|and more/.test(s)).length === 3 && !mine.some((s) => /a helper/.test(s)) && off.length === 0, 'a helper\'s record and thinking beside words, in and behind a copy: each of the conversation\'s own once, the helper\'s nowhere', off.slice(0, 2));
  const closed = differs(h, await upward(h, 2000, { on: true, door: both }), mine, []);
  ok(!!closed && closed.lostN === 1 && /and more/.test(closed.missing[0]) && closed.twiceN === 1 && /a helper/.test(closed.more[0]), 'RED (a helper\'s record read with the lines about the page): the helper\'s words are written over those behind the copy, which are nowhere', closed);
  // THE LINES ABOUT A PAGE of the range's cards HAVE A BOUND IN BYTES: past it the page goes by its own lines alone. What the pass wrote over the page's edge (words into the copy's card that ends the page
  // above, and goes from there; a copy's words over the answer that ends the page) stands on both sides of it: a word more, never one less. A bound of nothing: no page reads a line but its own
  const none = [['const ABOUT_MAX = 8 * 1048576;', 'const ABOUT_MAX = 0;']], cold = doorWith('own-lines-alone', { service: none }), untold = doorWith('edges-untold', { service: [...none, ['        page.apart.extra = ONCE.acrossEdges(rc.messages, all, once, rc, page.apart); page.apart.kept = ONCE.stays(rc.messages, all, once);\n', '']] });
  const b1 = await windowNear(PLAIN('bound').recs, { from: 24 }), firsts = firstsAbove(b1.recs, b1.begin), over = [[], []]; let more1 = 0; await known(b1); await known(b1, cold);
  const free = differs(b1, await upward(b1, 7, { on: true }), firsts, []), past = differs(b1, await upward(b1, 7, { on: true, door: cold }), firsts, []);
  ok(free === null && past === null, 'the lines about a page past their bound: its own lines tell which of them are a second place', { free, past });
  for (const make of [GOES_ON, ...Object.values(JOINED).filter((m) => m !== FAR_OFF && m !== FAR_OVER)]) {
    const recs1 = make(), x = await windowNear(recs1, { from: recs1.length - 2 }), due = firstsAbove(recs1, x.begin); await known(x, cold); await known(x, untold);
    for (const [i, door] of [cold, untold].entries()) for (const [way, n] of i ? (recs1.length < 24 ? [['up', 3], ['up', 1]] : []) : [['up', 7], ['up', 1], ['down', 2]]) {   // the red: in the short files alone, where both its words stand
      const have = way === 'up' ? sigs((await upward(x, n, { on: true, door })).flatMap((p) => p.messages)) : sigs(await downward(x, n, { on: true, end: x.begin, door })), rest = have.slice(), left = due.filter((s) => { const k = rest.indexOf(s); if (k < 0) return true; rest.splice(k, 1); return false; });
      if (left.length) over[i].push([way, n, left]); if (!i) more1 += rest.length;
    }
  }
  const missed = new Set(over[1].flatMap(([, , left]) => left));
  ok(over[0].length === 0 && more1 > 0, `…and nothing of what was written over a page's edge is missing, on pages of one to seven lines, up and down (${more1} cards stand on both sides of one)`, over[0].slice(0, 3));
  ok(missed.has('assistant on: and more') && missed.has('assistant joined: three'), 'RED (the page as its own lines leave it): words behind a copy, and an answer a copy was written over, are on no page', [...missed]);
  // THE COPY's CARD THAT ENDS A PAGE is written into from farther down than the page reads, and the page those words stand on leaves them to it: it stays, though its place is above
  const k = await windowNear(THIRD(), { from: THIRD().length - 2 }), due3 = firstsAbove(k.recs, k.begin), goes = doorWith('gone-with-its-words', { rule: [['kept !== null && c.id === kept ? ', 'false ? ']] }), lack = [[], []]; await known(k); await known(k, goes);
  for (const [i, door] of [DOOR, goes].entries()) for (const n of [2000, 7]) for (const way of ['up', 'down']) { const have = new Set(way === 'up' ? sigs((await upward(k, n, { on: true, door })).flatMap((p) => p.messages)) : sigs(await downward(k, n, { on: true, end: k.begin, door }))); lack[i].push(...due3.filter((s) => !have.has(s)).map((s) => `${way} ${n} ${s}`)); }
  ok(due3.includes('assistant third: and home') && lack[0].length === 0 && lack[1].some((s) => s.endsWith(' 7 assistant third: and home')) && !lack[1].some((s) => / 2000 /.test(s)), 'an answer in three records over a page\'s edge, the first of them written again, ninety lines that draw nothing before the third: every word stands on a page; RED (the copy\'s card goes all the same): the last ones are on none', lack);
  // THE HUB'S OWN PAGE BESIDE ONE OF THE WALK (主开发 r18016, rule (a)), with a stretch in it that has its place elsewhere, so that its records are read apart: what the lines past its edge complete, or take away,
  // stays so. Above the walk's page the hook's card has the longer words; below one the card is left to the page above
  const e = EDGED(), beside = await windowNear(e.recs, { from: e.recs.length - 2 }), undone = doorWith('edge-undone', { service: [[' }, records, own, true);', ' }, records, messages, true);']] }), hooks = (page) => page.messages.map((m) => m.content && m.content[0] && m.content[0].hookData).filter(Boolean).map((h) => h.output); await known(beside); await known(beside, undone);
  const edges = async (door) => { const up = await ask(beside, { endLine: String(e.at), count: '2000', meets: 'range' }, { door }), dn = await ask(beside, { startLine: String(e.at), count: '2000', whole: '1', meets: 'range' }, { door }); return [[up.cards, up.messages.some((m) => /edge: it rang/.test(wordsOf(m))), hooks(up)], [dn.cards, dn.messages.some((m) => /under: /.test(wordsOf(m))), hooks(dn)]]; }, fit = await edges(DOOR), unfit = await edges(undone);
  ok(J(fit) === J([['lane', true, ['edge: the hook said, and longer']], ['lane', false, []]]) && J(unfit) === J([['lane', true, ['edge: the hook said']], ['lane', false, ['edge: the hook said, and longer']]]),
    'a page the hub draws by itself beside one of the walk, a stretch on it written again: the hook\'s card over the edge stands once, with all its words; RED (its records read apart from what the edge lines gave it): above, the longer words are nowhere; below, the card stands a second time', { fit, unfit });
  const st = startsOf(b1.recs), about = (max) => CX.readJsonlLineRange(b1.fp, 2, 8, { a: 2, b: 20, from: 8, to: 10, max }), bytes = st[8] - st[2] + st[20] - st[10], lines = [about(bytes), about(bytes - 1)].map((x) => x && x.length);
  CX._setLineBoundForTest(20); let longOnes; try { longOnes = about(0).length; } finally { CX._setLineBoundForTest(null); }
  ok(J(lines) === J([6, null]) && longOnes === 6, 'the reader counts the bytes of the lines about the page, not the page\'s own, nor a line that is not read for its length; one more than the bound: nothing is read', { lines, longOnes });
});

await section('§3 what the list has from the output ring alone', async () => {
  // THE RING WAS KEPT FROM BEFORE, the conversation went on elsewhere since: all it holds lies above the file's tail (主开发 r16674). The list has it, at its end, so no page beside that list draws
  // it once more. Where the ring begins inside a message, the words it has not are drawn. A jump's pages, with no list beside them, hold it at its place
  const Q = stretch('kept'), H = stretch('held'), one = file(near('v1'), Q, near('v2'), near('v3')), two = file(near('v4'), H, near('v5'), () => again(H), near('v6')), asSaid = (recs) => recs.map(({ timestamp, ...r }) => r);   // (the program's output says no time)
  const RINGS = { 'a stretch': [one, Q], 'one the file holds twice': [two, H], 'a ring that begins inside a message': [one, Q.slice(4)] }, openAt = async ([recs, ring]) => windowNear(recs, { from: recs.length - 2, ring: asSaid(ring) });
  const walk = async (door) => {
    const bad = [];
    for (const [name, x] of Object.entries(RINGS)) {
      const w = await openAt(x); await known(w, door);
      for (const on of [false, true]) for (const n of [2000, 3]) {
        const left = twinOf(w.recs, placesOf(w.recs)), shown = sigs([...drawnBeside(await upward(w, n, { on, door }), w.list()).cards, ...w.list()]), more = shown.filter((s) => { const i = left.indexOf(s); if (i < 0) return true; left.splice(i, 1); return false; });
        if (more.length || left.length) bad.push({ name, by: `${on ? 'range' : 'slab'} ${n}`, more: more.length, left });
      }
    }
    return bad;
  };
  const w = await openAt(RINGS['a stretch']), level = await openAt([one, one.slice(-2)]), good = await walk(DOOR), jump = sigs(await downward(w, 7, { end: w.begin }));
  ok(w.stamp.ring && w.stamp.ring.size > 6 && w.list().filter((m) => /^kept: /.test(wordsOf(m))).length === 6 && level.stamp.ring === undefined, 'the premise: the list has the stretch from the ring, and its stamp says those names; a ring that holds the tail\'s own messages says none', [w.stamp, level.stamp]);
  ok(good.length === 0 && J(jump) === J(firstsAbove(one, w.begin)), 'what the list has from the ring alone stands once beside the pages, of either kind and any length, no word of it missing; a jump\'s pages have it at its place', [good.slice(0, 3), jump]);
  // THE RING'S FIRST ANSWER IS NO PART OF THE TAIL'S LAST ONE, which nothing closed yet: laid right behind it, it would be written into that card, and the file's newest words be nowhere
  const cut = await openAt(RINGS['a ring that begins inside a message']), ends = (MM) => { const mm = new MM('ends'); mm.convertHistory(cut.raw); return mm.messages.map(wordsOf).filter((x) => /v3: this|it hangs/.test(x)); };
  const over = MUT.load('src/message-manager.js', changed('src/message-manager.js', [['if (this._listFacts && this._listFacts.apart && this._listFacts.apart.has(raw)) this._finalizeStreaming(emit);', '']], 'ring-writes-over'), 'ring-writes-over').MessageManager, last = [ends(mod('src/message-manager.js').MessageManager), ends(over)];
  ok(J(last) === J([['v3: this next.', 'kept: it hangs.'], ['kept: it hangs.']]), 'the file\'s newest answer stands before the ring\'s first; RED (its card left open): the ring\'s words are written over it', last);
  // WHICH CARD OF THE LIST A PAGE'S IS: one that says the same. One taken back up there, a call the ring left further behind, a block the ring began behind: the page's own stays
  const text = (id, words, x = {}) => ({ id, role: 'assistant', status: 'complete', content: [{ type: 'text', text: words }], ...x }), tool = (status, type) => ({ id: 's:t:c', role: 'tool', status, content: [{ type }] }), handed = (L, held, page) => L.asHeld({ sessionId: 's', messages: held, messageIndex: new Map(held.map((m) => [m.id, m])) }, page.map((m, i) => ({ ...m, srcLine: 3 + i })), { from: 90, ring: new Set(['m:a', 't:c']) }).map((m) => m.id).join(' ');
  const table = (L) => [[[text('s:m:a', 'x')], [text('s:m:a', 'x')]], [[text('s:m:a', 'x')], [text('s:m:a', 'x', { rewound: 'rollback' })]], [[tool('pending', 'tool_call')], [tool('complete', 'tool_result')]], [[tool('error', 'tool_call')], [tool('error', 'tool_result')]], [[tool('error', 'tool_result')], [tool('error', 'tool_result')]],
    [[text('s:m:a', 'x')], [text('s:m:a', 'x'), text('s:m:a.1', 'x')]], [[text('s:m:a', 'x'), text('s:m:a.1', 'x')], [text('s:m:a', 'x'), text('s:m:a.1', 'x')]], [[text('s:m:a', 'y')], [text('s:m:a@L3', 'x'), text('s:m:a@L3.1', 'y')]], [[text('s:m:a', 'x', { rewound: 'rollback' })], [text('s:m:a', 'x')]]].map(([held, page]) => handed(L, held, page));
  const loose = table(MUT.load('src/server/card-lines.js', changed('src/server/card-lines.js', [["!sent.has(h.id) && h.role === c.role && !c.rewound === !h.rewound && (c.role === 'tool' ? h.status === c.status && as(h) === as(c)", "h.role === c.role && (c.role === 'tool' ? h.status === c.status"]], 'ring-loose'), 'ring-loose')), strict = table(LINES);
  ok(J(strict) === J(['s:m:a', 's:m:a@L3', 's:t:c@L3', 's:t:c@L3', 's:t:c', 's:m:a s:m:a.1', 's:m:a s:m:a.1', 's:m:a@L3 s:m:a', 's:m:a@L3']) && loose[1] === 's:m:a' && loose[3] === 's:t:c' && loose[5] === 's:m:a' && loose[8] === 's:m:a', 'a page hands out the list\'s card only where the two say the same, each once; RED (by its words and its state alone): a mark, an answer and a block are nowhere, and what stands is shown as taken back', { strict, loose });
  const twice = await walk(doorWith('ring-unsaid', { route: [['{ from: listFrom(), ring: ringOf() }', '{ from: listFrom() }']] })), short = await walk(doorWith('ring-by-name', { lines: [['isDeepStrictEqual(h.content, c.content)', 'true']] }));
  ok(twice.length === 12 && twice.every((b) => b.more > 0 && b.left.length === 0) && short.length === 4 && short.every((b) => b.name === 'a ring that begins inside a message' && b.left.join() === 'assistant kept: raising.'), 'RED (the stamp\'s word not asked): it stands in the list and on a page; RED (by the name alone): the words before the ring\'s first are nowhere', [twice.length, twice[0], short]);
});

await section('§4 the anchor that stands on two lines', async () => {
  const { recs } = PLAIN('anchor'), w = await windowNear(recs, { from: 14 }); await known(w);
  const uuid = recs[w.begin].uuid, first = await ask(w, { before: uuid, count: '6' }, { on: true }), next = { ...w, begin: first.fromLine };
  const pages = [...(first.fromLine > 0 ? await upward(next, 6, { on: true }) : []), first], d = first.messages ? differs(w, pages) : 'no page';
  ok(recs.filter((r) => r.uuid === uuid).length === 2 && first.toLine === w.begin && d === null, 'the page above the list\'s first card, asked by that card\'s id, which the file holds twice: it is read from the line the list has, and the pages above it and the list are the whole', { a: first.anchor, cause: first.cause, to: first.toLine, d });
  // A LIST THAT DOES NOT SAY WHICH BYTES IT WAS READ FROM: its card's id stands on two lines, and which of them the list has nobody knows. Asked by that one alone, its LAST place is taken: nothing above either is passed over, and the window drops by its name what comes twice
  const mute = await windowNear(PLAIN('mute').recs, { from: 14 }); delete mute.stamp.load; const guess = doorWith('guessed', { route: [['places && places.known ? places.list.own : null', 'places ? places.list.own : null']] }); await known(mute); await known(mute, guess);
  const id = mute.recs[mute.begin].uuid, last = mute.recs.map((r) => r.uuid).lastIndexOf(id); const both = []; for (const door of [DOOR, guess]) { const r = await ask(mute, { before: id, count: '6' }, { on: true, door }); both.push([r.anchor || null, r.cause || null, r.toLine ?? null]); }
  ok(last === mute.begin && J(both[0]) === J([null, null, mute.begin]), 'the same card of a list that does not say which bytes it was read from: the page goes up to its last place, where that list begins', { both, last, begin: mute.begin });
  ok(both[1][0] === null && both[1][2] === placesOf(mute.recs)(mute.begin) + 1 && both[1][2] < mute.begin - 5, 'RED (its first line taken for the list\'s): the page ends there, and what lies between is asked by nobody', both);
});

await section('§5 a list that let its head go', async () => {
  // A LIST THAT LET ITS HEAD GO (a floor, src/server/history-floor.js; 主开发 r18016, r18081 (6)) has none of what stood in it, though its load did. A file of three hundred lines, a word, the three hundred again and
  // more behind. BETWEEN: the list begins between the two places, and nothing says that the second was written again (a card known to be of the part above the begin never leaves: src/history-rows.js), so it lets
  // go of fifty lines of the second place: they are shown at their first line, whoever draws the page (the walk draws a record there and at no other). INSIDE: the list begins inside the first place and lets go
  // of a part of that. They stand once more below the floor, which the load passed over: no list shows them there, so they are not the list's. A page of an older release says no `mark` and is answered alike
  const FLOOR = mod('src/server/history-floor.js'), S = Array.from({ length: 30 }, (_, i) => stretch(`floor${i}`)).flat(), F = file(S, near('f1'), () => again(S), Array.from({ length: 16 }, (_, i) => stretch(`rest${i}`)).flat()), first0 = placesOf(F);
  const HELD = '{ begin: at.held[0], end: at.held[1], now: Math.max(at.held[0], from), to: m.line }', asLoaded = doorWith('as-loaded', { keep: [[HELD, '{ begin: at.held[0], end: at.held[1], to: m.line }']] }), fromNow = doorWith('from-now', { keep: [[HELD, '{ begin: Math.max(at.held[0], from), end: at.held[1], to: m.line }']] });   // stale-pins: kept — the red copy's own text
  const cutOf = async (from, AT) => {
    const z = await windowNear(F, { from }), load = z.begin; for (let i = 0; i < 6 && (await LINES.place(z.session)).said !== 'nothing-to-place'; i++);
    const card = z.list().find((m) => m.srcLine === AT), were = z.list().length, took = FLOOR.cutHead(z.session, { id: card && card.id, line: AT, byte: startsOf(F)[AT], ino: z.stamp.ino, dev: z.stamp.dev });
    z.begin = AT; for (const door of [DOOR, asLoaded, fromNow]) await known(z, door);
    const byLoad = placesOf(F, load, F.length), byNow = (l) => (byLoad(l) >= AT ? byLoad(l) : first0(l));
    const due = twinOf(F, byNow), up = async (on, count, door = DOOR, more = {}) => { const g = await upward(z, count, { on, door, more }); return [differs(z, g, due), [...new Set(g.map((x) => x.cards || null))].join()]; };
    return { load, took, went: were - z.list().length, byLoad, byNow, up, shown: [await up(true, 2000), await up(true, 37), await up(false, 2000), await up(false, 37), await up(true, 2000, DOOR, { mark: '' })] };
  };
  const between = await cutOf(S.length, S.length + 52), inside = await cutOf(100, 200), said = ({ load, took, went }) => ({ load, took, went });
  ok(between.took.ok === true && between.load >= S.length && between.load <= S.length + 2 && between.went >= 40 && between.byLoad(5) === S.length + 7 && between.byNow(5) === 5 && between.byNow(60) === S.length + 62, 'a premise: a list begun between the two places of a stretch lets go of the first fifty lines of the second', said(between));
  ok(inside.took.ok === true && inside.load > 90 && inside.load < 120 && inside.went > 50 && inside.byLoad(150) === 150 && inside.byNow(150) === 150 && inside.byNow(20) === S.length + 22, 'a premise: a list begun inside the first place lets go of a part of that, which stands once more below', said(inside));
  for (const [k, x] of Object.entries({ between, inside })) ok(x.shown.every(([d]) => d === null) && x.shown[0][1] === 'range' && x.shown[1][1] === 'range' && x.shown[2][1] === 'lane' && x.shown[4][1] === '', `the pages above it (begun ${k}): each record once, on the walk's pages and on the hub's own, whole and 37 lines at a time, and for a page of an older release`, x.shown);
  const [gone1, gone2] = [(await between.up(true, 2000, asLoaded))[0], (await inside.up(true, 2000, fromNow))[0]];
  ok(!!gone1 && gone1.lostN === 10 && gone1.missing.every((x) => x.startsWith('tool ')) && gone1.twiceN === 0, 'RED (by the places the load gave): the ten calls of what was let go are nowhere', gone1);
  ok(!!gone2 && gone2.lostN > 50 && gone2.twiceN === 0, 'RED (the places counted anew from the floor): what the load drew at its first place, and is written again below the floor, is nowhere', gone2);
  // BEGUN AT AN ANSWER (the message its load begins in ends with a call, and goes to the page above): the list has that call at its second place, and reads the answer behind it there, not at the list's own first
  // line. That line let go, the answer lies above the floor; the call is shown in the list with it, so no page above shows it too
  const C = Array.from({ length: 30 }, (_, i) => [typed(`ends${i}: raise the lamp`), words(`msg_ends${i}`, `ends${i}: raising.`), call(`msg_ends${i}`, `toolu_ends${i}`), result(`toolu_ends${i}`)]).flat(), E = file(C, near('f2'), () => again(C), Array.from({ length: 16 }, (_, i) => stretch(`more${i}`)).flat());
  const alone = doorWith('its-own-line', { rule: [['< now, stands, first:', '< now, stands: () => false, first:']] }), z = await windowOn(E, { from: 42 }), asked = E[42].message.content[0].id, at0 = z.begin, AT = 60;
  const shown = async (door) => { await known(z, door); const out = []; for (const on of [true, false]) { const pages = (await upward(z, 2000, { on, door })).flatMap((p) => p.messages); out.push([...pages, ...z.list()].filter((m) => partOf(m) === `t:${asked}`).map((m) => [m.srcLine, m.status])); } return out; };
  for (let i = 0; i < 6 && (await LINES.place(z.session)).said !== 'nothing-to-place'; i++);
  const whole = await shown(DOOR), top = z.list().find((m) => m.srcLine === AT), went = FLOOR.cutHead(z.session, { id: top && top.id, line: AT, byte: startsOf(E)[AT], ino: z.stamp.ino, dev: z.stamp.dev }); z.begin = AT;
  const cut = await shown(DOOR), red = await shown(alone), once1 = J([[[C.length + 44, 'complete']], [[C.length + 44, 'complete']]]);
  ok(at0 === 43 && E[43].message.content[0].tool_use_id === asked && went.ok === true, 'a premise: a list that begins at the answer of a call, which lets go of that line', { at0, went });
  ok(J(whole) === once1 && J(cut) === once1, 'the call its load began behind is shown once with its answer, in the list, before the floor and after it, on both roads', [whole, cut]);
  ok(red.every((x) => x.length === 2 && x[0][0] === 42), 'RED (an answer taken for one its list does not have, by its own line alone): the call stands on the page above too', red);
});
report();
