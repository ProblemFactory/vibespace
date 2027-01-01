#!/usr/bin/env node
// AN ANTIGRAVITY CONVERSATION's OLDER PART (row B-54e3, E8 unit 8a; lane lg-providers, 主开发 r15393). agy keeps every step of a conversation in
// its own transcript.jsonl; the wrapper's journal and the hub's ring of it hold the newest part alone. The history the hub draws is the
// transcript's steps, then the KEPT HEAD (what the hub's ring cut, src/server/journal-head.js), then the ring (src/agy-backfill.js).
//   ① A TRANSCRIPT PAST ITS READ BOUND (16 MiB): made here, a conversation of some 20 MiB with the ring a wrapper leaves of it, read by the
//     descriptor's own two doors (store.warmTranscript, store.SessionMessages) and drawn by its own normalizer. Every turn between the first
//     one drawn and the last is drawn, once, in order; what stands before the first one drawn is SAID, once. RED: the read from the file's start
//     (the release's) — turns in the middle drawn nowhere, nothing said.
//   ② THE BOUND, SMALL: what is appended is read on; past the budget the oldest go; a stretch longer than the budget leaves no hole; the history never
//     opens on a tool's result, and does not jump to the next question; what is not drawn is said, by the read that knows it. RED: the jump.
//   ③ THE KEPT HEAD, the real parser on the stream: what the transcript lacks — a skipped tool's card and its answer, a notice, a
//     helper's card and its own steps — is drawn from the head, every turn once; after a restart too. REDS: the store without its word; the
//     reader without the transcript over the head; the helpers' steps left in the head; a start only the head holds, by its row or by an older
//     wrapper's line, not asked.
//   ④ A CRASH: the head and the next life's ring do not meet — the transcript fills the hole, every turn once, the messages that waited when it opened
//     too, each landed at its place. REDS: the hole left; the waiting ones not looked for; a peer's message not known. THE SAME CRASH WITH THE TRANSCRIPT
//     KEPT FROM PAST THE HOLE ON (主开发 r15545): they are landed by the records alone. REDS: not landed («Queued» for good); each rule taken out.
//   ⑤ THE LAWS of the kept head for this store (record 4586's): 0600, removed at the end and by the age sweep, none written for an ended
//     conversation, in no export, no synchronous read on the loop, a failed keep held whole and said; the wrapper's file bound.
// Run: node scripts/test-agy-kept-head.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof n !== 'string') throw new Error('ok(cond, name, extra?)'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 900) : '')); } };
const ROOT = scratchDir('agy-kept-head'), M = mutantCopies('agy-kept-head', REPO);
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const HOME = path.join(ROOT, 'home'); fs.mkdirSync(HOME, { recursive: true });
process.env.HOME = HOME;   // the machine login's store: this suite's own folder

const AS = require(path.join(REPO, 'src/agy-store.js')), BF = require(path.join(REPO, 'src/agy-backfill.js')), H = require(path.join(REPO, 'src/harnesses/antigravity.js'));
const HD = require(path.join(REPO, 'src/server/journal-head.js')), WF = require(path.join(REPO, 'src/server/wrapper-files.js'));
const { AcpMessageManager, parseAcpBufferRecords } = require(path.join(REPO, 'src/acp-message-manager.js'));
const src = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const READ_BOUND = 16 * 1024 * 1024, WRAPPER_RING = 800000;
const T0 = Date.UTC(2026, 11, 1, 8, 0, 0), at = (i) => new Date(T0 + i * 1000).toISOString();

// ── one conversation: a turn = four steps (the person's words, the agent's call, its result, the agent's answer) ──
const X = 'x'.repeat(60000);
const convOf = (n) => `c0de0000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const stepLine = (i, out = 60000) => {
  const t = Math.floor(i / 4), k = i % 4, base = { step_index: i, status: 'DONE', created_at: at(i) };
  if (k === 0) return { ...base, source: 'USER_EXPLICIT', type: 'USER_INPUT', content: `question ${t}` };
  if (k === 1) return { ...base, source: 'MODEL', type: 'PLANNER_RESPONSE', content: `answer ${t} begins`, tool_calls: [{ name: 'run_command', args: { CommandLine: `"echo ${t}"` } }] };
  if (k === 2) return { ...base, source: 'MODEL', type: 'GENERIC', content: `Created At: ${at(i)}\nCompleted At: ${at(i)}\nCommand exited with code 0.\n\nCommand output:\n${t} ${X.slice(0, out)}\n` };
  return { ...base, source: 'MODEL', type: 'PLANNER_RESPONSE', content: `answer ${t} done` };
};
const linesOf = (from, to, out) => { const l = []; for (let i = 4 * from; i < 4 * to; i++) l.push(JSON.stringify(stepLine(i, out))); return l.join('\n') + '\n'; };
const storeFile = (conv) => path.join(HOME, '.gemini', 'antigravity-cli', ...AS.storePaths(conv).transcript.split('/'));
const putStore = (conv, text) => { const f = storeFile(conv); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); return f; };
const rec = (i, o) => ({ ts: at(i), type: 'acp', ...o });
const upd = (conv, i, update) => rec(i, { kind: 'update', sessionId: conv, update });
const says = (conv, i, text) => upd(conv, i, { sessionUpdate: 'agent_message_chunk', messageId: `${conv}:${i}`, content: { type: 'text', text } });
const asks = (t, i, text = `question ${t}`) => rec(i, { kind: 'user', msgId: `m${t}`, content: [{ type: 'text', text }], peer: null });
/** the records the LIVE wrapper journals for turn t (its shapes; a tool's output clipped at its 20 000) */
const journalOf = (conv, t, { out = 20000, call = { title: 'run_command', kind: 'execute', rawInput: { command: `echo ${t}` } } } = {}) => {
  const i = 4 * t;
  return [
    asks(t, i), says(conv, i + 1, `answer ${t} begins`),
    upd(conv, i + 2, { sessionUpdate: 'tool_call', toolCallId: `${conv}:${i + 2}`, ...call, status: 'in_progress' }),
    upd(conv, i + 2, { sessionUpdate: 'tool_call_update', toolCallId: `${conv}:${i + 2}`, status: 'completed', content: [{ type: 'content', content: { type: 'text', text: `${t} ${X}`.slice(0, out) } }] }),
    says(conv, i + 3, `answer ${t} done`),
  ];
};
const textOf = (recs) => recs.map((r) => JSON.stringify(r) + '\n').join('');
const turnsText = (conv, from, to) => { let t = ''; for (let k = from; k < to; k++) t += textOf(journalOf(conv, k)); return t; };
/** the wrapper's own cut of its buffer: the newest WRAPPER_RING characters, from the first line's start after the cut */
const ringOf = (text) => (text.length > WRAPPER_RING ? text.slice(text.indexOf('\n', text.length - WRAPPER_RING) + 1) : text);
const sessionOf = (conv, buffer = '') => ({ backend: 'antigravity', backendSessionId: conv, mode: 'chat', host: 'local', _accountId: null, buffer });
const wordsOf = (m) => (m.content || []).map((b) => b.text || '').join('');
const draw = (raw, { cardsLate = false } = {}) => { const mm = new AcpMessageManager('hub-1'); mm.cardsLate = cardsLate; mm.convertHistory(raw); return mm; };
/** what of a conversation is drawn: its first and last turn, how many between them nowhere, whether each stands once and in order, each answer once */
const reach = (mm, last) => {
  const q = mm.messages.filter((m) => m.role === 'user').map((m) => Number((/^question (\d+)$/.exec(wordsOf(m)) || [])[1])).filter(Number.isFinite);
  const ends = mm.messages.filter((m) => m.role === 'assistant').flatMap((m) => [...wordsOf(m).matchAll(/answer (\d+) done/g)].map((x) => Number(x[1]))), once = new Set(ends);
  const missing = [], unanswered = []; for (let t = q[0]; t <= last; t++) { if (!q.includes(t)) missing.push(t); if (!once.has(t)) unanswered.push(t); }
  return { first: q[0], last: q[q.length - 1], drawn: q.length, missing: missing.length, from: missing[0], to: missing[missing.length - 1], order: q.every((t, i) => i === 0 || t === q[i - 1] + 1), answers: ends.length === once.size && !unanswered.length };
};
const whole = (r, first, last) => r.first === first && r.last === last && r.missing === 0 && r.order && r.answers;
/** everything the hub writes to its journal meanwhile, heard */
const hearing = async (fn) => {
  const heard = [], real = { log: console.log, warn: console.warn, error: console.error };
  for (const k of Object.keys(real)) console[k] = (...a) => { heard.push(a.map(String).join(' ')); };
  try { return { got: await fn(), heard }; } finally { Object.assign(console, real); }
};
const bfCopy = (find, to, tag) => M.load('src/agy-backfill.js', anchored(src('src/agy-backfill.js'), find, to, tag), tag);
/** THE RELEASE's READ: from the file's start, the budget its end */
const fromStart = (tag) => M.load('src/agy-backfill.js', anchored(src('src/agy-backfill.js'), /linesFrom\(rel, (same \? was\.next : 0|0), maxBytes, \{ tail: true \}\)/, 'linesFrom(rel, $1, maxBytes)', tag, { count: 2 }), tag);

console.log('— ① a transcript past its read bound');
{
  const CONV = convOf(1), TURNS = 340, file = putStore(CONV, linesOf(0, TURNS)), size = fs.statSync(file).size;
  const ring = ringOf(turnsText(CONV, 280, TURNS)), ringFirst = Math.floor(AS.ringStart(parseAcpBufferRecords(ring), CONV).first / 4);
  // the two doors every attach goes through, twice
  const open = () => hearing(async () => { const s = sessionOf(CONV, ring), warmed = await H.store.warmTranscript(CONV, '/home/u/proj', { remote: false, session: s }); return { warmed, mm: draw(new H.store.SessionMessages(s, 'hub-1', {}).raw()) }; });
  const first = await open(), again = await open();
  const R1 = reach(first.got.mm, TURNS - 1), opens = BF.historyOf(sessionOf(CONV)).steps[0], said = first.heard.filter((l) => l.includes(CONV)), facts = { size, bound: READ_BOUND, ringFirst, ...R1, opens: `${opens.idx} ${opens.type}`, said };
  console.log('  · ' + JSON.stringify(facts));
  ok(first.got.warmed === true && size > READ_BOUND + 1024 * 1024 && ring.length <= WRAPPER_RING && ringFirst > 290 && R1.last === TURNS - 1,
    `PREMISE: a transcript of ${size} bytes (its read bound ${READ_BOUND}), the wrapper's ring of ${ring.length} characters beginning at turn ${ringFirst} of ${TURNS}, the newest turn drawn`, facts);
  ok(R1.missing === 0 && R1.order && R1.answers && R1.first > 0 && R1.first < ringFirst - 200,
    `NO HOLE: every turn from the first question drawn (${R1.first}) to the newest is drawn, once, in order, with its answer`, facts);
  ok(said.length === 1 && said[0].includes(`from step ${opens.idx} on`) && opens.type !== 'GENERIC' && opens.idx <= 4 * R1.first && opens.idx > 4 * R1.first - 4 && !again.heard.some((l) => l.includes(CONV)) && reach(again.got.mm, TURNS - 1).first === R1.first,
    `WHAT IS NOT DRAWN IS SAID, once, by the conversation's id and the step its history begins at (${said[0] || 'nothing'})`, { said, again: again.heard });
  const RB = fromStart('release-read'), red = await hearing(async () => { const s = sessionOf(CONV, ring); await RB.warmHistory(CONV, { session: s }); return draw(new RB.AgySessionMessages(s, 'hub-1', {}).raw()); });
  const RR = reach(red.got, TURNS - 1);
  ok(RR.first === 0 && RR.missing > 5 && RR.to >= ringFirst - 1 && RR.to <= ringFirst && !red.heard.some((l) => l.includes(CONV)),
    `RED (the read from the file's start): turns ${RR.from} to ${RR.to} drawn nowhere (${RR.missing}), and nothing says so`, RR);
  fs.rmSync(path.dirname(file), { recursive: true, force: true }); BF._historyCache.clear();
}

console.log('— ② the bound, small');
{
  const CONV = convOf(2), OUT = 1000, KB = 64 * 1024, file = putStore(CONV, linesOf(0, 100, OUT)), warm = (B = BF, conv = CONV) => B.warmHistory(conv, { session: sessionOf(conv), maxBytes: KB });
  const stateOf = (B = BF, conv = CONV) => { const e = B.historyOf(sessionOf(conv)), ix = e.steps.map((s) => s.idx); return { first: ix[0], last: ix[ix.length - 1], n: ix.length, bytes: e.bytes, capped: e.capped, run: ix.every((x, i) => i === 0 || x === ix[i - 1] + 1), opens: e.steps[0].type }; };
  await warm(); const a = stateOf();
  fs.appendFileSync(file, linesOf(100, 105, OUT)); await warm(); const b = stateOf();
  fs.appendFileSync(file, linesOf(105, 205, OUT)); await warm(); const c = stateOf();
  const lawful = (s, last) => s.capped && s.run && s.last === last && s.first > 0 && s.opens !== 'GENERIC' && s.bytes <= KB && s.bytes > KB - 4000;
  ok(lawful(a, 399) && lawful(b, 419) && b.first > a.first && lawful(c, 819) && c.first > 419,
    `a budget of 64 KB holds the NEWEST steps, always to the file's end and one after another: at first ${a.first} to ${a.last}; five turns appended ${b.first} to ${b.last} (the oldest gone); a stretch longer than the budget ${c.first} to ${c.last} — none opens on a tool's result`, { a, b, c });
  const RB = fromStart('small-start'); await warm(RB); const r = stateOf(RB);
  ok(r.first === 0 && r.last < 819 && !r.capped, `RED (the read from the start): steps ${r.first} to ${r.last}, never the newest, and it does not know it is short`, r);
  fs.writeFileSync(file, linesOf(0, 3, OUT)); await warm(); const shrunk = stateOf();
  ok(shrunk.first === 0 && shrunk.last === 11 && shrunk.run && !shrunk.capped, 'a transcript that shrank while its kept part was cut is read again from its start, and is whole', shrunk);
  // where a cut history opens: never on a tool's result, and not at the next question when that is a turn longer than the budget away
  const SKIP = "      while (drop < steps.length && steps[drop].type === 'GENERIC') bytes -= steps[drop++].bytes || 0;\n", noSkip = bfCopy(SKIP, '', 'no-skip'), jump = bfCopy(SKIP, "      const turn = steps.findIndex((s, i) => i >= drop && s.type === 'USER_INPUT'); while (drop < turn) bytes -= steps[drop++].bytes || 0;\n", 'jump');
  const E2 = convOf(21), L2 = convOf(22); putStore(E2, linesOf(0, 100, OUT));
  const openings = async (B) => { const seen = []; for (let k = 0; k < 10; k++) { await B.warmHistory(E2, { session: sessionOf(E2), maxBytes: KB - 200 * k }); seen.push(stateOf(B, E2).opens); } return seen.filter((x) => x === 'GENERIC').length; };
  const LONG = 200, longTurn = [stepLine(0), ...Array.from({ length: LONG }, (_, k) => ({ ...stepLine(k % 2 ? 2 : 1, OUT), step_index: k + 1 })), { ...stepLine(0), step_index: LONG + 1, content: 'a short question' }, { ...stepLine(3), step_index: LONG + 2 }];
  putStore(L2, longTurn.map((s) => JSON.stringify(s)).join('\n') + '\n'); await warm(BF, L2); await warm(jump, L2);
  const inside = stateOf(BF, L2), jumped = stateOf(jump, L2), onResults = await openings(BF), bare = await openings(noSkip);
  ok(inside.last === LONG + 2 && inside.run && inside.opens === 'PLANNER_RESPONSE' && inside.bytes > KB - 4000 && inside.bytes <= KB && onResults === 0, `one turn longer than the budget, then a short question: the history opens inside that turn (${inside.n} steps, ${inside.bytes} B); of ten budgets none opens on a tool's result`, { inside, onResults });
  ok(jumped.n === 2 && jumped.opens === 'USER_INPUT' && bare > 0, `RED: the jump to the next question leaves ${jumped.n} steps of ${LONG + 3}; the cut as it falls opens on a tool's result (${bare} of ten)`, { jumped, bare });
  // a budget the transcript just fits; one byte less; the budget falling at a line's start and inside a line; a budget under one line
  const T3 = convOf(3), text3 = linesOf(0, 6, 50), size3 = Buffer.byteLength(text3), line0 = Buffer.byteLength(text3.split('\n')[0]) + 1; putStore(T3, text3);
  const reader = require(path.join(REPO, 'src/agy-store-fs.js')).storeReader(HOME), parses = (l) => { try { JSON.parse(l); return true; } catch { return false; } };
  const readBy = async (maxBytes) => { const g = await reader.linesFrom(AS.storePaths(T3).transcript, 0, maxBytes, { tail: true }); return `${g.lines.length} lines from byte ${g.start}${g.capped ? ', cut' : ''}, ${g.lines.every(parses) ? 'whole' : 'TORN'}, to ${g.next === size3 ? 'the end' : g.next}`; };
  const edge = []; for (const n of [size3, size3 - 1, size3 - line0, size3 - line0 - 1, 3]) edge.push(await readBy(n));
  const cutWhole = (s, n) => s.startsWith(`${n} lines from byte `) && s.endsWith(', cut, whole, to the end');
  ok(edge[0] === '24 lines from byte 0, whole, to the end' && edge[1] === `23 lines from byte ${line0}, cut, whole, to the end` && edge[2] === edge[1] && cutWhole(edge[3], 22) && cutWhole(edge[4], 0),
    `the read from the end begins at a whole line, wherever the budget falls (${edge.join(' · ')})`, edge);
  // a stretch in which no line ends yet (a step longer than the budget, half written): what was kept stands, and it is asked again from its place
  const F2 = convOf(23), text2 = linesOf(0, 4, 50), size2 = Buffer.byteLength(text2), f2 = putStore(F2, text2); await warm(BF, F2);
  fs.appendFileSync(f2, JSON.stringify(stepLine(16)).slice(0, -2) + 'y'.repeat(KB + 5000)); await warm(BF, F2); const half = { ...stateOf(BF, F2), next: BF._historyCache.get(F2).next };
  const FS_REL = 'src/agy-store-fs.js', noBack = M.load(FS_REL, anchored(src(FS_REL), /^      if \(part\) next = start = from;.*\n/m, '', 'no way back'), 'no-way-back');
  const tornAt = (await noBack.storeReader(HOME).linesFrom(AS.storePaths(F2).transcript, size2, KB, { tail: true })).next;
  fs.appendFileSync(f2, '"}\n' + linesOf(5, 6, 50)); await warm(BF, F2); const after2 = stateOf(BF, F2);
  ok(half.n === 16 && half.last === 15 && half.next === size2 && after2.first === 20 && after2.last === 23 && after2.capped && tornAt > size2, `a step longer than the budget, half written: the ${half.n} steps kept stand and the next read asks from their end; written whole, the steps after it are drawn. RED (no way back): the next read would begin inside that step's line (${tornAt - size2} characters in)`, { half, after2, tornAt, size2 });
  // said, and not said
  const S4 = convOf(4); putStore(S4, linesOf(0, 100, OUT)); await warm(BF, S4);
  const all = Array.from({ length: 100 }, (_, t) => journalOf(S4, t, { out: 50 })).flat(), words = [], say = (l) => words.push(l);
  const start = BF.withHistory(sessionOf(S4), all, { say }), none = words.length, tail = BF.withHistory(sessionOf(S4), all.slice(-40), { say }), once = words.length;
  BF.withHistory(sessionOf(S4), all.slice(-40), { say });
  ok(start.length === all.length && none === 0 && tail.length > 40 && once === 1 && words.length === 1 && words[0].includes(S4) && !/question|answer/.test(words[0]),
    'a conversation whose records begin at its first message says nothing, whatever its transcript\'s size; one that begins later says it once, by its id, never its words', { none, once, words });
  const S5 = convOf(24), S6 = convOf(25); for (const c of [S5, S6]) putStore(c, linesOf(0, 100, OUT)); await warm(BF, S5);
  const later = BF.withHistory(sessionOf(S5), all.map((r) => JSON.parse(JSON.stringify(r).replaceAll(S4, S5))).slice(50), { say: (l) => words.push(l) });
  ok(later.length === all.length - 50 && words.length === 2 && words[1].includes(S5) && words[1].includes(`from step ${4 * 10 + 1} on`), 'records that begin past the start and before all that is read of the transcript: said by the step they begin at', words[1]);
  // …by the read that knows it: where a head is kept the ring alone begins later than the history does (it says nothing), and so does a head that could not be read
  const textFrom = (from, to) => { let t = ''; for (let k = from; k < to; k++) t += textOf(journalOf(S6, k, { out: 50 })); return t; }, ring6 = textFrom(90, 100);
  const readerS = (B, read = async () => ({ parts: [textFrom(10, 90)], ring: ring6, snapshot: ring6 })) => new B.AgySessionMessages(sessionOf(S6, ring6), 'hub-1', { wholeRead: read });
  const saidBy = async (B, fn) => (await hearing(() => fn(B))).heard.filter((l) => l.includes(S6)).map((l) => (/from step (\d+) on/.exec(l) || [])[1]).join();
  const early = async (B) => readerS(B).raw(), broken = async (B) => { const r = readerS(B, async () => { throw new Error('unreadable'); }); await r.rawAsync(); return r.raw(); }, wholeOne = async (B) => { const r = readerS(B); r.raw(); const w = readerS(B); await w.rawAsync(); return w.raw(); };
  const hasty = bfCopy('withHistory(this._session, this._all, this.rawAsync ? { say: null } : {})', 'withHistory(this._session, this._all)', 'hasty'); await warm(BF, S6); await warm(hasty, S6);
  const S = [await saidBy(BF, early), await saidBy(BF, broken), await saidBy(BF, wholeOne)], RS = await saidBy(hasty, wholeOne);
  ok(S[0] === '' && S[1] === '' && S[2] === '41' && Number(RS) > 200, `a conversation with a head: the ring's read says nothing, a head that could not be read says nothing, the whole read says its step (${S[2]}); RED (the first read says it): step ${RS}, for good`, { S, RS });
  BF._historyCache.clear();
}

// ── the hub's side of a live conversation: the REAL parser on its stream (its one trim hands every cut to the head), the head in this leg's folder
const ACPE = require(path.join(REPO, 'src/server/stdout/acp-events.js'));
const ENGINE = { noteTurnEnd() { }, sessionModelFor: () => null, noteTurnRunning() { }, noteTurnStart() { }, recordIsLate: () => false, noteBoundWall() { }, feedOwedLine() { } };
const FEED = { feedLive() { }, broadcastToSession() { }, broadcastActiveSessions() { }, readSessionMeta: () => null, writeSessionMeta() { }, updateSessionTodos() { } };
const syncWriter = () => ({ dirty(file, o) { const p = o.produce(); if (p && p.append) { fs.appendFileSync(file, p.append, { mode: o.mode }); o.onWritten(true, null); } }, durable: async () => true, forget() { } });
const dirOf = (tag) => { const d = path.join(ROOT, `heads-${tag}`); fs.mkdirSync(d, { recursive: true }); return d; };
/** one hub life of a conversation: its session (the ring a start seeds), the stream's parser attached; every cut lands in `dir` */
const lifeOf = (conv, sid, dir, { buffer = '', writer = syncWriter(), log = () => { } } = {}) => {
  const s = sessionOf(conv, buffer); let cb = null;
  ACPE.create({ engine: ENGINE, deliverRef: null }).attach(s, sid, { onData: (f) => { cb = f; } }, FEED);
  HD.noteLife(s, sid, { buffersDir: dir, writer, log });   // the attach's own line, with this leg's folder and journal (a suite names no default one)
  const feed = (text) => {
    const was = HD.keepCut; HD.keepCut = (a, b, t, o = {}) => was(a, b, t, { ...o, buffersDir: dir, writer, log });   // the line that hands the cut is acp-events' own
    try { for (let o = 0; o < text.length; o += 65521) cb(text.slice(o, o + 65521)); } finally { HD.keepCut = was; }
  };
  return { s, sid, dir, feed };
};
const readerOf = ({ s, sid, dir }, { B = BF, store = H.store, ringOnly = false } = {}) => new B.AgySessionMessages(s, sid, { buffersDir: dir, ringOnly, ...HD.readerWords(store, s, sid, { buffersDir: dir, ringOnly }) });   // as the hub's wiring builds it
/** a SHOWN attach's read: the warm, the whole reader off the loop, then the rebuild's turn */
const readWhole = async (life, { B = BF, store = H.store } = {}) => {
  await B.warmHistory(life.s.backendSessionId, { session: life.s }); await B.warmCards(life.s);
  const sm = readerOf(life, { B, store });
  if (typeof sm.rawAsync === 'function') await sm.rawAsync();
  return { sm, mm: await cardsBehind(life.s, draw(sm.raw(), { cardsLate: true }), B) };
};
/** …and the helpers' cards that this read asked for itself: it does not wait for them (row B-512b), they come to the drawn list */
const cardsBehind = async (s, mm, B) => {
  B.lateCards(s, { awaited: () => mm.cardsAwaited(), route: (recs) => { for (const r of recs) mm.processLive(r); } });
  for (let k = 0; k < 2000 && mm.cardsAwaited().length; k++) await new Promise((r) => setTimeout(r, 5));
  return mm;
};
const stop = () => HD.handAtStop({ log() { }, budgetMs: 60000 });
const headOf = (dir, sid) => { try { return fs.readFileSync(path.join(dir, `${sid}.head`), 'utf8'); } catch { return ''; } };

console.log('— ③ the kept head');
const CONV3 = convOf(5), SUB = convOf(6), FROM = 20, UNTIL = 140, START = 4 * 25 + 2, STARTKEY = `${CONV3}:${START}`;
putStore(CONV3, linesOf(0, UNTIL, 200));
const card = (status) => rec(START, { kind: 'subagent', toolCallId: STARTKEY, subId: SUB, typeName: 'self', role: 'reviewer', task: 'look at it', status, ...(status === 'completed' ? { result: 'it is fine', endedAt: T0 } : {}), startedAt: T0, steps: 12, files: [], home: HOME });
const helperStep = (k) => rec(START, { kind: 'sub', subId: SUB, toolCallId: STARTKEY, rec: { type: 'acp', kind: 'update', update: { sessionUpdate: 'agent_message_chunk', messageId: `${SUB}:${k}`, content: { type: 'text', text: `helper step ${k}` } } } });
const HELPER = Array.from({ length: 12 }, (_, k) => helperStep(k)), ALL_STEPS = HELPER.map((r) => r.rec.update.content.text).join();
/** what agy's transcript does not hold, each early enough to leave the ring */
const EXTRA = {
  23: [rec(95, { kind: 'permission_request', requestId: 'agy-deny-1-1', sessionId: CONV3, toolCall: { toolCallId: 'agy-deny-1-1', title: 'agy skipped run_command: it needs approval', kind: 'execute', status: 'pending', rawInput: { tool: 'run_command' } }, options: [{ optionId: 'retry', name: 'Allow once and retry', kind: 'allow_once' }, { optionId: 'skip', name: 'Keep skipped', kind: 'reject_once' }] }),
    rec(95, { kind: 'permission_resolved', requestId: 'agy-deny-1-1', outcome: 'selected', optionId: 'skip', optionKind: 'reject_once' })],
  24: [rec(99, { kind: 'notice', level: 'info', text: 'a line only the wrapper said', noticeKind: 'suite' })],
  25: [card('running'), ...HELPER, card('completed')],
};
let journal3 = '';
for (let t = FROM; t < UNTIL; t++) journal3 += textOf([...journalOf(CONV3, t, t === 25 ? { call: { title: 'invoke_subagent', kind: 'other', rawInput: { TypeName: 'self', Role: 'reviewer' } } } : {}), ...(EXTRA[t] || [])]);
const lacks = (mm) => ({
  skipped: mm.messages.filter((m) => m.permission).map((m) => `${m.permission.requestId} ${m.permission.resolved || 'open'}`).join(),
  notice: mm.messages.filter((m) => JSON.stringify(m.content || '').includes('a line only the wrapper said')).length,
  helper: mm.messages.filter((m) => m.taskInfo && m.taskInfo.subId === SUB).map((m) => m.taskInfo.status).join(),
});
const complete = (x) => x.skipped === 'agy-deny-1-1 denied' && x.notice === 1 && x.helper === 'completed';
const helperSteps = (s) => ((s.subagentBuffers && s.subagentBuffers.get(SUB)) || []).map((r) => (r.update && r.update.content && r.update.content.text) || '').join();
{
  const dir = dirOf('kept'), sid = 'sess-agy-kept', one = lifeOf(CONV3, sid, dir); one.feed(journal3);
  const got = await readWhole(one), R3 = reach(got.mm, UNTIL - 1), L3 = lacks(got.mm), head = headOf(dir, sid);
  ok(H.store.keepsHead === true && H.store.ringReader === true && one.s._ringHeadKept === true && one.s.buffer.length <= 1200000 && head.length > 1000000 && !one.s.buffer.includes('agy-deny-1-1') && !one.s.buffer.includes(SUB) && journal3.length === head.length + one.s.buffer.length,
    `PREMISE: Antigravity's store keeps a head — of a journal of ${journal3.length} characters the ring keeps ${one.s.buffer.length} and the head has the rest (${head.length}); the skipped tool, the notice and the helper have left the ring`, { head: head.length, ring: one.s.buffer.length, journal: journal3.length });
  ok(whole(R3, 0, UNTIL - 1) && complete(L3), `the transcript's turns, the head, the ring: every turn 0 to ${UNTIL - 1} once, in order, with its answer — and what agy's own record lacks: the skipped tool's card with its answer, the notice, the helper's card (${JSON.stringify(L3)})`, { R3, L3 });
  // THE STOP, and the next hub life: the ring a start seeds is the wrapper's own file
  stop(); HD.endLife(one.s);
  const two = lifeOf(CONV3, sid, dir, { buffer: ringOf(journal3) }), next = await readWhole(two), R4 = reach(next.mm, UNTIL - 1), L4 = lacks(next.mm);
  ok(whole(R4, 0, UNTIL - 1) && complete(L4) && helperSteps(two.s) === ALL_STEPS,
    `after a stop and a start the same history: every turn once, nothing of it lost (${JSON.stringify(L4)}), and the helper's card opens on all its ${HELPER.length} steps, out of the head`, { R4, L4, steps: helperSteps(two.s) });
  HD.endLife(two.s);
  // what is said between the read and the rebuild's turn is there once, and the helpers' steps wait for it
  const live = lifeOf(CONV3, sid, dir, { buffer: ringOf(journal3) }); await BF.warmHistory(CONV3, { session: live.s });
  const sm = readerOf(live); await sm.rawAsync();
  live.feed(textOf([...journalOf(CONV3, UNTIL), helperStep(12)]));
  const RT = reach(draw(sm.raw()), UNTIL);
  ok(whole(RT, 0, UNTIL) && helperSteps(live.s) === `${ALL_STEPS},helper step 12`, 'a turn and a helper\'s step said between the read and the rebuild are there once', { RT, steps: helperSteps(live.s) });
  // the ring reader (a window not on screen) and a status ask read no head
  const quiet = readerOf(live, { ringOnly: true }); await quiet.rawAsync();
  const RQ = reach(draw(quiet.raw()), UNTIL), askedStatus = await readerOf(live).rawAsync({ statusOnly: true });
  ok(RQ.first > FROM + 20 && RQ.missing === 0 && askedStatus === null, `a window not on screen reads the ring alone (from turn ${RQ.first}), a status ask reads no head`, RQ);
  // A READ NONE OF ITS ASKS WANTS ANY MORE (the socket gone in its middle; 主开发 r15617 (c), src/acp-message-manager.js): the ACP reader ends it and answers no
  // list, and the next ask reads anew on the same reader. A base that has no such word yet is stood in for: its first read answers as that one does
  const turned = () => new Promise((r) => setImmediate(r)), droppedBy = async (B) => {
    const base = Object.getPrototypeOf(B.AgySessionMessages.prototype), was = base._wholeAsync, splice = AS.historySplice; let open = true, reads = 0, passes = 0;
    if (typeof base._drop !== 'function') base._wholeAsync = async function (w) { if (reads++) return was.call(this, w); await turned(); this._rawAsync = null; return null; };
    AS.historySplice = (...a) => { passes++; return splice(...a); };
    try {
      await B.warmHistory(CONV3, { session: live.s });
      const r = readerOf(live, { B }), first = r.rawAsync({ wanted: () => open }); open = false;
      while (r._rawAsync) await turned();
      await r.rawAsync({ wanted: () => true }); const left = await first;
      return { left: left === null ? 'none' : typeof left, passes, drawn: reach(draw(r.raw()), UNTIL) };
    } finally { base._wholeAsync = was; AS.historySplice = splice; }
  };
  const ended = await droppedBy(BF), goesOn = await droppedBy(bfCopy('if (!(await super._wholeAsync(wholeRead))) return null;', 'await super._wholeAsync(wholeRead);', 'goes-on'));
  ok(ended.left === 'none' && ended.passes === 1 && whole(ended.drawn, 0, UNTIL) && goesOn.passes === 2, `a read nobody wants any more ends with no pass of this store's, and the next ask's read has every turn once (RED, going on: its passes run beside that read's, ${goesOn.passes} where one is owed)`, { ended, goesOn });
  HD.endLife(live.s);

  // THE REDS, each over the second life
  const redLife = async (tag, { B = BF, store = H.store } = {}) => { const d = dirOf(tag), id = `sess-${tag}`; fs.copyFileSync(path.join(dir, `${sid}.head`), path.join(d, `${id}.head`)); const L = lifeOf(CONV3, id, d, { buffer: ringOf(journal3) }), g = await readWhole(L, { B, store }); HD.endLife(L.s); return { r: reach(g.mm, UNTIL - 1), l: lacks(g.mm), steps: helperSteps(L.s) }; };
  const plain = M.load('src/harnesses/antigravity.js', anchored(src('src/harnesses/antigravity.js'), '    keepsHead: true,\n', '', 'no-word'), 'no-word');
  const noWord = await redLife('red-word', { store: plain.store });
  ok(whole(noWord.r, 0, UNTIL - 1) && noWord.l.skipped === '' && noWord.l.notice === 0,
    `RED (the store without its word, the release): the turns come from the transcript, and the skipped tool and the notice are gone (${JSON.stringify(noWord.l)})`, noWord);
  const undressed = await redLife('red-dress', { B: bfCopy('  async _wholeAsync(wholeRead) {', '  async _wholeAsyncOut(wholeRead) {', 'undressed') });
  ok(undressed.r.first === FROM && complete(undressed.l), `RED (the ACP reader's whole read as it stands): the turns before the head are not drawn — the history begins at turn ${undressed.r.first}`, undressed);
  const unseeded = await redLife('red-steps', { B: bfCopy('try { seedKept(this._session, all); } catch', 'try { /* MUTANT: the steps stay in the head */ } catch', 'unseeded') });
  ok(whole(unseeded.r, 0, UNTIL - 1) && complete(unseeded.l) && unseeded.steps === '', 'RED (the helpers\' steps left in the head): the helper\'s card stands and opens on nothing', unseeded);

  // A START ONLY THE HEAD HOLDS (an older wrapper's row with no card): the warm looks at the ring, the whole read asks for it
  const FIX = path.join(REPO, 'scripts/fixtures/agy-store'), P = '9c0f0000-0000-4000-8000-0000000000a1', brain = path.join(HOME, '.gemini', 'antigravity-cli', 'brain');
  fs.cpSync(path.join(FIX, 'brain'), brain, { recursive: true });
  fs.copyFileSync(path.join(FIX, 'answer.json'), path.join(brain, P, '.system_generated', 'messages', 'c0000000-0000-4000-8000-0000000000c3.json'));
  const starts = async (tag, B = BF, text = fs.readFileSync(path.join(FIX, 'journal-before-cards.jsonl'), 'utf8')) => {
    const d = dirOf(tag), id = `sess-${tag}`; fs.writeFileSync(path.join(d, `${id}.head`), text);
    const L = lifeOf(P, id, d, { buffer: textOf([says(P, 90, 'much later')]) }), g = await readWhole(L, { B }); HD.endLife(L.s);
    return { cards: g.mm.messages.filter((m) => m.taskInfo && m.taskInfo.subId).map((m) => m.taskInfo.status).join(), later: g.mm.messages.some((m) => wordsOf(m).includes('much later')), lines: g.mm.messages.filter((m) => wordsOf(m).includes('started 1 subagent')).length };
  };
  const seen = await starts('starts'), blind = await starts('starts-red', bfCopy('try { askUnseen(this._session, this._all); } catch { /* the cards kept so far */ }', '', 'blind'));
  ok(seen.cards === 'completed' && seen.later && blind.cards === '' && blind.later, `a helper's start whose row stands in the head, with no card of its own, is asked of the store at the whole read (${seen.cards}); RED (the ring's warm alone): no card`, { seen, blind });
  // …and by an older wrapper's LINE alone (it wrote no row for such a start): said twice in the head, drawn once, the card right after it
  const older = fs.readFileSync(path.join(FIX, 'journal-before-cards.jsonl'), 'utf8').split('\n').filter((l) => !l.includes('"toolCallId"')).flatMap((l) => (l.includes('"noticeKind":"subagents"') ? [l, l] : [l])).join('\n');
  putStore(P, [{ ...stepLine(0), content: 'please start a subagent' }, { ...stepLine(1), step_index: 5, content: '', tool_calls: [{ name: 'invoke_subagent', args: { Role: '示例评审专家', TypeName: 'self' } }] },
    { ...stepLine(2), step_index: 6, content: 'Created the following subagent: {\n  "conversationId": "49120000-0000-4000-8000-0000000000b1"\n}' }, { ...stepLine(3), step_index: 7 }, { ...stepLine(3), step_index: 90 }].map((s) => JSON.stringify(s)).join('\n') + '\n');
  const BYLINE = 'const byLine = rowless.length ? AS.noticeSpawnsOf(records, rowless) : { anchors: new Map(), folded: new Set() };';
  const byLine = await starts('lines', BF, older), unread = await starts('lines-red', bfCopy(BYLINE, 'const byLine = { anchors: new Map(), folded: new Set() };', 'line-unread'), older);
  ok(byLine.cards === 'completed' && byLine.lines === 1 && byLine.later && unread.cards === '' && unread.lines === 2, `an older wrapper's start in the head, a line said twice and no row: one line, its card after it (${byLine.cards}); RED (the line not read back): the line twice, no card`, { byLine, unread });
  // what a card opens on is bounded: the newest 64 helpers, of each its newest 4 000 steps
  const C64 = convOf(26), HELPERS = 66, STEPS = 4002, sub = (h, k) => rec(1, { kind: 'sub', subId: `h${h}`, toolCallId: `${C64}:${h}`, rec: { type: 'acp', kind: 'update', update: { sessionUpdate: 'agent_message_chunk', messageId: `h${h}:${k}`, content: { type: 'text', text: `${h}-${k}` } } } });
  const crowd = textOf([...Array.from({ length: HELPERS - 1 }, (_, h) => sub(h, 0)), ...Array.from({ length: STEPS }, (_, k) => sub(HELPERS - 1, k))]);
  const seeded = async (tag, B = BF) => {
    const d = dirOf(tag), id = `sess-${tag}`; fs.writeFileSync(path.join(d, `${id}.head`), crowd);
    const L = lifeOf(C64, id, d, { buffer: textOf([says(C64, 90, 'later')]) }); await readWhole(L, { B }); HD.endLife(L.s);
    const bufs = L.s.subagentBuffers || new Map(), last = bufs.get(`h${HELPERS - 1}`) || [], word = (r) => r && r.update.content.text;
    return `${bufs.size} helpers from ${[...bufs.keys()][0]}, the last one's ${last.length} steps from ${word(last[0])} to ${word(last[last.length - 1])}`;
  };
  const bounded = await seeded('crowd'), unbounded = await seeded('crowd-red', bfCopy('of [...by].slice(-MAX_SPAWNS)) seedSubs(session, { subId, subs: subs.slice(-KEPT_STEPS) });', 'of by) seedSubs(session, { subId, subs });', 'unbounded'));
  ok(bounded === "64 helpers from h2, the last one's 4000 steps from 65-2 to 65-4001" && unbounded === "66 helpers from h0, the last one's 4002 steps from 65-0 to 65-4001", `of ${HELPERS} helpers in a head: ${bounded}; RED (no bound): ${unbounded}`, { bounded, unbounded });
}

console.log('— ④ a crash: the head and the next ring do not meet');
{
  // the crash's journal: turns 20 to 129; in turn 77 the person sent ten messages while the agent was working — they waited in the wrapper's queue and ran
  // one after another, as data/bin/agy-wrapper.js records it. The hub's last cut falls among those runs: bubbles stand above the hole that run in it
  const CRASH = 130, Q0 = 77, QN = 87;
  const waitsNow = (i, ts, turn = null) => rec(i, { kind: 'queue_changed', items: ts.map((t) => ({ id: `q${t}`, msgId: `m${t}`, preview: `question ${t}`, text: `question ${t}`, ts: T0, kind: 'user', from: null })), turn_id: turn, fresh: true });
  const runs = (i, t, queueId = `q${t}`) => ['prompt_start', 'written'].map((kind) => rec(i, { kind, promptId: `p${t}`, queueId, msgId: `m${t}` })), ends = (i, t) => rec(i, { kind: 'prompt_end', promptId: `p${t}`, stopReason: 'end_turn', error: null });
  const upTo = (from, to) => Array.from({ length: Math.max(0, to - from + 1) }, (_, k) => from + k);
  const crashText = upTo(FROM, CRASH - 1).map((t) => {
    const i = 4 * t, [ask, begins, ...rest] = journalOf(CONV3, t, t === 25 ? { call: { title: 'invoke_subagent', kind: 'other', rawInput: { TypeName: 'self', Role: 'reviewer' } } } : {});
    if (t < Q0 || t > QN) return textOf([ask, ...runs(i, t, null), begins, ...rest, ...(EXTRA[t] || []), ends(i + 3, t)]);
    const sent = t === Q0 ? upTo(Q0 + 1, QN).flatMap((q) => [asks(q, i + 1), waitsNow(i + 1, upTo(Q0 + 1, q), `p${Q0}`)]) : [];
    const [start, written] = runs(i, t, t === Q0 ? null : undefined), rest0 = t > Q0 && t < QN ? [waitsNow(i, upTo(t + 1, QN), `p${t}`)] : [];   // the wait's facts are said again as the turn starts
    return textOf([...(t === Q0 ? [ask] : [waitsNow(i, upTo(t + 1, QN))]), start, ...rest0, written, begins, ...sent, ...rest, ends(i + 3, t)]);
  }).join('');
  const queued = (mm) => mm.messages.filter((m) => m.queueState === 'queued').length;
  const dir = dirOf('crash'), sid = 'sess-agy-crash', one = lifeOf(CONV3, sid, dir); one.feed(crashText); await one.s._headChain; HD.endLife(one.s);   // no stop: what the ring held past the head is handed nowhere
  const stepsIn = (t) => parseAcpBufferRecords(t).map((r) => AS.ringStart([r], CONV3).first).filter(Number.isFinite), ring = ringOf(crashText), hole = { from: Math.max(...stepsIn(headOf(dir, sid))), to: Math.min(...stepsIn(ring)) }, hubRing = one.s.buffer.length;
  ok(hubRing > 900000 && hubRing < 1150000 && hole.from >= 4 * (Q0 + 1) && hole.from < 4 * (QN - 1) && hole.to > 4 * QN + 4, `PREMISE: the hub's ring holds ${hubRing} characters at the crash (a cut comes past 1 200 000 and leaves 800 000: neither is near); the head ends at step ${hole.from}, in the run of a message that had waited, others still waiting; the wrapper's ring begins at step ${hole.to}, past the last of them`, { hubRing, hole });
  const two = lifeOf(CONV3, sid, dir, { buffer: ring }), got = await readWhole(two), R5 = reach(got.mm, CRASH - 1), L5 = lacks(got.mm);
  ok(whole(R5, 0, CRASH - 1) && complete(L5) && queued(got.mm) === 0, 'the steps between them come from agy\'s own record: every turn once, in order, with its answer, the messages that had waited each at its place and none «Queued»', { R5, L5, queued: queued(got.mm) });
  // THE LOOP (主开发 r15469 (e)): each pass over the joined records in a turn of its own, and of a hole its own steps alone are drawn
  const turnsOf = async (tag, B = BF) => {
    const d = dirOf(tag), id = `sess-${tag}`; fs.copyFileSync(path.join(dir, `${sid}.head`), path.join(d, `${id}.head`));
    const L = lifeOf(CONV3, id, d, { buffer: ring }); await B.warmHistory(CONV3, { session: L.s }); await B.warmCards(L.s);
    const real = { conversationRecords: AS.conversationRecords, historySplice: AS.historySplice, unlinkedSpawns: AS.unlinkedSpawns }, met = []; let turn = 0, on = true, handed = 0;
    const tick = () => { turn++; if (on) setImmediate(tick); }; setImmediate(tick);
    for (const k of Object.keys(real)) AS[k] = (...a) => { if (k === 'conversationRecords') handed += a[0].length; met.push(turn); return real[k](...a); };
    try { await readerOf(L, { B }).rawAsync(); } finally { Object.assign(AS, real); on = false; HD.endLife(L.s); }
    return { turns: new Set(met).size, handed, kept: B.historyOf(L.s).steps.length };
  };
  const PASS = /await yieldTurn\(\); try \{/, paced = await turnsOf('crash-turns'), heaped = await turnsOf('crash-heaped', M.load('src/agy-backfill.js', anchored(src('src/agy-backfill.js'), PASS, 'try {', 'heaped', { count: 6 }), 'heaped'));
  ok(paced.turns === 4 && heaped.turns < 4 && paced.handed > 0 && paced.handed <= 2 * (hole.to - hole.from), `the hole, the steps before, the starts asked, the cards: ${paced.turns} passes in ${paced.turns} turns of the loop (RED, no turn between: ${heaped.turns}); the hole's ${paced.handed} steps and calls are drawn, not the ${paced.kept} kept`, { paced, heaped });
  const LANDS = 'await yieldTurn(); try { this._all = landDropped(this._session, this._all); } catch { /* the same */ }';
  const WAITING = 'waiting: [...waits.values()]', blind = M.load('src/agy-backfill.js', anchored(anchored(src('src/agy-backfill.js'), WAITING, 'waiting: []', 'nobody-waited'), LANDS, '', 'nobody-waited'), 'nobody-waited'), d3 = dirOf('crash-blind'); fs.copyFileSync(path.join(dir, `${sid}.head`), path.join(d3, 'sess-crash-blind.head'));
  const doubled = lifeOf(CONV3, 'sess-crash-blind', d3, { buffer: ring }), RD = await readWhole(doubled, { B: blind }), RDr = reach(RD.mm, CRASH - 1); HD.endLife(doubled.s);
  ok(!RDr.order && RDr.drawn > CRASH && queued(RD.mm) === RDr.drawn - CRASH, `RED (the ones that waited not looked for): ${RDr.drawn - CRASH} messages drawn twice, the first bubble of each «Queued» for good`, { RDr, queued: queued(RD.mm) });
  // THE BOUND (主开发 r15545): agy's transcript has outgrown what is kept of it, the hole's steps with it — the messages that waited there are landed by the records alone
  const kept40 = (more = '', tag = 'short-store') => { const text = anchored(src('src/agy-backfill.js'), 'const HISTORY_MAX_BYTES = 16 * 1024 * 1024;', 'const HISTORY_MAX_BYTES = 20 * 1024;', tag); return M.load('src/agy-backfill.js', more ? anchored(text, more, '', tag) : text, tag); };
  const shortOf = async (B, tag) => {
    const d = dirOf(tag), id = `sess-${tag}`; fs.copyFileSync(path.join(dir, `${sid}.head`), path.join(d, `${id}.head`));
    const L = lifeOf(CONV3, id, d, { buffer: ring }), { got: g } = await hearing(() => readWhole(L, { B })); HD.endLife(L.s);
    const shown = g.mm.messages.map((m) => (m.role === 'user' ? Number((/^question (\d+)$/.exec(wordsOf(m)) || [])[1]) : NaN)).filter(Number.isFinite);
    return { from: B.historyOf(L.s).steps[0].idx, queued: queued(g.mm), rises: shown.every((t, i) => i === 0 || t > shown[i - 1]), waited: upTo(Q0 + 1, QN).every((t) => shown.filter((x) => x === t).length === 1), n: shown.length };
  };
  const landed = await shortOf(kept40(), 'crash-short'), afloat = await shortOf(kept40(LANDS, 'short-store-red'), 'crash-short-red');
  ok(landed.from > hole.to && landed.queued === 0 && landed.rises && landed.waited, `agy's record kept from step ${landed.from} on, past the hole: the ${QN - Q0} messages that waited stand each once, in order, at the hole, none «Queued»`, landed);
  ok(afloat.queued > 0 && !afloat.rises && afloat.n === landed.n, `RED (no landing by the records): ${afloat.queued} of them «Queued» at the bottom at every whole read`, afloat);
  // a life later the hole stands inside the head itself
  const LATER = UNTIL + 70, more = turnsText(CONV3, CRASH, LATER); two.feed(more); fs.appendFileSync(storeFile(CONV3), linesOf(UNTIL, LATER, 200)); stop(); HD.endLife(two.s);
  const three = lifeOf(CONV3, sid, dir, { buffer: ringOf(more) }), later = await readWhole(three), R6 = reach(later.mm, LATER - 1); HD.endLife(three.s);
  ok(whole(R6, 0, LATER - 1) && complete(lacks(later.mm)) && queued(later.mm) === 0, 'the hole then stands inside the head: filled all the same, every turn once', R6);
  const B = bfCopy('try { this._all = fillHoles(this._session, this._all); } catch { /* the head and the ring */ }', '', 'unfilled'), d2 = dirOf('crash-red'); fs.copyFileSync(path.join(dir, `${sid}.head`), path.join(d2, 'sess-crash-red.head'));
  const red = lifeOf(CONV3, 'sess-crash-red', d2, { buffer: ringOf(more) }), RH = reach((await readWhole(red, { B })).mm, LATER - 1); HD.endLife(red.s);
  ok(RH.first === 0 && RH.missing > 0 && RH.from >= Math.floor(hole.from / 4) && RH.to <= Math.ceil(hole.to / 4), `RED (the hole left): turns ${RH.from} to ${RH.to} drawn nowhere`, RH);
  // what a hole is, and what is none (PURE over the kept steps)
  await BF.warmHistory(CONV3, { session: sessionOf(CONV3) });
  const A = (i) => says(CONV3, i, `s${i}`), over = rec(7, { kind: 'prompt_end' });
  const keyOf = (r) => (r.kind === 'user' ? `Q${(/(\d+)$/.exec(r.content[0].text) || [])[1]}` : r.update ? String(r.update.messageId || r.update.toolCallId).slice(CONV3.length + 1) : r.kind);
  const TABLE = [
    ['a row alone unnamed is no hole', [asks(1, 4), A(5), A(7), asks(2, 8), A(9)], 'Q1 5 7 Q2 9'],
    ['a turn lost whole, the next bubble there', [asks(1, 4), A(5), A(6), A(7), over, asks(3, 12), A(13), A(14)], 'Q1 5 6 7 prompt_end Q2 9 10 10 11 Q3 13 14'],
    ['a bubble before the hole and one after it', [A(7), asks(2, 8), asks(4, 16), A(17)], '7 Q2 9 10 10 11 Q3 13 14 14 15 Q4 17'],
    ['a bubble in other words is the last one\'s', [A(7), asks(9, 12, 'other words 9'), A(13)], '7 Q2 9 10 10 11 Q9 13'],
    ['nothing after the last named step is added', [asks(1, 4), A(5), A(7)], 'Q1 5 7'],
  ].map(([name, recs, want]) => ({ name, want, is: BF.fillHoles(sessionOf(CONV3), recs).map(keyOf).join(' ') }));
  ok(TABLE.every((x) => x.is === x.want), `a hole is an answer no record names between two steps that are named (${TABLE.map((x) => x.name).join(' · ')})`, TABLE.filter((x) => x.is !== x.want));
  // THE WORD THAT LINES ARE MISSING, where agy's own record has them (row B-333c): numbered lines of three turns, those of the second in no file, read by the whole road; and of a conversation whose record is not there
  {
    const NUM = turnsText(CONV3, 0, 3).trim().split('\n').map((l, i) => ({ ...JSON.parse(l), n: `abcdefgh.${i + 1}` })), one = turnsText(CONV3, 0, 1).trim().split('\n').length, two1 = turnsText(CONV3, 0, 2).trim().split('\n').length, holed = NUM.filter((_, i) => i < one || i >= two1), late = NUM.slice(two1);
    const readOf = async (B, recs, { conv = CONV3, whole = true } = {}) => { const t = recs.map((r) => JSON.stringify(r) + '\n').join('').replaceAll(CONV3, conv), s = sessionOf(conv, t); if (conv === CONV3) await B.warmHistory(conv, { session: s }); const sm = new B.AgySessionMessages(s, 'sess-n-1', { wholeRead: async () => ({ parts: [], ring: t, whole, snapshot: t }) }); await sm.rawAsync(); const mm = draw(sm.raw()); return mm.messages.flatMap((m) => (m.role === 'user' ? [wordsOf(m)] : m.noticeKind === 'own-lines' ? [`${m.content[0].says.code} ${m.content[0].says.n}`] : [])).join(' | '); };
    const full = 'question 0 | question 1 | question 2', LEFT = bfCopy('this._all = filledWords(this._session, this._all);', '', 'the word as it was laid'), got = [await readOf(BF, holed), await readOf(BF, late), await readOf(BF, late, { whole: false }), await readOf(BF, holed, { conv: convOf(28) }), await readOf(BF, late, { conv: convOf(28), whole: false })], red = [await readOf(LEFT, holed), await readOf(LEFT, late)];
    ok(got.slice(0, 3).every((x) => x === full) && got[3] === `question 0 | own-lines-missing ${two1 - one} | question 2` && got[4] === `own-lines-past ${two1} | question 2`, 'a stretch, or a beginning, that is in none of the wrapper\'s files and stands in agy\'s own record: it is drawn, and nobody calls it missing; where that record has nothing of it the word stands at its place, and where a read began in the middle it says how many stand above', got);
    ok(red[0].includes('own-lines-missing') && red[0].includes('question 1') && red[1].includes('own-lines-missing'), 'RED (the word as it was laid): «Missing here», and under it the very steps', red);
    const e3 = BF.historyOf(sessionOf(CONV3)), was = [e3.steps, e3.capped], line = (o = {}) => rec(6, { kind: 'lines_missing', lines: 5, ...o }), told = (recs) => BF.filledWords(sessionOf(CONV3), BF.withHistory(sessionOf(CONV3), BF.fillHoles(sessionOf(CONV3), recs), { say: null })).map(keyOf).join(' ');
    const N = (i) => ({ ...A(i), n: `abcdefgh.${i}` }), alone = told([N(5), line(), N(7)]); e3.steps = was[0].filter((x) => x.idx <= 10); let short; try { short = told([N(5), line(), N(13)]); } finally { e3.steps = was[0]; }
    const EASY = bfCopy("return to < next(i, above, true) || e.steps.some((s) => s.idx > above && s.idx < below && ((s.type === 'PLANNER_RESPONSE' && s.content) || s.type === 'GENERIC') && !named.has(s.idx));", "return e.steps.some((s) => s.idx > above && s.idx < below && s.type === 'PLANNER_RESPONSE' && s.content && !named.has(s.idx));", 'an answer alone is owed'); await EASY.warmHistory(CONV3, { session: sessionOf(CONV3) }); const easy = EASY.filledWords(sessionOf(CONV3), [A(5), line(), A(7)]).map(keyOf).join(' ');
    ok(alone.endsWith('5 lines_missing 7') && short.includes('5 lines_missing ') && easy === '5 7', 'a tool\'s step that stands in agy\'s record and was not put in, and a record that ends before that place: the word stays. RED (an answer alone is owed): the step is gone and nothing says so', { alone, short, easy });
    const ANY = bfCopy('if (at[j] > top && (!ours || records[j].n)) return at[j];', 'if (at[j] >= 0 && (!ours || records[j].n)) return at[j];', 'the next one of any age'); await ANY.warmHistory(CONV3, { session: sessionOf(CONV3) }); const olderEnds = [N(5), line(), N(4), N(7)], kept5 = BF.filledWords(sessionOf(CONV3), olderEnds).map(keyOf).join(' '), any5 = ANY.filledWords(sessionOf(CONV3), olderEnds).map(keyOf).join(' '); ok(kept5 === '5 lines_missing 4 7' && any5 === '5 4 7', 'an older tool that ends right behind that place: the word stays for the step that is missing in front of it. RED (the next one of any age): it goes', { kept5, any5 });
    try { e3.steps = was[0].filter((x) => x.idx >= 9); e3.capped = true; const half = told([A(5), line(), A(13)]), older = told([line({ past: true }), A(13)]); ok(half === '5 lines_missing 9 10 10 11 Q3 13' && older.startsWith('lines_missing 9 '), 'agy\'s record kept from inside that place on: the word stays above what it has; older ones that it has not are said above all that is drawn', { half, older }); } finally { [e3.steps, e3.capped] = was; }
  }
  // WHOSE BUBBLE IT IS, and where it lands (PURE, then drawn). A row = the records, then what they become; one word a record: a number = the agent's answer of that
  // step · m1 / f1 = a person's / a peer's message as it arrived · [m1] = the listing · (m1 = its prompt's start · +m1 = «written» · )m1 = its end (! stopped) ·
  // -m1 = taken out · ~m1 = «not_written» · %m1 = put back into the input box · #4 = a message drawn from the transcript, by its step
  const Q = convOf(27), LONGTEXT = 'a long message '.repeat(30).trim(), TEXTS = { m0: 'go on', m1: 'and the second', m1b: 'and the second', f1: 'look at the tests', f: 'look at the tests', m2: 'first words', 'm2*': 'edited words', m3: 'the last', m4: LONGTEXT, m5: '/model opus' };
  const STEPS_Q = ['go on', 0, 0, 0, 'and the second', 0, 'Message from reviewer:\nlook at the tests', 0, 'only in the hole', 0, 'edited words', 0, 0, 'the last', 0, LONGTEXT.slice(0, 250), 0, 0];
  putStore(Q, STEPS_Q.map((w, i) => JSON.stringify({ step_index: i, status: 'DONE', created_at: at(i), ...(w ? { source: 'USER_EXPLICIT', type: 'USER_INPUT', content: w, ...(i === 15 ? { truncated_fields: ['content'] } : {}) } : { source: 'MODEL', type: 'PLANNER_RESPONSE', content: `a${i}` }) })).join('\n') + '\n');
  const recordOf = (w, i) => {
    const id = w.replace(/^[(+)~%-]/, '').replace(/!$/, ''), p = { promptId: `p-${id}`, queueId: null, msgId: id || undefined };
    if (/^\d+$/.test(w)) return says(Q, Number(w), `a${w}`);
    if (w[0] === '[') return rec(i, { kind: 'queue_changed', items: w.slice(1, -1).split(',').filter(Boolean).map((x) => ({ id: `q-${x}`, msgId: x.replace('*', ''), ...(x[0] === 'm' ? { text: TEXTS[x] } : {}) })) });
    if (w[0] === '(') return rec(i, { kind: 'prompt_start', blocks: 1, ...p });
    if (w[0] === '+') return rec(i, { kind: 'written', ...p });
    if (w[0] === ')') return rec(i, { kind: 'prompt_end', promptId: p.promptId, stopReason: w.endsWith('!') ? 'cancelled' : 'end_turn' });
    if (w[0] === '-') return rec(i, { kind: 'queue_op_result', op: 'remove', id: 'q', ok: true, msg_id: id });
    if (w[0] === '~') return rec(i, { kind: 'not_written', queueId: `q-${id}`, msgId: id, promptId: null, why: 'stop' });
    if (w[0] === '%') return rec(i, { kind: 'queue_dropped', dropId: 'd1', by: 'stop', turnId: null, items: [{ id: `q-${id}`, msgId: id, text: TEXTS[id], attachments: [] }] });
    if (w === 'note') return rec(i, { kind: 'notice', level: 'error', text: 'refused', noticeKind: 'slash-refused' });
    return rec(i, { kind: 'user', ...(w === 'f' ? {} : { msgId: w }), content: [{ type: 'text', text: TEXTS[w] }], peer: w[0] === 'f' ? { name: 'reviewer', body: null, kind: 'peer' } : null });
  };
  const wordOf = (r) => (r.kind === 'user' ? (String(r.msgId || 'f').startsWith(Q) ? `#${String(r.msgId).slice(Q.length + 1)}` : r.msgId || 'f') : r.update ? String(r.update.messageId).slice(Q.length + 1)
    : r.kind === 'queue_changed' ? `[${r.items.map((x) => x.msgId).join()}]` : r.kind === 'prompt_start' ? `(${r.msgId || ''}` : r.kind === 'written' ? `+${r.msgId || r.promptId}` : r.kind === 'prompt_end' ? `)${r.promptId.slice(2)}` : r.kind === 'queue_op_result' ? `-${r.msg_id}` : r.kind === 'not_written' ? `~${r.msgId}` : r.kind === 'queue_dropped' ? `%${r.items.map((x) => x.msgId).join()}` : 'note');
  const parsed = (row) => row.split(' ').map(recordOf), filledBy = async (B, row) => { if (!B.historyOf(sessionOf(Q))) await B.warmHistory(Q, { session: sessionOf(Q) }); return B.fillHoles(sessionOf(Q), parsed(row)); };
  const HEAD0 = 'm0 (m0 +m0 1', ROWS = [
    ['a message that waited when the hole opened', `${HEAD0} m1 [m1] 2 7`, `${HEAD0} m1 [m1] 2 3 [] +m1 5 #6 7`],
    ['the same under an older wrapper, which says no «written»', 'm0 ( 1 m1 [m1] 2 7', 'm0 ( 1 m1 [m1] 2 3 [] 5 #6 7'],
    ['a peer\'s that waited', `${HEAD0} f1 [f1] 2 9`, `${HEAD0} f1 [f1] 2 3 #4 5 [] +f1 7 #8 9`],
    ['a peer\'s at the hole\'s edge', `${HEAD0} 2 f1 (f1 +f1 7`, `${HEAD0} 2 3 #4 5 f1 (f1 +f1 7`],
    ['a peer\'s with no id (an older wrapper)', `${HEAD0} 2 f ( 7`, `${HEAD0} 2 3 #4 5 f ( 7`],
    ['the record that landed it is kept', `${HEAD0} m1 [m1] 2 )m0 [] (m1 +m1 7`, `${HEAD0} m1 [m1] 2 )m0 [] 3 (m1 +m1 5 #6 7`],
    ['one that waited through a whole turn', `${HEAD0} m1 [m1] f1 [m1,f1] 2 3 )m0 [f1] (m1 +m1 5 9`, `${HEAD0} m1 [m1] f1 [m1,f1] 2 3 )m0 [f1] (m1 +m1 5 [] +f1 7 #8 9`],
    ['one edited while it waited', `${HEAD0} m2 [m2] [m2*] 2 12`, `${HEAD0} m2 [m2] [m2] 2 3 #4 5 #6 7 #8 9 [] +m2 11 12`],
    ['one agy cut short in its record', `${HEAD0} m4 [m4] 14 17`, `${HEAD0} m4 [m4] 2 3 #4 5 #6 7 #8 9 #10 11 12 #13 14 [] +m4 16 17`],
    ['one taken back before the hole: another of the same words is drawn', `${HEAD0} m1 [m1] -m1 [] 2 7`, `${HEAD0} m1 [m1] -m1 [] 2 3 #4 5 #6 7`],
    ['one that waits still takes no other\'s place', `${HEAD0} 2 m3 [m3] 7`, `${HEAD0} 2 m3 [m3] 3 #4 5 #6 7`],
    ['a slash command the wrapper refused takes none', `${HEAD0} 2 m5 note 7`, `${HEAD0} 2 m5 note 3 #4 5 #6 7`],
    ['a turn that began in the hole is named by its end', `${HEAD0} 2 7 )x!`, `${HEAD0} 2 3 #4 5 #6 7 +p-x )x`],
    ['holes in an older wrapper\'s part, a newer one\'s part after it', 'm0 ( 1 m1 [m1] 2 7 ) ( m3 [m3] [] 14 ) m4 (m4 +m4 17', 'm0 ( 1 m1 [m1] 2 3 [] 5 #6 7 ) ( #8 9 #10 11 12 m3 [m3] [] 14 ) m4 (m4 +m4 16 17'],
    // …one that LEFT the wait right before the hole (its records stand after the last named step), its words sent again in it (主开发 r15545): by each record that says so, and as a Stop writes them
    ...['-m1', '~m1', '%m1', '~m1 -m1 %m1'].map((left) => [`one that left the wait by ${left}, sent again with the same words`, `${HEAD0} m1 [m1] 2 ${left} [] )m0! m1b (m1b +m1b 7`, `${HEAD0} m1 [m1] 2 ${left} [] )m0 3 m1b (m1b +m1b 5 #6 7`]),
    ['one put back by a Stop before the last named step', `${HEAD0} m1 [m1] ~m1 %m1 [] 2 7`, `${HEAD0} m1 [m1] ~m1 %m1 [] 2 3 #4 5 #6 7`],
    ['one put back into the queue under its own id waits again', `${HEAD0} m1 (m1 ~m1 [m1] 2 7`, `${HEAD0} m1 (m1 ~m1 [m1] 2 3 [] +m1 5 #6 7`],
    ['the same, its start and its leaving after the last named step', `${HEAD0} m1 [m1] 2 [] (m1 ~m1 [m1] 7`, `${HEAD0} m1 [m1] 2 [] (m1 ~m1 [m1] 3 [] +m1 5 #6 7`],
    ['two with the same words: the one that landed has the step, not the one a listing still names', `${HEAD0} m1 [m1] 2 m1b [m1b,m1] [m1] (m1b +m1b 7`, `${HEAD0} m1 [m1] 2 3 m1b [m1b,m1] [m1] (m1b +m1b 5 #6 7`],
    ['a turn that began in the hole and ended there: its steps stand before its end', `${HEAD0} 2 )x! m3 (m3 +m3 14`, `${HEAD0} 2 3 #4 5 #6 7 #8 9 #10 11 12 +p-x )x m3 (m3 +m3 14`],
  ];
  const is = []; for (const [name, row, want] of ROWS) is.push({ name, want, is: (await filledBy(BF, row)).map(wordOf).join(' ') });
  ok(is.every((x) => x.is === x.want), `whose bubble a step is (${is.map((x) => x.name).join(' · ')})`, is.filter((x) => x.is !== x.want));
  const shown = async (B, n) => draw(await filledBy(B, ROWS[n][1])).messages.map((m) => wordsOf(m).replace(/\n/g, ' ') + (m.queueState === 'queued' ? ' (Queued)' : '')).join(', ');
  const D = [await shown(BF, 0), await shown(BF, 1), await shown(BF, 2), await shown(BF, 12)], FIRST = 'go on, a1, a2, a3, and the second, a5, ';
  ok(D[0] === `${FIRST}Message from reviewer: look at the tests, a7` && D[1] === D[0] && D[2] === `${FIRST}look at the tests, a7, only in the hole, a9` && D[3] === `${D[0]}, Interrupted`, 'as a page draws them: each once, at the turn that took it, none «Queued»; the stop of a turn that began in the hole is said', D);
  const deafToPeers = bfCopy("b.r.kind === 'user' && !agySlashCommand", "b.r.kind === 'user' && !b.r.peer && !agySlashCommand", 'peers-unknown'), unnamed = bfCopy('    filled = true;\n', '', 'end-names-nothing'), early = bfCopy('  let says = false;', '  let says = told.size > 0;', 'written-too-early');
  const RQ = [await shown(blind, 0), await shown(deafToPeers, 3), await shown(unnamed, 12), await shown(early, 13)], mixed = await shown(BF, 13);
  ok(RQ[0].split('and the second').length === 3 && RQ[0].includes('and the second (Queued)') && RQ[1].split('look at the tests').length === 3 && !RQ[2].includes('Interrupted') && RQ[3].includes('the last (Queued)') && mixed.includes('the last, a14') && !mixed.includes('Queued'), 'RED: the ones that waited not looked for ⇒ the message twice, its first bubble «Queued»; a peer\'s not known ⇒ the peer\'s message twice; the end that names nothing ⇒ the stop is not said; «written» said in an older wrapper\'s part ⇒ its next message is «Queued» for good', { RQ, mixed });
  // …and what each rule of r15545 is for: the same rows without it
  const back = [await shown(BF, 17), await shown(BF, 22)], WITHOUT = [
    ['the ones that left are not looked at', bfCopy('.filter((b) => !b.gone)', '', 'gone-waits'), 17], ['…nor before the last named step', bfCopy('    for (const id of leftBy(r)) waits.delete(id);\n', '', 'left-waits'), 18],
    ['listed again: it waits again', bfCopy(' for (const id of listed.map(idOf)) if (id && !waits.has(id) && met.has(id)) waits.set(id, met.get(id));', '', 'not-again'), 19], ['a start that was taken back lands nothing', bfCopy('{ gone = true; by = null; }', '{ gone = true; }', 'stale-start'), 20],
    ['the one that landed comes first', bfCopy('.sort((a, b) => a.on - b.on)', '', 'as-they-came'), 21], ['the steps before the end of their turn', bfCopy('      if (i === ends && ', '      if (false && ', 'after-its-end'), 22]];
  const reds = []; for (const [why, B, n] of WITHOUT) reds.push({ why, is: (await filledBy(B, ROWS[n][1])).map(wordOf).join(' '), want: ROWS[n][2], drawn: await shown(B, n) });
  ok(back[0].split('Message from reviewer').length === 2 && !back[0].includes('Queued') && back[1].includes('a12, Interrupted, the last'), 'as a page draws them: a message put back by a Stop and sent again takes its own step and no other\'s; a stop\'s «Interrupted» stands below its turn\'s last reply', back);
  ok(reds.every((x) => x.is !== x.want) && !reds[0].drawn.includes('Message from reviewer') && !reds[4].drawn.includes('Message from reviewer') && reds[5].drawn.includes('a2, Interrupted'), `RED, each rule taken out (${WITHOUT.map((x) => x[0]).join(' · ')}): another\'s message is drawn nowhere; «Interrupted» stands above the turn's replies`, reds.filter((x) => x.is === x.want).concat(reds.slice(0, 1), reds.slice(4)));
  // A LANDING NO RECORD KEEPS (主开发 r15545), by the records alone: the same words. `[m2]@x` = a listing made while x's turn ran (none: the turn that runs there, or none);
  // a prompt's queueId is its message's when a listing named it, null when it was typed while nothing ran — as data/bin/agy-wrapper.js writes the two. `=` = the list as it was
  const lostOf = (row) => {
    const seen = new Set(), over = new Set(); let turn = null;
    return row.split(' ').map((w, i) => {
      const [word, on] = w.split('@'), r = word === 'session' ? rec(i, { kind: 'session', sessionId: Q, how: 'load' }) : recordOf(word, i);
      if (r.kind === 'queue_changed') { r.turn_id = on ? `p-${on}` : turn; for (const x of r.items) seen.add(x.msgId); }
      else if (r.kind === 'prompt_start') { turn = r.promptId; if (!r.msgId) delete r.queueId; else if (seen.has(r.msgId)) r.queueId = `q-${r.msgId}`; }
      else if (r.kind === 'prompt_end') { turn = null; over.add(r.promptId); }
      else if (r.kind === 'not_written' && over.has(`p-${r.msgId}`)) { r.promptId = `p-${r.msgId}`; if (!seen.has(r.msgId)) r.queueId = null; }
      return r;
    });
  };
  const lostWord = (r) => (r.kind === 'session' ? 'session' : wordOf(r)), landedBy = (B, row) => { const recs = lostOf(row), out = B.landDropped(sessionOf(Q), recs); return out === recs ? '=' : out.map(lostWord).join(' '); };
  const H1 = `${HEAD0} m1 [m1] 2`, LOST = [
    ['a prompt typed after the hole: the queue was empty', `${H1} 9 10 )x! m2 (m2 +m2 12`, `${H1} [] +m1 9 10 +p-x )x m2 (m2 +m2 12`],
    ['the same with no end kept', `${H1} m2 (m2 +m2 9`, `${H1} [] +m1 m2 (m2 +m2 9`],
    ['a list made in a later turn names it no more', `${H1} 9 m2 [m2]@x 10 )x! [] (m2 +m2 12`, `${H1} [] +m1 9 m2 [m2] 10 +p-x )x [] (m2 +m2 12`],
    ['a list made between two turns names it no more; another waits on', `${HEAD0} m1 [m1] f1 [m1,f1] 2 )m0 [f1] 9 )m1 [] (f1 +f1 12`, `${HEAD0} m1 [m1] f1 [m1,f1] 2 )m0 [f1] +m1 9 +p-m1 )m1 [] (f1 +f1 12`],
    ['its own start is kept', `${H1} )m0 [] (m1 9 )m1! m2 (m2 +m2 12`, `${H1} )m0 [] (m1 +m1 9 )m1 m2 (m2 +m2 12`],
    ['taken off the list in the turn that listed it: taken back', `${H1} 9 m2 [m2] 10 )m0 [] (m2 +m2 12`, `${H1} 9 m2 -m1 [m2] 10 )m0 [] (m2 +m2 12`],
    ['a list still names it', `${H1} 9 m2 [m1,m2]@x 10`, '='],
    ['no prompt yet after it left the list: the live end', `${H1} )m0 []`, '='],
    ['…nor after the hole\'s own turn', `${H1} 9 )x`, `${H1} 9 +p-x )x`],
    ['listed while the next prompt was made ready', `${HEAD0} )m0 m2 m1 [m1]@m2 (m2 +m2 5`, '='],
    ['stopped before it was written: its leaving is kept', `${H1} )m0 [] )m1! ~m1 m2 (m2 +m2 5`, '='],
    ['another process', 'session m0 (m0 +m0 1 m1 [m1] 2 session m2 (m2 +m2 9', '='],
    ['an older wrapper, which says no «written»', 'm0 ( 1 m1 [m1] 2 9 m2 [m2]@x 10 ) ( 12', '='],
    ['put back while nothing ran, and listed again further down', `${HEAD0} )m0 m1 m2 [m2]@m1 ~m2 []@m1 )m1! ~m1 [m1] m3 (m3 [m1]@m3 +m3 5`, '='],
    ['a list made while the next prompt was made ready names it no more', `${H1} m2 m3 [m3]@m2 (m2 [m3]@m2 +m2 9`, `${H1} [] +m1 m2 m3 [m3] (m2 [m3] +m2 9`],
    ['two waited: in the order of the last list', `${HEAD0} m1 [m1] f1 [f1,m1] 2 9 )x m2 (m2 +m2 12`, `${HEAD0} m1 [m1] f1 [f1,m1] 2 [m1] +f1 [] +m1 9 +p-x )x m2 (m2 +m2 12`],
    ['a conversation\'s first «session», inside its first turn', 'm0 (m0 +m0 m1 [m1] session 1 9 )x m2 (m2 +m2 12', 'm0 (m0 +m0 m1 [m1] session 1 [] +m1 9 +p-x )x m2 (m2 +m2 12'],
    ['three jumps above the hole\'s end: at the widest', `${H1} 4 9 11 )x! m2 (m2 +m2 13`, `${H1} 4 [] +m1 9 11 +p-x )x m2 (m2 +m2 13`],
    ['a hole as wide as the jump over a person\'s own input step: at the later', 'm0 (m0 +m0 1 m1 [m1] m2 [m1,m2] )m0 [m2] (m1 [m2] +m1 3 5 )m2! m3 (m3 +m3 7', 'm0 (m0 +m0 1 m1 [m1] m2 [m1,m2] )m0 [m2] (m1 [m2] +m1 3 [] +m2 5 +p-m2 )m2 m3 (m3 +m3 7'],
    ['a list made in the turn whose end shows the hole still named it', `${H1} 9 m2 [m1,m2]@x 10 )x! [m2] 13 )m1 [] (m2 +m2 16`, `${H1} 9 m2 [m1,m2] 10 +p-x )x [m2] +m1 13 +p-m1 )m1 [] (m2 +m2 16`],
    ['two holes: at the first', `${H1} 9 )x! 14 )y! m2 (m2 +m2 16`, `${H1} [] +m1 9 +p-x )x 14 +p-y )y m2 (m2 +m2 16`],
    ['its own start is kept, the list that dropped it is not', `${H1} (m1 9 )m1! m2 (m2 +m2 12`, `${H1} (m1 [] +m1 9 )m1 m2 (m2 +m2 12`],
  ];
  const lost = LOST.map(([name, row, want]) => ({ name, want, is: landedBy(BF, row) })), whole8 = ROWS.map(([name, row]) => { const r = BF.fillHoles(sessionOf(Q), lostOf(row)); return { name, same: BF.landDropped(sessionOf(Q), r) === r, is: BF.landDropped(sessionOf(Q), r).map(lostWord).join(' ') }; });
  ok(lost.every((x) => x.is === x.want), `where a message landed when no record says it (${lost.map((x) => x.name).join(' · ')})`, lost.filter((x) => x.is !== x.want));
  ok(whole8.every((x) => x.same), `the ${ROWS.length} lists above, their holes filled: nothing more is landed in them`, whole8.filter((x) => !x.same));
  const seen = (B, n) => draw(B.landDropped(sessionOf(Q), lostOf(LOST[n][1]))).messages.map((m) => wordsOf(m).replace(/\n/g, ' ') + (m.queueState ? ` (${m.queueState})` : '')).join(', '), none = { landDropped: (s, r) => r };
  const SHOWN = [seen(BF, 0), seen(BF, 2), seen(BF, 4), seen(BF, 5)], R5b = [seen(none, 0), seen(none, 4), seen(none, 5)];
  ok(SHOWN[0] === 'go on, a1, a2, and the second, a9, a10, Interrupted, first words, a12' && SHOWN[1] === 'go on, a1, a2, and the second, a9, a10, Interrupted, first words, a12' && SHOWN[2] === 'go on, a1, a2, and the second, a9, Interrupted, first words, a12' && /and the second \(removed\)/.test(SHOWN[3]) && !SHOWN.join().includes('queued'), 'as a page draws them: each at the hole or at its own turn, none «Queued», a stop said; the one taken back «Removed»', SHOWN);
  ok(R5b.every((x) => x.includes('and the second (queued)')) && R5b[0].endsWith('(queued)'), 'RED (the records as they are): the message sent long ago is «Queued» for good, the last thing on the page', R5b);
  const RULES = [
    ['the queue was empty', 'r.queueId === null && list.turn !== r.promptId ? ahead(own) : null', 'null', 0], ['…when the prompt was taken, not when it started', 'r.queueId === null && list.turn !== r.promptId', 'r.queueId === null', 9],
    ['the hole\'s place', 'land(id, w.at || w.hole || empty)', 'land(id, w.at || empty)', 0], ['its own start', "if (id === own) w.at = { i, side: 'after', turn: r.promptId || null, items: list.items };\n        else if", 'if', 4], ['the turn that listed it', 'turn && turn === list.turn', 'false', 5],
    ['a landing or leaving kept further down', '.filter(([id]) => !(last.get(id) > i) && !(how && !how.landed.has(id)))', '', 10], ['another process', 'if (sid && sid === r.sessionId) waits.clear();', '', 11], ['…of the same conversation, seen before', 'if (sid && sid === r.sessionId) waits.clear();', 'waits.clear();', 16], ['the older wrapper', 'if (!says) waits.delete(id);   // the drawing lands it there\n        else ', '', 12],
    ['the end that is told nowhere', '!begun.has(r.promptId) && !told.has(String(r.promptId))', 'false', 0], ['only before another prompt', 'else w.at = w.hole || there;', 'else land(id, there);', 7],
    ['a list that names it again further down', ', ...itemsOf(r).map(idOf)]', ']', 13], ['a turn still in its waits', 'taken.has(turn) && !begun.has(turn) ? ahead(taken.get(turn)) : ', '', 14], ['the order of the last list', '{ waits.delete(id); waits.set(id, {}); }', 'waits.set(id, {});', 15],
    ['the widest jump, not the first', 'by >= (jump ? jump.by : 2)', '!jump && by >= 2', 17], ['…nor the last', 'by >= (jump ? jump.by : 2)', 'by >= 2', 17], ['of two equal ones the later', 'by >= (jump ? jump.by : 2)', 'by > (jump ? jump.by : 1)', 18],
    ['a list made in the hole\'s own turn', 'if (list.turn !== r.promptId) for', 'for', 19], ['the first hole', 'if (!w.hole) w.hole = hole;', 'w.hole = hole;', 20], ['the list at its own start', 'turn: r.promptId || null, items: list.items }', 'turn: r.promptId || null }', 21]];
  const without = RULES.map(([why, from, to, n], k) => ({ why, row: LOST[n][0], want: LOST[n][2], is: landedBy(bfCopy(from, to, `lost-${k}`), LOST[n][1]) }));
  ok(without.every((x) => x.is !== x.want), `RED, each rule taken out (${without.map((x) => x.why).join(' · ')})`, without.filter((x) => x.is === x.want));
  // THE KEPT STEPS BEGIN INSIDE THE HOLE: agy's record is kept from step 5 on (a row's last word: from which), the step of the message that waited (4) is gone, its answer is not
  const TO14 = '5 #6 7 #8 9 #10 11 12 #13 14', CUT = [
    ['its own step is gone, its answer kept', `${H1} 14 )x! m4 (m4 +m4 16 17`, `${H1} [] +m1 ${TO14} +p-x )x m4 (m4 +m4 16 17`],
    ['the one behind it has its step', `${HEAD0} m1 [m1] f1 [m1,f1] 2 14 )x m4 (m4 +m4 16 17`, `${HEAD0} m1 [m1] f1 [m1,f1] 2 [f1] +m1 [] 5 +f1 7 #8 9 #10 11 12 #13 14 +p-x )x m4 (m4 +m4 16 17`],
    ['the turn that took it ended in the hole', `${H1} )x! m3 (m3 +m3 14`, `${H1} [] +m1 5 #6 7 #8 9 #10 11 12 +p-x )x m3 (m3 +m3 14`],
    ['the same with none waiting', `${HEAD0} 2 )x! m3 (m3 +m3 14`, `${HEAD0} 2 5 #6 7 #8 9 #10 11 12 +p-x )x m3 (m3 +m3 14`],
    ['a hole further down is filled by its own steps', `${H1} 7 m3 [m3]@x 9 16 )z! m2 (m2 +m2 17`, `${H1} [] +m1 5 #6 7 m3 [m3] 9 #10 11 12 [] +m3 14 #15 16 +p-z )z m2 (m2 +m2 17`],
    ['a wider jump further down in the same turn', `${H1} 7 14 )x! m4 (m4 +m4 16 17`, `${H1} [] +m1 ${TO14} +p-x )x m4 (m4 +m4 16 17`],
    ['taken off the list right before the hole, its own step the first kept', `${H1} )m0 [] 14 )m1! m4 (m4 +m4 16 17`, `${H1} )m0 [] +m1 ${TO14} +p-m1 )m1 m4 (m4 +m4 16 17`, 4],
    ['…with a step named between the list and the hole', `${HEAD0} m1 [m1] )m0 [] 2 14 )m1! m4 (m4 +m4 16 17`, `${HEAD0} m1 [m1] )m0 [] 2 +m1 ${TO14} +p-m1 )m1 m4 (m4 +m4 16 17`, 4]];
  const cutBy = async (B, rows = CUT) => {
    if (!B.historyOf(sessionOf(Q))) await B.warmHistory(Q, { session: sessionOf(Q) });
    const e = B.historyOf(sessionOf(Q)), all = e.steps;
    try { return rows.map(([name, row, want, from = 5]) => { e.steps = all.filter((s) => s.idx >= from); const r = B.landDropped(sessionOf(Q), B.fillHoles(sessionOf(Q), lostOf(row))); return { name, want, is: r.map(lostWord).join(' '), drawn: draw(r).messages.map(wordsOf).join(', ').replace(/\n/g, ' ') }; }); } finally { e.steps = all; }
  };
  const inCut = await cutBy(BF), late = await cutBy(bfCopy('{ records = landDropped(session, records, cut); at = records.map(stepOf); }', '{ }', 'cut-unknown'), CUT.slice(0, 2)), below = (x) => x.drawn.indexOf('and the second') > x.drawn.indexOf('a5'), times = (x) => x.drawn.split('and the second').length - 1;
  ok(inCut.every((x) => x.is === x.want && !below(x) && times(x) < 2) && inCut[0].drawn.includes('a14, Interrupted') && inCut[2].drawn.includes('a12, Interrupted, the last') && late.every(below), `agy's record is kept from inside the hole on (${inCut.map((x) => x.name).join(' · ')}): the message stands once, above its answer, a stop below the replies it stopped; RED (landed after the hole is filled): below it`, { inCut: inCut.filter((x) => x.is !== x.want || below(x) || times(x) > 1), late });
  // …and what each rule of that landing is for (主开发 r15665)
  const CUTRULES = [
    ['the turns told of, read as the records came', 'at = records.map(stepOf); }', "at = records.map(stepOf); for (const r of records) if (r.kind === 'written') told.add(String(r.promptId || '')); }", 2, (x) => x.drawn.includes('and the second, Interrupted, a5')],
    ['an end is said once', 'if (cut < 0) add(', 'add(', 3], ['nothing is landed past the hole', 'i > cut || i <= above', 'i <= above', 4], ['that hole before any wider jump', 'i === cut ? Infinity : n - top', 'n - top', 5, below],
    ['nor above it', 'i > cut || i <= above', 'i > cut', 7, (x) => times(x) === 2]];
  const cutReds = []; for (const [why, from, to, n, drawn = () => true] of CUTRULES) { const [x] = await cutBy(bfCopy(from, to, `cut-${cutReds.length}`), [CUT[n]]); cutReds.push({ why, red: x.is !== x.want && drawn(x), ...x }); }
  ok(cutReds.every((x) => x.red), `RED, each rule taken out (${cutReds.map((x) => x.why).join(' · ')}): the stop above the replies it stopped, the message below its answer or twice`, cutReds.filter((x) => !x.red));
}

console.log('— ⑤ the laws of the kept head, for this store');
{
  const until = async (f, ms = 5000) => { const t = Date.now() + ms; while (!f() && Date.now() < t) await new Promise((r) => setTimeout(r, 5)); return f(); };
  const names = (dir, sid) => ['.head', '.head.1'].filter((x) => fs.existsSync(path.join(dir, sid + x))).join();
  const LAST = UNTIL + 70 - 1, journal5 = journal3 + turnsText(CONV3, UNTIL, LAST + 1);   // the store holds the turns ④ appended
  // 0600, by the hub's own store writer
  const dir = dirOf('laws'), sid = 'sess-agy-laws', real = lifeOf(CONV3, sid, dir, { writer: null }); real.feed(journal5); await real.s._headChain;
  const landed = real.s._headKeep ? await real.s._headKeep.landed() : false, mode = names(dir, sid) ? (fs.statSync(path.join(dir, `${sid}.head`)).mode & 0o777).toString(8) : 'none';
  ok(landed === true && mode === '600', `the head file the hub's own writer leaves is 0600 (${mode})`, { landed, mode });
  // no synchronous read of the head or of agy's store while a conversation is read whole
  const SYNC = ['openSync', 'readFileSync', 'readdirSync', 'realpathSync', 'lstatSync', 'statSync', 'existsSync', 'accessSync'], under = [dir, path.join(HOME, '.gemini')], was = {}, calls = [];
  for (const k of SYNC) { was[k] = fs[k]; fs[k] = function (p, ...a) { if (typeof p === 'string' && under.some((u) => p.startsWith(u))) calls.push(k); return was[k].call(this, p, ...a); }; }
  let RL = null, counted = -1; try { BF._historyCache.clear(); RL = reach((await readWhole(real)).mm, LAST); counted = calls.length; fs.existsSync(path.join(dir, 'none')); } finally { for (const k of SYNC) fs[k] = was[k]; }
  ok(whole(RL, 0, LAST) && counted === 0 && calls.length === 1, `the whole read makes ${counted} synchronous file calls into the head's folder or agy's store (the counter's control: ${calls.length})`, { RL, calls });
  // the end: both names go, and an output after it writes none
  fs.writeFileSync(path.join(dir, `${sid}.head.1`), '{}\n'); HD.endLife(real.s); WF.removeWrapperFiles(dir, sid);
  const gone = await until(() => names(dir, sid) === ''); real.feed(journal3); await real.s._headChain; await new Promise((r) => setTimeout(r, 50));
  ok(gone && real.s.buffer.length <= 1200000 && names(dir, sid) === '', 'the end door removes the head and its rotated copy, and the stream\'s last output after the end writes none', names(dir, sid));
  const late = lifeOf(CONV3, 'sess-agy-late', dir); late.feed(journal3.slice(0, 1000000)); HD.endLife(late.s); late.feed(journal3.slice(1000000)); await late.s._headChain;
  ok(late.s.buffer.length <= 1200000 && names(dir, 'sess-agy-late') === '', 'a conversation that ended before its ring\'s first cut writes no head either', names(dir, 'sess-agy-late'));
  const aged = dirOf('aged'); for (const x of ['.head', '.head.1']) fs.writeFileSync(path.join(aged, `sess-agy-old${x}`), '{}\n');
  const swept = await WF.sweepAgedWrapperFiles(aged, { cutoff: Date.now() + 60000, isActive: () => false });
  const EXPORTS = src('src/routes/persistence.js'), named = (text) => /session-buffers|BUFFERS_DIR|buffersDir/.test(text);
  ok(swept === 2 && !named(EXPORTS) && EXPORTS.includes("router.post('/api/config/export'") && named(src('server.js')), `the age sweep takes both names (${swept}); the file the settings export is made in names no buffers' folder (the same question finds it in server.js)`, swept);
  // a keep that failed: the conversation held whole, the reason said once, its cuts still drawn
  const said = [], full = { dirty(file, o) { o.produce(); o.onWritten(false, Object.assign(new Error('no space'), { code: 'ENOSPC' })); }, durable: async () => false, forget() { } };
  const F = lifeOf(CONV3, 'sess-agy-full', dirOf('full'), { writer: full, log: (l) => said.push(l) }); F.feed(journal5); await F.s._headChain;
  const held = { why: F.s._headFailed, ring: HD.ringReadable(H.store, F.s), here: HD.onlyHere(H.store, F.s), said: said.length }, gotF = await readWhole(F), RF = reach(gotF.mm, LAST); HD.endLife(F.s);
  ok(held.why === 'ENOSPC' && held.ring === false && held.here === true && held.said === 1 && said[0].includes('sess-agy-full') && said[0].includes('ENOSPC') && whole(RF, 0, LAST) && complete(lacks(gotF.mm)),
    `a keep that failed: the conversation is held whole («cards-only-here»), its reason said once by its id, and nothing of it is lost (${JSON.stringify(held)})`, { held, said, RF });
  // a head that cannot be read: «not loaded» by the reader's word, the turns from the transcript and the ring all the same
  const bad = dirOf('bad'), idB = 'sess-agy-bad'; fs.mkdirSync(path.join(bad, `${idB}.head`)); fs.writeFileSync(path.join(bad, `${idB}.head`, 'x'), 'x');
  const Lb = lifeOf(CONV3, idB, bad, { buffer: ringOf(journal5) }), gb = await hearing(() => readWhole(Lb)), Rb = reach(gb.got.mm, LAST); HD.endLife(Lb.s);
  ok(gb.got.sm.notLoaded === 'transcript_reader_restarting' && whole(Rb, 0, LAST), 'a head that cannot be read is «not loaded» by the reader\'s word, and the turns stand all the same', { notLoaded: gb.got.sm.notLoaded, why: gb.got.sm.notLoadedWhy, Rb });
  // the wrapper's file bound the hole's count relies on
  const bound = require(path.join(REPO, 'src/said-journal.js')).RING_KEEPS;
  ok(bound === HD.WRAPPER_FILE && bound === WRAPPER_RING, `Antigravity's wrapper keeps at least as many characters in its file as the head's rule counts (${bound})`, { bound, rule: HD.WRAPPER_FILE });
}

console.log(`\n${fail ? fail + ' FAILED' : 'ALL PASS'} (${pass} passed)`);
process.exit(fail ? 1 : 0);
