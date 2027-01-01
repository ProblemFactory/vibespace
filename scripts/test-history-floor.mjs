#!/usr/bin/env node
// A FLOOR, THE HUB's HALF (E8 cut (ii), unit 11, its first commit; lane lg-vault-file, 主开发 r16195 / r16307) — in-process, over made-up claude
// transcripts, the product's own load and live feed (src/normalizers.js), its own placing of lines (src/server/card-lines.js), its own route
// (src/routes/sessions.js) over the REAL transcript service and its pool's workers. §7 holds who may take the step: one file (test-history-trim).
// THE ORACLE is the product itself: the same conversation with the same stores, its file loaded WHOLE and never cut.
//   §1 THE SEAM: a list loaded from its file's tail, from the first byte, and one born here, each cut, and cut again: the older pages, by line and by
//      id, with the range's cards and with the old slab, and then the list, give every card of the whole load once, in its order
//   §2 WHAT A CUT WRITES: the stamp, the floor, the one op, every position as it was
//   §3 WHAT COMES AFTER A CUT: a card told now stands at the end; a push to a pull request whose card left draws nothing; a proposal that left is told on its page
//   §4 A FLOOR ENDS WITH ITS LIST: a load anew, a let-go
//   §5 EVERY REFUSAL BY NAME, the conversation's whole state compared field by field after each; how long one cut of the largest size holds the loop in a list of a hundred thousand cards (printed)
//   §5b A REHEARSAL OF THE STEP: asked with a `trial` it goes through all of its making, a second one behind the first in thought, and nothing of the conversation is written
//   §6 WHO HOLDS A CARD's ID: every holder has its word, and after a cut none names a card that left but those whose word is to keep it
//   §7 WHO MAY SET ONE: the callers of the step (the trim alone) and the writers of what it writes, with a planted control
//   §8 THE PAGES THAT CANNOT READ ABOUT A FLOOR: the mark and its reader (the real attach: test-attach-rebuild; the real create: test-billing-pick)
//   §9 RED COPIES: one line of the step taken out, its section's cell turns
//   §10 AN ASK BY POSITION, at every position of a list that begins at a floor: what it holds is answered as before the cut; below it the page that says
//      the word is told where the floor is, every other is refused whole; a fork's preview never is; with its red copies
//   §11 WHAT THE STEP IS HANDED, FROM THE FILE (the cards' lines still missing, a card's line and byte: src/server/card-lines.js linesLeft and recordsAt): for every card of a list told live, and of one loaded
//   §12 A REWIND TO A MESSAGE THAT LEFT, AND A SECOND ONE FURTHER UP, against the same conversation never cut: what the confirm says, what is written, the notice, the marks of
//      the list, of the rows and of the older pages; where the list holds no message to the agent any more; the program's own row; a cut behind a rewind; with its red copies
//   §13 WHAT NOTHING GIVES BACK LEAVES AS IT IS: a turn's end in words, a hook the stream told, a message the agent never had, a store's card past its bound…: each stands on the older
//      page where it stood in the list, once, also where the file draws the same fact; a rewind above the floor marks it; the search finds it; with its red copies
//   §14 THE NAMES OF WHAT LEFT: the count of a record's key, a record's uuid → its card and the search index's cursor let them go, and every question they were kept for has the answer of the
//      list that was never cut: the number of the next card, a late copy of a message that left, the next flush; with its red copies
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { J, photo, differ, mod, HOME, SS, N, FL, LINES, HP, HAT, pool, LIVE, MUT, read, changed, routes, HUB, patient, through, ask, ROADS, older, upward, MIN, when, uid, stampOf, typed, agent, said, call, result, chat, LONG,
  PROPOSALS, put, proposal, KINDS, NAMES, KEPT_BY_NONE, COUNTED, counted, kindOf, momentsOf, bytesTo, file, loaded, lineAll, born, say, lineOf, sigs, cardAt, askFor, cut } from './lib/floor-hub.mjs';   // the hub's half made by hand: its lists, its routes, the step's call

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker(), HOMES = mod('src/card-homes.js');
/** THE SEAM of a list that begins at line `at`, against the whole load `W`: → what is wrong, by the road ([] = every card once, in order) */
const seam = async (w, W, at, { count = 10, roads = ROADS } = {}) => {
  const want = sigs(W, W.list()), bad = [], over = (a, b) => { const n = new Map(); for (const s of b) n.set(s, (n.get(s) || 0) + 1); return a.filter((s) => { const k = n.get(s) || 0; n.set(s, k - 1); return k <= 0; }); };   // of `a`, what `b` has fewer of
  const judge = (road, cards) => {
    const got = sigs(w, cards), ids = cards.map((m) => m.id);
    if (J(got) !== J(want) || new Set(ids).size !== ids.length) bad.push({ road, n: [got.length, want.length], missing: over(want, got).slice(0, 3), more: over(got, want).slice(0, 3), twice: ids.length - new Set(ids).size, first: (() => { const i = want.findIndex((s, k) => s !== got[k]); return [i, got.slice(Math.max(0, i - 1), i + 3).map((s) => s.slice(0, 80)), want.slice(Math.max(0, i - 1), i + 3).map((s) => s.slice(0, 80))]; })() });
  };
  for (const on of roads) {
    const pages = await upward(w, at, count, on);
    if (on && pages.some((p) => p.cards !== 'range')) bad.push({ road: 'the range\'s cards', cards: pages.map((p) => p.cards || p.refused || null) });
    if (pages.some((p) => p.ownCards)) bad.push({ road: on ? 'by line, range' : 'by line, slab', ownCards: 'unread' });
    judge(on ? 'by line, range' : 'by line, slab', [...pages.flatMap((r) => r.messages || []), ...w.list()]);
  }
  if (roads.includes(true)) {   // by the id of the list's first card: as the page asks after its file moved
    const held = new Set(w.list().map((m) => m.id)), r = await ask(w, { before: w.list()[0].uuid, count: '2000' });
    judge('by id', [...(r.messages || []).filter((m) => !held.has(m.id)), ...w.list()]);
  }
  return bad;
};
/** another agent's message, whose record (60) opens the turn, and a cut at `line`: → does its card stand behind that of record 64 (the stream tells it with its turn's
 *  result) or of record 61 (`early`: the hub's look for it answered when the turn had begun), the step's word, and (refused) is that card named and nothing changed,
 *  (cut) does it stay. `lead`: the turn's first record is a line of the system's own. A turn's end gives such a card the line of its record, beside it (60, a premise); it is taken from it again
 *  here, for between its drawing and that end nobody knows it, but where it is `known` */
const byResult = async (line, F = FL, { early = false, lead = false, known = false } = {}) => {
  const PEER = { kind: 'peer', name: 'Ada', body: 'a word from the harbour', msg_id: 'pm-1' }, SWITCH = (t) => ({ type: 'system', subtype: 'model_refusal_fallback', uuid: uid(), ...stampOf(t), originalModel: 'claude-x', fallbackModel: 'claude-y', content: 'Switched models.' });
  const at = (i, w) => { if (early && i === 61) N.feedPeerCard(w.session, { fromName: PEER.name, text: PEER.body, msgId: PEER.msg_id, kind: 'peer' }); };
  const x = await born(chat(LONG, { 60: (t) => ({ ...typed(t, PEER.body), origin: PEER }), ...(lead ? { 61: SWITCH } : {}) }), { at });
  const pm = x.list().filter((m) => m.originKind === 'peer-message'), i = x.list().indexOf(pm[0]), learnt = pm.length === 1 && pm[0].srcLine == null && HOMES.fileLine(pm[0]) === 60;
  if (learnt && !known) HOMES.setRecordLine(pm[0], null);
  const b = photo(x.session), above = i > 0 ? lineOf(x, x.list()[i - 1]) : null, r = cut(x, line, F);   // where it stood is read before the cut takes the card above it
  return [learnt && above === (early ? 61 : 64), r.refused || r.ok, r.refused ? r.card === pm[0].id && photo(x.session) === b : line < 65 ? x.list().includes(pm[0]) : [...(await older(x, 50, line, true)).messages, ...x.list()].filter((m) => m.originKind === 'peer-message').length];
};
/** two cuts, the second at a card whose clock had been set back: → the border of what the pages lay, after each */
const borders = async (F = FL) => { const x = await loaded(chat(LONG), { from: 20 }), one = cut(x, 50, F), b1 = x.mm().artifactSlab.slabFirstAt; cardAt(x, 70).ts = when(30); const two = cut(x, 70, F); return [one.ok, two.ok, b1 - when(0), x.mm().artifactSlab.slabFirstAt - when(0)].map((v) => (typeof v === 'number' ? v / MIN : v)); };

/** the route over a copy of src/card-homes.js: what an older page lays among its cards, and what it draws itself */
const pagesBy = (tag, edits) => {
  const homes = MUT.write('src/card-homes.js', changed('src/card-homes.js', edits, tag), tag, { esm: false });
  const lines = MUT.write('src/server/card-lines.js', changed('src/server/card-lines.js', [['const CUTS_WAIT_MS = 2000,', 'const CUTS_WAIT_MS = 60000,'], ["const HOMES = require('../card-homes.js');", `const HOMES = require(${J(homes)});`]], tag), tag, { esm: false });
  return routes(tag, null, [[`const HELD = require(${J(patient)});`, `const HELD = require(${J(lines)});`]]);
};

// a section that throws is a red of its own, and the sections after it still run
const section = async (fn) => { try { await fn(); } catch (e) { ok(false, `the section threw, its later legs did not run: ${e && e.stack}`); } };

try {
  const AT = 50, AGAIN = 70, MINUTES = [5, 33, 49, 62, 120];   // the floor's line, a second one's; a store's cards before a tail's load, among what leaves, right above the floor, between the two floors, in what stays
  const fill = (s) => momentsOf(MINUTES, (k, m, at, word) => KINDS[k].fill(s, at, word));
  const tellAt = (i, w) => { if (MINUTES.includes(i)) momentsOf([i], (k, m, at, word) => KINDS[k].tell(w.session, at, word)); };

  console.log('§1 THE SEAM: the older pages and then the list, against the whole load');
  let sample = null;   // §2 reads what the first cut of the tail's list wrote
  await section(async () => {
    const recs = chat(LONG), W = await loaded(recs, { stores: fill, live: false, lines: false });
    ok(W.list().length === 160 + NAMES.length * MINUTES.length && NAMES.every((k) => W.list().filter((m) => kindOf(m) === k).length === MINUTES.length), 'a premise: the whole load draws every record\'s card and each kind a store gives back, at its five moments', { n: W.list().length, kinds: NAMES.map((k) => W.list().filter((m) => kindOf(m) === k).length) });
    const lists = {
      'loaded from its file\'s tail': async () => loaded(recs, { from: 20, stores: fill }),
      'loaded from its file\'s first byte': async () => loaded(recs, { stores: fill }),
      'born here, its lines placed': async () => born(recs, { at: tellAt }),
    };
    for (const [name, make] of Object.entries(lists)) {
      const w = await make(), n0 = w.list().length, positions = w.list().map((m, i) => [m.id, w.mm().posOf(i)]), ops0 = w.ops.length, was = w.session._residentStart;
      if (name.startsWith('born')) ok(J(sigs(w, w.list())) === J(sigs(W, W.list())) && !!was && was.byte === 0, 'a premise: the list born here is the whole load\'s, card by card, and its first placing stamped it', { n: [n0, W.list().length], stamp: was });
      const r = cut(w, AT), first = w.list()[0];
      const mine = kindOf(first) === null && lineOf(w, first) === AT;
      ok(r.ok === true && r.gone > 0 && r.at === positions.find(([id]) => id === first.id)[1] && w.list().length === n0 - r.gone && mine, `${name}: the list begins at the floor's card, ${r.gone} cards left it`, r);
      const bad = await seam(w, W, AT);
      ok(bad.length === 0, `${name}: the pages above the floor and then the list are the whole load's cards, each once and in its order, by line and by id, with the range's cards and the old slab`, bad);
      if (name.includes('tail')) sample = w.ops.slice(ops0);
      const again = cut(w, AGAIN), bad2 = again.ok ? await seam(w, W, AGAIN) : [again];
      ok(again.ok === true && again.at === r.at + again.gone && bad2.length === 0, `${name}, cut a second time: the same`, { again, bad2 });
    }
    // one that no landing stamped: the step stamps it itself, from the file its caller read
    const u = await born(recs, { at: tellAt }); u.session._residentStart = null;
    const r = cut(u, AT), bad = await seam(u, W, AT);
    ok(r.ok === true && J(u.session._residentStart) === J({ ino: u.st.ino, dev: u.st.dev, byte: bytesTo(recs, AT), runCut: null, began: 0, skipped: 0, held: false }) && bad.length === 0, 'born here and stamped by nobody: the step gives it the stamp its older pages are read by', { r, stamp: u.session._residentStart, bad });
    // the counted line of the notices, which wears no id of its store's
    const line = (s) => counted(s, when(31) + 10000), C = await loaded(recs, { stores: line, live: false, lines: false }), c = await loaded(recs, { from: 20, stores: line });
    const had = c.list().filter((m) => kindOf(m) === COUNTED).length, rc = cut(c, AT), badc = await seam(c, C, AT);
    ok(had === 1 && rc.ok === true && !c.list().some((m) => kindOf(m) === COUNTED) && badc.length === 0, 'the counted line of the notices leaves with its place and stands on its page', { had, rc, badc });
  });

  console.log('§2 WHAT A CUT WRITES');
  await section(async () => {
    const recs = chat(LONG), w = await loaded(recs, { from: 20, stores: fill }), mm = w.mm(), pos = new Map(w.list().map((m, i) => [m.id, mm.posOf(i)])), total = mm.total, n = w.ops.length;
    w.session._residentStart = { ...w.session._residentStart, kept: { marks: 3 }, load: { from: bytesTo(recs, 20), to: w.st.size }, ahead: true, skipped: 2, held: true };   // the reader's other words: two of them speak of the first record, three of the load
    const was = w.session._residentStart, r = cut(w, AT), ops = w.ops.slice(n), floor = w.session._historyFloor;
    ok(J(w.session._residentStart) === J({ ...was, byte: bytesTo(recs, AT), skipped: 0, runCut: null, held: false, began: was.byte }), 'the stamp: the floor\'s byte, the one it was loaded from beside it, nothing skipped and nothing held over at a record\'s own start; the rest as the load said it, the bytes it was read from too (row B-54e3: src/read-once.js placesFor asks them)', { was, now: w.session._residentStart });
    ok(J(floor) === J({ at: r.at, line: AT, file: mod('src/transcript-service.js').fileMark(w.conv, w.st.dev, w.st.ino), epoch: Number(w.session._normEpoch) || 0 }) && Object.isFrozen(floor), 'the floor: its position, its line, its file\'s mark, the epoch its position counts in', floor);
    ok(ops.length === 1 && J(ops[0]) === J({ op: 'historyFloor', historyFloor: floor }), 'one op to every page that holds it, and nothing about the questions that wait', ops.map((o) => [o.op, o.subtype || null]));
    ok(mm._leftRows.n === r.at && [...pos].every(([id, p]) => p >= r.at || mm._leftRows.idOf(p) === id) && mm._leftRows.struck === 0, 'a row of each card that left, at the place it had (§12 reads them)', { n: mm._leftRows.n, at: r.at });
    ok(mm.total === total && mm._headCut === r.at && w.list().every((m, i) => mm.posOf(i) === pos.get(m.id)) && mm.idxOf(r.at) === 0, 'every position is as it was, and the count', { total: [total, mm.total], headCut: mm._headCut });
    ok(sample !== null && J(sample.map((o) => o.op)) === J(['historyFloor']), 'the same with the cards of every store among what left', sample && sample.map((o) => o.op));
    ok([...w.list()].every((m) => mm.messageIndex.get(m.id) === m) && mm.messageIndex.size === w.list().length, 'the cards by id are the list\'s, no other', { ids: mm.messageIndex.size, n: w.list().length });
    const back = await borders();
    ok(J(back) === J([true, true, 50, 50]), 'the border of what the older pages lay never moves down, whatever the clock of a later floor\'s card says', back);
    const deaf = await loaded(chat(LONG), { from: 20 }); deaf.mm().onOp(() => { throw new Error('a listener that broke'); });
    const coded = await loaded(chat(LONG), { from: 20 }); coded.mm().onOp(() => { throw Object.assign(new Error('a listener that broke'), { code: 'EPIPE' }); });
    const rd = cut(deaf, AT);
    ok(rd.ok === true && rd.untold === 'Error' && cut(coded, AT).untold === 'EPIPE' && deaf.list()[0] === cardAt(deaf, AT) && !!deaf.session._historyFloor && r.untold === undefined, 'a listener that throws at the op: the list is cut and the answer says so, and that a page was not told, by the error\'s code or its name, never its words', rd);
  });

  console.log('§3 WHAT COMES AFTER A CUT');
  const PR = { url: 'https://example.invalid/harbour/pull/7', repo: 'harbour/lantern', identifier: '7' };
  const pushed = { type: 'system', subtype: 'code_change_published', provider: 'github', action: 'pushed', ...PR };
  const withPR = () => chat(LONG, { 14: () => ({ type: 'pr-link', sessionId: 'x', prNumber: 7, prUrl: PR.url, prRepository: PR.repo, ...stampOf(when(14)) }) });
  const later = async (F = FL) => {
    const o = {}, w = await born(withPR(), { at: (i, x) => { if (i === 33) KINDS['a settled proposal'].tell(x.session, when(33) + 10000); } }), card = w.list().find((m) => m.noticeKind === 'code-change-published');
    o.line = card ? [card.srcLine == null, HOMES.fileLine(card)] : null;   // where it stands says nothing of its record; a turn's end learnt that one's line
    o.cut = cut(w, AT, F); const n = w.list().length; let ops = w.ops.length;
    const news = () => { const x = w.ops.slice(ops).map((y) => y.op); ops = w.ops.length; return x; };
    N.feedLive(w.session, { ...pushed, uuid: uid() });
    o.push = [w.list().length - n, news(), !!card];
    const gone = PROPOSALS.get(w.session)[0], told = { ...gone, told: true, digest: 'said to the agent' };
    N.feedProposalCard(w.session, put(PROPOSALS, w.session, told));
    o.retold = [w.list().length - n, w.ops.slice(ops).map((x) => [x.op, x.id === `${w.sid}:bp:${gone.id}`]), (await older(w, 30, 40, true)).messages.filter((m) => kindOf(m)).map((m) => m.content[0].digest)]; news();
    KINDS['a browser session\'s start'].tell(w.session, when(12), 'a clock set back'); KINDS['a browser session\'s start'].tell(w.session, when(400), 'a clock that is right'); KINDS['a settled proposal'].tell(w.session, when(13));
    o.end = w.list().slice(n).map((m) => m.noticeKind); o.told = news();
    o.pages = (await upward(w, AT, 10, true)).flatMap((r) => r.messages || []).filter((m) => kindOf(m)).length;
    LIVE.delete(w.sid);
    o.after = (await older(w, 30, 40, true)).ownCards || null;   // the window outlives its session
    return o;
  };
  /** a proposal that left a loaded list says something new: how many more cards the list holds, and what a page heard */
  const retell = async (F) => { const w = await loaded(chat(LONG), { from: 20, stores: fill }), r = cut(w, AT, F), n = w.list().length, k = w.ops.length, gone = PROPOSALS.get(w.session).find((c) => c.at > when(33) && c.at < when(34)); N.feedProposalCard(w.session, { ...gone, told: true, digest: 'said to the agent' }); return [r.ok, w.list().length - n, w.ops.slice(k).map((x) => x.op)]; };
  await section(async () => {
    const o = await later();
    ok(o.cut.ok === true && J(o.line) === '[true,14]' && J(o.push) === J([0, [], true]), 'a later push to a pull request whose card left draws nothing: its older page has the card', o);
    ok(J(o.retold) === J([0, [['edit', true]], ['said to the agent']]), 'a proposal that left and says something new: no second card in the list, the page that drew it is told, the next page says it', o.retold);
    ok(J(o.end) === J(['browser-session', 'browser-session', 'browser-proposal']) && J(o.told) === J(['create', 'create', 'create']) && o.pages === 1, 'a card told after the cut stands at the list\'s end, whatever its clock says, and on no older page', { end: o.end, told: o.told, pages: o.pages });
    const t = await retell(FL);
    ok(J(t) === J([true, 0, ['edit']]), '…and the same in a list loaded from its file\'s tail', t);
    ok(o.after === 'unread', 'a window that outlives its session is told that such cards were kept for its pages and are gone', o.after);
  });

  // WHAT THE LIST ALONE SAID OF A CARD OF THE FILE GOES WITH IT (主开发 r16543): an ask that was settled holds nothing, and the page draws the call as its record says it. Unit 14 decides
  // what becomes of such words before it calls the step; this holds what a cut does with them today
  await section(async () => {
    const w = await loaded(chat(LONG), { from: 20 }), c = w.list().find((m) => m.role === 'tool' && m.srcLine < AT), line = c.srcLine;
    c.permission = { requestId: 'p1', toolName: 'Bash', input: {}, resolved: 'denied' };
    const r = cut(w, AT), drawn = [];
    for (const on of ROADS) { const p = (await older(w, 20, AT, on)).messages.find((m) => m.toolCallId === c.toolCallId); drawn.push([!!p, p && p.permission ? 'its ask' : 'no ask', J((p && p.content) || null).includes('four')]); }
    ok(r.ok === true && Number.isInteger(line) && J(drawn) === J([[true, 'no ask', true], [true, 'no ask', true]]), 'a call whose ask was settled leaves with the others; the older page draws it with its result, and without the word that it was denied (a limit, named)', { r, drawn });
  });
  // WHAT A LATER RECORD ADDS TO A CARD THAT LEFT (主开发 r17826): a hook's two records are one card, and a person's message between them is a place where a list may begin. The list kept the card's key and draws
  // nothing for the second; the older page takes it, by the byte the list was loaded from (`began`). A list loaded between the two has the second in a card of its own till that leaves too
  await section(async () => {
    const hook = (t, words) => ({ type: 'attachment', uuid: uid(), ...stampOf(t), attachment: { type: 'hook_success', hookName: 'Stop:floor', hookEvent: 'Stop', content: words } });
    const recs = chat(LONG, { 49: () => hook(when(50) - 1000, 'the hook said it'), 51: () => hook(when(50) + 2000, 'the hook said it again, and longer') }), W = await loaded(recs), hooks = (list) => list.filter((m) => J(m.content).includes('the hook said it')).length, longer = (cards) => J(cards.map((m) => m.content)).split('and longer').length - 1;
    const cutTo = async (from, floors, F) => { const w = await loaded(recs, { from }); const cuts = floors.map((at) => cut(w, at, F).ok), pages = await upward(w, floors.at(-1), 10, true); return [cuts.every(Boolean), (await seam(w, W, floors.at(-1), { roads: [true] })).length, longer([...pages.flatMap((p) => p.messages || []), ...w.list()]), w.session._residentStart.began === bytesTo(recs, from)]; };
    const LISTS = { 'loaded whole': [0, [AT]], 'loaded from line 20': [20, [AT]], 'cut twice': [20, [40, AT]], 'loaded between the two': [50, [AGAIN]] }, got = {}, red = {}, floorWith = (tag, edits) => MUT.load('src/server/history-floor.js', changed('src/server/history-floor.js', edits, tag), tag), blind = floorWith('no-began', [[' began: Number.isFinite(stamp.began) ? stamp.began : stamp.byte,', '']]);
    for (const [name, [from, floors]] of Object.entries(LISTS)) { got[name] = await cutTo(from, floors, FL); red[name] = (await cutTo(from, floors, blind))[2]; }
    ok(hooks(W.list()) === 1 && longer(W.list()) === 1 && Object.values(got).every((x) => J(x) === '[true,0,1,true]'), 'a hook\'s second record behind the floor stands in the card of the first, on the older page, and nowhere twice: ' + Object.keys(LISTS).join(', '), got);
    ok(J(Object.values(red)) === '[0,0,0,1]', 'RED (the stamp says nothing of where the list was loaded from): its words are on no page', red);
  });
  // THE SEARCH INDEX, a batch of it refused behind a cut: a card kept for the older pages is sent again with them, and is none of those that left the list. By the CARD's id: a notice's
  // due goes by its store's
  const refused = async (edits, tag) => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), `floor-search-${tag}-`)), kept = globalThis[`floorKept_${tag}`] = [], O = 'src/server/search-index.js', W = 'src/search-index-worker.js', quiet = { log() { }, warn() { }, error() { } };
    const SI = MUT.load(O, changed(O, [['  function keepFor(key, ids) {\n', `  function keepFor(key, ids) {\n    globalThis[${J(`floorKept_${tag}`)}].push(...ids);\n`], ...edits], tag), tag);
    const workerFile = MUT.write(W, changed(W, [["function appendMessages({ sid, host = '', backend = null, msgs = [] } = {}) {\n", "function appendMessages({ sid, host = '', backend = null, msgs = [] } = {}) {\n  throw new Error('the batch refused (a suite\\'s worker)');\n"]], `refuses-${tag}`), `refuses-${tag}`);
    const x = SI.create({ dataDir: d, homeDir: HOME, workerFile, log: quiet, exitHook: false, bootDelayMs: 1e9, liveDebounceMs: 5, turnClock: () => 0, activeSessions: () => new Map(), listConversations: async () => [] });
    try {
      const w = await loaded(chat(LONG), { from: 20, stores: fill }), r = cut(w, AT), notes = new Set([...w.mm().olderDues].filter(([k, due]) => k !== due.id).map(([, due]) => due.id));
      x.start(); await x.call('status', {}); x.noteLive(w.session);
      for (let i = 0; i < 1000 && !x.stats().liveRefused; i++) await new Promise((go) => setTimeout(go, 5));
      return { cut: r.ok, notes: notes.size > 0 && notes.size < w.mm().olderDues.size, refused: x.stats().liveRefused > 0, kept: kept.length, others: kept.filter((id) => !notes.has(id)).length };
    } finally { await x.close({ final: true }); fs.rmSync(d, { recursive: true, force: true }); delete globalThis[`floorKept_${tag}`]; }
  };
  await section(async () => {
    const tip = await refused([], 'ear'), red = await refused([['[...dues.values()].map((d) => d.id) : []);\n    const gone =', '[...dues.keys()] : []);\n    const gone =']], 'by-key');
    ok(J(tip) === J({ cut: true, notes: true, refused: true, kept: 0, others: 0 }), 'a refused batch of the search index leaves the cards kept for the older pages to their own road', tip);
    ok(red.refused === true && red.kept > 0 && red.others === 0, 'RED (told apart by the due\'s name and not the card\'s): the notices, and they alone, count as cards that left the list', red);
  });

  console.log('§4 A FLOOR ENDS WITH ITS LIST');
  const again = async (by, how) => {
    const recs = chat(LONG), w = await loaded(recs, { from: 20, stores: fill, by }), r = cut(w, AT), had = !!w.session._historyFloor, all = recs.slice(20).map((x) => JSON.parse(J(x)));
    const stamped = SS.SessionMessages.prototype.raw.call({ _whole() { }, _residentStart: { ino: w.st.ino, dev: w.st.dev, byte: bytesTo(recs, 20), skipped: 0, runCut: null, held: false }, _all: all });
    const going = by.rebuildHistory(w.session, w.sid, how === 'let go' ? recs.slice(-4).map((x) => JSON.parse(J(x))) : stamped, how === 'let go' ? { notLoaded: 'not_shown' } : {});
    const during = [w.session._historyFloor, w.session._normalizer._headCut, FL.cutHead(w.session, askFor(w, AT)).refused];
    await going;
    return { cut: r.ok, had, during, after: w.session._historyFloor, rows: w.session._normalizer._leftRows, headCut: w.session._normalizer._headCut, byte: w.session._residentStart && w.session._residentStart.byte, want: bytesTo(recs, 20), n: w.list().length };
  };
  await section(async () => {
    const x = await again(N, 'loaded'), y = await again(N, 'let go');
    ok(x.cut && x.had && J(x.during) === J([null, 0, 'rebuilding']) && x.after === null && x.headCut === 0 && x.rows === null && x.byte === x.want, 'loaded anew: no floor from the load\'s first moment on, none is set while it runs, and the list begins where the load does', x);
    ok(y.cut && y.had && J(y.during) === J([null, 0, 'rebuilding']) && y.after === null && y.headCut === 0 && y.rows === null, 'let go (drawn from the output ring): the floor goes with the list, and the rows of what had left it', y);
  });

  console.log('§5 EVERY REFUSAL BY NAME, AND NOTHING CHANGED BY ONE');
  await section(async () => {
    const NOTE = (t) => ({ type: 'system', subtype: 'notification', key: 'stop-hook-error', text: 'Stop hook error occurred', priority: 'immediate', uuid: uid(), ...stampOf(t) });
    const recs = chat(LONG, { 61: (t) => agent(t, 'msg_pair', [{ type: 'thinking', thinking: 'how many' }, { type: 'text', text: 'four' }]) });
    const w = await loaded(recs, { from: 20, stores: fill }), s = w.session, mm = w.mm(), L = () => w.list(), at = (line) => cardAt(w, line), above = () => L().filter((m) => !kindOf(m) && m.srcLine < AT), said1 = () => above().find((m) => m.role === 'assistant'), callCard = () => above().find((m) => m.role === 'tool');
    const own = (k) => L().slice(0, L().indexOf(at(AT))).find((m) => kindOf(m) === k);
    const set = (o, k, v) => { const had = Object.prototype.hasOwnProperty.call(o, k), was = o[k]; o[k] = v; return () => { if (had) o[k] = was; else delete o[k]; }; };
    const all = (...undo) => () => undo.reverse().forEach((f) => f());
    const words = {}, wrong = [], moved = [], tried = [], nobody = () => ({ past: 0, rows: null, older: null });   // `tried`: what a rehearsal of the same step answered otherwise (主开发 r18227)
    /** `make()` puts one fact wrong (→ its undo); `over`: another word in the ask; `card`: the card the answer names */
    const refuse = (word, name, make, { over = {}, line = AT, card = undefined } = {}) => {
      const q = { ...askFor(w, line), ...over }, undo = make() || (() => { }), named = typeof card === 'function' ? card() : card, before = photo(s), n = w.ops.length, r = FL.cutHead(s, q), trial = nobody(), t = FL.cutHead(s, q, trial), after = photo(s);
      if (J(t) !== J(r) || J(trial) !== J(nobody())) tried.push({ word, name, got: t, trial: Object.keys(trial).filter((k) => trial[k]) });
      (words[word] = words[word] || []).push(name);
      if (r.refused !== word || (named !== undefined && r.card !== named) || r.ok) wrong.push({ word, name, got: r, named });
      if (before !== after || w.ops.length !== n) moved.push({ word, name, fields: differ(before, after), ops: w.ops.length - n });
      undo();
    };
    const clean = photo(s), nothing = () => { };
    const cx = N.createMessageManager('codex', w.sid, {}); cx.messages.push({ id: `${w.sid}:x`, role: 'user', content: [] });
    refuse('rebuilding', 'a load under way', () => set(s, '_rebuildQueue', []));
    refuse('no-list', 'no manager', () => set(s, '_normalizer', null));
    refuse('no-list', 'its history not loaded', () => set(s, '_historyLoaded', false));
    refuse('other-machine', 'a paired machine\'s', () => set(s, 'host', 'm1'));
    refuse('rewind-out', 'a rewind the program has not answered', () => set(s, '_rewindOut', { id: 'vsr-1', at: Date.now() }));
    refuse('no-record-ids', 'an agent whose cards carry no record\'s id', () => set(s, '_normalizer', cx));
    refuse('no-stamp', 'no byte known where the list begins', () => set(s, '_residentStart', null));
    refuse('other-file', 'another file under the same path', nothing, { over: { ino: w.st.ino + 1 } });
    refuse('other-file', 'another device', nothing, { over: { dev: w.st.dev + 1 } });
    refuse('other-file', 'no file named', nothing, { over: { ino: null } });
    refuse('below-load', 'a byte before the load\'s first', nothing, { over: { byte: bytesTo(recs, 20) - 1 } });
    refuse('below-load', 'no byte', nothing, { over: { byte: undefined } });
    refuse('not-held', 'a card the list does not hold', nothing, { over: { id: `${w.sid}:u:${uid()}` } });
    refuse('unread-block', 'a message the agent has not read, above it', () => set(mm, '_afloat', [L()[3]]), { card: () => L()[3].id });
    refuse('unread-block', 'the card itself unread', () => set(mm, '_afloat', [at(AT)]), { card: () => at(AT).id });
    refuse('not-past-the-last', 'the list\'s own first card', nothing, { line: 20 });
    refuse('not-past-the-last', 'a line at or before the floor that stands', () => set(s, '_historyFloor', { at: 3, line: AT, file: 'x' }));
    refuse('not-a-record-start', 'the second card of one record', nothing, { line: 61, over: { id: L().find((m) => /:m:msg_pair\.1$/.test(m.id)).id } });
    refuse('not-a-record-start', 'a call that is its message\'s second line', nothing, { line: 57 });
    refuse('not-a-record-start', 'a card of the message the load held over', () => set(s, '_residentStart', { ...s._residentStart, runCut: 'm:msg_s51' }), { line: 51 });
    refuse('not-a-record-start', 'a card of VibeSpace\'s own', nothing, { over: { id: own('a browser session\'s start').id } });
    refuse('not-a-record-start', 'a message the program ran together with one above', () => all(set(at(45), 'batchOf', at(AT).uuid)));
    refuse('not-a-record-start', 'a typed message between the two lines of one answer', () => set(at(49), 'meta', { ...at(49).meta, msgId: at(51).meta.msgId }));
    refuse('not-a-record-start', 'a card told by the number in its name alone', () => { const one = L().find((m) => /:m:msg_pair$/.test(m.id)); return all(set(one, 'uuid', uid()), set(one, 'meta', {})); }, { line: 61, over: { id: L().find((m) => /:m:msg_pair\.1$/.test(m.id)).id } });
    refuse('floor-no-line', 'the floor\'s card knows no line', () => set(at(AT), 'srcLine', null), { over: askFor(w, AT) });
    refuse('other-line', 'another line than its card\'s', nothing, { over: { line: AT + 1 } });
    refuse('other-line', 'a card that stays has its record above the floor\'s', () => set(at(121), 'srcLine', 31), { card: () => L().find((m) => m.srcLine === 31 && m.id.endsWith('msg_s121')).id });
    const sent = at(120);
    refuse('other-line', 'a message handed to a running turn stays behind cards of later records, its own record above the floor\'s', () => set(sent, 'srcLine', 31), { card: () => sent.id });
    const landed = at(55), taken = () => all(set(landed, 'srcLine', null), set(landed, 'turnStart', false), set(mm, '_landedFloats', new Set([landed.id])));
    refuse('other-line', '…and one whose line is not known yet, where its turn began above the floor', taken, { card: () => landed.id, line: 51 });
    refuse('still-open', 'a message never delivered, its buttons live', () => set(at(40), 'queueState', 'undelivered'), { card: () => at(40).id });
    refuse('still-open', 'a message that waits for the agent', () => set(at(40), 'queueState', 'queued'), { card: () => at(40).id });
    refuse('still-open', 'a question', () => set(callCard(), 'permission', { requestId: 'p1', toolName: 'Bash', input: {}, resolved: false }), { card: () => callCard().id });
    refuse('still-open', 'a call with no result', () => { mm.pendingToolCalls.set('toolu_x', { msgId: callCard().id }); return () => mm.pendingToolCalls.delete('toolu_x'); }, { card: () => callCard().id });
    refuse('still-open', 'a helper that runs', () => set(callCard(), 'taskInfo', { status: 'running' }), { card: () => callCard().id });
    refuse('still-open', 'an answer still being written', () => all(set(said1(), 'status', 'streaming'), set(mm, '_openText', said1())), { card: () => said1().id });
    refuse('still-open', 'a proposal that failed, its buttons live', () => { const c = own('a settled proposal'), list = PROPOSALS.get(s); PROPOSALS.set(s, list.map((x) => (c.id.endsWith(x.id) ? { ...x, state: 'failed' } : x))); return () => PROPOSALS.set(s, list); }, { card: () => own('a settled proposal').id });
    refuse('not-in-file', 'a card that knows no line', () => set(said1(), 'srcLine', null), { card: () => said1().id, over: askFor(w, AT) });
    refuse('other-line', 'a message that was sent above and written below', () => set(at(40), 'srcLine', 95), { card: () => L().find((m) => m.uuid === recs[40].uuid).id });
    refuse('homeless', 'a card of a kind no row knows', () => { const c = own('a warning of lost writes'); return set(c, 'noticeKind', 'a-kind-of-tomorrow'); }, { card: () => L().find((m) => m.noticeKind === 'a-kind-of-tomorrow').id });
    refuse('no-row', 'a card a row cannot hold: one said above the list\'s begin, which has no place in the order of the rows', () => set(at(40), 'saidAbove', true), { card: () => at(40).id });
    ok(photo(s) === clean, 'a premise: every scene put back what it changed', differ(clean, photo(s)));
    // A LONG LIST WHOSE LINES ARE NOT KNOWN: of the cards that stay, only one that could be of the three kinds has its row looked up (that each of the three IS looked up is what the legs of their verdicts hold)
    const looked = async (F = FL) => {
      const x = await loaded(chat(LONG), { from: 20 }), stays = new Set(x.list().slice(x.list().indexOf(cardAt(x, AT)))), rowOf = HOMES.rowOf, asked = new Set();
      for (const m of stays) if (m !== cardAt(x, AT)) m.srcLine = null;
      HOMES.rowOf = (m, ...more) => { if (stays.has(m)) asked.add(m); return rowOf(m, ...more); };
      let r = null; try { r = cut(x, AT, F); } finally { HOMES.rowOf = rowOf; }
      return [r.ok === true, asked.size, stays.size, [...stays].filter((m) => m === cardAt(x, AT) || (m.role === 'user' && m.uuid == null) || m.noticeKind).length];
    }, cheap = await looked(), dear = await looked(MUT.load('src/server/history-floor.js', changed('src/server/history-floor.js', [["  if (!m.noticeKind && (m.uuid != null || m.role !== 'user') && !landed.has(m.id)) return false;", '  ;']], 'every-row'), 'every-row'));
    ok(cheap[0] && dear[0] && cheap[1] === cheap[3] && cheap[3] * 10 < cheap[2] && dear[1] === dear[2] && cheap[2] === dear[2], `a step over a list whose lines are not known finds the row of ${cheap[1]} of the ${cheap[2]} cards that stay; RED (asked of each): ${dear[1]}`, { cheap, dear });
    // THE MAKING of what is to be written can throw: the step throws then, and has written nothing
    { const undo = set(mm, 'posOf', () => { throw new Error('the making broke'); }), b = photo(s), n = w.ops.length; let threw = null; try { cut(w, AT); } catch (e) { threw = e.message; } const same = photo(s) === b && w.ops.length === n; undo(); ok(threw === 'the making broke' && same, 'a throw in the making of what will be written is the caller\'s to catch, and nothing was written', { threw, same }); }

    // a record whose kind was never seen in a real file: not on the kind's word, but on this card's own line, for the reader made the card of it
    const noted = chat(LONG, { 31: NOTE }), v = await loaded(noted, { from: 20 }), V = await loaded(noted, { live: false, lines: false }), note = v.list().find((m) => m.noticeKind === 'harness-notification'), its = note && note.srcLine;
    if (note) note.srcLine = null;
    const p0 = photo(v.session), rn = cut(v, AT), still = photo(v.session) === p0; (words['not-in-file'] || []).push('a kind no real file was seen to hold');
    if (note) note.srcLine = its;
    const rl = cut(v, AT), given = rl.ok ? await seam(v, V, AT) : [rl];
    ok(!!note && its === 31 && rn.refused === 'not-in-file' && rn.card === note.id && still && given.length === 0, 'not-in-file: a kind no real file was seen to hold stays while its card knows no line; by its own line it leaves, and its page gives it back', { rn, its, given });

    // how many must stay
    const few = async (stay) => { const x = await loaded(chat(LONG), { from: 20 }), n = x.list().indexOf(cardAt(x, AT)); for (const m of x.list().splice(n + stay)) x.mm().messageIndex.delete(m.id); const b = photo(x.session), r = cut(x, AT); return [r.refused || r.ok, r.refused ? photo(x.session) === b : x.list().length]; };
    const f99 = await few(99), f100 = await few(100); (words['too-few'] = words['too-few'] || []).push('ninety-nine stay');
    ok(J([f99, f100]) === J([['too-few', true], [true, 100]]) && FL.STAY_MIN === 100, 'too-few: ninety-nine cards that would stay are too few, a hundred are enough', { f99, f100 });

    ok(wrong.length === 0, `each fact alone wrong is refused by its own name, with the card that made it so (${Object.values(words).flat().length} scenes)`, wrong);
    ok(moved.length === 0, '…and after each the session and its list are, field by field, what they were, and no page was told', moved);
    ok(tried.length === 0, '…and a rehearsal of the step is refused each time by the same word, and has let nothing go in thought', tried);
    const src = read('src/server/history-floor.js'), step = src.slice(src.indexOf('function cutHead('), src.indexOf('// ── THE PAGES THAT COULD NOT'));
    // no write stands before a refusal: the step's first assignment to the list or the session comes after its last verdict
    const firstWrite = step.search(/^ {2}(?:left\.commit\(\);|(?:mm|session)\.\w+ = )/m), lastNo = step.lastIndexOf('return no(');
    ok(firstWrite > lastNo && lastNo > 0, 'every verdict is read before the first write', { firstWrite, lastNo });
    // …and between the first write and the last stand plain assignments, one act on a Set, names taken out of a Map, and the rows, written already, counted in (src/history-rows.js commit): nothing there can throw. Held on the text, so a call moved in between is red
    const between = step.slice(firstWrite, step.indexOf('  session._historyFloor = floor;\n')).split('\n').filter(Boolean), PLAIN = /^ {2}(?:left\.commit\(\);|(?:mm|session)\.\w+ = \w+;|for \(const \[name, v\] of holders\) mm\[name\] = v;|if \(dues\.size \|\| beside\.size\) noteAside\(mm\.sessionId\);|mm\.messageIndex\.forEach\(\(m, k, index\) => \{ if \(gone\.has\(k\) \|\| gone\.has\(idOf\(m\)\)\) index\.delete\(k\); \}\);|for \(const \[map, keys\] of rowed\) for \(const k of keys\) map\.delete\(k\);)$/;
    ok(between.length >= 6 && between.every((l) => PLAIN.test(l)) && !PLAIN.test('  mm.x = fileMark(conv);'), 'nothing that can throw stands between the first write and the last', between.filter((l) => !PLAIN.test(l)));

    // another agent's message has no line: the stream tells it with its turn's result, or a moment after the turn began, while its record opened the turn
    (words['other-line'] = words['other-line'] || []).push('a message told with its turn\'s result, the floor inside that turn');
    const told = [await byResult(61), await byResult(62), await byResult(55)];
    ok(J(told) === J([[true, 'other-line', true], [true, 'other-line', true], [true, true, true]]), 'other-line: a message of another agent, drawn at its turn\'s end, stays only where the card that opened the turn stays behind the floor: the page above has its record', told);
    const early = [await byResult(61, FL, { early: true }), await byResult(55, FL, { early: true })], lead = [await byResult(61, FL, { lead: true }), await byResult(62, FL, { lead: true }), await byResult(55, FL, { lead: true })];
    ok(J(early) === J([[true, 'other-line', true], [true, true, true]]) && J(lead) === J([[true, 'other-line', true], [true, 'other-line', true], [true, true, true]]), '…so too where it is drawn right behind the turn\'s first card, and where a line of the system\'s own is that first card', { early, lead });
    // …ONCE ITS RECORD's LINE IS KNOWN that line says it, and the message itself may leave: the page above has it from its record. Till then it bars every floor below it
    const KNOWN = { known: true }, wise = [await byResult(61, FL, KNOWN), await byResult(55, FL, KNOWN), await byResult(70, FL, KNOWN), await byResult(70, FL, { ...KNOWN, early: true })], dumb = await byResult(70);
    ok(J(wise) === J([[true, 'other-line', true], [true, true, true], [true, true, 1], [true, true, 1]]) && J(dumb) === J([true, 'not-in-file', true]), '…its record\'s line known: it bars the floors between the two, and one below both of them lets it go, drawn once by the page above; not known: it bars that one too', { wise, dumb });

    // a pull request's card, drawn live, knows no line; the file's pointer to it (line 51) may stand above cards that were drawn before it (52, 53): it stays where its turn began (50) at or
    // behind the floor, and holds every floor inside that turn
    words['other-line'].push('a pull request\'s card, its turn begun above the floor');
    const link = { url: 'https://example.invalid/harbour/pull/9', repo: 'harbour/lantern', identifier: '9' }, pr = async (line, F = FL, { row = 51, told = 53, known = false } = {}) => {
      const x = await born(chat(LONG, { [row]: () => ({ type: 'pr-link', sessionId: 'x', prNumber: 9, prUrl: link.url, prRepository: link.repo, ...stampOf(when(row)), fileOnly: true }) }), { at: (i, y) => { if (i === told) N.feedLive(y.session, { type: 'system', subtype: 'code_change_published', provider: 'github', action: 'created', ...link, uuid: uid() }); } });
      const c = x.list().find((m) => m.noticeKind === 'code-change-published'), learnt = !!c && c.srcLine == null && HOMES.fileLine(c) === row;
      if (learnt && !known) HOMES.setRecordLine(c, null);
      const b = photo(x.session), r2 = cut(x, line, F);
      const isIt = (m) => m.noticeKind === 'code-change-published', same = r2.card === (c && c.id) && photo(x.session) === b;
      return [learnt, r2.refused || r2.ok, r2.refused ? same : x.list().filter(isIt).length + (await older(x, line - 10, line, true)).messages.filter(isIt).length];   // how often it is drawn: in the list, and on the page right above
    };
    const pulled = [await pr(52), await pr(50), await pr(45)], anyone = await pr(52, MUT.load('src/server/history-floor.js', changed('src/server/history-floor.js', [["inTurn = kind === 'code-change' || (", 'inTurn = (']], 'pull'), 'pull'));
    ok(J(pulled) === J([[true, 'other-line', true], [true, true, 1], [true, true, 1]]), 'other-line: a pull request\'s card drawn live stays only where the turn it was told in began at or behind the floor: the page above has its pointer', pulled);
    ok(J(anyone) === J([true, true, 2]), 'RED (its place not asked): it stays, and the page above draws it from the file\'s pointer too: twice', anyone);
    const late = { row: 54, told: 54 }, near = [await pr(52, FL, late), await pr(52, FL, { ...late, known: true }), await pr(52, FL, { known: true }), await pr(60, FL, { known: true })];
    ok(J(near) === J([[true, 'other-line', true], [true, true, 1], [true, 'other-line', true], [true, true, 1]]), '…the pointer\'s line known: a floor inside that turn stands where the pointer is below it, and one below the card lets it go', near);

    // AN ANSWER STILL BEING WRITTEN, by the real road: its words came at `line`, the turn still runs, and what stands behind them are the program's own lines, none of which closes it. → is it open;
    // the step's word (it asks for enough cards behind the floor before it asks whose card is open); (refused) is that card named and nothing changed, (cut) does it stay; do the pages hear that it is closed when the agent's `next` record comes; the cut then
    const BANNER = (t) => ({ type: 'system', subtype: 'informational', level: 'info', content: 'a word of the program\'s own', uuid: uid(), ...stampOf(t) });
    const writing = async (line, next, F = FL) => {
      const x = await born(chat(170, Object.fromEntries(Array.from({ length: 120 }, (_, i) => AT + i).filter((i) => i !== line).map((i) => [i, BANNER]))), { runs: true });
      const c = cardAt(x, line), open = !!c && c.status === 'streaming', b = photo(x.session), one = cut(x, AT, F), same = photo(x.session) === b, n = x.ops.length;
      say(x, next);
      const heard = x.ops.slice(n).some((o) => o.op === 'edit' && !!c && o.id === c.id && o.fields.status === 'complete');
      return [open, one.refused || one.ok, one.refused ? same && one.card === (c && c.id) : x.list().includes(c), heard, one.refused ? cut(x, AT, F).ok === true : null];
    };
    const text = () => said(when(170), 'msg_next', 'more');   // a text is written INTO an open answer that is the list's last card, and closes one that has another card behind it; a call closes either
    const wrote = [await writing(49, text()), await writing(49, call(when(170), 'msg_next', 'toolu_next')), await writing(169, call(when(170), 'msg_next', 'toolu_next'))], unheard = await writing(49, text(), MUT.load('src/server/history-floor.js', changed('src/server/history-floor.js', [[' && m !== mm._openText ? null : owes;', ' ? null : owes;']], 'open-text'), 'open-text'));
    ok(J(wrote) === J([[true, 'still-open', true, true, true], [true, 'still-open', true, true, true], [true, true, true, true, null]]), 'still-open: an answer still being written above the floor holds the cut till the agent\'s next text or call closes it; one that stands behind the floor holds none, and is closed by the next call as ever', wrote);
    ok(J(unheard) === J([true, true, false, false, null]), 'RED (the open answer not asked for): it leaves, and the pages that drew it never hear that it is whole', unheard);

    // a message taken into a turn that began at the floor itself was written behind it, whatever its line
    const inside = await loaded(chat(LONG), { from: 20 }), lx = cardAt(inside, 55); Object.assign(lx, { srcLine: null, turnStart: false }); cardAt(inside, AT).turnStart = true; inside.mm()._landedFloats = new Set([lx.id]);
    const heldBack = cut(inside, 51).refused, goes = cut(inside, AT);
    ok(heldBack === 'other-line' && goes.ok === true && inside.list().includes(lx), 'a message taken into a running turn, its line not known, stays where that turn began at the floor, and bars one inside the turn', { heldBack, goes });

    // a card that stays and knows no line, laid in the order of the file as every card but those two is, holds nothing; nor does an answer above that wears the mark of one being written and is not the open one
    sent.srcLine = null; at(49).status = 'streaming';
    const marked = above().filter((m) => m.status === 'streaming').map((m) => m.srcLine), r = cut(w, AT);
    ok(r.ok === true && marked.includes(49), 'the scene of all of these is one the step takes: a card with no line among those that stay, an answer still marked as being written among those that leave', { r, marked });
    // HOW LONG ONE CUT HOLDS THE LOOP: a list of a hundred thousand cards (ten lines' cards, over and over, each with names of its own; a call's card names no record), the most that may leave at one cut. No store's card stands in it, and none without a line
    const wide = await loaded(chat(LONG), { from: 20 }), block = wide.list().filter((m) => m.srcLine >= 60 && m.srcLine < 70), m9 = wide.mm(), many = [];
    for (let k = 0; many.length < 100000; k++) for (const m of block) { const mid = m.meta && m.meta.msgId ? `${m.meta.msgId}_${k}` : null, tool = m.toolCallId ? `${m.toolCallId}_${k}` : null, uuid = m.uuid ? `${m.uuid.slice(0, 24)}${k.toString(16).padStart(8, '0')}${m.uuid.slice(32)}` : undefined; many.push({ ...m, id: `${wide.sid}:${tool ? `t:${tool}` : mid && /:m:/.test(m.id) ? `m:${mid}` : `u:${uuid}`}`, uuid, toolCallId: tool, meta: mid ? { ...m.meta, msgId: mid } : m.meta, srcLine: m.srcLine - 40 + k * 10 }); }
    m9.messages = many; m9.messageIndex = new Map(many.map((m) => [m.id, m]));
    const floorAt = (n) => { const m = many[n]; return { id: m.id, line: m.srcLine, byte: bytesTo(wide.recs, 20), ino: wide.st.ino, dev: wide.st.dev }; }, most = Math.floor(FL.CUT_MAX / block.length) * block.length, held = [];
    (words['too-many'] = words['too-many'] || []).push('one block of cards more than may leave at once');
    const b9 = m9.messages, over = FL.cutHead(wide.session, floorAt(most + block.length)), whole9 = m9.messages === b9 && !wide.session._historyFloor;
    for (let i = 1; i <= 3; i++) { const t0 = performance.now(), r9 = FL.cutHead(wide.session, floorAt(most * i)); held.push([r9.gone || r9, Math.round((performance.now() - t0) * 10) / 10]); }
    console.log(`  · one cut of ${most} cards out of ${many.length} (${m9.messageIndex.size} by name): the loop held ${held.map((h) => h[1]).join(', ')} ms, one cut behind another`);
    ok(block.length === 8 && new Set(many.map((m) => m.id)).size === many.length && over.refused === 'too-many' && whole9 && held.every((h) => h[0] === most) && m9._headCut === 3 * most && m9.messages.length === many.length - 3 * most, 'too-many: a cut of more cards than may leave at once is refused, and who has more to let go goes on in the next (its time is printed, not judged)', { over, held, block: block.length });
    const said2 = [...new Set([...step.matchAll(/return (?:no\()?'([a-z-]+)'| [?] '([a-z-]+)' : null;/g)].map((m) => m[1] || m[2]))];   // the step's own, and those of what keeps a card in the list (keeper)
    ok(said2.length > 15 && said2.every((x) => words[x]) && Object.keys(words).every((x) => said2.includes(x)), 'every name the step can say has its scene, and no other', { said: said2.filter((x) => !words[x]), scenes: Object.keys(words).filter((x) => !said2.includes(x)) });
    const dot = await loaded(chat(LONG, { 52: (t) => call(t, 'msg_dot', 'toolu_dot.5'), 53: (t) => result(t, 'toolu_dot.5') }), { from: 20 }), rd = cut(dot, 52);
    ok(rd.ok === true && dot.list()[0].toolCallId === 'toolu_dot.5', 'a call whose own id ends like a number is the first of its name', rd);
  });

  console.log('§5b A REHEARSAL OF THE STEP: all of its making, and nothing written');
  await section(async () => {
    const tell = (i, w) => { tellAt(i, w); if (i === 36 || i === 63) KEPT_BY_NONE['a record no table knows'](w, i); };   // two that nothing gives back: they would stand beside the list, one behind each floor
    const twice = async (F = FL) => {
      const w = await born(chat(LONG), { at: tell }), s = w.session, asks = [AT, AGAIN].map((line) => askFor(w, line)), was = photo(s), n = w.ops.length, trial = { past: 0, rows: null, older: null };
      const tried = asks.map((q) => F.cutHead(s, q, trial)), still = photo(s), ops = w.ops.length - n, thought = photo({ rows: trial.rows, older: trial.older });
      const real = still === was ? asks.map((q) => FL.cutHead(s, q)) : [];
      return { tried, real, moved: still === was ? [] : differ(was, still), ops, past: trial.past, gone: real.reduce((k, r) => k + (r.gone || 0), 0), same: thought === photo({ rows: w.mm()._leftRows, older: w.mm().olderDues }), beside: [...trial.older.values()].filter((d) => d.c.type === N.KEPT_CARD).length, named: trial.named };
    };
    const got = await twice();
    ok(got.tried.every((r) => r.ok) && got.moved.length === 0 && got.ops === 0, 'two steps rehearsed one behind the other: the conversation and its list are, field by field, what they were, and no page was told', got);
    ok(J(got.real) === J(got.tried) && got.past === got.gone && got.same && got.beside > 0 && got.named > 0, '…and the same two steps, taken, let the same cards go: the rows and the cards beside the list are those the rehearsal made', got);
    const floorWith = (tag, edits) => MUT.load('src/server/history-floor.js', changed('src/server/history-floor.js', edits, tag), tag);
    const writes = await twice(floorWith('trial-writes', [['  if (trial) {   // …and here a rehearsal ends.', '  if (false) {   // …and here a rehearsal ends.']])).catch((e) => ({ moved: [String(e)] }));
    ok(writes.moved.length > 0, 'RED (it goes on into the writes): the list is shorter', writes.moved);
    const forgot = await twice(floorWith('trial-forgets', [['past = trial ? trial.past : 0;', 'past = 0;']]));
    ok(J(forgot.real) !== J(forgot.tried) || !forgot.same, 'RED (what it let go in thought forgotten): its second step takes the first one\'s cards again', forgot);
  });

  console.log('§6 WHO HOLDS A CARD\'s ID');
  await section(async () => {
    const ITSELF = { messages: 'the list itself',
      _leftRows: 'the rows of the cards that left: the step writes them, and to keep those names is what they are for' };
    const beside = new Map(FL.BESIDE.map((b) => [b[0], b[1]])), carried = new Map(HP.CARRIED.map((c) => [c.name, c.word]));
    const held = LINES.REKEY_HOLDERS.filter((r) => r.at === 'mm' && r.word === 'moved').map((r) => r.name), none = held.filter((n) => !beside.has(n) && !carried.has(n) && !(n in ITSELF)), both = [...beside.keys()].filter((n) => carried.has(n));
    ok(held.length > 10 && none.length === 0 && both.length === 0 && [...beside.values()].every((x) => ['fold', 'window', 'row'].includes(x)) && J([...beside].filter(([, x]) => x === 'row').map(([n]) => n).sort()) === J(Object.keys(FL.ROWED).sort()), 'every holder of the re-key\'s census has its word for a cut, in one of the two lists; what a row answers for has its rule', { none, both });
    const rows = new Set(LINES.REKEY_HOLDERS.filter((r) => r.at === 'mm').map((r) => r.name)), strange = [...beside.keys()].filter((n) => !rows.has(n));
    ok(strange.length === 0 && J([...FL.LEAVES].sort()) === J([...new Set([...carried, ...beside])].filter(([, x]) => x === 'window').map(([n]) => n).sort()), 'the two lists name fields the converter has, and what the step clears is exactly their «window»', { strange });

    // …AND EVERY OTHER FIELD OF THE LIST IS NAMED HERE AS ONE THAT HOLDS NO CARD OF IT: a field added tomorrow is in none of these places till a person has asked what a cut does to it
    const NO_CARD = ('_outcomeDriftStash _asksSig _unknownCarded _initFrame _lastInitPrint _currentRk _currentUuid _tipUuid _tipTurnUuid _border _currentLine heldStart _currentTs _stampTs _noTime _peerMsgIds _queuedMsgIds _cliPlaced _cliHas _handOvers _acts _queue _putbackToasted _askedAt _askStash '
      + '_helperOrphans _rewindAnswers _rewindPresses _rewindMoments _writesLostSeen _fedUuids _turnUuids _pendingRowCut _harnessTasks _pendingTaskCreates _addedKinds _bgTasks _makes _ledger _noteFold _place _chain _follow recordsFromStart belowStart derivedArtifacts artifactSlab olderDues _goalState _cost _costSeek '
      + '_settling _queueVerbs _queueModeFrom _lastServedModel _listFacts listeners recordTable _refusalOf sessionId harnessLabel _placeTx seq turnIndex fedChars leftChars initsHeard initsCarded _load _handedFrom _floatSeqN _handOrder _asksVer _asksLetGo _replayAt _permOps _headCut _live _blocks _subView _farResults _queuePublished _turnLive _turnStartPending _tornBack cardsLate helperFilesOwed').split(' ');
    // (`_load` is a table of cards, but of such as know no line yet; a cut goes only past cards that do, so none of them leaves: src/server/card-lines.js place lays its lines before any other, and lets the table go once the landings had to)
    const placed = new Set([...beside.keys(), ...carried.keys(), ...Object.keys(ITSELF), ...NO_CARD]), wordless = [...rows].filter((n) => !placed.has(n)), stale = NO_CARD.filter((n) => !rows.has(n) || beside.has(n) || carried.has(n));
    ok(wordless.length === 0 && stale.length === 0, 'every field of the list the re-key\'s census knows has its word here: in one of the two lists, the list itself, or among those that hold no card of it', { wordless, stale });

    // …AND OUTSIDE THE LIST: every row of the census at the session and in the stores that a re-key moves, or cannot move, says what a cut means there
    const out = LINES.REKEY_HOLDERS.filter((r) => r.at !== 'mm' && (r.word === 'moved' || r.word === 'not-moved') && r.name !== '_normalizer').map((r) => r.name), said3 = FL.ELSEWHERE.map((r) => r[0]);
    ok(out.length > 3 && J(out.slice().sort()) === J(said3.slice().sort()) && FL.ELSEWHERE.every((r) => /^[a-z]+$/.test(r[1]) && r[2].length > 20), 'every holder outside the list that a re-key moves, or cannot, has its word for a cut too', { census: out.filter((n) => !said3.includes(n)), said: said3.filter((n) => !out.includes(n)) });

    // each in the shape its own maker gives it, all naming cards that will leave
    const plant = (w) => {
      const mm = w.mm(), L = w.list(), n = L.indexOf(cardAt(w, AT)), [a, b, c] = L.slice(0, n).filter((m) => m.role === 'assistant').map((m) => m.id), stays = L[n + 4];
      mm.userMessageIds.set('w-gone', a); mm.userMessageIds.set('w-here', stays.id);
      Object.assign(mm, { _floatFacts: new Map([[a, { rideBefore: null }], [stays.id, { rideBefore: b, more: 1 }]]), _floatSeq: new Map([[a, 1], [stays.id, 2]]), _landedFloats: new Set([a, stays.id]), _openedBy: { id: stays.id, landed: [L.find((m) => m.id === b), stays] },
        _rewindPressed: { lastId: a, rid: 'r1' }, _rewindAsked: { id: 'r2', at: 1, seenAt: 1, lastId: c }, _rewindAnswers: ['r2'], _rcOffers: [L.find((m) => m.id === a), stays], _webuiCopies: new Map([['w-1', { id: a }], ['w-2', { id: stays.id }]]), _askIds: new Set([a]), _lateWaiting: new Set([b, stays.id]), _autoAllowLines: new Map([['toolu_q', a]]), _initMsgId: a,
        taskMsgByToolUse: new Map([['toolu_q', a], ['toolu_r', stays.id]]), taskMsgByTaskId: new Map([['t1', b]]), _codeChangeCards: new Map([['https://example.invalid/1', a]]), _cliUserUuids: new Map(L.filter((m) => m.role === 'user' && !m.peerGroup && !m.ownNotice && m.uuid).map((m) => [m.uuid, m.id])), _shapeDrift: new Map([['shape', { msgId: a }]]), _lastHookCard: { msgId: a, at: 1 }, _openSafetyStop: { id: a, half: 'notice' }, _openText: L.find((m) => m.id === a), _stopMark: { id: a }, _writing: { id: a, card: L.find((m) => m.id === a), of: 'msg_w', at: 0, over: false } });
      return { gone: new Set(L.slice(0, n).map((m) => m.id)), stays: stays.id, b };
    };
    const left = (w, gone) => {   // which fields still name a card that left
      const out = {};
      const find = (v, seen) => (typeof v === 'string' ? gone.has(v) : !v || typeof v !== 'object' || seen.has(v) ? false : (seen.add(v), v instanceof Map ? [...v].some(([k, x]) => find(k, seen) || find(x, seen)) : v instanceof Set ? [...v].some((x) => find(x, seen)) : Object.keys(v).some((k) => find(v[k], seen))));
      for (const k of Object.keys(w.mm())) if (typeof w.mm()[k] === 'object' && find(w.mm()[k], new Set())) out[k] = 1;
      return Object.keys(out).sort();
    };
    const holders = async (F) => { const w = await loaded(chat(LONG), { from: 20, stores: fill }), p = plant(w), had = left(w, p.gone), r = cut(w, AT, F); return { r, w, had, now: left(w, p.gone), ...p }; };
    const x = await holders(FL), mm = x.w.mm(), folds = [...carried, ...beside].filter(([, y]) => y === 'fold').map(([n]) => n);
    ok(x.r.ok === true && x.had.length >= 20 && x.now.every((n) => folds.includes(n) || n === 'olderDues'), 'after a cut no holder names a card that left, but those whose word is to keep it, and what the older pages lay', { r: x.r, had: x.had.length, now: x.now });
    ok(!x.now.includes('_cliUserUuids') && mm._cliUserUuids.size > 5 && [...mm._cliUserUuids.values()].every((id) => mm.messageIndex.has(id)), 'a record\'s uuid names no card that left: its row answers for it (§14)', mm._cliUserUuids.size);
    ok(['_codeChangeCards', '_shapeDrift', '_lastHookCard', '_openSafetyStop', '_rewindPressed'].every((n) => x.now.includes(n)), '…and those are kept, for the converter numbers and merges by them, and a press\'s bound, for its row answers', x.now);
    ok(mm.userMessageIds.get('w-here') === x.stays && !mm.userMessageIds.has('w-gone') && J([...mm._floatFacts]) === J([[x.stays, { rideBefore: null, more: 1 }]]) && J([...mm._floatSeq]) === J([[x.stays, 2]]) && J([...mm._landedFloats]) === J([x.stays]) && mm._openedBy.id === x.stays && mm._openedBy.landed.length === 1 && x.gone.has(mm._rewindPressed.lastId) && mm._rewindPressed.rid === 'r1'
      && mm._rcOffers.length === 1 && J([...mm._webuiCopies]) === J([['w-2', { id: x.stays }]]) && mm._askIds === null && J([...mm._lateWaiting]) === J([x.stays]) && mm._initMsgId === null && mm._openText === null && mm._stopMark === null && mm._writing === null && J([...mm.taskMsgByToolUse]) === J([['toolu_r', x.stays]]), 'what names a card that stays is as it was; an emptied set of asks reads «none»', { facts: [...mm._floatFacts], opened: mm._openedBy && mm._openedBy.id, asks: mm._askIds });
    // the pile's own count (主开发 r16333: by it the search index knows what it has been sent) goes on over the cut
    const pw = await loaded(chat(LONG), { from: 20, stores: fill }), was = pw.mm().olderDues, count = was.rev, had = was.size, pr = cut(pw, AT), pile = pw.mm().olderDues, joined = [...pile.values()].filter((d) => d.rev > count).length;
    ok(pr.ok === true && had > 0 && count >= had && joined > 0 && joined === pile.size - had && pile.rev === count + joined && [...was].every(([k, d]) => pile.get(k) === d), 'what the older pages lay is one pile made anew: what it held is as it was, and only what just left the list counts as new', { had, count, joined, size: pile.size, rev: pile.rev });

    console.log('§9 RED COPIES (the holders\')');
    const lost = MUT.load('src/server/history-floor.js', changed('src/server/history-floor.js', [["].filter((n) => wordOf(n) === 'window'));", ']);']], 'no-fold'), 'no-fold'), y = await holders(lost), o = await later(lost);
    ok(y.r.ok === true && !y.now.includes('_codeChangeCards') && J(o.push) === J([1, ['create'], true]), 'RED (a fold key lost): the later push to a pull request whose card left draws a second card', { now: y.now, push: o.push });
  });

  console.log('§7 WHO MAY SET A FLOOR');
  await section(async () => {
    // THE PIN. Who calls the step, and who writes what it writes, over src and server.js. ONE FILE CALLS IT, the trim (src/server/history-trim.js: when, how far, in what portions), and it writes
    // none of these. THE BOUND OF THIS PIN: it reads names as text, a guard against a mistake and no proof (a name put together at run time passes). So a second fact stands beside the first: who
    // loads the file at all
    const TRIM = 'src/server/history-trim.js';
    const files = (() => { const out = ['server.js'], walk = (d) => { for (const e of fs.readdirSync(path.join(REPO, d), { withFileTypes: true })) { const p = `${d}/${e.name}`; if (e.isDirectory()) walk(p); else if (/\.(?:js|mjs|cjs)$/.test(e.name)) out.push(p); } }; walk('src'); return out; })();
    const STEP = 'src/server/history-floor.js';
    const FACTS = {
      'a call of the step': [/\bcutHead\b/, [STEP, TRIM]],
      'a load of the step\'s file': [/require\([^)]*history-floor(?:\.js)?'\)/, ['server.js', 'src/ws-create.js', 'src/ws-handler.js', 'src/server/history-release.js', 'src/server/short-load.js', TRIM]],   // each but the trim for the mark of a page without the word (short-load.js: and for how many cards must stay)
      'a write of the count of cards cut': [/\._headCut\s*(?:=(?!=)|\+=|\+\+)/, [STEP, 'src/message-window.js']],                     // message-window: nought at a list's birth
      'a write of the rows of the cards that left': [/\._leftRows\s*=(?!=)/, [STEP, 'src/message-window.js', 'src/server/short-load.js', 'src/record-maker.js', 'src/record-state.js']],                      // the two of a conversation's record (row B-333c): of their own reader, whose rows stand in the record; message-window: none at a list's birth; short-load.js: with those of the cards above where the list was loaded in front of them
      'a write of the floor': [/\._historyFloor\s*=(?!=)/, [STEP, 'src/normalizers.js', 'src/lib/chat-floor.js']],                 // normalizers: none at a load's start; chat-floor.js: the page's own word of it
      'a write of where the list begins': [/\bsession\._residentStart\s*=(?!=)/, [STEP, 'src/normalizers.js', 'src/server/card-lines.js']],   // the load's own stamp; the one a list born here is given
    };
    const census = (texts) => Object.fromEntries(Object.entries(FACTS).map(([k, [re, lawful]]) => [k, Object.entries(texts).filter(([rel, t]) => !lawful.includes(rel) && t.split('\n').some((l) => re.test(l.replace(/^\s*(?:\/\/|\*|\/\*).*$/, '')))).map(([rel]) => rel)]));
    const texts = Object.fromEntries(files.map((f) => [f, read(f)])), c = census(texts), mine = Object.fromEntries(Object.entries(FACTS).map(([k, [re, lawful]]) => [k, lawful.filter((rel) => !re.test(texts[rel] || ''))]));
    ok(files.length > 300 && Object.values(c).every((x) => x.length === 0), 'nothing in the product but the trim calls the step, and nothing but the step and each fact\'s own files writes what it writes', c);
    ok(Object.values(mine).every((x) => x.length === 0), 'a premise: each file named beside a fact does write it', mine);
    const planted = census({ ...texts, 'src/server/history-second.js': "const { cutHead } = require('./history-floor.js');\nfunction trim(session, q) { return cutHead(session, q); }\n", 'src/elsewhere.js': 'mm._headCut = 40;\nmm._leftRows = null;\nsession._historyFloor = { at: 40 };\nsession._residentStart = { byte: 9 };\n' });
    ok(J(planted) === J({ 'a call of the step': ['src/server/history-second.js'], 'a load of the step\'s file': ['src/server/history-second.js'], 'a write of the count of cards cut': ['src/elsewhere.js'], 'a write of the rows of the cards that left': ['src/elsewhere.js'], 'a write of the floor': ['src/elsewhere.js'], 'a write of where the list begins': ['src/elsewhere.js'] }), 'the control: a second caller and a writer planted are each found', planted);
    ok(/require\('\.\/src\/server\/history-floor\.js'\)/.test(texts['server.js']), 'the hub loads it at its start, never at a person\'s attach', null);
  });

  console.log('§8 THE PAGES THAT CANNOT READ ABOUT A FLOOR');
  const marks = (F) => {
    const W0 = [HAT.HISTORY_AT, HAT.HISTORY_FLOOR, HAT.FLOOR_REWIND, HAT.LIST_NAME], ws = {}, head = { _headless: true }, o = {}, T = 5000;
    const s = (more = {}) => ({ clients: new Map(), _normEpoch: 7, ...more });
    const a = s(); o.first = [F.markWordless(a, [HAT.HISTORY_AT], ws, T), F.markWordless(a, null, ws, T + 9), a._floorWordless, F.wordlessSince(a, T + 50)];
    a._normEpoch = 8; o.epoch = F.wordlessSince(a, T + 60); a.clients.set(ws, { caps: null }); o.stayed = F.wordlessSince(a, T + 65); a.clients.clear(); F.markWordless(a, [], ws, T + 70); o.anew = F.wordlessSince(a, T + 80);
    const f = s(); F.markWordless(f, [], ws, T); f.clients.set(ws, { caps: null }); f._normEpoch = 8; F.markWordless(f, [], {}, T + 70); o.another = F.wordlessSince(f, T + 80);
    const b = s(); o.word = [F.markWordless(b, W0, ws, T), b._floorWordless === undefined, F.wordlessSince(b, T)];
    const g = s(); o.firstAlone = [F.markWordless(g, W0.slice(0, 2), ws, T), F.wordlessSince(g, T)];
    const h = s(); o.noName = [F.markWordless(h, W0.slice(0, 3), ws, T), F.wordlessSince(h, T)];
    const c = s(); o.headless = [F.markWordless(c, [], head, T), F.wordlessSince(c, T)]; c.clients.set(head, { caps: null }); o.headless.push(F.wordlessSince(c, T));
    const d = s(); d.clients.set(ws, { caps: ['op-seq'], pending: true }); o.pending = F.wordlessSince(d, T + 1);
    const e = s(); e.clients.set(ws, { caps: W0 }); e.clients.set({}, { viewerOnly: true, caps: null }); o.reads = F.wordlessSince(e, T);
    o.none = [F.wordlessSince(null, T), F.wordlessSince(s(), T), F.markWordless(null, [], ws, T)];
    return o;
  };
  await section(async () => {
    const o = marks(FL);
    ok(J(o.first) === J([true, true, { epoch: 7, at: 5000 }, 5000]), 'a page without the word marks the conversation, from the first one\'s moment', o.first);
    ok(o.epoch === null && o.anew === 5070 && o.stayed === 5000 && o.another === 5000, 'the mark ends with the epoch, and the next epoch\'s first one counts from its own moment; a page that stayed over the change holds the conversation since it came, when another comes too', [o.epoch, o.anew, o.stayed, o.another]);
    ok(J(o.word) === J([false, true, null]) && o.reads === null, 'a page that says both words marks nothing, nor does one that only looks on', [o.word, o.reads]);
    ok(J(o.firstAlone) === J([true, 5000]), 'one that says the first of them alone (2.369.461: it leaves unmarked what a rewind took back above the floor) marks it as a page without a word does', o.firstAlone);
    ok(J(o.noName) === J([true, 5000]), 'one that says both and not the third (before .467: it names no list with its asks by position) marks it too', o.noName);
    ok(J(o.headless) === J([false, null, null]), 'a conversation no page opened (a headless creator) is not held by its own creator', o.headless);
    ok(o.pending === 5001, 'a page whose attach has not been answered yet holds the conversation already', o.pending);
    ok(J(o.none) === J([null, null, false]), 'nobody there: nothing', o.none);
  });

  console.log('§9 RED COPIES');
  await section(async () => {
    const floorWith = (tag, edits) => MUT.load('src/server/history-floor.js', changed('src/server/history-floor.js', edits, tag), tag);
    const recs = chat(LONG), W = await loaded(recs, { stores: fill, live: false, lines: false });
    const scene = async (F, o = {}) => { const w = await loaded(recs, { from: 20, stores: fill, ...o }), n = w.ops.length, r = cut(w, AT, F); return { w, r, ops: w.ops.slice(n).map((x) => x.op), bad: r.ok ? await seam(w, W, AT, { roads: o.roads || [true] }) : [r] }; };
    const stampLeft = await scene(floorWith('stamp-left', [['  session._residentStart = start;\n', '']]), { roads: [false] });
    ok(stampLeft.r.ok === true && stampLeft.bad.some((b) => (b.missing || []).length > 0), 'RED (the stamp left behind): the page above the floor begins where the load began, and what lies between is nowhere', stampLeft.bad.map((b) => [b.road, b.n]));
    const notKept = await scene(floorWith('not-kept', [['  mm.olderDues = older;\n', '']]));
    ok(notKept.r.ok === true && notKept.bad.some((b) => (b.missing || []).some((s) => NAMES.some((k) => s.startsWith(J([k]).slice(0, -1))))), 'RED (a store\'s card not kept aside): it left the list and stands on no page', notKept.bad.map((b) => [b.road, b.missing]));
    const slab = await retell(floorWith('slab-left', [['  mm.artifactSlab = slab;\n', '']]));
    ok(J(slab) === J([true, 1, ['create']]), 'RED (the border of the pages\' cards left where the load began): a proposal that left is drawn a second time, in the list', slab);
    const quiet = await scene(floorWith('no-op', [["  try { mm._emit({ op: 'historyFloor', historyFloor: floor }); } catch (e) { untold = String((e && (e.code || e.name)) || 'error'); }\n", '']]));
    ok(quiet.r.ok === true && quiet.ops.length === 0 && quiet.bad.length === 0, 'RED (the op left out): the cut is whole and no page hears of it', quiet.ops);
    const zero = await scene(FL, { from: 0 }), roads = await Promise.all([true, false].map(async (on) => (await ask(zero.w, { endLine: String(AT), count: '10' }, on)).cards));
    ok(zero.bad.length === 0 && J(roads) === J(['range', 'lane']), 'a list loaded from its file\'s first byte, and cut: the pages above its floor are whole, the range\'s cards or the hub\'s own', { bad: zero.bad, roads });
    // the load's own word that it holds cards from above its stamp: nothing in a cut proves that it no longer does
    const aheadOf = async (F) => { const w = await loaded(recs, { from: 20 }); w.session._residentStart = { ...w.session._residentStart, ahead: true }; const r = cut(w, AT, F); return [r.ok, w.session._residentStart.ahead || false]; };
    const cleared = await aheadOf(floorWith('ahead-cleared', [['runCut: null, held: false };', 'runCut: null, held: false, ahead: false };']]));
    ok(J([await aheadOf(FL), cleared]) === J([[true, true], [true, false]]), 'RED (the word «ahead» cleared): the list says it holds nothing from above, which no one looked at', cleared);
    const stands = await again(MUT.load('src/normalizers.js', changed('src/normalizers.js', [['  session._historyFloor = null;   // …and a floor ends where its list does (src/server/history-floor.js)\n', '']], 'floor-stands'), 'floor-stands'), 'loaded');
    ok(stands.cut && !!stands.after && stands.headCut === 0, 'RED (the floor left standing after a load anew): a page is told of a floor in a list that has none', stands.after);
    const marked = await loaded(recs, { from: 20 }), taken = floorWith('still-written', [["owes === 'open' && m.status === 'streaming' && m !== mm._openText ? null : owes;", 'owes;']]); cardAt(marked, 49).status = 'streaming';
    const open = [cut(marked, AT, taken).refused, cut(marked, AT).ok];
    ok(J(open) === J(['still-open', true]), 'RED (the mark of an answer being written taken at its word): one that wears it and is not the open one holds the cut for good', open);
    const twice = await byResult(61, floorWith('late-word', [['at < line : openedAbove(stay, m, landed); });', 'at < line : false; });']]));
    ok(J(twice) === J([true, true, true]), 'RED (a message told with its turn\'s result, its place not asked): it stays, and the page above has its record', twice);
    const asFirst = await byResult(61, floorWith('mark-as-first', [["  while (n > 0 && stay[n - 1].role === 'system') n--;\n", '']]), { lead: true });
    ok(J(asFirst) === J([true, true, true]), 'RED (the card that wears the turn\'s mark taken for its first): the turn began above it, and so did the message', asFirst);
    const down = await borders(floorWith('border-down', [['Math.max(Number(border.slabFirstAt) || 0, ', 'Math.max(']]));
    ok(J(down) === J([true, true, 50, 30]), 'RED (the border as the floor\'s card says it): it moves down', down);
    const markAlone = marks(floorWith('mark-alone', [['  return heldBy(session) ? (mark ? mark.at : now) : null;', '  return null;']]));
    ok(markAlone.pending === null, 'RED (the mark read alone): a page whose attach is not answered yet holds nothing', markAlone.pending);
    const lax = floorWith('one-list', [['m.batchOf ? `u:${m.batchOf}` : null].filter(Boolean);', 'null].filter(Boolean);']]), w = await loaded(recs, { from: 20 }); cardAt(w, 45).batchOf = cardAt(w, AT).uuid;
    ok(cut(w, AT).refused === 'not-a-record-start' && cut(w, AT, lax).ok === true, 'RED (a batch not asked for): a list begins inside messages one record holds', null);
  });

  console.log('§10 AN ASK BY POSITION');
  /** every ask by position of one list, before its cut and after it, with the word and without → what is wrong, by the kind of ask ([] = nothing). `every`: each position (a red copy: each ninth) */
  const byPosition = async (hub, every = 1) => {
    const LIM = 7, w = await loaded(chat(LONG), { from: 20, stores: fill }), other = await loaded(chat(20)), WORD = { historyFloor: HAT.HISTORY_FLOOR, webuiId: w.sid };
    const q = (query, word) => through(hub.list, { backendSessionId: w.conv, ...query, ...(word || {}) }), total = w.mm().total;
    const cards = w.list().slice(), at = Array.from({ length: total }, (_, i) => i).filter((i) => i % every === 0), named = at.filter((i) => cards[i].uuid);
    const all = async (word) => {
      const o = { range: {}, fork: {}, newest: await q({}, word), map: await q({ turnmap: '1' }, word), found: await q({ search: 'answer' }, word) };
      for (const i of at) o.range[i] = await q({ offset: String(i), limit: String(LIM) }, word);
      for (const i of named) o.fork[i] = await q({ untilUuid: cards[i].uuid }, word);
      return o;
    };
    const bad = { premise: [], range: [], newest: [], map: [], found: [], fork: [], word: [], names: [], join: [] }, same = (kind, what, got, want) => { if (J(got) !== J(want)) bad[kind].push([what, String(J(got)).slice(0, 160), String(J(want)).slice(0, 160)]); };
    const was = await all(), wasWord = await all(WORD), joined = await ask(w, { search: 'answer', page: '1' }, true, hub);
    same('premise', 'no floor: the word changes nothing', wasWord, was);
    if (!(total === cards.length && was.newest.messages.length < 100 && was.map.turns.length > 10 && was.found.matches.length > 30 && 'hits' in joined && !('historyFloor' in joined))) bad.premise.push(['the list before its cut', total, cards.length, was.newest.messages.length, was.map.turns.length, was.found.matches.length, Object.keys(joined)]);
    const r = cut(w, AT);
    if (!r.ok || !(r.at > LIM)) { bad.premise.push(r); return bad; }
    const now = await all(), word = await all(WORD), F = { at: r.at, line: AT, file: w.session._historyFloor.file, epoch: w.session._historyFloor.epoch }, held = new Set(w.list().map((m) => m.id)), says = { historyFloor: F };
    const refusal = (x) => x.status === 409 && x.code === 'history-floor' && typeof x.error === 'string' && Object.keys(x).length === 3;
    for (const i of at) {
      if (i >= r.at) { same('range', i, now.range[i], was.range[i]); same('word', i, word.range[i], { ...was.range[i], first: i, ...says }); continue; }
      if (!refusal(now.range[i])) bad.range.push([i, J(now.range[i]).slice(0, 160)]);
      same('word', i, word.range[i], i + LIM > r.at ? { ...was.range[i], messages: was.range[i].messages.slice(r.at - i), first: r.at, ...says } : { status: 200, messages: [], total, refused: 'history-floor', first: r.at, ...says });
    }
    same('newest', 'without', now.newest, was.newest); same('newest', 'with', word.newest, { ...was.newest, first: total - was.newest.messages.length, ...says });
    // the map of what the list holds: its first card opens a turn there, whatever it was in; every later mark as it was
    const later = (m) => ({ ...m, turns: m.turns.filter((t) => t.startIdx > r.at) });
    same('map', 'later marks', later(now.map), later(was.map)); if (!now.map.turns.every((t) => t.startIdx >= r.at)) bad.map.push(['a mark below', now.map.turns[0]]);
    same('map', 'with', word.map, { ...now.map, ...says });
    same('found', 'without', now.found, { ...was.found, matches: was.found.matches.filter((m) => m.index >= r.at) }); same('found', 'with', word.found, { ...now.found, ...says });
    for (const i of named) {
      const want = held.has(cards[i].id) ? { ...was.fork[i], messages: was.fork[i].messages.filter((m) => held.has(m.id)) } : { status: 200, messages: [], total, absent: 'until-uuid' };
      same('fork', i, now.fork[i], want); same('fork', `${i}, with`, word.fork[i], want);
    }
    for (const [name, webuiId, value = HAT.HISTORY_FLOOR] of [['another conversation\'s', other.sid], ['one that is gone', 'f1000000-0000-4000-9000-00000000dead'], ['none', undefined], ['its own, and a value that is not the word', w.sid, '1']]) {
      const says = { historyFloor: value, ...(webuiId ? { webuiId } : {}) }, below = await q({ offset: String(r.at - 3), limit: String(LIM) }, says);
      if (!refusal(below)) bad.names.push([name, J(below).slice(0, 160)]);
      same('names', name, await q({ offset: String(r.at), limit: String(LIM) }, says), await q({ offset: String(r.at), limit: String(LIM) }));
    }
    const page = await ask(w, { search: 'answer', page: '1' }, true, hub), hits = page.hits || [], placed = hits.filter((h) => h.index !== undefined);
    same('join', 'the floor', page.historyFloor, F);
    if (!(placed.length > 20 && placed.every((h) => h.index >= r.at && (w.list()[w.mm().idxOf(h.index)] || {}).id === h.id) && hits.filter((h) => h.line < AT).every((h) => h.index === undefined))) bad.join.push([hits.length, placed.length, placed.slice(0, 2)]);
    return bad;
  };
  await section(async () => {
    const bad = await byPosition(HUB), clean = (k) => bad[k].length === 0;
    ok(clean('premise'), 'a premise: the list before its cut answers every ask, and where it has no floor the word changes no answer', bad.premise);
    ok(clean('range'), 'without the word: seven cards from every position in turn: at or above the floor as before the cut, below it, by one card or whole, refused whole (409) and nothing with it', bad.range.slice(0, 3));
    ok(clean('newest') && clean('map') && clean('found'), 'the newest page as before the cut; the map and the list\'s own search, what they said of the cards that stay; with the word each says the floor too', { newest: bad.newest, map: bad.map, found: bad.found });
    ok(clean('word'), 'with the word and its own window\'s name: the cards the list holds of the range, the position of the first one and the floor; wholly below it, no card, by name, and the same two', bad.word.slice(0, 3));
    ok(clean('names'), 'the word beside another conversation\'s name, one that is gone, or none is no word, and no other value is it: a page of a later form that says another word is refused', bad.names);
    ok(clean('fork'), 'a fork\'s preview is never refused: up to fifty cards the list holds, at the fork\'s true position, or «absent» for a card that left', bad.fork.slice(0, 3));
    ok(clean('join'), 'the search of the file says the floor, and its hits\' positions are true ones: a hit above the floor has none', bad.join);
    const reds = {
      'any-value': [null, ['names'], 'a page that says another word than this hub\'s is answered as if it knew it', [['floorWord: req.query.historyFloor === HISTORY_FLOOR', 'floorWord: !!req.query.historyFloor']]],
      'short': [[['        if (!saysFloor(r0, v)) throw belowFloor();\n', '']], ['range', 'names'], 'a page that does not say the word is answered short or empty'],
      'any-name': [[['r.floorWord && !!r.webuiId && activeSessions.get(r.webuiId) === v.session', 'r.floorWord']], ['names'], 'another window\'s ask is told of this list\'s floor'],
      'fork-refused': [[["      if (idx < 0) return { messages: [], total: mm.total, absent: 'until-uuid', ...saidOf(v) };\n", "      if (idx < 0) return { messages: [], total: mm.total, absent: 'until-uuid', ...saidOf(v) };\n      if (floorOf(v) && idx < 49) throw belowFloor();\n"]], ['fork'], 'a fork\'s preview near the floor is refused'],
      'join-silent': [[['    if (floorOf(v)) page.historyFloor = { ...floorOf(v) };', '    ']], ['join'], 'the search says nothing of the floor'],
    };
    for (const [tag, [edits, kinds, what, door]] of Object.entries(reds)) {
      const b = await byPosition(routes(tag, edits, door), 9), turned = Object.keys(b).filter((k) => b[k].length);
      ok(J(turned) === J(kinds), `RED (${tag}): ${what}`, turned);
    }
  });

  console.log('§11 WHAT THE STEP IS HANDED, FROM THE FILE');
  await section(async () => {
    /** a list whose cards know no line yet: asked for till none is missing, then each card's place against the file's own bytes, then a cut by one of those answers */
    const handed = async (make) => {
      const w = await make(), bare = w.list().filter((m) => Number.isInteger(m.srcLine)).length; let asks = 0; for (let r = { more: true }; r.more && asks < 20; asks++) r = await LINES.linesLeft(w.session);
      const cards = w.list().filter((m) => Number.isInteger(m.srcLine)), wrong = [];
      const got = await LINES.recordsAt(w.session, cards.map((m) => m.id)); cards.forEach((m, i) => { const { id, ...want } = askFor(w, m.srcLine); if (J(got[i]) !== J(want)) wrong.push([m.id, got[i], want]); });
      const floor = cards.find((m) => m.srcLine === 60), r = floor ? FL.cutHead(w.session, { id: floor.id, ...(await LINES.recordsAt(w.session, [floor.id]))[0] }) : null;
      return [bare < cards.length, cards.length > 100, wrong.slice(0, 3), !!(r && r.ok), w.list()[0]?.srcLine];
    };
    const LISTS = { 'told live, from its first message': () => born(chat(LONG), { lines: false }), 'loaded from the middle of its file': () => loaded(chat(LONG), { from: 20, lines: false }), 'loaded whole': () => loaded(chat(LONG), { lines: false }) };
    for (const [what, make] of Object.entries(LISTS)) { const got = await handed(make); ok(J(got) === '[true,true,[],true,60]', `a list ${what}: every card of a record learns its line, its line and byte are the file's own, and the step takes that answer and cuts there`, got); }
  });

  console.log('§12 A REWIND ABOVE THE FLOOR');
  await section(async () => {
    const RQ = mod('src/server/rewind-requests.js'), FD = mod('src/server/rewind-files-door.js'), HUMAN = { kind: 'human' }, recs = chat(LONG), LATER = typed(when(LONG + 1), 'and the lamp?');
    const plainly = (w, x) => JSON.parse(J(x === undefined ? null : x).replaceAll(`${w.sid}:`, ''));   // every id without its window's own head
    /** a list a person can press on; the names and places its cards had before any of them left */
    const able = (w) => {
      w.wrote = []; Object.assign(w.session, { mode: 'chat', pty: { write: (s) => { w.wrote.push(JSON.parse(s)); } } });
      w.was = new Map(); w.list().forEach((m, i) => { if (!kindOf(m) && Number.isInteger(m.srcLine) && !w.was.has(m.srcLine)) w.was.set(m.srcLine, { id: m.id, at: w.mm().posOf(i) }); });
      return w;
    };
    const cutTwice = (w, F = FL) => { const one = cut(w, AT, F), two = cut(w, AGAIN, F); w.cuts = [one.ok, two.ok]; return w; };
    /** one press on the message of a line: its dry run, the press with the numbers of it, the program's answer, and that answer once more → all a person and a page are told, and the line written */
    const press = (w, line, seen, over = {}) => {
      const ask1 = { session: w.session, msgId: String((w.was.get(line) || {}).id), lastSeenUuid: seen, by: HUMAN, ...over }, dry = RQ.requestRewind({ ...ask1, dryRun: true }), n = w.ops.length;
      if (!dry.ok) return { dry };
      const r = RQ.requestRewind({ ...ask1, expectTaken: dry.taken, expectTurns: dry.turns }), answer = { type: 'control_response', response: { subtype: 'success', request_id: r.requestId, response: { rewound: true, targetMessageUuid: w.recs[line].uuid } } };
      w.mm().processLive(answer);
      const ops = w.ops.slice(n), told = (t) => (ops.find((o) => o.op === 'meta' && o.subtype === t) || {}).data || null, { requestId, ...heard } = told('rewind-answer') || {}, n2 = w.ops.length;
      w.mm().processLive(answer);
      return { dry, wrote: r.ok && w.wrote.at(-1).request, heard, notice: plainly(w, ops.filter((o) => o.op === 'create').map((o) => o.message.content)), struck: told('rewound'), twice: w.ops.slice(n2).map((o) => [o.op, o.subtype || null]) };
    };
    const words = ({ struck, ...x }) => J(x).replace(/"expires_at":"[^"]*"/, '"expires_at":"soon"'), apart = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return [a, b].map((x) => x.slice(Math.max(0, i - 60), i + 200)); };
    const marks = (w) => { const rows = w.mm()._leftRows, all = rows.over(w.list()); return Array.from({ length: rows.n }, (_, i) => all.markAt(i)); };
    const lists = {
      'loaded from its file\'s tail': () => loaded(recs, { from: 20, stores: fill }),
      'loaded from its file\'s first byte': () => loaded(recs, { stores: fill }),
      'born here': () => born(recs, { at: tellAt }),
    };
    const files = (w) => { Object.assign(w.session, { _fileCheckpoints: true, _fileCheckpointsFacts: { on: true, at: when(100) } }); return FD.filesConfirmOf({ session: w.session, msgId: String((w.was.get(35) || {}).id), by: HUMAN }); };
    for (const [name, make] of Object.entries(lists)) {
      const W = able(await loaded(recs, { stores: fill, live: false })), V = able(await make()), w = cutTwice(able(await make())), at = w.session._historyFloor.at, bad = [];   // never cut: W, the whole file, and V, the very same list
      ok(J(w.cuts) === '[true,true]' && w.mm()._leftRows.n === at && [...w.was.values()].filter((x) => x.at < at).every((x) => w.mm()._leftRows.idOf(x.at) === x.id), `${name}, cut twice: a row of each card that left, at the place it had`, { cuts: w.cuts, n: w.mm()._leftRows && w.mm()._leftRows.n, at });
      const seenFiles = [await files(V), await files(w)];
      ok(J(seenFiles[0]) === J(seenFiles[1]) && seenFiles[1].said === 'before-switch', `${name}: the confirm's question about files finds the message that left, and says that it was sent before the files were kept`, seenFiles);
      for (const [line, seen] of [[35, recs[195].uuid], [25, LATER.uuid]]) {
        if (line === 25) for (const x of [W, V, w]) say(x, LATER);   // …and a second one, further up, when the conversation has gone on
        press(W, line, seen); const kept = new Set(V.list().slice(at).map((m) => m.id)), a = press(V, line, seen), b = press(w, line, seen), up = { at: w.was.get(line).at, line, ...(line === 35 ? { to: at, toLine: AGAIN } : { to: w.was.get(35).at, toLine: 35 }) };   // the second one goes up to where the first began: what stands behind that is taken back already
        if (!(a.dry.ok && a.dry.turns >= 3 && a.heard.taken === a.dry.taken)) bad.push(['a premise: the whole list is rewound', line, a]);
        if (words(a) !== words(b)) bad.push(['what the confirm says, what is written, the answer, the notice', line, ...apart(words(a), words(b))]);
        if (!(a.struck && b.struck && !('above' in a.struck) && J(b.struck.above) === J(up) && b.struck.ids.length === a.struck.ids.filter((id) => kept.has(id)).length && b.struck.ids.every((id) => (w.list().find((m) => m.id === id) || {}).rewound === 'rollback'))) bad.push(['the op: the list\'s cards by name, those above by place and by line', line, b.struck, up]);
        const all = V.list().slice(0, at).map((m) => m.rewound || null);
        if (J(marks(w)) !== J(all) || !all.includes('rollback') || !all.includes(null)) bad.push(['the rows\' marks', line, ...apart(J(marks(w)), J(all))]);
        const joined = await seam(w, W, AGAIN); if (joined.length) bad.push(['the older pages and then the list, each card with its mark', line, joined]);
      }
      ok(bad.length === 0, `${name}: a rewind to a message that left, and a second one further up, are what they are over the whole list: the numbers, the line written, the notice; the rows and the older pages wear its marks, and the pages are told how far up it went`, bad);
      // the older page says of its cards that the hub knows them, by the names the list had them under; and a press by such a name is taken
      const seen = [];
      for (const on of ROADS) {
        const page = (await older(w, 20, 30, on)).messages.filter((m) => !kindOf(m)), q = (await older(w, 10, 30, on)).messages.find((m) => m.srcLine === 20), first = (await older(w, 10, 20, on)).messages.filter((m) => !kindOf(m)), had = name.includes('tail');
        seen.push([page.length > 5 && page.every((m) => m.inRows === true && !m.inList && w.mm()._leftRows.findId(m.id) >= 0), first.length > 5 && first.every((m) => (had ? m.inRows === undefined : m.inRows === true) && !m.rewound), q ? RQ.requestRewind({ session: w.session, msgId: q.id, lastSeenUuid: recs[20].uuid, by: HUMAN, dryRun: true }).ok : page.map((m) => [m.srcLine, m.id.slice(-6)])]);
      }
      ok(seen.every((x) => J(x) === '[true,true,true]'), `${name}: every card of such a page says that the hub has a row of it, by the name the list had; one from before the load says nothing; a press by that name is taken`, seen);
      LIVE.delete(w.sid);
    }

    // a card whose name in the list was not the file's goes out under the list's
    const named = async (F = FL) => { const w = able(await loaded(recs, { from: 20 })), c = cardAt(w, 35), id = `${w.sid}:h:0badcafe:1`, of = c.id; w.mm().messageIndex.delete(of); c.id = id; w.mm().messageIndex.set(id, c); const r = cut(w, AT, F), p = (await older(w, 30, 40, true)).messages.find((m) => m.srcLine === 35); return [r.ok, p.id === id, p.uuid === recs[35].uuid, p.inRows === true, RQ.requestRewind({ session: w.session, msgId: id, lastSeenUuid: recs[195].uuid, by: HUMAN, dryRun: true }).ok]; };
    const hashed = await named();
    ok(J(hashed) === '[true,true,true,true,true]', 'a message the list held under a name of its own goes out under it, and is found by it', hashed);

    // ONE LONG TURN ALONE STAYS: no message to the agent is in the list any more. The newest it has read is a row's, and the page, which shows none, names the last card it has shown
    const quiet = chat(300, Object.fromEntries(Array.from({ length: 300 - 51 }, (_, k) => [51 + k, (t) => (!k ? said(t, 'msg_q0', 'still at it') : k % 2 ? call(t, `msg_q${k}`, `toolu_q${k}`) : result(t, `toolu_q${k - 1}`))]))), alone = async (F = FL) => {
      const W = able(await loaded(quiet, { live: false })), w = able(await loaded(quiet)), r = cut(w, 60, F), last = w.list().at(-1).id, dry = (over) => { const x = RQ.requestRewind({ session: w.session, msgId: w.was.get(35).id, by: HUMAN, dryRun: true, ...over }); return x.ok ? 'ok' : x.reason; };
      const asks = [dry({ lastSeenUuid: null }), dry({ lastSeenUuid: null, shownTo: last }), dry({ lastSeenUuid: quiet[50].uuid }), dry({ lastSeenUuid: quiet[45].uuid }), dry({ lastSeenUuid: null, shownTo: w.was.get(54).id }), dry({ lastSeenUuid: null, shownTo: w.was.get(45).id })], a = press(W, 35, quiet[50].uuid), b = press(w, 35, null, { shownTo: last });
      const { newest, newestLeft, ...rest } = b.dry, whole = a.dry.newest, A = words({ ...a, dry: { ...a.dry, newest: undefined } }), B = words({ ...b, dry: rest });
      return [r.ok, w.list().some((m) => m.role === 'user'), asks, A === B || apart(A, B), J(b.wrote || null).includes(quiet[50].uuid), [whole && whole.text, 'newestLeft' in a.dry, newest, newestLeft === true]];
    };
    const one = await alone();
    ok(J(one) === J([true, false, ['page-behind', 'ok', 'ok', 'page-behind', 'ok', 'page-behind'], true, true, ['still at it', false, null, true]]), 'where one long turn alone stays, the newest message the agent read is a row\'s: the program is told that one; a page that names no message and no card it has shown, or an older message, is refused as ever, and one whose newest shown card has left itself is judged by its row: taken behind that message, refused before it. The newest message that goes, quoted over the whole list, is said to have left', one);

    // AN ANSWER THAT COMES LATE, past its minute, with the last card of its moment gone from the list too: what was sent after the press stands
    const tardy = async (F) => {
      const w = able(await loaded(recs, { from: 20 })), mm = w.mm(), n = w.ops.length; mm.noteRewindPressed({ id: 'vsr-late', at: 1, lastId: w.was.get(45).id }); if (F) cutTwice(w, F);
      mm.processLive({ type: 'control_response', response: { subtype: 'success', request_id: 'vsr-late', response: { rewound: true, targetMessageUuid: recs[35].uuid } } });
      const all = F ? mm._leftRows.over(w.list()) : null, struck = Array.from({ length: F ? all.length : w.list().length }, (_, i) => (F ? all.markAt(i) : w.list()[i].rewound || null)), op = w.ops.slice(n).find((o) => o.subtype === 'rewind-answer');
      const told = (w.ops.slice(n).find((o) => o.subtype === 'rewound') || { data: {} }).data.above, last = w.was.get(45).at;   // a page is told the same end: 46 holds, and the page strikes by these places and lines
      return [op.data.taken, struck.filter(Boolean).length, struck.lastIndexOf('rollback') === last, !F || J(w.cuts) === '[true,true]', !F || J(told) === J({ at: w.was.get(35).at, line: 35, to: last + 1, toLine: 46 }) || told];
    };
    const slow = [await tardy(null), await tardy(FL)];
    ok(J(slow[0]) === J(slow[1]) && slow[0][0] > 5 && slow[0][1] === slow[0][0] && slow[0][2] && slow[1][3] && slow[1][4] === true, 'an answer that comes when the last card of its moment has left as well takes back up to that card, as over the whole list, and nothing said after it; the pages are told that very end', slow);
    // A CARD OF THE HUB's OWN ON TOP OF AN OLDER PAGE: no card stands above it there and a message of the person's below, so its neighbours say nothing of it. Its row does
    const topped = async (line, hub = HUB, { forgot = false } = {}) => {
      const own = chat(LONG, { 44: () => ({ type: 'mode', mode: 'default', sessionId: 'x' }) }), w = able(await loaded(own, { from: 20, stores: (s) => KINDS[NAMES[0]].fill(s, when(44) + 10000, 'from the harbour') })), r = cut(w, 60), p = press(w, line, own[195].uuid); if (forgot) w.mm()._rewindPresses = [];   // sixty-four presses are kept
      const page = await ask(w, { endLine: '60', count: '16' }, true, hub), [first, next] = page.messages || [];
      return [r.ok, p.dry.ok, page.fromLine, first && kindOf(first), first && (first.rewound || null), next && next.srcLine, next && (next.rewound || null)];
    };
    const top = [await topped(35), await topped(55), await topped(45), await topped(45, HUB, { forgot: true })];
    ok(J(top) === J([[true, true, 44, NAMES[0], 'rollback', 45, 'rollback'], [true, true, 44, NAMES[0], null, 45, null], ...[0, 1].map(() => [true, true, 44, NAMES[0], null, 45, 'rollback'])]), 'a card of VibeSpace\'s own that an older page begins with wears the mark its row has: taken back with the message below it, standing where the rewind went less far, or to that very message, also where that press is not known any more', top);

    // THE PROGRAM's OWN ROW OF A REWIND, handed to a running list by hand (no road does it today): the cut goes over the rows as well, and the row that takes it back is heard where it names a card that left
    const byRow = async (floor, next, over = {}) => {
      const w = able(await loaded(recs, { from: 20 })), row = (more) => ({ type: 'last-prompt', lastPrompt: 'x', explicit: true, sessionId: 's', ...more }), mm = w.mm(); if (floor) cutTwice(w); Object.assign(mm, over);
      const n = w.ops.length; mm._processLastPrompt(row({ rewound: true, cutUuid: recs[35].uuid, leafUuid: recs[34].uuid }), true); if (next === null) mm._flushRowCut(true); else mm._processLastPrompt(row({ leafUuid: recs[next].uuid }), true);
      const ops = w.ops.slice(n), op = ops.find((o) => o.subtype === 'rewound'); return [ops.map((o) => o.subtype || o.op), plainly(w, ops.filter((o) => o.op === 'create').map((o) => o.message.content)), floor ? !!(op && op.data.above && op.data.above.line === 35) : !!op];
    };
    const rowed = []; for (const next of [null, 45, 30]) rowed.push([J(await byRow(false, next)), J(await byRow(true, next))]);
    ok(rowed.every(([a, b]) => a === b) && rowed[0][0] === rowed[2][0] && JSON.parse(rowed[0][0])[0].join() === 'create,rewound' && rowed[1][0] === J([[], [], false]), 'by the program\'s own row: the same cut and the same notice as over the whole list; a later row that names a card inside it (one that left) takes it back, one that names a card above it does not', rowed);

    // A CUT BEHIND A REWIND: what it took back leaves with its marks, and so does its notice, which says how much it was. The conversation goes on for as long again; `row`: the file holds
    // the program's own row of the rewind, of which a page draws a notice of its own
    const ON = chat(LONG + 150), ROW = { type: 'last-prompt', lastPrompt: 'x', explicit: true, sessionId: 's', rewound: true, cutUuid: ON[45].uuid, leafUuid: ON[44].uuid, fileOnly: true };
    const behind = async (row, hub = HUB) => {
      const all = row ? [...ON.slice(0, LONG), ROW, ...ON.slice(LONG)] : ON, to = LONG + (row ? 21 : 20), made = {}, where = [];
      for (const [k, o] of [['W', { live: false }], ['w', { from: 20 }]]) {
        const x = made[k] = able(await loaded(all, { ...o, stores: fill, records: (r) => r.slice(0, LONG - (o.from || 0)) }));
        press(x, 45, ON[195].uuid); all.slice(LONG).forEach((r) => say(x, r)); x.mm().processLive({ type: 'result', subtype: 'success', is_error: false, num_turns: 1, result: 'ok', uuid: uid() }); await lineAll(x);
      }
      const { W, w } = made, notes = (cards) => cards.filter((m) => m.noticeKind === 'rewound').map((m) => J(m.content[0])), had = notes(W.list()), r = cut(w, to), pages = [];
      if (!r.ok) return { r, had };
      for (const on of ROADS) { const up = []; for (let end = to, i = 0; end > 0 && i < 60; i++) { const p = await ask(w, { endLine: String(end), count: '10' }, on, hub); if (!(p.fromLine < end)) break; end = p.fromLine; where.push(...(p.messages || []).filter((m) => m.noticeKind === 'rewound').map((m) => [p.fromLine, p.toLine, m.srcLine, String(m.id).slice(-14), m.aside || null])); up.unshift(...(p.messages || [])); } pages.push(notes(up)); }
      return { where, stands: [...w.mm().olderDues.values()].filter((d) => d.told && d.c.card && d.c.card.noticeKind === 'rewound').map((d) => [d.id.slice(-14), d.after, d.pos, d.c.card.srcLine]), r: r.ok, left: w.list().filter((m) => m.rewound || m.noticeKind === 'rewound').length, had, pages, struck: W.list().filter((m) => m.rewound).length, bad: hub === HUB ? await seam(w, W, to) : null };
    };
    for (const row of [false, true]) {
      const b = await behind(row);
      ok(b.r === true && b.left === 0 && b.struck > 100 && b.had.length === 1 && /\d/.test(b.had[0]) && J(b.pages) === J([b.had, b.had]) && b.bad.length === 0 && (!row || b.where.every(([from, till]) => from <= LONG && LONG < till)), `a cut behind a rewind${row ? ', the program\'s own row of it in the file' : ''}: what was taken back leaves with its marks, and its notice stands above the floor once, in the words it had${row ? ', on the page that holds that row' : ''}`, b);
    }
    const twoNotes = await behind(true, pagesBy('notice-beside', [["    if (c) gone.add(c);\n", '']]));
    ok(twoNotes.r === true && twoNotes.pages.every((p) => p.length === 2), 'RED (the page\'s own notice not looked for): one rewind is told twice', twoNotes.pages);

    // RED COPIES
    const bare = MUT.load('src/server/history-floor.js', changed('src/server/history-floor.js', [['  left.commit();\n', '']], 'no-rows'), 'no-rows'), x = cutTwice(able(await loaded(recs, { from: 20 })), bare), y = press(x, 35, recs[195].uuid), f = await files(x), p = (await older(x, 30, 40, true)).messages;
    ok(J([x.cuts, y.dry.reason, f.reason, p.some((m) => m.inRows)]) === J([[true, true], 'target-not-found', 'target-not-found', false]) && J(await alone(bare)) !== J(one) && J(await named(bare)) !== J(hashed), 'RED (a step that shows no rows): the press, the files and the page know nothing of a message that left', { cuts: x.cuts, dry: y.dry, files: f });
    const unbound = await tardy(MUT.load('src/server/history-floor.js', changed('src/server/history-floor.js', [["['_rewindPressed', 'fold',", "['_rewindPressed', 'window',"]], 'no-bound'), 'no-bound'));   // stale-pins: kept — the red copy's own text
    ok(unbound[0] > slow[0][0] && unbound[2] === false, 'RED (the bound let go of with its card): the late answer takes back what was sent after the press', unbound);
    const LINED = MUT.write('src/server/card-lines.js', changed('src/server/card-lines.js', [['const CUTS_WAIT_MS = 2000,', 'const CUTS_WAIT_MS = 60000,'], ['return i < 0 ? d : { ...d, taken: held.markAt(i) !== null }; });', 'return d; });']], 'by-neighbours'), 'by-neighbours', { esm: false }), beside = await topped(45, routes('by-neighbours', null, [[`const HELD = require(${J(patient)});`, `const HELD = require(${J(LINED)});`]]), { forgot: true });
    ok(J(beside) === J([true, true, 44, NAMES[0], 'rollback', 45, 'rollback']), 'RED (the hub\'s own card judged by its neighbours alone): it is said to be taken back with the message below it, where the cut began', beside);
    const W = able(await loaded(recs, { stores: fill, live: false })), deaf = cutTwice(able(await loaded(recs, { from: 20, stores: fill }))), whole = press(W, 35, recs[195].uuid); deaf.mm()._leftAt = () => -1; const heard = press(deaf, 35, recs[195].uuid);
    ok(heard.dry.ok && heard.dry.taken === whole.dry.taken && heard.heard.taken === 0 && !heard.struck && !deaf.list().some((m) => m.rewound), 'RED (a manager that looks for the message in its list alone): the program goes back, and here nothing is taken back', heard);
    const healed = await byRow(true, 45, { _leftAt: () => -1 });
    ok(healed[0].join() === 'create,rewound', 'RED (the same, for the program\'s own row): the row that takes the rewind back is not heard', healed[0]);
    const mute = cutTwice(able(await loaded(recs, { from: 20, stores: fill }))); press(mute, 35, recs[195].uuid); const rows = mute.mm()._leftRows; mute.mm()._leftRows = null; const lost = await seam(mute, W, AGAIN); mute.mm()._leftRows = rows; const back = await seam(mute, W, AGAIN);
    ok(lost.length > 0 && back.length === 0, 'RED (older pages that do not ask the rows): the messages that were taken back stand on them as if they had not been', { lost: lost.map((b) => [b.road, b.missing.length]), back });
  });

  console.log('§13 WHAT NOTHING GIVES BACK LEAVES AS IT IS');
  await section(async () => {
    const sys = (t, subtype, more) => ({ type: 'system', subtype, uuid: uid(), session_id: 's', ...stampOf(t), ...more }), HOOK = { hook_name: 'SessionStart:startup', hook_event: 'SessionStart', outcome: 'success', exit_code: 0 };
    /** what the stream tells after the record of a minute, and the file never holds */
    const TOLD = {
      21: (t) => sys(t, 'init', { model: 'claude-x', permissionMode: 'default', slash_commands: [] }),
      24: (t) => sys(t, 'hook_response', { ...HOOK, hook_name: 'UserPromptSubmit', hook_event: 'UserPromptSubmit', output: '' }),
      26: (t) => sys(t, 'hook_response', { ...HOOK, output: 'the tide is out' }),
      29: (t) => ({ type: 'result', subtype: 'error_max_turns', is_error: true, result: 'the lamp went out', uuid: uid(), ...stampOf(t) }),
      33: (t) => sys(t, 'vs_auto_allow', { request_id: 'ask-9', tool: 'Bash', head: 'ls shed', reason_type: 'other', reason: 'a script' }),
      36: (t) => ({ type: 'zz_beacon', oil: 'seen on the stream alone', uuid: uid(), ...stampOf(t) }),
      39: (t) => sys(t, 'vs_copy_stands', { part: true, host: 'the harbour' }),
      43: (t) => ({ type: 'jump_notice', text: 'come quick', jump: { level: 'now', sender: 'Ada', cliName: 'Ada', back: [] }, ...stampOf(t) }),
    };
    // two facts both sides hold: the file's own record of the hook of minute 26, and a record no table knows
    const recs = chat(LONG, { 27: () => Object.defineProperty({ type: 'attachment', attachment: { type: 'hook_success', hookName: HOOK.hook_name, hookEvent: HOOK.hook_event, stdout: 'the tide is out', stderr: '', exitCode: 0 }, uuid: uid(), timestamp: new Date(when(26) + 21000).toISOString() }, 'fileOnly', { value: true }),   // …which no word of the stream says, and the file's line does not say that
      34: (t) => ({ type: 'zz_lantern', oil: 'on both sides', uuid: uid(), ...stampOf(t) }) });
    const tell = (i, w) => {
      if (TOLD[i]) w.mm().processLive(TOLD[i](when(i) + (MINUTES.includes(i) ? 5000 : 20000)));   // told before the stores' cards of that minute, so its clock says so
      if (i === 41) { const t = when(41) + 30000; w.mm().processLive({ type: 'user', message: { role: 'user', content: 'never mind the lamp' }, msgId: 'w-own', timestamp: new Date(t).toISOString(), _fromWebui: true }); w.mm().processLive({ type: 'queue_op_result', op: 'remove', ok: true, msg_id: 'w-own', ...stampOf(t + 1000) }); }
      tellAt(i, w);
    };
    const kindsOf = (cards) => cards.filter((m) => !kindOf(m)).map((m) => HOMES.rowOf(m)).filter((r) => r.home === 'stays').map((r) => r.kind);
    /** a card of no record as a person reads it: its words, its moment, its mark (which of two names it has is no matter) */
    const plain = (w, cards) => cards.map((m) => (kindOf(m) || lineOf(w, m) >= 0 ? null : J([m.noticeKind || m.role, m.queueState || null, m.content[0].hookData ? m.content[0].hookData.output : (m.content[0].text || m.content[0].name || m.content[0].record || ''), m.noticeKind === 'unknown-record' ? 0 : m.ts, m.rewound || null]))).filter(Boolean);
    const upTo = async (w, at, on, hub = HUB) => { const up = []; for (let end = at, i = 0; end > 0 && i < 60; i++) { const p = await ask(w, { endLine: String(end), count: '10' }, on, hub); up.unshift(...(p.messages || [])); if (!(p.fromLine < end)) break; end = p.fromLine; } return up; };   // as a person scrolls: the next page ends where this one begins
    // …and three of the stream's records have a field more than the program's own (a moment): each says so once, on a card no record gives back
    const live = await born(recs, { at: tell }), w = await born(recs, { at: tell }), KINDS_HERE = ['model-line', 'hook/other', 'hook/other', 'result-line', 'auto-allow', 'unknown-record', 'unknown-record', 'copy-stands', 'message/never-ran', 'jump', 'unknown-fields', 'unknown-fields', 'unknown-fields'];
    const W = live, tide = (m) => !kindOf(m) && m.content?.[0]?.hookData?.output === 'the tide is out';
    ok(live.list().filter(tide).length === 1 && J(kindsOf(W.list()).sort()) === J(KINDS_HERE.slice().sort()) && J(kindsOf(w.list())) === J(kindsOf(W.list())), 'a premise: the stream told a card of each of these kinds, and no file nor store gives one back', kindsOf(W.list()));
    // …and a group's message past its store's bound, a service, a deliverable with no moment: the store was not shown to give them back
    const past = (x) => { const s = x.session, own = (k) => x.list().find((m) => kindOf(m) === k && m.ts > when(30)), g = own(NAMES[0]), d = own(NAMES[5]); s._groupCards = s._groupCards.filter((e) => e.card.text !== g.content[0].text); Object.values(s._artifacts).find((r) => r.key === d.content[0].key).firstAt = 0; };
    past(W); past(w);
    const n0 = w.list().length, r = cut(w, AT), again = r.ok ? cut(w, AGAIN) : r, kept = [...(w.mm().olderDues || new Map()).values()].filter((d) => d.told);
    ok(r.ok === true && again.ok === true && kindsOf(w.list()).length === 0 && kept.length === KINDS_HERE.length + 2 && w.list().length === n0 - r.gone - again.gone && kept.every((d) => Number.isInteger(d.pos) && d.pos <= AT), 'each leaves the list with the rest, and stands beside it with the line it stands before', { r, again, kept: kept.map((d) => [d.id, d.pos]), n0 });
    const unlike = (x, y) => { const i = y.findIndex((s, k) => s !== x[k]); return [x.length, y.length, i, x.slice(Math.max(0, i - 1), i + 3).map((s) => s.slice(0, 90)), y.slice(Math.max(0, i - 1), i + 3).map((s) => s.slice(0, 90))]; };
    const whole = plain(W, W.list()), bad = again.ok ? await seam(w, W, AGAIN) : ['no cut'], got = [];
    for (const on of ROADS) got.push(plain(w, [...await upTo(w, AGAIN, on), ...w.list()]));
    ok(bad.length === 0 && got.every((x) => J(x) === J(whole)) && whole.length === KINDS_HERE.length - 1, 'the pages above the floor and then the list are the list that was never cut: each card once, in its place, with its words; a hook and a record that the file holds too stand once, as the list had them', { bad: bad.map((b) => [b.road, b.first || b]), unlike: got.map((x) => unlike(x, whole)) });
    // the search of the older part finds one by its words, under the line above it, and a rewind to a message above the floor marks what stands behind that message
    const hits = LINES.findOwn(w.mm(), { hits: [], covered: [0, AGAIN], notSearched: [] }, 'the lamp went out', { end: AGAIN, first: true, session: w.session }).hits;
    ok(hits.length === 1 && hits[0].hubOnly === true && hits[0].line === 29 && !('index' in hits[0]), 'the search finds one by its words, at the line above it', hits);
    for (const x of [W, w]) x.mm()._processRewindCut({ targetUuid: recs[35].uuid }, true);
    const marked = []; for (const on of ROADS) marked.push(plain(w, [...await upTo(w, AGAIN, on), ...w.list()]).filter((s) => !s.startsWith('["rewound"')));
    const struck = plain(W, W.list()).filter((s) => !s.startsWith('["rewound"')), says = (list) => list.map((s) => JSON.parse(s)[4]);
    ok(says(struck).includes('rollback') && says(struck).includes(null) && marked.every((x) => J(x) === J(struck)), 'a rewind to a message above the floor: those that came after it wear its mark, those before it do not', marked.map((x) => unlike(x, struck)));

    // A GROUP's MESSAGE CLEARED BY ITS SENDER, which its store holds no more: the older page and the search say what the clear left of it
    const g = [...w.mm().olderDues.values()].map((d) => d.c.card).find((m) => m && kindOf(m) === NAMES[0]), words = g && g.content[0].text, on1 = async () => (await upTo(w, AGAIN, true)).filter((m) => g && m.id === g.id).map((m) => m.content[0].text), was = await on1();
    if (g) N.redactGroupCards(w.session, [g.id.split(':gm:')[1]], 'cleared by its sender');
    const is = await on1(), find = (q) => LINES.findOwn(w.mm(), { hits: [], covered: [0, AGAIN], notSearched: [] }, q, { end: AGAIN, first: true, session: w.session }).hits.length;
    ok(!!g && J(was) === J([words]) && J(is) === J(['cleared by its sender']) && find(words) === 0 && find('cleared by its sender') === 1, 'a group\'s message kept as it is, cleared later: its old words stand on no page and in no search', { was, is });
    // a deliverable kept as it is takes what its store says later, and stands where it stood
    const d1 = [...w.mm().olderDues.values()].find((d) => d.c.card && kindOf(d.c.card) === NAMES[5]), b1 = d1 && d1.c.card.content[0], at1 = d1 && d1.pos;
    if (d1) N.patchArtifactCard(w.mm(), { ...b1, title: 'a new name' }, { pages: true });
    ok(!!d1 && d1.pos === at1 && d1.c.card.content[0].title === 'a new name' && (await upTo(w, AGAIN, true)).filter((m) => m.id === d1.id && m.content[0].title === 'a new name').length === 1, 'a deliverable kept as it is, changed later: its page says so', d1 && d1.c.card.content[0]);

    // RED COPIES
    const fresh = async (F, hub = HUB) => { const x = await born(recs, { at: tell }), one = cut(x, AT, F), cards = one.ok ? [...await upTo(x, AT, true, hub), ...x.list()] : [], all = one.ok ? plain(x, cards) : [one]; return { one, all, at: [27, 34].map((n) => cards.filter((m) => lineOf(x, m) === n).length) }; };
    const floorWith = (tag, edits) => MUT.load('src/server/history-floor.js', changed('src/server/history-floor.js', edits, tag), tag);
    const lost = await fresh(floorWith('own-lost', [["above.forEach((m, i) => { if (beside.has(m)) older.set(", "above.forEach((m, i) => { if (false) older.set("]]));
    ok(lost.one.ok === true && lost.all.length < whole.length - 6, 'RED (they leave and nothing keeps them): they stand nowhere', lost.all);
    const once = await fresh(FL), twice = await fresh(FL, pagesBy('fact-twice', [["    if (c) gone.add(c);\n", '']]));
    ok(twice.one.ok === true && twice.all.length === whole.length && J([once.at, twice.at, lost.at]) === J([[0, 1], [1, 2], [1, 1]]), 'RED (what the page draws itself not asked): the hook and the record stand twice', [twice.all.length, once.at, twice.at, lost.at]);
    const W0 = await born(recs, { at: tell });
    const heaped = await (async () => { const x = await born(recs, { at: tell }), one = cut(x, AT, floorWith('own-heaped', [['...stands.get(m), seat: mm.posOf(past + i), told: true', 'after: -1, pos: line, seat: mm.posOf(i), told: true']])); return one.ok ? seam(x, W0, AT, { roads: [true] }) : [one]; })(), one0 = heaped.find((b) => b.road === 'by id');
    ok(!!one0 && one0.n[0] === one0.n[1] && !one0.twice && J([one0.missing, one0.more]) === '[[],[]]', 'RED (each laid right above the floor): they stand there all, far from what they were said beside', heaped);
    const LINELESS = MUT.write('src/card-homes.js', changed('src/card-homes.js', [['const at = own.has(list[i]) ? lineOf(list[i]) : lines[i];', 'const at = lines[i];']], 'own-lineless'), 'own-lineless', { esm: false });
    const over = await (async () => { const x = await born(recs, { at: tell }), one = cut(x, AT, floorWith('own-lineless', [["const HOMES = require('../card-homes.js');", `const HOMES = require(${J(LINELESS)});`]])); return one.ok ? seam(x, W0, AT, { roads: [true] }) : [one]; })(), over0 = over.find((b) => b.road === 'by id');
    ok(!!over0 && over0.n[0] === over0.n[1] && J([over0.missing, over0.more]) === '[[],[]]', 'RED (the line of one that knows its own not asked): what was told before the store\'s cards of that minute stands below them', over);

    // THE ORDER THE LIST HAD THEM IN, where a clock says another. A message typed while a turn ran, the turn's end told, the message taken back unread: it stood below that end. And a hook told behind the notice of a
    // rewind whose press nobody knows: behind it. THE HOOK OF MINUTE 26 stands before line 29, and the file's own record of it is line 27: a page that ends at 28 lays neither, the next one the list's
    const odd = chat(LONG, { 27: () => recs[27], 28: (t) => Object.defineProperty({ type: 'last-prompt', lastPrompt: 'x', sessionId: 's', ...stampOf(t) }, 'fileOnly', { value: true }) });
    const tellOdd = (i, x) => {
      const mm = x.mm(), t = when(i);
      if (i === 26) mm.processLive(TOLD[26](t + 20000));
      if (i === 44) {
        mm.processLive({ type: 'user', message: { role: 'user', content: 'too late for the lamp' }, msgId: 'w-late', timestamp: new Date(t + 10000).toISOString(), _fromWebui: true });
        mm.processLive(TOLD[29](t + 20000));
        mm.processLive({ type: 'queue_op_result', op: 'remove', ok: true, msg_id: 'w-late', ...stampOf(t + 21000) });
      }
      if (i === 49) { mm._processRewindCut({ targetUuid: odd[45].uuid }, true); mm.processLive(TOLD[24](t + 20000)); }
    };
    const O = await born(odd, { at: tellOdd }), o = await born(odd, { at: tellOdd }), say1 = (m) => String((m.content[0] || {}).text || ''), at0 = (f) => O.list().findIndex(f), end = at0((m) => /the lamp went out/.test(say1(m))), late = at0((m) => say1(m) === 'too late for the lamp'), note = at0((m) => m.noticeKind === 'rewound'), hook = at0((m) => /UserPromptSubmit/.test(say1(m)));
    ok(end >= 0 && end < late && O.list()[end].ts > O.list()[late].ts && note >= 0 && note < hook && !O.list()[hook].rewound && O.list()[note - 1].rewound === 'rollback' && !(O.mm()._rewindPresses || []).length, 'a premise: a message below a turn\'s end that was told later, and a hook behind a rewind\'s notice whose press nobody knows', { end, late, note, hook });
    const oc = cut(o, AT), wantO = plain(O, O.list()), gotO = [], sides = [], halves = async (hub) => { const n = []; for (const on of ROADS) { let k = 0; for (let i = 0, line = 38; i < 2; i++) { const p = await ask(o, { endLine: String(line), count: '10' }, on, hub); line = p.fromLine; sides.push([p.fromLine, p.toLine, (p.messages || []).filter(tide).length]); k += (p.messages || []).filter(tide).length; } n.push(k); } return n; };
    for (const on of ROADS) gotO.push(plain(o, [...await upTo(o, AT, on), ...o.list()]));
    ok(oc.ok === true && gotO.every((x) => J(x) === J(wantO)), 'those kept as they are stand in the order the list had them, whatever their clocks say', { oc, unlike: gotO.map((x) => unlike(x, wantO)) });
    const byClock = plain(o, [...await upTo(o, AT, true, pagesBy('by-clock', [['const seated = (d) => Number.isInteger(d.seat);', 'const seated = () => false;']])), ...o.list()]);
    ok(J(byClock) !== J(wantO) && byClock.length === wantO.length && J(byClock.map((s) => JSON.parse(s)[2]).sort()) === J(wantO.map((s) => JSON.parse(s)[2]).sort()), 'RED (their place in the list not asked): the same cards in another order', byClock);
    const CLOSE = MUT.write('src/server/card-lines.js', changed('src/server/card-lines.js', [['const CUTS_WAIT_MS = 2000,', 'const CUTS_WAIT_MS = 60000,'], [' || (pos > to && d.after < to - 1));', ');']], 'its-page-alone'), 'its-page-alone', { esm: false }), edge = [await halves(HUB), await halves(routes('its-page-alone', null, [[`const HELD = require(${J(patient)});`, `const HELD = require(${J(CLOSE)});`]]))];
    ok(J(edge) === J([[1, 1], [2, 1]]), 'a fact both sides tell, a page\'s end between the two (the old slab\'s page begins at line 30, so both stand on one there): one card; RED (only the page that lays it asked): two', { edge, sides, stands: [...o.mm().olderDues.values()].filter((d) => d.told && tide(d.c.card || {})).map((d) => [d.after, d.pos]) });
    // THE SEARCH: the file's own hit of that fact is the hub's, between the same two lines alone
    const seek = (hits) => LINES.findOwn(o.mm(), { hits, covered: [0, AT], notSearched: [] }, 'sessionstart', { end: AT, first: true, session: o.session }).hits.map((h) => [h.line, h.hubOnly === true]), first = LINES.findOwn(o.mm(), { hits: [], covered: [0, AT], notSearched: [] }, 'sessionstart', { end: AT, first: true, session: o.session }).hits[0];
    const theirs = (line, more) => ({ id: `x-${line}`, line, role: first && first.role, preview: first && first.preview, ts: when(line), ...more });
    ok(!!first && J(seek([theirs(27)])) === J([[28, true]]) && J(seek([theirs(12)])) === J([[28, true], [12, false]]) && J(seek([theirs(27, { preview: 'another' })])) === J([[28, true], [27, false]]), 'the search says such a fact once, as the hub\'s; the same words elsewhere, and other words there, are hits of their own', { first, got: seek([theirs(27)]) });
  });

  console.log('§14 THE NAMES OF WHAT LEFT');
  await section(async () => {
    // a message in three parts, two texts of one name among them; and one typed message whose card had another name before
    const recs = chat(LONG, { 31: (t) => agent(t, 'msg_many', [{ type: 'text', text: 'the first part' }, { type: 'tool_use', id: 'toolu_many', name: 'Bash', input: { command: 'count' } }, { type: 'text', text: 'the last part' }]), 32: (t) => result(t, 'toolu_many'), 33: (t) => typed(t, 'question 33') });   // no two answers one right behind the other: the program never writes that
    const M = mod('src/search-model.js'), own = (w, id) => String(id).slice(w.sid.length + 1), renamed = (w) => { const m = cardAt(w, 40), from = m.id; return LINES.rekeyCard(w.mm(), from, `${from}00`, w.session) ? [own(w, from), own(w, m.id)] : null; };
    const W = await loaded(recs, { from: 20 }), w = await loaded(recs, { from: 20 }), names = [renamed(W), renamed(w)];
    const keys = [...W.mm()._rkCounts.keys()], next = (x) => J(keys.map((k) => x.mm()._rkCounts.get(k) ?? x.mm()._countLeft(k)));
    const cur = { from: w.mm().posOf(w.list().length), sent: new Set(w.list().map((m) => m.id)), walked: new Set(w.list().map((m) => m.id)) }, twice = keys.filter((k) => W.mm()._rkCounts.get(k) > 1), typedW = [...W.mm()._cliUserUuids.keys()];
    const a = cut(w, AT), b = a.ok ? cut(w, AGAIN) : a, mm = w.mm(), kept = [...mm._rkCounts.keys()], leftKeys = new Set(mm._leftRows ? Array.from({ length: mm._leftRows.n }, (_, i) => own(w, mm._leftRows.idOf(i)).replace(/\.\d+$/, '')) : []);
    ok(a.ok === true && b.ok === true && names[0] && J(names[0]) === J(names[1]) && twice.length > 0 && twice.some((k) => leftKeys.has(k)), 'a premise: two cuts, one record of two cards of one name above them, one card renamed', { a, b, names, twice });
    ok(kept.length <= keys.length - 30 && J(kept.filter((k) => leftKeys.has(k))) === '[]' && kept.includes(names[1][0]), 'the counts of the keys whose cards all left are gone; that of the name a card had before stays, for no row says it', { had: keys.length, kept: kept.length });
    ok(next(w) === next(W), `the number the next card of a key takes is the one of the list that was never cut, for each of its ${keys.length} keys`);
    const typedLeft = [...mm._cliUserUuids.values()].filter((id) => !mm.messageIndex.has(id)), drawn = (x) => J(typedW.map((u) => own(x, x.mm()._drawnFor(u))));
    ok(typedLeft.length === 0 && typedW.length > 20 && drawn(w) === drawn(W) && mm._drawnFor(recs[41].uuid) === null && mm._drawnFor(uid()) === null, 'the uuid of every message of a person says the card it said, also of one that left; an answer\'s, or one of nobody, says none', { left: typedLeft.length, typed: typedW.length });

    // a record of a card that left is told once more, and a late copy of a message that left comes from the wrapper: as over the list that was never cut
    const lines = [30, 34, 60, 150, 151], again = (x) => { const had = new Set(x.list().map((m) => m.id)); for (const l of lines) x.mm().processLive(JSON.parse(J(recs[l]))); return x.list().filter((m) => !had.has(m.id)).map((m) => own(x, m.id)); };
    const more = again(w), want = again(W), held = (x, ids) => ids.filter((id) => x.mm()._leftRows && x.mm()._leftRows.findId(`${x.sid}:${id}`) >= 0);
    ok(more.length > 3 && J(more) === J(want) && held(w, more).length === 0 && more.some((id) => /\.\d+$/.test(id)), 'records of cards that left, told once more: each new card has the name it would have had, and none the name of a card that left', { more, want });
    const copy = (x, l) => { const n = x.list().length; x.mm().processLive({ type: 'user', webui_copy: true, _fromWebui: true, msgId: `late-${l}`, cliUuid: recs[l].uuid, message: { role: 'user', content: `question ${l}` }, timestamp: recs[l].timestamp }); return x.list().length - n; };
    ok(J([30, 45, 150].map((l) => copy(w, l))) === '[0,0,0]' && J([30, 45, 150].map((l) => copy(W, l))) === '[0,0,0]' && [30, 45, 150].every((l) => own(w, mm.userMessageIds.get(`late-${l}`)) === own(W, W.mm().userMessageIds.get(`late-${l}`))) && own(w, mm.userMessageIds.get('late-45')) === `u:${recs[45].uuid}`, 'a late copy of a message whose own record was drawn draws no second bubble, also where its card left');

    // the search index's cursor, by the names the list had
    const gone = b.at, n = M.forgetLeft(cur, mm._headCut, (id) => mm.messageIndex.has(id)), then = [cur.sent.size, cur.walked.size], walk = M.liveWalk(mm.messages, mm.idxOf(cur.from), cur.sent, 0, cur.walked);
    ok(n === 2 * gone && then[0] === then[1] && [...cur.sent].every((id) => mm.messageIndex.has(id)) && M.forgetLeft(cur, mm._headCut, () => false) === 0 && walk.send.every((i) => !cur.sent.has(mm.messages[i].id)) && walk.send.length <= more.length, 'the cursor of the search index forgets the names of those that left, once a cut, and sends nothing of the others again', { n, gone, then, send: walk.send.length });

    // RED COPIES
    const cutTo = async (F = FL) => { const x = await loaded(recs, { from: 20 }); renamed(x); return cut(x, AT, F).ok ? x : null; }, floorWith = (tag, edits) => MUT.load('src/server/history-floor.js', changed('src/server/history-floor.js', edits, tag), tag);
    const deaf = await cutTo(); deaf.mm()._countLeft = () => 0; const ids = again(deaf);
    ok(held(deaf, ids).length > 0, 'RED (a count that does not ask the rows): a new card takes the name of one that left', held(deaf, ids));
    // …and of two cards of one record the second renamed: no row says its first name, so the record's count stays
    const second = async (F = FL) => { const x = await loaded(recs, { from: 20 }), m = x.list().find((c) => own(x, c.id) === 'm:msg_many.1'); return m && LINES.rekeyCard(x.mm(), m.id, `${x.sid}:m:msg_later`, x.session) && cut(x, AT, F).ok ? x.mm()._rkCounts.get('m:msg_many') ?? x.mm()._countLeft('m:msg_many') : null; };
    const stood = [await second(), await second(floorWith('count-unasked', [['while (k < n && named(', 'while (k < n || named(']]))];
    ok(J(stood) === '[2,1]', 'the second of a record\'s two cards renamed: its count stays; RED (a count that goes though a card of it was renamed): the name it had would be given again', stood);
    const holds = await cutTo(floorWith('typed-held', [['  _cliUserUuids(', '  _nobodys(']]));
    ok(!!holds && [...holds.mm()._cliUserUuids.values()].some((id) => !holds.mm().messageIndex.has(id)), 'RED (the uuids of messages not among them): those of the messages that left stay for the conversation\'s life');
    const SM = MUT.load('src/search-model.js', changed('src/search-model.js', [['if (!has(id)) { ids.delete(id); n++; }', 'if (!has(id)) n++;']], 'kept-names'), 'kept-names'), full = { from: 0, sent: new Set(W.list().map((m) => m.id)), walked: null }, all = full.sent.size;
    ok(SM.forgetLeft(full, mm._headCut, () => false) === all && full.sent.size === all && M.forgetLeft({ ...full, left: 0 }, mm._headCut, () => false) === all && full.sent.size === 0, 'RED (counted, not taken out): the cursor of the search index holds the names of all that ever stood in the list');
    const blind = await cutTo(); blind.mm()._leftRows.cardOfRecord = () => null;
    ok(J([30, 45].map((l) => copy(blind, l))) === '[1,1]', 'RED (the rows not asked for a record): the late copy stands as a second message');
  });
} catch (e) { ok(false, `the suite threw: ${e && e.stack}`); } finally { try { pool.close(); } catch { } }
report();
