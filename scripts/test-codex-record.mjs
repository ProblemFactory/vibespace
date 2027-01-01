#!/usr/bin/env node
// test-codex-record.mjs — FAST (in-process, node:sqlite over scratch files; no program, no hub): THE RECORD OF A CODEX CONVERSATION (src/codex-record.js, over src/codex-record-source.js, src/record-maker.js `lay`, src/record-state.js; row B-333c).
// What is right is what a window draws of the same files today: `CodexSessionMessages.raw()` with no running window's lines beside them, and `convertHistory`. Every leg holds the rows against those cards, each by its name, its turn and its digest.
//   ① every field of Codex's reader has its word in the state; two readings of one file under two names give the same cards
//   ② each world of scripts/lib/codex-worlds.mjs: made at once, a turn at a time, and as the file grows
//   ③ WHAT A LATER LINE DOES TO A CARD THAT LEFT: an end that comes hundreds of cards behind its call; the count of a turn that was cut; a helper's conversation, learned late; turns that an older Codex took back; a call whose row is cut
//   ④ taken back in Codex's own terminal; written anew above a place; nothing new; broken off at any write, that of the places that are none among them; compressed; a parent that is not there
//   ⑤ OVER THE HUB's TWO THREADS: a turn's end and an opening make it, no window is drawn from it; a conversation deleted goes, and with it the record of a branch that has its words; the list of files that say how a card is made
import { scratchDir, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { talk, textOf, nameOf, idOf } from './lib/codex-talk.mjs';
import { codexWorlds, codexRecords } from './lib/codex-worlds.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify, HOME = scratchDir('codex-record');
process.env.HOME = HOME; delete process.env.CODEX_HOME;   // BEFORE the product loads: its sessions are this scratch HOME's
const { S, F: NAMES, store, today, filesOf, some, one, WORLDS, A1, A2, A3, A4 } = codexWorlds({ REPO, HOME, require }), at = (f) => path.join(REPO, f), { DatabaseSync } = require('node:sqlite');
const REL = 'src/codex-record.js', NOW = require(at(REL)), FORM = require(at('src/record-form.js')), M = require(at('src/record-maker.js')), STATE = require(at('src/record-state.js')), { CodexMessageManager } = require(at('src/codex-message-manager.js')), read = (f) => fs.readFileSync(at(f), 'utf8');
const MC = mutantCopies('codex-record', REPO), open = (f) => { const db = new DatabaseSync(f); db.exec('PRAGMA journal_mode = WAL'); return db; };
const { over, whole, face, record, parted } = codexRecords({ REPO, HOME, require, MC, open });

console.log('① EVERY FIELD HAS ITS WORD');
{
  const words = STATE.WORDS.CodexMessageManager, mm = new CodexMessageManager('r'); mm.convertHistory(talk({ turns: 30 })); mm.injectPeerCard({ fromName: 'Ada', text: 'the tide is in' });
  const cls = read('src/codex-message-manager.js'), own = cls.slice(cls.indexOf('class CodexMessageManager')), written = (t) => [...t.matchAll(/this\.([A-Za-z_]\w*)\s*(?:=[^=>]|\+=|-=|\+\+|--|\|\|=)/g)].map((m) => m[1]);
  const lacks = [...new Set([...Object.keys(mm), ...written(own), ...written(read('src/message-window.js'))])].filter((k) => !words.has(k)); ok(!lacks.length && words.size > 80, `each of the ${words.size} fields that the reader and its list hold, or write, is in the table`, lacks);
  const T = [...talk({ turns: 9, ids: false }), ...talk({ from: 20, turns: 4, first: false })], body = (sid) => { const m = new CodexMessageManager(sid); m.convertHistory(T); return m.messages.map((c) => face(FORM.rowOf(c, { sessionId: sid }))); }; ok(J(body('r')) === J(body('another:window')) && body('r').some((f) => / own:/.test(f)), 'two readings under two names give the same cards, those of calls without a name too');
}

console.log('② EACH WORLD');
{
  const no = [], n = {}; for (const [word, files, ids] of WORLDS) for (const [id, more] of ids) {
    await store(files); const f = await filesOf(id, more), want = whole(today(id, more), id), a = record(id), b = record(id, { most: 1 }); await a.make(f); await b.make(f); n[word] = [want.length, a.last.stretches, b.last.stretches];
    const x = parted(a.rows(), want) || parted(b.rows(), want); if (x) no.push([word, x]);
  }
  ok(!no.length, `the rows are the cards of today's reading, made at once and a turn at a time (${Object.values(n).map((x) => x.join('/')).join(', ')}: cards, stretches)`, no.slice(0, 2));
}
/** one file, given in pieces: after each making the rows are those of today's reading of what stands there by then → the first difference */
async function grows(id, recs, cuts, { C = NOW, most, others = {}, name = nameOf(id), more, open = true } = {}) {
  const w = record(id, most ? { most } : {}), hows = []; let off = null;
  for (const n of [...cuts, recs.length]) { await store({ ...others, [name]: textOf(recs.slice(0, n)) }); await w.make(await filesOf(id, more), { C }); hows.push(w.last.how); const x = parted(w.rows(), whole(today(id, more), id, open)); if (x && !off) off = { at: n, x }; if (off) break; }
  return { w, off, hows };
}
{
  // each world, as the file that is written now grows; the files in front of it stand as they are
  const no = []; let n = 0, several = 0;
  for (const [word, files, ids] of WORLDS.slice(0, 15)) for (const [id, more] of ids) {
    const mine = Object.keys(files).filter((f) => NAMES.codexThreadIdOf(f) === id).sort(), name = mine[mine.length - 1], { [name]: text, ...others } = files, lines = text.split('\n').filter((l) => { try { return !!JSON.parse(l); } catch { return false; } }); if (Object.keys(others).length) several++;
    const recs = lines.map((l) => JSON.parse(l)), step = Math.max(3, Math.floor(lines.length / 23)), cuts = []; for (let k = 2; k < lines.length; k += step) cuts.push(k); const g = await grows(id, recs, cuts, { others, name, more }); n += g.hows.length; if (g.off || (recs.filter((r) => /^(?:task_complete|turn_context)$/.test(r.payload.type || r.type)).length > 6 && g.hows.slice(-3).some((h) => h === 'whole'))) no.push([word, g.off, g.hows]);
  }
  ok(!no.length && n > 120 && several > 5, `and as each file grows, after each of ${n} makings, ${several} of them conversations with other files beside it; past its first turns none begins anew`, no.slice(0, 2));
  const [, files, [[id, more]]] = WORLDS[11], name = Object.keys(files).find((f) => NAMES.codexThreadIdOf(f) === id), { [name]: text, ...others } = files, recs = text.split('\n').filter(Boolean).map((l) => JSON.parse(l)), TWICE = await grows(id, recs, [2, 5, 20, 40], { others, name, more, C: over('src/codex-record-source.js', 'if (rows.turns.some(([k, id]) => k >= led && told.has(id)))', 'if (false)', 'told-again-unseen') }); ok(!!TWICE.off, 'RED (a turn in front of the place that is told again behind it is not looked for): its cards stand twice', TWICE.off);
}

console.log('③ WHAT A LATER LINE DOES TO A CARD THAT LEFT');
{
  const id = idOf(20), put = (ms, type, payload) => ({ timestamp: new Date(ms).toISOString(), type, payload }), end = (recs) => Date.parse(recs[recs.length - 1].timestamp), T = (from, turns, o = {}) => talk({ id, from, turns, first: from === 1, ...o });
  const A = T(1, 2), far = T(3, 40), G = (n) => T(n, 1), t0 = end(A), t1 = end(far), LONG = 'x'.repeat(9000), turn = (ms, k, ...its) => [put(ms, 'event_msg', { type: 'task_started', turn_id: idOf(900 + k) }), put(ms + 1, 'turn_context', { turn_id: idOf(900 + k), model: 'stand-in-1', effort: 'high' }), ...its.map((x, i) => put(ms + 2 + i, ...x)), put(ms + Math.max(90, its.length + 5), 'event_msg', { type: 'task_complete', turn_id: idOf(900 + k) })];
  const call = (c, more = {}) => ['response_item', { type: 'function_call', name: 'exec_command', call_id: c, arguments: J({ cmd: 'sleep 9', ...more }) }], gives = (c, text) => ['response_item', { type: 'function_call_output', call_id: c, output: text }], helper = (name, c) => ['response_item', { type: 'function_call', name: 'spawn_agent', call_id: c, arguments: J({ task_name: name, message: 'sealed' }) }], learns = (path_, thread, n) => ['event_msg', { type: 'item_completed', item: { type: 'SubAgentActivity', id: `sa-${n}`, agent_thread_id: thread, agent_path: path_, kind: 'interacted' } }];
  const count = (n) => ['event_msg', { type: 'token_count', info: { total_token_usage: { input_tokens: n, output_tokens: 1, total_tokens: n + 1 }, last_token_usage: { input_tokens: 9, output_tokens: 1, total_tokens: 10 } } }], word = (text) => ['response_item', { type: 'message', role: 'assistant', content: [{ type: 'output_text', text }] }];
  const CASES = [
    ['an end that comes two hundred cards behind its call', [...A, ...turn(t0 + 100, 1, call('far'), word('it runs')), ...far.map((r) => r), ...turn(t1 + 500, 2, gives('far', 'it ended after all')), ...G(50)], ['src/record-state.js', 'return [...new Set(R.speaksOf(rec).filter(', 'return [...new Set([].filter(', 'nothing-is-wanted']],
    ['the same of a call whose row would be cut, kept whole for as long as it is open', [...A, ...turn(t0 + 100, 1, call('far', { text: LONG })), ...far, ...turn(t1 + 500, 2, gives('far', `${LONG} and its end`)), ...G(50)], ['src/record-maker.js', "all: all || (ownFile && c.status === 'pending')", 'all', 'an-open-call-is-cut'], null, false],
    ['a second word of a call whose row is cut', [...A, ...turn(t0 + 100, 1, call('far', { text: LONG }), gives('far', `${LONG} and its end`)), ...far, ...turn(t1 + 500, 2, gives('far', '')), ...G(50)], ['src/record-maker.js', 'return cut ? FORM.cutAs(r, cut) : r;', 'return r;', 'what-was-cut-is-forgotten']],
    ['the count of a turn that was cut before it came', [...A, ...turn(t0 + 100, 1, word('cut'), call('c1')).slice(0, -1), put(t0 + 195, 'event_msg', { type: 'turn_aborted', turn_id: idOf(901) }), ...turn(t0 + 200, 2, count(77777), word('on')), ...far], ['src/record-state.js', 'mm._uncounted = l.uncounted.map(c).filter(Boolean);', 'mm._uncounted = [];', 'nothing-is-uncounted']],
    ['a helper\'s conversation, learned long after its rows stand', [...A, ...turn(t0 + 100, 1, helper('study', 'sp1'), gives('sp1', J({ task_name: '/root/study' })), word('it is sent')), ...far, ...turn(t1 + 500, 2, learns('/root/study', idOf(77), 1)), ...G(50)], ['src/record-maker.js', 'if (q.helpers) {', 'if (false) {', 'helpers-are-not-reached']],
    ['a helper that is named by its answer a turn later', [...A, ...turn(t0 + 100, 1, helper('study', 'sp1')), ...turn(t0 + 300, 3, gives('sp1', J({ task_name: '/root/other' })), word('so it is called')), ...far], ['src/record-state.js', '[k, { ...x, row: c(x.msgId).collab.rows[i] }]', '[k, { ...x, row: { ...c(x.msgId).collab.rows[i] } }]', 'a-row-of-its-own']],
    ['fourteen turns that an older program took back, and two more', [...A, ...far, ...turn(t1 + 500, 2, ['event_msg', { type: 'thread_rolled_back', num_turns: 14 }]), ...G(50), ...turn(t1 + 60_000_000, 4, ['event_msg', { type: 'thread_rolled_back', num_turns: 2 }]), ...G(99)], ['src/record-maker.js', 'if (q.turns) {', 'if (false) {', 'turns-are-not-reached']],
    ['searches with no id, in the same words in each turn', T(1, 30, { orphans: true }), ['src/record-maker.js', ' || (ownFile && !!byNative.get(`own:${name}`, base))', '', 'a-call-takes-no-number']],
    ['commands that scripts ran: one that says no more than its command, one that prints a word of its own, one whose command goes on behind it, one whose output comes two turns later', T(1, 8, { scripts: true }), null, 'each'],
    ['the same of a file that says of no turn that it began, where a command of one turn has its end in the next', T(1, 7, { scripts: true, ids: false }), ['src/record-state.js', ' && mm._scripts.list.length === 0', '', 'a-place-inside-a-script'], 'each'],
    ['more turns taken back than there are', [...A, ...T(3, 30), ...turn(end(T(3, 30)) + 500, 2, ['event_msg', { type: 'thread_rolled_back', num_turns: 500 }]), ...G(50)], null],
  ];
  // a count that is read twice: a making falls between it and the end of the next turn, and the turn that it took back is longer than what goes with a place
  const big = turn(t0 + 100, 1, ['response_item', { type: 'message', role: 'user', content: [{ type: 'input_text', text: 'a long turn, please' }] }], ...Array.from({ length: 45 }, (_, k) => [call(`b${k}`), gives(`b${k}`, 'well'), word(`part ${k}`)]).flat()), back = [...A, ...big, put(t0 + 400, 'event_msg', { type: 'thread_rolled_back', num_turns: 1 }), ...G(50), ...G(51), put(end(G(51)) + 50, 'event_msg', { type: 'thread_rolled_back', num_turns: 1 }), ...G(52)], rolls = back.map((r, i) => [r, i]).filter(([r]) => r.payload.type === 'thread_rolled_back').map(([, i]) => i + 1);
  CASES.push(['a turn taken back by its number, and a making before the next one is over', back, ['src/record-maker.js', 'for (const x of counted) if (x.by > base) unstruck(x.its);', '', 'struck-for-good'], [rolls[0] - 1, rolls[0], rolls[0] + 4, rolls[0] + 20, rolls[1] - 1, rolls[1], rolls[1] + 3]]);
  for (const [label, recs, edit, cutsAt, openToo = true] of CASES) {
    const [rel, from, to, tag] = edit || [];
    const ends = recs.map((r, i) => [r, i]).filter(([r]) => /^(task_complete|turn_aborted)$/.test(r.payload.type)).map(([, i]) => i + 1), at1 = ends.slice(2, 5), cuts = cutsAt === 'each' ? recs.map((_, i) => i + 1).filter((n) => n > 20 && n < recs.length && n % 4 < 2) : cutsAt || [...at1, ends[ends.length - 3], ends[ends.length - 2]], g = await grows(id, recs, cuts), h = await grows(id, recs, [], { most: 1 });
    const red = rel ? await grows(id, recs, cuts, { C: over(rel, from, to, tag), open: openToo }) : null; ok(!g.off && !h.off && (!red || !!red.off), `${label}${red ? ' (RED without it)' : ''}`, { grown: g.off, once: h.off, red: red && !red.off ? 'the same' : undefined });
  }
}

{
  // a stretch may end where the program says that a turn is over and the reader is in the middle of something still: it goes on with the next one
  const id = idOf(21), recs = talk({ id, turns: 7, scripts: true, ids: false }), h = await grows(id, recs, [], { most: 1 }), red = await grows(id, recs, [], { most: 1, C: over(REL, 'while (n >= 0 && !is(places.get(held[n]))) n--;', '', 'an-end-that-is-none') }); ok(!h.off && !!red.off && h.w.last.stretches < 7, `a stretch that ends at no place is laid with the one behind it (${h.w.last.stretches} of 7 turns could be one). RED (taken for an end): rows are lost`, { off: h.off, n: h.w.last.stretches, red: !!red.off });
}

console.log('④ THE FILES MOVE');
{
  const C1 = NAMES.codexThreadIdOf(A1), w = record(C1), hows = []; let off = null; for (const ns of [[A1], [A1, A2], [A1, A2, A3], [A1, A2, A3, A4]]) { await store(some(...ns)); await w.make(await filesOf(C1)); hows.push(w.last.how); off = off || parted(w.rows(), whole(today(C1), C1)); }
  ok(!off && J(hows) === J(['whole', 'on', 'on', 'on']), `taken back three times in the program's own terminal: gone back into, and never made anew (${hows.join(', ')})`, { off, hows });
  // back behind more turns than it keeps places: made anew, and right
  const X = idOf(33), XT = talk({ id: X, turns: 9 }), cutAt = XT.findIndex((r, i) => r.payload.type === 'task_complete' && i > 30) + 1, byte = Buffer.byteLength(textOf(XT.slice(0, cutAt))), own2 = idOf(34, 7), deep = record(X); await store(one(X, textOf(XT))); await deep.make(await filesOf(X));
  const later = talk({ id: X, turns: 2, from: 60, base: { file: X, ordinal: cutAt, byte }, ordinal: cutAt }); await store({ ...one(X, textOf(XT)), [nameOf(X, own2, '2027-01-02T12-00-00')]: textOf(later) }); const two = await filesOf(X); await deep.make(two);
  ok(two.length === 2 && deep.last.how === 'whole' && !parted(deep.rows(), whole(today(X), X)) && deep.rows().length < 60, 'taken back behind more turns than it keeps places: made anew, and right', { n: two.length, last: deep.last, off: parted(deep.rows(), whole(today(X), X)) });
  const id = idOf(30), T = talk({ id, turns: 30 }), v = record(id), set = async (recs) => { await store(one(id, textOf(recs))); return filesOf(id); };
  await v.make(await set(T)); const first = v.made; await v.make(await filesOf(id)); const same = v.last.how; const low = T.map((r, i) => (i === 40 ? { ...r, timestamp: r.timestamp.replace(/\d{3}Z$/, '999Z') } : r)); await v.make(await set([...low, ...talk({ id, turns: 2, from: 31, first: false })]));
  ok(same === 'none' && v.last.how === 'on' && v.made === first, 'nothing new is nothing done; one line changed far above its places is not seen (LIMIT: a program only ever writes behind what stands)', [same, v.last.how]);
  const u = record(id), more = [...T, ...talk({ id, turns: 2, from: 31, first: false })], near = more.length - 5, other = [...more.map((r, i) => (i === near ? { ...r, payload: { ...r.payload, changed: true } } : r)), ...talk({ id, turns: 1, from: 33, first: false })]; await u.make(await set(more)); await u.make(await set(other));
  ok(u.last.how === 'on' && !parted(u.rows(), whole(today(id), id)), 'one changed in its last turn: gone back into an older place, and right again', [u.last, parted(u.rows(), whole(today(id), id))]);
  const anew = talk({ id, turns: 34, calls: 2 }); await v.make(await set(anew)); ok(v.last.how === 'whole' && v.made === first + 1 && !parted(v.rows(), whole(today(id), id)), 'another file under the same name: made anew, beside the one in force', v.last);
  // broken off at each of its writes: the file stands a step earlier, whole, and the next making goes on
  const B = talk({ id, turns: 12 }), long = [...B, ...talk({ id, turns: 8, from: 13, first: false })], k0 = record(id); await k0.make(await set(B)); const f = await set(long), want = whole(today(id), id); let seen = 0, k = 1, bad = null;
  const failing = (n) => (file) => { const db = open(file); return new Proxy(db, { get: (t, p) => { const v = Reflect.get(t, p, t); if (p === 'prepare') return (sql) => { const s = t.prepare(sql); return /^(INSERT|UPDATE|DELETE)/.test(sql) ? { run: (...x) => { if (typeof n === 'number' ? ++seen === n : n.test(sql)) throw Object.assign(new Error('the disk is full'), { code: 'SQLITE_FULL' }); return s.run(...x); } } : s; }; return typeof v === 'function' ? v.bind(t) : v; } }); };
  const src = k0.file(), dirOf = path.dirname(path.dirname(src)), again = () => { const to = path.join(HOME, 'broken', String(k)); fs.mkdirSync(path.join(to, path.basename(path.dirname(src))), { recursive: true }); fs.copyFileSync(src, path.join(to, path.relative(dirOf, src))); return to; };
  for (; k < 2000 && !bad; k += 7) { const dir = again(), how = { dir, stem: k0.stem, made: k0.made, files: f, conv: id, mark: 'a', most: 1 }; seen = 0; let threw = null; try { await NOW.make({ open: failing(k), ...how }); } catch (e) { threw = e.code; } const r = await NOW.make({ open, ...how }), db = open(path.join(dir, FORM.fileOf(k0.stem, r.made))), rows = db.prepare('SELECT * FROM card ORDER BY ord').all(); db.close(); fs.rmSync(dir, { recursive: true, force: true }); if (threw === null) break; if (threw !== 'SQLITE_FULL' || parted(rows, want) || r.how !== (threw ? 'on' : r.how)) bad = { k, threw, r, off: parted(rows, want) }; }
  ok(!bad && k > 100, `broken off at every seventh of its ${k} writes: the next making gives the same rows, from a place that stands`, bad);
  // …and where turns are told again behind a place (the last two: one alone stands right behind itself, and the walk knows it), the places in front of them are none: that goes in with the cards, or not at all
  const R0 = talk({ id, turns: 12 }), began = R0.findLastIndex((r, i) => i < R0.findLastIndex((x) => x.payload.type === 'task_started') && r.payload.type === 'task_started'), twice = [...R0, ...R0.slice(began).map((r, i) => ({ ...r, ordinal: R0.length + i, timestamp: new Date(Date.parse(R0.at(-1).timestamp) + 60_000 + i).toISOString() }))], k1 = record(id); await k1.make(await set(R0.slice(0, began - 20)));
  const was = J([k1.rows().map(face), k1.stops()]), f2 = await set(twice), WANT = whole(today(id), id), AFTER = over(REL, 'done: (cards) => { behind(); if (last && done) done(cards); }', "done: (cards) => { if (last && done) done(cards); db.exec('COMMIT'); behind(); db.exec('BEGIN'); }", 'behind-the-cards');
  const halfway = async (C) => { const to = path.join(HOME, 'half', String(++k)), file = path.join(to, path.basename(path.dirname(k1.file())), path.basename(k1.file())); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.copyFileSync(k1.file(), file); const how = { dir: to, stem: k1.stem, made: k1.made, files: f2, conv: id, mark: 'a' }; let threw = null; try { await C.make({ open: failing(/^DELETE FROM stop WHERE ord < /), ...how }); } catch (e) { threw = e.code; } const look = () => { const db = open(file); try { return [db.prepare('SELECT * FROM card ORDER BY ord').all(), M.stopsOf(db)]; } finally { db.close(); } }, [rows, stops] = look(); const r = await C.make({ open, ...how }); return { threw, same: J([rows.map(face), stops]) === was, how: r.how, off: parted(look()[0], WANT) }; };
  const both = await halfway(NOW), split = await halfway(AFTER); ok(both.threw === 'SQLITE_FULL' && both.same && !both.off && split.threw === 'SQLITE_FULL' && !split.same, 'broken off at the write that takes those places away: the record stands as it was, and the next making is right. RED (behind the cards): the new cards stand, and the places that are none with them', { both, split });
  fs.rmSync(S.CODEX_SESSIONS_DIR, { recursive: true, force: true }); const gone = await v.make([{ fp: path.join(HOME, 'none.jsonl'), name: id, threadId: id }]); ok(gone.no === 'no-file' && gone.made === v.made, 'its file is not there: there is no making, and the record stands', gone);
}
{
  // packed by the program itself once it is old; and a branch whose parent's file is not there any more
  const zlib = require('node:zlib'), ZP = require(at('src/zst-plain.js')), K = NAMES.codexThreadIdOf(WORLDS[2][2][0][0]) || WORLDS[2][2][0][0], FORK = WORLDS[2][2][0][0]; void K;
  if (ZP.nodeUnpacks(process.version)) {
    const id = idOf(31), T = talk({ id, turns: 20 }), w = record(id); await w.make(await (async () => { await store(one(id, textOf(T))); return filesOf(id); })()); const before = J(w.rows().map(face)), f = (await filesOf(id))[0].fp;
    fs.writeFileSync(`${f}.zst`, zlib.zstdCompressSync(fs.readFileSync(f))); fs.rmSync(f); await w.make([{ fp: `${f}.zst`, name: id, threadId: id }]); ok(w.last.how === 'on' && w.last.file.endsWith('.zst') && J(w.rows().map(face)) === before, 'compressed: read from its copy, and nothing of it is made anew', w.last);
  } else ok(true, 'this Node unpacks nothing: the compressed file is not looked at');
  await store(WORLDS[2][1]); const R = await S.codexRecordFiles(FORK), all = record(FORK); await all.make(R.files); for (const x of R.files.slice(0, -1)) if (x.threadId !== FORK) fs.rmSync(x.fp); const C = require(at('src/adapters/codex.js')); C._resetRolloutIndexForTests(); await C.refreshCodexRolloutIndex();
  const less = await S.codexRecordFiles(FORK), part = record(FORK, { gap: less.gap }); await part.make(less.files); const want = whole(today(FORK), FORK), first = part.rows()[0]; want[0] = { ...want[0], name: first.name, ts: first.ts, rev: first.rev };   // (a window gives that line the time of its reading)
  ok(!R.gap && R.files.length > 1 && !!less.gap && less.files.length < R.files.length && !parted(part.rows(), want) && part.rows()[0].body.includes('earlier'), 'a branch whose parent\'s file is not there: its own turns, and where it begins it says that something is missing, as a window does', { files: [R.files.length, less.files && less.files.length], off: parted(part.rows(), want) });
}

{
  // IN THE INDEX a list names no file: packed, filed away, or with another one behind it, it is no file that «has less than was read of it»
  const STORE = 'src/record-store.js', NOWS = require(at(STORE)), zlib = require('node:zlib'), ZP = require(at('src/zst-plain.js')), held = (f, { held: h = false } = {}) => { const db = new DatabaseSync(f); db.exec(`${h ? 'PRAGMA locking_mode = EXCLUSIVE; ' : ''}PRAGMA journal_mode = WAL; PRAGMA secure_delete = ON`); return db; };
  const run = async (St, k) => {
    const C1 = NAMES.codexThreadIdOf(A1), st = St.create({ open: held, dir: path.join(HOME, 'folder', String(k)) }), D = require(at('src/server/deleted-list.js')).digestOf, ask = (conv, files, whose = {}) => ({ program: 'codex', conv, who: D(conv), whose: { conv, ...whose }, mark: 'm', where: { files, conv, by: 'rollout' } });
    await store(some(A1, A2)); await st.make(ask(C1, await filesOf(C1))); const several = st.missing(), id = idOf(35); await store(one(id, textOf(talk({ id, turns: 4 })))); let [f] = await filesOf(id);
    if (ZP.nodeUnpacks(process.version)) { fs.writeFileSync(`${f.fp}.zst`, zlib.zstdCompressSync(fs.readFileSync(f.fp))); fs.rmSync(f.fp); f = { ...f, fp: `${f.fp}.zst` }; } await st.make(ask(id, [f], { from: [D(idOf(36))] })); const packed = st.missing(); fs.rmSync(f.fp); const gone = st.missing(), who = st.whose(), went = st.dropWho([D(idOf(36))]); st.close();
    return { gone: [several.gone.length, packed.gone.length, gone.gone.length], lists: [packed.lists.map((x) => x.conv), gone.lists.map((x) => x.conv)], parent: who.includes(D(idOf(36))), went: went.length };
  };
  const g = await run(NOWS, 1), AS = await run(MC.load(STORE, anchored(read(STORE), 'if (list) delete r.file; if (list && was', 'if (list && was', 'as-one-file'), 'as-one-file'), 2);
  ok(J(g.gone) === '[0,0,0]' && !g.lists[0].includes(idOf(35)) && g.lists[1].includes(idOf(35)) && g.parent && g.went === 1 && AS.gone[0] + AS.gone[1] > 0, 'the index names no file for a list: packed, or of several files, it is none that has less than was read; one whose last file does not stand where it stood is asked about; and it says whose words it has beside its own. RED (as one file)', { g, red: AS.gone });
  // a drive that gives no answer is asked nothing, on the hub's own thread
  const DOOR = require(at('src/mount-door.js')), was = DOOR.blocked, NAME2 = 'src/codex-session-store.js', asks = async (St) => { let n = 0; const real = {}; for (const k of ['existsSync', 'statSync', 'openSync', 'readSync', 'lstatSync']) { real[k] = fs[k]; fs[k] = (...x) => { n++; return real[k](...x); }; } DOOR.blocked = (p) => String(p).startsWith(HOME) || null; try { const r = await St.codexRecordFiles(idOf(37)); return [r.no || 'files', n]; } finally { DOOR.blocked = was; Object.assign(fs, real); } };
  await store(one(idOf(37), textOf(talk({ id: idOf(37), turns: 2 })))); const quiet = await asks(S), LOUD = await asks(MC.load(NAME2, anchored(read(NAME2), "if (places.flat().some((f) => fileStorageHung(f))) return { no: 'storage' };", '', 'asked-last'), 'asked-last')); ok(J(quiet) === '["storage",0]' && LOUD[1] > 0, 'a drive that gives no answer: «not now», and no file call is made on the hub\'s thread. RED (asked last): it waits', { quiet, red: LOUD });
  const twice = [await S.codexRecordFiles(idOf(37)), await S.codexRecordFiles(idOf(37))]; ok(twice[0].files.length === 1 && twice[0] === twice[1], 'and the heads are read once for as long as nothing moved', null);
}

console.log('⑤ OVER THE HUB\'S TWO THREADS');
{
  const REC = require(at('src/server/conversation-record.js')), LIST = require(at('src/server/deleted-list.js')), DATA = path.join(HOME, 'hub', 'data'), BUF = path.join(DATA, 'session-buffers'), live = new Map(), lines = []; fs.mkdirSync(BUF, { recursive: true });
  const own = REC.create({ dataDir: DATA, buffersDir: BUF, place: () => ({ dir: path.join(HOME, 'hub', 'db') }), isGone: () => false, log: (l) => lines.push(l) }); REC.install(own);
  const FORK = WORLDS[2][2][0][0], PARENT = NAMES.codexThreadIdOf(A1); await store(WORLDS[2][1]);
  const ask = (id) => REC.ofEnded({ backend: 'codex', conv: id, cwd: '/srv/stand-in', name: 'A talk' }), a = await own.make(ask(FORK)), b = await own.make(ask(PARENT)), rows = await (async () => { const { file } = await own.find({ program: 'codex', conv: FORK, folder: '' }), db = new DatabaseSync(file, { readOnly: true }); try { return db.prepare('SELECT * FROM card ORDER BY ord').all(); } finally { db.close(); } })(), want = whole(today(FORK), FORK);
  ok(a.how === 'whole' && b.how === 'whole' && !parted(rows, want), 'asked for a conversation that nobody runs, by its name alone: the files are found, and its rows are today\'s cards', { a, n: [rows.length, want.length], lines });
  const s = { mode: 'chat', backend: 'codex', backendSessionId: PARENT, cwd: '/srv/stand-in', forkedFrom: [] }; live.set('w-1', s); const w = REC.whoseOf(s, live); ok(!!w && w.conv === PARENT && w.list() === null && w.by === 'rollout' && w.folder === '' && !REC.keepsOf('codex') && REC.whoseOf({ ...s, host: 'h1' }, live) === null, 'one that runs has one too, which is laid beside its list once that is drawn (scripts/test-record-check.mjs ⑤), and no window is drawn from it; one of another machine has none', w);
  const gone = await own.drop([{ program: 'codex', conv: PARENT }]), left = [await own.find({ program: 'codex', conv: PARENT, folder: '' }), await own.find({ program: 'codex', conv: FORK, folder: '' })]; ok(gone.n >= 1 && left.every((x) => x === null), 'the parent is deleted: its record goes, and that of the branch, which has its words', { gone, left });
  await own.stop(); void LIST;
  // its files go outside of VibeSpace: no row of the list has it then, and no window shows it, so what was read of it goes at the next look
  const own3 = REC.create({ dataDir: DATA, buffersDir: BUF, place: () => ({ dir: path.join(HOME, 'hub', 'db') }), isGone: () => false, log: (l) => lines.push(l), asOpened: (x) => REC.ofEnded({ backend: x.program, conv: x.conv, cwd: x.cwd, name: x.name }), ours: { keep: async () => { throw new Error('nothing of it is written anywhere else'); }, copies: async () => [] } }); REC.install(own3);
  const STAY = idOf(41), GOES = idOf(42); await store({ ...one(STAY, textOf(talk({ id: STAY, turns: 2 }))), ...one(GOES, textOf(talk({ id: GOES, turns: 2 }))) }); for (const c of [STAY, GOES]) await own3.make(ask(c)); const where = async (c) => !!(await own3.find({ program: 'codex', conv: c, folder: '' })), stood = [await where(STAY), await where(GOES)];
  const filed = path.join(HOME, '.codex', 'archived_sessions'); fs.mkdirSync(filed, { recursive: true }); const [fs1] = await filesOf(STAY), [fs2] = await filesOf(GOES); fs.renameSync(fs1.fp, path.join(filed, path.basename(fs1.fp))); fs.rmSync(fs2.fp); const CX = require(at('src/adapters/codex.js')); CX._resetRolloutIndexForTests(); await CX.refreshCodexRolloutIndex();
  await own3.look(async () => () => undefined); const after = [await where(STAY), await where(GOES)], found = !(await S.codexRecordFiles(STAY)).no; ok(J(stood) === '[true,true]' && after[0] === found && after[1] === false, `one whose file is gone for good goes; one that the program only filed away ${found ? 'stays' : 'is not found there by this hub, and goes too'}`, { stood, after, found, lines }); await own3.stop();
  const src = read('src/record-worker.js'), listOf = (k) => new RegExp(`const ${k} = '([^']*)'`).exec(src)[1].split(' ').filter(Boolean), HAS = new Set([...listOf('READERS'), ...listOf('ROLLOUT_READERS')]);
  const { Worker } = require('node:worker_threads'), loaded = await new Promise((yes, no) => { const x = new Worker(`const { parentPort, workerData: d } = require('node:worker_threads'), { DatabaseSync } = require('node:sqlite'); (async () => { await require(d.at + '/src/codex-record.js').make({ open: (f) => new DatabaseSync(f), dir: d.dir, stem: 'ab'.repeat(16), files: d.files, conv: d.conv, mark: 'a' }); parentPort.postMessage(Object.keys(require.cache)); })();`, { eval: true, workerData: { at: REPO, dir: path.join(HOME, 'loads'), files: ['a', 'b'].map((k, i) => { const f = path.join(HOME, `loads-${k}.jsonl`), T1 = talk({ id: idOf(40), turns: 10, from: 1 + 20 * i }); fs.writeFileSync(f, textOf(T1)); return { fp: f, name: k, threadId: idOf(40), ...(i ? {} : { untilOrdinal: 60 }) }; }), conv: idOf(40) } }); x.on('message', (m) => { x.terminate(); yes(m); }); x.on('error', no); });
  ok(require(at('src/harnesses')).get('codex').refusalOf === require(at('src/harnesses/model-refusals.js')).codexRefusalOf, 'the reader that the maker builds is handed what the hub hands it');
  const SRC = path.join(fs.realpathSync(REPO), 'src') + path.sep, its = loaded.filter((f) => f.startsWith(SRC)).map((f) => f.slice(SRC.length)), BYTES = new Set('fd-close.js read-exact.js zst-plain.js read-once.js server/own-lines-store.js sock-path.js discovery-facts.js cli-identity.js proc-identity.js'.split(' ')), lacks = its.filter((f) => !HAS.has(f) && !BYTES.has(f)), dead = [...listOf('ROLLOUT_READERS')].filter((f) => !its.includes(f)); ok(!lacks.length && !dead.length && its.length > 30, `each of the ${its.length} files that the reader loads stands in the list by which a record of another version is known, or makes nothing of a card`, { lacks: lacks.join(' '), dead });
}
report();
