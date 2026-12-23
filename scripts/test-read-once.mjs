#!/usr/bin/env node
// A RECORD IS READ ONCE, THE LOADED LIST (E8, the unit behind «two places of the file are two cards», its first commit; lane lg-vault-file, 主开发 r16296 /
// r16307) — in-process, over made-up claude transcripts: the product's own reader (src/session-store.js), its normalizer, its transcript service. A program that
// goes on with a conversation writes a stretch of its file a second time, record ids and all; the list showed the same words twice.
// THE JUDGE knows by its own making which lines are one record: each stands once, at its least line at or past the line the list begins at. THE SECOND WITNESS is a
// twin of the file that was never written again.
//   §1 THE RULE by itself (src/read-once.js)
//   §2 THE LIST at every line it may begin at, over the files below; the stamp of its begin is as it was; a call and its answer go together; what a passed place closed is closed
//   §3 A LEADING RUN that stands again below: gone above, it stays below
//   §4 THE STATUS: the newest record by its own time, whole and from the kept facts alike, those moved on and shortened too; a file never written again goes by its lines
//   §5 THE OUTPUT RING beside it: one card, what the ring alone holds behind the turn it was said in, and what it holds of above
//   §6 WHAT IS STILL OPEN, and what was answered behind the second place
//   §7 THE REWIND's DOOR counts what the twin counts, in a list that begins inside a stretch too, and names the question that was SAID last; a compaction's summary stands; a
//      rewind the program took back again is none; what is laid by a time in a list with a part from above its begin
//   §8 A PAIRED MACHINE's CONVERSATION shows every place, on the hub and on the agent: one window is one list
//   §9 THE REAL ROAD: the file warmed, grown and warmed again; two records are compared once, the calls are noted once
//   §10 RED COPIES: one line of the rule taken out, its section's cell turns
import { anchored } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const J = (x) => JSON.stringify(x);
const HOME = os.homedir(), CWD = path.join(HOME, 'work', 'harbour');
const ONCE = require(path.join(REPO, 'src/read-once.js')), SS = require(path.join(REPO, 'src/session-store.js')), TF = require(path.join(REPO, 'src/tail-facts.js'));
const N = require(path.join(REPO, 'src/normalizers.js')), { createMessageManager } = N, TOUCH = require(path.join(REPO, 'src/server/channel-touches.js')), { rewindPlanOf } = require(path.join(REPO, 'src/rewind-door.js')), { cutOf, lastSeenIdOf } = require(path.join(REPO, 'src/rewind-cut.js'));
const PASS = require(path.join(REPO, 'src/history-pass.js')), { createTranscriptService } = require(path.join(REPO, 'src/transcript-service.js')), CX = require(path.join(REPO, 'src/adapters/codex.js'));
const MUT = mutantCopies('read-once', REPO), read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');

// ── made-up records: line i is said at minute i; a copy keeps its record's time ──
let uN = 100, sN = 0;   // uN: past …-000000000001, the stream's stand-in for a record not written yet
const MIN = 60000, T0 = Date.UTC(2026, 11, 22, 6), when = (i) => new Date(T0 + i * MIN).toISOString();
// two ids differ in their FIRST part: the program knows the message a rewind names by the first 24 characters of its id (measured, 主开发 r16555)
const uid = () => `f2${(++uN).toString(16).padStart(6, '0')}-0000-4000-8000-${String(uN).padStart(12, '0')}`, sess = () => `f2000000-0000-4000-9000-${String(++sN).padStart(12, '0')}`;
/** WHO a record is: the judge's own knowledge, by the object; a copy is its record, other words are another */
const WHO = new WeakMap();
const mint = (rec) => { WHO.set(rec, `r${++uN}`); return rec; };
const again = (recs, change = (x) => x) => recs.map((r) => { const c = change(JSON.parse(J(r))); WHO.set(c, WHO.get(r)); return c; });
const who = (recs) => recs.map((r) => WHO.get(r) || `? ${J(r).slice(0, 80)}`);
const typed = (text) => mint({ type: 'user', uuid: uid(), message: { role: 'user', content: text } });
const agent = (mid, content, x = {}) => mint({ type: 'assistant', uuid: uid(), message: { id: mid, role: 'assistant', model: x.model || 'claude-one', content, ...(x.used ? { usage: { input_tokens: x.used, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, output_tokens: 5 } } : {}) } });
const said = (mid, text, x) => agent(mid, [{ type: 'text', text }], x);
const call = (mid, id, name = 'Bash', input = { command: `count ${id}` }, x = {}) => agent(mid, [{ type: 'tool_use', id, name, input }], x);
const result = (id, words = 'four') => mint({ type: 'user', uuid: uid(), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: words }] } });
const note = (words) => mint({ type: 'system', subtype: 'informational', uuid: uid(), content: words });
const bare = (words) => mint({ type: 'last-prompt', lastPrompt: words });   // a row with no id
/** A COMPACTION's own two lines, its boundary and its summary: the one writer of a stretch that was seen. Each with the fields the program writes around a record of the file: a boundary
 *  without one of them is read as the stream's, whose shape names neither its words nor its time, and draws a card «unknown fields» (round 649) */
const SUMS = new Set(), isSum = (m) => SUMS.has(m.uuid);
const around = (parentUuid) => ({ parentUuid, isSidechain: false, userType: 'external', cwd: CWD, sessionId: 'f2000000-0000-4000-9000-00000000c0de', version: '2.1.354' });
const compaction = () => { const b = mint({ ...around(null), type: 'system', subtype: 'compact_boundary', uuid: uid(), content: 'Conversation compacted', isMeta: false, level: 'info', compactMetadata: { trigger: 'auto', preTokens: 1000 } }), s = mint({ ...around(b.uuid), type: 'user', uuid: uid(), isCompactSummary: true, isVisibleInTranscriptOnly: true, message: { role: 'user', content: 'This session is being continued from a previous conversation that ran out of context.' } }); SUMS.add(s.uuid); return [b, s]; };
/** the file's times, laid where a line has none yet: a copy came with its record's */
const timed = (recs) => { recs.forEach((r, i) => { if (r.uuid && !r.timestamp) r.timestamp = when(i); }); return recs; };
/** ten records: a question, one message of words, a call, its result and more words, a question, the same again */
const stretch = (w) => {
  const M = `msg_${w}${++sN}`, C = `toolu_${w}${sN}`;
  return [typed(`${w}: raise the lamp`), said(`${M}a`, `${w}: raising.`), call(`${M}a`, C), result(C), said(`${M}a`, `${w}: it hangs.`), typed(`${w}: and the bell`), said(`${M}b`, `${w}: ringing.`), call(`${M}b`, `${C}b`), result(`${C}b`), said(`${M}b`, `${w}: it rang.`)];
};
const near = (w) => [typed(`${w}: what next?`), said(`msg_n${++sN}`, `${w}: this next.`)];
/** build(piece) with every copy made AFTER the times of what it copies are laid: pieces are laid in turn */
const file = (...pieces) => { const recs = []; for (const p of pieces) { recs.push(...(typeof p === 'function' ? p() : p)); timed(recs); } return recs; };
const FILES = {};
{
  const S = stretch('whole'); FILES['a stretch copied whole'] = file(near('a'), S, near('b'), () => again(S), near('c'));
  const S2 = stretch('part'); FILES['a copy that ends inside a message'] = file(near('d'), S2, near('e'), () => again(S2.slice(0, 7)), near('f'));
  const S3 = stretch('end'); FILES['a file that ends with the copy'] = file(near('g'), S3, near('h'), () => again(S3));
  const S4 = stretch('three'); FILES['three places'] = file(near('i'), S4, near('j'), () => again(S4), near('k'), () => again(S4.slice(5)), near('l'));
  // what was seen to differ between the two places of real records: the parent, the usage block, the envelope, an attachment's body
  const shell = (x) => { x.parentUuid = uid(); x.requestId = `req_${++sN}`; x.isSidechain = false; if (x.message && x.message.usage) x.message.usage = { input_tokens: 7 }; if (x.attachment) x.attachment = { type: 'hook_success', content: 'written anew' }; return x; };
  const S5 = stretch('dress'); S5.splice(4, 0, mint({ type: 'attachment', uuid: uid(), attachment: { type: 'hook_success', content: 'as it was' } }), note('a note of the program')); FILES['a copy in another envelope'] = file(near('m'), S5, near('n'), () => again(S5, shell), near('o'));
  // an id that comes back with other words is another record: both are shown
  const S6 = stretch('other'), swap = (at, words) => () => again(S6).map((c, i) => { if (i !== at) return c; c.message.content = typeof c.message.content === 'string' ? words : [{ type: 'text', text: words }]; return mint(c); });
  FILES['a copy with other words in it'] = file(near('p'), S6, near('q'), swap(6, 'other: ringing, said again.'), near('r'), swap(0, 'other: raise both lamps'));
  // rows with no id: one that stands in the stretch and is copied with it, one that is new inside the copy, one right before the copy, two alike side by side
  const S7 = stretch('rows'), inner = bare('raise the lamp'), pair = [bare('twice'), bare('twice')]; WHO.set(pair[1], WHO.get(pair[0]) + '′');
  const first = [...S7.slice(0, 3), inner, ...S7.slice(3, 6), ...pair, ...S7.slice(6)];
  FILES['rows with no id'] = file(near('s'), first, near('t'), [bare('before the copy')], () => { const c = again(first); c.splice(4, 0, bare('new inside the copy')); return c; }, near('u'));
  const S8 = stretch('mixed'); FILES['parts of a stretch, out of their order'] = file(near('v'), S8, near('w'), () => again(S8.slice(5)), near('x'), () => again(S8.slice(0, 5)));
  // messages whose last part is a call: a tail that begins in one begins, behind the cut, at that call's answer. Two calls in one message, answered one after the other
  const S9 = [typed('ends: raise the lamp'), said('msg_e1', 'ends: raising.'), call('msg_e1', 'toolu_e1'), result('toolu_e1'), said('msg_e2', 'ends: and the bell.'), call('msg_e2', 'toolu_e2'), call('msg_e2', 'toolu_e3'), result('toolu_e2'), result('toolu_e3'), said('msg_e4', 'ends: both hang.')];
  FILES['a message that ends with its call'] = file(near('A'), S9, near('B'), () => again(S9), near('C'));
  // a compaction that keeps its last turns: they stand again behind its own two lines, so the file ends with a question older than the words it goes on with
  const S10 = stretch('kept');
  FILES['a compaction that keeps its last turns'] = file(near('L'), S10, compaction(), () => again(S10.slice(5)));
}
/** …and each with a compaction before every stretch that is written again, said a second after all that stands above it */
const compacted = (recs) => {
  const out = [], met = new Set(); let top = '', inCopy = false;
  for (const r of recs) {
    if (r.uuid) {
      const old = met.has(WHO.get(r));
      if (old && !inCopy && !(out.at(-1).isCompactSummary)) { const pair = compaction(), at = new Date(Date.parse(top) + 1000).toISOString(); for (const c of pair) c.timestamp = at; out.push(...pair); }
      inCopy = old; met.add(WHO.get(r)); if (r.timestamp > top) top = r.timestamp;
    }
    out.push(r);
  }
  return out;
};
const APART = 'a copy with other words in it', SHORTER = Object.fromEntries(Object.entries(FILES).filter(([n]) => n !== APART).map(([n, recs]) => [`${n}; compacted`, compacted(recs)]));

// ── ONE READER over a tail of the file, as the product's rebuild hands it an entry ──
const BUF = path.join(HOME, 'buffers');
const sessionOf = (sid, buffer = '', x = {}) => ({ backend: 'claude', mode: 'chat', claudeSessionId: sid, backendSessionId: sid, cwd: CWD, buffer, clients: new Map(), ...x });
const startsOf = (recs) => { let b = 0; return recs.map((r) => { const s = b; b += Buffer.byteLength(J(r)) + 1; return s; }); };
const readerOf = (recs, { from = 0, buffer = '', by = SS, thinBy = TF, opts = {}, session = {}, thin = false, starts = startsOf(recs), end = null, handed = null } = {}) => {
  const messages = handed || recs.slice(from), sm = new by.SessionMessages(sessionOf(sess(), buffer, session), `s-${++sN}`, { buffersDir: BUF, permissionModes: ['default'], ...opts });
  sm._takenEntry = { messages: thin && !handed ? thinBy.thin(messages).list : messages, starts: starts.slice(from), spanStart: starts[from] || 0, spanEnd: end || starts.at(-1) + Buffer.byteLength(J(recs.at(-1))) + 1, ino: 1, dev: 1, ...(thin ? { thin: true } : {}) };   // `handed`: this very array, as the product hands one it kept (a thin one: made already)
  try { sm._ensureParsed(); } finally { sm._takenEntry = null; }
  return sm;
};
/** where the list begins: the first line kept, past the leading run the seam cuts */
const beginOf = (sm, from) => from + (sm._residentStart ? sm._residentStart.skipped : 0);
const blockOf = (r, type) => (r.message && Array.isArray(r.message.content) ? r.message.content.find((b) => b.type === type) : undefined);
/** THE JUDGE: the lines from the begin on, each record at its least one; an answer at its least one behind the call's. A row with no id has no place of its own:
 *  it is owed wherever it stands, but where it is the copy of a row that stands behind the same record's one place */
const owed = (recs, begin) => {
  const lines = recs.slice(begin), places = new Map(), one = new Map();
  lines.forEach((r, i) => { if (r.uuid) places.set(WHO.get(r), [...(places.get(WHO.get(r)) || []), i]); });
  for (const [w, at] of places) {
    const a = blockOf(lines[at[0]], 'tool_result'), asked = a ? lines.findIndex((r) => (blockOf(r, 'tool_use') || {}).id === a.tool_use_id) : -1;
    one.set(w, at.find((i) => i > asked) ?? at[0]);
  }
  const rowsOf = (i) => { const out = new Set(); for (let j = i + 1; j < lines.length && !lines[j].uuid; j++) out.add(WHO.get(lines[j])); return out; };
  let at = null;
  return lines.filter((r, i) => {
    if (r.uuid) { at = { w: WHO.get(r), i }; return one.get(at.w) === i; }
    return !(at && one.get(at.w) !== at.i && rowsOf(one.get(at.w)).has(WHO.get(r)));
  }).map((r) => WHO.get(r));
};
const cardsOf = (records, mm = createMessageManager('claude', 'once')) => { mm.convertHistory(records); return mm.tail(mm.total); };
/** the calls drawn as not answered, over the lists that begin at every line of `recs` (each call of the files above was answered); `late` = the lists that begin at an answer */
const leftOpen = (By, recs) => {
  const bad = []; let calls = 0, late = 0;
  for (let from = 0; from < recs.length; from++) {
    const sm = readerOf(recs, { from, by: By }), begin = beginOf(sm, from), tools = cardsOf(sm.raw()).filter((m) => m.role === 'tool');
    calls += tools.length; if (begin > from && blockOf(recs[begin], 'tool_result')) late++;
    if (tools.some((m) => m.status !== 'complete')) bad.push([from, begin, tools.map((m) => m.status)]);
  }
  return { bad, calls, late };
};
const line = (r) => J(r) + '\n';

try {
  fs.mkdirSync(BUF, { recursive: true });
  console.log('§1 the rule by itself');
  {
    ok(ONCE.placeOf([4, 9, 20], 0) === 4 && ONCE.placeOf([4, 9, 20], 5) === 9 && ONCE.placeOf([4, 9, 20], 9) === 9 && ONCE.placeOf([4, 9, 20], 21) === 4, 'a record\'s one place: the least at or past the list\'s begin, and its first line where none is');
    const A = said('msg_1', 'the words', { used: 5 }), is = (change) => ONCE.sameRecord(A, change(JSON.parse(J(A))));
    ok(is((x) => x) && is((x) => ({ ...x, parentUuid: 'p', requestId: 'q', message: { ...x.message, usage: null, model: 'claude-two', id: 'msg_9' } })), 'another parent, envelope, usage block, model or message id: the same record');
    ok(!is((x) => { x.message.content[0].text = 'the Words'; return x; }) && !is((x) => { x.message.content.push({ type: 'text', text: '' }); return x; }) && !is((x) => ({ ...x, uuid: uid() })) && !is((x) => ({ ...x, type: 'user' })) && !ONCE.sameRecord({ type: 'user', message: { content: 'a' } }, { type: 'user', message: { content: 'a' } })
      && !ONCE.sameRecord({ type: 'user', data: { uuid: 'x' } }, { type: 'user', data: { uuid: 'x' } }), 'other words, one block more, another id, another type, no id, an id of a nested record: not the same');
    ok(ONCE.sameRecord({ type: 'attachment', uuid: 'a', attachment: { content: 'x' } }, { type: 'attachment', uuid: 'a', attachment: { content: 'y' } }), 'an attachment\'s body is not compared');
    const deep = (n, end) => { let v = end; for (let i = 0; i < n; i++) v = [v]; return v; }, D = (end) => ({ type: 'user', uuid: 'd', message: { content: deep(200000, end) } });
    ok(ONCE.sameRecord(D(1), D(1)) && !ONCE.sameRecord(D(1), D(2)), 'a content nested two hundred thousand deep is compared to its end');
    const T = (t, w) => ({ w, ...(t ? { timestamp: when(t) } : {}) }), recs = [T(1, 'a'), T(5, 'b'), T(0, 'c'), T(2, 'd'), T(0, 'h'), T(5, 'e'), T(0, 'f'), T(3, 'g')], names = (l) => l.map((r) => r.w).join(''), twice = { again: true };
    ok(names(ONCE.inOwnTime(recs, twice)) === 'adgbchef' && names(ONCE.inOwnTime([T(0, 'x'), ...recs.slice(0, 2)], twice)) === 'xab', 'the order of the records\' own times: one that says none has the greatest said before it, equal times stand by the line', names(ONCE.inOwnTime(recs, twice)));
    ok(ONCE.inOwnTime(recs) === recs && names(ONCE.inOwnTime([T(4, 'n'), ...recs])) === 'adgnbchef', 'nothing written again (no record twice, none older than the list\'s first): the lines\' order, whatever the clock said; a record older than the first came from above it', names(ONCE.inOwnTime([T(4, 'n'), ...recs])));
    const flat = recs.slice(0, 2); ok(ONCE.inOwnTime(flat, twice) === flat, '…and a list whose times never fall is handed back itself');
    const all = { any: () => true, d: (r) => r.w === 'd', none: () => false }, whole = ONCE.newestBy(recs, all, twice), byLine = ONCE.newestBy(recs, all), w = ONCE.newestWalk(recs, all); let steps = 0; while (!w.look(2)) steps++;
    ok(J(whole) === J({ any: 6, d: 3, none: -1 }) && J(w.at) === J(whole) && steps >= 3, 'the newest of each kind by its time: of two of one time the later line; a kind nobody is: none; two at a time as all at once', { whole, at: w.at, steps });
    ok(J(byLine) === J({ any: 7, d: 3, none: -1 }) && J(w.last) === J(byLine), 'nothing written again: by its line', { byLine, last: w.last });
    // THE KEPT FACTS' QUESTION: which records may be the newest once others came behind and the front left. The judge asks every such list
    const TIMES = [0, 1, 2, 3], some = [], missed = [], idle = []; for (const a of TIMES) for (const b of TIMES) for (const c of TIMES) for (const d of TIMES) some.push([a, b, c, d]);
    for (const ts of some) {
      const mine = ts.map((t, i) => T(t, `m${i}`)), walk = ONCE.newestWalk(mine, { any: () => true }), held = new Set(), was = new Set(); walk.look();
      mine.forEach((_, i) => { if (walk.mayBe('any', i)) held.add(i); });
      for (const [front, k] of [[[], 0], [[], 1], [[], 2], [[], 3], [[0], 0], [[2], 0], [[9], 0]]) for (const back of [[], [0], [1], [3], [0, 2]]) {
        const list = [...front.map((t) => T(t, 'front')), ...mine.slice(k), ...back.map((t) => T(t, 'back'))];
        for (const rule of [twice, {}]) { const at = mine.indexOf(list[ONCE.newestBy(list, { any: () => true }, rule).any]); if (at >= 0) { was.add(at); if (!held.has(at)) missed.push({ ts, front, k, back, rule, at }); } }
      }
      for (const i of held) if (!was.has(i)) idle.push({ ts, i });
    }
    ok(missed.length === 0 && idle.length === 0, `${some.length} lists of four, each shortened, put behind another and gone on with: the newest is one that «may be», and each that «may be» is the newest of one of them`, { missed: missed.slice(0, 2), of: missed.length, idle: idle.slice(0, 2), idles: idle.length });
    ok(ONCE.isLong({ a: [{ b: '\u00e9'.repeat(ONCE.LONG_LINE / 2) }, 'x'] }) && !ONCE.isLong({ a: ['x'.repeat(ONCE.LONG_LINE)] }) && !ONCE.isLong(null), 'a record is past the bound by the bytes of its strings, not by their characters');
    // A LINE PAST THE BOUND is judged by nobody: shown wherever it stands
    const L = [typed('one'), typed('two'), typed('one')]; L[2].uuid = L[0].uuid;
    const over = (longAt) => ONCE.otherPlaces(L, [[0, 2]], { longAt });
    ok(over(() => false).size === 1 && over(() => false).has(L[2]) && over((i) => i === 2) === null && over((i) => i === 0) === null, 'a line past the bound is never passed over, and never the reason another is');
    const big = typed('x'.repeat(ONCE.LONG_LINE + 1)), B = file(near('D'), [big], near('E'), () => again([big]), near('F')), shown = who(readerOf(B).raw());
    ok(shown.length === B.length && owed(B, 0).length === B.length - 1, 'in the list such a line stands at its second place too', { shown: shown.length, lines: B.length });
    // BETWEEN TWO LINES THE FILE MAY HOLD WHAT NO READER KEEPS (a helper's lines): a short record before eight such MiB is a record like any other
    const S = FILES['three places'], gap = startsOf(S).map((b, i) => (i > 14 ? b + ONCE.LONG_LINE : b)), kept = readerOf(S, { starts: gap, end: gap.at(-1) + 10 });
    ok(J(who(kept.raw())) === J(owed(S, 0)), 'a short record with eight MiB of dropped lines behind it is judged by its own length: once', who(kept.raw()).length - owed(S, 0).length);
  }

  console.log('§2 the list, at every line it may begin at');
  {
    const at = { lists: 0, begins: 0, shown: 0, passed: 0 };
    for (const [name, recs] of Object.entries(FILES)) {
      const wrong = [], stamps = [];
      for (let from = 0; from < recs.length; from++) {
        const sm = readerOf(recs, { from }), all = readerOf(recs, { from, opts: { everyPlace: true } }), begin = beginOf(sm, from), have = who(sm.raw()), due = owed(recs, begin);
        at.lists++; at.shown += due.length; at.passed += recs.length - begin - due.length; if (begin > from) at.begins++;
        if (J(have) !== J(due)) wrong.push({ from, begin, more: have.filter((x) => !due.includes(x)).length, fewer: due.filter((x) => !have.includes(x)).length, n: [have.length, due.length] });
        if (J(sm._residentStart) !== J(all._residentStart) || SS.residentStartOf(sm.raw()) !== sm._residentStart) stamps.push(from);
        const page = new Set(sm.all()); if (J(who(sm.all())) !== J(who(sm.raw().filter((r) => page.has(r))))) wrong.push({ from, page: page.size });
      }
      ok(wrong.length === 0 && stamps.length === 0, `${name} (${recs.length} lines): each record once, at its least line past the begin, the stamp of the begin as it was`, { wrong: wrong.slice(0, 3), stamps: stamps.slice(0, 3) });
    }
    ok(at.begins > 20 && at.passed > 200, `a premise: ${at.lists} lists, ${at.begins} of them begin behind a leading run, ${at.passed} second places passed over`, at);
    // A CALL AND ITS ANSWER GO TOGETHER: whatever line the list begins at, no call that was answered is drawn as one still open
    const ends = leftOpen(SS, FILES['a message that ends with its call']), others = Object.values(FILES).map((recs) => leftOpen(SS, recs).bad.length);
    ok(ends.bad.length === 0 && ends.late >= 2 && ends.calls > 20 && others.every((n) => n === 0), `a list that begins at the answer of a call cut with its message (${ends.late} of them) shows the call's second place with its answer: no answered call is left open`, { bad: ends.bad.slice(0, 3), late: ends.late, calls: ends.calls, others });
    // THE SECOND WITNESS: the cards of the twin that was never written again
    const recs = FILES['a stretch copied whole'], twin = recs.filter((r, i) => i < 14 || i >= 24), mine = cardsOf(readerOf(recs).raw()), theirs = cardsOf(readerOf(twin).raw()), before = cardsOf(readerOf(recs, { opts: { everyPlace: true } }).raw());
    ok(J(mine.map((m) => [m.id, m.role, m.content])) === J(theirs.map((m) => [m.id, m.role, m.content])) && before.length > mine.length, `drawn, the ${mine.length} cards are the twin's own, by their ids and words (with every place shown there were ${before.length})`, { mine: mine.length, theirs: theirs.length, before: before.length });
    const other = FILES['a copy with other words in it'], texts = cardsOf(readerOf(other).raw()).map((m) => (m.content.find((b) => b.type === 'text') || {}).text).filter(Boolean);
    ok(['other: ringing.', 'other: ringing, said again.', 'other: raise the lamp', 'other: raise both lamps'].every((t) => texts.filter((x) => x === t).length === 1), 'an id that came back with other words: both are drawn, each once', texts.filter((t) => /ringing|raise/.test(t)));
    // THE LIMITS of a row with no id, as they are
    const S12 = stretch('field'), mark = bare('a row beside'), beside = [...S12.slice(0, 3), mark, ...S12.slice(3)], rowsShown = (change) => readerOf(file(near('Q'), beside, near('R'), () => { const c = again(beside); change(c); return c; })).raw().filter((r) => r.type === 'last-prompt').length;
    const shownRows = [rowsShown(() => {}), rowsShown((c) => { c[3].version = '2.0'; }), rowsShown((c) => { c.splice(4, 0, bare('a row beside')); })];
    ok(J(shownRows) === J([1, 2, 1]), 'the limits of a row with no id: copied with another field it is shown twice, and one that is new inside the copy but written exactly as one there is not shown', shownRows);
    // A STRETCH APPENDED BENEATH A LIST THAT STANDS: a window is open while the program makes the conversation shorter
    const grown = SHORTER['a stretch copied whole; compacted'], old = grown.slice(0, 14), stands = readerOf(old), was = who(stands.raw()), slim = (m) => [m.id, m.role, m.content], held = cardsOf(stands.raw()).map(slim), now = cardsOf(readerOf(grown).raw());
    ok(J(was) === J(who(old)) && J(who(stands.raw())) === J(was) && J(now.slice(0, held.length).map(slim)) === J(held) && now.length === held.length + 3 && isSum(now[held.length]), 'a stretch appended to a file whose list stands: each card of that list is the same in a list made anew, in its place; behind them the summary and what was said since', [held.length, now.length]);
    // THE LIMIT, as it is: a list that begins inside a stretch has the rest of it behind what was written between the two places, as before
    const cut = readerOf(recs, { from: 10 }), order = who(cut.raw()), b = order.indexOf(WHO.get(recs[12])), first = order.indexOf(WHO.get(recs[2]));
    ok(b === 0 && first > b, 'the limit: a list that begins inside a stretch has the part from above its begin behind what was written later: the file\'s order, each record once', { b, first });
  }

  console.log('§2b what follows an answer closes it, passed over or not');
  // a compaction in the middle of a turn, the next words an answer's: the list begins at the second question, whose second place stood between the first answer's and the next words
  const MID = [typed('mid: raise the lamp'), said('msg_w1', 'mid: raised.'), typed('mid: and the bell'), call('msg_w2', 'toolu_w2'), result('toolu_w2')], midRun = file(near('H'), MID, [note('the conversation was made shorter')], () => again(MID), [said('msg_w3', 'mid: it rings.')], near('I'));
  /** the words that are not drawn once each, over the lists that begin at every line */
  const unsaid = async (By, make = createMessageManager) => {
    const bad = [];
    for (let from = 0; from < midRun.length; from++) {
      const sm = readerOf(midRun, { from, by: By }), begin = beginOf(sm, from), due = midRun.slice(begin).filter((r) => r.type === 'assistant' && blockOf(r, 'text')).map((r) => blockOf(r, 'text').text), slow = make('claude', 'once'), quick = make('claude', 'once');
      await slow.convertHistoryAsync(sm.raw()); quick.convertHistory(sm.raw());
      for (const mm of [slow, quick]) { const have = mm.tail(mm.total).filter((m) => m.role === 'assistant').map((m) => m.content.filter((b) => b.type === 'text').map((b) => b.text).join('')); if (![...new Set(due)].every((t) => have.filter((x) => x === t).length === 1)) bad.push([from, begin, have]); }
    }
    return bad;
  };
  { const bad = await unsaid(SS); ok(bad.length === 0, 'an answer whose next line was passed over keeps its own words, and the words behind it get a card of their own: at every begin, in both conversions', bad.slice(0, 2)); }
  /** small lists, each record a name and its minute, `'` = its second place, passed over: the cases whose answer is not the one beside them */
  const aboveWrong = (Rule) => [
    ['a5 b4 c6', ''], ["a5 b4 c6 a5' b4'", ''], ["x5 y4 a6 b7 a6'", ''],                                   // a little out of their time at the begin; the stretch written again below; not of the stretch
    ['a50 b3 C4 d5', ''], ["a50 b3 c4 C5 b3' c4' d6", ''], ["a50 x3 C5 a50' d6", ''], ["a50 b3 a50' b3' d6", ''],   // a clock set back, and a compaction that is itself older than the list's first; no compaction at all
    ['a5 C7 b8 c2 d9', ''], ['a5 C7 b1 c8 d2 e9', 'b1'], ['a5 C7 h8 b1 c2 d9', 'b1 c2'],                       // the compaction's stretch ends at the first message said later than it, not at a row of another kind (h)
    ['a5 C7 b1 c2 d8', 'b1 c2'], ['C7 b1 c2 d8', 'b1 c2'], ['a5 b1 C7 d8', ''],                             // behind a compaction, whatever stands before it
    ["a5 b6 c1 a5'", 'c1'], ["a5 b6 c1 d3 a5' e8 d3'", 'c1 d3'],                                           // in one row with a second place; a row of them, one with a place further below
    ["a50 x3 a50' d6", 'x3 d6'], ['b6 c1 d2 e7', ''],                                                     // THE LIMITS, as they are, where no compaction stands before the second place: after a clock set back; begun between the two
  ].map(([list, due]) => {
    const met = new Map(), other = new Set(), recs = list.split(' ').map((w) => {
      const id = w.replace("'", ''), rec = { type: { C: 'system', h: 'attachment' }[w[0]] || 'user', ...(w[0] === 'C' ? { subtype: 'compact_boundary' } : {}), uuid: id, timestamp: when(+id.slice(1)) };
      if (met.has(id)) other.add(rec); met.set(id, rec); return rec;
    });
    const have = [...(Rule.factsOf(Rule.listFacts(recs, other)).above || [])].join(' '); return have === due ? null : [list, have, due];
  }).filter(Boolean);
  {
    const sm = readerOf(midRun, { from: 4 }), raw = sm.raw(), f = ONCE.factsOf(raw);
    ok(!!f && f.behind.size > 0 && ONCE.factsOf(raw.slice()) === null && ONCE.factsOf(readerOf(midRun.slice(0, 7)).raw()) === null && ONCE.factsOf(readerOf(midRun, { from: 4, opts: { everyPlace: true } }).raw()) === null, 'the list alone says where a place was passed over: a copy of it, a list that passed none and one that shows every place say nothing', f && [f.behind.size, f.above && f.above.size]);
    // …and a list that begins between a stretch's two places passes none over: it says which of its records came from above it, where a compaction stands between. One of a file never written again says nothing, nor does one that shows every place
    const recs = SHORTER['a stretch copied whole; compacted'], mid = readerOf(recs, { from: 8 }), g = ONCE.factsOf(mid.raw());   // from the middle of an answer: it begins, behind the cut, at line 12, the first of the two between the places
    ok(beginOf(mid, 8) === 12 && !!g && g.behind.size === 0 && g.above.size === 10 && mid.raw().length === recs.length - 12 && ONCE.factsOf(readerOf(recs.slice(0, 14), { from: 2 }).raw()) === null && ONCE.factsOf(readerOf(recs, { from: 8, opts: { everyPlace: true } }).raw()) === null, 'a list that begins between a stretch\'s two places says which of its records came from above it', g && [g.behind.size, g.above && g.above.size]);
    ok(ONCE.factsOf(readerOf(FILES['a stretch copied whole'], { from: 8 }).raw()) === null, 'the limit: begun there in a file with no compaction before the second place it says nothing (times alone are no word of it)');
    const wrong = aboveWrong(ONCE); ok(wrong.length === 0, 'WHO CAME FROM ABOVE a list\'s begin, by more than a time: behind a compaction, or in one row with the second place of a record read further up; not one a little out of its time, nor after a clock set back', wrong);
  }

  console.log('§3 a leading run that stands again below');
  {
    const recs = FILES['a stretch copied whole'], seen = [];
    for (let from = 1; from < 12; from++) { const sm = readerOf(recs, { from }), begin = beginOf(sm, from), gone = who(recs.slice(from, begin)), have = who(sm.raw()); if (gone.length) seen.push({ from, gone: gone.length, again: gone.filter((w) => have.filter((x) => x === w).length === 1).length }); }
    const inside = seen.filter((s) => s.from > 1);   // line 1 is an answer that was never written again
    ok(inside.length >= 3 && inside.every((s) => s.gone === s.again), 'the part of a message that goes to the page above stands again below: there each of its records stays, once', seen);
  }

  console.log('§4 the status: the newest record by its own time');
  const done = (n) => ({ type: 'result', subtype: 'success', is_error: false, total_cost_usd: n, session_id: 'x' });
  /** many short records, a turn whose end only the ring holds, and the many written again behind it */
  const many = Array.from({ length: 2100 }, (_, i) => note(`note ${i}`)), turn = [typed('how large is it'), said('msg_l1', 'large.', { used: 900 })], LONG = file(near('G'), many, turn, () => again(many));
  const longCopy = (By, thin = false) => {
    const init = { type: 'system', subtype: 'init', session_id: 'x', model: 'claude-one', slash_commands: ['lamp', 'bell'], tools: [], permissionMode: 'plan' }, end = { ...done(1), modelUsage: { 'claude-one': { contextWindow: 1000000 } } };
    const s = readerOf(LONG, { by: By, thin, buffer: [init, ...turn, end].map(line).join('') }).chatStatus();
    return { window: s.contextWindow, commands: s.slashCommands, mode: s.permissionMode };
  };
  // figures that grow with the conversation, a model changed on the way, the steps written twice, a helper that ended
  const steps = (mid, id, word) => call(mid, id, 'TodoWrite', { todos: [{ content: word, status: 'in_progress', activeForm: word }] }, { used: 40 });
  const told = [typed('go on'), said('msg_f1', 'one', { used: 100 }), steps('msg_f2', 'toolu_f2', 'old step'), result('toolu_f2'), call('msg_f3', 'toolu_f3', 'Agent', { description: 'look about', prompt: 'x' }, { used: 200 }), result('toolu_f3', 'Async agent launched successfully.\nagentId: ab12'), said('msg_f4', 'two', { used: 300 })];
  const later = [mint({ type: 'queue-operation', uuid: uid(), operation: 'enqueue', content: '<task-notification>\n<task-id>t</task-id>\n<tool-use-id>toolu_f3</tool-use-id>\n<status>completed</status>\n<summary>looked</summary>\n</task-notification>' }), steps('msg_f5', 'toolu_f5', 'new step'), result('toolu_f5'), said('msg_f6', 'three', { used: 900, model: 'claude-two' })];
  const T4 = file(told, later, () => again(told)), told2 = T4.slice(0, 11);
  // …and once more, a part of it: by its lines the newest answer is now the third
  const T5 = file(T4, () => again(told.slice(0, 5)));
  // …and an answer that says no time (the CLI's line may), appended with an old one behind it
  const T6 = [...T4, mint({ ...said('msg_f8', 'four', { used: 950 }) }), ...again(told.slice(1, 2))];
  /** the kept facts moved on: `at` lines made thin, the rest made thin when it was appended, and the first `drop` gone (the tail's window slid) */
  const movedOn = (recs, at, drop, by = TF) => facts(readerOf(recs, { from: drop, thin: true, handed: [...by.thin(recs.slice(0, at)).list, ...by.thin(recs.slice(at)).list].slice(drop) }));
  // a turn the vendor served by another model, and a compaction behind it
  const ASKED = [typed('which lamp'), agent('msg_a1', [{ type: 'fallback', from: { model: 'claude-one' }, to: { model: 'claude-two' } }, { type: 'text', text: 'the red one' }], { used: 10, model: 'claude-two' })], A4 = file(near('J'), ASKED, [note('made shorter')], () => again(ASKED)), askedOf = (x) => readerOf(A4, { buffer: [...ASKED, done(1)].map(line).join(''), ...x }).chatStatus().lastAsked || null;
  // never written again, but the machine's clock was set back on the way: the later lines carry times from the middle of the earlier ones
  const back = again(T4.slice(0, 11)).map((r, i) => (i < 7 ? r : { ...r, timestamp: when(i - 5) }));
  const facts = (sm) => { const s = sm.chatStatus(), t = sm.taskState(); return { used: s.lastUsage ? s.lastUsage.input_tokens : null, model: s.model, steps: (t.todos || []).map((x) => x.content), helpers: Object.values(t.tasks || {}).map((x) => x.status) }; };
  /** the newest of a kind by its own time among these records, the later line of two: told by the judge from the records alone */
  const newest = (recs, pick) => recs.reduce((b, r) => (pick(r) !== undefined && (!b || r.timestamp >= b.r.timestamp) ? { r, v: pick(r) } : b), null)?.v ?? null;
  const usedOf = (r) => (r.type === 'assistant' && r.message.usage ? r.message.usage.input_tokens : undefined), modelOf = (r) => (r.type === 'assistant' ? r.message.model : undefined);
  {
    const twin = facts(readerOf(told2)), now = facts(readerOf(T4)), kept = facts(readerOf(T4, { thin: true }));
    ok(J(twin) === J({ used: 900, model: 'claude-two', steps: ['new step'], helpers: ['completed'] }) && J(now) === J(twin) && J(kept) === J(twin), 'right behind the copy the figure, the model, the steps and the helper are the newest answer\'s, from whole records and from the kept facts: the twin\'s own', { twin, now, kept });
    const bad = [];
    for (const recs of [T4, T5]) for (let from = 0; from < recs.length; from++) {
      const sm = readerOf(recs, { from }), tail = recs.slice(beginOf(sm, from)), a = facts(sm), b = facts(readerOf(recs, { from, thin: true })), due = { used: newest(tail, usedOf), model: newest(tail, modelOf) };
      if (a.used !== due.used || a.model !== due.model || J(a) !== J(b)) bad.push({ of: recs.length, from, a, b, due });
    }
    ok(bad.length === 0 && facts(readerOf(T4, { from: 11 })).used === 300, 'a tail that begins at any line, inside the copy too: the newest reading of what it holds, never none, and the kept facts say the same', bad.slice(0, 2));
    const off = []; let moves = 0;
    for (const recs of [T4, T5, T6]) for (let drop = 0; drop < recs.length - 1; drop++) {
      const due = facts(readerOf(recs, { from: drop }));
      for (let at = drop + 1; at < recs.length; at++) { moves++; const have = movedOn(recs, at, drop); if (J(have) !== J(due)) off.push({ of: recs.length, at, drop, have, due }); }
    }
    ok(off.length === 0 && moves > 500 && movedOn(T5, 20, 11).used === 300 && movedOn(T6, T4.length, 0).used === 950, `${moves} times the kept facts were gone on with, and shortened in front: they say what the whole records say, an answer that says no time too`, { off: off.slice(0, 2), of: off.length });
    // a reader beside another over the same records takes the merge the first one made, and what it learned with it
    const same = T4.slice(), one = facts(readerOf(T4, { handed: same })), beside = facts(readerOf(T4, { handed: same }));
    ok(J(one) === J(twin) && J(beside) === J(twin), 'the second reader of the same records says the same', { one, beside });
    // THE MODEL ASKED, of the newest turn: a turn the vendor served by another model, and a compaction behind it
    ok(askedOf({}) === 'claude-one' && askedOf({ thin: true }) === 'claude-one' && askedOf({ from: 2 }) === 'claude-one', 'the model the newest turn asked is read in that turn, whose end the ring holds, not behind its second place', [askedOf({}), askedOf({ thin: true }), askedOf({ from: 2 })]);
    // the output ring's own: an answer not written yet says no time, and is the newest where it stands behind the newest
    const ring = line(T4[10]) + line({ type: 'assistant', uuid: uid(), message: { id: 'msg_f9', role: 'assistant', model: 'claude-two', content: [{ type: 'text', text: 'four' }], usage: { input_tokens: 950 } } });
    ok(facts(readerOf(T4, { buffer: ring })).used === 950, 'an answer the output ring alone holds, said after the newest one, is the newest: it has its neighbour\'s time', facts(readerOf(T4, { buffer: ring })));
    const slow = facts(readerOf(back)), slowKept = facts(readerOf(back, { thin: true }));
    ok(back[10].timestamp < back[6].timestamp && J(slow) === J(twin) && J(slowKept) === J(twin), 'a file never written again whose machine set its clock back: the last line is the newest answer, as before', { slow, slowKept });
    const tie = [T4[0], T4[6], { ...T4[10], timestamp: T4[6].timestamp }]; ok(facts(readerOf(tie)).used === 900 && facts(readerOf(tie, { thin: true })).used === 900, 'of two readings of one time the later line\'s', facts(readerOf(tie)).used);
    // THE SECOND PLACE's USAGE BLOCK IS ANOTHER (so it was seen on real records): the newest answer written again; of two of one time the later line's, where it says any
    const LAST = [typed('how heavy'), said('msg_h1', 'heavy.', { used: 300 })], dressed = (used) => file(near('P'), LAST, compaction(), () => again(LAST, (x) => { if (x.message.usage) x.message.usage = { input_tokens: used, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, output_tokens: 0 }; return x; }));
    const figures = [7, 0].map((used) => { const recs = dressed(used), more = [...recs, ...timed([...recs, said('msg_h2', 'and light.', { used: 500 })]).slice(-1)]; return [recs, more].flatMap((l) => [facts(readerOf(l)).used, facts(readerOf(l, { thin: true })).used]); });
    ok(J(figures) === J([[7, 7, 500, 500], [300, 300, 500, 500]]), 'the newest answer written again with another figure: that one; with none: its first; a newer answer goes before both, from whole records and from the kept facts alike', figures);
    // WHAT THE OUTPUT RING ALONE HOLDS (a turn's end: the model's window; a start's commands) stands behind its turn; a long copy after it does not push it out of the status's bound
    const deep = longCopy(SS), deepKept = longCopy(SS, true);
    ok(J(deep) === J({ window: 1000000, commands: ['lamp', 'bell'], mode: 'plan' }) && J(deepKept) === J(deep), 'two thousand and more records written again behind the turn: the window\'s size, the commands and the mode the ring holds are still read', { deep, deepKept });
  }

  console.log('§5 the output ring beside it');
  /** the lists of ENDS that begin at any line above its copy, a turn's end in the ring behind the whole stretch: those with a call not drawn as answered, or parted from its answer by the end */
  const endsApart = (By) => {
    const recs = FILES['a message that ends with its call'], bad = []; let late = 0;
    for (let from = 0; from < 14; from++) {
      const sm = readerOf(recs, { from, by: By, buffer: [...recs.slice(2, 12), done(1)].map(line).join('') }), raw = sm.raw(), k = raw.findIndex((x) => x.type === 'result'), answers = new Set(raw.slice(k).map((x) => blockOf(x, 'tool_result')).filter(Boolean).map((b) => b.tool_use_id));
      if (blockOf(recs[beginOf(sm, from)], 'tool_result')) late++;
      if (k < 0 || raw.slice(0, k).some((x) => blockOf(x, 'tool_use') && answers.has(blockOf(x, 'tool_use').id)) || cardsOf(raw).some((m) => m.role === 'tool' && m.status !== 'complete')) bad.push([from, k]);
    }
    return { bad, late };
  };
  const W5 = FILES['a stretch copied whole'], ringOf = (...recs) => recs.map((r) => line(r)).join('');
  {
    const have = who(readerOf(W5, { buffer: ringOf(...W5.slice(12, 14)) }).raw()), S = W5.slice(2, 12);
    ok(J(have) === J(owed(W5, 0)), 'the newest turns in the ring as well: each still once', have.length);
    const R = done(1), sm = readerOf(W5, { buffer: ringOf(...S, R) }), raw = sm.raw(), k = raw.findIndex((r) => r.type === 'result');
    ok(k === 12 && who(raw.filter((r) => r.type !== 'result')).join() === owed(W5, 0).join(), 'what the ring alone holds stands behind the turn it was said in, not behind that turn\'s second place', { k });
    // a list that begins behind the first place: the turn's place there is its second
    const low = readerOf(W5, { from: 13, buffer: ringOf(...S, R) }), l = low.raw(), n = l.findIndex((r) => r.type === 'result');
    ok(n > 0 && WHO.get(l[n - 1]) === WHO.get(S.at(-1)), 'in a list that begins below the first place, behind the one it has', { n, len: l.length });
    // A TURN'S END NEVER FALLS BETWEEN A CALL AND ITS ANSWER: in a list that begins at an answer both stand at their second places
    const parted = endsApart(SS); ok(parted.bad.length === 0 && parted.late >= 2, 'a turn\'s end the ring alone holds stands behind the answer, wherever the call and it are read: no call is drawn as stopped', parted);
    // WHAT WAS SAID ABOVE THE TAIL AND NEVER WRITTEN IN IT: the list says that it holds cards of above, whatever hit came first
    const X = W5[13], from = 14, sm2 = readerOf(W5, { from, buffer: ringOf(...S, X, W5[24]) }), sm3 = readerOf(W5, { from, buffer: ringOf(...S, W5[24], said('msg_new', 'not written yet')) }), plain = readerOf(W5, { from, buffer: ringOf(...S, W5[24]) });
    ok(sm2._residentStart.ahead === true && !sm3._residentStart.ahead && !plain._residentStart.ahead, 'a message said between two the file\'s tail holds and not in it was written above: the list says so; the newest one, not written yet, does not', [sm2, sm3, plain].map((x) => x._residentStart.ahead || null));
    // …and what the file never names as the ring does is no word of above: a message under the stream's stand-in id, one that only answers a call; nor is anything where no part of the file lies above
    const standIn = { type: 'user', uuid: '00000000-0000-4000-8000-000000000001', message: { role: 'user', content: 'said by the program' } }, unwritten = said('msg_un', 'never written');
    const pageOf = { type: 'user', isSynthetic: true, uuid: uid(), message: { role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'aGk=' } }] } };   // a page of a document the agent read: the file holds them all in one record of another id
    const none = [[from, standIn], [from, result('toolu_zz')], [from, pageOf], [0, unwritten]].map(([at, r]) => readerOf(W5, { from: at, buffer: ringOf(...S, r, W5[24]) })._residentStart.ahead || null), one = readerOf(W5, { from, buffer: ringOf(...S, unwritten, W5[24]) })._residentStart.ahead || null;
    ok(J(none) === J([null, null, null, null]) && one === true, 'a stand-in id, a bare answer, a document\'s page, or a tail that begins at the file\'s first byte: the list says nothing of above', { none, one });
  }

  console.log('§6 what is still open, and what was answered behind the second place');
  {
    const ask = (id) => ({ type: 'control_request', request_id: `rq-${id}`, request: { subtype: 'can_use_tool', tool_name: 'Bash', tool_use_id: id, input: {} } });
    const open = [typed('fetch the rope'), said('msg_o1', 'fetching.'), call('msg_o1', 'toolu_o1')], F = file(near('y'), open, () => again(open)), G = file(near('z'), open, () => again(open), [result('toolu_o1'), said('msg_o2', 'fetched.')]);
    const f = readerOf(F, { buffer: ringOf(...open, ask('toolu_o1')) }), g = readerOf(G, { buffer: ringOf(...open, ask('toolu_o1')) }), calls = (sm) => cardsOf(sm.raw()).filter((m) => m.role === 'tool');
    ok(J(Object.keys(f.activePendingPermissions())) === J(['toolu_o1']) && calls(f).length === 1 && calls(f)[0].status !== 'complete', 'a call nobody answered, the last record of the stretch and of its copy: one card, still asked for', { asks: Object.keys(f.activePendingPermissions()), cards: calls(f).map((m) => m.status) });
    ok(Object.keys(g.activePendingPermissions()).length === 0 && calls(g).length === 1 && calls(g)[0].status === 'complete', 'its answer written behind the copy settles that one card', { asks: Object.keys(g.activePendingPermissions()), cards: calls(g).map((m) => m.status) });
  }

  console.log('§7 the rewind\'s door');
  {
    const CP = { conversation: true, granularity: 'message' }, bad = []; let plans = 0, sums = 0;
    for (const [name, recs] of Object.entries({ ...FILES, ...SHORTER })) {
      const seen = new Set(), twin = recs.filter((r) => { const w = WHO.get(r); if (seen.has(w)) return false; seen.add(w); return true; }), a = cardsOf(readerOf(recs).raw()), b = cardsOf(twin);
      // less its copies two answers of that file stand side by side, and a conversion with nothing between them writes the second's words into the first's card: it is judged by its own list
      const apart = name === APART;
      for (const m of (apart ? a : b).filter((c) => c.role === 'user')) {
        if (isSum(m)) { sums++; if (rewindPlanOf(CP, a, m.id, { live: true }).reason !== 'not-a-point') bad.push([name, m.id, 'the summary pressed']); continue; }   // 主开发 r16607: no point one can rewind to
        const [p, q] = [a, b].map((list) => ({ ...rewindPlanOf(CP, list, m.id, { live: true }), lastSeenUuid: 'told below' })), due = a.slice(a.findIndex((c) => c.id === m.id)).filter((c, i) => !i || !isSum(c)); plans++;
        if (!p.ok || J(p.ids) !== J(due.map((c) => c.id)) || p.prompts !== due.filter((c) => c.role === 'user').length || (!apart && J(p) !== J(q))) bad.push([name, m.id, p.prompts, p.ids, q.ids]);
      }
    }
    ok(bad.length === 0 && plans >= 24 && sums > 8, `${plans} questions: each rewind takes back the cards, the prompts and the turns it takes back in the twin, but the summary of a compaction behind it; ${sums} summaries: none is a point`, { bad: bad.slice(0, 1), sums });
    const recs = W5, all = cardsOf(readerOf(recs, { opts: { everyPlace: true } }).raw()), first = all.find((m) => m.role === 'user'), p = rewindPlanOf(CP, all, first.id, { live: true }), q = rewindPlanOf(CP, cardsOf(readerOf(recs).raw()), first.id, { live: true });
    ok(p.prompts > q.prompts, 'a premise: with every place shown the same press counted the copy\'s questions too', [p.prompts, q.prompts]);
  }

  // A LIST THAT BEGINS INSIDE A STRETCH, OR BETWEEN ITS TWO PLACES, holds the part from above its begin behind what was said later: a rewind goes by the order things were said in
  // (the twin's), and THE LAST MESSAGE SEEN is the newest question in it. So the program itself (measured, 主开发 r16555): it holds each record once, and a compaction's
  // summary is no question and is never cut away. In every file a compaction stands before the second place, as the one writer that was seen lays it
  const inside = (By, { plan = rewindPlanOf, cut = cutOf, files = SHORTER, only = null } = {}) => {
    const CP = { conversation: true, granularity: 'message' }, bad = []; let presses = 0, turned = 0;
    for (const [name, recs] of Object.entries(files)) {
      const rank = new Map(), callRank = new Map(); for (const x of recs) if (x.uuid) { if (!rank.has(x.uuid)) rank.set(x.uuid, rank.size); const c = blockOf(x, 'tool_use'); if (c && !callRank.has(c.id)) callRank.set(c.id, rank.get(x.uuid)); }
      for (let from = 0; from < recs.length; from++) {
        const sm = readerOf(recs, { from, by: By }), cards = cardsOf(sm.raw()), at = (m) => rank.get(m.uuid) ?? callRank.get(m.toolCallId), users = cards.filter((m) => m.role === 'user' && !m.originKind && !isSum(m)), uuids = (ids) => ids.map((id) => at(cards.find((m) => m.id === id))).sort((a, b) => a - b);
        if (only && !only(recs, beginOf(sm, from))) continue;
        if (cards.some((m) => at(m) === undefined)) bad.push([name, from, 'a card of no line']);
        if (cards.some((m, i) => i && at(m) < at(cards[i - 1]))) turned++;
        const newest = users.reduce((b, m) => (b && at(b) > at(m) ? b : m), null);
        for (const m of users) {
          presses++;
          const due = cards.filter((c) => at(c) >= at(m) && !isSum(c)).map(at).sort((a, b) => a - b), p = plan(CP, cards, m.id, { live: true });
          if (!p.ok || J(uuids(p.ids)) !== J(due) || p.lastSeenUuid !== newest.uuid) bad.push([name, from, 'the press', J(uuids(p.ids)), J(due), p.lastSeenUuid === newest.uuid]);
          // the CLI's own record of a rewind, which may name only the last message kept
          const leaf = cards.filter((c) => c.uuid && at(c) < at(m)).reduce((a, b) => (a && at(a) > at(b) ? a : b), null), row = leaf ? cut(cards, { leafUuid: leaf.uuid }) : null, behind = leaf ? cards.filter((c) => at(c) > at(leaf) && !isSum(c)).map(at).sort((a, b) => a - b) : null;
          if (row && J(uuids(row.ids)) !== J(behind)) bad.push([name, from, 'the record', J(uuids(row.ids)), J(behind)]);
        }
      }
    }
    return { bad, presses, turned };
  };
  { const have = inside(SS); ok(have.bad.length === 0 && have.presses > 200 && have.turned > 20, `${have.presses} presses in lists that begin at any line, ${have.turned} of the lists with a part from above behind: each takes back what was said after it but the summary, and names the question said last`, { bad: have.bad.slice(0, 2), of: have.bad.length, turned: have.turned }); }
  {
    // …and with no compaction before the second place, a list that begins IN a stretch: what it passes over tells which are from above. (Begun between the two places nothing does: §2b's limit)
    const files = Object.fromEntries(Object.entries(FILES).filter(([n]) => n !== APART && n !== 'parts of a stretch, out of their order')), have = inside(SS, { files, only: (recs, begin) => recs.slice(begin + 1).some((r) => r.uuid && WHO.get(r) === WHO.get(recs[begin])) });
    ok(have.bad.length === 0 && have.presses > 100 && have.turned > 10, `the same with no compaction in the file, where the list begins inside the stretch: ${have.presses} presses, ${have.turned} lists`, { bad: have.bad.slice(0, 2), of: have.bad.length, turned: have.turned });
  }

  const CP = { conversation: true, granularity: 'message' }, KEPT = FILES['a compaction that keeps its last turns'], ENDS = FILES['a file that ends with the copy'], LOW = 5;   // ENDS: a stretch of ten from line 2, two lines, the stretch; its tail from LOW begins, behind the cut, at the stretch's second question
  const manager = (M) => (M ? new M.MessageManager('once') : createMessageManager('claude', 'once'));
  /** three questions, one to three of them written again in any order, each behind a compaction: the lists that name another than the one said last of those they hold (a list may begin behind the third) */
  const misnamed = (plan = rewindPlanOf) => {
    const bad = []; let files = 0;
    for (const seq of [0, 1, 2].flatMap((a) => [[a], ...[0, 1, 2].flatMap((b) => [[a, b], ...[0, 1, 2].map((c) => [a, b, c])])])) {
      const qs = ['one', 'two', 'three'].map((w) => near(w)), recs = file(...qs, ...seq.flatMap((k) => [() => compaction(), () => again(qs[k])]));
      for (const from of [0, 2, 4]) {
        const cards = cardsOf(readerOf(recs, { from }).raw()), p = plan(CP, cards, cards.find((m) => m.role === 'user' && !isSum(m)).id, { live: true });
        files++; if (p.lastSeenUuid !== recs[[4, 2, 0].find((i) => cards.some((m) => m.uuid === recs[i].uuid))].uuid) bad.push([seq, from]);
      }
    }
    return { bad, files };
  };
  const row = (x) => mint({ type: 'last-prompt', lastPrompt: 'heal', explicit: true, ...x }), struck = (cards) => cards.filter((m) => m.rewound).map((m) => m.id);
  /** the program's own row of a rewind to the first question that a compaction kept: it names the summary as the last one left (measured: the summary stands before all that was kept) */
  const KEPTROW = () => row({ rewound: true, cutUuid: KEPT[7].uuid, leafUuid: KEPT[13].uuid });
  /** the same file with its summary changed: does a rewind to the first question kept leave its card, and is that question the last one seen? */
  const SUMMED = [(s) => { s.message.content = 'Shortened.'; }, (s) => { delete s.isCompactSummary; s.isSynthetic = true; }];
  const stoodAs = (M, change) => {
    const cards = cardsOf(readerOf(again(KEPT, (r) => { if (r.isCompactSummary) change(r); return r; })).raw(), manager(M)), at = (i) => cards.find((m) => m.uuid === KEPT[i].uuid), p = rewindPlanOf(CP, cards, at(7).id, { live: true });
    return p.ok && !!at(13) && !p.ids.includes(at(13).id) && p.lastSeenUuid === KEPT[7].uuid;
  };
  /** …the same in a page of the file, where the cards a pass has let go are rows: what stands of the summary, and of the question */
  const pageOf = (By, sid = sess()) => {
    const recs = [...file(KEPT, ...Array.from({ length: 30 }, (_, i) => near(`page ${i}`))), KEPTROW()], starts = startsOf(recs), E = recs.map((rec, line) => ({ line, start: starts[line], rec }));
    const P = By.createPass({ backend: 'claude', prefix: 'once', threadId: sid, every: 8, window: 16 }).feed(E).finish(), page = By.rangeAt(P, (k) => E[k] || null, 0, 14).messages, of = (i) => (page.find((m) => m.uuid === KEPT[i].uuid) || { rewound: 'no card' }).rewound || null;
    return [of(2), of(7), of(13)];
  };
  {
    const all = cardsOf(readerOf(KEPT).raw()), words = all.at(-1), newest = KEPT[7].uuid, ask = (x) => rewindPlanOf(CP, all, all[0].id, { live: true, ...x }), short = words.uuid;
    ok(words.uuid === KEPT[13].uuid && isSum(words) && ask({}).lastSeenUuid === newest, 'behind a compaction that kept its last turns the newest question is named, not the summary drawn behind it', [ask({}).lastSeenUuid, newest]);
    ok(ask({ pageLastSeenUuid: short }).ok && ask({ pageLastSeenUuid: newest }).ok && ask({ pageLastSeenUuid: short }).lastSeenUuid === newest && ask({ pageLastSeenUuid: KEPT[0].uuid }).reason === 'page-behind',
      'a page that names the summary drawn behind the newest question is not behind, and the program is still told the question; a page that names an older one is behind', { short, older: ask({ pageLastSeenUuid: KEPT[0].uuid }).reason });
    const m = misnamed(); ok(m.bad.length === 0 && m.files > 100, `${m.files} lists of three questions written again in every order: the one that was said last is named, of those the list holds, whichever the file ends with`, m.bad.slice(0, 3));
    // …and THE FORM AS IT WAS MEASURED (主开发 r16555): two questions, the first written again behind them, no compaction, the list from the file's first byte. The program holds
    // each once, the first question before the second: back to the first, it takes the second as the last one seen and refuses the first
    const Q1 = near('first'), Q2 = near('second'), plain = file(Q1, Q2, () => again(Q1)), lastOf = (opts) => { const cards = cardsOf(readerOf(plain, { opts }).raw()); return [cards.length, rewindPlanOf(CP, cards, cards.find((x) => x.uuid === Q1[0].uuid).id, { live: true }).lastSeenUuid]; };
    ok(J(lastOf({})) === J([4, Q2[0].uuid]), 'a question written again behind a later one, no compaction, from the file\'s first byte: four cards, and a rewind to that question names the later one as the last one seen', lastOf({}));
    const every = lastOf({ everyPlace: true }); ok(every[0] > 4 && every[1] === Q1[0].uuid, 'RED (the same file with every place shown, as before): the question the file ends with is named, which the program refuses', every);
    // A REWIND BEHIND A COMPACTION LEAVES ITS SUMMARY STANDING (主开发 r16544, r16555): in the plan, by the program's own row, and in a page of the file
    const press = rewindPlanOf(CP, all, all.find((x) => x.uuid === newest).id, { live: true }), due = all.slice(all.findIndex((x) => x.uuid === newest)).filter((x) => !isSum(x)), gone = struck(cardsOf(readerOf([...KEPT, KEPTROW()]).raw()));
    ok(press.ok && J(press.ids) === J(due.map((x) => x.id)) && press.prompts === 1 && press.turns === 1 && J(gone) === J(press.ids) && gone.length > 2, 'a rewind to the question before a compaction leaves the summary standing and counts it nowhere; the program\'s own row strikes the same cards', { ids: press.ids, gone, prompts: press.prompts });
    ok(J(pageOf(PASS)) === J([null, 'rollback', null]), '…and so does a page of the file whose cards a pass has let go', pageOf(PASS));
    // …a summary by its record's own mark, whatever its words; and by its words where its record, as the stream's may, says no more than that nobody typed it
    ok(SUMMED.every((c) => stoodAs(null, c)), 'the summary stands and is no message read: by its record\'s mark under other words, and by its words without the mark', SUMMED.map((c) => stoodAs(null, c)));
    // …while its card stands: a list that begins at the stretch's second question, whose first came from above
    const low = cardsOf(readerOf(ENDS, { from: LOW }).raw()), idOf = (i) => low.find((x) => x.uuid === ENDS[i].uuid).id, was = rewindPlanOf(CP, low, idOf(7), { live: true });
    for (const x of low) if (was.ids.includes(x.id)) x.rewound = 'rollback';
    const now = rewindPlanOf(CP, low, idOf(2), { live: true });
    ok(was.lastSeenUuid === ENDS[12].uuid && now.ok && now.lastSeenUuid === ENDS[2].uuid, 'the newest questions are taken back: the one from above that is left is named', [was.lastSeenUuid, now.lastSeenUuid]);
  }
  // A REWIND THE PROGRAM TOOK BACK AGAIN: its row of the rewind, then the row that names the newest record as it was, here an answer's, which draws no card and stands at its second place
  const H = stretch('heal'), healFile = file(near('M'), H, [note('made shorter')], () => again(H.slice(0, 9))), HEALED = [row({ rewound: true, cutUuid: H[5].uuid, leafUuid: H[4].uuid }), row({ leafUuid: H[8].uuid })];
  const wentBack = (M, healed = true) => cardsOf(readerOf([...healFile, ...HEALED.slice(0, healed ? 2 : 1)]).raw(), manager(M)).filter((m) => m.rewound).length;
  ok(wentBack(null) === 0 && wentBack(null, false) > 0, 'a rewind the program took back again, by the name of a record that stands at its second place: nothing is struck out; without that row the cards are', [wentBack(null), wentBack(null, false)]);
  // …and where the file ends with the stretch and the two rows come later: what stands at the end is met by both conversions
  const endHealed = async (M) => { const quick = manager(M), slow = manager(M); quick.convertHistory(readerOf(healFile).raw()); await slow.convertHistoryAsync(readerOf(healFile).raw()); return [quick, slow].map((mm) => struck(mm.convertHistory(HEALED)).length); };
  { const n = await endHealed(null); ok(J(n) === J([0, 0]), 'the same where the file ended with the second place and the program\'s rows come after: by both conversions', n); }
  // …only where that row is the very next record: here the stretch was written again between the two, so the rewind stands
  const K = stretch('stood'), stoodFile = file(near('O'), K, [note('made shorter')]), wentOn = [...stoodFile, row({ rewound: true, cutUuid: K[5].uuid, leafUuid: K[4].uuid }), ...again(K.slice(0, 9)), row({ leafUuid: K[8].uuid })], stood = (M) => cardsOf(readerOf(wentOn).raw(), manager(M)).filter((m) => m.rewound).length;
  ok(stood(null) > 0, 'a stretch written again right behind the row of a rewind ends its wait: the rewind stands, whatever a later row names', stood(null));
  // THE SAME BY BOTH CONVERSIONS, the one that yields being every page's and every rebuild's; and where the last message was sent into a running turn (an attachment's record)
  const S11 = stretch('steer'), hint = mint({ type: 'attachment', uuid: uid(), attachment: { type: 'queued_command', commandMode: 'prompt', prompt: [{ type: 'text', text: 'steer: and dust it' }] } }), STEER = file(near('N'), [...S11.slice(0, 9), hint, S11[9]], compaction(), () => again([...S11.slice(5, 9), hint, S11[9]]));
  const seenBy = async (recs) => { const raw = () => readerOf(recs).raw(), quick = manager(), slow = manager(); quick.convertHistory(raw()); await slow.convertHistoryAsync(raw()); return [quick, slow].map((mm) => lastSeenIdOf(mm.messages)); };
  // A MACHINE's CLOCK SET BACK in the middle of a stretch: the records said before that, at both their places, carry the later times
  const late = (recs, k) => { const early = new Set(recs.slice(0, k).filter((r) => r.uuid).map((r) => WHO.get(r))), out = again(recs); for (const r of out) if (early.has(WHO.get(r))) r.timestamp = new Date(Date.parse(r.timestamp) + 90 * MIN).toISOString(); return out; };
  const shy = late(W5, 4), fromAbove = (By, from) => cardsOf(readerOf(shy, { from, by: By }).raw()).filter((m) => m.saidAbove).length;
  ok(fromAbove(SS, 0) === 0 && fromAbove(SS, 2) > 0, 'a list from the file\'s first byte holds no card from above it, whatever its clock said; the limit: one that begins below, with no compaction before the second place, goes by the times', [fromAbove(SS, 0), fromAbove(SS, 2)]);
  {
    // A REWIND AFTER A CLOCK WAS SET BACK goes by the lines: with a compaction before the stretch, and in a file never written again
    const bad = []; let presses = 0;   // the first from its first byte alone: a list that begins inside a stretch whose own clock was set back holds two orders (a named limit)
    for (const [recs, from] of [[late(SHORTER['a stretch copied whole; compacted'], 4), 0], ...[0, 2].map((k) => [late(file(near('S'), near('T'), near('U'), near('V')), 4), k])]) {
      const cards = cardsOf(readerOf(recs, { from }).raw()), users = cards.filter((m) => m.role === 'user' && !isSum(m));
      for (const m of users) { presses++; const p = rewindPlanOf(CP, cards, m.id, { live: true }); if (J(p.ids) !== J(cards.slice(cards.indexOf(m)).filter((c) => !isSum(c)).map((c) => c.id)) || p.lastSeenUuid !== users.at(-1).uuid || cards.some((c) => c.saidAbove)) bad.push([recs.length, from, m.id, p.ids]); }
    }
    ok(bad.length === 0 && presses > 9, `after a clock was set back a rewind takes what stands behind it in the file, and names its last question (${presses} presses)`, bad.slice(0, 2));
  }
  // WHAT IS LAID BY A TIME, in a list that ends with a part from above its begin: up to when it reaches, when the running turn began, and what a rewind of that part took
  const lowRaw = () => readerOf(ENDS, { from: LOW }).raw(), stamps = (list) => list.map((r) => Date.parse(r.timestamp)), SID = () => sessionOf(sess());
  const slabBy = async (By) => { const s = SID(); await By.rebuildHistory(s, 'S', lowRaw(), {}); return s._normalizer.artifactSlab; };
  const turnBy = (By) => By.create({}).turnAtOf({ _normalizer: { messages: cardsOf(lowRaw()) } });
  const tookBy = (M) => { const recs = [...ENDS, row({ rewound: true, cutUuid: ENDS[2].uuid, leafUuid: ENDS[1].uuid })], mm = manager(M); mm._rewindPresses = [{ id: 'p', at: T0 + 200 * MIN, target: ENDS[2].uuid }]; cardsOf(readerOf(recs, { from: LOW }).raw(), mm); return [mm.tookBack(T0 + 13 * MIN, 3), mm.tookBack(T0 + 201 * MIN, 3)]; };
  {
    const s = SID(), both = await seenBy(KEPT), steer = await seenBy(STEER); await N.rebuildHistory(s, 'S', readerOf(KEPT).raw(), {});
    ok(J(both) === J([KEPT[7].uuid, KEPT[7].uuid]) && lastSeenIdOf(s._normalizer.messages) === KEPT[7].uuid, 'the question said last is named by both conversions, and in a history made anew', [both, lastSeenIdOf(s._normalizer.messages)]);
    ok(J(steer) === J([hint.uuid, hint.uuid]), 'a message sent into a running turn, said last and written again, is the last one seen', steer);
    ok(beginOf(readerOf(ENDS, { from: LOW }), LOW) === 7 && lowRaw().length === 12, 'a premise: that list begins at the stretch\'s second question and ends with the part from above it', [beginOf(readerOf(ENDS, { from: LOW }), LOW), lowRaw().length]);
    const t = stamps(lowRaw()), slab = await slabBy(N), asked = stamps([ENDS[12]])[0];
    ok(t.at(-1) < t[0] && slab.slabFirstAt === t[0] && slab.slabLastAt === Math.max(...t), 'such a list reaches up to the newest time in it, not to the time of its last line, which is before its first', { slab, t: [t[0], t.at(-1), Math.max(...t)] });
    ok(turnBy(TOUCH) === asked, 'the turn that runs began at the newest question, not at the one from above behind it', [turnBy(TOUCH), asked]);
    ok(J(tookBy(null)) === J([true, false]), 'a rewind to a message from above takes back what was laid in front of it in the list, and nothing of after the press', tookBy(null));
  }

  console.log('§8 a paired machine\'s conversation');
  const paired = (By) => {
    const recs = FILES['three places'], bad = [];
    for (let from = 0; from < recs.length; from++) {
      const hub = readerOf(recs, { from, by: By, session: { host: 'shed' } }), mach = readerOf(recs, { from, by: By, opts: { everyPlace: true } }), begin = beginOf(hub, from);
      if (J(who(hub.raw())) !== J(who(recs.slice(begin))) || J(who(mach.raw())) !== J(who(hub.raw()))) bad.push([from, hub.raw().length, mach.raw().length, recs.length - begin]);
    }
    return bad;
  };
  {
    ok(paired(SS).length === 0, 'the hub\'s copy of a paired machine\'s file and the machine\'s agent hold every place, as an agent of any age does, at every begin', paired(SS).slice(0, 3));
    // the asks of such a window by position, from the hub's list and from the agent's: a page, the turn map, a search
    const recs = FILES['a stretch copied whole'], starts = startsOf(recs), hosts = [], service = (opts) => createTranscriptService({ activeSessions: new Map(), hosts: null, createSessionMessages: (s) => { hosts.push(s.host); const sm = readerOf(recs, { starts, opts, session: { host: s.host } }); sm.rawAsync = async () => sm.raw(); return sm; } });
    const asks = async (svc, host = '') => { const ref = { backend: 'claude', sessionId: sess(), cwd: CWD, host }, slim = (m) => [m.role, m.content]; return { page: (await svc.page(ref, { offset: 5, limit: 12 })).messages.map(slim), all: (await svc.page(ref, { offset: 0, limit: 99 })).total, turns: (await svc.turnmap(ref)).turns.map((t) => [t.startIdx, t.turnIndex, t.preview]), found: (await svc.searchIndexed(ref, 'lamp')).matches.map((m) => [m.index, m.type]) }; };
    const hub = await asks(service({}), 'shed'), asked = [...new Set(hosts)], mach = await asks(service({ everyPlace: true })), here = await asks(service({}));
    ok(J(asked) === J(['shed']) && J(hub) === J(mach) && hub.found.length === 2 && here.found.length === 1 && here.all < hub.all, 'a page by position, the turn map and a search say the same on both sides; a conversation of this machine has each once', { hub: [hub.all, hub.found], mach: [mach.all, mach.found], here: [here.all, here.found] });
    // THROUGH THE HUB's OWN FACTORY (src/server/mounts-plugins-wiring.js), its text as it stands: it hands the conversation on with its machine
    const W = read('src/server/mounts-plugins-wiring.js'), at = W.indexOf('function createSessionMessages('), make = new Function('SessionMessages', 'CodexSessionMessages', 'BUFFERS_DIR', 'PERMISSION_MODES', 'activeSessions', `${W.slice(at, W.indexOf('\n}\n', at) + 3)}return createSessionMessages;`)(SS.SessionMessages, null, BUF, ['default'], new Map());
    const factory = { SessionMessages: function (s, id) { return make(s, id); } }, three = FILES['three places'], there = who(readerOf(three, { by: factory, session: { host: 'shed' } }).raw()), local = who(readerOf(three, { by: factory }).raw());
    ok(J(there) === J(who(three)) && J(local) === J(owed(three, 0)), 'the reader the hub makes for a paired machine\'s conversation shows every place, the one for its own each record once', [there.length, local.length, three.length]);
    const made = read('src/agentd/agentd.js').split('\n').filter((l) => /new SessionMessages\(/.test(l));
    ok(made.length === 1 && made[0].includes('{ everyPlace: true }'), 'the agent makes its reader in one place, and asks for every place', made);
  }

  console.log('§9 the real road: the file warmed, grown, and warmed again');
  {
    const sid = sess(), fp = SS.placesOf(sid, CWD)[0], recs = FILES['three places'], cut = 24, real = ONCE.sameRecord, noting = ONCE.noteCalls; let compares = 0, noted = 0;
    fs.mkdirSync(path.dirname(fp), { recursive: true }); fs.writeFileSync(fp, recs.slice(0, cut).map(line).join(''));
    const byId = new Map(recs.map((r) => [r.uuid, WHO.get(r)])), S = sessionOf(sid), load = async () => { compares = 0; noted = 0; const sm = new SS.SessionMessages(S, `s-${++sN}`, { buffersDir: BUF, permissionModes: ['default'] }); await sm.rawAsync(); return [sm.raw().map((r) => byId.get(r.uuid)), compares, noted]; };
    ONCE.sameRecord = (a, b) => { compares++; return real(a, b); }; ONCE.noteCalls = (...x) => { noted++; return noting(...x); };
    try {
      const [one, c1, n1] = await load(), [two, c2, n2] = await load();
      fs.appendFileSync(fp, recs.slice(cut).map(line).join(''));
      const [three, c3, n3] = await load(), [four, c4, n4] = await load();
      ok(J(one) === J(owed(recs.slice(0, cut), 0)) && J(two) === J(one) && J(three) === J(owed(recs, 0)) && J(four) === J(three), 'the whole file from its first byte, then with what was written since: each record once', { n: [one.length, three.length] });
      ok(c1 === 10 && c2 === 0 && c3 === 5 && c4 === 0, 'two records are compared once: ten at the load, none at a second one, five for what the file gained', [c1, c2, c3, c4]);
      ok(n1 === cut && n2 === 0 && n3 === recs.length - cut && n4 === 0, 'the calls are noted once: the whole file\'s at the load, then those of what it gained: a write costs no walk of the list', [n1, n2, n3, n4]);
    } finally { ONCE.sameRecord = real; ONCE.noteCalls = noting; }
    // THE TAIL'S WINDOW SLIDES: the index moves with it, its calls too, and the list is the one a reader of the same lines alone makes
    const slides = [], F9 = file(FILES['a message that ends with its call'], () => again(FILES['a message that ends with its call'].slice(5, 12)), near('K')), was = SS._mergeCounts.posExtended;
    for (let drop = 0; drop < 20; drop++) {
      const A = F9.slice(0, 26); readerOf(A, { handed: A }).raw();
      const B = F9.slice(drop); SS._jsonlPosOf(B, null, A);
      const have = who(readerOf(B, { handed: B }).raw()), due = who(readerOf(B.slice()).raw());
      if (J(have) !== J(due) || J(due) !== J(owed(B, 0))) slides.push([drop, have.length, due.length]);
    }
    ok(slides.length === 0 && SS._mergeCounts.posExtended === was + 20, 'an index moved on, and shortened in front, by twenty lengths: each record once, an answer with its call', slides.slice(0, 3));
  }

  console.log('§10 red copies');
  {
    /** the store with one line changed, or with the rule's copy in the rule's place */
    const store = (tag, edits, rule = null) => {
      const at = rule ? MUT.write('src/read-once.js', rule.reduce((s, [a, b]) => anchored(s, a, b, `${tag}: src/read-once.js`), read('src/read-once.js')), `${tag}-rule`, { esm: false }) : null;
      return MUT.load('src/session-store.js', [...(at ? [["const ONCE = require('./read-once.js');", `const ONCE = require(${J(at)});`]] : []), ...edits].reduce((s, [a, b]) => anchored(s, a, b, `${tag}: src/session-store.js`), read('src/session-store.js')), tag);
    };
    /** the lines the list of `recs` may begin at where it is not what is owed */
    const wrongAt = (By, recs) => { let n = 0; for (let from = 0; from < recs.length; from++) { const sm = readerOf(recs, { from, by: By }); if (J(who(sm.raw())) !== J(owed(recs, beginOf(sm, from)))) n++; } return n; };
    const whole = FILES['a stretch copied whole'], rows = FILES['rows with no id'], dress = FILES['a copy in another envelope'];
    const first = store('first-line', [], [['for (const p of [...here.filter((x) => x >= from), ...here.filter((x) => x < from)]) {', 'for (const p of places) {']]), early = store('before-the-run', [['begin = lead ? lead.cut.k : 0;', 'begin = 0;']]);
    ok(wrongAt(first, whole) > 0 && wrongAt(early, whole) > 0, 'RED (a record\'s first line whatever the list holds; the copies passed over before the leading run is cut): the run\'s records stand nowhere', [wrongAt(first, whole), wrongAt(early, whole)]);
    const strict = store('whole-record', [], [['return equal(a.message && a.message.content, b.message && b.message.content);', 'return equal(a, b);']]);
    ok(wrongAt(SS, dress) === 0 && wrongAt(strict, dress) > 0, 'RED (the whole record compared): a copy in another envelope stands twice', wrongAt(strict, dress));
    const place = store('rows-by-place', [], [['if (behind.some((x) => row(x, r))) out.add(r);', 'out.add(r);']]);
    ok(wrongAt(place, rows) > 0, 'RED (a row with no id goes by where it stands): the one new inside the copy is lost', wrongAt(place, rows));
    const byLine = store('newest-by-line', [], [['return again || w.time.above ? w.at : w.last;', 'return w.last;']]);
    ok(facts(readerOf(T4, { by: byLine })).used === 300, 'RED (the newest by its line): behind the copy the figure is an old answer\'s', facts(readerOf(T4, { by: byLine })));
    const last = store('last-place', [["jsonlPos.placeFrom('u:' + msg.uuid, begin, passed);", "jsonlPos.idx('u:' + msg.uuid, true);"]]), k = readerOf(W5, { by: last, buffer: ringOf(...W5.slice(2, 12), done(1)) }).raw().findIndex((r) => r.type === 'result');
    ok(k > 12, 'RED (a ring\'s message placed by the record\'s last line): the turn\'s end stands behind what was said later', k);
    const silent = store('not-ahead', [['if (unplaced) ahead = true; ', '']]), s = readerOf(W5, { by: silent, from: 14, buffer: ringOf(...W5.slice(2, 12), W5[13], W5[24]) });
    ok(!s._residentStart.ahead, 'RED (such a message taken for one not written yet): the list says nothing of the card from above it holds', s._residentStart);
    const copyToo = store('copy-judged', [['this._everyPlace = everyPlace === true || !!(session && session.host);', 'this._everyPlace = everyPlace === true;']]);
    ok(paired(copyToo).length > 0, 'RED (the hub\'s copy judged and the agent\'s file not): the two sides hold two lists', paired(copyToo).length);
    // the cures of the readings
    const apart = store('answer-apart', [], [['if (toolResultIdsOf(records[places[0]]).length) answers.push(places); else read(places, begin);', 'read(places, begin);']]), ends = leftOpen(apart, FILES['a message that ends with its call']);
    ok(ends.bad.length > 0, 'RED (an answer read at its least line, wherever its call is): the call at its second place is left open', ends.bad.slice(0, 2));
    const always = store('time-always', [], [['return again || w.time.above ? w.at : w.last;', 'return w.at;']]);
    ok(facts(readerOf(back, { by: always })).used === 300, 'RED (the newest by its time in a file never written again): after a clock set back the figure is an old answer\'s', facts(readerOf(back, { by: always })));
    const lines = store('bound-of-lines', [['if (this._again) all.forEach((m, i) =>', 'if (false) all.forEach((m, i) =>']]);
    ok(longCopy(lines).window === 0 && longCopy(lines).mode === null, 'RED (the status\'s bound counts a record at both its places): the window\'s size and the mode are not known behind a long copy', longCopy(lines));
    /** the kept facts' module, its rule changed */
    const kept = (tag, [a, b]) => { const at = MUT.write('src/read-once.js', anchored(read('src/read-once.js'), a, b, `${tag}: src/read-once.js`), `${tag}-rule`, { esm: false }); return MUT.load('src/tail-facts.js', anchored(read('src/tail-facts.js'), "require('./read-once.js')", `require(${J(at)})`, `${tag}: src/tail-facts.js`), tag); };
    const few = kept('newest-alone', ['mayBe: (name, k) => held[name].some((h) => h.i === k),', 'mayBe: (name, k) => at[name] === k || last[name] === k,']), late = kept('no-time-oldest', ["own = timeOf(rec) || UNSAID;", "own = timeOf(rec) || '';"]);
    ok(movedOn(T5, 20, 11, few).used === 200 && facts(readerOf(T5, { from: 10, thin: true, thinBy: few })).used === 200 && movedOn(T6, T4.length, 0, late).used === 900,
      'RED (the kept facts keep the newest of all alone; one that says no time taken for the oldest): the tail\'s window slid, or its first message cut off, the figure is an older answer\'s; what was appended is not the newest', [movedOn(T5, 20, 11, few), movedOn(T6, T4.length, 0, late)]);
    const forgot = store('memo-forgets', [['      this._again = memo.again;\n', '']]), arr = T4.slice(); readerOf(T4, { by: forgot, handed: arr });
    ok(facts(readerOf(T4, { by: forgot, handed: arr })).used === 300, 'RED (the kept merge does not say that something was written again): the second reader\'s figure is an old answer\'s');
    const behindIt = store('asked-from-the-copy', [['if (j > iServed) continue;', 'if (j > iAsst) continue;']]);
    ok(askedOf({ by: behindIt }) === null, 'RED (the turn looked for from the answer\'s second place): the ring\'s end of the turn stands before it, and the model asked is lost');
    const parts = store('answer-by-line', [['if (passed && v.length > 1) {', 'if (false) {']]);
    ok(endsApart(parts).bad.length > 0, 'RED (a ring\'s answer placed at its least line): the turn\'s end falls between a call and its answer', endsApart(parts).bad.slice(0, 2));
    const paged = store('pages-by-id', [[" && !(msg.isSynthetic === true && all('image'));", ';']]), leaf = { type: 'user', isSynthetic: true, uuid: uid(), message: { role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'aGk=' } }] } };
    ok(readerOf(W5, { by: paged, from: 14, buffer: ringOf(...W5.slice(2, 12), leaf, W5[24]) })._residentStart.ahead === true, 'RED (a document\'s page asked of the file by its id): the list says it holds cards from above it');
    const mute = store('says-nothing', [['const list = ONCE.listFacts(this._all, other || new Set(), { whole });\n    if (!other && !ONCE.factsOf(list).above) return;', 'if (!other) return;\n    const list = this._all.filter((x) => !other.has(x));']]), lost = await unsaid(mute), order = inside(mute);
    ok(lost.length > 0 && order.bad.some((x) => x[2] === 'the press') && order.bad.some((x) => x[2] === 'the record'), 'RED (the list does not say where it passed a place over): an answer\'s words are written over by the next one\'s, and a rewind takes back what was said before it', { lost: lost.slice(0, 1), rewinds: order.bad.length });
    const between = inside(store('between-unsaid', [['if (!other && (whole || this._everyPlace || !this._residentStart)) return;', 'if (!other) return;']])).bad;
    ok(between.length > 0 && between.every((x) => x[2] === 'the press' || x[2] === 'the record'), 'RED (a list that passes none over asks no times): begun between a stretch\'s two places, a rewind takes back what was said before it', between.slice(0, 2));
    // the cures of the third reading: the manager with one line changed, then the three that lay by a time
    const mgr = (tag, a, b) => MUT.load('src/message-manager.js', anchored(read('src/message-manager.js'), a, b, `${tag}: src/message-manager.js`), tag);
    const open = wentBack(mgr('tip-not-moved', 'this._tipUuid = over.tip; if (over.turn) this._tipTurnUuid = over.turn;', ''));
    ok(open > 0, 'RED (a passed place is not the newest record): a rewind the program took back strikes the cards out', open);
    const notWhole = store('whole-unsaid', [['other || new Set(), { whole });', 'other || new Set(), {});']]);
    ok(fromAbove(notWhole, 0) > 0, 'RED (a list from the first byte asks the times too): after a clock set back its cards say they came from above', fromAbove(notWhole, 0));
    const waits = stood(mgr('row-still-waits', '_passedOver(over, emit = false) {\n    if (this._pendingRowCut) this._flushRowCut(emit);', '_passedOver(over, emit = false) {'));
    ok(waits === 0, 'RED (a passed place does not end the wait of a rewind\'s row): a later row takes the rewind back', waits);
    const pane = MUT.write('src/message-window.js', anchored(read('src/message-window.js'), '} this._pastTheLast(); } finally', '} } finally', 'end-unmet: src/message-window.js'), 'end-unmet-window', { esm: false }), unmet = await endHealed(mgr('end-unmet', "require('./message-window.js')", `require(${J(pane)})`));
    ok(unmet[0] === 0 && unmet[1] > 0, 'RED (the yielding conversion does not meet what was passed over at its end): the rewind the program took back strikes the cards out', unmet);
    // who came from above: each line of the rule
    const aboveBy = (tag, a, b) => aboveWrong(MUT.load('src/read-once.js', anchored(read('src/read-once.js'), a, b, `${tag}: src/read-once.js`), tag)).map((x) => x[0]);
    const lax = [aboveBy('times-alone', 'older.filter((o) => o.shorter || rows.has(o.row))', 'older'), aboveBy('any-compaction', 'if (t >= first) shorter = t;', 'shorter = t;'), aboveBy('never-ends', ' else if (shorter && t > shorter && (r.type === \'user\' || r.type === \'assistant\')) shorter = null;', ''), aboveBy('any-row-ends-it', ' && (r.type === \'user\' || r.type === \'assistant\')) shorter = null;', ') shorter = null;'), aboveBy('own-place', 'if (!passed.has(id)) last = i;', 'last = i;'), aboveBy('row-goes-on', 'if (t >= first || ofCompaction(r)) {', 'if (t >= first) {'), aboveBy('no-rows', '|| rows.has(o.row)', '')];
    ok(lax.every((x) => x.length > 0), 'RED (the times alone; a compaction older than the list\'s first; one whose stretch never ends; one that ends at any row; one that has a place below; a row that goes on past a compaction; no row at all): a small list each turns', lax.map((x) => x.slice(0, 2)));
    // the door, its cut's module changed
    const cutter = (tag, a, b) => MUT.write('src/rewind-cut.js', anchored(read('src/rewind-cut.js'), a, b, `${tag}: src/rewind-cut.js`), tag, { esm: false }), doorBy = (tag, a, b) => MUT.load('src/rewind-door.js', anchored(read('src/rewind-door.js'), "require('./rewind-cut.js')", `require(${J(cutter(tag, a, b))})`, `${tag}: src/rewind-door.js`), tag).rewindPlanOf;
    const byFile = misnamed(doorBy('last-by-the-file', 'const list = inSaidOrder(messages);\n  for', 'const list = messages;\n  for')).bad, sumToo = misnamed(doorBy('summary-seen', 'if (wasRead(list[i], by) && !isSummary(list[i])) return', 'if (wasRead(list[i], by)) return')).bad;
    ok(byFile.length > 0 && sumToo.length > 0, 'RED (the last question by the list, or the summary taken for one): the program is told another than the one said last', [byFile.length, sumToo.length]);
    const taken = cutter('summary-taken', ' || (isSummary(m) && !(targetUuid && m.uuid === targetUuid))', ''), takes = struck(cardsOf(readerOf([...KEPT, KEPTROW()]).raw(), manager(mgr('summary-taken', "require('./rewind-cut.js')", `require(${J(taken)})`))));
    const flagless = MUT.load('src/history-pass.js', anchored(read('src/history-pass.js'), ' if (isSummary(m)) f |= F_SUMMARY;', '', 'row-says-nothing: src/history-pass.js'), 'row-says-nothing');
    ok(takes.length === struck(cardsOf(readerOf([...KEPT, KEPTROW()]).raw())).length + 1 && pageOf(flagless)[2] === 'rollback', 'RED (a cut that takes the summary; a pass\'s row that does not say it is one): it is struck, in the list and in a page', [takes.length, pageOf(flagless)]);
    ok(stoodAs(mgr('summary-unmarked', '      if (raw.isCompactSummary === true) msg.summary = true;', ''), SUMMED[0]) === false, 'RED (the record\'s mark not kept on its card): a summary in other words is taken back like a message');
    const byEnd = MUT.load('src/normalizers.js', anchored(read('src/normalizers.js'), 'if (inside && slabLastAt < slabFirstAt)', 'if (false)', 'slab-by-the-end: src/normalizers.js'), 'slab-by-the-end'), firstMet = MUT.load('src/server/channel-touches.js', anchored(read('src/server/channel-touches.js'), 'if (!m.saidAbove) break; }', 'break; }', 'turn-first-met: src/server/channel-touches.js'), 'turn-first-met');
    const slabRed = await slabBy(byEnd), inPlace = mgr('slot-in-place', 'p.slot = m.rewound ? (m.saidAbove ? -1 : i) : Infinity;', 'p.slot = m.rewound ? i : Infinity;');   // stale-pins: kept — the red copy's own text
    ok(slabRed.slabLastAt < slabRed.slabFirstAt && turnBy(firstMet) < stamps([ENDS[12]])[0] && tookBy(inPlace)[0] === false, 'RED (the last line\'s time, the first question met, the card\'s place in the list): the list ends before it begins, the turn began too early, what was taken back stands', [slabRed, turnBy(firstMet), tookBy(inPlace)]);
    const every = store('any-id-above', [['else if (above && inFileById(msg)) unplaced = true;', 'else unplaced = true;']]);
    ok(readerOf(W5, { by: every, buffer: ringOf(...W5.slice(2, 12), said('msg_un2', 'never written'), W5[24]) })._residentStart.ahead === true, 'RED (any message of the ring the file does not name is from above): a list of the whole file says it holds cards from above it');
    const S = FILES['three places'], gap = startsOf(S).map((b, i) => (i > 14 ? b + ONCE.LONG_LINE : b)), span = store('gap-as-length', [[' > ONCE.LONG_LINE) && longKept(jsonl[i]);', ' > ONCE.LONG_LINE);']]);
    ok(who(readerOf(S, { by: span, starts: gap, end: gap.at(-1) + 10 }).raw()).length === owed(S, 0).length + 1, 'RED (what lies between two starts taken for one line): the short record before the gap stands twice');
  }
} catch (e) { ok(false, `the suite ended early: ${e && e.stack}`); }
finally { try { CX.transcriptPool().close(); } catch { } }
report();
