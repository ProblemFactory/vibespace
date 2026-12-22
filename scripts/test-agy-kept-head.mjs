#!/usr/bin/env node
// AN ANTIGRAVITY CONVERSATION's OLDER PART (row B-54e3, E8 unit 8a; lane lg-providers, 主开发 r15393). agy keeps every step of a conversation in
// its own transcript.jsonl; the wrapper's journal and the hub's ring of it hold the newest part alone. The history the hub draws is the
// transcript's steps, then the KEPT HEAD (what the hub's ring cut, src/server/journal-head.js), then the ring (src/agy-backfill.js).
//   ① A TRANSCRIPT PAST ITS READ BOUND (16 MiB): made here, a conversation of some 20 MiB with the ring a wrapper leaves of it, read by the
//     descriptor's own two doors (store.warmTranscript, store.SessionMessages) and drawn by its own normalizer. Every turn between the first
//     one drawn and the last is drawn, once, in order; what stands before the first one drawn is SAID, once. RED: the read from the file's start
//     (the release's) — turns in the middle drawn nowhere, nothing said.
//   ② THE BOUND, SMALL: what is appended is read on; past the budget the oldest go; a stretch longer than the budget leaves no hole; the history
//     opens at a person's message; a conversation whose records begin at its start says nothing.
//   ③ THE KEPT HEAD, the real parser on the stream: what the transcript lacks — a picture sent, a skipped tool's card and its answer, a notice, a
//     helper's card and its own steps — is drawn from the head, every turn once; after a restart too. REDS: the store without its word; the
//     reader without the transcript over the head; the helpers' steps left in the head; a start only the head holds, not asked.
//   ④ A CRASH: the head and the next life's ring do not meet — the transcript fills the hole, every turn once. RED: the hole left.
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
const asks = (t, i, text = `question ${t}`, picture = false) => rec(i, { kind: 'user', msgId: `m${t}`, content: [...(picture ? [{ type: 'image', mediaType: 'image/png', data: 'iVBORw0KGgo=' }] : []), { type: 'text', text }], peer: null });
/** the records the LIVE wrapper journals for turn t (its shapes; a tool's output clipped at its 20 000) */
const journalOf = (conv, t, { picture = false, out = 20000, call = { title: 'run_command', kind: 'execute', rawInput: { command: `echo ${t}` } } } = {}) => {
  const i = 4 * t;
  return [
    asks(t, i, undefined, picture), says(conv, i + 1, `answer ${t} begins`),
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
const draw = (raw) => { const mm = new AcpMessageManager('hub-1'); mm.convertHistory(raw); return mm; };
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
  const R1 = reach(first.got.mm, TURNS - 1), said = first.heard.filter((l) => l.includes(CONV)), facts = { size, bound: READ_BOUND, ringFirst, ...R1, said };
  console.log('  · ' + JSON.stringify(facts));
  ok(first.got.warmed === true && size > READ_BOUND + 1024 * 1024 && ring.length <= WRAPPER_RING && ringFirst > 290 && R1.last === TURNS - 1,
    `PREMISE: a transcript of ${size} bytes (its read bound ${READ_BOUND}), the wrapper's ring of ${ring.length} characters beginning at turn ${ringFirst} of ${TURNS}, the newest turn drawn`, facts);
  ok(R1.missing === 0 && R1.order && R1.answers && R1.first > 0 && R1.first < ringFirst - 200,
    `NO HOLE: every turn from the first one drawn (${R1.first}) to the newest is drawn, once, in order, with its answer`, facts);
  ok(said.length === 1 && said[0].includes(`from step ${4 * R1.first} on`) && !again.heard.some((l) => l.includes(CONV)) && reach(again.got.mm, TURNS - 1).first === R1.first,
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
  const lawful = (s, last) => s.capped && s.run && s.last === last && s.first > 0 && s.opens === 'USER_INPUT' && s.bytes <= KB && s.bytes > KB - 4000;
  ok(lawful(a, 399) && lawful(b, 419) && b.first > a.first && lawful(c, 819) && c.first > 419,
    `a budget of 64 KB holds the NEWEST steps, always to the file's end and one after another: at first ${a.first} to ${a.last}; five turns appended ${b.first} to ${b.last} (the oldest gone); a stretch longer than the budget ${c.first} to ${c.last} — each opens at a person's message`, { a, b, c });
  const RB = fromStart('small-start'); await warm(RB); const r = stateOf(RB);
  ok(r.first === 0 && r.last < 819 && !r.capped, `RED (the read from the start): steps ${r.first} to ${r.last}, never the newest, and it does not know it is short`, r);
  // a budget the transcript just fits; one byte less; the budget falling at a line's start and inside a line; a budget under one line
  const T3 = convOf(3), text3 = linesOf(0, 6, 50), size3 = Buffer.byteLength(text3), line0 = Buffer.byteLength(text3.split('\n')[0]) + 1; putStore(T3, text3);
  const reader = require(path.join(REPO, 'src/agy-store-fs.js')).storeReader(HOME), parses = (l) => { try { JSON.parse(l); return true; } catch { return false; } };
  const readBy = async (maxBytes) => { const g = await reader.linesFrom(AS.storePaths(T3).transcript, 0, maxBytes, { tail: true }); return `${g.lines.length} lines from byte ${g.start}${g.capped ? ', cut' : ''}, ${g.lines.every(parses) ? 'whole' : 'TORN'}, to ${g.next === size3 ? 'the end' : g.next}`; };
  const edge = []; for (const n of [size3, size3 - 1, size3 - line0, size3 - line0 - 1, 3]) edge.push(await readBy(n));
  const cutWhole = (s, n) => s.startsWith(`${n} lines from byte `) && s.endsWith(', cut, whole, to the end');
  ok(edge[0] === '24 lines from byte 0, whole, to the end' && edge[1] === `23 lines from byte ${line0}, cut, whole, to the end` && edge[2] === edge[1] && cutWhole(edge[3], 22) && cutWhole(edge[4], 0),
    `the read from the end begins at a whole line, wherever the budget falls (${edge.join(' · ')})`, edge);
  // said, and not said
  const S4 = convOf(4); putStore(S4, linesOf(0, 100, OUT)); await warm(BF, S4);
  const all = Array.from({ length: 100 }, (_, t) => journalOf(S4, t, { out: 50 })).flat(), words = [], say = (l) => words.push(l);
  const start = BF.withHistory(sessionOf(S4), all, { say }), none = words.length, tail = BF.withHistory(sessionOf(S4), all.slice(-40), { say }), once = words.length;
  BF.withHistory(sessionOf(S4), all.slice(-40), { say });
  ok(start.length === all.length && none === 0 && tail.length > 40 && once === 1 && words.length === 1 && words[0].includes(S4) && !/question|answer/.test(words[0]),
    'a conversation whose records begin at its first message says nothing, whatever its transcript\'s size; one that begins later says it once, by its id, never its words', { none, once, words });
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
  await B.warmHistory(life.s.backendSessionId, { session: life.s }); await B.warmCards(life.s, { viewWaitMs: 10000 });
  const sm = readerOf(life, { B, store });
  if (typeof sm.rawAsync === 'function') await sm.rawAsync();
  return { sm, mm: draw(sm.raw()) };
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
for (let t = FROM; t < UNTIL; t++) journal3 += textOf([...journalOf(CONV3, t, { picture: t === 22, ...(t === 25 ? { call: { title: 'invoke_subagent', kind: 'other', rawInput: { TypeName: 'self', Role: 'reviewer' } } } : {}) }), ...(EXTRA[t] || [])]);
const lacks = (mm) => ({
  picture: mm.messages.filter((m) => m.role === 'user' && wordsOf(m) === 'question 22' && m.content.some((b) => b.type === 'image')).length,
  skipped: mm.messages.filter((m) => m.permission).map((m) => `${m.permission.requestId} ${m.permission.resolved || 'open'}`).join(),
  notice: mm.messages.filter((m) => JSON.stringify(m.content || '').includes('a line only the wrapper said')).length,
  helper: mm.messages.filter((m) => m.taskInfo && m.taskInfo.subId === SUB).map((m) => m.taskInfo.status).join(),
});
const complete = (x) => x.picture === 1 && x.skipped === 'agy-deny-1-1 denied' && x.notice === 1 && x.helper === 'completed';
const helperSteps = (s) => ((s.subagentBuffers && s.subagentBuffers.get(SUB)) || []).map((r) => (r.update && r.update.content && r.update.content.text) || '').join();
{
  const dir = dirOf('kept'), sid = 'sess-agy-kept', one = lifeOf(CONV3, sid, dir); one.feed(journal3);
  const got = await readWhole(one), R3 = reach(got.mm, UNTIL - 1), L3 = lacks(got.mm), head = headOf(dir, sid);
  ok(H.store.keepsHead === true && H.store.ringReader === true && one.s._ringHeadKept === true && one.s.buffer.length <= 1200000 && head.length > 1000000 && !one.s.buffer.includes('agy-deny-1-1') && !one.s.buffer.includes(SUB) && journal3.length === head.length + one.s.buffer.length,
    `PREMISE: Antigravity's store keeps a head — of a journal of ${journal3.length} characters the ring keeps ${one.s.buffer.length} and the head has the rest (${head.length}); the picture, the skipped tool, the notice and the helper have left the ring`, { head: head.length, ring: one.s.buffer.length, journal: journal3.length });
  ok(whole(R3, 0, UNTIL - 1) && complete(L3), `the transcript's turns, the head, the ring: every turn 0 to ${UNTIL - 1} once, in order, with its answer — and what agy's own record lacks: the picture sent, the skipped tool's card with its answer, the notice, the helper's card (${JSON.stringify(L3)})`, { R3, L3 });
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
  HD.endLife(live.s);

  // THE REDS, each over the second life
  const redLife = async (tag, { B = BF, store = H.store } = {}) => { const d = dirOf(tag), id = `sess-${tag}`; fs.copyFileSync(path.join(dir, `${sid}.head`), path.join(d, `${id}.head`)); const L = lifeOf(CONV3, id, d, { buffer: ringOf(journal3) }), g = await readWhole(L, { B, store }); HD.endLife(L.s); return { r: reach(g.mm, UNTIL - 1), l: lacks(g.mm), steps: helperSteps(L.s) }; };
  const plain = M.load('src/harnesses/antigravity.js', anchored(src('src/harnesses/antigravity.js'), '    keepsHead: true,\n', '', 'no-word'), 'no-word');
  const noWord = await redLife('red-word', { store: plain.store });
  ok(whole(noWord.r, 0, UNTIL - 1) && noWord.l.picture === 0 && noWord.l.skipped === '' && noWord.l.notice === 0,
    `RED (the store without its word, the release): the turns come from the transcript, and the picture, the skipped tool and the notice are gone (${JSON.stringify(noWord.l)})`, noWord);
  const undressed = await redLife('red-dress', { B: bfCopy('  async _wholeAsync(wholeRead) {', '  async _wholeAsyncOut(wholeRead) {', 'undressed') });
  ok(undressed.r.first === FROM && complete(undressed.l), `RED (the ACP reader's whole read as it stands): the turns before the head are not drawn — the history begins at turn ${undressed.r.first}`, undressed);
  const unseeded = await redLife('red-steps', { B: bfCopy('try { seedKept(this._session, all); } catch', 'try { /* MUTANT: the steps stay in the head */ } catch', 'unseeded') });
  ok(whole(unseeded.r, 0, UNTIL - 1) && complete(unseeded.l) && unseeded.steps === '', 'RED (the helpers\' steps left in the head): the helper\'s card stands and opens on nothing', unseeded);

  // A START ONLY THE HEAD HOLDS (an older wrapper's row with no card): the warm looks at the ring, the whole read asks for it
  const FIX = path.join(REPO, 'scripts/fixtures/agy-store'), P = '9c0f0000-0000-4000-8000-0000000000a1', brain = path.join(HOME, '.gemini', 'antigravity-cli', 'brain');
  fs.cpSync(path.join(FIX, 'brain'), brain, { recursive: true });
  fs.copyFileSync(path.join(FIX, 'answer.json'), path.join(brain, P, '.system_generated', 'messages', 'c0000000-0000-4000-8000-0000000000c3.json'));
  const starts = async (tag, B = BF) => {
    const d = dirOf(tag), id = `sess-${tag}`; fs.copyFileSync(path.join(FIX, 'journal-before-cards.jsonl'), path.join(d, `${id}.head`));
    const L = lifeOf(P, id, d, { buffer: textOf([says(P, 90, 'much later')]) }), g = await readWhole(L, { B }); HD.endLife(L.s);
    return { cards: g.mm.messages.filter((m) => m.taskInfo && m.taskInfo.subId).map((m) => m.taskInfo.status).join(), later: g.mm.messages.some((m) => wordsOf(m).includes('much later')) };
  };
  const seen = await starts('starts'), blind = await starts('starts-red', bfCopy('    try { await warmUnseen(this._session, this._all); } catch { /* the cards kept so far */ }\n', '', 'blind'));
  ok(seen.cards === 'completed' && seen.later && blind.cards === '' && blind.later, `a helper's start whose row stands in the head, with no card of its own, is asked of the store at the whole read (${seen.cards}); RED (the ring's warm alone): no card`, { seen, blind });
}

console.log('— ④ a crash: the head and the next ring do not meet');
{
  const dir = dirOf('crash'), sid = 'sess-agy-crash', one = lifeOf(CONV3, sid, dir); one.feed(journal3); await one.s._headChain; HD.endLife(one.s);   // no stop: what the ring held past the head is handed nowhere
  const stepsIn = (t) => parseAcpBufferRecords(t).map((r) => AS.ringStart([r], CONV3).first).filter(Number.isFinite), ring = ringOf(journal3), hole = { from: Math.max(...stepsIn(headOf(dir, sid))), to: Math.min(...stepsIn(ring)) };
  const two = lifeOf(CONV3, sid, dir, { buffer: ring }), got = await readWhole(two), R5 = reach(got.mm, UNTIL - 1), L5 = lacks(got.mm);
  ok(hole.to - hole.from > 8 && whole(R5, 0, UNTIL - 1) && complete(L5), `the head ends at step ${hole.from} and the ring begins at step ${hole.to}: the steps between them come from agy's own record, every turn once, in order, with its answer`, { hole, R5, L5 });
  // a life later the hole stands inside the head itself
  const LATER = UNTIL + 70, more = turnsText(CONV3, UNTIL, LATER); two.feed(more); fs.appendFileSync(storeFile(CONV3), linesOf(UNTIL, LATER, 200)); stop(); HD.endLife(two.s);
  const three = lifeOf(CONV3, sid, dir, { buffer: ringOf(more) }), later = await readWhole(three), R6 = reach(later.mm, LATER - 1); HD.endLife(three.s);
  ok(whole(R6, 0, LATER - 1) && complete(lacks(later.mm)), 'the hole then stands inside the head: filled all the same, every turn once', R6);
  const B = bfCopy('withHistory(this._session, fillHoles(this._session, this._all))', 'withHistory(this._session, this._all)', 'unfilled'), d2 = dirOf('crash-red'); fs.copyFileSync(path.join(dir, `${sid}.head`), path.join(d2, 'sess-crash-red.head'));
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
  const swept = WF.sweepAgedWrapperFiles(aged, { cutoff: Date.now() + 60000, isActive: () => false });
  ok(swept === 2 && !/session-buffers/.test(src('src/routes/persistence.js')), `the age sweep takes both names (${swept}), and the settings export names no buffers' folder`, swept);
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
  const bound = Number((/^const MAX_BUFFER = (\d+);/m.exec(src('data/bin/agy-wrapper.js')) || [])[1]);
  ok(bound === HD.WRAPPER_FILE && bound === WRAPPER_RING, `Antigravity's wrapper keeps as many characters in its file as the head's rule counts (${bound})`, { bound, rule: HD.WRAPPER_FILE });
}

console.log(`\n${fail ? fail + ' FAILED' : 'ALL PASS'} (${pass} passed)`);
process.exit(fail ? 1 : 0);
