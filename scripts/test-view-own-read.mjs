#!/usr/bin/env node
// test-view-own-read.mjs — FAST (in-process + the real transcript pool's worker): A VIEW HISTORY COUNTS ITS OWN READ, FROM ITS OWN FIRST BYTE (E8 cut (ii),
// unit 11, its second commit; 主开发 r16307, r16682; lane lg-vault-file, row B-54e3). A page asks for a position. The list its window drew, a live conversation's list and
// the store's entry of the file may begin at three places, and the hub lays cards of its own among the records: a position means a card only in the list the window drew.
//   §1 the file grows, the store's entry begins earlier or later than the window's list, the conversation runs beside it, two windows of two sizes page in turn and at
//      once: every page, the map and the composite are the window's own; only the part above the store's entry is read, and it is never put as the entry
//   §2 the hub's own cards stand where the attach laid them: told later, let go by their store, told late to an open window (to one of two, to two at once), a message never delivered (behind a
//      stretch written twice too), a helper's file read late, a helper started before the last answer and ended behind it; a stretch written again that moves the list's own first record
//   §3 the mark names the list: two windows of one start laid different cards, a reload that laid the same, a rewind's row the CLI took back between two attaches
//   §4 refused by name, and only then: another file, a shorter one, a line taken out of it, other bytes at its place, past the bound, the setting changed, another window's id, a word that is no
//      mark; and the window drawn anew after it counts the file as it is now
//   §5 after a restart of the hub, or once 512 newer rows took its place: found again from the file alone, or refused where it held a card of the hub's or a rewind's row. WHAT IS COMPARED THEN is
//      the place and the 4 KiB behind it, not the end that was counted (the mark does not carry it): a line taken out farther on, the file longer since, is answered one place off. That limit is a leg here
//   §6 a list may be a whole file's: its index, its map and its search go in slices, the loop given back between them (how long a turn holds it: scripts/test-view-own-read-holds.mjs)
// THE OTHER HALF, who asks and when: scripts/test-view-own-read-asks.mjs. Their one world, the hub's own roads over made-up transcripts, and how a red is made: scripts/lib/view-own-read-world.mjs.
import { anchored } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ok, report, read, mod, J, HANDED, MM, MUT, CWD, BUF, X, T0, uid, sess, typed, said, wrote, answered, talk, sizeOf, world, grow, lineAt, faces, bare, same, listOf, of, LIVE, red, HUB, BIG, MORE, sources, card, SHORT } from './lib/view-own-read-world.mjs';

const require = createRequire(import.meta.url);

console.log('§1 the window\'s own list, wherever the store\'s entry of the file begins');
const sizes = async (H) => {
  const w = world(BIG), r = {};
  H.bound(w, true);
  const F = await H.attach(w), rs = F.residentMark, byte = (H.M.SS.viewStampOf(w.vid) || { stamp: {} }).stamp.byte, k = lineAt(w, byte);
  const T1 = of(await listOf(w, k));
  Object.assign(r, { rs, k, total: F.totalCount, want: T1.length, tail: same(faces(F.messages), T1.slice(-F.messages.length)) });
  r.first = (await H.all(w, rs));
  r.firstOk = same(r.first, T1);
  // …the entry read again whole: it holds the window's byte as a line's start
  H.bound(w, false); X.asked = [];
  const whole = await H.page(w, rs, 0, 30), plain = await H.page(w, null, 0, 30);
  Object.assign(r, { whole: same(bare(faces(whole.messages)), bare(T1.slice(0, 30))) && whole.total === T1.length, plain: same(bare(faces(plain.messages)), bare(T1.slice(0, 30))), wholeParts: X.asked.filter((x) => x.payload && x.payload.part).length });
  // …the file grown, the entry begins later than the window's list
  grow(w, MORE); H.bound(w, true);
  const mm = await listOf(w, k), T2 = of(mm), before = (await H.page(w, null, 0, 1)).total;
  X.asked = [];
  const top = await H.page(w, rs, 0, 40), mid = await H.page(w, rs, T1.length - 10, 40), end = await H.page(w, rs, T2.length - 15, 50), parts = X.asked.filter((x) => x.payload && x.payload.part && !x.payload.token);
  Object.assign(r, { top: same(faces(top.messages), T2.slice(0, 40)), mid: same(faces(mid.messages), T2.slice(T1.length - 10, T1.length + 30)), end: same(faces(end.messages), T2.slice(-15)), grown: [top.total, T2.length], refused: [top, mid, end].map((x) => x.refused || x.error || null).filter(Boolean),
    part: parts.length > 0 && parts.every((x) => x.payload.part.from === byte && x.payload.part.to > byte && x.payload.slot === 'view'), entry: [before, (await H.page(w, null, 0, 1)).total] });
  const map = await H.map(w, rs), all = await H.page(w, rs, 0, 5, { withStatus: 1 });
  Object.assign(r, { map: same(map.turns, JSON.parse(J(mm.turnMap()))) && map.turns.length > 100, status: same(all.turnMap, map.turns) && !!all.chatStatus });
  // …the conversation live beside it, its list loaded from the file's first byte
  const live = await listOf(w, 0);
  LIVE.set('live-1', { _normalizer: live, backend: 'claude', claudeSessionId: w.conv, backendSessionId: w.conv, cwd: CWD, clients: new Map(), buffer: '', _historyLoaded: true });
  try {
    const beside = await H.page(w, rs, 20, 30), other = await H.page(w, null, 20, 30), bmap = await H.map(w, rs);
    H.made.length = 0; await H.page(w, rs, 0, 5, { withStatus: 1 }); r.readers = [...new Set(H.made)].map(String).sort();
    Object.assign(r, { beside: same(faces(beside.messages), T2.slice(20, 50)), other: same(faces(other.messages), of(live).slice(20, 50)), bmap: same(bmap.turns, map.turns) });
  } finally { LIVE.delete('live-1'); }
  F.shut();
  return r;
};
{
  const g = await sizes(HUB);
  ok(typeof g.rs === 'string' && /^[\w-]{16}\.\d+\.4096$/.test(g.rs) && g.k > 0 && g.total === g.want && g.tail && g.firstOk, `a window drawn from the line ${g.k} on is handed a mark, and every position of its ${g.want} cards is the card it drew`, g);
  ok(g.whole && !g.plain && g.wholeParts === 0, 'the store\'s entry holds the file whole since: a page with the mark is the window\'s own, one without is another list\'s; nothing more is read for it', g);
  ok(g.top && g.mid && g.end && g.grown[0] === g.grown[1] && g.refused.length === 0, 'the file grew and the entry begins later than the window\'s list: the old places are the same cards, the new ones stand at the end', { grown: g.grown, refused: g.refused, top: g.top, mid: g.mid, end: g.end });
  ok(g.part && g.entry[0] === g.entry[1], 'only the part between the window\'s byte and the entry\'s start is read, in the window\'s own slot, and it is never put as the entry: an ask without the mark counts as before', { part: g.part, entry: g.entry });
  ok(g.map && g.status, 'its map, asked alone or with its status, places the same turns');
  ok(g.beside && g.other && g.bmap && same(g.readers, ['live-1', 'null']), 'beside the live conversation, loaded from the file\'s first line: the window\'s pages and map are its own, an ask without the mark is the live list\'s, and the status told with a page is the live one\'s, by its own reader', { beside: g.beside, other: g.other, map: g.bmap, readers: g.readers });
  const twice = await red('lead-cut-twice', { 'src/session-store.js': [["    if (this._ownList) { this._residentStart = { ...this._ownList.start }; this._listEnd = listEndOf(this._takenEntry); return; }   // E8 unit 11: its byte is the place after this cut already\n", '']] }, sizes);
  ok(!twice.threw && twice.first === 'resident-moved', 'RED (the leading message cut a second time): the list comes out shorter than the window counted, and the window is refused its own', { first: Array.isArray(twice.first) ? twice.first.length : twice.first, threw: twice.threw });
  const put = await red('put-as-the-entry', { 'src/session-store.js': [['    this._takenEntry = entry;\n    try { this._ensureParsed(); } finally { this._takenEntry = null; }\n    if (this.notLoaded) return true;', '    this._takenEntry = entry; _jsonlCache.set(id, entry);\n    try { this._ensureParsed(); } finally { this._takenEntry = null; }\n    if (this.notLoaded) return true;']] }, sizes);
  ok(!put.threw && put.entry && put.entry[0] !== put.entry[1], 'RED (the window\'s part put as the store\'s entry): an ask without the mark counts another list after it', { entry: put.entry, threw: put.threw });
  const live = await red('the-live-list', { 'src/transcript-service.js': [["    if (typeof rs === 'string' && rs) return ownView(ref, rs, sid);\n", '']] }, sizes);
  ok(!live.threw && !live.whole && !live.beside, 'RED (as released: a page by position from whatever list stands): another list\'s cards', { whole: live.whole, beside: live.beside, threw: live.threw });
}
// two windows of one conversation, two sizes, one window id
const pair = async (H) => {
  const w = world(BIG), r = {};
  H.bound(w, true); const A = await H.attach(w), kA = lineAt(w, H.M.SS.viewStampOf(w.vid).stamp.byte);
  H.bound(w, false); const B = await H.attach(w), kB = lineAt(w, H.M.SS.viewStampOf(w.vid).stamp.byte);
  const tA = of(await listOf(w, kA)), tB = of(await listOf(w, kB)), a = A.residentMark, b = B.residentMark;
  Object.assign(r, { apart: kA !== kB && a !== b });
  const turns = [];
  for (const [rs, t, o] of [[a, tA, 0], [b, tB, 0], [a, tA, 60], [b, tB, 60]]) turns.push(same(faces((await H.page(w, rs, o, 40)).messages), t.slice(o, o + 40)));
  const [pa, pb] = await Promise.all([H.page(w, a, 5, 20), H.page(w, b, 5, 20)]);
  // the older lines are read from where each window's own list begins
  const ga = await H.get('g', w, { info: 1, sid: w.vid, rs: a }), gb = await H.get('g', w, { info: 1, sid: w.vid, rs: b });
  Object.assign(r, { turns, once: [same(faces(pa.messages), tA.slice(5, 25)), same(faces(pb.messages), tB.slice(5, 25))], lines: [ga.gap && ga.gap.tailStartLine, gb.gap && gb.gap.tailStartLine], wantLines: [kA, null] });
  A.shut(); B.shut();
  return r;
};
{
  const g = await pair(HUB);
  ok(g.apart && g.turns.every(Boolean) && g.once.every(Boolean), 'two windows of one conversation, opened at two sizes: paging in turn, and both at once, each is answered from its own list', g);
  ok(same([g.lines[0], g.lines[1] ?? null], g.wantLines), `the older lines end where each window\'s own list begins (the first at line ${g.lines[0]}, the second has none)`, g);
  const one = await red('one-list-an-id', { 'src/session-store.js': [['const _listKey = (conv, mark) => `${conv}\\n${mark}`;', 'const _listKey = (conv, mark) => `${conv}\\n`;']] }, pair);
  ok(!one.threw && !(one.turns.every(Boolean) && one.once.every(Boolean)), 'RED (one list a conversation): one of the two windows is not answered from its own', one);
  const flight = await red('a-flight-without-the-mark', { 'src/transcript-service.js': [['const key = `own:${r.sessionId}\\n${rs}\\n${sid}`;', 'const key = `own:${r.sessionId}`;']] }, pair);
  ok(!flight.threw && !flight.once.every(Boolean), 'RED (a flight that does not name the list): of two asks at once one takes the other\'s cards', flight);
}

console.log('§2 the hub\'s own cards stand where they were laid');
const cards = async (H) => {
  sources(H.M.N); X.told = [card(1, 11)]; X.owedNow = null; X.helped = null; X.small = false;
  const w = world(SHORT), F = await H.attach(w), rs = F.residentMark, T = of(await listOf(w, 0, { cards: X.told })), r = { rs, n: T.length, kinds: [T.filter((x) => / browser-session$/.test(x)).length, T.filter((x) => / artifact$/.test(x)).length], tail: same(faces(F.messages), T.slice(-F.messages.length)), total: F.totalCount };
  r.first = same(await H.all(w, rs), T);
  X.told = []; r.letGo = same(await H.all(w, rs), T);
  X.told = [card(1, 11), card(2, 5), card(3, 33)];
  const later = await H.all(w, rs);
  Object.assign(r, { later: same(later.slice(0, T.length), T), behind: later.length - T.length });
  // the file grows: a new deliverable, a record that says an earlier time, one more card of the hub's with it
  grow(w, [typed('and now the second page', 70), wrote('msg_w2', 'w-2', path.join(CWD, 'second.html'), 71), answered('w-2', 72), wrote('msg_w1b', 'w-1b', path.join(CWD, 'plan.html'), 73), answered('w-1b', 74), said('msg_early', 'an answer of an earlier time', 9)]);
  X.told = [...X.told, card(4, 71)];
  const grown = await H.all(w, rs), last = typed('a line written in two pieces', 80), text = J(last);
  Object.assign(r, { made: grown.filter((x) => / artifact$/.test(x)).length, grown: same(grown.slice(0, later.length), later), more: grown.length - later.length, again: same(await H.all(w, rs), grown) });
  // (a message of the person's: an answer right behind an answer would be written into the card before it)
  fs.appendFileSync(w.fp, text.slice(0, 60)); r.half = await H.all(w, rs); fs.appendFileSync(w.fp, `${text.slice(60)}\n`); const full = await H.all(w, rs), apart = Array.isArray(full) ? grown.findIndex((x, i) => x !== full[i]) : null;
  r.half = same(r.half, grown); r.full = apart === -1 && full.length === grown.length + 1; r.fullAs = apart === null ? full : { more: full.length - grown.length, apart, was: grown[apart], is: full[apart], end: full.slice(-3) };
  F.shut(); X.told = [];
  return r;
};
{
  const g = await cards(HUB);
  ok(g.total === g.n && g.tail && g.first && same(g.kinds, [1, 1]), 'premise: a window laid a browser card among the records and a deliverable\'s behind its own', g);
  ok(g.letGo && g.later && g.behind === 2, 'the store of the browser\'s cards let one go: it stands; two told later, of an earlier time: they stand behind the last place that was counted', g);
  ok(g.grown && g.more > 5 && g.again && g.made === 2, 'the file grows by a deliverable, by the first one written again and by a record of an earlier time: no place that was counted moves, and each file has one card', g);
  ok(g.half && g.full, 'a last line still being written is no record yet; written to its end it is one more at the end', { half: g.half, full: g.full, as: g.fullAs });
  const anew = await red('derived-anew', { 'src/view-list.js': [['const draft = (L) => ({ n: L.n, laid: L.laid.map((x) => ({ ...x })), state: L.state ? structuredClone(L.state) : null,', 'const draft = (L) => ({ n: 0, laid: [], state: null,']] }, cards);
  ok(!anew.threw && !anew.letGo && !anew.later, 'RED (every card laid anew at a page, by its time): the places above it move', { letGo: anew.letGo, later: anew.later, threw: anew.threw });
}
// a deliverable of a helper whose file was read too late for the attach
const helper = async (H) => {
  sources(H.M.N); X.told = []; X.helped = null; X.small = false;
  const w = world(SHORT), end = w.recs[20], F = await H.attach(w), rs = F.residentMark, T = await H.all(w, rs);
  X.helped = { [end.uuid]: [{ path: path.join(CWD, 'by-the-helper.html'), op: 'write', bytes: 5, id: 'h-1' }] };
  const now = await H.all(w, rs), fresh = await H.attach(w), its = await H.all(w, fresh.residentMark);
  X.helped = null; F.shut(); fresh.shut();
  return { same: same(now, T), n: T.length, fresh: its.length, marks: rs !== fresh.residentMark };
};
{
  const g = await helper(HUB);
  ok(g.same && g.fresh === g.n + 1 && g.marks, 'a helper\'s file read after the attach: the window keeps its places, a window opened now shows the card and has a mark of its own', g);
}
// …and two windows of one list, the later one drawn of a file that had grown: what it counted is counted, for both
const later = async (H) => {
  sources(H.M.N); X.told = []; X.helped = null; X.small = false;
  const w = world(SHORT), A = await H.attach(w), nA = A.totalCount; grow(w, talk(6, 'since', 80));
  const B = await H.attach(w), T = of(await listOf(w, 0)), r = { one: A.residentMark === B.residentMark, premise: B.totalCount === T.length && T.length === nA + 12 };
  X.helped = { [w.recs[SHORT.length + 2].uuid]: [{ path: path.join(CWD, 'by-the-late.html'), op: 'write', bytes: 5, id: 'h-2' }] };
  const l = await H.all(w, B.residentMark); X.helped = null;
  Object.assign(r, { b: same(l, T), n: [T.length, Array.isArray(l) ? l.length : l], a: same(await H.all(w, A.residentMark), T) });
  A.shut(); B.shut();
  return r;
};
{
  const g = await later(HUB);
  ok(g.one && g.premise && g.b && g.a, 'a window drawn after the file grew shares the list of the one before it: a helper\'s file read since lays no card inside what the later one had counted', g);
  const behind = await red('one-list-left-behind', { 'src/session-store.js': [['kept = VL.goneOn(had.list, list);', 'kept = had.list;']] }, later);
  ok(!behind.threw && behind.one && !behind.b, 'RED (the shared list left at the earlier window\'s end): the card is laid inside the later window\'s part, and its places behind it are one off', behind);
}
// a helper that starts before the window's last answer and ends behind it: its start is known at its end (the hook of src/server/artifact-registry.js: a run by its id, `runs`)
const runs = async (H) => {
  sources(H.M.N); X.told = []; X.helped = null; X.small = false;
  const page = { path: path.join(CWD, 'by-the-run.html'), op: 'write', bytes: 5, id: 'run-1' };
  H.M.N.setArtifactHelperSource((who, rec, state, got) => (got && got.get(rec)) || [], async (who, recs, { runs: known }) => { const got = new Map(); for (const x of recs) { if (x.starts) known.set(x.starts, page); if (x.ends && known.has(x.ends)) got.set(x, [known.get(x.ends)]); } return got; });
  const w = world([...SHORT, { ...typed('a helper is started', 70), starts: 'r-1' }]), F = await H.attach(w), rs = F.residentMark, T = await H.all(w, rs), made = (l) => l.filter((x) => / artifact$/.test(x)).length;
  grow(w, [typed('meanwhile', 80), { ...typed('the helper has ended', 90), ends: 'r-1' }, typed('and on', 91)]);
  const now = await H.all(w, rs), fresh = await H.attach(w), its = await H.all(w, fresh.residentMark);
  F.shut(); fresh.shut(); sources(H.M.N);
  return { prefix: same(now.slice(0, T.length), T), before: made(T), now: made(now), fresh: made(its), n: [T.length, now.length, its.length] };
};
{
  const g = await runs(HUB);
  ok(g.prefix && g.before === 1 && g.now === 2 && g.fresh === 2 && g.n[1] === g.n[0] + 4 && g.n[2] === g.n[1], 'a helper started before the window\'s last answer and ended behind it: its deliverable stands in the window as in one opened now', g);
  const lost1 = await red('runs-forgotten', { 'src/normalizers.js': [[' if (read) hstate.runs = runs;', '']] }, runs);
  ok(!lost1.threw && lost1.now === 1 && lost1.fresh === 2, 'RED (the helpers started before are not kept with the list): the deliverable never comes in that window', lost1);
}
// a message never delivered: the reader puts it among the records
/** `once` = the file's records less those written a second time; the first message was never delivered, said at the second `k` */
const lost = async (H, recs = SHORT, { once = recs, k = 12 } = {}) => {
  sources(H.M.N); X.told = []; X.small = false;
  const w = world(recs), file = path.join(BUF, HANDED.DIRNAME, `${w.conv}.json`), hand = (frames) => { fs.writeFileSync(file, J({ frames })); return HANDED.warm([w.conv], { dir: BUF }); };
  const frame = (id, k) => ({ msgId: id, state: 'undelivered', at: T0 + k * 1000 + 500, copy: J({ type: 'user', message: { role: 'user', content: `never delivered: ${id}` }, msgId: id, cliUuid: uid(), _fromWebui: true, webui_copy: true, timestamp: new Date(T0 + k * 1000 + 500).toISOString() }) });
  await hand([frame('lost-1', k)]);
  const F = await H.attach(w), rs = F.residentMark, T = await H.all(w, rs), plain = of(await listOf(w, 0, { recs: once }));
  await hand([]); const gone = await H.all(w, rs);
  await hand([frame('lost-1', k), frame('lost-2', 5)]); const two = await H.all(w, rs), fresh = await H.attach(w), its = await H.all(w, fresh.residentMark);
  fs.rmSync(file, { force: true }); await HANDED.warm([w.conv], { dir: BUF }); F.shut(); fresh.shut();
  return { n: T.length, plain: plain.length, total: F.totalCount, gone: same(gone, T), two: same(two, T), fresh: its.length, drawn: same(faces(F.messages), T.slice(-F.messages.length)) };
};
{
  const g = await lost(HUB);
  ok(g.n === g.plain + 1 && g.total === g.n && g.gone && g.two && g.fresh === g.n + 1, 'a message never delivered stands where the attach drew it, whether its record is gone since or another came; a window opened now shows both', g);
  const none = await red('undelivered-not-kept', { 'src/session-store.js': [['this._all = VL.withRecs(this._all, this._ownList.recs, other);', 'this._all = VL.withRecs(this._all, [], other);']] }, lost);
  ok(!none.threw && !(none.gone && none.two && none.n === none.total), 'RED (the undelivered message not kept with the list): the list comes out one record short of what the window counted, and is refused', none);
  // A FILE THAT HOLDS A STRETCH TWICE (src/read-once.js): the list goes without its second places, and the place such a message is kept at is one in that list, not one among the file's records
  const LATE = talk(6, 'late', 62), twice = [...SHORT, ...SHORT.slice(0, 12).map((r) => JSON.parse(J(r))), ...LATE], x = { once: [...SHORT, ...LATE], k: 68 }, t = await lost(HUB, twice, x);
  ok(t.n === t.plain + 1 && t.total === t.n && t.drawn && t.gone && t.two && t.fresh === t.n + 1, 'a stretch of the file written a second time, and such a message behind it: every position is the card the window drew', t);
  const all = await red('kept-by-the-file', { 'src/view-list.js': [['    if (!(other && other.has(r))) { for (; k < recs.length && recs[k].j === n; n++) out.push(recs[k++].rec); n++; }\n', '    for (; k < recs.length && recs[k].j === n; n++) out.push(recs[k++].rec); n++;\n']] }, (H) => lost(H, twice, x));
  ok(!all.threw && !all.drawn, 'RED (its place counted among all the file\'s records): it stands higher than the window drew it', all);
}
/** A LIST THAT BEGINS WITH AN ANSWER whose call was cut off with the part above it, a card of the hub's laid in it; then the program writes a stretch again: `back` = from that very call on, or from
 *  one inside the list. A message never delivered may stand at the list's end (`undelivered`) */
const cutOff = (back, undelivered = false) => async (H) => {
  sources(H.M.N); X.told = []; X.owedNow = null; X.helped = null;
  const PIECE = 'a line of what the tool was asked. '.repeat(1200), ask = (i) => ({ ...wrote(`msg_ask_${i}`, `ask-${i}`, 'x', 2 * i), message: { id: `msg_ask_${i}`, role: 'assistant', model: 'claude-x', content: [{ type: 'tool_use', id: `ask-${i}`, name: 'Bash', input: { command: PIECE } }] } });
  const w = world(Array.from({ length: 170 }, (_, i) => [ask(i), answered(`ask-${i}`, 2 * i + 1)]).flat()), file = path.join(BUF, HANDED.DIRNAME, `${w.conv}.json`);
  if (undelivered) { fs.writeFileSync(file, J({ frames: [{ msgId: 'lost-9', state: 'undelivered', at: T0 + 400000, copy: J({ type: 'user', message: { role: 'user', content: 'never delivered' }, msgId: 'lost-9', cliUuid: uid(), _fromWebui: true, webui_copy: true, timestamp: new Date(T0 + 400000).toISOString() }) }] })); await HANDED.warm([w.conv], { dir: BUF }); }
  X.told = [card(1, 301)]; H.bound(w, true);   // behind an answer, before the next call: one record lower it stands behind that call
  const F = await H.attach(w), rs = F.residentMark, k = lineAt(w, H.M.SS.viewStampOf(w.vid).stamp.byte), first = w.recs[k], T = await H.all(w, rs), at = back ? k - 1 : k + 9;
  grow(w, [...w.recs.slice(at, at + 6).map((r) => JSON.parse(J(r))), ...talk(4, 'since', 500)]);
  const then = await H.all(w, rs), next = await H.all(w, rs), anew = await H.attach(w), its = await H.all(w, anew.residentMark);
  F.shut(); anew.shut(); X.told = []; X.small = false; if (undelivered) { fs.rmSync(file, { force: true }); await HANDED.warm([w.conv], { dir: BUF }); }
  return { premise: k > 1 && first.type === 'user' && first.message.content[0].tool_use_id === w.recs[k - 1].message.content[0].id && T.filter((x) => / browser-session$/.test(x)).length === 1 && T.length === F.totalCount,
    stands: Array.isArray(then) ? same(then.slice(0, T.length), T) : then, next: Array.isArray(next) ? same(next, then) : next, more: Array.isArray(then) ? then.length - T.length : null, anew: Array.isArray(its) && its.length === anew.totalCount && anew.residentMark !== rs };
};
{
  const g = await cutOff(true)(HUB), u = await cutOff(true, true)(HUB), inside = await cutOff(false)(HUB);
  ok(g.premise && g.stands === 'resident-moved' && g.next === 'resident-moved' && g.anew, 'a stretch written again reaches back over the call the list was cut behind: its answer, the list\'s first record, is read at its second place, every number behind it is another record\'s; refused by name, and a window drawn anew counts the file as it is now', g);
  ok(u.premise && u.stands === 'resident-moved' && u.anew, 'the same with a message never delivered at the list\'s end, which is put back at its number: the last record of the file tells it', u);
  ok(inside.premise && inside.stands === true && inside.next === true && inside.more === 8, 'a stretch written again of what the list holds from its first record on: no place moves, and the same mark goes on', inside);
  const deaf = await red('its-last-record-not-asked', { 'src/session-store.js': [['    if (tip && !(records[tip.i] && records[tip.i].uuid === tip.id)) return false;\n', '']] }, cutOff(true));
  ok(!deaf.threw && deaf.premise && deaf.stands === false, 'RED (the last counted record not asked for): the page is answered, and the hub\'s card stands one record lower than the window drew it', deaf);
}
// the browser's record is read late: the open window is sent its cards as they come
const owed = async (H) => {
  sources(H.M.N); X.told = []; X.small = false;
  let come = null; X.owedNow = new Promise((r) => { come = r; });
  const w = world(SHORT), F = await H.attach(w), rs = F.residentMark, T = of(await listOf(w, 0)), r = { drawn: F.totalCount === T.length, before: same(await H.all(w, rs), T) };
  X.told = [card(1, 11), card(2, 25)]; const mid = same(await H.all(w, rs), T);
  X.owedNow = null; come();
  const ops = () => F.frames.filter((f) => f.type === 'msg' && f.op === 'create');
  for (const t = performance.now(); ops().length < 2 && performance.now() - t < 5000;) await new Promise((z) => setTimeout(z, 2));
  await new Promise((z) => setImmediate(z));
  Object.assign(r, { mid, ops: ops().length, after: same(await H.all(w, rs), of(await listOf(w, 0, { cards: X.told }))) });
  F.shut(); X.told = [];
  return r;
};
/** …and one that belongs at the end, after the window's own page went on past it */
const past = async (H) => {
  sources(H.M.N); X.told = []; X.small = false;
  let come = null; X.owedNow = new Promise((r) => { come = r; });
  const w = world(SHORT), F = await H.attach(w), rs = F.residentMark;
  grow(w, talk(3, 'since', 80)); const on = Array.isArray(await H.all(w, rs));
  X.told = [card(1, 75)]; X.owedNow = null; come();
  for (const t = performance.now(); !F.frames.some((f) => f.type === 'msg') && performance.now() - t < 5000;) await new Promise((z) => setTimeout(z, 2));
  await new Promise((z) => setImmediate(z));
  const r = { on, sent: F.frames.filter((f) => f.type === 'msg').length, then: await H.all(w, rs) };
  F.shut(); X.told = [];
  return r;
};
{
  const g = await owed(HUB), p = await past(HUB);
  ok(g.drawn && g.before && g.mid && g.ops === 2 && g.after, 'a window drawn before the browser\'s record was read counts without its cards until they are sent to it, and with them, each at its place, from that step on', g);
  ok(p.on && p.sent === 1 && p.then === 'resident-moved', 'a card sent to the end of a window whose list went on since: its place can be told no more, and the next ask is refused by name', p);
  const deaf = await red('late-cards-not-told', { 'src/ws-handler.js': [['viewMark ? intoList(backendSessionId, viewMark, drawn.out.n) : null, viewMark);', 'null);']] }, owed);
  ok(!deaf.threw && deaf.ops === 2 && !deaf.after, 'RED (the list not told of the cards its window was sent): its places are short of them', deaf);
}

/** two windows that wait for those cards; the file grew between them, and one card's time lies between their two ends. `page`: both of one page, one socket and one window id */
const waiting = (page) => async (H) => {
  sources(H.M.N); X.told = []; X.small = false;
  let come = null; X.owedNow = new Promise((r) => { come = r; });
  const w = world(SHORT), A = await H.attach(w); grow(w, talk(4, 'since', 80));
  const B = await H.attach(w, {}, page ? A : null), sent = (x) => x.frames.filter((f) => f.type === 'msg' && f.op === 'create').length;
  X.told = [card(1, 11), card(2, 82)]; X.owedNow = null; come();
  for (const t = performance.now(); (sent(B) < 2 || sent(A) < 2) && performance.now() - t < 5000;) await new Promise((z) => setTimeout(z, 2));
  await new Promise((z) => setImmediate(z));
  const a = await H.all(w, A.residentMark), tA = of(await listOf(w, 0, { recs: SHORT, cards: X.told })), r = { apart: A.residentMark !== B.residentMark, sent: [sent(A), sent(B)], b: same(await H.all(w, B.residentMark), of(await listOf(w, 0, { cards: X.told }))), a: Array.isArray(a) ? same(a.slice(0, tA.length), tA) && a.length === tA.length + 8 : a };
  A.shut(); B.shut(); X.told = [];
  return r;
};
{
  const two = await waiting(false)(HUB), one = await waiting(true)(HUB);
  ok(two.apart && same(two.sent, [2, 2]) && two.b && two.a === true, 'two windows wait for the browser\'s cards, the file grew between them: two marks, and a card timed between their ends stands at each window\'s own place for it', two);
  ok(one.apart && one.b && one.a === 'resident-moved', 'two of one page under one window id: the cards of the newer ask reach both, so the older one\'s list is let go, and the newer counts with them', one);
  const joined = await red('one-list-for-two-ends', { 'src/view-list.js': [[' || (!!made.owed && kept.n !== made.n)) return false;', ') return false;']] }, waiting(false));
  ok(!joined.threw && !joined.apart && !joined.b, 'RED (one list for two windows that wait at two ends): the later window\'s places are the first one\'s', joined);
  const older = await red('the-older-list-kept', { 'src/ws-handler.js': [['  if (was && was.placed && was.mark !== mark) was.placed(null);\n', '']] }, waiting(true));
  ok(!older.threw && older.a !== 'resident-moved', 'RED (the older window\'s list kept): it is answered without the cards that window was sent', older);
}

/** a window closed while the browser's record is still read: what waits for it holds nothing of the answer that drew the window (主开发 r15360) → is its reader let go */
const closedEarly = async (H) => {
  const v8 = require('node:v8'), vm = require('node:vm'); v8.setFlagsFromString('--expose-gc'); const gc = vm.runInNewContext('gc');
  sources(H.M.N); X.told = []; X.small = false;
  let come = null; X.owedNow = new Promise((r) => { come = r; });
  const w = world(SHORT); H.seen.length = 0;
  const waits = await (async () => { const F = await H.attach(w), n = F.totalCount; F.shut(); return n > 0; })();
  for (let i = 0; i < 4; i++) { for (let k = 0; k < 5; k++) await new Promise((z) => setImmediate(z)); gc(); }
  const r = { waits, readers: H.seen.length, held: H.seen.filter((x) => x.deref() !== undefined).length };
  X.owedNow = null; come(); await new Promise((z) => setTimeout(z, 5));
  return r;
};
{
  const g = await closedEarly(HUB);
  ok(g.waits && g.readers > 0 && g.held === 0, 'a window closed while its cards are still awaited lets its reader and its history go at once', g);
  const holds = await red('the-answer-held', { 'src/ws-handler.js': [['viewMark ? intoList(backendSessionId, viewMark, drawn.out.n) : null, viewMark);', "viewMark ? (cards) => require('./transcript-service').lateInList(backendSessionId, viewMark, cards, drawn.out.n) : null, viewMark);"]] }, closedEarly);
  ok(!holds.threw && holds.held > 0, 'RED (told by a function made in the answer itself): the reader stays for as long as the disk does not answer', holds);
}

console.log('§3 the mark names the list');
const marks = async (H) => {
  sources(H.M.N); X.told = []; X.owedNow = null; X.small = false;
  const w = world(SHORT), A = await H.attach(w), tA = await H.all(w, A.residentMark);
  const again = await H.attach(w);
  X.told = [card(1, 11)]; const B = await H.attach(w), tB = await H.all(w, B.residentMark);
  X.told = []; const first = await H.all(w, A.residentMark);
  // a page of the first grew its list by a deliverable; its reload laid the same as the attach did (nothing new), a third window lays the deliverable itself
  const R = await H.attach(w);
  grow(w, [wrote('msg_w3', 'w-3', path.join(CWD, 'third.html'), 80), answered('w-3', 81)]);
  const gA = await H.all(w, A.residentMark), gR = await H.all(w, R.residentMark), C = await H.attach(w), gC = await H.all(w, C.residentMark);
  for (const x of [A, again, B, R, C]) x.shut();
  return { again: again.residentMark === A.residentMark, apart: B.residentMark !== A.residentMark, b: tB.length - tA.length, first: same(first, tA), reload: R.residentMark === A.residentMark, grown: same(gA, gR) && gA.length > tA.length, third: C.residentMark !== A.residentMark && gC.length === C.totalCount };
};
{
  const g = await marks(HUB);
  ok(g.again && g.reload && g.grown, 'a reload that laid what the attach had laid gets the mark it had, and the list as it has grown since', g);
  ok(g.apart && g.b === 1 && g.first && g.third, 'two windows of one start, laid different cards: two marks, each with its own places', g);
  const place = await red('the-place-alone', { 'src/view-list.js': [['s.byte, s.runCut || null, L.head.head, L.id, false, L.recs.map(({ j, rec }) => [j, hash(JSON.stringify(rec))]), L.laid.map(({ j, key }) => [j, key]), !!L.owed, !!L.hide, salt]', 's.byte]']] }, marks);
  ok(!place.threw && !place.apart, 'RED (the mark of the place alone): two lists under one mark', place);
}

// a rewind's row at the file's end: its notice is drawn there. The CLI may take the row back with its next one (its heal), and a window opened since draws no notice
const rewound = async (H) => {
  sources(H.M.N); X.told = []; X.owedNow = null; X.small = false;
  const recs = talk(20, 'row', 0), row = { type: 'last-prompt', lastPrompt: 'row question 14', explicit: true, sessionId: 'x', leafUuid: recs[27].uuid, rewound: true, cutUuid: recs[28].uuid }, heal = { type: 'last-prompt', explicit: true, sessionId: 'x', leafUuid: recs[39].uuid };
  const w = world(recs), O = await H.attach(w), tO = await H.all(w, O.residentMark);   // before the row
  grow(w, [row]); const A = await H.attach(w), tA = await H.all(w, A.residentMark);    // while it stands last
  grow(w, [heal, ...talk(6, 'after', 60)]); const B = await H.attach(w), tB = await H.all(w, B.residentMark), a = await H.all(w, A.residentMark);
  for (const x of [O, A, B]) x.shut();
  return { apart: [A.residentMark !== O.residentMark, A.residentMark !== B.residentMark], notice: tA.length - tO.length, a: Array.isArray(a) && same(a.slice(0, tA.length), tA) && a.length === tA.length + 12, b: same(tB, of(await listOf(w, 0))) && tB.length === tO.length + 12 };
};
{
  const g = await rewound(HUB);
  ok(same(g.apart, [true, true]) && g.notice === 1 && g.a && g.b, 'a window drawn while a rewind\'s row stood last keeps its notice, in a list of its own; one drawn before it and one drawn after the CLI took it back have none', g);
  const ends = await red('its-ends-not-compared', { 'src/view-list.js': [[' || !same(ends)', '']] }, rewound);
  ok(!ends.threw && same(ends.apart, [false, false]) && !ends.b, 'RED (the ends the two lists had are not compared): a window drawn after the row was taken back is handed the list with its notice', ends);
}

console.log('§4 refused by name');
const refusals = async (H) => {
  sources(H.M.N); X.told = []; X.owedNow = null; X.small = false;
  const out = {}, open = async (recs = SHORT) => { const w = world(recs), F = await H.attach(w); return { w, F, rs: F.residentMark }; };
  { const { w, rs } = await open(); fs.writeFileSync(w.fp, SHORT.slice(0, 10).map(J).join('\n') + '\n'); H.M.SS.jsonlCacheClear(); out.shorter = await H.all(w, rs); }
  { const { w, rs } = await open(); const other = `${w.fp}.new`; fs.writeFileSync(other, [...SHORT, ...talk(5, 'other', 90)].map(J).join('\n') + '\n'); fs.renameSync(other, w.fp); H.M.SS.jsonlCacheClear(); out.another = await H.all(w, rs); }
  { const { w, rs } = await open(); fs.writeFileSync(w.fp, [...talk(40, 'rewritten', 0)].map(J).join('\n') + '\n'); H.M.SS.jsonlCacheClear(); out.rewritten = await H.all(w, rs); }
  { const { w, rs } = await open(); fs.writeFileSync(w.fp, SHORT.map((r) => J(r).replaceAll('question', 'sentence')).join('\n') + '\n'); H.M.SS.jsonlCacheClear(); out.reworded = await H.all(w, rs); }   // as many bytes, each record under its own id: neither its size nor the last counted one tells it
  { const { w, rs } = await open(); fs.rmSync(w.fp); H.M.SS.jsonlCacheClear(); out.gone = await H.all(w, rs); }
  { const { w, rs } = await open(), was = H.M.VL.PART_MAX; H.M.VL.PART_MAX = fs.statSync(w.fp).size; const at = await H.all(w, rs); grow(w, talk(1, 'one', 90)); const past = await H.all(w, rs); H.M.VL.PART_MAX = was; out.bound = [Array.isArray(at), past, await H.all(w, rs)]; }
  { const { w, rs } = await open(), was = MM.getSetting; MM.getSetting = (k) => (k === 'chat.hideEmptyHooks' ? false : was ? was(k) : undefined); const other = await H.all(w, rs); MM.getSetting = was; out.setting = [other, Array.isArray(await H.all(w, rs))]; }
  { const { w, rs } = await open(), v = await open(); out.words = []; for (const [mark, sid] of [[rs, `view-${sess()}`], [rs, ''], ['none', w.vid], [`${rs}0`, w.vid], [v.rs, w.vid], [`${rs.slice(0, 16)}.3.${rs.split('.')[2]}`, w.vid]]) { const r = await H.page(w, mark, 0, 5, { sid }); out.words.push(r.refused || `${(r.messages || []).length} cards`); }
    const map = await H.get('m', w, { turnmap: 1, rs: 'none', sid: w.vid }), idx = await H.get('m', w, { search: 'question', rs: 'none', sid: w.vid }); out.map = [map.refused, (map.turns || []).length, idx.refused, (idx.matches || []).length]; }
  return out;
};
{
  const g = await refusals(HUB);
  ok(['shorter', 'another', 'rewritten', 'reworded', 'gone'].every((k) => g[k] === 'resident-moved'), 'a shorter file, another file, other words under the same number (records of their own, or the same ones), no file: refused as moved', g);
  ok(same(g.bound, [true, 'resident-moved', 'resident-moved']), 'as far as the bound from the window\'s byte it is answered, one line past it refused, and from then on: a list once let go is not taken up again', g.bound);
  ok(same(g.setting, ['resident-moved', true]), 'the one setting that changes a count, changed since the attach: refused; as it was: answered', g.setting);
  ok(g.words.every((x) => x === 'resident-moved') && same(g.map, ['resident-moved', 0, 'resident-moved', 0]), 'another window\'s id or none, a word that is no mark, another conversation\'s, one with another place written in it: refused; the map and the plain search the same way', { words: g.words, map: g.map });
  const blind = await red('its-bytes-not-asked', { 'src/view-list.js': [[' && at.line === true && at.len === L.head.len && at.head === L.head.head && (!end || at.end === end.hash);', ';']] }, refusals);
  ok(!blind.threw && Array.isArray(blind.reworded) && blind.rewritten === 'resident-moved', 'RED (the bytes at its place not compared): a file written anew under the same number with other words is answered as the window\'s list; only where the records are others too does the last counted one tell it', { reworded: Array.isArray(blind.reworded) ? `${blind.reworded.length} cards` : blind.reworded, rewritten: blind.rewritten, threw: blind.threw });
}

// …the file rewritten in place under an open window (its number and its first bytes stay), and the window drawn anew of what it is now
const anew = async (H) => {
  sources(H.M.N); X.told = []; X.owedNow = null; X.small = false;
  const rewrite = (w, recs) => { fs.writeFileSync(w.fp, recs.map(J).join('\n') + '\n'); w.recs = recs.slice(); H.M.SS.jsonlCacheClear(); };
  const turn = async (w, A) => { const first = await H.all(w, A.residentMark), B = await H.attach(w), its = await H.all(w, B.residentMark), old = await H.all(w, A.residentMark), law = of(await listOf(w, 0)); A.shut(); B.shut(); return [first === 'resident-moved', B.residentMark !== A.residentMark, same(its, law), old === 'resident-moved']; };
  const open = async (recs = SHORT) => { const w = world(recs); return [w, await H.attach(w)]; }, less = (w) => [...w.recs.slice(0, 50), ...w.recs.slice(51), ...talk(6, 'since', 90)], r = {};   // `less`: a line behind every card of the hub's taken out, so what the attaches lay is the same
  { const [w, A] = await open(); rewrite(w, SHORT.slice(0, 50)); r.shorter = await turn(w, A); }
  { const [w, A] = await open(); rewrite(w, less(w)); r.takenOut = await turn(w, A); }   // longer than it was, and more records
  { const [w, A] = await open(); rewrite(w, [...w.recs.slice(0, 52), typed('put in', 52), ...w.recs.slice(52, 56), ...w.recs.slice(57), ...talk(6, 'since', 90)]); r.swapped = await turn(w, A); }   // one taken out and one put in above it: as many records, the last of them where it stood
  { const [w, A] = await open(); rewrite(w, less(w)); const B = await H.attach(w), its = await H.all(w, B.residentMark), old = await H.all(w, A.residentMark); r.unasked = [B.residentMark !== A.residentMark, same(its, of(await listOf(w, 0))), old === 'resident-moved']; A.shut(); B.shut(); }   // nobody asked in between
  { const [w, A] = await open(talk(30, 'plain', 0)); rewrite(w, less(w)); r.bare = await turn(w, A); }   // a list of the file's records alone: found again by its mark, were it let go and no more
  { const [w, A] = await open(); grow(w, talk(10, 'paged', 90)); await H.all(w, A.residentMark); const at = SHORT.length + 4; rewrite(w, [...w.recs.slice(0, at), ...w.recs.slice(at + 1), ...talk(6, 'since', 130)]); r.behind = await turn(w, A); }   // a line its attach had not, and a page since had
  return r;
};
{
  const g = await anew(HUB), all = (x) => Array.isArray(x) && x.every(Boolean);
  ok(all(g.shorter), 'a file cut shorter: refused; the window drawn anew has a mark of its own, and counts the file as it is now', g);
  ok(all(g.takenOut) && all(g.swapped) && all(g.behind) && all(g.bare), 'a line taken out of the part that was counted, by the attach or by a page since, the file longer than ever, also with another put in above it: refused, and drawn anew the same way', g);
  ok(all(g.unasked), '…and where a second window is drawn before anybody asked: a list of its own at once, and the first is refused', g.unasked);
  const again = await red('let-go-and-forgotten', { 'src/session-store.js': [['_viewStamps.set(key, { ...row, list: GONE }); };', '_viewStamps.delete(key); };']] }, anew);
  ok(!again.threw && again.bare[0] && !again.bare[1] && !again.bare[3], 'RED (a list refused is let go and nothing says so): the window drawn anew gets the mark of the one refused, and that one is answered from its list', again);
  const taken = await red('one-list-unasked', { 'src/session-store.js': [['VL.oneList(had.list, list, !!still && still.list === had.list && still.end === had.list.end)', 'VL.oneList(had.list, list, true)']] }, anew);
  ok(!taken.threw && !taken.unasked[0] && !taken.unasked[2], 'RED (one list, the file not asked whether it is as the first counted it): the first window goes on in a list it did not draw', taken);
  const end = await red('its-end-not-asked', { 'src/view-list.js': [[' && (!end || at.end === end.hash);', ';']] }, anew);
  ok(!end.threw && !end.swapped[0] && end.takenOut[0] && end.shorter[0], 'RED (the bytes before its counted end not compared): with a line taken out and another put in above it, a position between the two is another card, and it is answered; a line taken out alone moves the last counted record, which tells it', end);
  const first = await red('the-end-of-its-attach', { 'src/transcript-service.js': [['VL.commit(list, { ...made, end: sm.listEnd(), total: mm.total });', 'VL.commit(list, made);']] }, anew);
  ok(!first.threw && first.takenOut[0] && !first.behind[0], 'RED (the end stays the attach\'s): a line a page since had counted is taken out, and it is answered', first);
}

console.log('§5 after a restart of the hub');
const restart = async (H) => {
  sources(H.M.N); X.told = []; X.owedNow = null; X.small = false;
  const plain = talk(30, 'plain', 0), forget = () => { for (let i = 0; i < 600; i++) H.M.SS.noteViewStamp(`view-other-${i}`, `other-${i}`, { ino: 1, dev: 1, byte: 0 }); }, r = {};
  { const w = world(plain), F = await H.attach(w), T = await H.all(w, F.residentMark); forget(); r.none = H.M.SS.viewListOf(w.conv, F.residentMark) === null; grow(w, talk(4, 'since', 70)); const L = await H.all(w, F.residentMark); r.kept = Array.isArray(L) && same(L.slice(0, T.length), T) && L.length === T.length + 8; r.noted = !!H.M.SS.viewListOf(w.conv, F.residentMark); }
  { H.M.SS.jsonlCacheClear(); const w = world(BIG); H.bound(w, true); const F = await H.attach(w), T = await H.all(w, F.residentMark); forget(); H.bound(w, false); r.deep = same(await H.all(w, F.residentMark), T) && T.length < BIG.length; X.small = false; }
  { const w = world(plain); X.told = [card(1, 11)]; const F = await H.attach(w); forget(); r.laid = await H.all(w, F.residentMark); X.told = []; forget(); r.laidGone = await H.all(w, F.residentMark); }
  { const w = world(plain), F = await H.attach(w); forget(); X.told = [card(1, 11)]; r.told = await H.all(w, F.residentMark); X.told = []; }
  { const w = world(plain), F = await H.attach(w); forget(); X.owedNow = new Promise(() => { }); r.owed = await H.all(w, F.residentMark); X.owedNow = null; }
  { const w = world([...plain, { type: 'last-prompt', sessionId: 'x', leafUuid: plain[20].uuid, rewound: true }]), F = await H.attach(w); forget(); r.row = await H.all(w, F.residentMark); }
  // THE LIMIT: a line taken out in place between two lives of the hub, behind what is compared at the list's first byte (4 KiB), the file longer than ever
  { const w = world(plain), F = await H.attach(w), T = await H.all(w, F.residentMark); forget(); r.out = plain.slice(0, 41).reduce((n, x) => n + sizeOf(x), 0); w.recs = [...plain.slice(0, 41), ...plain.slice(42), ...talk(6, 'since', 90)];   // an answer
    fs.writeFileSync(w.fp, w.recs.map(J).join('\n') + '\n'); H.M.SS.jsonlCacheClear();
    const L = await H.all(w, F.residentMark); r.limit = Array.isArray(L) ? [same(L.slice(0, 41), T.slice(0, 41)), same(L.slice(41, T.length - 1), T.slice(42)) && L.length === T.length + 11, same(L, of(await listOf(w, 0)))] : L; }
  return r;
};
/** …and the older lines of the first of two windows of one id, drawn at two sizes: until a page by its mark finds its list again, no window's place is said for its own */
const older = async (H) => {
  sources(H.M.N); X.told = []; X.owedNow = null;
  const w = world(BIG), info = async (rs) => { const g = await H.get('g', w, { info: 1, sid: w.vid, rs }); return g.gap ? g.gap.tailStartLine ?? null : null; }, r = {};
  H.bound(w, false); const A = await H.attach(w); H.bound(w, true); const B = await H.attach(w), kB = lineAt(w, H.M.SS.viewStampOf(w.vid).stamp.byte), kept = H.M.SS.viewStampOf(w.vid);
  H.bound(w, false); r.k = kB; r.before = [await info(A.residentMark), await info(B.residentMark)];   // the file whole again: a gap is told by the window's own place alone
  for (let i = 0; i < 600; i++) H.M.SS.noteViewStamp(`view-far-${i}`, `far-${i}`, { ino: 1, dev: 1, byte: 0 });
  H.M.SS.noteViewStamp(w.vid, w.conv, kept.stamp);   // the second one opened again: its id's newest
  r.stamp = (H.M.SS.viewStampOf(w.vid, w.conv, A.residentMark) || {}).stamp || null; r.newest = !!H.M.SS.viewStampOf(w.vid);
  await H.page(w, A.residentMark, 0, 5); r.found = (H.M.SS.viewStampOf(w.vid, w.conv, A.residentMark) || { stamp: {} }).stamp.byte;
  A.shut(); B.shut(); X.small = false;
  return r;
};
{
  const g = await restart(HUB);
  ok(g.none && g.kept && g.noted && g.deep, 'no list is kept any more: a window whose list holds only the file\'s records is found again by its mark, from the first byte or from a later one, the file grown or not', g);
  ok(['laid', 'laidGone', 'told', 'owed', 'row'].every((k) => g[k] === 'resident-moved'), 'one that was laid a card of the hub\'s, one that would be laid one now, one whose browser cards are not read yet, one with a rewind\'s row in it: refused as moved', g);
  ok(g.out > 4096 && same(g.limit, [true, true, true]), 'THE LIMIT, as it is: a line taken out while no list was kept, behind the first 4 KiB of the list, the file longer than ever: the window is answered from the file as it stands, one place off from there on', { from: g.out, limit: g.limit });
  const guess = await red('a-guess-after-a-restart', { 'src/transcript-service.js': [['    return ST.viewMarkOf(list) === rs ? list : null;', '    return list;']] }, restart);
  ok(!guess.threw && guess.laidGone !== 'resident-moved', 'RED (its mark not made again): a window that was laid a card is answered from a list without it', { laidGone: Array.isArray(guess.laidGone) ? `${guess.laidGone.length} cards` : guess.laidGone, threw: guess.threw });
}
{
  const g = await older(HUB);
  ok(same(g.before, [null, g.k]) && g.k > 0 && g.newest && g.stamp === null && g.found === 0, 'the older lines of a window whose mark is kept no more: no other window\'s place is said for it, and a page by the mark brings its own back', g);
  const other = await red('its-ids-newest', { 'src/session-store.js': [['(mark && conv ? _viewStamps.get(_listKey(conv, mark)) : viewId && _viewStamps.get(viewId)) || null;', '(mark && conv && _viewStamps.get(_listKey(conv, mark))) || (viewId && _viewStamps.get(viewId)) || null;']] }, older);   // stale-pins: kept — the red copy's own text
  ok(!other.threw && !!other.stamp && other.stamp.byte > 0, 'RED (its id\'s newest in its place): the second window\'s first line is taken for the first one\'s', { stamp: other.stamp, threw: other.threw });
}

console.log('§6 a list as long as its file, in slices');
/** BY COUNT AND BY NO CLOCK: every look at a clock says 30 ms more than the last, so a slice ends at its first look; the turns of the loop are counted beside it */
const MW = mod('src/message-window.js').MessageWindow.prototype, hurried = async (what, on, fn) => {
  const was = Object.getOwnPropertyDescriptor(what, on), from = what[on](); let k = 0;
  Object.defineProperty(what, on, { value: () => from + 30 * ++k, configurable: true, writable: true });
  try { return await fn(); } finally { if (was) Object.defineProperty(what, on, was); else delete what[on]; }
};
const slices = async (H) => {
  sources(H.M.N); X.told = []; X.owedNow = null;
  const w = world(BIG), C = H.M.SS._mergeCounts, r = { most: 0, indexed: 0, asked: [], live: [] }, was = {}, begin = () => lineAt(w, H.M.SS.viewStampOf(w.vid).stamp.byte);
  H.bound(w, true); const F = await H.attach(w), rs = F.residentMark; grow(w, MORE); for (const k = begin(); (w.recs.length - k) % 64 !== 10;) grow(w, [typed('and one more', 1200)]); H.bound(w, true);   // the store's entry begins behind the window's list: the two parts are joined in an array of this ask's own
  let n = C.posIndexed, into = r.asked, spin = true;
  const look = () => { const d = C.posIndexed - n; n += d; r.indexed += d; r.most = Math.max(r.most, d); if (spin) setImmediate(look); };
  for (const name of ['turnMap', 'turnMapSliced', 'search', 'searchSliced']) { was[name] = MW[name]; MW[name] = function (...a) { into.push(name); return was[name].apply(this, a); }; }
  was.convertHistoryAsync = MW.convertHistoryAsync; MW.convertHistoryAsync = function (...a) { r.between ??= C.posIndexed === n; return was.convertHistoryAsync.apply(this, a); };
  setImmediate(look);
  try {
    r.page = (await hurried(performance, 'now', () => H.page(w, rs, 0, 30))).total; spin = false;
    const map = await H.map(w, rs), found = await H.get('m', w, { search: 'answer 1', rs, sid: w.vid }), mm = await listOf(w, begin());
    into = []; r.map = same(map.turns, JSON.parse(J(mm.turnMap()))) && map.turns.length > 100; r.found = same(found.matches, JSON.parse(J(mm.search('answer 1')))) && found.matches.length > 5;
    LIVE.set('live-6', { _normalizer: mm, backend: 'claude', claudeSessionId: w.conv, backendSessionId: w.conv, cwd: CWD, clients: new Map(), buffer: '', _historyLoaded: true });
    into = r.live; await H.map(w, null); await H.get('m', w, { search: 'answer 1' });   // a loaded conversation goes on meanwhile: one moment's answer
  } finally { spin = false; LIVE.delete('live-6'); Object.assign(MW, was); F.shut(); X.small = false; }
  return r;
};
{
  const g = await slices(HUB);
  ok(g.indexed > 250 && g.indexed % 64 === 10 && g.most === 64 && g.page > 250, `the ${g.indexed} records of a list joined from two parts are indexed 64 in a turn of the loop at the most, where the clock says each look that it is time`, g);
  ok(g.between === true, 'the conversion begins in a turn of its own, behind the last of them', g);
  ok(g.map && g.found && same(g.asked, ['turnMapSliced', 'searchSliced']) && same(g.live, ['turnMap', 'search']), 'its map and a search in it are asked in slices, and say what they say in one go; a loaded conversation, which goes on meanwhile, answers of one moment', g);
  const once = await red('indexed-at-once', { 'src/session-store.js': [['    await posInSlices(entry.messages, stored);\n', '']] }, slices);
  ok(!once.threw && once.indexed === g.indexed && once.most === g.indexed, 'RED (its index made where it is read): every record in one turn', once);
  const behind = await red('in-the-same-turn', { 'src/transcript-service.js': [['      await new Promise((res) => setImmediate(res));   // the conversion begins in a turn of its own', '      // the conversion begins in a turn of its own']] }, slices);
  ok(!behind.threw && behind.between === false, 'RED (no turn before the conversion): it begins in the turn the records were read in', behind);
  const whole = await red('the-map-at-once', { 'src/transcript-service.js': [['await (readHere(v) ? mm.turnMapSliced() : mm.turnMap())', 'mm.turnMap()'], ['await (readHere(v) ? mm.searchSliced(q) : mm.search(q))', 'mm.search(q)']] }, slices);
  ok(!whole.threw && same(whole.asked, ['turnMap', 'search']), 'RED (the walks of a loaded conversation): its map and its search in one go', whole);
  // …and what a walk in slices is: a turn of the loop each 64 cards where every look says that it is time
  const mm = new MM('slices'); await mm.convertHistoryAsync(talk(400, 'walk', 0));
  const turns = async (P, name, ...a) => { let k = 0, spin = true; const tick = () => { k++; if (spin) setImmediate(tick); }; setImmediate(tick); try { return [await hurried(Date, 'now', () => P[name].call(mm, ...a)), k]; } finally { spin = false; } };
  const NOTURN = MUT.load('src/message-window.js', anchored(read('src/message-window.js'), 'if (Date.now() - t >= budgetMs) { await turn(); t = Date.now(); }', 'if (Date.now() - t >= budgetMs) t = Date.now();', 'a walk with no turn'), 'no-turn').MessageWindow.prototype;
  const [m1, t1] = await turns(MW, 'turnMapSliced'), [s1, u1] = await turns(MW, 'searchSliced', 'walk answer'), [m2, t2] = await turns(NOTURN, 'turnMapSliced'), want = Math.floor(mm.total / 64);
  ok(mm.total === 800 && same(m1, mm.turnMap()) && m1.length === 400 && same(s1, mm.search('walk answer')) && s1.length === 400 && t1 >= want && u1 >= want && same(await mm.searchSliced(''), []), `the map and the search of ${mm.total} cards give the loop back ${want} times`, [t1, u1]);
  ok(same(m2, m1) && t2 < 4, 'RED (a walk that waits before its first card alone): the same map, the loop given back that once', t2);
}
/** …and where the list is the store's own array, nothing cut at its head, whose file grew since its records were indexed: ONE INDEX IS HELD (by the census), the one there was, moved with the new lines */
const moved = async (H) => {
  sources(H.M.N); X.told = []; X.owedNow = null;
  const SS = H.M.SS, C = SS._mergeCounts, held = () => SS._jsonlPosCensus().keys, keysOf = (recs) => new Set(recs.flatMap((x) => [`u:${x.uuid}`, ...(x.message.id ? [`m:${x.message.id}`] : [])])).size;
  const w = world(BIG); H.bound(w, false); const none = held(), F = await H.attach(w), one = held() - none, r = { first: [one, keysOf(w.recs)] };
  grow(w, MORE); const was = { ...C };
  r.page = [(await H.page(w, F.residentMark, 0, 30)).total, of(await listOf(w, 0)).length]; r.held = [held() - none, keysOf(w.recs)];
  r.counts = ['posExtended', 'posBuilt', 'posIndexed'].map((k) => C[k] - was[k]);
  F.shut();
  return r;
};
{
  const g = await moved(HUB);
  ok(g.first[0] === g.first[1] && g.first[0] > 0 && g.page[0] === g.page[1], 'premise: the attach indexed the file\'s records, and the window\'s page counts the ones that came since', g);
  ok(g.held[0] === g.held[1] && same(g.counts, [1, 0, MORE.length]), `the file grew by ${MORE.length} records and a page was asked: the index moved, those alone read for it, and the store holds that one`, g);
  const second = await red('a-second-index', { 'src/session-store.js': [['  if (from && _jsonlPosMemo.has(from)) { jsonlPosOf(jsonl, null, from); entry._posFrom = null; return; }\n', '']] }, moved);
  ok(!second.threw && second.held[0] === second.held[1] + second.first[1] && same(second.counts, [0, 1, BIG.length + MORE.length]), 'RED (the index made anew whatever the store has): every record read again, and the store holds the one before it too', second);
}
report();
