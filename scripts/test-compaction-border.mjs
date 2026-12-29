#!/usr/bin/env node
// WHERE «REWIND TO HERE» ENDS: A COMPACTION (row B-16b9; lane lg-vault-file, 主开发 r18529) — in-process, over made-up claude transcripts: the product's own load and live feed, its floor, its older pages, its two doors of a rewind
// and the page's own methods. No server, no browser, no vendor call:
//   §1 WHOM A COMPACTION CARRIED OVER (src/rewind-cut.js carriedOver): every spelling of a boundary
//   §2 A LOAD says of each message whether the program still holds it, whatever the file is like
//   §3 A COMPACTION WHILE IT RUNS says the same, once, and of no message the program has not read
//   §4 A MESSAGE THAT LEFT THE LIST (a floor) says it by its row, and so does its card on an older page
//   §5 A PRESS on one that is gone is refused by name BEFORE A FILE IS TOUCHED
//   §6 NO BUTTON STANDS ON IT, and an open page takes it away as the compaction comes: in the window, on the older pages, on one still on its way; the compaction's card says why
// The real program matches a target by the first 24 characters of its id (measured, r16548); the made-up ids here share them, and nothing here is handed to it.
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { El } from './lib/chat-window-stand.mjs';
import { J, CWD, mod, MUT, LIVE, changed, chat, typed, uid, when, stampOf, loaded, say, older, cut } from './lib/floor-hub.mjs';
import { Page, viewWithout, hub, idle, world, opened, up, recs } from './lib/floor-page.mjs';
import { ChatRenderers } from '../src/lib/chat-renderers.js';

const require = createRequire(import.meta.url), { ok, report } = checker(), CUT = 'src/rewind-cut.js', DOOR = 'src/rewind-door.js', LOAD = 'src/normalizers.js', MANAGER = 'src/message-manager.js';
const C = mod(CUT), ONCE = mod('src/read-once.js'), RQ = mod('src/server/rewind-requests.js'), FD = mod('src/server/rewind-files-door.js'), HUMAN = { kind: 'human' };
const section = async (title, f) => { console.log(title); try { await f(); } catch (e) { ok(false, `${title}: threw`, String((e && e.stack) || e).slice(0, 700)); } };
const copy = (rel, tag, edits) => MUT.write(rel, changed(rel, edits, tag), tag, { esm: false });

// ── a conversation: forty records whose messages of the person stand on the lines 0, 5 … 35; a compaction; twenty more, two hours later ──
const later = (recs, minutes) => recs.map((r) => ({ ...r, timestamp: new Date(Date.parse(r.timestamp) + minutes * 60000).toISOString() }));
const boundary = (t, meta = {}, more = {}) => ({ parentUuid: null, isSidechain: false, userType: 'external', cwd: CWD, sessionId: 'f2000000-0000-4000-9000-00000000c0de', version: '2.1.354', type: 'system', subtype: 'compact_boundary', uuid: uid(), ...stampOf(t), content: 'Conversation compacted', isMeta: false, level: 'info', compactMetadata: { trigger: 'auto', preTokens: 1000, ...meta }, ...more });
const summary = (t) => ({ ...typed(t, 'This session is being continued from a previous conversation that ran out of context.'), isCompactSummary: true, isVisibleInTranscriptOnly: true });
const ids = (recs, from, to) => recs.slice(from, to).map((r) => r.uuid);
/** as files of today say it (seen: 主开发 r18529): the names, the stretch beside them; none of those is written again */
const names = (recs, from, to) => ({ preservedSegment: { headUuid: recs[from].uuid, anchorUuid: 'the-summary', tailUuid: recs[to - 1].uuid }, preservedMessages: { anchorUuid: 'the-summary', uuids: ids(recs, from, to), allUuids: ids(recs, from, to) } });
const HEAD = () => chat(40), TAIL = () => later(chat(20), 120);
const talk = (meta, { more = {}, again = [] } = {}) => { const head = HEAD(), b = boundary(when(100), typeof meta === 'function' ? meta(head) : meta, more); return [...head, b, summary(when(100)), ...again.map((i) => head[i]), ...TAIL()]; };
const isSum = (m) => /^This session is being continued/.test(m.content[0].text || '');
/** the lines of the person's messages that are said to be gone · and of those that are not */
const people = (w) => w.list().filter((m) => m.role === 'user' && !isSum(m)), lineOf = (w, m) => w.recs.findIndex((r) => r.uuid === m.uuid);
const gone = (w) => people(w).filter((m) => m.compacted === true).map((m) => lineOf(w, m)), stay = (w) => people(w).filter((m) => !m.compacted).length;
const FIVES = (from, to) => Array.from({ length: Math.ceil((to - from) / 5) }, (_, i) => from + 5 * i);

/** the file's boundary as the program's output spells it */
const stream = (b) => { const { compactMetadata: m = {}, timestamp, parentUuid, isSidechain, userType, cwd, sessionId, version, content, isMeta, level, ...rest } = b, p = m.preservedMessages; return { ...rest, session_id: 's', compact_metadata: { trigger: m.trigger || 'auto', pre_tokens: 1000, ...(p ? { preserved_messages: { anchor_uuid: p.anchorUuid, uuids: p.uuids, all_uuids: p.allUuids } } : {}) } }; };

await section('§1 WHOM A COMPACTION CARRIED OVER', async () => {
  const head = HEAD(), kept = ids(head, 30, 40), cards = head.map((r) => ({ uuid: r.uuid })), at = (meta, of = C, list = cards) => { const s = of.carriedOver({ type: 'system', subtype: 'compact_boundary', ...meta }, list); return s === null ? null : [...s].filter((u) => u !== 'the-summary'); };
  const n = names(head, 30, 40), snake = { preserved_segment: { head_uuid: kept[0], anchor_uuid: 'the-summary', tail_uuid: kept[9] }, preserved_messages: { anchor_uuid: 'the-summary', uuids: kept, all_uuids: kept } };
  const forms = {
    'the file\'s names': { compactMetadata: n }, 'the stream\'s names': { compact_metadata: snake },
    'the longer list alone': { compactMetadata: { preservedMessages: { allUuids: kept } } }, 'an older program\'s first and last': { compactMetadata: { preservedSegment: n.preservedSegment } }, '…on the stream': { compact_metadata: { preserved_segment: snake.preserved_segment } },
  };
  const got = Object.fromEntries(Object.entries(forms).map(([k, m]) => [k, J(at(m)) === J(kept)]));
  ok(Object.values(got).every(Boolean), `every spelling of a boundary names the same ten records (${Object.keys(forms).length})`, got);
  const blocks = [...cards.slice(0, 39), { uuid: kept[9], id: 'one block' }, { uuid: kept[9], id: 'the next one' }], stretch = { compactMetadata: { preservedSegment: n.preservedSegment } };
  ok(at(stretch, C, blocks).length === 10 && J(at(stretch, C, [...cards.slice(0, 39), { uuid: null }])) === J(kept.slice(0, 9)), 'a stretch whose last record is two cards, or none: it goes to its end', [at(stretch, C, blocks).length]);
  ok(at(stretch, C, cards.slice(0, 20)) === null && J(at({ compactMetadata: { trigger: 'manual' } })) === '[]' && J(at({})) === '[]', 'a stretch whose first record no card wears: whom it kept is not known (null); a boundary that names nobody kept nobody');
  const plain = { type: 'system', subtype: 'compact_boundary', uuid: uid() }, whose = [plain, { ...plain, isSidechain: true }, { ...plain, parent_tool_use_id: 'toolu_1' }, { ...plain, historical: true }, { ...plain, subtype: 'status' }].map((r) => C.isBoundary(r));
  ok(J(whose) === '[true,false,false,false,false]', 'a helper\'s own boundary, in its file or on the stream, and one that the stream repeats are none of the conversation\'s', whose);
});

await section('§2 A LOAD', async () => {
  const over = async (recs, opts) => { const w = await loaded(recs, { live: false, ...opts }); return [gone(w), stay(w)]; };
  const bad = [], check = async (name, recs, want, opts) => { const got = await over(recs, opts); if (J(got) !== J(want)) bad.push([name, got, want]); };
  const NAMED = talk((h) => names(h, 30, 40)), BARE = talk({});
  await check('ten records named, none of them written again', NAMED, [FIVES(0, 30), 2 + 4]);
  await check('an older program\'s stretch', talk((h) => ({ preservedSegment: names(h, 30, 40).preservedSegment })), [FIVES(0, 30), 6]);
  await check('nobody named', BARE, [FIVES(0, 40), 4]);
  await check('the answer to a question named, and not the question', talk((h) => names(h, 31, 40)), [FIVES(0, 35), 5]);
  await check('a stretch that begins with a record of no card', talk({ preservedSegment: { headUuid: uid(), tailUuid: uid() } }), [[], 12]);
  await check('no compaction', [...HEAD(), ...TAIL()], [[], 12]);
  await check('a helper\'s own', talk({}, { more: { isSidechain: true } }), [[], 12]);
  // two of them: what the first one kept is gone with the second, which kept others
  const mid = later(chat(20), 120), twice = (() => { const head = HEAD(); return [...head, boundary(when(100), names(head, 30, 40)), summary(when(100)), ...mid, boundary(when(200), names(mid, 10, 20)), summary(when(200)), ...later(chat(10), 240)]; })();
  await check('two compactions', twice, [[...FIVES(0, 40), 42, 47], 2 + 2]);
  // the first of the two is heard late, after the second (a bridge that stood still): the load met it
  const lateOne = async (by, recs = twice) => { const w = await loaded(recs, { live: false, ...(by ? { by } : {}) }), was = [gone(w), stay(w)]; w.mm().processLive(stream(recs.find((r) => r.subtype === 'compact_boundary'))); return [was, [gone(w), stay(w)]]; };
  const FORGETS = require(copy(LOAD, 'the-last-alone', [["require('./rewind-cut.js'); // PURE (row B-16b9)", `require(${J(copy(CUT, 'the-last-alone', [['met = records.filter(isBoundary).map((r) => r.uuid)', 'met = []']]))}); // PURE (row B-16b9)`]])), one2 = await lateOne(), forgot = await lateOne(FORGETS);
  ok(J(one2[0]) === J(one2[1]) && forgot[1][1] < forgot[0][1], 'an older boundary that comes once more behind a newer one judges nobody; RED (the load tells its last one alone): messages the program holds are said to be gone', { one2, forgot });
  // …and where the newer one names a stretch that is not found: whom that kept is not known, and the older one says nothing of those behind it
  const dim = twice.map((r, i) => (r.subtype === 'compact_boundary' && i > 40 ? { ...r, compactMetadata: { trigger: 'auto', preservedSegment: { headUuid: uid(), tailUuid: uid() } } } : r)), SILENT = require(copy(LOAD, 'an-unknown-one-unsaid', [["require('./rewind-cut.js'); // PURE (row B-16b9)", `require(${J(copy(CUT, 'an-unknown-one-unsaid', [['  if (!held) return { border, met, held };\n', '  if (!held) return null;\n']]))}); // PURE (row B-16b9)`]])), dim2 = await lateOne(undefined, dim), unsaid = await lateOne(SILENT, dim);
  ok(dim2[0][0].length === 0 && J(dim2[0]) === J(dim2[1]) && unsaid[1][0].length > 0, 'the same where the newer one\'s stretch is not found; RED (such a load tells of none it met): the older one judges those behind the newer', { dim2, unsaid });
  // a list that begins inside its file: above the compaction, and behind it
  await check('a list that begins at line 20', NAMED, [[20, 25], 6], { from: 20 });
  await check('a list that begins behind it', NAMED, [[], 4], { from: 42 });
  ok(bad.length === 0, 'in ten files of this kind and that, exactly the messages that no program holds any more say so', bad);
  // a message the program was handed a moment ago: the output ring has it and the stamp of its record's id, the file no line of it yet
  const fresh = uid(), RING = [{ type: 'user', message: { role: 'user', content: 'and the buoy?' }, msgId: 'w-fresh', ...stampOf(when(300)), _fromWebui: true }, { type: 'frame_stamp', msg_id: 'w-fresh', cli_uuid: fresh }], LATE = [...NAMED, ...RING];
  const sent = async (by) => { const w = await loaded(LATE, { live: false, lines: false, ...(by ? { by } : {}) }), m = people(w).find((x) => x.uuid === fresh); return [gone(w).filter((l) => l >= 0), !!m && m.compacted === true]; };
  const HASTY = require(copy(LOAD, 'of-no-line', [["require('./rewind-cut.js'); // PURE (row B-16b9)", `require(${J(copy(CUT, 'of-no-line', [["  cards.forEach((m, i) => { if (m && m.role === 'user' && m.uuid && !above.has(m.uuid) && !(i < line && (m.queueState === 'unconfirmed' || m.queueState === 'undelivered'))) held.add(m.uuid); });\n", '']]))}); // PURE (row B-16b9)`]])), kept = await sent(), hasty = await sent(HASTY);
  ok(J(kept) === J([FIVES(0, 30), false]) && hasty[1] === true, 'a message handed to the program, of which the file has no line yet: held; RED (only what the file has behind it is held): gone', { kept, hasty });
  // a stretch written a second time behind the compaction (files of an older program): the list draws each record at its first place, above it
  const AGAIN = talk({}, { again: [30, 31, 32, 33, 34, 35, 36] }), once = (all) => ONCE.listFacts(all, new Set(all.slice(42, 49)), { whole: true });
  const two = await over(AGAIN, { records: once }), DEAF = require(copy(LOAD, 'passed-over-unread', [["require('./rewind-cut.js'); // PURE (row B-16b9)", `require(${J(copy(CUT, 'passed-over-unread', [['  for (const id of again || []) held.add(id);\n', '']]))}); // PURE (row B-16b9)`]])), deaf = await over(AGAIN, { records: once, by: DEAF });
  ok(J(two) === J([FIVES(0, 30), 6]) && J(deaf) === J([FIVES(0, 40), 4]), 'records written again behind it, whose second place the list passes over: the program holds them; RED (those places not asked): they are said to be gone', { two, deaf });
  const MUTE = require(copy(LOAD, 'a-load-says-nothing', [['if (last) mm.compactAway(last);', '']])), mute = await over(NAMED, { by: MUTE });
  ok(J(mute) === J([[], 12]), 'RED (a load that does not ask): none says it', mute);
  const byName = talk((h) => ({ preservedMessages: names(h, 30, 40).preservedMessages })), NAMELESS = require(copy(LOAD, 'names-unread', [["require('./rewind-cut.js'); // PURE (row B-16b9)", `require(${J(copy(CUT, 'names-unread', [['const named = p ? [p.uuids, p.allUuids, p.all_uuids]', 'const named = p ? []']]))}); // PURE (row B-16b9)`]])), read2 = [await over(byName), await over(byName, { by: NAMELESS })];
  ok(J(read2) === J([[FIVES(0, 30), 6], [FIVES(0, 40), 4]]), 'the names alone say it; RED (not read): the messages the program would take are said to be gone', read2);
});

await section('§3 A COMPACTION WHILE IT RUNS', async () => {
  const live = async (as = null) => {
    const head = HEAD(), w = await loaded(head, { live: false }), mm = w.mm(), b = stream(boundary(when(100), names(head, 30, 40)));
    if (as) mm.compactAway = as.MessageManager.prototype.compactAway;
    // one whose record's id was not said yet: the wrapper says it as it hands the message over, on the road the boundary came by, so the program gets this one behind the boundary; and one that was handed over and is not read yet
    mm.processLive({ type: 'user', message: { role: 'user', content: 'and the bell?' }, msgId: 'w-late', timestamp: new Date(when(50)).toISOString(), _fromWebui: true });
    mm.processLive({ type: 'user', message: { role: 'user', content: 'and the lamp?' }, msgId: 'w-waits', timestamp: new Date(when(51)).toISOString(), _fromWebui: true });
    const [late, waits] = ['w-late', 'w-waits'].map((id) => mm.messageIndex.get(mm.userMessageIds.get(id)));
    mm.processLive({ type: 'frame_stamp', msg_id: 'w-waits', cli_uuid: uid() }); mm._floatMsg(waits);
    mm.processLive(b); mm.processLive({ type: 'user', uuid: uid(), session_id: 's', parent_tool_use_id: null, isSynthetic: true, message: summary(when(100)).message });
    const first = gone(w), told = w.ops.filter((o) => o.op === 'meta' && o.subtype === 'compacted-away').map((o) => o.data.ids.map((id) => lineOf(w, mm.messageIndex.get(id)))); mm.processLive({ type: 'frame_stamp', msg_id: 'w-late', cli_uuid: uid() });
    const next = typed(when(140), 'go on'); w.recs.push(next); say(w, next); mm.processLive(b);   // the same boundary, once more
    const after = people(w).find((m) => m.uuid === next.uuid);
    return { first, told, late: [!!late.uuid, late.compacted === true], waits: [!!waits.uuid, waits.compacted === true], next: [!!after, !!after && after.compacted === true] };
  };
  const got = await live(), as = (tag, edits) => MUT.load(MANAGER, changed(MANAGER, edits, tag), tag);
  ok(J(got.first) === J(FIVES(0, 30)) && J(got.told) === J([FIVES(0, 30)]), 'the stream\'s boundary marks what a load of the file would: all it does not name; and the pages are told which', got);
  // the commonest: a message sent while nothing ran opens the very turn that compacts first. Its record stands above the boundary, which does not name it: the program holds it no longer, and a load of the same file says the same
  const opens = await (async () => {
    const head = HEAD(), b = boundary(when(100), names(head, 30, 40)), own = typed(when(60), 'and the bell?'), later2 = await loaded([...head, own, b, summary(when(100))], { live: false }), w = await loaded(head, { live: false }), mm = w.mm();
    mm.processLive({ type: 'user', message: own.message, msgId: 'w-idle', timestamp: own.timestamp, _fromWebui: true }); mm.processLive({ type: 'frame_stamp', msg_id: 'w-idle', cli_uuid: own.uuid }); mm.processLive(stream(b)); w.recs = [...head, own];
    return [w, later2].map(gone);
  })();
  ok(J(opens[0]) === J([...FIVES(0, 30), 40]) && J(opens[1]) === J(opens[0]), 'a message that opened the very turn that compacted, and that the boundary does not name, is gone too, as a load of the same file says', opens);
  // a /compact the person typed: the program writes that message behind the boundary (recorded: scripts/fixtures/claude-cli/2.1.358-terminal-rewinds.json), so it holds it. Live its id was said before
  const typedOne = async (Of = null) => {
    const head = HEAD(), b = boundary(when(100), { ...names(head, 30, 40), trigger: 'manual' }), own = typed(when(60), '/compact'), asLoaded = await loaded([...head, b, summary(when(100)), own], { live: false }), w = await loaded(head, { live: false }), mm = w.mm();
    if (Of) mm._processSystem = Of.MessageManager.prototype._processSystem;
    mm.processLive({ type: 'user', message: own.message, msgId: 'w-own', timestamp: own.timestamp, _fromWebui: true }); mm.processLive({ type: 'frame_stamp', msg_id: 'w-own', cli_uuid: own.uuid }); mm.processLive(stream(b)); w.recs = [...head, own];
    return [w, asLoaded].map(gone);
  };
  const byHand = await typedOne(), judgedToo = await typedOne(as('the-command-too', [['      if (own) held.add(own);\n', '']]));
  ok(J(byHand) === J([FIVES(0, 30), FIVES(0, 30)]) && J(judgedToo[0]) === J([...FIVES(0, 30), 40]), 'a /compact typed by the person is held by the compaction it asked for, as it comes and in a load alike; RED (it is judged like the others): its button goes till the next load', { byHand, judgedToo });
  // one of which nobody knows whether it arrived («Not confirmed»), said before the compaction
  const doubt = async () => { const head = HEAD(), w = await loaded(head, { live: false }), mm = w.mm(); mm.processLive({ type: 'user', message: { role: 'user', content: 'and the oar?' }, msgId: 'w-doubt', timestamp: new Date(when(50)).toISOString(), _fromWebui: true }); mm.processLive({ type: 'frame_stamp', msg_id: 'w-doubt', cli_uuid: uid() }); mm._stampQueueChip('w-doubt', 'unconfirmed', false); const m = mm.messageIndex.get(mm.userMessageIds.get('w-doubt')), was = [m.queueState, m.compacted === true]; mm.processLive(stream(boundary(when(100), names(head, 30, 40)))); return [...was, m.compacted === true]; };
  const S = { id: 's', role: 'user', uuid: uid(), summary: true }, U = (queueState) => ({ id: uid(), role: 'user', uuid: uid(), ...(queueState ? { queueState } : {}) }), rows5 = [U('unconfirmed'), U('undelivered'), U(), S, U('unconfirmed')], recs5 = [boundary(when(100), {}), { type: 'user', uuid: S.uuid }], heldOf = (Of) => { const h = Of.heldBehind(recs5, rows5).held; return rows5.map((m) => h.has(m.uuid)); };
  const LAX = MUT.load(CUT, changed(CUT, [[" && !(i < line && (m.queueState === 'unconfirmed' || m.queueState === 'undelivered'))", '']], 'whoever-has-no-record'), 'whoever-has-no-record'), unsure = [await doubt(), heldOf(C), heldOf(LAX)];
  ok(J(unsure) === '[["unconfirmed",false,true],[false,false,true,true,true],[true,true,true,true,true]]', 'one that is «Not confirmed» and stands above the compaction is offered no more, as it comes and in a load; one with no word against it is held, and so is one said behind; RED (a load holds whoever has no record): they are offered', unsure);
  // …and the program shows it after all, behind that compaction (row B-4f35): it has it, and the pages are told
  const shown = async (Of = null) => {
    const head = HEAD(), w = await loaded(head, { live: false }), mm = w.mm(), u = uid(), message = { role: 'user', content: 'and the oar?' };
    if (Of) mm._claimWebuiCopy = Of.MessageManager.prototype._claimWebuiCopy;
    mm.processLive({ type: 'user', message, msgId: 'w-oar', webui_copy: true, cliUuid: u, timestamp: new Date(when(50)).toISOString(), _fromWebui: true }); mm.processLive({ type: 'frame_stamp', msg_id: 'w-oar', cli_uuid: u }); mm._stampQueueChip('w-oar', 'unconfirmed', false, 'link'); mm.processLive(stream(boundary(when(100), names(head, 30, 40))));
    const m = mm.messageIndex.get(mm.userMessageIds.get('w-oar')), was = m.compacted === true, n = w.ops.length; mm.processLive({ type: 'user', uuid: u, session_id: 's', parent_tool_use_id: null, message });
    return [was, m.compacted === true, m.queueState || null, w.ops.slice(n).some((o) => o.op === 'edit' && o.id === m.id && o.fields.compacted === false)];
  };
  const late5 = [await shown(), await shown(as('still-in-doubt', [["      if (msg.compacted) { msg.compacted = false;", '      if (false) { msg.compacted = false;']]))];
  ok(J(late5) === '[[true,false,null,true],[true,true,null,false]]', 'one in doubt that the program shows behind the compaction is offered again; RED (the mark stays): its button comes back with the next load alone', late5);
  // the next one names others: what the last boundary names counts alone (measured)
  const twoLive = await (async () => { const head = HEAD(), w = await loaded(head, { live: false }), mm = w.mm(), ids2 = (o) => o.data.ids.map((id) => lineOf(w, mm.messageIndex.get(id))); mm.processLive(stream(boundary(when(100), names(head, 30, 40)))); const next = typed(when(140), 'go on'); w.recs.push(next); say(w, next); const held = [stay(w), gone(w).length]; mm.processLive(stream(boundary(when(200), names(w.recs, 40, 41)))); return [held, gone(w), stay(w), w.ops.filter((o) => o.subtype === 'compacted-away').map(ids2)]; })();
  ok(J(twoLive) === J([[3, 6], FIVES(0, 40), 1, [FIVES(0, 30), [30, 35]]]), 'a second compaction that names others: the two that the first one carried over are gone with it, and the pages are told of them', twoLive);
  ok(J([got.late, got.waits, got.next]) === '[[true,false],[true,false],[true,false]]', 'and no message the program reads behind it: one that had no record\'s id yet, one that waits unread, and what is said next, though the boundary is heard a second time', got);
  const eager = await live(as('unread-too', [['!live.has(m) && !isSummary(m)', '!isSummary(m)']])), twice = await live(as('heard-twice', [['    if (border && was.includes(border)) return;\n', '']]));
  ok(eager.waits[1] === true && twice.next[1] === true && twice.late[1] === true, 'RED (one that waits is judged too; a boundary heard twice judges twice): a message the program holds is said to be gone', { eager: eager.waits, twice: [twice.next, twice.late] });
});

await section('§4 A MESSAGE THAT LEFT THE LIST', async () => {
  const RECS = chat(400), AT = 150, border = () => stream(boundary(when(500), names(RECS, 140, 400)));   // 28 of the person's messages stand above line 140
  const run = async (first, as = null) => {
    const w = await loaded(RECS); if (as) w.mm().compactAway = as.MessageManager.prototype.compactAway;
    const steps = [() => cut(w, AT).ok, () => { w.mm().processLive(border()); return true; }], did = (first === 'cut' ? steps : steps.reverse()).map((f) => f());
    const page = (await older(w, 120, AT, true)).messages.filter((m) => m.role === 'user'), rows = w.mm()._leftRows, told = [];
    for (let i = 0; i < rows.n; i++) { const r = rows.over([]).at(i); if (r.role === 'user') told.push([lineOf(w, r), r.compacted]); }
    LIVE.delete(w.sid);
    return { did, said: new Set(w.ops.filter((o) => o.subtype === 'compacted-away').flatMap((o) => o.data.ids)).size, rows: told.filter(([, x]) => x).map(([l]) => l), all: told.length, list: gone(w), page: page.map((m) => [m.srcLine, m.inRows === true, m.compacted === true]) };
  };
  const want = { did: [true, true], said: 28, rows: FIVES(0, 140), all: 30, list: [], page: FIVES(120, 150).map((l) => [l, true, l < 140]) }, a = await run('cut'), b = await run('border');
  ok(J(a) === J(want) && J(b) === J(want), 'a compaction behind a floor, or a floor behind a compaction: the row says it, and the older page\'s card by its row', { a, b });
  const deaf = await run('cut', MUT.load(MANAGER, changed(MANAGER, [['ids = this._leftRows ? this._leftRows.compactAway(held) : [];', 'ids = [];']], 'rows-not-told'), 'rows-not-told'));
  ok(deaf.rows.length === 0 && deaf.page.every(([, , x]) => !x), 'RED (the rows are not told): none of them says it', deaf);
});

await section('§5 A PRESS', async () => {
  const RECS = chat(200), AT = 60, wrote = (w) => w.wrote.map((x) => x.request.subtype + (x.request.dry_run ? ' dry' : ''));
  const ready = async () => {
    const w = await loaded(RECS); w.wrote = []; w.was = new Map(people(w).map((m) => [lineOf(w, m), m.id]));
    Object.assign(w.session, { mode: 'chat', pty: { write: (s) => { w.wrote.push(JSON.parse(s)); } }, _fileCheckpoints: true, _fileCheckpointsFacts: { on: true, at: when(-10) } });
    cut(w, AT); w.mm().processLive(stream(boundary(when(300), names(RECS, 180, 200)))); return w;
  };
  const w = await ready(), ask = (line, over = {}, Q = RQ) => { const r = Q.requestRewind({ session: w.session, msgId: w.was.get(line), lastSeenUuid: RECS[195].uuid, by: HUMAN, dryRun: true, ...over }); return r.ok ? ['yes', r.turns] : [r.reason, r.cls]; };
  const NO = ['compacted-away', 'cannot'], said = [ask(20), ask(100), ask(175), ask(180), ask(195)], pressed = ask(100, { dryRun: false });
  ok(J(said) === J([NO, NO, NO, ['yes', 4], ['yes', 1]]) && J(pressed) === J(NO) && wrote(w).length === 0, 'a message whose row alone stands, or its card, is refused by name at the question and at the press, and nothing is written; one that was carried over has its numbers', { said, pressed, wrote: wrote(w) });
  // the files' door: asked for both, or for the files alone, it hears the conversation's no first
  const files = async (choice, Q = FD, line = 100) => { const n = w.wrote.length, r = await Q.pressFiles({ session: w.session, msgId: w.was.get(line), lastSeenUuid: RECS[195].uuid, by: HUMAN, choice, conv: w.conv, dryMs: 40, pressMs: 40 }); return [r.ok, r.reason, wrote(w).slice(n)]; };
  const both = await files('both'), alone = await files('files'), confirm = await FD.filesConfirmOf({ session: w.session, msgId: w.was.get(100), by: HUMAN, dryMs: 40 });
  ok(J(both) === '[false,"compacted-away",[]]' && J(alone) === J(both) && confirm.ok === false && confirm.reason === 'compacted-away' && wrote(w).length === 0, '«files and conversation», and the files alone: refused before the program is asked about a file, and so is its question', { both, alone, confirm: [confirm.ok, confirm.reason] });
  const LATER = require(copy('src/server/rewind-files-door.js', 'asked-behind-the-judge', [["    const first = F.filesVerdict(f.row, f.msg, rewindStateOf(session), 'conversation'); if (!first.ok) return first;\n", '']])), judged = await files('files', LATER);
  ok(J(judged[2]) === '["rewind_files dry"]', 'RED (the files alone, judged behind the dry run): the program is asked about the files of a message it does not hold', judged);
  const door = copy(DOOR, 'the-old-verdict', [["  if (msg.compacted) return no('compacted-away');", '']]), q = copy('src/server/rewind-requests.js', 'the-old-verdict', [["require('../rewind-door.js')", `require(${J(door)})`]]), rules = copy('src/rewind-files.js', 'the-old-verdict', [["require('./rewind-door.js')", `require(${J(door)})`]]);
  const OLD = require(copy('src/server/rewind-files-door.js', 'the-old-verdict', [["requestRewind } = require('./rewind-requests.js')", `requestRewind } = require(${J(q)})`], ["const F = require('../rewind-files.js');", `const F = require(${J(rules)});`]])), old = [ask(100, {}, require(q)), await files('both', OLD)];
  ok(old[0][0] === 'yes' && old[0][1] > 15 && J(old[1][2]) === '["rewind_files dry"]', 'RED (the verdict of before): numbers for what the program does not hold, and it is asked about the files as well', old);
  LIVE.delete(w.sid);
});

await section('§6 THE BUTTON AND THE OPEN PAGES', async () => {
  const D = mod(DOOR), row = mod('src/backend-caps.js').capsOf('claude').checkpoints, card = { id: 'a', role: 'user', uuid: uid(), content: [{ type: 'text', text: 'light the lamp' }] };
  ok(D.rewindPointOf(row, card) && !D.rewindPointOf(row, { ...card, compacted: true }) && D.POINT_FIELDS.includes('compacted'), 'the button stands on a message of the person\'s, and on none that is gone; an edit that says so asks anew');
  // a menu that was open as the compaction came: its press says why, not that this is no message one can rewind to
  const press = (msg) => { const said = []; Page.prototype._rewindFromMessage.call({ _getSessionIds: () => ({ backend: 'claude' }), _sayRewindRefusal: (...x) => { said.push(x); } }, msg); return said; };
  ok(J(press({ ...card, compacted: true })) === '[["compacted-away","cannot"]]', 'a press from a menu that was open says that the agent has the message no longer', press({ ...card, compacted: true }));
  const patch = ChatRenderers.prototype.patchRewindBtn, wears = (el) => el.children.some((c) => c.classList.contains('chat-rewind-btn')), theirs = (p) => p.list.children.filter((el) => el._rawMsg?.role === 'user' && Number.isInteger(el._rawMsg.srcLine));
  /** a window over a list cut at line 100, three pages of the file's part above it drawn, a button on every message of the person's; one page more is on its way as the compaction comes, which carried the lines from 150 on over */
  const GONE = { tell: (w) => w.mm().processLive(stream(boundary(when(300), names(recs, 150, 200)))), stays: (line) => line >= 150, says: (m) => m.compacted === true };
  const scene = async (Of, { tell, stays, says } = GONE) => {
    const w = await world(100), p = await opened(Of, w, { map: null }); p.v._renderers.patchRewindBtn = (el, m) => patch.call({ backend: 'claude', sessionId: w.sid, addRewindBtn() { } }, el, m);
    for (let i = 0; i < 6 && !(theirs(p).some((el) => el._rawMsg.srcLine < 60)); i++) await up(p);
    const had = theirs(p); for (const el of had) el.appendChild(new El('button', 0, 'chat-rewind-btn'));
    let go, there; const wait = new Promise((r) => { go = r; }), read = new Promise((r) => { there = r; }), cards = p.list.children.length; hub.after = () => { there(); return wait; }; const way = up(p); await read;   // the hub has read that page, and its answer is not here
    tell(w); const now = had.map((el) => [el._rawMsg.srcLine, wears(el)]), stood = p.list.children.length;
    go(); hub.after = null; await way; await idle(); await new Promise((r) => setTimeout(r, 5));
    const came = theirs(p).filter((el) => !had.includes(el)); LIVE.delete(w.sid);
    return { drawn: [had.length > 15, had.some((el) => el.classList.contains('chat-gap-msg')), had.some((el) => !el.classList.contains('chat-gap-msg'))], wrong: now.filter(([line, on]) => on !== stays(line)), same: stood === cards, came: [came.length > 0, came.every((el) => says(el._rawMsg))] };
  };
  // the card of the compaction, opened
  const words = (over = {}) => { const r = Object.assign(Object.create(ChatRenderers.prototype), { backend: 'claude', sessionId: 's', _onRewind() { }, _canRewind: () => true, ...over }); return [r._rewindEndsHere(), r._renderNotificationMsg('the summary <b>', { label: 'Context compacted', note: r._rewindEndsHere() ? 'why <i>' : '', detail: 'the summary <b>' }).innerHTML]; };
  const [says, html] = words(), quiet = [{ backend: 'codex' }, { backend: 'opencode' }, { _canRewind: () => false }, { sessionId: 'sub-1' }, { _onRewind: null }].map((o) => words(o));
  ok(says && /<\/summary><p>why &lt;i&gt;<\/p><pre class="chat-hook-output">the summary &lt;b&gt;<\/pre>/.test(html) && quiet.every(([on, h]) => !on && !h.includes('<p>')), 'the compaction\'s card says it above its summary, where this view offers a rewind of a program that was measured: not of Codex, in a view that is read only, in a helper\'s', { html, quiet: quiet.map(([on]) => on) });
  const got = await scene(Page);
  ok(J(got) === J({ drawn: [true, true, true], wrong: [], same: true, came: [true, true] }), 'as the compaction comes the button goes from every message that is gone, in the window and on the older pages, and from no other; no card goes or comes; a page on its way brings them so', got);
  const DEAF = await viewWithout('deaf-to-it', [["    if (op.subtype === 'compacted-away') { this._applyCompacted(op.data); return; }\n", '']]), LATE = await viewWithout('not-the-page-on-its-way', [['    for (const met of this._gapOut || []) for (const id of ids) met(id, { compacted: true });\n', '']]);
  const deaf = await scene(DEAF), late = await scene(LATE);
  ok(deaf.wrong.length > 10 && late.came[1] === false, 'RED (the page passes the word over; or tells no page on its way): buttons the press refuses', { deaf: deaf.wrong.length, late: late.came });
  // …and the same word of messages whose rows did not come (`far`: src/server/short-load.js tellGone; 主开发 r19331): they stand above the list, and the agent may well have them
  const FAR = { tell: (w) => w.mm()._emit({ op: 'meta', subtype: 'compacted-away', data: { ids: [], far: recs.slice(0, 100).filter((r) => r.type === 'user').map((r) => `${w.sid}:u:${r.uuid}`) } }), stays: (line) => line >= 100, says: (m) => m.inRows === false && !m.compacted };
  const told = await scene(Page, FAR), unheard = await scene(await viewWithout('far-not-heard', [[' : far.has(el.dataset.gapId) ? { inRows: false } : null;', ' : null;']]), FAR), unsaid = await scene(await viewWithout('far-not-said', [['    for (const met of this._gapOut || []) for (const id of far) met(id, { inRows: false });\n', '']]), FAR);
  ok(J(told) === J({ drawn: [true, true, true], wrong: [], same: true, came: [true, true] }) && unheard.wrong.length > 5 && unsaid.came[1] === false, 'messages the hub has no row of after all: their button goes the same way, and nothing says that they were compacted; RED, each alone: it stays on the pages that are drawn; on the one on its way', { told, unheard: unheard.wrong.length, unsaid: unsaid.came });
});

report();
