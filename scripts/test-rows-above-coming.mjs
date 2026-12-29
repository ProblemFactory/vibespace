#!/usr/bin/env node
// THE ROWS OF WHAT STANDS ABOVE A LIST, WHILE THEY ARE ON THEIR WAY (lane lg-vault-file; 主开发 r18345, r18380, row B-54e3) — in-process, over made-up claude transcripts: the other half of scripts/test-rows-above.mjs (主开发 r18632: one
// suite of ten seconds under load made two at its sections). No server, no browser, no vendor call:
//   §1 WHILE THEY ARE ON THEIR WAY: an older message has its door, and a press on it waits for its row; a turn that goes on, a search that lands up there, a floor and a history laid anew meanwhile
//   §2 A COMPACTION (row B-16b9): those above it that it did not carry over say so, whether the list knows of it, the walk alone, or it comes while they are on their way
//   §3 A CHAT THAT IS CLEARED (row B-8656): its rows are of the conversation before, and those on their way are laid no more
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import { createRequire } from 'node:module';
import v8 from 'node:v8';
import vm from 'node:vm';
import { checker } from './lib/check.mjs';
import { J, mod, SS, N, MUT, CWD, changed, typed, said, stampOf, when, uid, loaded, say, older, ask, bytesTo } from './lib/floor-hub.mjs';
import { hubOf, until } from './lib/attach-hub.mjs';
import { LOAD, WALK, world, wholeRows, answered, home, inPass } from './lib/rows-above.mjs';
import { sectionOf, ROWS, SOCKET, door, realCall, copy, RECS, FROM, SEEN, LATER, ANSWER, count, able, short, dry } from './lib/rows-above-press.mjs';

const require = createRequire(import.meta.url), { ok, report } = checker(), section = sectionOf(ok);
v8.setFlagsFromString('--expose-gc'); const gc = vm.runInNewContext('gc');

await section('§1 WHILE THEY ARE ON THEIR WAY', async () => {
  const id35 = (w) => `${w.sid}:u:${RECS[35].uuid}`, open = (S) => hubOf(S ? MUT.load(SOCKET, changed(SOCKET, [["require('./server/short-load.js')", `require(${J(S)})`]], 'its-own-load'), 'its-own-load') : undefined, { setting: (k) => (k === 'history.openNewest' ? world.on : undefined) })({ person: true }), DOOR = open();
  /** a list whose rows wait for `go()`: their ask stands at the reader's door by then, however long it took to come there (a machine under load: it came after the 40 ms that a leg gave it, and was counted as one more) */
  const waits = async (S = LOAD, make = short) => { const n = door.seen.length; let on; door.hold = new Promise((x) => { on = x; }); const w = await make(); Object.assign(w.session, { _fileCheckpoints: true, _fileCheckpointsFacts: { on: true, at: when(600) } }); await answered(w, { S }); const way = S.onWay(w.mm()); await until(() => door.seen.slice(n).some((q) => q.kind === 'rows')); return { w, way, go: async () => { door.hold = null; on(); return way; } }; };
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
  // …and where there was no room for them beside other walks (`crowded`: src/adapters/codex.js passTrim): the same; it is no word of this file
  const full9 = await (async () => { const v = await waits(), first = pressed(v.w); await some(); door.answer = async () => ({ crowded: true }); let word, said1; try { word = await v.go(); said1 = await first.came(); } finally { door.answer = null; } const next = await pressed(v.w).came(); return [word, said1.reason, said1.noRows === true, next.ok]; })();
  ok(J(full9) === '["crowded","rebuilding",false,true]', 'no room for them just now: the press that waited hears «still loading», and the next one has them', full9);
  // …and an older page that is read then offers it, as one that was read on their way does: a press on it asks (round of 12-29)
  const door9 = async () => { const v = await waits(); door.answer = async () => ({ crowded: true }); try { await v.go(); } finally { door.answer = null; } const p9 = (await older(v.w, 20, 60, false)).messages.filter((m) => m.role === 'user'), all = p9.length > 5 && p9.every((m) => m.inRows === true && !('rowAt' in m)); return [all, (await pressed(v.w).came()).ok]; };
  const offers = await door9(), hoped = LOAD.hoped; let blank; LOAD.hoped = (mm) => !!LOAD.onWay(mm); try { blank = await door9(); } finally { LOAD.hoped = hoped; }
  ok(J(offers) === '[true,true]' && J(blank) === '[false,true]', 'they found no room, and an older page is read: its messages have their button, and a press brings them; RED (asked of those on their way alone): no button, though the press would do', { offers, blank });
  // …and one that stays away: three presses ask, then none is told to try again; the next window's answer asks anew, and a press after it may
  const long = await (async () => { const v = await waits(), words = [], one = async () => { const r = await pressed(v.w).came(); words.push(r.noRows === true ? 'none' : r.reason); }, first = pressed(v.w); await some(); door.answer = AWAY; const n = door.seen.length; try { await v.go(); await first.came(); for (let i = 0; i < 5; i++) await one(); const asks = door.seen.length - n; door.answer = null; const back2 = await home(v.w), r = await pressed(v.w).came(); return [words, asks, back2, r.ok]; } finally { door.answer = null; } })();
  ok(J(long) === '[["rebuilding","rebuilding","none","none","none"],3,"home",true]', 'a reader that stays away: three presses ask, and what is said then is that none come; the next window\'s answer brings them all the same', long);
});

await section('§2 A COMPACTION', async () => {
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
  // …by whichever ask they come (主开发 r18625): the reader was away at the first, whose pages were handed such messages, and a press or the next window asks once more
  const AWAY = async () => { throw Object.assign(new Error('the reader is away (a stand-in)'), { code: 'EBUSY' }); }, recs60 = put(60, 50);
  const second = async (by, S = LOAD) => {
    let go; door.hold = new Promise((r) => { go = r; }); const w = await short(recs60); await answered(w, { S }); const mm = w.mm(), way = S.onWay(mm), of = [25, 35, 45, 55].map((l) => ({ l, id: `${w.sid}:u:${recs60[l].uuid}`, uuid: recs60[l].uuid }));
    for (const { id, uuid } of of) S.due(mm, { id, uuid }); door.answer = AWAY; door.hold = null; go(); let word; try { word = await way; } finally { door.answer = null; }
    const n = w.ops.length; await by(w, S, of[0].id); const told = w.ops.slice(n).filter((o) => o.subtype === 'compacted-away').flatMap((o) => o.data.ids); return [word, of.filter((c) => told.includes(c.id)).map((c) => c.l)];
  };
  const press2 = async (w, S, id) => { S.awaited(w.session, id); await S.onWay(w.mm()); }, window2 = (w, S) => home(w, { S }), FORGETS = require(copy('forgets', [["way = { word: 'way', done: null };", "way = { word: 'way', done: null }; told.delete(mm);"]]));
  const said2 = [await second(press2), await second(window2), await second(press2, FORGETS)];
  ok(J(said2) === '[["EBUSY",[25,35,45]],["EBUSY",[25,35,45]],["EBUSY",[]]]', 'the first ask failed: the pages that were handed such a message meanwhile are told behind the second one, a press\'s or a window\'s; RED (each ask with a list of its own): their buttons stand, and a press is refused', said2);
  // AND NOTHING OF A FAILED TRY STAYS (round 922): a first portion came, the reader went, and the ask that waits for a press keeps none of its rows
  const TABLE8 = mod('src/history-rows.js').HistoryRows, add = TABLE8.prototype.add, held8 = async (S = LOAD) => {
    const seen8 = []; let n = 0; TABLE8.prototype.add = function (part) { seen8.push(new WeakRef(this)); return add.call(this, part); };
    door.answer = async (payload, opts) => { if (n++) return AWAY(); const r = await realCall('convert', payload, opts); return { ...r, of: r.n + 1 }; };
    let w; try { w = await short(); await answered(w, { S }); const way = S.onWay(w.mm()); if (way) await way; } finally { door.answer = null; TABLE8.prototype.add = add; }
    for (let i = 0; i < 10 && seen8.some((r) => r.deref()); i++) { await new Promise((r) => setTimeout(r, 5)); gc(); }
    const left = seen8.filter((r) => r.deref()).length; S.awaited(w.session, `${w.sid}:u:${RECS[35].uuid}`); const back = S.onWay(w.mm()); return [seen8.length, left, back ? await back : null];
  };
  const none8 = await held8(), kept8 = await held8(require(copy('keeps-the-try', [['go: again(session, byte, ask)', 'go: () => bringRows(session, byte, ask)']])));   // stale-pins: kept — the red copy's own text
  ok(J(none8) === '[1,0,"home"]' && J(kept8) === '[1,1,"home"]', 'the rows of a try that failed are let go, and the next ask brings them all; RED (asked again from inside it): they stay as long as nobody presses', { none8, kept8 });
});

await section('§3 A CHAT THAT IS CLEARED', async () => {
  // the window goes on with a new conversation (row B-8656): what stands in the list is the one's before, and so is every row above it
  const clear = () => ({ type: 'system', subtype: 'vs_cleared', uuid: 'vscleared-next', of: 'next', before: { id: 'was', name: 'harbour' } }), shut = () => ({ type: 'system', subtype: 'compact_boundary', uuid: uid(), session_id: 's', compact_metadata: { trigger: 'auto', pre_tokens: 1000 } });
  const marked = (w) => { const rows = w.mm()._leftRows, all = rows.over([]); let n = 0; for (let i = 0; i < rows.n; i++) if (all.at(i).beforeClear) n++; return [n === rows.n, rows.n > 50]; };
  const w = await short(); await home(w); const had = [dry(w, 35).ok, marked(w)]; w.mm().processLive(clear()); const n = w.ops.length; w.mm().processLive(shut());
  const now = [dry(w, 35).reason, marked(w), w.ops.slice(n).filter((o) => o.subtype === 'compacted-away').length];
  ok(J(had) === '[true,[false,true]]' && J(now) === '["not-a-point",[true,true],0]', 'the rows that are here say so: no rewind goes to one, and a later compaction, of the new conversation, speaks of none of them', { had, now });
  const DOOR = hubOf(undefined, { setting: (k) => (k === 'history.openNewest' ? world.on : undefined) })({ person: true });
  const onWay = async (S) => { let on; door.hold = new Promise((y) => { on = y; }); const v = await short(); await answered(v, { S }); const way = S.onWay(v.mm()); return { w: v, go: () => { door.hold = null; on(); return way; } }; };
  const late = async (S) => { const { w: x, go } = await onWay(S); x.mm().processLive(clear()); const reqId = `rq-${uid()}`; DOOR.say({ type: 'rewind', sessionId: x.sid, msgId: `${x.sid}:u:${RECS[35].uuid}`, reqId, dryRun: true, lastSeenUuid: SEEN }); const word = await go(), r = await until(() => DOOR.frames.find((f) => f.reqId === reqId)); return [word, x.mm()._leftRows === null, r && r.reason]; };
  const right = await late(LOAD), DEAF = require(copy('deaf-to-a-clear', [[' && mm.recordsFromStart === false;', ';']])), wrong = await late(DEAF);
  ok(J(right) === '["left",true,"not-a-point"]' && J(wrong.slice(0, 2)) === '["home",false]', 'those on their way as it is cleared are laid no more, and a press on such a message hears that no rewind goes there, never «try again»; RED (the clear not asked): they stand above a conversation that never had them', { right, wrong });
});

report();
