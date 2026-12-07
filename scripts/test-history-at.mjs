#!/usr/bin/env node
// E7 STEP ONE «history-at» (memo 3 §E7 «one position on the wire»; 主开发 r9119 / r9141 / r9254; lane bl-chat-a) — an OLDER page by the
// window's first card's ID, then by LINE, for every file, on E4 stage 1's range cards. In-process, over MADE-UP claude transcripts
// written at run time; the id column and the converter run in this process (src/adapters/codex.js transcriptFolds / transcriptConvert —
// the very functions the transcript pool's workers run), the transcript service is the real one.
//   §1 PURE (src/history-at.js): the road's three facts; the anchor (never a hub-made card, never the stdout placeholder); the id's
//      place (none / twice / unjudged — never a guessed line); an older page's lines (the anchor's INCLUDED, bounded, never below 0)
//   §2 THE FILE WHOLLY RESIDENT: jsonlGapInfo `always` answers it (line 0, `whole`) — the release's answer is no gap at all
//   §3 THE PAGE BY ID, THEN BY LINE (transcript-service olderAt): the anchor's line from E4's id column; every card of the lines up to
//      and including it, ids and order equal to the whole conversion's — the FIRST card of a record split across the window's top
//      included (RED: a copy that excludes the anchor's line loses it); the next page by line ends where the first began
//   §4 SAID BY NAME: an id no line holds, an id found twice, a placeholder — `anchor: 'unplaced'`; a range not ready inside the
//      resident — `refused: 'range-not-ready'` (never E1's slab there: its ids are not the resident's)
//   §5 THE WIRING: the route asks olderAt only under `at=1`, after the three facts; the attach answer says `historyAt`; the page says
//      the word and routes its older page to the road (the real attach's legs are test-attach-rebuild's, the page's test-history-at-chrome)
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const ROOT = scratch('history-at');
fs.mkdirSync(ROOT, { recursive: true });
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const J = (x) => JSON.stringify(x);
const HAT = require(path.join(REPO, 'src/history-at.js'));
const CX = require(path.join(REPO, 'src/adapters/codex.js'));
const SS = require(path.join(REPO, 'src/session-store.js'));
const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));
const PREFIX = 'e7a70000-0000-4000-8000-0000000b0001';   // the hub session id both conversions mint with (the route's own prefix)
const SID = 'e7a70000-0000-4000-8000-0000000a0001';      // the conversation (its threadId)
const REF = { backend: 'claude', sessionId: SID, cwd: ROOT };

console.log('§1 PURE (src/history-at.js)');
{
  // every case that needs the road OPEN says history.rangeCards ON by name (主开发 r9361: its default is the tree's — off in the release .436);
  // `unset` reads the tree's own default through THE ONE READING
  const W = { on: HAT.closedWhy({ word: true, rangeCards: true, cardUuid: true }), unset: HAT.closedWhy({ word: true, cardUuid: true }), noWord: HAT.closedWhy({ rangeCards: true, cardUuid: true }), off: HAT.closedWhy({ word: true, rangeCards: false, cardUuid: true }),
    harness: HAT.closedWhy({ word: true, rangeCards: true, cardUuid: false }), paired: HAT.closedWhy({ word: true, rangeCards: true, cardUuid: true, host: 'machine-b' }) };
  ok(W.on === null && W.unset === (HAT.rangeCardsOn(undefined) ? null : 'setting') && W.noWord === 'no-word' && W.off === 'setting' && W.harness === 'harness' && W.paired === 'paired-machine',
    `the road's three facts (r9141 (4) (5)): open with the word, history.rangeCards ON (unset: the tree's default, ${HAT.rangeCardsOn(undefined) ? 'on' : 'off'}), a harness whose cards carry their uuid, this machine's file — else said by name (${J(W)})`);
  const real = '5e7a0000-0000-4000-8000-000000000123', ph = '5e7a0000-0000-4000-8000-000000000001';
  const A = { hubMade: HAT.anchorOf([{ id: 'n1', uuid: null }, { id: 'p1', uuid: ph }, { id: 'c1', uuid: real }]), none: HAT.anchorOf([{ id: 'n1', uuid: null }, { id: 'n2' }]), bad: HAT.anchorable('not-a-uuid'), ph: HAT.anchorable(ph) };
  ok(A.hubMade === real && A.none === null && A.bad === false && A.ph === false,
    `the anchor (r9141 (6)): the first card from the window's top that carries a REAL record's uuid — a hub-made card (uuid null) and a live card's stdout placeholder are passed over; a window of none asks by index (${J(A)})`);
  const P = { one: HAT.placeOf({ lines: [41] }), none: HAT.placeOf({ lines: [] }), twice: HAT.placeOf({ lines: [3, 9] }), long: HAT.placeOf({ lines: [], long: [{ line: 7 }] }), unj: HAT.placeOf({ lines: [5], unjudged: { lines: [6] } }), junk: HAT.placeOf({ unavailable: 'no-file' }) };
  ok(J(P.one) === '{"line":41}' && P.none.unplaced === 'none' && P.twice.unplaced === 'twice' && P.long.unplaced === 'unjudged' && P.unj.unplaced === 'unjudged' && P.junk.unplaced === 'unread',
    `the id's place (r9141 (7)): one line → that line; none, two or more, or a line it could not judge → said by name, never a guessed line; a column not read at all → «unread» (r9361), never «no line holds it» (${J(P)})`);
  // 主开发 r9361, THE MUST: a FIRST older page the hub sent back takes the road that CAN read — never nothing
  const R = { index: HAT.backRoad({ windowStart: 12, tailStartLine: 40 }), line: HAT.backRoad({ windowStart: 0, tailStartLine: 40 }), sayNone: HAT.backRoad({ windowStart: 0, tailStartLine: null }), sayZero: HAT.backRoad({ windowStart: 0, tailStartLine: 0 }) };
  ok(R.index === 'index' && R.line === 'line' && R.sayNone === 'say' && R.sayZero === 'say',
    `a first page sent back (r9361): the hub's list above the window → by index; the window at the hub's first card with the resident past line 0 → the LINE road from the resident's start; nothing known → the retry row by name (${J(R)}) — the page's own scene and its red (today's rule: nothing drawn, nothing said) are test-history-at-chrome's H`);
  // 主开发 r9421 (a): a LATER page sent back never goes by index (the road's pages above the window would be drawn twice) and takes the
  // line road only from below where it stands; the row promises «try again in a moment» only for a range still being drawn
  const RL = { laterDeep: HAT.backRoad({ windowStart: 12, tailStartLine: 40, later: true, cursor: 300 }), laterAbove: HAT.backRoad({ windowStart: 0, tailStartLine: 40, later: true, cursor: 300 }),
    laterAt: HAT.backRoad({ windowStart: 0, tailStartLine: 40, later: true, cursor: 40 }), laterBelow: HAT.backRoad({ windowStart: 0, tailStartLine: 40, later: true, cursor: 12 }) };
  const W2 = { late: HAT.rowCode('range-not-ready', 'late'), over: HAT.rowCode('range-not-ready', 'over-budget'), slab: HAT.rowCode('range-not-ready', 'slab'), none: HAT.rowCode('range-not-ready'), unplaced: HAT.rowCode('anchor-unplaced'), read: HAT.rowCode('transcript-unreadable') };
  ok(RL.laterDeep === 'say' && RL.laterAbove === 'line' && RL.laterAt === 'say' && RL.laterBelow === 'say' && W2.late === 'range-not-ready' && W2.over === null && W2.slab === null && W2.none === null && W2.unplaced === 'anchor-unplaced' && W2.read === 'transcript-unreadable',
    `a LATER page sent back (r9421 (a)): never by index; the line road only from below where it stands; «try again in a moment» only for a range still being drawn (late) — a range the hub will not draw (over-budget) gets the plain sentence (${J({ ...RL, ...W2 })}); the page's scenes and their reds are test-history-at-chrome's H`);
  // THE ONE READING of history.rangeCards: the road's (rangeCardsOn) is the route's own E4 rangeOn, value for value
  // (the attach walk, E4 (c) lines 6-10: the route reads the switch through transcript-service's rangeCardsOn, which asks this road's)
  const RT0 = read('src/routes/sessions.js');
  const m = /const rangeOn = createTranscriptService\.rangeCardsOn\(serverSetting\);/.exec(RT0);
  const TSV = require(path.join(REPO, 'src/transcript-service.js'));
  const routeOn = (v) => TSV.rangeCardsOn((k) => (k === 'history.rangeCards' ? v : undefined));
  const same = [true, false, undefined].every((v) => routeOn(v) === HAT.rangeCardsOn(v));
  ok(!!m && same, `the road stands behind the SAME setting as the route's ranges: history.rangeCards read alike for on, off and unset (the route: «${m ? 'rangeCardsOn' : 'not found'}» → ${J([true, false, undefined].map(routeOn))}; unset ⇒ ${HAT.rangeCardsOn(undefined)})`);
  const L = { first: HAT.olderLines({ anchorLine: 41, count: 2000 }), small: HAT.olderLines({ anchorLine: 41, count: 10 }), next: HAT.olderLines({ endLine: 31, count: 10 }), zero: HAT.olderLines({ endLine: 0 }), cap: HAT.olderLines({ endLine: 100000, count: 99999 }) };
  ok(J(L.first) === '{"fromLine":0,"toLine":42}' && J(L.small) === '{"fromLine":32,"toLine":42}' && J(L.next) === '{"fromLine":21,"toLine":31}' && J(L.zero) === '{"fromLine":0,"toLine":0}' && L.cap.toLine - L.cap.fromLine === 8000,
    `an older page's lines: the first ends AFTER its anchor's line (included), a later one where the last began; ${L.small.toLine - L.small.fromLine} lines at most when asked so, 8000 at most ever, never below line 0 (${J(L)})`);
}

// ── a made-up claude transcript: user prompts, assistant records of ONE line drawing TWO cards (text + tool_use), tool results ──
let uN = 100, tN = 1788600000000;
const uid = () => `5e7a0000-0000-4000-8000-${String(++uN).padStart(12, '0')}`;
const ts = () => new Date(tN += 1000).toISOString();
const turn = (i, { callFirst = false } = {}) => {   // callFirst: the record draws its tool call ABOVE its text (a card with no uuid, then one with)
  const tu = `toolu_e7_${i}`;
  const text = { type: 'text', text: `answer ${i} ` + 'a'.repeat(80) }, call = { type: 'tool_use', id: tu, name: 'Bash', input: { command: `echo ${i}` } };
  return [
    { type: 'user', uuid: uid(), timestamp: ts(), message: { role: 'user', content: `history-at question ${i} ` + 'q'.repeat(60) } },
    { type: 'assistant', uuid: uid(), timestamp: ts(), message: { id: `msg_e7_${i}`, role: 'assistant', model: 'claude-x', content: callFirst ? [call, text] : [text, call] } },
    { type: 'user', uuid: uid(), timestamp: ts(), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: tu, content: `out ${i}` }] } },
  ];
};
let fN = 0;
const writeT = (recs) => { const fp = path.join(ROOT, `t${++fN}.jsonl`); fs.writeFileSync(fp, recs.map((r) => JSON.stringify(r)).join('\n') + '\n'); return fp; };
/** THE WHOLE: one manager over every record (the hub's own conversion), each card's creating line watched (test-range-identity's form) */
function wholeOf(recs0) {
  const recs = recs0.map((r) => JSON.parse(JSON.stringify(r)));   // the converter's own copies — each watched by its line
  const lineOf = new Map(recs.map((r, k) => [r, k]));
  const mm = createMessageManager('claude', PREFIX, { threadId: SID });
  const born = new Map(); let cur = -1;
  const feed = mm._processMessage, mint = mm._nextId;
  mm._processMessage = function (msg, emit) { const was = cur; if (lineOf.has(msg)) cur = lineOf.get(msg); try { return feed.call(this, msg, emit); } finally { cur = was; } };
  mm._nextId = function () { const id = mint.call(this); if (!born.has(id)) born.set(id, cur); return id; };
  mm.convertHistory(recs);
  // a TOOL card is minted by its call's id, not by _nextId (test-range-identity's own rule): its line is its record's
  recs.forEach((r, k) => { const c = r && r.message && Array.isArray(r.message.content) ? r.message.content : []; for (const b of c) if (b && b.type === 'tool_use' && typeof b.id === 'string') { const id = `${PREFIX}:t:${b.id}`; if (!born.has(id)) born.set(id, k); } });
  return { cards: mm.messages.slice().filter((m) => !/:s\d+(?:\.\d+)?$/.test(m.id)), born };   // the hub-only cards (none here) never come from a file
}

// the in-process doors: the id column and the converter as the pool's workers run them (no worker in this suite)
const realFolds = CX.transcriptFoldsAsync, realConvert = CX.transcriptConvertAsync;
CX.transcriptFoldsAsync = async (fp, backend, q, sent) => CX.transcriptFolds(fp, backend, q, sent);
CX.transcriptConvertAsync = async (fp, backend, q) => CX.transcriptConvert(fp, backend, q);
const { createTranscriptService } = require(path.join(REPO, 'src/transcript-service.js'));
const svc = createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: null });
const MC = mutantCopies('history-at', REPO);

try {
  const recs = []; for (let i = 0; i < 40; i++) recs.push(...turn(i, { callFirst: i === 25 }));
  const fp = writeT(recs);
  console.log('§2 THE FILE WHOLLY RESIDENT');
  const gap = CX.jsonlGapInfo(fp, null, { always: true }), rel = CX.jsonlGapInfo(fp, null);
  ok(!!gap && gap.whole === true && gap.tailStartLine === 0 && gap.totalLines === recs.length && rel === null,
    `jsonlGapInfo \`always\` (a history-at ask) answers a file of ${recs.length} lines wholly resident: its resident's first line is 0, said \`whole\`; the release's answer for it is no gap at all (${rel})`, J(gap));

  console.log('§3 THE PAGE BY ID, THEN BY LINE');
  const W = wholeOf(recs);
  const K = 3 * 25 + 1;   // the assistant record of turn 25: ONE line, TWO cards — its tool call (a card with NO uuid: minted by its call's id) ABOVE its text
  const cardsK = W.cards.filter((m) => W.born.get(m.id) === K);
  const withId = cardsK.findIndex((c, i) => i > 0 && HAT.anchorable(c.uuid));   // the window begins at the record's card that carries the id: a card of it lies above
  const windowTop = withId > 0 ? W.cards.slice(W.cards.indexOf(cardsK[withId])) : [];
  const anchor = HAT.anchorOf(windowTop);
  const first = await svc.olderAt(REF, fp, gap, { before: anchor, prefix: PREFIX, count: 2000 });
  const wantFirst = W.cards.filter((m) => { const k = W.born.get(m.id); return Number.isInteger(k) && k <= K; }).map((m) => m.id);
  const got = (first.messages || []).map((m) => m.id);
  ok(cardsK.length === 2 && withId === 1 && !cardsK[0].uuid && anchor === recs[K].uuid && first.anchorLine === K && first.cards === 'range' && first.fromLine === 0 && first.toLine === K + 1 && J(got) === J(wantFirst) && got.includes(cardsK[0].id),
    `the first older page names the window's anchor (the record of line ${K}: its tool call — a record-made card with NO uuid — lies above the window, its text opens it) — the hub places it at line ${first.anchorLine} by E4's id column and answers lines ${first.fromLine}–${first.toLine} as range cards: ${got.length} cards, ids and order equal to the whole conversion's, the split record's first card among them`, J({ anchorLine: first.anchorLine, cards: first.cards, n: got.length, want: wantFirst.length }));
  const small = await svc.olderAt(REF, fp, gap, { before: anchor, prefix: PREFIX, count: 30 });
  const next = await svc.olderAt(REF, fp, gap, { endLine: small.fromLine, prefix: PREFIX, count: 30 });
  const both = [...(next.messages || []), ...(small.messages || [])].map((m) => m.id);
  const wantBoth = W.cards.filter((m) => { const k = W.born.get(m.id); return Number.isInteger(k) && k >= next.fromLine && k <= K; }).map((m) => m.id);
  ok(small.anchorLine === K && small.toLine === K + 1 && next.toLine === small.fromLine && !next.anchorLine && J(both) === J(wantBoth) && new Set(both).size === both.length,
    `the next older page goes BY LINE, ending where the first began (${next.toLine}): the two pages, ${both.length} cards, are the whole conversion's from line ${next.fromLine} on, each once`, J({ small: [small.fromLine, small.toLine], next: [next.fromLine, next.toLine] }));
  const TS = read('src/transcript-service.js');
  const EXCL = MC.load('src/transcript-service.js', anchored(TS, '    const want = HAT.olderLines({ anchorLine, endLine, count }), toLine = Math.min(want.toLine, total), fromLine = Math.min(want.fromLine, toLine);\n', '    const want = HAT.olderLines({ anchorLine, endLine, count }), toLine = Math.min(want.toLine - (anchorLine != null ? 1 : 0), total), fromLine = Math.min(want.fromLine, toLine);   // RED: the anchor\'s line excluded\n', 'e7-exclusive'), 'e7-exclusive');
  const svcX = EXCL.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: null });
  const red = await svcX.olderAt(REF, fp, gap, { before: anchor, prefix: PREFIX, count: 2000 });
  const redIds = (red.messages || []).map((m) => m.id);
  ok(red.cards === 'range' && !redIds.includes(cardsK[0].id) && redIds.length === wantFirst.length - 2,
    `RED CONTROL (a copy that EXCLUDES the anchor's line): the split record's first card — above the window, not held — is missing at the seam (${redIds.length} of ${wantFirst.length} cards)`);

  console.log('§4 SAID BY NAME');
  const unknown = await svc.olderAt(REF, fp, gap, { before: uid(), prefix: PREFIX });
  const ph = await svc.olderAt(REF, fp, gap, { before: '5e7a0000-0000-4000-8000-000000000001', prefix: PREFIX });
  const twiceRecs = [...recs.slice(0, 30), recs[10], ...recs.slice(30)];   // the record of line 10 written again (a rewritten file)
  const fp2 = writeT(twiceRecs), gap2 = CX.jsonlGapInfo(fp2, null, { always: true });
  const twice = await svc.olderAt(REF, fp2, gap2, { before: recs[10].uuid, prefix: PREFIX });
  ok(unknown.anchor === 'unplaced' && unknown.cause === 'none' && ph.anchor === 'unplaced' && ph.cause === 'none' && twice.anchor === 'unplaced' && twice.cause === 'twice' && !unknown.messages && !twice.messages,
    `an id the hub cannot place is said by name, never a guessed line: one no line holds («${unknown.cause}»), a live card's placeholder («${ph.cause}»), one found on two lines («${twice.cause}») — the page asks that page by index`);
  // 主开发 r9361, THE LAW: the id lookup's own failure (a short read after a rewrite, the file gone) ends in a NAMED refusal
  const foldsNow = CX.transcriptFoldsAsync;
  CX.transcriptFoldsAsync = async () => { throw Object.assign(new Error('a short read'), { code: 'SHORT' }); };
  const lawGot = await svc.olderAt(REF, fp, gap, { before: anchor, prefix: PREFIX }).then(() => 'answered', (e) => e && e.code);
  const NOWRAP = MC.load('src/transcript-service.js', anchored(TS, "      try { ans = await require('./adapters/codex.js').transcriptFoldsAsync(fp, norm(ref).backend, { kind: 'idLines', uuid: before }, null); }\n      catch (e) { if (e && e.code === 'transcript_reader_restarting') throw e; throw readRefusal(e); }\n", "      ans = await require('./adapters/codex.js').transcriptFoldsAsync(fp, norm(ref).backend, { kind: 'idLines', uuid: before }, null);   // RED: the raw throw\n", 'e7-no-wrap'), 'e7-no-wrap');
  const svcRaw = NOWRAP.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: null });
  const rawGot = await svcRaw.olderAt(REF, fp, gap, { before: anchor, prefix: PREFIX }).then(() => 'answered', (e) => e && e.code);
  CX.transcriptFoldsAsync = async () => { throw Object.assign(new Error('pool'), { code: 'transcript_reader_restarting' }); };
  const poolGot = await svc.olderAt(REF, fp, gap, { before: anchor, prefix: PREFIX }).then(() => 'answered', (e) => e && e.code);
  CX.transcriptFoldsAsync = foldsNow;
  const RTs = read('src/routes/sessions.js');
  ok(lawGot === 'transcript-unreadable' && poolGot === 'transcript_reader_restarting' && rawGot === 'SHORT' && RTs.includes("return res.status(503).json({ error: 'transcript-unreadable', code: 'transcript-unreadable' }); }   // r9361"),
    `the id lookup's own failure ends in a NAMED refusal («${lawGot}», the gap road's — the route answers 503 with it, never a request left unanswered); the pool's own refusal stays the reader's («${poolGot}»); RED CONTROL (a copy without the wrap): the raw code «${rawGot}» reaches the route`);
  CX.transcriptConvertAsync = async () => ({ overBudget: true });   // E4's pass past its budget: the door answers E1's slab
  const notReady = await svc.olderAt(REF, fp, gap, { before: anchor, prefix: PREFIX });
  CX.transcriptConvertAsync = async (f, b, q) => CX.transcriptConvert(f, b, q);
  ok(notReady.refused === 'range-not-ready' && notReady.why === 'over-budget' && !notReady.messages && notReady.anchorLine === K,
    `a range not ready INSIDE the resident is refused by name («${notReady.refused}», ${notReady.why}) — never E1's slab there, whose ids are not the resident's (a card would be drawn twice)`);
} finally { CX.transcriptFoldsAsync = realFolds; CX.transcriptConvertAsync = realConvert; }

console.log('§5 THE WIRING');
{
  const RT = read('src/routes/sessions.js'), WS = read('src/ws-handler.js'), WJ = read('src/lib/ws.js'), CV = read('src/lib/chat-view.js'), SK = read('src/lib/chat-view-seek.js');
  ok(/const at = req\.query\.at === '1';/.test(RT) && /if \(at && atWhy && olderAsk\) return res\.json\(\{ refused: 'history-at-off', why: atWhy \}\);/.test(RT) && /always: at && !atWhy \}\);/.test(RT) && /older = await transcripts\.olderAt\(ref, fp, gap, \{ before:/.test(RT),
    'the route: `at=1` checks the three facts first — an OLDER page of a closed road refused by name, its probe and teleport answered as the release answers them (r9361) — asks the gap for every file on an open road, and answers the older page through the service\'s olderAt');
  ok(/historyAt: historyAtFor\(data, session, serverSetting\), /.test(WS) && WJ.includes("const ATTACH_CAPS = ['op-seq', 'history-on-show', 'history-let-go', 'history-at'];")
    && /this\._historyAt = msg\.historyAt === true;/.test(CV) && /if \(!index && this\._historyAtOn\(\) && !this\._teleported\) \{ const s = this\._installSeekSentinel\(\); return this\._loadEarlierGap\(s, null, \{ via: 'history-at' \}\); \}/.test(CV)
    && /atAnchor = anchorOf\(this\._messages\);/.test(SK) && /`&at=1&before=\$\{encodeURIComponent\(atAnchor\)\}`/.test(SK),
    'the attach answer says `historyAt` on every chat attach; the page says the word, reads the answer, and routes its older page to the road: the anchor first, by id');
}

report();
