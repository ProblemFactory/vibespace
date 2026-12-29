#!/usr/bin/env node
// WHERE AN OLDER PAGE BEGINS: BY PLACE IN THE HUB's LIST, AND BY THE FILE's LINES ABOVE IT (memo 3 §E7 «one position on the wire»; 主开发 r9119 / r9141 / r9254; ONE ROAD
// since 2.369.462: 主开发 r17700 / r17789; lanes bl-chat-a, lg-vault-file). In-process, over MADE-UP claude transcripts written at run time; the id column and the converter run in
// this process (src/adapters/codex.js transcriptFolds / transcriptConvert — the very functions the transcript pool's workers run), the
// transcript service and the route are the real ones.
//   §1 PURE (src/history-at.js): the anchor (never a hub-made card, never the stdout placeholder); the id's place (none / twice / unjudged — never a guessed line)
//   §2 A LIST HELD FROM ITS FILE's FIRST LINE is answered by memory: nothing stands above it, and its map, its start, its walk and its older pages ask for no read of its file (RED: a
//      copy of the route without that line asks for them). What reads a small file by lines says so itself (`whole=1`, a mark, a record's name)
//   §3 THE FILE THAT MOVED: ONE page before a record's id, then by line — every card of the lines up to and including the record's, ids and order equal to the whole
//      conversion's, the FIRST card of a record split across the page's top included (RED: a copy that excludes the record's line loses it); the next page by line ends where the
//      first began; where no stamp says where the asking list begins, the page's own line is taken (RED: the start of another load clamps every page to nothing)
//   §4 SAID BY NAME: an id no line holds, an id found twice, a placeholder — `anchor: 'unplaced'`; the lookup's own failure; §4b the file's mark; §4c who is told it (a page that says it reads it, of an
//      agent whose cards name their record), and a window that outlives its session
//   §5 THE WIRING: `at=1` (a page of 2.369.459 and before) is refused by the name it knows, before any read; no attach answer names a road; the page asks by place while its window begins
//      past the hub's list (the real attach's legs are test-attach-rebuild's, the page's test-history-at-chrome)
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import os from 'node:os';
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
const CL = require(path.join(REPO, 'src/server/card-lines.js'));
const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));
const HOME = os.homedir();   // the suite's own (scripts/scratch.mjs)
const PREFIX = 'gap';   // the prefix both conversions mint with: the route's own for a list no session of the hub names
const SID = 'e7a70000-0000-4000-8000-0000000a0001';      // the conversation (its threadId)
const REF = { backend: 'claude', sessionId: SID, cwd: ROOT };

const MC = mutantCopies('history-at', REPO);
console.log('§1 PURE (src/history-at.js)');
{
  const real = '5e7a0000-0000-4000-8000-000000000123', ph = '5e7a0000-0000-4000-8000-000000000001';
  const A = { real: HAT.anchorable(real), none: HAT.anchorable(null), bad: HAT.anchorable('not-a-uuid'), ph: HAT.anchorable(ph) };
  ok(A.real === true && A.none === false && A.bad === false && A.ph === false,
    `what a page can be asked by (r9141 (6)): a REAL record's uuid, never a hub-made card's (uuid null) nor a live card's stdout placeholder (${J(A)})`);
  const P = { one: HAT.placeOf({ lines: [41] }), none: HAT.placeOf({ lines: [] }), twice: HAT.placeOf({ lines: [3, 9] }), long: HAT.placeOf({ lines: [], long: [{ line: 7 }] }), unj: HAT.placeOf({ lines: [5], unjudged: { lines: [6] } }), junk: HAT.placeOf({ unavailable: 'no-file' }), own: HAT.placeOf({ lines: [3, 9] }, (n) => n === 9), both: HAT.placeOf({ lines: [3, 9], long: [{ line: 7 }] }) };
  ok(J(P.one) === '{"line":41}' && P.none.unplaced === 'none' && P.twice.unplaced === 'twice' && P.long.unplaced === 'unjudged' && P.unj.unplaced === 'unjudged' && P.junk.unplaced === 'unread' && J(P.own) === '{"line":9}' && J(P.both) === '{"unplaced":"unjudged"}',
    `the id's place (r9141 (7)): one line → that line; none, two or more, or a line it could not judge → said by name, never a guessed line; a column not read at all → «unread» (r9361), never «no line holds it»; of a record written twice, the one place the asking list has; two lines AND one it could not judge: not judged, and no place is taken from the two (${J(P)})`);
  // …AND A WINDOW's, by several of its records as they stand: a stretch that was written again (lines 10 to 13 a second time at 30 to 33), then line 34
  const AT = { a: [10, 30], b: [11, 31], c: [12, 32], old: [14], late: [34], gone: [] }, among = (H, names) => H.placeAmong(names.split(' '), async (n) => H.placeOf({ lines: AT[n] })).then((x) => x.line ?? x.unplaced);
  const ONE = MC.load('src/history-at.js', anchored(read('src/history-at.js'), 'of names.slice(0, NAMES)', 'of names.slice(0, 1)', 'topmost-alone'), 'topmost-alone'), ways = ['a b c old', 'a b c late', 'a b c', 'gone b old', 'gone'], got = [], red = [];
  for (const w of ways) { got.push(await among(HAT, w)); red.push(await among(ONE, w)); }
  ok(J(got) === '[10,30,30,11,"none"]' && J(red) === '[30,30,30,"none","none"]', 'where a window begins in a file its list was not read from: which of two places is told by what follows it there; nothing that follows stands once: the last place, so nothing above any of them is passed over; its topmost record is not in the file: the next one that is; none of them: said by name. RED (the topmost alone): the wrong place, and «not there» of a window whose next card is', { got, red });
  const absent = async (names) => (await HAT.placeAmong(names.split(' '), async (n) => HAT.placeOf(n === 'long' ? { lines: [], long: [{ line: 7 }] } : { lines: AT[n] }))).missing ?? 0, lack = [];
  for (const w of ['gone b old', 'gone gone late', 'b gone late', 'a b c', 'long late', 'late gone', 'long gone late', 'gone long late']) lack.push(await absent(w));
  ok(J(lack) === '[1,2,0,0,0,0,0,1]', 'how many of the topmost this file does not hold is said with the place (none where the first of them stands, nor behind one it could not judge): a copy that begins later than the window', lack);
  // `gone` = each name was looked for and is in no line: above a cut that stops the trims for good, so it is never said behind a name nobody could look for, or judge (src/server/history-trim.js paged)
  const whole = async (H, names) => J(await H.placeAmong(names.split(' '), async (n) => H.placeOf(n === 'long' ? { lines: [], long: [{ line: 7 }] } : n === 'unread' ? { unavailable: 'no-file' } : { lines: AT[n] })));
  const SAYS = MC.load('src/history-at.js', anchored(read('src/history-at.js'), '...(top ? { gone: true } : {})', 'gone: true', 'always-gone'), 'always-gone'), goneOf = [], goneRed = [];
  for (const w of ['gone', 'gone gone', 'long gone', 'gone long', 'unread', 'gone unread']) { goneOf.push(await whole(HAT, w)); goneRed.push((await whole(SAYS, w)).includes('gone')); }
  ok(J(goneOf) === J(['{"unplaced":"none","gone":true}', '{"unplaced":"none","gone":true}', '{"unplaced":"unjudged"}', '{"unplaced":"none"}', '{"unplaced":"unread"}', '{"unplaced":"none"}']) && goneRed.every(Boolean), 'that none of a window\'s cards is in the file is said where each was looked for, and not where one could not be judged or read; RED (always said)', { goneOf, goneRed });
  ok(Object.keys(HAT).sort().join() === 'FLOOR_REWIND,HISTORY_AT,HISTORY_FLOOR,LIST_NAME,NAMES,anchorable,placeAmong,placeOf', `nothing of the road by record id is left in the file (主开发 r17789): ${Object.keys(HAT).join(', ')}`);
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
const svcFor = (M = require(path.join(REPO, 'src/transcript-service.js'))) => M.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: null });

// THE ROUTE, mounted as the hub mounts it, over the real service: its file reads go to the transcript pool's workers, and every ask of them is counted
const RT_REL = 'src/routes/sessions.js', CWD = path.join(HOME, 'work', 'shed');
const pool = CX.transcriptPool(), poolCall = pool.call.bind(pool);
let read0 = [];   // what was asked of the file, in order: an op of the pool, a lookup by id, a conversion
pool.call = (op, ...a) => { read0.push(op); return poolCall(op, ...a); };
{ const f = CX.transcriptFoldsAsync, c = CX.transcriptConvertAsync; CX.transcriptFoldsAsync = (...a) => { read0.push('folds'); return f(...a); }; CX.transcriptConvertAsync = (...a) => { read0.push(`convert ${a[2] && a[2].kind}`); return c(...a); }; }
const LIVE = new Map();
const mount = (R) => {
  R.setup({ activeSessions: LIVE, webuiPids: new Set(), refreshWebuiPids: () => { }, createSessionMessages: (x) => new SS.SessionMessages(x, undefined, {}), BUFFERS_DIR: path.join(HOME, 'buffers'), PERMISSION_MODES: [], hosts: null, serverSetting: () => undefined });
  const handle = R.router.stack.filter((x) => x.route && x.route.path === '/api/session-history-gap' && x.route.methods.get).pop().route.stack[0].handle;
  return async (query) => {
    let status = 200, body = null; read0 = [];
    const res = { status(n) { status = n; return res; }, json(x) { body = x; return res; }, set() { return res; }, setHeader() { }, on() { }, end() { } };
    await handle({ query: { backend: 'claude', cwd: CWD, ...query }, headers: {}, on() { } }, res);
    return { status, ...body, reads: read0.slice() };
  };
};
let sN = 0;
/** a conversation of its own, in the place the store looks for it → { sid, fp } */
const conv = (recs, sid = `e7a70000-0000-4000-8000-0000000c${String(++sN).padStart(4, '0')}`) => { const fp = SS.transcriptPathOf(sid, CWD); fs.mkdirSync(path.dirname(fp), { recursive: true }); fs.writeFileSync(fp, recs.map((r) => JSON.stringify(r)).join('\n') + '\n'); return { sid, fp }; };
const RT_SRC = read(RT_REL), ask = mount(require(path.join(REPO, RT_REL)));

try {
  const recs = []; for (let i = 0; i < 40; i++) recs.push(...turn(i, { callFirst: i === 25 }));
  const fp = writeT(recs), { sid: S0, fp: fp0 } = conv(recs);
  console.log('§2 A LIST HELD FROM ITS FILE\'S FIRST LINE IS ANSWERED BY MEMORY');
  const gap = CX.jsonlGapInfo(fp, null, { always: true }), rel = CX.jsonlGapInfo(fp, null);
  ok(!!gap && gap.whole === true && gap.tailStartLine === 0 && gap.totalLines === recs.length && rel === null,
    `a file of ${recs.length} lines wholly loaded: «no gap» (${rel}); asked \`always\` (what names a line of it itself) its facts are answered, its loaded part from line 0, said \`whole\``, J(gap));
  {
    // 主开发 r17789: «a conversation held whole asks for no reading of its file, at the open, at a step up, at a jump and at a search». The hub's half: every ask of the history route a
    // window may make of such a list is answered with no read. The page's half (it asks none of them, and lands a hit and a row of its map by place): test-history-at-chrome
    const st = fs.statSync(fp0), hub = 'e7a70000-0000-4000-8000-0000000b0a00', born = 'e7a70000-0000-4000-8000-0000000b0a01', part = 'e7a70000-0000-4000-8000-0000000b0a02';
    const live = (o) => ({ backend: 'claude', mode: 'chat', claudeSessionId: S0, cwd: CWD, clients: new Map(), _historyLoaded: true, ...o });
    LIVE.set(hub, live({ _residentStart: { byte: 0, ino: st.ino, dev: st.dev } }));
    LIVE.set(born, live({ backendSessionId: S0, _residentStart: null, _bornHere: true, _normalizer: { recordsFromStart: true, messages: [] } }));
    LIVE.set(part, live({ _residentStart: { byte: Buffer.byteLength(recs.slice(0, 90).map((r) => JSON.stringify(r)).join('\n') + '\n'), ino: st.ino, dev: st.dev } }));
    const ASKS = { start: { info: '1' }, map: { fullturnmap: '1' }, walk: { walk: '1' }, older: { endLine: '60', count: '30' }, marked: { endLine: '60', count: '30', file: 'x'.repeat(16) }, moved: { before: recs[60].uuid, count: '30' } };
    const all = async (a, sid) => { const out = {}; for (const [k, x] of Object.entries(ASKS)) { const r = await a({ backendSessionId: S0, sid, ...x }); out[k] = { said: 'walk' in r ? `walk ${r.walk}` : 'gap' in r ? (r.gap ? 'its facts' : 'no gap') : r.fullTurns ? 'a map' : r.refused || `${(r.messages || []).length} cards`, reads: r.reads.length }; } return out; };
    const held = await all(ask, hub), bornSaid = CL.bornHere(LIVE.get(born)) ? await all(ask, born) : null, partly = await all(ask, part);
    const LAW = "    if (!pageAsk && req.query.whole !== '1' && (require('../history-seam').fromFirstLine(seam.stamp) || (seam.by === 'live' && HELD.bornHere(activeSessions.get(req.query.sid))))) return res.json(req.query.walk ? { walk: false } : { gap: null });\n";
    const red = await all(mount(MC.load(RT_REL, anchored(RT_SRC, LAW, '', 'held-reads'), 'held-reads')), hub);
    const none = (o) => !!o && Object.entries(o).every(([k, x]) => x.reads === 0 && x.said === (k === 'walk' ? 'walk false' : 'no gap')), sum = (o) => Object.entries(o || {}).map(([k, x]) => `${k}: ${x.said}, ${x.reads} reads`).join(' · ');
    ok(none(held), `a list held from its file's first line: its start, its map, its walk and its older pages, by line, with a mark or before a record, are answered from memory, and its file is asked for nothing (${sum(held)})`, held);
    ok(none(bornSaid), `…and so is the list of a conversation begun here, which has no start in its file yet (${sum(bornSaid)})`, bornSaid);
    ok(Object.values(partly).every((x) => x.reads > 0) && partly.older.said.endsWith(' cards') && partly.map.said === 'a map', `the same asks for a list that begins inside its file are answered from the file (${sum(partly)})`, partly);
    ok(Object.values(red).filter((x) => x.reads > 0).length >= 5, `RED CONTROL (the route without that line): the same list asks its file (${sum(red)})`, red);
    // 主开发 r17893: the page's wait is weighed by the file's length as the worker told it with the page's facts: the route hands it on
    const lengths = async (src, tag) => { const a = mount(MC.load(RT_REL, anchored(src, '  const transcripts = createTranscriptService({', '  const transcripts = globalThis.__vsLen = createTranscriptService({', tag), tag)), T = globalThis.__vsLen, slab = T.gapSlabAt, got = []; delete globalThis.__vsLen; T.gapSlabAt = (...x) => { got.push(x[4] && x[4].bytes); return slab(...x); }; await a({ backendSessionId: S0, sid: part, endLine: '60', count: '30' }); return got; };
    const len = await lengths(RT_SRC, 'len'), lenRed = await lengths(anchored(RT_SRC, ' bytes: gap.read ? gap.read.fid.size : null,', '', 'len-red'), 'len-red');
    ok(len.length > 0 && len.every((x) => x === st.size) && lenRed.length > 0 && lenRed.every((x) => x === undefined), `the making of an older page is told how long its file is (${len.join()} bytes of ${st.size}) — RED (not handed): ${lenRed.map(String).join()}`, { len, lenRed });
    // …and an older page whose making fails for a reason nobody named (a fault of the hub's own) is ANSWERED, by the word every page knows; its raw words go to the journal alone
    const RO = require(path.join(REPO, 'src/server/read-once-file.js')), made = RO.pageOf, sayErr = console.error, said = [];
    const fails = async (a) => { RO.pageOf = async () => { throw new TypeError('a fault of its own'); }; console.error = (...x) => { said.push(String(x[0])); }; try { return await a({ backendSessionId: S0, sid: part, endLine: '60', count: '30' }); } catch (e) { return { threw: e.message }; } finally { RO.pageOf = made; console.error = sayErr; } };
    const answered = await fails(ask), journal = said.length, thrown = await fails(mount(MC.load(RT_REL, anchored(RT_SRC, "const why = causeOf(e), code = why || 'transcript-unreadable'; if (!why) console.error(`[history] an older page could not be made: ${(e && e.code) || 'no code'}`); return res.status(503)", 'const why = causeOf(e), code = why; if (!why) throw e; return res.status(503)', 'a-page-unanswered'), 'a-page-unanswered')));
    ok(answered.status === 503 && answered.code === 'transcript-unreadable' && !JSON.stringify(answered).includes('a fault of its own') && journal === 1 && thrown.threw === 'a fault of its own', `an older page that could not be made for a reason of no name is answered (${answered.status} «${answered.code}»), and the journal has the reason; RED (thrown on, as it was): the ask ends with no answer, and the page waits`, { answered, journal, thrown });
    LIVE.clear();
  }

  console.log('§3 THE FILE THAT MOVED: ONE PAGE BEFORE A RECORD, THEN BY LINE');
  const W = wholeOf(recs);
  const K = 3 * 25 + 1;   // the assistant record of turn 25: ONE line, TWO cards — its tool call (a card with NO uuid: minted by its call's id) ABOVE its text
  const cardsK = W.cards.filter((m) => W.born.get(m.id) === K);
  const withId = cardsK.findIndex((c, i) => i > 0 && HAT.anchorable(c.uuid));   // the page's top is the record's card that carries the id: a card of it lies above
  const windowTop = withId > 0 ? W.cards.slice(W.cards.indexOf(cardsK[withId])) : [];
  const anchor = (windowTop.find((c) => HAT.anchorable(c.uuid)) || {}).uuid || null, Q = { backendSessionId: S0, mark: '1' };   // as this page asks: it reads the mark of the file
  const first = await ask({ ...Q, before: anchor, count: '2000' });
  const wantFirst = W.cards.filter((m) => { const k = W.born.get(m.id); return Number.isInteger(k) && k <= K; }).map((m) => m.id);
  const got = (first.messages || []).map((m) => m.id);
  ok(cardsK.length === 2 && withId === 1 && !cardsK[0].uuid && anchor === recs[K].uuid && first.cards === 'range' && first.fromLine === 0 && first.toLine === K + 1 && !!first.file && J(got) === J(wantFirst) && got.includes(cardsK[0].id),
    `a page whose file moved names its topmost card (the record of line ${K}: its tool call — a record-made card with NO uuid — lies above it, its text is the card) — the hub finds the record's line in the file as it is now and answers lines ${first.fromLine}–${first.toLine}: ${got.length} cards, ids and order equal to the whole conversion's, the split record's first card among them, with the file's mark`, J({ anchor, k: cardsK.map((c) => [c.id, c.uuid]), got: got.slice(-4), want: wantFirst.slice(-4), first: { ...first, messages: undefined } }));
  const small = await ask({ ...Q, before: anchor, count: '30' });
  const next = await ask({ ...Q, endLine: String(small.fromLine), count: '30', file: small.file });
  const both = [...(next.messages || []), ...(small.messages || [])].map((m) => m.id);
  const wantBoth = W.cards.filter((m) => { const k = W.born.get(m.id); return Number.isInteger(k) && k >= next.fromLine && k <= K; }).map((m) => m.id);
  ok(small.toLine === K + 1 && small.fromLine > 0 && next.toLine === small.fromLine && both.length > 0 && J(both) === J(wantBoth) && new Set(both).size === both.length,
    `the next older page goes BY LINE, ending where the first began (${next.toLine}): the two pages, ${both.length} cards, are the whole conversion's from line ${next.fromLine} on, each once`, J({ small: [small.fromLine, small.toLine], next: [next.fromLine, next.toLine, next.refused, next.gap] }));
  const EXCL = mount(MC.load(RT_REL, anchored(RT_SRC, '      endLine = at.line + 1; missing', '      endLine = at.line; missing', 'before-exclusive'), 'before-exclusive'));
  const redIds = ((await EXCL({ ...Q, before: anchor, count: '2000' })).messages || []).map((m) => m.id);
  ok(!redIds.includes(cardsK[0].id) && redIds.length === wantFirst.length - 2,
    `RED CONTROL (a copy that EXCLUDES the record's line): the split record's first card — above the page's top, not held — is missing at the seam (${redIds.length} of ${wantFirst.length} cards)`);
  // …AND WHERE NO STAMP SAYS WHERE THE ASKING LIST BEGINS (its session ended and the window stayed; its file moved): the file's own loaded part is another load's, for a small file its first line
  const CLAMP = mount(MC.load(RT_REL, anchored(RT_SRC, "    const ceil = req.query.whole || gap.ceiling !== 'stamp' ? gap.totalLines : gap.tailStartLine;\n", '    const ceil = req.query.whole ? gap.totalLines : gap.tailStartLine;   // RED\n', 'clamped'), 'clamped'));
  const redPage = await CLAMP({ ...Q, endLine: String(small.fromLine), count: '30', file: small.file }), redBefore = await CLAMP({ ...Q, before: anchor, count: '30' });
  ok((next.messages || []).length > 0 && redPage.status === 200 && (redPage.messages || [0]).length === 0 && (redBefore.messages || [0]).length === 0,
    `the line such a page asks for is its own word: ${next.messages.length} cards come; RED CONTROL (clamped at the start another load of the file would have, line 0): ${(redPage.messages || []).length} cards by line, ${(redBefore.messages || []).length} before the record, and no word of it`, J({ redPage, redBefore }));

  console.log('§4 SAID BY NAME');
  const unknown = await ask({ ...Q, before: uid() });
  const ph = await ask({ ...Q, before: '5e7a0000-0000-4000-8000-000000000001' });
  const { sid: S2 } = conv([...recs.slice(0, 30), recs[10], ...recs.slice(30)]);   // the record of line 10 written again (a rewritten file), and nothing says which place is the asking list's
  const twice = await svcFor().lineOfRecord({ ...REF, sessionId: S2 }, SS.transcriptPathOf(S2, CWD), recs[10].uuid);
  const known = await ask({ ...Q, before: [uid(), anchor].join() });
  ok(unknown.anchor === 'unplaced' && unknown.cause === 'none' && !!unknown.file && ph.anchor === 'unplaced' && ph.cause === 'none' && twice.line === 30 && !unknown.messages && !ph.messages && known.toLine === first.toLine && known.missing === 1 && first.missing === undefined,
    `an id the hub cannot place is said by name, never a guessed line: one no line holds («${unknown.cause}»), a live card's placeholder («${ph.cause}»); one found on two lines alone: its last place (line ${twice.line}); one no line holds, and the next that one does: that one's (up to line ${known.toLine}, and that ${known.missing} is missing)`, J({ unknown, ph, twice }));
  // 主开发 r9361, THE LAW: the id lookup's own failure (a short read after a rewrite, the file gone) ends in a NAMED refusal
  const foldsNow = CX.transcriptFoldsAsync, TS = read('src/transcript-service.js');
  CX.transcriptFoldsAsync = async () => { throw Object.assign(new Error('a short read'), { code: 'SHORT' }); };
  const law = await ask({ ...Q, before: anchor });
  const NOWRAP = MC.load('src/transcript-service.js', anchored(TS, "    catch (e) { if (e && e.code === 'transcript_reader_restarting') throw e; throw readRefusal(e); }\n  }\n\n  /** `talk` (row B-5418)", '    catch (e) { throw e; }\n  }\n\n  /** `talk` (row B-5418)', 'e7-nowrap'), 'e7-nowrap');
  const rawGot = await svcFor(NOWRAP).lineOfRecord(REF, fp, anchor).then(() => 'answered', (e) => e && e.code), lawGot = await svcFor().lineOfRecord(REF, fp, anchor).then(() => 'answered', (e) => e && e.code);
  CX.transcriptFoldsAsync = async () => { throw Object.assign(new Error('pool'), { code: 'transcript_reader_restarting' }); };
  const poolGot = await ask({ ...Q, before: anchor });
  CX.transcriptFoldsAsync = foldsNow;
  ok(law.status === 503 && law.code === 'transcript-unreadable' && lawGot === 'transcript-unreadable' && poolGot.status === 503 && poolGot.code === 'transcript_reader_restarting' && rawGot === 'SHORT',
    `the id lookup's own failure ends in a NAMED refusal (${law.status} «${law.code}», never a request left unanswered); the pool's own refusal stays the reader's («${poolGot.code}»); RED CONTROL (a copy without the wrap): the raw code «${rawGot}» reaches the route`, J({ law, poolGot }));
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
    ok(/if \(fileQ && gap\.file && fileQ !== gap\.file\) \{ paged\('moved'\); return res\.json\(\{ refused: 'file-moved', file: gap\.file, tailStartLine: gap\.tailStartLine, totalLines: gap\.totalLines \}\); \}/.test(RTm)
       && /mark: \(req\.query\.mark === '1' && !ref\.host && namesRecords\(ref\.backend\)\) \|\| !!fileQ \|\| pageAsk \}\);/.test(RTm) && /\.\.\.\(gap\.file \? \{ file: gap\.file \} : \{\}\), \.\.\.\(gap\.ceiling/.test(RTm),
      'the route: a line ask that carries another file\'s mark is refused BY NAME before any read (`file-moved`, with the present mark and start); every answer names it to a page that says it reads it (below); the page\'s scenes and reds are test-history-at-chrome\'s (K, T, D and its table)');
    ok(/    if \(pageAsk && fileQ && gap && gap\.file && fileQ !== gap\.file\) return res\.json\(\{ refused: 'file-moved', file: gap\.file \}\);\n    if \(pageAsk\) \{/.test(RTm),
      'the route (主开发 r10702 (c)): the search bar\'s page ask that carries another file\'s mark is refused BY NAME before its search runs (`file-moved`, with the present mark); the route\'s legs and the bar\'s restart are test-history-search\'s ⑧b and ㉕');
  }
  console.log('§4c WHO IS TOLD THE MARK, AND A WINDOW THAT OUTLIVES ITS SESSION (主开发 r17789)');
  {
    // «A page of before the update must go on as it does»: the mark is for a page that says it reads it (`mark=1`), and only of an agent whose cards name their record: refused for its file, the page goes on by one
    const CXID = '01a2b460-0000-7000-8000-000000000001', dir = path.join(HOME, '.codex', 'sessions', '2026', '12', '26'), row = (type, payload) => JSON.stringify({ timestamp: ts(), type, payload });
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `rollout-2026-12-26T00-00-00-${CXID}.jsonl`), [row('session_meta', { id: CXID, cwd: '/srv/stand-in', cli_version: '0.153.4' }), ...Array.from({ length: 20 }, (_, i) => row('response_item', { type: 'message', role: i % 2 ? 'assistant' : 'user', content: [{ type: i % 2 ? 'output_text' : 'input_text', text: `line ${i}` }] }))].join('\n') + '\n');
    const LINE = { endLine: '15', count: '10' }, CXQ = { backend: 'codex', backendSessionId: CXID, cwd: '/srv/stand-in', ...LINE }, said = (r) => `${(r.messages || []).length ? 'cards' : r.gap === null ? 'no gap' : r.refused || r.code || 'none'}, ${typeof r.file === 'string' ? 'the mark' : 'no mark'}`;
    const told = async (a) => ({ asks: said(await a({ backendSessionId: S0, mark: '1', ...LINE })), old: said(await a({ backendSessionId: S0, ...LINE })), codex: said(await a({ ...CXQ, mark: '1' })) });
    const now = await told(ask), any = await told(mount(MC.load(RT_REL, anchored(RT_SRC, "mark: (req.query.mark === '1' && !ref.host", 'mark: (!ref.host', 'told-to-all'), 'told-to-all'))), every = await told(mount(MC.load(RT_REL, anchored(RT_SRC, '&& !ref.host && namesRecords(ref.backend))', '&& !ref.host)', 'told-of-all'), 'told-of-all')));
    ok(J(now) === J({ asks: 'cards, the mark', old: 'cards, no mark', codex: 'cards, no mark' }), 'the mark is told to a page that asks for it, of a Claude conversation; a page of before it, and a Codex conversation\'s, get their cards and no mark', now);
    ok(any.old === 'cards, the mark' && every.codex === 'cards, the mark', 'REDS: told to every page (one that cannot go on by a record would be refused); told of every agent', { any, every });
    // …AND WHOSE PAGES IT GETS (主开发 r18081): one of before the update names no page it joins (`meets`), so the walk's pages and the hub's would stand mixed on it: it is answered with the hub's own, as at its release, with
    // no question to the walk. A file of its own each, so that no walk is home yet
    const whose = async (a, more) => { const r = await a({ backendSessionId: conv(recs).sid, ...more, ...LINE }); return `${(r.messages || []).length ? 'cards' : 'none'}, ${r.cards || 'no word of the walk'}, ${r.reads.filter((x) => x === 'convert range').length} of it asked`; };
    const mixed = mount(MC.load(RT_REL, anchored(RT_SRC, "told: req.query.mark === '1', ceilLine:", 'told: true, ceilLine:', 'told-or-not'), 'told-or-not')), by = [await whose(ask, { mark: '1' }), await whose(ask, {}), await whose(mixed, {})];
    ok(by[0] === 'cards, range, 1 of it asked' && by[1] === 'cards, no word of the walk, 0 of it asked' && by[2] === by[0], `a page that reads the mark gets the pages of the walk (${by[0]}); one of the release before the hub's own (${by[1]}); RED (the walk's to every page): ${by[2]}`, by);
    const { sid: GONE } = conv(recs), over = await ask({ backendSessionId: GONE, sid: 'ended', ...LINE }), silent = await mount(MC.load(RT_REL, anchored(RT_SRC, " || req.query.endLine !== undefined || (seam", ' || (seam', 'ended-silent'), 'ended-silent'))({ backendSessionId: GONE, sid: 'ended', ...LINE });
    ok(said(over).startsWith('cards') && said(silent).startsWith('no gap'), `a window whose session ended asks for the lines above its own: they come, however small the file (${said(over)}); RED (its facts only where the file is large): ${said(silent)}, which that page can only read as a page that failed`, { over: said(over), silent: said(silent) });
  }
} finally { CX.transcriptFoldsAsync = realFolds; CX.transcriptConvertAsync = realConvert; }
console.log('§5 THE WIRING');
{
  const RT = read('src/routes/sessions.js'), WS = read('src/ws-handler.js'), WJ = read('src/lib/ws.js'), CV = read('src/lib/chat-view.js'), SK = read('src/lib/chat-view-seek.js'), CS = read('src/lib/chat-search.js');
  // 主开发 r17789: «A page of before the update must go on as it does.» Such a page, its road by record id once open, asks with `at=1`: it is told, by the name that page knows, that the road is over
  const old = await ask({ backendSessionId: SID, at: '1', before: uid(), count: '30' }), oldLine = await ask({ backendSessionId: SID, at: '1', endLine: '40' }), oldInfo = await ask({ backendSessionId: SID, at: '1', info: '1' });
  ok([old, oldLine, oldInfo].every((r) => r.refused === 'history-at-off' && r.why === 'one-road' && r.status === 200 && r.reads.length === 0),
    `a page of 2.369.459 and before that asks by the road that is gone (\`at=1\`): each ask refused by the name it knows («${old.refused}», ${old.why}), before any read (${[old, oldLine, oldInfo].map((r) => r.reads.length).join(' / ')}); it goes on by the hub's list`, J([old, oldLine, oldInfo]));
  const AT = /[?&]at=1|historyAt\b|_historyAtOn|_atGoBack|rangeCardsOn|history\.rangeCards/;
  ok(!AT.test(CV + SK + CS) && !AT.test(WS) && !AT.test(RT) && WJ.includes("const ATTACH_CAPS = ['op-seq', 'letters', 'history-on-show', 'history-let-go', 'history-at', 'history-floor', 'history-floor-rewind', 'history-list-name'];")
    && SK.includes('        before = this._olderByRecord();\n        if (!before) markerEl._gapCursor = tailStartLine;\n') && /`&before=\$\{encodeURIComponent\(before\)\}`/.test(SK),
    'no attach answer names a road, no ask of the page carries `at=1` and no one reads a setting; the page still says both words of its caps, and names a record only where no line of the file that stands is known to be the one its list begins at');
}

console.log('§5b EVERY ASK CARRIES ITS OWN RECORD (主开发 r10016 (a); every ask counted, r10696; the three files, r10702 (c))');
{
  // the check moves into the act: EVERY ask of the history route in the page's THREE files (主开发 r10702 (c)) is counted, however its reply
  // is read (awaited, through a then, or not at all). The view's asks (src/lib/chat-view-seek.js, src/lib/chat-view.js) go through
  // `this._gapFetch`, each led by its `this._askRecord(` (taken as the ask is sent: the file it carries, the counts of redraws, jumps and
  // forgets) and judged against that record alone — no mark of the view read after the wait. The search bar's page ask
  // (src/lib/chat-search.js, its own class: no view record) carries its own: the mark of the file its lines belong to (BAR_MARK, the
  // view's, refused by name at the hub when that file moved) and its search's token. ONE ask stands outside, BY NAME (主开发 r10696): the
  // train's E4 walk ask, its line pinned as WALK — `walk=1` starts the hub's walk of the conversation's pass (a walk in flight is joined)
  // and no history answers it, so no reply of it is read or judged; that line in any other form counts as an ask. No ask goes around the
  // census: every route string of the three files is one of these asks (ROUTE), every other mention of `this._gapFetch` is named (the
  // walk's own guard, WALK_GUARD), and the raw ask, `fetch(url`, stands in the view's two files once, inside `_gapFetch` itself. The scenes and the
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
  const onces = count(SKs, /\bfetch\(url\b/g) + count(CVs, /\bfetch\(url\b/g), oncesInBody = count(fetchBody, /\bfetch\(url\b/g);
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
  const firstReds = [SKs.replace("      const rec = this._askRecord('info');   // its own", '      const rec = null;   // its own'), SKs.replace('gap = this._askStill(rec) && r.ok', 'gap = r.ok'), SKs.replace('      return gap === null || (gap?.tailStartLine === 0', '      this._gapInfo = gap;\n      return gap === null || (gap?.tailStartLine === 0')];
  ok(c.calls === 9 && c.walks === 1 && c.guards === 1 && c.asks === 8 && c.recs === c.asks && c.unnamed === 0 && onces === 1 && oncesInBody === 1
      && c.viewRoutes === c.calls && c.bar === 1 && c.barMarked === c.bar && c.routes === c.viewRoutes + c.bar && c.rawInView === 0 && !around(c)
      && recsCut === c.asks - 1 && thenAsk.asks === c.asks + 1 && thenAsk.recs === c.recs && thenAsk.awaited === c.awaited
      && walkAwaited.walks === 0 && walkAwaited.asks === c.asks + 1 && alias.unnamed === 1 && unmarked.barMarked === 0 && around(raw)
      && /_atJudge\(rec, data, opts\) \{\n\s*if \(!this\._askStill\(rec, opts\)\) return 'stale';/.test(SKs) && !/const held = this\._atHeldFile\(markerEl\);/.test(SKs)
      && CSs.includes("        if (data && data.refused === 'file-moved') {\n") && CSs.includes("const mark = (typeof this._fileMark === 'function' && this._fileMark()) || null;")
      && fromFirst(SKs) && firstReds.every((x) => x !== SKs && !fromFirst(x)),
    `every ask of the three files is counted and carries its own record (${c.routes} asks of the route: ${c.calls} view calls, the walk ask outside by name, ${c.asks} with ${c.recs} records; the bar's ${c.bar}, ${c.barMarked} carrying the file's mark; ${c.unnamed} other mentions unnamed; the raw ask ${oncesInBody} of ${onces} inside _gapFetch) and each reply is judged against it alone; REDS: one record taken out — ${recsCut} for ${c.asks}; one more ask read through a then — ${thenAsk.asks} asks for ${thenAsk.recs} records (the awaited-only count read ${thenAsk.awaited}, as before it); the walk ask awaited — ${walkAwaited.asks} asks; the ask taken by an alias — ${alias.unnamed} unnamed; the bar's ask without its mark — ${unmarked.barMarked} of ${unmarked.bar} marked; a raw ask beside the view's door — ${raw.routes} route strings for ${raw.viewRoutes + raw.bar} asks; the start asked by a press on a For-you item is judged by its own record and kept nowhere (its three reds: ${firstReds.map(fromFirst).join(' ')})`);
}

console.log('§6 E8 CUT (i) (主开发 r14499): THE TRIMMED COUNT IN EVERY POSITION; THE FORK\'S PLACE ABSENT BY NAME');
{
  // a real claude manager over 40 turns, and its twin cut at a turn edge by THE STEP (src/server/history-floor.js cutHead; its caller
  // in the product is the trim, src/server/history-trim.js): every position the twin says is the one the whole says — total, the offset of a page, a turn row's start, a search hit, a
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
  const OLDF = MC.load('src/transcript-service.js', anchored(TSs8, "      if (idx < 0) return { messages: [], total: mm.total, absent: 'until-uuid', ...saidOf(v) };\n      return { messages: mm.messages.slice(Math.max(0, idx + 1 - 50), idx + 1), total: (typeof mm.posOf === 'function' ? mm.posOf(idx) : idx) + 1, ...named(r0, v), ...saidOf(v) };\n",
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

pool.close();
report();
