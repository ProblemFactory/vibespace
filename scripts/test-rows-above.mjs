#!/usr/bin/env node
// THE ROWS OF WHAT STANDS ABOVE A LIST THAT BEGINS INSIDE ITS FILE (lane lg-vault-file; 主开发 r18345, r18380, row B-54e3) — in-process, over made-up claude transcripts: the product's own walk in the reader's worker, its hub's half
// (src/server/short-load.js), its routes, its window door (src/ws-handler.js). No server, no browser, no vendor call:
//   §1 THE WALK's ROWS (src/walk-rows.js) are those a cut of the whole list would leave of the same cards, whatever the file holds twice; reds: the walk's half, less by one rule each
//   §2 THEY CROSS IN PORTIONS, and are the same table on the other side
//   §3 THEY ARE LAID in front of the rows of what a floor let go, before it, meanwhile or behind it: no place a page was told moves, and a name is one card's
//   §4 A PRESS ABOVE THE LIST says, writes and strikes what it does over the whole list, and the older pages stand beside it
//   §5 WHILE THEY ARE ON THEIR WAY: an older message has its door, and a press on it waits for its row; a turn that goes on, a search that lands up there, a floor and a history laid anew meanwhile
//   §5b A COMPACTION (row B-16b9): those above it that it did not carry over say so, whether the list knows of it, the walk alone, or it comes while they are on their way
//   §5c A CHAT THAT IS CLEARED (row B-8656): its rows are of the conversation before, and those on their way are laid no more
//   §6 THE SEARCH INDEX is asked by the names of those that had words, a share at a time, up to the first it has not
//   §7 WHY NONE COME: each word of it
//   §8 THE DELIVERABLES that the records above the list alone know (src/walk-made.js; src/server/artifact-registry.js learnAbove): the rows, the cards and the pages' news, as after a load of the whole file
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { J, mod, CX, SS, N, AF, FL, HP, LIVE, MUT, CWD, NAMES, pool, changed, chat, typed, said, agent, stampOf, kindOf, when, uid, loaded, say, older, ask, upward, sigs, bytesTo, cut } from './lib/floor-hub.mjs';
import { hubOf, until } from './lib/attach-hub.mjs';
import { FILES, SHORTER, APART } from './lib/twice-written.mjs';
import { LOAD, WALK, HistoryRows, world, plain, later, headed, once, wholeRows, behind, answered, home, inPass, against, judged } from './lib/rows-above.mjs';

const require = createRequire(import.meta.url), { ok, report } = checker(), SHORT = 'src/server/short-load.js', ROWS = 'src/walk-rows.js', TABLE = 'src/history-rows.js', SOCKET = 'src/ws-handler.js';
const RQ = mod('src/server/rewind-requests.js'), SEARCH = mod('src/server/search-index.js'), HUMAN = { kind: 'human' };
const section = async (title, f) => { console.log(title); const t0 = Date.now(); try { await f(); } catch (e) { ok(false, `${title}: threw`, String((e && e.stack) || e).slice(0, 700)); } console.log(`    (${Date.now() - t0} ms)`); };

// ── the reader's worker, whose answer with a portion of rows waits from `hold` to `go`, or is another one (`answer`) ──
const door = { seen: [], hold: null, answer: null }, realCall = pool.call.bind(pool);
pool.call = async (op, payload, opts) => {
  if (op !== 'convert') return realCall(op, payload, opts);
  door.seen.push(payload.q);
  if (payload.q.kind === 'rows') { if (door.hold) await door.hold; if (door.answer) return door.answer(payload, opts); }
  return realCall(op, payload, opts);
};
/** a red copy of the short load, as its file: whoever requires that file has the same one */
const copy = (tag, edits) => MUT.write(SHORT, changed(SHORT, edits, tag), tag, { esm: false });

// ── a conversation of four hundred records whose list begins at its hundredth line ──
const RECS = chat(400), FROM = 100, AT = 150, SEEN = RECS[395].uuid, LATER = typed(when(460), 'and the lamp?'), ANSWER = said(when(461), 'msg_lamp', 'it hangs');
const count = (w) => ({ base: w.mm()._leftRows.base, n: w.mm()._leftRows.n });
/** a list a person can press on; the names and places its cards had before any of them left */
const able = (w) => {
  w.wrote = []; Object.assign(w.session, { mode: 'chat', pty: { write: (s) => { w.wrote.push(JSON.parse(s)); } } });
  w.was = new Map(); w.list().forEach((m, i) => { if (Number.isInteger(m.srcLine) && !w.was.has(m.srcLine)) w.was.set(m.srcLine, { id: m.id, at: w.mm().posOf(i) }); });
  return w;
};
const short = async (recs = RECS, from = FROM) => able(await loaded(recs, { from }));
const idAt = (w, line) => { const rows = w.mm()._leftRows, held = w.was.get(line); if (held) return held.id; for (let i = 0; i < (rows ? rows.n : 0); i++) if (rows.recordLine(i) === line) return rows.idOf(i); return 'none'; };
const dry = (w, line, more = {}) => RQ.requestRewind({ session: w.session, msgId: idAt(w, line), lastSeenUuid: SEEN, by: HUMAN, dryRun: true, ...more });

await section('§1 THE WALK\'s ROWS', async () => {
  const files = Object.entries({ ...FILES, ...SHORTER }).filter(([name]) => name !== APART), bad = []; let n = 0, more = 0;
  for (const [name, recs] of files) for (const behind of [100, 0]) {   // most of them left the walk's window by its end; or none did
    const x = await judged(...Object.values(headed(recs, behind)));
    if (x.word !== 'home' || x.d.bad.length || x.a.bare.length || !x.d.n) bad.push([name, behind, x.word, x.a.bare, ...x.d.bad.slice(0, 3)]);
    n += x.d.n; more += x.d.more;
  }
  ok(bad.length === 0 && n > 1500, `${files.length} files that hold records twice: a row of each card above the list, in its order, and every word of each is what a cut of the whole list would leave (${n} rows; ${more} know a line the whole list does not)`, bad.slice(0, 5));
  // other words under a name that stood already: each has its row, and the numbers behind that name count the copies too
  const apart = headed(FILES[APART]), p = await judged(apart.recs, apart.from), bare = (id) => String(id).replace(/\.\d+$/, '');
  ok(p.word === 'home' && p.d.bad.every(([, k, x, y]) => k === 'id' && bare(x) === bare(y)), 'a record that came back with other words: only the number behind its name may be another one', p.d.bad.slice(0, 5));
  // a rewind said later: in the list; by the file's last record, which the next one may take back; by one above the list
  const ON = chat(200), ROW = (cut, of = ON) => ({ type: 'last-prompt', lastPrompt: 'x', explicit: true, sessionId: 's', rewound: true, cutUuid: of[cut].uuid, leafUuid: of[cut - 1].uuid }), put = (i, r, of = ON) => [...of.slice(0, i), r, ...of.slice(i)];
  const scenes = { 'in the list': [put(150, ROW(45)), 100], 'the file\'s last record': [[...ON, ROW(45)], 100], 'above the list': [put(70, ROW(45)), 101], 'far above it': [put(20, ROW(15)), 101], 'long behind it': [put(350, ROW(45, RECS), RECS), 300] }, marks = {};
  for (const [name, [recs, from]] of Object.entries(scenes)) { const x = await judged(recs, from); marks[name] = [x.word, x.d.bad.slice(0, 3), plain(x.a.rows).filter((r) => r.rewound).length]; }
  ok(Object.values(marks).every(([word, d, struck]) => word === 'home' && !d.length && struck > 2), 'a rewind to a message up there, whoever said it: the same rows are taken back', marks);
  // the walk's half, less by one rule each
  const RED = (tag, ...edits) => (recs, from) => inPass(recs, from, MUT.load(ROWS, changed(ROWS, edits, tag), tag)), [S, sFrom] = Object.values(headed(FILES['a stretch copied whole']));
  const judge = async (make, recs, from) => { const a = await wholeRows(recs, from), d = against(a.rows, make(recs, from)); return d.bad.length; }, cases = [
    ['its own records alone', RED('goes-on', ['card.__ord < this.to && stage', 'stage'], ['m.__ord < this.to', 'true']), RECS, FROM],
    ['the order the cards were made in', RED('as-they-left', ['.sort((a, b) => ord(a) - ord(b))', '.reverse()']), RECS, FROM],
    ['the later record\'s mark', RED('no-marks', ['x < n ? ledger.markAt(of[x]) : null', 'null']), ...scenes['long behind it']],
    ['the last record\'s cut', RED('no-last', ["if (mm._pendingRowCut) table.over([]).cut(mm._pendingRowCut, { strike: 'rollback' });", '']), ...scenes['the file\'s last record']],
    ['the second place', RED('both-places', ['line !== null && later(line)', 'false']), S, sFrom],
    ['the cards it still holds', RED('those-that-left', ['mm.messages.filter((m) => m.__ord < this.to)', '[]']), ...Object.values(headed(FILES['three places'], 0))],
  ], said1 = [];
  for (const [name, make, recs, from] of cases) said1.push([name, await judge(inPass, recs, from), await judge(make, recs, from)]);
  ok(said1.every(([, good, red]) => good === 0 && red > 0), 'the same off the hub; RED, each alone: the records of the list itself, the order, a later mark, the cut of the file\'s last record, a second place, the cards that never left the walk\'s window', said1);
});

await section('§2 THEY CROSS IN PORTIONS', async () => {
  const { rows } = await wholeRows(...Object.values(headed([...FILES['rows with no id'], ...later(FILES['a compaction that keeps its last turns'], 60)]))), lead = rows.lead;
  const first = { id: `${lead}h:first`, role: 'user', content: [] };
  rows.strike(3, 'rollback'); rows.stage({ id: `${lead}h:odd`, role: 'user', uuid: 'no uuid of the program', batchOf: RECS[0].uuid, content: [{ type: 'text', text: 'two in one' }] }); rows.commit();
  const over = (most, make = (l) => new HistoryRows({ lead: l })) => { const t = make(lead); let asks = 0; t.stage(first); t.commit(); for (let from = 0; from < rows.n; asks++) { const p = structuredClone(rows.part(from, most)); if (p.of !== rows.n || !p.n) break; t.add(p); from += p.n; } return { t, asks }; };
  const own = (t) => J(plain(t).slice(1)), all = J(plain(rows)), got = [1, 7, 50, 1e6].map((most) => { const { t, asks } = over(most); return [asks === Math.ceil(rows.n / most), own(t) === all, t.struck === rows.struck, plain(rows).every((r) => t.findId(`${lead}${r.id}`) >= 0)]; });
  ok(rows.n > 60 && rows.side.size > 0 && rows.struck > 0 && J(got) === J(got.map(() => [true, true, true, true])), 'behind a row that stands there: one at a time, seven, fifty, all at once: the same rows, words, marks and names', { n: rows.n, side: rows.side.size, got });
  const RED = (tag, from, to) => { const T = MUT.load(TABLE, changed(TABLE, [[from, to]], tag), tag); return over(7, (l) => new T.HistoryRows({ lead: l })).t; };
  const reds = [RED('names-where-they-stood', 'this.idAt[i] += off;', 'this.idAt[i] += 0;'), RED('side-where-it-stood', 'this.side.set(at + off, words);', 'this.side.set(at, words);')].map((t) => { try { return own(t) === all; } catch { return false; } });
  ok(J(reds) === '[false,false]', 'RED: the names\' places, or those of the few words beside them, not moved with them', reds);
  const kept = over(1e6).t, every = plain(kept); kept.sift(0, (i) => i % 2 === 0);
  ok(kept.n > 30 && J(plain(kept)) === J(every.filter((_, i) => i % 2 === 0)) && kept.struck === plain(kept).filter((r) => r.rewound).length, 'and those alone that are to stay, stay', { n: kept.n, struck: kept.struck });
  // the file grows before the hub has them all: the walk goes on, and a card that leaves it now was put into the table at its close
  const goesOn = (W = WALK) => {
    const R = new W.WalkRows({ prefix: 'w', byte: bytesTo(RECS, 190) }), pass = HP.createPass({ backend: 'claude', prefix: 'w', threadId: 'c', rows: R }); let line = 0, at = 0;
    const feed = (n) => pass.feed(RECS.slice(line, line + n).map((r) => { const s = J(r), start = at; at += Buffer.byteLength(s) + 1; return { line: line++, start, rec: JSON.parse(s) }; }));
    feed(200); const above = pass.mm.messages.filter((m) => m.__ord < R.to).length; R.close(pass, () => false); const n = R.table.n, was = J(plain(R.table));
    try { while (line < RECS.length) feed(64); } catch (e) { return [above, n, String((e && e.name) || e)]; }
    return [above, n, J(plain(R.table)) === was && !pass.mm.messages.some((m) => m.__ord < R.to)];
  };
  const on = goesOn(), thrown = goesOn(MUT.load(ROWS, changed(ROWS, [['if (this.left && card.__ord < this.to', 'if (card.__ord < this.to']], 'closed-twice'), 'closed-twice'));   // stale-pins: kept — the red copy's own text
  ok(on[0] > 40 && on[1] > on[0] && on[2] === true && thrown[2] === 'TypeError', 'the file grows while they cross: the walk goes on to its end, and the table is what it was; RED (such a card written once more): the walk ends there', { on, thrown });
});

await section('§3 THEY ARE LAID', async () => {
  const a = await wholeRows(RECS, FROM), told = (w) => [...w.was].filter(([line]) => line < AT);
  const plainOf = (w) => J(plain(w.mm()._leftRows)), places = (w) => told(w).every(([, x]) => w.mm()._leftRows.idOf(w.mm()._leftRows.base + x.at) === x.id && w.mm()._leftRows.place(w.mm()._leftRows.findId(x.id)) === x.at);
  const none = await short(), w0 = await home(none);
  ok(w0 === 'home' && J(count(none)) === J({ base: a.at, n: a.at }) && none.mm().posOf(0) === 0 && none.mm().total === none.list().length, 'no card of the list has left: they are all there is, and no position of the list moves', { word: w0, ...count(none), at: a.at });
  const first = await short(), c1 = cut(first, AT); await home(first);
  const second = await short(); await home(second); const c2 = cut(second, AT);
  let go; door.hold = new Promise((r) => { go = r; });
  const mid = await short(); await answered(mid); const way = LOAD.onWay(mid.mm()), c3 = cut(mid, AT); door.hold = null; go(); await way;
  const all = [first, second, mid], left = told(first).length;
  ok([c1, c2, c3].every((c) => c.ok) && left > 20 && all.every((w) => J(count(w)) === J({ base: a.at, n: a.at + w.mm().posOf(0) }) && w.mm().posOf(0) === mid.mm().posOf(0) && places(w)), 'a floor before them, behind them, or while they are on their way: they stand in front of its rows, and every card that left is found at the position it was told by', all.map((w) => [count(w), w.mm().posOf(0), places(w)]));
  ok(plainOf(first) === plainOf(second) && plainOf(second) === plainOf(mid), 'and it is the same table, whichever came first');
  const OVER = require(copy('no-base', [['    rows.base = rows.n;\n', '']])), lost = await short(); cut(lost, AT); await home(lost, { S: OVER });
  ok(count(lost).base === 0 && !places(lost), 'RED (laid as rows of the list itself): the positions a page holds name other cards', count(lost));
  // a name is one card's: a file that holds a stretch twice, the list among the later places; and a card named while they were on their way
  const twice = [FILES['a stretch copied whole'], 14], names = (w) => { const rows = w.mm()._leftRows, out = []; for (let i = 0; i < rows.n; i++) if (w.mm().messageIndex.has(rows.idOf(i))) out.push(rows.idOf(i)); return out; };
  const w = await short(...twice), word = await home(w);   // two messages, ten records, two messages, the ten again, two messages
  const EVER = require(copy('names-twice', [['!(names.has(rows.idHash[i]) && had.has(rows.idOf(i))) && ', '']])), r = await short(...twice); await home(r, { S: EVER });
  ok(word === 'home' && count(w).n === 4 && !names(w).length && names(r).length > 5, 'a record the file holds twice, whose later place is in the list: that card has the name, and no row; RED (not asked): one name of two', { word, ...count(w), red: names(r).length });
  const meanwhile = async (S) => { let on; door.hold = new Promise((x) => { on = x; }); const v = await short(); await answered(v, { S }); const came = S.onWay(v.mm()), c = v.list()[9], id = `${v.sid}:u:${RECS[35].uuid}`; v.mm().messageIndex.delete(c.id); c.id = id; v.mm().messageIndex.set(id, c); door.hold = null; on(); await came; return names(v).length; };
  const late = [await meanwhile(LOAD), await meanwhile(require(copy('named-late', [['if (!had.has(id)) { const i', 'if (false) { const i']])))];
  ok(J(late) === '[0,1]', 'a card that took its name while they were on their way keeps it alone; RED (not looked at again): one name of two', late);
  // the names of the list are looked at behind the turn that answered the window: turns are counted, no clock is asked
  const looked = async (S = LOAD) => {
    const v = await short(...twice), ix = v.mm().messageIndex, own = ix.keys, at = []; let turn = -1, over = false;
    const tick = () => { turn++; if (!over) setImmediate(tick); };
    ix.keys = function* () { for (const id of own.call(this)) { if (turn >= 0) at.push(turn); yield id; } };
    await behind(v, { S, then: tick }); const way = S.onWay(v.mm()), first = at.length, w1 = await way; over = true; delete ix.keys;
    return { marked: !!way, first, from: at[0], turns: new Set(at.slice(0, ix.size)).size, of: ix.size, word: w1, twice: names(v).length };
  };
  const apart = await looked(), parts = await looked(require(copy('three-a-turn', [['NAMES_PART = 10000;', 'NAMES_PART = 3;']]))), atOnce = await looked(require(copy('in-the-answer', [['let k = 0; await nextTurn();', 'let k = 0;']])));
  ok(apart.marked && apart.first === 0 && apart.from === 1 && apart.turns === 1 && apart.word === 'home' && !apart.twice && atOnce.first === atOnce.of && atOnce.from === 0, 'they are on their way at once, and the names the list has are looked at in a turn behind the answer\'s; RED (at once): in it', { apart, atOnce });
  ok(parts.of > 6 && parts.turns === Math.ceil(parts.of / 3) && parts.word === 'home' && !parts.twice, 'of a long list so many a turn, and every one of them: three at a time here', parts);
});

/** one press on the message of a line: its dry run, the press with the numbers of it, and the program's answer → all a person and a page are told, and the line written */
const press = (w, line, seen) => {
  const had = dry(w, line, { lastSeenUuid: seen }), n = w.ops.length; if (!had.ok) return { had };
  const r = RQ.requestRewind({ session: w.session, msgId: idAt(w, line), lastSeenUuid: seen, by: HUMAN, expectTaken: had.taken, expectTurns: had.turns });
  w.mm().processLive({ type: 'control_response', response: { subtype: 'success', request_id: r.requestId, response: { rewound: true, targetMessageUuid: w.recs[line].uuid } } });
  const ops = w.ops.slice(n), of = (t) => (ops.find((o) => o.op === 'meta' && o.subtype === t) || {}).data || null, { requestId, ...heard } = of('rewind-answer') || {}, { newest, newestLeft, above, ...numbers } = had;
  return { said: J([numbers, r.ok && w.wrote.at(-1).request, heard, ops.filter((o) => o.op === 'create').map((o) => o.message.content)]).replaceAll(`${w.sid}:`, '').replace(/"expires_at":"[^"]*"/, ''), struck: of('rewound'), had };
};

await section('§4 A PRESS ABOVE THE LIST', async () => {
  const a = await wholeRows(RECS, FROM), scenes = { 'as it was loaded': async () => { const w = await short(); await home(w); return w; }, 'behind a floor': async () => { const w = await short(); await home(w); cut(w, AT); return w; } };
  for (const [name, make] of Object.entries(scenes)) {
    const W = able(await loaded(RECS, { live: false })), w = await make(), bad = [], floor = w.mm().posOf(0), begin = floor ? AT : FROM, row = (line) => w.mm()._leftRows.place(w.mm()._leftRows.findId(idAt(w, line)));
    for (const [line, seen, to] of [[35, SEEN, null], [25, LATER.uuid, 35]]) {
      if (line === 25) for (const x of [W, w]) say(x, LATER);   // the conversation went on, and a second one goes farther up
      const at = row(line), end = to === null ? floor : row(to), x = press(W, line, seen), y = press(w, line, seen), up = { at, line, to: end, toLine: to ?? begin };
      if (!(x.had.ok && x.had.turns > 2 && at < 0 && x.said === y.said)) bad.push(['said', line, at, x, y]);
      if (J(y.struck && y.struck.above) !== J(up)) bad.push(['told', line, y.struck && y.struck.above, up]);
      const gone = plain(w.mm()._leftRows).map((r) => r.rewound), all = W.list().slice(0, gone.length).map((m) => m.rewound || null);
      if (J(gone) !== J(all) || !all.includes('rollback') || !all.includes(null)) bad.push(['marks', line, gone.findIndex((k, i) => k !== all[i])]);
    }
    ok(bad.length === 0, `${name}: a press on a message above it, and one farther up when it went on: the numbers, the line written, the answer and the notice are the whole list's, its cards wear the same marks, and the pages are told from which place and line on, the places below nought`, bad.slice(0, 2));
    const pages = (await upward(w, begin, 40)).flatMap((p) => p.messages), sum = [...sigs(w, pages), ...sigs(w, w.list())], whole = sigs(W, W.list());
    ok(J(sum) === J(whole) && pages.length === a.at + floor, 'and the older pages stand beside it: each card once, with its mark', { pages: pages.length, at: sum.findIndex((x, i) => x !== whole[i]) });
    const knows = pages.filter((m) => m.inRows === true && Number.isInteger(m.rowAt)), rows = w.mm()._leftRows;
    ok(knows.length === pages.length && knows.every((m) => rows.idOf(m.rowAt + rows.base) === m.id) && knows[0].rowAt === -a.at, 'each says that the hub has its row, and at which place', { knows: knows.length, first: knows[0] && knows[0].rowAt });
  }
  // told by the place in the table: a page would strike cards of the list
  const file = MUT.write(TABLE, changed(TABLE, [['place(i) { return i - this.base; }', 'place(i) { return i; }']], 'its-own-count'), 'its-own-count', { esm: false }), OWN = require(copy('own-count', [["require('../history-rows.js')", `require(${J(file)})`]]));
  const r = await short(); await home(r, { S: OWN }); const got = press(r, 35, SEEN).struck;
  ok(!!got && got.above.at > 0, 'RED (told by the place in the table): it names cards the list has', got && got.above);
  const without = dry(await short(), 35);
  ok(without.ok === false && without.reason === 'target-not-found', 'without the rows no press goes up there', without);
});

await section('§5 WHILE THEY ARE ON THEIR WAY', async () => {
  const id35 = (w) => `${w.sid}:u:${RECS[35].uuid}`, open = (S) => hubOf(S ? MUT.load(SOCKET, changed(SOCKET, [["require('./server/short-load.js')", `require(${J(S)})`]], 'its-own-load'), 'its-own-load') : undefined, { setting: (k) => (k === 'history.trimWindow' ? world.on : undefined) })({ person: true }), DOOR = open();
  /** a list whose rows wait for `go()` */
  const waits = async (S = LOAD, make = short) => { let on; door.hold = new Promise((x) => { on = x; }); const w = await make(); Object.assign(w.session, { _fileCheckpoints: true, _fileCheckpointsFacts: { on: true, at: when(600) } }); await answered(w, { S }); const way = S.onWay(w.mm()); return { w, way, go: async () => { door.hold = null; on(); return way; } }; };
  /** …and a press on its line 35: the frame goes out, its answer comes when it comes */
  const pressed = (w, page = DOOR, type = 'rewind') => { const reqId = `rq-${uid()}`; page.say({ type, sessionId: w.sid, msgId: id35(w), reqId, dryRun: true, lastSeenUuid: SEEN }); const answer = () => page.frames.find((f) => f.type === `${type}-result` && f.reqId === reqId) || null; return { answer, came: () => until(answer) }; };
  const some = () => new Promise((r) => setTimeout(r, 40)), whole = able(await loaded(RECS, { live: false })), full = dry(whole, 35);

  const { w, way, go } = await waits();
  ok(!!way && w.mm()._leftRows === null && LOAD.awaited(w.session, id35(w)) !== null && LOAD.awaited(w.session, w.list()[3].id) === null, 'the walk has ended and its rows are not here: a press above the list has something to wait for, one in it has not');
  const early = (await older(w, 20, 60, false)).messages, people = early.filter((m) => m.role === 'user'), found = (await ask(w, { startLine: '30', count: '20', whole: '1' }, false)).messages.find((m) => m.srcLine === 35);
  ok(people.length > 5 && people.every((m) => m.inRows === true && !('rowAt' in m)) && early.length > 25 && early.every((m) => m.role === 'user' || !m.inRows) && !!found && found.inRows === true && !('rowAt' in found) && found.id === id35(w), 'an older page, and one a search lands on, give a person\'s message its door and say no place yet; no other card', { people: people.length, early: early.length, found: found && [found.id === id35(w), found.inRows, found.rowAt] });
  const p = pressed(w), files = pressed(w, DOOR, 'rewind-files'); await some();
  const held = [p.answer(), files.answer()];
  for (const x of [whole, w]) { say(x, LATER); say(x, ANSWER); }   // a turn begins meanwhile
  const word = await go(), told = await p.came(), asked = await files.came(), now = dry(whole, 35, { lastSeenUuid: LATER.uuid });
  ok(J(held) === '[null,null]' && word === 'home', 'the press is not answered, nor its question about the files, until they are here', { held, word });
  ok(told && told.ok === false && told.reason !== 'target-not-found' && !!asked && asked.said === 'before-switch' && now.ok && now.turns === full.turns + 1, 'then it is, as over the whole list: this page has not seen the turn that began meanwhile, and the files\' question finds the message', { told, asked, now });
  const again = pressed(w); DOOR.say({ type: 'rewind', sessionId: w.sid, msgId: id35(w), reqId: 'rq-seen', dryRun: true, lastSeenUuid: LATER.uuid }); await again.came(); const right = await until(() => DOOR.frames.find((f) => f.reqId === 'rq-seen'));
  ok(right.ok === true && right.turns === now.turns && right.taken === now.taken && count(w).base === (await wholeRows(RECS, FROM)).at, 'a page that has seen it: the whole list\'s numbers, that turn among them', { right, now });
  const page = (await older(w, 20, 60)).messages; ok(page.length > 25 && page.every((m) => m.inRows === true && m.rowAt < 0), 'and the next older page says the place of each');
  // the numbers of a quiet one
  const quiet = await waits(), q = pressed(quiet.w); await some(); const silent = q.answer(); await quiet.go(); const a = await q.came();
  ok(silent === null && a.ok === true && a.taken === full.taken && a.turns === full.turns, 'a press that waited, in a conversation where nothing was said: the question comes with the whole list\'s numbers', { silent, a, full });
  const DEAF = copy('no-wait', [['  if (!way) return null;', '  return null;']]), deaf = await waits(require(DEAF)), d = await pressed(deaf.w, open(DEAF)).came(); await deaf.go();
  ok(d.ok === false && d.reason === 'target-not-found', 'RED (not waited for): the message is refused as one the hub does not know', d);
  const SOON = copy('soon', [['const WAIT_MS = 12000;', 'const WAIT_MS = 30;']]), soon = await waits(require(SOON)), s = await pressed(soon.w, open(SOON)).came(); await soon.go();
  ok(s.ok === false && s.reason === 'rebuilding' && s.cls === 'busy' && LOAD.WAIT_MS < 15000, 'they do not come in time: it is still loading, said before the page gives up', s);
  // a history laid anew meanwhile: what was on its way is another list's, and the next answer asks again
  const x = await waits(), was = x.w.mm(), pr = pressed(x.w); await some();
  await N.rebuildHistory(x.w.session, x.w.sid, SS.SessionMessages.prototype.raw.call({ _whole() { }, _residentStart: { ino: x.w.st.ino, dev: x.w.st.dev, byte: bytesTo(RECS, FROM), skipped: 0, runCut: null, held: false }, _all: RECS.slice(FROM).map((r) => JSON.parse(J(r))) }), { fromStart: false });
  const left = await x.go(), busy = await pr.came();
  ok(left === 'left' && x.w.mm() !== was && was._leftRows === null && x.w.mm()._leftRows === null && busy.ok === false && busy.reason === 'rebuilding', 'a history laid anew meanwhile: they are nobody\'s, and the press is told that it is loading', { left, busy });
  ok(await home(x.w) === 'home' && dry(x.w, 35).ok === true, 'its next answer brings them');
  // none come, for the file is too long for the walk: the press is answered all the same, and its page is told that there are none up there
  const LONG = async () => ({ overBudget: true }), nobody = (w, id = `${w.sid}:u:${uid()}`) => { const reqId = `rq-${uid()}`; DOOR.say({ type: 'rewind', sessionId: w.sid, msgId: id, reqId, dryRun: true, lastSeenUuid: SEEN }); return until(() => DOOR.frames.find((f) => f.reqId === reqId)); };
  const none = async (S = LOAD, page = DOOR) => { const v = await waits(S), first = pressed(v.w, page); await some(); const early = first.answer(); door.answer = LONG; try { const word = await v.go(), said1 = await first.came(), next = await pressed(v.w, page).came(); return { w: v.w, word, early, said: [said1, next].map((r) => [r.ok, r.reason, r.noRows === true]) }; } finally { door.answer = null; } };
  const gone = await none(); world.on = false; const off = await nobody(gone.w); world.on = true; const had = await home(gone.w), known = await nobody(gone.w), unasked = await nobody(await short());
  ok(gone.word === 'over-budget' && gone.early === null && J(gone.said) === '[[false,"target-not-found",true],[false,"target-not-found",true]]', 'no rows come: the press that waited is answered, the message is not known, and that none up there is; the next one too, at once', gone);
  ok(had === 'home' && [known, off, unasked].every((r) => r.ok === false && r.reason === 'target-not-found' && !('noRows' in r)), 'where they stand, where nobody asked for them yet, or with the switch off, a message that nobody knows is that one message', { had, known, off, unasked });
  const BUSY = copy('home-alone', [["way.then((word) => word === 'home' || never.has(mm) || cleared(session))", "way.then((word) => word === 'home')"]]), busy2 = await none(require(BUSY), open(BUSY));   // stale-pins: kept — the red copy's own text
  ok(J(busy2.said[0]) === '[false,"rebuilding",false]', 'RED (only rows that came end the wait): the press is told that they are still on their way', busy2.said);
  // another file stands there by now (put back from a copy): this list never gets its rows, and is told so, like the other
  const moved = await (async () => { const v = await waits(), first = pressed(v.w); await some(); door.answer = async () => ({ ino: 1, dev: 1, n: 1, of: 1 }); try { const word = await v.go(), said1 = await first.came(), next = await pressed(v.w).came(); return [word, ...[said1, next].map((r) => [r.ok, r.reason, r.noRows === true])]; } finally { door.answer = null; } })();
  ok(J(moved) === '["left",[false,"target-not-found",true],[false,"target-not-found",true]]', 'another file stands there by now: no rows come of it, and the press is told that, not «try again»', moved);
  // the reader was away as they were asked for: the press that waited is told that they are still loading, and the next one asks for them again
  const AWAY = async () => { throw Object.assign(new Error('the reader is away (a stand-in)'), { code: 'EBUSY' }); };
  const back = async (S = LOAD, page = DOOR) => { const v = await waits(S), first = pressed(v.w, page); await some(); door.answer = AWAY; let word, said1; try { word = await v.go(); said1 = await first.came(); } finally { door.answer = null; } const next = await pressed(v.w, page).came(); return [word, ...[said1, next].map((r) => [r.ok, r.ok ? r.taken : r.reason, r.noRows === true])]; };
  const ONCE = copy('asked-once', [['const way = onWay(mm) || onceMore(session, mm);', 'const way = onWay(mm);']]), came = await back(), unasked2 = await back(require(ONCE), open(ONCE));
  ok(J(came) === J(['EBUSY', [false, 'rebuilding', false], [true, full.taken, false]]) && J(unasked2.slice(1)) === '[[false,"rebuilding",false],[false,"target-not-found",false]]', 'the reader was away as they were asked for: «still loading» is true, for the next press asks for them, and they come; RED (not asked again): the message is one the hub does not know', { came, unasked2 });
  // …and one that stays away: three presses ask, then none is told to try again; the next window's answer asks anew, and a press after it may
  const long = await (async () => { const v = await waits(), words = [], one = async () => { const r = await pressed(v.w).came(); words.push(r.noRows === true ? 'none' : r.reason); }, first = pressed(v.w); await some(); door.answer = AWAY; const n = door.seen.length; try { await v.go(); await first.came(); for (let i = 0; i < 5; i++) await one(); const asks = door.seen.length - n; door.answer = null; const back2 = await home(v.w), r = await pressed(v.w).came(); return [words, asks, back2, r.ok]; } finally { door.answer = null; } })();
  ok(J(long) === '[["rebuilding","rebuilding","none","none","none"],3,"home",true]', 'a reader that stays away: three presses ask, and what is said then is that none come; the next window\'s answer brings them all the same', long);
});

await section('§5b A COMPACTION', async () => {
  const border = (t, ids) => ({ parentUuid: null, isSidechain: false, userType: 'external', cwd: CWD, sessionId: 'f2000000-0000-4000-9000-00000000c0de', version: '2.1.354', type: 'system', subtype: 'compact_boundary', uuid: uid(), ...stampOf(t), content: 'Conversation compacted', isMeta: false, level: 'info', compactMetadata: { trigger: 'auto', preTokens: 1000, preservedMessages: { anchorUuid: 'the-summary', uuids: ids, allUuids: ids } } });
  const sum = (t) => ({ ...typed(t, 'This session is being continued from a previous conversation that ran out of context.'), isCompactSummary: true, isVisibleInTranscriptOnly: true }), ids = (from, to) => RECS.slice(from, to).map((r) => r.uuid);
  /** the conversation with a compaction before its line `at`, which carried the lines from `from` on over; its list begins at line 100 of it */
  const put = (at, from) => [...RECS.slice(0, at), border(when(at - 1) + 20000, ids(from, at)), sum(when(at - 1) + 30000), ...RECS.slice(at)], gone = (w) => { const rows = w.mm()._leftRows, all = rows.over([]), out = []; for (let i = 0; i < rows.base; i++) { const r = all.at(i); if (r.compacted) out.push(rows.recordLine(i)); } return out; }, fives = (to) => Array.from({ length: to / 5 }, (_, i) => 5 * i);
  const inIt = await short(put(130, 90)), above = await short(put(60, 50)); await home(inIt); await home(above);
  const press1 = [dry(inIt, 35), dry(inIt, 95), dry(above, 35), dry(above, 55), dry(above, 67)].map((r) => (r.ok ? 'yes' : r.reason));
  ok(J(gone(inIt)) === J(fives(90)) && J(gone(above)) === J(fives(50)) && J(press1) === '["compacted-away","yes","compacted-away","yes","yes"]', 'a compaction inside the list, or above its begin, where the walk alone knows it: each message that it did not carry over says so by its row, and a press on it is refused by that name', { inIt: gone(inIt).length, above: gone(above).length, press1 });
  const DEAF = MUT.load(ROWS, changed(ROWS, [['if (held) { for (const id of this.border.since) held.add(id); table.compactAway(held); }', '']], 'no-border'), 'no-border'), ONCE8 = MUT.load(ROWS, changed(ROWS, [['for (const id of this.border.since) held.add(id); ', '']], 'named-alone'), 'named-alone'), marks = (W) => { const t = inPass(put(60, 50), 100, W), all = t.over([]); let n = 0; for (let i = 0; i < t.n; i++) if (all.at(i).compacted) n++; return n; };
  const sums = [marks(WALK), marks(DEAF), marks(ONCE8)];
  ok(J(sums) === '[10,0,18]', 'RED, each alone: the walk that passes a compaction over marks none; one that holds the named alone marks what was said behind it as well', sums);
  // while they are on their way: a page's card says it where the list knows it; where the walk alone does, the page is told as they are laid; and a compaction that comes meanwhile is of them too (the hub's own page, which leaves the question it begins with, line 20, to the page above)
  const onWay = async (recs, meanwhile = () => { }) => { let go; door.hold = new Promise((r) => { go = r; }); const w = await short(recs); await answered(w); const way = LOAD.onWay(w.mm()), page = (await older(w, 20, 60, false)).messages.filter((m) => m.role === 'user'), n = w.ops.length; meanwhile(w); door.hold = null; go(); await way; const told = w.ops.slice(n).filter((o) => o.subtype === 'compacted-away').flatMap((o) => o.data.ids); return { due: page.every((m) => m.inRows === true), says: page.filter((m) => m.compacted).length, of: page.length, told: page.filter((m) => told.includes(m.id)).map((m) => m.srcLine), rows: gone(w).length }; };
  const known = await onWay(put(130, 90)), walk5 = await onWay(put(60, 50)), live5 = await onWay(RECS, (w) => { const { compactMetadata: m, content, isMeta, level, timestamp, parentUuid, isSidechain, userType, cwd, sessionId, version, ...b } = border(when(500), ids(150, 400)); w.mm().processLive({ ...b, session_id: 's', compact_metadata: { trigger: 'auto', pre_tokens: 1000, preserved_messages: { anchor_uuid: 'the-summary', uuids: m.preservedMessages.uuids, all_uuids: m.preservedMessages.allUuids } } }); });
  ok(J(known) === J({ due: true, says: 7, of: 7, told: [], rows: 18 }) && J(walk5) === J({ due: true, says: 0, of: 7, told: [25, 30, 35, 40, 45], rows: 10 }) && J(live5) === J({ due: true, says: 0, of: 7, told: [25, 30, 35, 40, 45, 50, 55], rows: 20 }), 'while the rows are on their way an older page\'s message has no button where the list knows of the compaction; where the walk finds it, or it comes meanwhile, the pages are told the names once the rows are laid', { known, walk5, live5 });
});

await section('§5c A CHAT THAT IS CLEARED', async () => {
  // the window goes on with a new conversation (row B-8656): what stands in the list is the one's before, and so is every row above it
  const clear = () => ({ type: 'system', subtype: 'vs_cleared', uuid: 'vscleared-next', of: 'next', before: { id: 'was', name: 'harbour' } }), shut = () => ({ type: 'system', subtype: 'compact_boundary', uuid: uid(), session_id: 's', compact_metadata: { trigger: 'auto', pre_tokens: 1000 } });
  const marked = (w) => { const rows = w.mm()._leftRows, all = rows.over([]); let n = 0; for (let i = 0; i < rows.n; i++) if (all.at(i).beforeClear) n++; return [n === rows.n, rows.n > 50]; };
  const w = await short(); await home(w); const had = [dry(w, 35).ok, marked(w)]; w.mm().processLive(clear()); const n = w.ops.length; w.mm().processLive(shut());
  const now = [dry(w, 35).reason, marked(w), w.ops.slice(n).filter((o) => o.subtype === 'compacted-away').length];
  ok(J(had) === '[true,[false,true]]' && J(now) === '["not-a-point",[true,true],0]', 'the rows that are here say so: no rewind goes to one, and a later compaction, of the new conversation, speaks of none of them', { had, now });
  const DOOR = hubOf(undefined, { setting: (k) => (k === 'history.trimWindow' ? world.on : undefined) })({ person: true });
  const onWay = async (S) => { let on; door.hold = new Promise((y) => { on = y; }); const v = await short(); await answered(v, { S }); const way = S.onWay(v.mm()); return { w: v, go: () => { door.hold = null; on(); return way; } }; };
  const late = async (S) => { const { w: x, go } = await onWay(S); x.mm().processLive(clear()); const reqId = `rq-${uid()}`; DOOR.say({ type: 'rewind', sessionId: x.sid, msgId: `${x.sid}:u:${RECS[35].uuid}`, reqId, dryRun: true, lastSeenUuid: SEEN }); const word = await go(), r = await until(() => DOOR.frames.find((f) => f.reqId === reqId)); return [word, x.mm()._leftRows === null, r && r.reason]; };
  const right = await late(LOAD), DEAF = require(copy('deaf-to-a-clear', [[' && mm.recordsFromStart === false;', ';']])), wrong = await late(DEAF);
  ok(J(right) === '["left",true,"not-a-point"]' && J(wrong.slice(0, 2)) === '["home",false]', 'those on their way as it is cleared are laid no more, and a press on such a message hears that no rewind goes there, never «try again»; RED (the clear not asked): they stand above a conversation that never had them', { right, wrong });
});

await section('§6 THE SEARCH INDEX', async () => {
  const asks = [], index = { stops: Infinity, noteLive() { }, noteArtifact() { }, askAbove: async (session, ids) => { asks.push([session, ids]); return asks.length < index.stops; } };
  SEARCH.use(index);
  try {
    const file = copy('small-shares', [["const SEARCH = require('./search-index.js');", "const SEARCH = { ...require('./search-index.js'), PORTION: { cards: 20 } };"]]), S = require(file);
    const run = async (stops, by = S) => { asks.length = 0; index.stops = stops; const w = await short(); await home(w, { S: by }); await until(() => asks.length >= Math.min(stops, by === S ? 4 : 1)); await new Promise((r) => setTimeout(r, 30)); return { w, got: asks.map(([, ids]) => ids), own: asks.every(([s]) => s === w.session), words: Array.from({ length: count(w).base }, (_, i) => i).filter((i) => w.mm()._leftRows.hadWords(i)).map((i) => w.mm()._leftRows.idOf(i)) }; };
    const all = await run(Infinity), one = await run(Infinity, LOAD), stop = await run(2);
    ok(all.own && all.got.length === 4 && J(all.got.flat()) === J(all.words) && all.words.length > 50 && all.words.length < count(all.w).base && J(one.got) === J([all.words.map((id) => id.replace(all.w.sid, one.w.sid))]), 'by the names of the cards that had words, in their order, twenty rows a share; or in one, as many as it takes of a list', { shares: all.got.map((x) => x.length), words: all.words.length, base: count(all.w).base });
    ok(stop.got.length === 2, 'up to the first share it has not whole', stop.got.length);
    const gone = await (async () => { asks.length = 0; index.stops = Infinity; index.askAbove = async (session, ids) => { asks.push([session, ids]); session._normalizer = N.createMessageManager('claude', 'another'); return true; }; await home(await short(), { S }); await new Promise((r) => setTimeout(r, 60)); return asks.length; })();
    ok(gone === 1, 'and no more of a list that was laid anew', gone);
    // a file longer than a whole load reads: what stands farther up was never the index's by a load, nor by the read that makes good what is missing
    index.askAbove = async (session, ids) => { asks.push([session, ids]); return asks.length < index.stops; };
    const far = async (by) => { door.answer = async (...a) => ({ ...(await realCall('convert', ...a)), tail: 60 }); try { const x = await run(1, by), rows = x.w.mm()._leftRows; return { got: x.got, near: x.words.filter((id) => rows.recordLine(rows.findId(id)) >= 60), all: x.words }; } finally { door.answer = null; } };
    const near = await far(LOAD), every = await far(require(copy('from-the-top', [['? askIndex(rows, tail, () =>', '? askIndex(rows, 0, () =>']])));
    ok(J(near.got) === J([near.near]) && near.near.length > 10 && near.near.length < near.all.length && J(every.got) === J([every.all]), 'asked from the line on at which a whole load would begin; RED (from the first one): names the index can never be given', { asked: near.got.map((x) => x.length), near: near.near.length, all: near.all.length, red: every.got.map((x) => x.length) });
    const kept = []; index.keepAbove = (s) => { kept.push(s); };
    const unread = async (is, answer) => { kept.length = asks.length = 0; const w = await short(); if (is) w.session._residentStart = { ...w.session._residentStart, short: true }; door.answer = answer; try { const words = [await home(w), await home(w)]; await new Promise((r) => setTimeout(r, 30)); return [...words, kept.length, kept.every((s) => s === w.session), asks.length]; } finally { door.answer = null; } };
    const long = async () => ({ overBudget: true }), other = async (...a) => ({ ...(await realCall('convert', ...a)), ino: '1' }), told = [await unread(true, long), await unread(false, long), await unread(true, other)];
    ok(J(told) === J([['over-budget', 'over-budget', 1, true, 0], ['over-budget', 'over-budget', 0, true, 0], ['left', 'left', 0, true, 0]]), 'no name to ask by, for the walk of so long a file was given up: a conversation read short is kept for the index\'s own read, once; one that was read as ever is not, nor one whose file is another now', told);
  } finally { SEARCH.use(null); }
});

await section('§7 WHY NONE COME', async () => {
  const rowsAsked = () => door.seen.filter((q) => 'rows' in q).length, fresh = async (S = LOAD) => { const w = await short(); door.seen.length = 0; const word = await home(w, { S }); await until(() => door.seen.length); return [word, rowsAsked(), w.mm()._leftRows && w.mm()._leftRows.n, door.seen.length > 0]; };
  world.on = false; const off = await fresh(), FREE = require(copy('no-switch', [[' || asked.has(mm) || !TRIM.mayCut()) return null;', ' || asked.has(mm)) return null;']])), free = await fresh(FREE); world.on = true;
  ok(J(off) === '[null,0,null,true]' && free[0] === 'home' && free[1] > 0, 'the switch off: the walk goes as ever, and is asked for none; RED (not asked): they come', { off, free });
  const w = await short(), at = LOAD.rowsFrom(w.session), no = (more, back = {}) => { Object.assign(w.session, more); const r = LOAD.rowsFrom(w.session); Object.assign(w.session, back); return r; }, stamp = w.session._residentStart;
  const why = [no({ _historyLoaded: false }, { _historyLoaded: true }), no({ host: 'h-1' }, { host: null }), no({ _residentStart: { ...stamp, byte: 0 } }, { _residentStart: stamp }), no({ _residentStart: null }, { _residentStart: stamp })];
  w.list()[5].saidAbove = true; why.push(LOAD.rowsFrom(w.session)); const word = LOAD.above(w.session, w.mm()); delete w.list()[5].saidAbove;
  ok(at === bytesTo(RECS, FROM) && J(why) === '[null,null,null,null,null]' && word === 'twice', 'a list not loaded, a paired machine\'s, one from its first byte, one with no stamp; and one that begins inside a stretch its file holds twice, whose newest part is no list either', { at, why, word });
  await home(w); const had = LOAD.rowsFrom(w.session); cut(w, AT); const c = await short(); cut(c, AT);
  ok(had === null && LOAD.rowsFrom(w.session) === null && LOAD.rowsFrom(c.session) === at, 'once a list; and behind a floor they are those above where the list was LOADED, not above the floor', { had, floor: LOAD.rowsFrom(c.session) });
  const answers = { 'over-budget': async () => ({ overBudget: true }), left: null, ENOENT: async () => { throw Object.assign(new Error('gone'), { code: 'ENOENT' }); } }, got = {};
  answers.left = async (payload, opts) => ({ ...(await realCall('convert', payload, opts)), ino: '1' });
  for (const [name, answer] of Object.entries(answers)) { const v = await short(); door.answer = answer; const said1 = await home(v); door.answer = null; got[name] = [said1, v.mm()._leftRows, LOAD.onWay(v.mm()), LOAD.rowsFrom(v.session) === at, await home(v)]; }
  // a walk that goes over its bound WITH these rows lets them go, and is the older pages' walk still (round 917): the converter in this process, over one file
  const f9 = await short(), CONV = 'src/adapters/codex.js', bounded = (M) => {
    const base = { prefix: f9.sid, threadId: f9.conv, cwd: CWD }, ask9 = (kind, more = {}) => M.transcriptConvert(f9.fp, 'claude', { ...base, kind, ...more }), size = (more) => { M._passesForTest(null).clear(); M._overForTest().clear(); ask9('pass', more); return ask9('status').bytes; };
    try {
      const bare = size({}), rich = size({ rows: at }); M._passesForTest(bare + Math.floor((rich - bare) / 2)).clear();
      const walk9 = ask9('pass', { rows: at }), n = M._walksForTest(), rows9 = ask9('rows', { rows: at, from: 0 }), page9 = ask9('range', { a: 20, b: 40 }); ask9('pass', { rows: at });
      return [rich > bare, walk9.overBudget === true, rows9.overBudget === true, (page9.messages || []).length > 10, M._walksForTest() - n];
    } finally { M._passesForTest(null).clear(); M._overForTest().clear(); }
  };
  const mild = bounded(CX), harsh = bounded(MUT.load(CONV, changed(CONV, [['if (keep && keep.pass.rows && thinnest(keep) > passBudget) {', 'if (false) {']], 'all-of-it'), 'all-of-it'));
  ok(J(mild) === '[true,false,true,true,0]' && harsh[1] === true && harsh[3] === false, 'a walk that goes over its bound with them: none come, and the older pages are the walk\'s as before, which is not begun again; RED (they do not go first): the whole walk is given up', { mild, harsh });
  // …and where its checkpoints are what weighs, as in every long file: those are thinned, and the rows come (one checkpoint each two thousand bytes here)
  const spaced = (M) => {
    const ask9 = (kind, more = {}) => M.transcriptConvert(f9.fp, 'claude', { prefix: f9.sid, threadId: f9.conv, cwd: CWD, kind, ...more }), of = (more) => { M._passesForTest(null, 2048).clear(); M._overForTest().clear(); ask9('pass', more); return ask9('status'); };
    try {
      const bare = of({}), rich = of({ rows: at }); M._passesForTest(bare.bytes, 2048).clear();   // the walk alone fits, with all its checkpoints; with the rows it does not
      ask9('pass', { rows: at }); const n = M._walksForTest(), rows9 = ask9('rows', { rows: at, from: 0 }), after = ask9('status');
      return [bare.checkpoints > 4 && rich.bytes > bare.bytes, rows9.overBudget === true, after.checkpoints < bare.checkpoints, after.bytes <= bare.bytes, M._walksForTest() - n];
    } finally { M._passesForTest(null, 0).clear(); M._overForTest().clear(); }
  };
  const thin9 = spaced(CX), rash = spaced(MUT.load(CONV, changed(CONV, [['thinnest(keep) > passBudget', 'passBytes(keep) > passBudget']], 'rows-before-checkpoints'), 'rows-before-checkpoints'));
  ok(J(thin9) === '[true,false,true,true,0]' && rash[1] === true && rash[2] === false, 'a walk whose checkpoints could make the room is thinned, and its rows come; RED (the rows go as soon as it is over): none come of a file that has room for them', { thin9, rash });
  ok(Object.keys(answers).every((k) => J(got[k]) === J([k, null, null, true, 'home'])), 'the walk of so long a file was given up, another file stands there, the reader failed: none, by that word, and the next window that opens asks again', Object.fromEntries(Object.keys(answers).map((k) => [k, got[k]])));
});

await section('§8 THE DELIVERABLES OF WHAT STANDS ABOVE', async () => {
  const REG = mod('src/server/artifact-registry.js'), { claude: DOOR } = mod('src/harnesses/helper-transcripts.js'), { composeReply } = mod('src/inbox-reply.js'), MADE = 'src/walk-made.js', learn = REG.learnAbove;
  const at = (name) => path.join(CWD, name), PG = (c) => `pg${c.repeat(10)}`, told = [], learnt = []; let n = 0;
  const ASK = { id: 'ut-0123456789', text: `Is this the chart? /p/${PG('c')}`, detail: '', createdAt: when(60), urgency: 'normal' }, OTHER = { ...ASK, id: 'ut-9876543210', text: `The page it was left on: /p/${PG('e')}` };   // an ask of this conversation, and an item of somebody else's
  const use = (t, id, name, input) => agent(t, `msg_${id}`, [{ type: 'tool_use', id, name, input }]), writes = (id, file) => (t) => use(t, id, 'Write', { file_path: file, content: 'the tide' }), edits = (id, file) => (t) => use(t, id, 'Edit', { file_path: file, old_string: 'tide', new_string: 'ebb' });
  const ends = (id, text = 'done', more = {}) => (t) => ({ type: 'user', uuid: uid(), ...stampOf(t), ...more, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: [{ type: 'text', text }] }] } });
  const notice = (id, status = '<status>completed</status>') => (t) => ({ ...typed(t, `<task-notification>\n<task-id>bg1</task-id>\n<tool-use-id>${id}</tool-use-id>\n${status}\n</task-notification>`), origin: { kind: 'task-notification' } });
  const reply = (item, words) => (t) => ({ ...typed(t, composeReply(item, words, { now: t })), promptSource: 'sdk' });
  const TIDE = chat(200, { 22: writes('toolu_a1', at('plan.md')), 23: ends('toolu_a1'), 32: writes('toolu_a2', at('log.md')), 33: ends('toolu_a2'), 42: writes('toolu_a3', 'notes/day.md'), 43: ends('toolu_a3'), 47: edits('toolu_a4', 'notes/day.md'), 48: ends('toolu_a4'),
    52: writes('toolu_a5', at('src/tide.js')), 53: ends('toolu_a5'), 61: (t) => said(t, 'msg_page', `here it is: /p/${PG('a')}`), 65: (t) => typed(t, `what of /p/${PG('b')}?`), 70: reply(ASK, `yes, and mine is /p/${PG('d')}`), 75: reply(OTHER, 'seen'),
    77: (t) => use(t, 'toolu_h1', 'Agent', { description: 'Draft the brief', prompt: 'write it' }), 78: ends('toolu_h1', 'the brief is written', { toolUseResult: { status: 'completed', agentId: 'a01' } }), 82: (t) => use(t, 'toolu_w1', 'Workflow', { name: 'tables' }), 83: ends('toolu_w1', 'Workflow launched. Run ID: wf_tide'), 90: notice('toolu_w1'),
    94: (t) => ({ ...writes('toolu_s1', at('not-ours.md'))(t), isSidechain: true }), 142: edits('toolu_b1', at('log.md')), 143: ends('toolu_b1'), 152: writes('toolu_b2', at('late.md')), 153: ends('toolu_b2') });
  /** what the two helpers wrote, in their own files beside the conversation's */
  const helper = (dir, id, name, meta) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, `agent-${id}.jsonl`), `${J({ ...writes(`toolu_${id}`, at(name))(when(77)), isSidechain: true, agentId: id })}\n`); fs.writeFileSync(path.join(dir, `agent-${id}.meta.json`), J(meta)); };
  const helpers = (s) => { const dir = path.join(path.dirname(SS.transcriptPathOf(s.claudeSessionId, CWD)), s.claudeSessionId, 'subagents'); helper(dir, 'a01', 'by-helper.md', { agentType: 'general-purpose', description: 'Draft the brief', toolUseId: 'toolu_h1' }); helper(path.join(dir, 'workflows', 'wf_tide'), 'w01', 'by-run.md', { agentType: 'workflow-agent', description: 'Read the tables' }); };
  /** loaded, and what the load itself had to keep is kept */
  const open = async (from, more = {}, recs = TIDE, stores = helpers) => { const w = await loaded(recs, { from, live: from > 0, stores, ...(from ? { stamp: { short: true } } : { records: once(recs) }), session: { sockName: `cw-made-${++n}`, host: '', ...more } }); clearTimeout(w.session._artifactsTimer); w.session._artifactsTimer = null; return w; };
  /** what the walk's half brings, finished by the hub, with the rows of the stores as a load has them */
  const finished = async (w, k, by = N) => rowsOf(AF.merge(await by.artifactsAbove(w.session, structuredClone(k.hand(0))), N.artifactStoreRows(w.session, w.sid)));
  const rowsOf = (rows) => J(Object.values(rows || {}).map((r) => Object.entries(r).sort(([a], [b]) => (a < b ? -1 : 1))).sort((a, b) => (J(a) < J(b) ? -1 : 1))), row = (w, name) => (w.session._artifacts || {})[`:${at(name)}`] || {};
  const cards = (list) => list.filter((m) => kindOf(m) === NAMES[5]).map((m) => m.content[0].key).sort(), drawn = (w, op) => w.ops.filter((o) => o.op === op && (((o.message || {}).content || (o.fields || {}).content || [])[0] || {}).type === 'artifact');
  /** its rows come, and what they bring → [the word, whether anything was new] */
  const come = async (w, S = LOAD) => { told.length = learnt.length = w.ops.length = 0; const word = await home(w, { S }); await new Promise((r) => setImmediate(r)); return [word, ...await Promise.all(learnt)]; };
  REG.configure({ activeSessions: () => LIVE, asks: () => [ASK], toSession: (s, name, m) => told.push([name, m.type, m.above === true]), sessionMeta: () => ({ readSessionMeta: () => null, writeSessionMeta() { } }), log: { log() { }, warn() { } } });
  REG.learnAbove = (...a) => { const p = learn(...a); learnt.push(p); return p; };
  try {
    const W = await open(0), names = Object.values(W.session._artifacts).map((r) => r.page || path.relative(CWD, r.path)).sort(), all = rowsOf(W.session._artifacts);
    ok(J(names) === J(['by-helper.md', 'by-run.md', 'late.md', 'log.md', 'notes/day.md', 'plan.md', 'src/tide.js', ...['a', 'b', 'c', 'd'].map(PG)].sort()) && row(W, 'log.md').writes === 1 && row(W, 'log.md').edits === 1, 'the scene: a load of the whole file has the files written, a page the agent named, one the person named, one of the ask that was answered; and none that a helper\'s record in the file or somebody else\'s item names', names);
    const w = await open(100), few = Object.values(w.session._artifacts).map((r) => r.name).sort(), long = w.list().length, got = await come(w);
    ok(J(few) === J(['late.md', 'log.md', PG('c')]) && J(got) === '["home",true]' && rowsOf(w.session._artifacts) === all, 'a list from its middle on knows two, and the page of the question that was asked in the tray; once the walk is home they are all here, each row word for word what the whole load has', { few, got, rows: Object.keys(w.session._artifacts).length });
    const edit = drawn(w, 'edit'), log = `:${at('log.md')}`;
    ok(J(told) === J([[w.session.sockName, 'artifacts-changed', true]]) && !!w.session._artifactsTimer, 'the pages are told, once, and that they are older ones; and the rows are kept with the conversation', { told, kept: !!w.session._artifactsTimer });
    ok(edit.length === 1 && edit[0].fields.content[0].key === log && edit[0].fields.content[0].writes === 1 && drawn(w, 'create').length === 0 && w.list().length === long, 'the card that stands in the list says its file\'s whole count, by one edit; none is laid into the list', { edits: edit.length, creates: drawn(w, 'create').length, long, now: w.list().length });
    const pages = (await upward(w, 100, 40)).flatMap((p) => p.messages);
    ok(J([...cards(pages), ...cards(w.list())].sort()) === J(cards(W.list())) && cards(pages).length > 3, 'the others stand on their older pages: with the list\'s, each card of the whole list once', { pages: cards(pages), list: cards(w.list()), whole: cards(W.list()) });
    // kept from the last time: nothing is new, and nothing is said
    const kept = await open(100, { _artifacts: structuredClone(w.session._artifacts) }), same = await come(kept);
    ok(J(same) === '["home",false]' && !told.length && !drawn(kept, 'edit').length && !kept.session._artifactsTimer && rowsOf(kept.session._artifacts) === all, 'a conversation that kept them: nothing new, not a word to the pages', { same, told });
    // …and at the load itself, before the walk is home, they say what they said: a file's size, and that a README was written
    const README = [...chat(110), writes('toolu_k1', at('README.md'))(when(110)), ends('toolu_k1')(when(111)), ...later(chat(60), 120), edits('toolu_k2', at('README.md'))(when(400)), ends('toolu_k2')(when(401)), ...later(chat(20), 420)], full8 = (await open(0, {}, README)).session._artifacts, says8 = async (by) => { const x = await loaded(README, { from: 150, live: false, stamp: { short: true }, session: { sockName: `cw-made-${++n}`, host: '', _artifacts: structuredClone(full8) }, by }); clearTimeout(x.session._artifactsTimer); const r = row(x, 'README.md'); return [r.kind, r.bytes > 0, r.writes, r.edits]; };
    const PLAIN = MUT.load('src/normalizers.js', changed('src/normalizers.js', [['session._residentStart.short === true) mm.derivedArtifacts = AF.join(', 'false) mm.derivedArtifacts = AF.join(']], 'kept-as-ever'), 'kept-as-ever'), stay = await says8(N), lost8 = await says8(PLAIN);
    ok(J(stay) === '["doc",true,1,1]' && J(lost8) === '["code",false,1,1]', 'and at the load itself, before the walk is home, the kept rows say what they said: a README that was written, and its size; RED (merged as after a whole load): code, of no size', { stay, lost8 });
    // a file written on while they are on their way
    let go; door.hold = new Promise((r) => { go = r; }); const mid = await open(100); told.length = learnt.length = 0; await answered(mid); const way = LOAD.onWay(mid.mm()); REG.observe(mid.session, edits('toolu_c1', at('log.md'))(when(300))); door.hold = null; go(); await way; await new Promise((r) => setImmediate(r)); await Promise.all(learnt);
    ok(row(mid, 'log.md').writes === 1 && row(mid, 'log.md').edits === 2 && row(mid, 'log.md').lastId === 'toolu_c1' && Object.keys(mid.session._artifacts).length === names.length, 'a file the agent goes on with meanwhile: the larger count of each, never their sum', row(mid, 'log.md'));
    // one that belongs into the list, and is not drawn there (a helper's file the load did not get in time); a list that is another one by now
    const slow = Object.values(AF.apply({}, { op: 'write', path: at('slow.md'), host: '', at: when(150) }).rows), made = () => ({ rows: Object.fromEntries(slow.map((r) => [r.key, r])), asks: [] }), tall = w.list().length; w.ops.length = 0;
    const gone = [await learn(w.session, made(), () => false), 'name' in row(w, 'slow.md')], here = [await learn(w.session, made(), () => true), 'name' in row(w, 'slow.md')], stood = w.list().length;
    // …and one of a conversation that ended while its walk was out: its list stands, and nobody is told
    const over9 = await open(100), REGS = 'src/server/artifact-registry.js', EVER9 = MUT.load(REGS, changed(REGS, [[' || !stands(session)) return false;', ') return false;']], 'ended-too'), 'ended-too'), kept9 = Object.keys(over9.session._artifacts).length;
    EVER9.configure({ activeSessions: () => LIVE, asks: () => [ASK], toSession: (s, name, m) => told.push([name, m.type, m.above === true]), sessionMeta: () => ({ readSessionMeta: () => null, writeSessionMeta() { } }), log: { log() { }, warn() { } } });
    LIVE.delete(over9.sid); told.length = 0; const quiet9 = [await learn(over9.session, made(), () => true), Object.keys(over9.session._artifacts).length - kept9, told.length, !!over9.session._artifactsTimer], loud9 = [await EVER9.learnAbove(over9.session, made(), () => true), Object.keys(over9.session._artifacts).length - kept9, told.length]; clearTimeout(over9.session._artifactsTimer);
    ok(J(quiet9) === '[false,0,0,false]' && J(loud9) === '[true,1,1]', 'a conversation that ended while its walk was out learns nothing, keeps nothing and tells nobody; RED (only its list asked about): it does', { quiet9, loud9 });
    MUT.load('src/normalizers.js', changed('src/normalizers.js', [[" && AF.cardPlacement(b, mm.artifactSlab || {}) === 'none') placeArtifactCard(mm, b, { rebuilt: true });", ') placeArtifactCard(mm, b, { rebuilt: true });']], 'laid-in'), 'laid-in').settleLearned(w.mm(), slow);
    ok(J([gone, here]) === '[[false,false],[true,true]]' && stood === tall && !drawn(w, 'create').length && w.list().length === tall + 1, 'one whose place is inside the list: in the rows, and no card is laid under a page\'s places; RED (laid): the list grows. A list laid anew meanwhile learns nothing', { gone, here, stood, tall, red: w.list().length });
    const bare = await open(100), none = await come(bare, require(copy('no-made', [["(word === 'home' && made ? MADE.learnAbove(session, made, here) : false)", 'false']])));
    ok(J(none) === '["home"]' && Object.keys(bare.session._artifacts).length === 3 && !told.length, 'RED (not handed on): the file written above is in no list', { none, rows: Object.keys(bare.session._artifacts).length });
    // the walk's half, off the hub, less by one rule each
    const walk = (M = mod(MADE), recs = TIDE) => { const k = new M.WalkMade({ backend: 'claude', cwd: CWD }); let b = 0; for (const r of recs) { k.reads(JSON.parse(J(r)), b); b += Buffer.byteLength(J(r)) + 1; } return k; }, whole = async (k) => await finished(W, k) === all;
    const RED = (tag, from, to) => walk(MUT.load(MADE, changed(MADE, [[from, to]], tag), tag)), reds = { 'an item of somebody else\'s': RED('any-quote', 'if (o && !o.quote) this._fold', 'if (o) this._fold'), 'a helper\'s own record': RED('any-record', 'if (!record.parent_tool_use_id && !record.isSidechain) ops', 'ops'),
      'a path that is not whole': RED('no-folder', "o.cwd || this.cwd), key", "o.cwd || ''), key"), 'what the hub alone can read': RED('no-asks', 'if (part || quotes.length) this.asks.push', 'if (false) this.asks.push') }, red = {};
    for (const [name, k] of Object.entries(reds)) red[name] = await whole(k);
    ok(await whole(walk()) && Object.values(red).every((x) => x === false), 'the walk\'s own half gives the same rows; RED, each alone: an answer\'s quote taken unasked, a helper\'s record in the file, a path without its folder, the helpers not asked of', red);
    const far = walk().hand(Infinity).asks, many = walk(undefined, Array.from({ length: AF.MAX_ROWS + 200 }, (_, i) => writes(`toolu_m${i}`, at(`many/${i}.md`))(when(i)))).hand(0).rows;
    ok(far.length === 2 && far.every((x) => x.quotes.length === 1 && !x.message) && Object.keys(many).length === AF.MAX_ROWS && !!many[`:${at(`many/${AF.MAX_ROWS + 199}.md`)}`] && !many[`:${at('many/0.md')}`], 'no helper farther back than a whole load would read; and of more files than a list keeps, the newest', { far: far.map((x) => Object.keys(x)), many: Object.keys(many).length });
    // a stretch the file holds twice; and a file whose first change is the helper's, or stands in the rows that were kept
    const drafts = (s) => helper(path.join(path.dirname(SS.transcriptPathOf(s.claudeSessionId, CWD)), s.claudeSessionId, 'subagents'), 'a01', 'README.md', { agentType: 'general-purpose', description: 'Draft the brief', toolUseId: 'toolu_h1' });
    const own = chat(200, { 22: writes('toolu_r1', at('again.md')), 23: ends('toolu_r1'), 32: edits('toolu_r2', at('again.md')), 33: ends('toolu_r2'), 77: () => TIDE[77], 78: () => TIDE[78], 92: edits('toolu_r3', at('README.md')), 93: ends('toolu_r3') }), again = [...own.slice(0, 100), ...own.slice(20, 40), ...own.slice(100)];
    const both = await open(0, {}, again, drafts), part = await open(140, {}, again, drafts), brought = await come(part), says = (w, name) => { const r = row(w, name); return [r.kind, r.writes, r.edits]; }, same2 = async (k, by = N) => await finished(both, k, by) === rowsOf(both.session._artifacts);
    ok(J([says(both, 'again.md'), says(both, 'README.md')]) === '[["doc",1,1],["doc",1,1]]' && J(brought) === '["home",true]' && rowsOf(part.session._artifacts) === rowsOf(both.session._artifacts), 'a stretch the file holds twice is counted once; and a README that a helper wrote and the agent changed later is a document, as the whole load says', { both: [says(both, 'again.md'), says(both, 'README.md')], part: [says(part, 'again.md'), says(part, 'README.md')], brought });
    const LAST = MUT.load('src/normalizers.js', changed('src/normalizers.js', [['return AF.join(rows, await derive.end(), { sum: true });', 'return AF.merge(rows, await derive.end());']], 'by-the-last'), 'by-the-last'); LAST.setArtifactHelperSource(REG.helperOps, REG.helperPrefetch);   // stale-pins: kept — the red copy's own text
    const reds2 = [await same2(walk(MUT.load(MADE, changed(MADE, [['if ((!ops.length && !part) || this._again(record)) return;', 'if (!ops.length && !part) return;']], 'told-twice'), 'told-twice'), again)), await same2(walk(undefined, again), LAST)];
    ok(await same2(walk(undefined, again)) && J(reds2) === '[false,false]', 'off the hub the same; RED, each alone: the second place counted too, or the helper\'s part laid over the walk\'s as a later one', reds2);
    const before = AF.apply({}, { op: 'write', path: at('README.md'), host: '', at: when(5) }).rows, long2 = await open(140, { _artifacts: structuredClone(before) }, again, () => { }), came2 = await come(long2);
    ok(J(came2) === '["home",true]' && J(says(long2, 'README.md')) === '["doc",1,1]' && row(long2, 'README.md').firstAt === when(5), 'one that the kept rows know from before this file: it stays what it was made as', row(long2, 'README.md'));
    // what the hub is handed of a record: the helper door answers the same
    const cases = [TIDE[78], TIDE[83], TIDE[90], notice('toolu_w1', '')(when(91)), notice('toolu_h1')(when(92)), { ...notice('toolu_h1')(when(93)), origin: undefined }, ends('toolu_w2', 'Workflow launched. Run ID: wf_two', { tool_use_result: { agentId: 'a01' } })(when(94)), ends('toolu_h1', 'x', { tool_use_result: { agentId: 'a01' } })(when(95)), ends('toolu_h1')(when(96)), TIDE[0], TIDE[22], {}];
    const answer = async (r, door8 = DOOR) => { const runs = new Map([['toolu_w1', 'wf_tide']]), list = r ? await door8(r, { sessionId: W.conv, cwd: CWD, runs }) : []; return J([list, [...runs]]); }, differ = async (part) => { const out = []; for (const [i, r] of cases.entries()) if (await answer(r) !== await answer(part(r))) out.push(i); return out; };
    const HT = 'src/harnesses/helper-transcripts.js', deaf = MUT.load(HT, changed(HT, [["content: m ? m[0] : ''", "content: ''"]], 'no-run'), 'no-run').claude, asked8 = cases.map((r) => !!DOOR.partOf(r)), read = await answer(TIDE[90]);
    ok(J(await differ(DOOR.partOf)) === '[]' && J(asked8) === J([1, 1, 1, 0, 1, 1, 1, 1, 0, 0, 0, 0].map(Boolean)) && read.includes('agent-w01.jsonl') && J(await differ(deaf.partOf)) === '[6]', 'of twelve kinds of record the hub is handed those that say something of a helper, and its door answers each as it answers the whole one; RED (a run\'s name left out): not the one that starts a run nobody named yet', { asked8, red: await differ(deaf.partOf) });
    world.on = false; const off = await open(100), quiet = await come(off); world.on = true;
    ok(J(quiet) === '[null]' && Object.keys(off.session._artifacts).length === 3, 'the switch off: nobody asks', quiet);
  } finally { REG.learnAbove = learn; REG.configure({ activeSessions: () => new Map(), asks: null, toSession: null, sessionMeta: null }); for (const s of LIVE.values()) clearTimeout(s._artifactsTimer); }
});

report();
