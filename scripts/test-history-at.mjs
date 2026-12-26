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
  const R = { index: HAT.backRoad({ windowStart: 12, first: 0, olderFrom: 40 }), line: HAT.backRoad({ windowStart: 0, first: 0, olderFrom: 40 }), sayNone: HAT.backRoad({ windowStart: 0, first: 0, olderFrom: null }), sayZero: HAT.backRoad({ windowStart: 0, first: 0, olderFrom: 0 }) };
  ok(R.index === 'index' && R.line === 'line' && R.sayNone === 'say' && R.sayZero === 'say',
    `a first page sent back (r9361): the hub's list above the window → by index; the window at the hub's first card with the resident past line 0 → the LINE road from the resident's start; nothing known → the retry row by name (${J(R)}) — the page's own scene and its red (today's rule: nothing drawn, nothing said) are test-history-at-chrome's H`);
  // 主开发 r9421 (a): a LATER page sent back never goes by index (the road's pages above the window would be drawn twice) and takes the
  // line road only from below where it stands; the row promises «try again in a moment» only for a range still being drawn
  const RL = { laterDeep: HAT.backRoad({ windowStart: 12, first: 0, olderFrom: 40, later: true, cursor: 300 }), laterAbove: HAT.backRoad({ windowStart: 0, first: 0, olderFrom: 40, later: true, cursor: 300 }),
    laterAt: HAT.backRoad({ windowStart: 0, first: 0, olderFrom: 40, later: true, cursor: 40 }), laterBelow: HAT.backRoad({ windowStart: 0, first: 0, olderFrom: 40, later: true, cursor: 12 }) };
  const W2 = { late: HAT.rowCode('range-not-ready', 'late'), over: HAT.rowCode('range-not-ready', 'over-budget'), slab: HAT.rowCode('range-not-ready', 'slab'), none: HAT.rowCode('range-not-ready'), unplaced: HAT.rowCode('anchor-unplaced'), read: HAT.rowCode('transcript-unreadable') };
  ok(RL.laterDeep === 'say' && RL.laterAbove === 'line' && RL.laterAt === 'say' && RL.laterBelow === 'say' && W2.late === 'range-not-ready' && W2.over === 'over-budget' && W2.slab === null && W2.none === null && W2.unplaced === 'anchor-unplaced' && W2.read === 'transcript-unreadable',
    `a LATER page sent back (r9421 (a)): never by index; the line road only from below where it stands; «try again in a moment» only for a range still being drawn (late) — a range the hub will not draw (over-budget) is its own cause: the row names the jump and offers no Retry (r9479 (3)); any other why the plain sentence (${J({ ...RL, ...W2 })}); the page's scenes and their reds are test-history-at-chrome's H`);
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
  // E7 STEP TWO (主开发 r9479 (1)), LAW 1 — A POSITION NAMES ITS FILE: the mark of the file a gap answer read — a short hash over the
  // conversation id and the file's device and inode, never the raw numbers on the page; the same on an append, another on an adoption
  // (another conversation id) or a replaced file (another inode). The worker's own stat answers dev/ino (`fid`), the service marks it
  console.log('§4b THE MARK OF THE FILE (law 1)');
  {
    const TSM = require(path.join(REPO, 'src/transcript-service.js'));
    const fpM = writeT(recs), g1 = CX.jsonlGapInfo(fpM, null, { always: true });
    const m1 = TSM.withMark(g1, SID, true), plain = TSM.withMark(g1, SID, false);
    fs.appendFileSync(fpM, JSON.stringify({ type: 'user', uuid: uid(), timestamp: ts(), message: { role: 'user', content: 'appended' } }) + '\n');
    const mApp = TSM.withMark(CX.jsonlGapInfo(fpM, null, { always: true }), SID, true);
    const mAdopt = TSM.withMark(CX.jsonlGapInfo(fpM, null, { always: true }), 'a0000000-0000-4000-8000-0000000000ad', true);
    const tmp = fpM + '.new'; fs.copyFileSync(fpM, tmp); fs.renameSync(tmp, fpM);   // the same bytes, ANOTHER file (a replaced transcript)
    const mRep = TSM.withMark(CX.jsonlGapInfo(fpM, null, { always: true }), SID, true);
    const raw = [String(g1.fid && g1.fid.ino), String(g1.fid && g1.fid.dev)];
    ok(!!g1.fid && Number.isFinite(g1.fid.ino) && typeof m1.file === 'string' && m1.file.length === 16 && !('fid' in m1) && !('fid' in plain) && !('file' in plain)
       && mApp.file === m1.file && mAdopt.file !== m1.file && mRep.file !== m1.file && !raw.some((n) => m1.file.includes(n) && n.length > 3),
      `the mark of the file (${m1.file}): one opaque value, never the raw numbers (the worker's own device + inode taken out of every answer); the SAME after an append, ANOTHER on an adoption (another conversation id) and on a replaced file (another inode)`, J({ m1: m1.file, app: mApp.file, adopt: mAdopt.file, rep: mRep.file }));
    const TSX = read('src/transcript-service.js');
    const SIZEMARK = MC.load('src/transcript-service.js', anchored(TSX, 'file: fileMark(conv, fid.dev, fid.ino)', 'file: fileMark(conv, fid.dev, rest.totalLines)'));
    const fpR = writeT(recs), r1 = SIZEMARK.withMark(CX.jsonlGapInfo(fpR, null, { always: true }), SID, true);
    fs.appendFileSync(fpR, JSON.stringify({ type: 'user', uuid: uid(), timestamp: ts(), message: { role: 'user', content: 'appended' } }) + '\n');
    const r2 = SIZEMARK.withMark(CX.jsonlGapInfo(fpR, null, { always: true }), SID, true);
    ok(r1.file !== r2.file, `RED CONTROL (a mark over the file's size, not its identity): an append changes it (${r1.file} → ${r2.file}) — every older page of a growing conversation would be refused`);
    // 主开发 r9822 (e): THE PAIRED ROAD's STRIP — a paired machine's gap answer carries that machine's own device and inode (`fid`, its
    // worker's stat); they never pass on: no `fid`, and no mark (its road is closed, the hub cannot name a file it did not read). The machine
    // is a stand-in (its handle answers the gap op as an agent naming 'gap-snap' does). RED: the line without the strip — the raw numbers
    // ride to the page
    const DEV_GAP = { hasFile: true, gap: { tailStartLine: 0, totalLines: 4, whole: true, fid: { dev: 4242, ino: 9191 } } };
    const hostsDev = { deviceBounded: async () => ({ transcriptOp: async (m) => (m === 'gapInfo' ? JSON.parse(JSON.stringify(DEV_GAP)) : null), connect: async () => ({ info: { capabilities: ['transcript-op', 'gap-snap', 'gap-parts', 'read-once'] } }) }) };
    const devRef = { backend: 'claude', sessionId: SID, cwd: '/made/up', host: 'machine-b' };
    const dev = await TSM.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: hostsDev }).gapInfo(devRef, { mark: true });
    const STRIPLESS = MC.load('src/transcript-service.js', anchored(TSX, 'return { gap: withMark(viaDev.gap, null, false), fp: DEVICE_HANDLE + r.host', 'return { gap: viaDev.gap, fp: DEVICE_HANDLE + r.host'));
    const devRed = await STRIPLESS.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: hostsDev }).gapInfo(devRef, { mark: true });
    ok(!!dev && !!dev.gap && dev.gap.totalLines === 4 && typeof dev.fp === 'string' && dev.fp.includes('machine-b') && !('fid' in dev.gap) && !('file' in dev.gap) && !JSON.stringify(dev.gap).includes('9191'),
      `the paired road's answer passes on WITHOUT the machine's raw numbers (${JSON.stringify(dev && dev.gap)}) and with no mark — its road is closed (r9822 (e))`, dev);
    ok(!!devRed && !!devRed.gap && !!devRed.gap.fid && devRed.gap.fid.ino === 9191, `RED CONTROL (the strip left out): the machine's device and inode ride to the page (${JSON.stringify(devRed && devRed.gap && devRed.gap.fid)})`, devRed);
    const RTm = read('src/routes/sessions.js');
    ok(/if \(fileQ && gap\.file && fileQ !== gap\.file\) return res\.json\(\{ refused: 'file-moved', at: at \|\| undefined, file: gap\.file, tailStartLine: gap\.tailStartLine, totalLines: gap\.totalLines \}\);/.test(RTm)
       && /mark: \(at && !atWhy\) \|\| !!fileQ/.test(RTm) && /\.\.\.\(gap\.file \? \{ file: gap\.file \} : \{\}\) \}\);\n    \}/.test(RTm),
      'the route: a line ask that carries another file\'s mark is refused BY NAME before any read (`file-moved`, with the present mark and start); the at road\'s answers name their file; the page\'s scenes and reds are test-history-at-chrome\'s K');
    ok(/    if \(pageAsk && fileQ && gap && gap\.file && fileQ !== gap\.file\) return res\.json\(\{ refused: 'file-moved', file: gap\.file \}\);\n    if \(pageAsk\) \{/.test(RTm),
      'the route (主开发 r10702 (c)): the search bar\'s page ask that carries another file\'s mark is refused BY NAME before its search runs (`file-moved`, with the present mark); the route\'s legs and the bar\'s restart are test-history-search\'s ⑧b and ㉕');
  }
} finally { CX.transcriptFoldsAsync = realFolds; CX.transcriptConvertAsync = realConvert; }
console.log('§5 THE WIRING');
{
  const RT = read('src/routes/sessions.js'), WS = read('src/ws-handler.js'), WJ = read('src/lib/ws.js'), CV = read('src/lib/chat-view.js'), SK = read('src/lib/chat-view-seek.js');
  ok(/const at = req\.query\.at === '1';/.test(RT) && /if \(at && atWhy && olderAsk\) return res\.json\(\{ refused: 'history-at-off', why: atWhy \}\);/.test(RT) && /always: \(at && !atWhy\) \|\| \(pageAsk && !ref\.host\), mark: \(at && !atWhy\) \|\| !!fileQ \|\| pageAsk \}\);/.test(RT) && /const read = \(line\) => transcripts\.olderAt\(ref, fp, gap, \{ before:/.test(RT),
    'the route: `at=1` checks the three facts first — an OLDER page of a closed road refused by name, its probe and teleport answered as the release answers them (r9361) — asks the gap for every file on an open road, and answers the older page through the service\'s olderAt');
  ok(/historyAt: historyAtFor\(data, session, serverSetting\), /.test(WS) && WJ.includes("const ATTACH_CAPS = ['op-seq', 'history-on-show', 'history-let-go', 'history-at', 'history-floor'];")
    && /this\._historyAt = msg\.historyAt === true;/.test(CV) && /if \(!index && this\._historyAtOn\(\) && !this\._teleported\) \{ const s = this\._installSeekSentinel\(\); return this\._loadEarlierGap\(s, null, \{ via: 'history-at' \}\); \}/.test(CV)
    && /atAnchor = markerEl\._gapReanchor \|\| anchorOf\(this\._messages\);/.test(SK) && /`&at=1&before=\$\{encodeURIComponent\(atAnchor\)\}`/.test(SK),
    'the attach answer says `historyAt` on every chat attach; the page says the word, reads the answer, and routes its older page to the road: the anchor first, by id');
}

console.log('§5b EVERY ASK CARRIES ITS OWN RECORD (主开发 r10016 (a); every ask counted, r10696; the three files, r10702 (c))');
{
  // the check moves into the act: EVERY ask of the history route in the page's THREE files (主开发 r10702 (c)) is counted, however its reply
  // is read (awaited, through a then, or not at all). The view's asks (src/lib/chat-view-seek.js, src/lib/chat-view.js) go through
  // `this._gapFetch`, each led by its `this._askRecord(` (taken as the ask is sent: the file it carries, the counts of redraws, jumps and
  // forgets) and judged against that record alone — no mark of the view read after the wait. The search bar's page ask
  // (src/lib/chat-search.js, its own class: no view record) carries its own: the ROAD's mark of the file its lines belong to (BAR_MARK, the
  // view's, refused by name at the hub when that file moved) and its search's token. ONE ask stands outside, BY NAME (主开发 r10696): the
  // train's E4 walk ask, its line pinned as WALK — `walk=1` starts the hub's walk of the conversation's pass (a walk in flight is joined)
  // and no history answers it, so no reply of it is read or judged; that line in any other form counts as an ask. No ask goes around the
  // census: every route string of the three files is one of these asks (ROUTE), every other mention of `this._gapFetch` is named (the
  // walk's own guard, WALK_GUARD), and the raw ask `this._gapFetchOnce(` is called only inside `_gapFetch` itself. The scenes and the
  // table's reds: test-history-at-chrome; the bar's restart and the route's refusal: test-history-search ⑧b and ㉕.
  // REDS: one record taken out; one more ask read through a then (the awaited-only count read it as nothing); the walk ask awaited; the ask
  // taken by an alias; the bar's ask without its mark; a raw ask of the route beside the view's door
  const SKs = read('src/lib/chat-view-seek.js'), CVs = read('src/lib/chat-view.js'), CSs = read('src/lib/chat-search.js');
  const count = (t, re) => (t.match(re) || []).length;
  const WALK = "    this._gapFetch(`/api/session-history-gap?${base}&walk=1${this._gapSidQ()}`).catch(() => { });\n";
  const WALK_GUARD = "    if (!base || typeof this._gapFetch !== 'function') return;\n";
  const ROUTE = '`/api/session-history-gap?', VIEW_ASK = 'this._gapFetch(' + ROUTE, BAR_ASK = 'fetch(' + ROUTE;
  const BAR_MARK = "${S.file ? `&file=${encodeURIComponent(S.file)}` : ''}";
  const census = (sk, cv, cs = CSs) => {
    const both = (re) => count(sk, re) + count(cv, re);
    const n = (t, w) => t.split(w).length - 1;
    const calls = both(/\bthis\._gapFetch(\?\.)?\s*\(/g), walks = n(cv, WALK), guards = n(cv, WALK_GUARD);
    const barLines = cs.split('\n').filter((l) => l.includes(BAR_ASK));
    return { calls, walks, guards, asks: calls - walks, recs: both(/this\._askRecord(\?\.)?\(/g), unnamed: both(/\bthis\._gapFetch\b/g) - calls - guards,
      awaited: both(/await this\._gapFetch\(/g), routes: n(sk, ROUTE) + n(cv, ROUTE) + n(cs, ROUTE), viewRoutes: n(sk, VIEW_ASK) + n(cv, VIEW_ASK),
      bar: barLines.length, barMarked: barLines.filter((l) => l.includes(BAR_MARK)).length, rawInView: n(sk, BAR_ASK) + n(cv, BAR_ASK) };
  };
  const c = census(SKs, CVs);
  const fetchBody = (CVs.split(/  async _gapFetch\(url[^)]*\) \{[^\n]*\n/)[1] || '').split('\n  }\n')[0];
  const onces = count(SKs, /this\._gapFetchOnce\(/g) + count(CVs, /this\._gapFetchOnce\(/g), oncesInBody = count(fetchBody, /this\._gapFetchOnce\(/g);
  const cut = SKs.replace("      const rec = this._askRecord('up', this._atAskFile(markerEl));\n", '');
  const recsCut = census(cut, CVs).recs;
  const thenAsk = census(SKs, CVs.replace(WALK, WALK + "    this._gapFetch(`/api/session-history-gap?${base}&info=1${this._gapSidQ()}`).then((r) => { this._walkInfo = r; });\n"));
  const walkAwaited = census(SKs, CVs.replace(WALK, WALK.replace('    this._gapFetch(', '    await this._gapFetch(')));
  const alias = census(SKs, CVs.replace(WALK_GUARD, WALK_GUARD + '    const ask = this._gapFetch;\n'));
  const unmarked = census(SKs, CVs, CSs.split(BAR_MARK).join(''));
  const raw = census(SKs, CVs.replace(WALK_GUARD, WALK_GUARD + '    fetch(`/api/session-history-gap?${base}&info=1`);\n'));
  const around = (x) => x.routes !== x.viewRoutes + x.bar || x.rawInView > 0;
  // the start asked by the press on a For-you item (_listFromFirst): led by its own record, judged by it, and nothing of the view is written (the slow table's INFO row names this place)
  const fromFirst = (sk) => { const b = (sk.split('    async _listFromFirst() {\n')[1] || '').split('\n    },\n')[0], own = b.indexOf("const rec = this._askRecord('info');"), ask = b.indexOf('this._gapFetch('); return own > 0 && ask > own && b.indexOf('this._askStill(rec)') > ask && !/\bthis\.\w+\s*=[^=]/.test(b); };
  const firstReds = [SKs.replace("      const rec = this._askRecord('info');   // its own", '      const rec = null;   // its own'), SKs.replace('gap = this._askStill(rec) && r.ok', 'gap = r.ok'), SKs.replace('      return gap === null || gap?.tailStartLine === 0;', '      this._gapInfo = gap;\n      return gap === null || gap?.tailStartLine === 0;')];
  ok(c.calls === 9 && c.walks === 1 && c.guards === 1 && c.asks === 8 && c.recs === c.asks && c.unnamed === 0 && onces === 2 && oncesInBody === 2
      && c.viewRoutes === c.calls && c.bar === 1 && c.barMarked === c.bar && c.routes === c.viewRoutes + c.bar && c.rawInView === 0 && !around(c)
      && recsCut === c.asks - 1 && thenAsk.asks === c.asks + 1 && thenAsk.recs === c.recs && thenAsk.awaited === c.awaited
      && walkAwaited.walks === 0 && walkAwaited.asks === c.asks + 1 && alias.unnamed === 1 && unmarked.barMarked === 0 && around(raw)
      && /_atJudge\(rec, data, opts\) \{\n\s*if \(!this\._askStill\(rec, opts\)\) return 'stale';/.test(SKs) && !/const held = this\._atHeldFile\(markerEl\);/.test(SKs)
      && CSs.includes("        if (data && data.refused === 'file-moved') {\n") && CSs.includes("Object.assign(S, { file: (typeof this._fileMark === 'function' && this._fileMark()) || null, moved: false });")
      && fromFirst(SKs) && firstReds.every((x) => x !== SKs && !fromFirst(x)),
    `every ask of the three files is counted and carries its own record (${c.routes} asks of the route: ${c.calls} view calls, the walk ask outside by name, ${c.asks} with ${c.recs} records; the bar's ${c.bar}, ${c.barMarked} carrying the road's mark; ${c.unnamed} other mentions unnamed; the raw ask ${oncesInBody} of ${onces} inside _gapFetch) and each reply is judged against it alone; REDS: one record taken out — ${recsCut} for ${c.asks}; one more ask read through a then — ${thenAsk.asks} asks for ${thenAsk.recs} records (the awaited-only count read ${thenAsk.awaited}, as before it); the walk ask awaited — ${walkAwaited.asks} asks; the ask taken by an alias — ${alias.unnamed} unnamed; the bar's ask without its mark — ${unmarked.barMarked} of ${unmarked.bar} marked; a raw ask beside the view's door — ${raw.routes} route strings for ${raw.viewRoutes + raw.bar} asks; the start asked by a press on a For-you item is judged by its own record and kept nowhere (its three reds: ${firstReds.map(fromFirst).join(' ')})`);
}

console.log('§6 E8 CUT (i) (主开发 r14499): THE TRIMMED COUNT IN EVERY POSITION; THE FORK\'S PLACE ABSENT BY NAME');
{
  // a real claude manager over 40 turns, and its twin cut at a turn edge by THE STEP (src/server/history-floor.js cutHead; no product code
  // calls it yet: cut (ii), unit 14): every position the twin says is the one the whole says — total, the offset of a page, a turn row's start, a search hit, a
  // create's `at`, a move's `from`/`to`, a pending ask's msgIndex (claude's own list and the generic road codex and ACP take). RED: the
  // same twin in the release's form (positions as list indices, the total the list's length) — each position moves back
  const recs8 = []; for (let i = 0; i < 40; i++) recs8.push(...turn(200 + i));
  const lineOf8 = (m) => recs8.findIndex((r) => r.uuid === m.uuid || (Array.isArray(r.message.content) && r.message.content.some((b) => b.type === 'tool_use' && b.id === m.toolCallId)));
  const mkMM = () => { const mm = createMessageManager('claude', PREFIX, { threadId: SID }); mm.convertHistory(recs8.map((r) => JSON.parse(JSON.stringify(r)))); mm._live = true; for (const m of mm.messages) m.srcLine = lineOf8(m); return mm; };
  const FLOOR8 = require(path.join(REPO, 'src/server/history-floor.js'));
  const full = mkMM();
  const K = full.messages.findIndex((m, i) => i >= 5 && (m.turnIndex ?? 0) !== (full.messages[i - 1].turnIndex ?? 0));
  const trimmed = (releaseForm) => {
    const mm = mkMM(), at = mm.messages[K], fid = { ino: 7, dev: 7 };
    const r = FLOOR8.cutHead({ backend: 'claude', claudeSessionId: SID, cwd: ROOT, clients: new Map(), _normalizer: mm, _historyLoaded: true, _residentStart: { ...fid, byte: 0, skipped: 0, runCut: null, held: false } },
      { id: at.id, line: at.srcLine, byte: recs8.slice(0, at.srcLine).reduce((n, x) => n + Buffer.byteLength(JSON.stringify(x)) + 1, 0), ...fid });
    if (!r.ok || r.gone !== K) throw new Error(`NOT FORMED: the step refused the cut of this scene (${J(r)})`);
    if (releaseForm) { mm.posOf = (i) => i; mm.idxOf = (p) => p; Object.defineProperty(mm, 'total', { get() { return this.messages.length; } }); }
    return mm;
  };
  const HA = require(path.join(REPO, 'src/helper-ask.js'));
  const ids = (list) => list.map((m) => m.id).join(',');
  const opsOf = (mm, act) => { const got = []; const fn = (op) => got.push(op); mm.onOp(fn); try { act(); } finally { mm.offOp(fn); } return got; };
  const positions = (mm) => {
    const n = mm.messages.length, last = mm.messages[n - 1], prev = mm.messages[n - 2];
    mm._afloat = [last];
    const at = opsOf(mm, () => mm._emit({ op: 'create', message: prev })).map((o) => o.at);
    mm._afloat = [];
    const mv = opsOf(mm, () => mm._moveBefore(last, prev.id)).filter((o) => o.op === 'move').map((o) => [o.from, o.to]);
    const askCard = mm.messages[n - 3];
    askCard.permission = { requestId: 'req-e8', kind: 'tool', resolved: false, toolName: 'Bash', input: { command: 'echo e8' } };
    (mm._askIds || (mm._askIds = new Set())).add(askCard.id);
    const asks = mm.pendingAsks().map((a) => a.msgIndex);
    const generic = HA.chipAsksOf({ _normalizer: { messages: mm.messages, posOf: (i) => mm.posOf(i) } }).map((a) => a.msgIndex);
    return { total: mm.total, page: ids(mm.slice(K + 2, 6)), turns: J(mm.turnMap().filter((t) => t.startIdx >= K)), search: J(mm.search('answer 20').filter((h) => h.index >= K)), at: J(at), move: J(mv), asks: J(asks), generic: J(generic) };
  };
  const PF = positions(full), PT = positions(trimmed(false)), PR = positions(trimmed(true));
  const same = Object.fromEntries(Object.keys(PF).map((k) => [k, PF[k] === PT[k]]));
  const moved = Object.keys(PF).filter((k) => PF[k] !== PR[k]);
  const below = trimmed(false), belowPage = below.slice(0, K).length, edgePage = ids(below.slice(K - 2, 5)) === ids(full.slice(K, 3));
  ok(K > 4 && Object.values(same).every(Boolean) && belowPage === 0 && edgePage && moved.length === Object.keys(PF).length,
    `E8 cut (i): a head let go at a turn edge (${K} cards) — every position the trimmed manager says equals the whole's (${J(same)}); a page wholly in the trimmed part is empty, one across its edge starts at the first card held; RED (the release's form): every position moves back (${moved.join(', ')})`,
    J({ K, PF, PT, PR }));

  // THE FORK's READ (transcript-service page, untilUuid) over a live conversation's manager: found — the fifty up to its card, `total` its
  // position + 1 (the trimmed manager says the whole's); a uuid the read does not hold — NO card, absent by name. RED: the release's branch
  // (the newest fifty, as if they were the fork's place)
  const TS8 = require(path.join(REPO, 'src/transcript-service.js'));
  const SID8 = 'e7a70000-0000-4000-8000-0000000a0e08', ref8 = { backend: 'claude', sessionId: SID8, cwd: ROOT };
  const svcOf = (M, mm) => M.createTranscriptService({ activeSessions: new Map([['hub-e8', { backend: 'claude', claudeSessionId: SID8, _normalizer: mm, _historyLoaded: true, clients: new Map() }]]), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: null });
  const cutMM = trimmed(false), target = cutMM.messages.find((m, i) => i > 2 && typeof m.uuid === 'string' && m.uuid);
  const found = await svcOf(TS8, cutMM).page(ref8, { untilUuid: target.uuid }), foundWhole = await svcOf(TS8, full).page(ref8, { untilUuid: target.uuid });
  const miss = await svcOf(TS8, cutMM).page(ref8, { untilUuid: uid() });
  const TSs8 = read('src/transcript-service.js');
  const OLDF = MC.load('src/transcript-service.js', anchored(TSs8, "      if (idx < 0) return { messages: [], total: mm.total, absent: 'until-uuid', ...saidOf(v) };\n      return { messages: mm.messages.slice(Math.max(0, idx + 1 - 50), idx + 1), total: (typeof mm.posOf === 'function' ? mm.posOf(idx) : idx) + 1, ...saidOf(v) };\n",
    "      const upto = idx >= 0 ? idx + 1 : mm.total;\n      const start = Math.max(0, upto - 50);\n      return { messages: mm.messages.slice(start, upto), total: upto, ...saidOf(v) };\n", 'e8-fork-miss'));
  const missRed = await svcOf(OLDF, full).page(ref8, { untilUuid: uid() });
  const F = { foundLast: found.messages.length > 0 && found.messages[found.messages.length - 1].uuid === target.uuid, total: found.total === foundWhole.total && found.total === cutMM.posOf(cutMM.messages.indexOf(target)) + 1,
    miss: miss.absent === 'until-uuid' && miss.messages.length === 0, red: missRed.absent === undefined && missRed.messages.length > 0 };
  // the full-file search's join and the search index's live cursor say positions too (their text — the join runs over a file with a gap and
  // the cursor over a live feed, in their own suites); the fork window says the absence in its sentence, in three languages
  const SIs = read('src/server/search-index.js'), SLs = read('src/lib/session-lifecycle.js'), Z = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js');
  const SENT = 'The message this fork starts from is not in the part of the conversation read here, so the messages before it are not shown.';
  const W8 = { join: TSs8.split('index: posOf(i)').length - 1 === 2 && TSs8.includes('h.index = posOf(i);'), cursor: SIs.includes('cur.from = Math.min(posOf(mm, walk.from), w.low);') && SIs.includes('Math.min(idxOf(mm, w.at), msgs.length)') && SIs.includes('Object.assign(w, { cur, on: false, at: cur.from,'),
    said: SLs.includes(`else if (data.absent === 'until-uuid' && !data.notLoaded) chatView._renderers?.appendSystem?.(t('${SENT}'));`) && Z.includes(`"${SENT}"`) && JA.includes(`"${SENT}"`) };
  ok(Object.values(F).every(Boolean) && Object.values(W8).every(Boolean),
    `E8 cut (i): THE FORK's READ — found, the cards up to its card and its position + 1 (${found.total}, the whole's ${foundWhole.total}); a uuid the read does not hold: no card, absent by name (${J({ absent: miss.absent, cards: miss.messages.length })}); RED (the release's branch): the newest ${missRed.messages.length} as the fork's place; the join, the cursor and the window's sentence (${J(W8)})`,
    J({ F, W8 }));
}

report();
