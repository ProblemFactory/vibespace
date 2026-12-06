#!/usr/bin/env node
// test-history-search.mjs — E5 unit 1 (lane bl-chat-c; 主开发 r9257 / r9267, the ten lines §2 / §4 / §6): THE INERT SEARCH OP AND ITS
// PARITY LEGS. The op (src/transcript-search.js, run by src/adapters/codex.js transcriptSearch in the transcript pool's lane 'search';
// the hub's ask transcriptSearchAsync) walks a transcript's line index newest first and judges each candidate on the CARD TEXT its
// cards carry, through the window's own extractor (src/card-search-text.js). Real transcript files are planted at run time in this run's
// scratch folder (made-up content; the ids keep the minted shapes); the red copies go through scripts/mutant-copy.mjs, anchored.
//   ① PARITY — a claude conversation and a codex one converted WHOLE and searched by the window's own search (mw.search) against the
//      op over the same file: the same hit ids, newest first — RED: today's searchJsonlFull (the oldest first, raw-record text)
//   ② ESCAPED WORDS — a quote and a backslash in a tool's output (claude) and inside a tool's input (codex): found on both roads —
//      RED: a copy whose pre-filter reads the raw spelling only
//   ③ NEWEST FIRST, PAGED — 600 planted hits: pages of 50 from the newest back to the oldest, `more` false at the end — RED: the
//      oldest 500 (searchJsonlFull)
//   ④ NOT READ IS NEVER «NO MATCH» — a line past the line bound (handed small, as test-range-identity §20 does) named in `notSearched`
//      with its span, the lines around it searched — REDS: a copy that reads it; a copy that skips it unsaid
//   ⑤ SUPERSEDE — two asks of one conversation: the older answers { superseded } at once and sends no further step, the newer its page
//      — RED: a copy of the hub's ask that queues the newer behind the older
//   ⑥ THE LANES — the real transcript pool: a search while the walk's convert lane is held answers within its bound, and a walk while
//      the search lane is held answers at once — RED: a pool that sends the search op to the convert lane
//   ⑦ THE BOUNDS and THE JOURNAL — the numbers in the code and as the asks met them (bytes read, hits, what is held); no query in any
//      line the op wrote (the journal captured, the op's own line seen in it) — RED: a copy whose line names the query
// COMMIT 2 (主开发 r9267: the route's page ask, the page's one search, the landing):
//   ⑧ THE ROUTE — /api/session-history-gap `search=<q>&page=1` over a planted file of 34 MiB or less and one past it, each with its live
//      conversation's list: the same page shape, newest first; the hits the hub holds carry their index — REDS: the release's `{gap:null}`
//      for the small file (a copy of the route without the page ask), today's file road oldest first for the big one; the walk reads
//      each byte of the big file ONCE over its steps — REDS: a step's bytes judged mid-window, a window begun mid-line (both read twice)
//   ⑨ NO ECHO — the answer (previews aside) and the journal while the route answered carry no query — RED: a copy that echoes it
//   ⑩ WHO MAY ASK — the page ask's path is classed as today (src/door.js: a PAGE, the owner's cookie decides; an agent's or a job's
//      bearer meets the cookie gate, an open instance passes every same-origin ask) and the route reads no credential of its own —
//      RED: a copy of the door class that names the history route a door
//   ⑪ HUB-ONLY CARDS — two peer cards of the live list (no transcript record) found by the same extractor and placed by their anchor
//      line, each beside the card it follows — RED: a copy of the service that searches the file only
//   ⑫ A PAIRED MACHINE — its agent's whole-file scan (oldRoad 'file': past its 500 named) or its card list (oldRoad 'list'), `oldWay`
//      true, no new device op; the page's words for each (by text, zh and ja rows)
//   ⑬ THE PAGE — the real ChatSearch (esbuild, its DOM-side imports stubbed) over a stand-in fetch: the pages asked newest back with
//      `before`, the count «N found for «words» — searching older…», a span not read said, a card of two asks kept once, a newer
//      search dropping the older's answer, the hub's `superseded` said — REDS: the release's file / index split (the tail's list),
//      «No results» for a part not read
//   ⑭ THE LANDING — a drawn card by its id; past the window the jump read by the hit's line, then the card whose id equals the hit's
//      (chat-view-seek jumpToFileMatch, real) — RED: the release's time-nearest landing
// COMMIT 3 (主开发 r9267 (4), and its last line: the heavy suite with pictures):
//   ⑮ THE MAP's «NOT KNOWN» — the real ChatMinimap (esbuild, its leaf imports stubbed) over a DOM stand-in: the fold's unjudged lines in
//      runs, ONE «not known» mark each run on today's time axis between the judged turns around it (by line), never a person's mark, no
//      turn moved; its title's words; the outline's row at the same place, the lines not known counted apart; a fold that judged no turn
//      draws its lines too; the page (chat-view _initGapMinimap, real) hands the answer's `unjudged` to the map — REDS: the release's
//      renderFullExtent (no mark, no row), the release's page (the field dropped, a turnless answer returned)
//   ⑯ THE HEAVY SUITE's PLANT (r7403: scripts/test-history-search-chrome.mjs's setup, judged without a browser) — the planted conversation
//      (scripts/lib/history-search-plant.mjs) past the 34 MiB gate, each word's oldest card in the part not resident, the real op finding
//      each word's planted cards newest first, more than 4 MiB in the 300 lines before the deep hit (E4's jump read keeps a 4 MiB page)
import './scratch.mjs';   // FIRST (B-ba47): a temp home of its own before any of its code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { plantHistorySearch, PLANT_WORDS } from './lib/history-search-plant.mjs';   // ⑯: the heavy suite's plant, ONE maker (r7403)

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { ok, counts } = checker();
const HOME = scratch('history-search');
fs.mkdirSync(HOME, { recursive: true });
process.env.HOME = HOME;   // before the tree's modules load
const MUT = mutantCopies('history-search', REPO);
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const J = (x) => JSON.stringify(x);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SECT = [];   // each section's start: the end prints every section's time in ONE kept NOTE line (the kit keeps a green suite's NOTE lines)

const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));
const HP = require(path.join(REPO, 'src/history-pass.js'));
const CT = require(path.join(REPO, 'src/card-search-text.js'));
const FOLDS = require(path.join(REPO, 'src/transcript-folds.js'));
const { readExactSync } = require(path.join(REPO, 'src/read-exact.js'));
const TS_REL = 'src/transcript-search.js', TS_SRC = read(TS_REL), TS = require(path.join(REPO, TS_REL));
const CX_REL = 'src/adapters/codex.js', CX_SRC = read(CX_REL), CX = require(path.join(REPO, CX_REL));
const TW = require(path.join(REPO, 'src/transcript-worker.js'));

// ── THE JOURNAL: every line written while an op runs (this process's own and its workers', forwarded) ──
const JOURNAL = [];
let capDepth = 0;
const realOut = process.stdout.write, realErr = process.stderr.write;
function capOn(into) {
  if (capDepth++ > 0) return;
  process.stdout.write = function (c, ...a) { into.push(String(c)); return realOut.call(process.stdout, c, ...a); };
  process.stderr.write = function (c, ...a) { into.push(String(c)); return realErr.call(process.stderr, c, ...a); };
}
function capOff() { if (--capDepth === 0) { process.stdout.write = realOut; process.stderr.write = realErr; } }
async function journaled(fn, into = JOURNAL) { capOn(into); try { return await fn(); } finally { await sleep(15); capOff(); } }

// ── the stand-in conversations (made up; a uuid's body hex, never a placeholder's run of zeros) ──
const PREFIX = 'e5e50000-0000-4000-8000-0000000b0001';   // the hub session id both roads mint with
const SID = 'e5e50000-0000-4000-8000-0000000a0001';      // a claude conversation (its threadId)
const XID = 'e5e50000-0000-4000-8000-0000000a0002';      // a codex thread
const T0 = Date.UTC(2026, 11, 5, 9);
const iso = (k) => new Date(T0 + k * 1000).toISOString();
const U = (n) => `e5e50000-0000-4000-8000-${(0x200000 + n).toString(16).padStart(12, '0')}`;
const text = (t) => ({ type: 'text', text: t });
const think = (t) => ({ type: 'thinking', thinking: t, signature: 'c2lnbmF0dXJl' });
const call = (id, cmd) => ({ type: 'tool_use', id, name: 'Bash', input: { command: cmd } });
function maker() {
  const recs = [];
  let n = 0, prev = null;
  const put = (o) => { recs.push(o); prev = o.uuid; return recs.length - 1; };
  const base = () => ({ parentUuid: prev, isSidechain: false, uuid: U(++n), timestamp: iso(n), sessionId: SID });
  return {
    recs,
    person: (t) => put({ ...base(), type: 'user', promptSource: 'sdk', message: { role: 'user', content: t } }),
    said: (mid, block) => put({ ...base(), type: 'assistant', message: { id: mid, type: 'message', role: 'assistant', model: 'claude-sonnet-4-5', content: [block] } }),
    result: (toolId, t) => put({ ...base(), type: 'user', message: { role: 'user', content: [{ tool_use_id: toolId, type: 'tool_result', content: t }] } }),
  };
}
function codexMaker() {
  const recs = [];
  let n = 0;
  const at = () => iso(++n);
  const put = (o) => { recs.push(o); return recs.length - 1; };
  put({ timestamp: iso(0), type: 'session_meta', payload: { id: XID, timestamp: iso(0), cwd: '/srv/stand-in', originator: 'codex_cli_rs', cli_version: '0.153.0' } });
  put({ timestamp: iso(0), type: 'turn_context', payload: { turn_id: 't1', cwd: '/srv/stand-in', approval_policy: 'never', model: 'gpt-5-codex', effort: 'high', summary: 'auto' } });
  return {
    recs,
    person: (t) => { const ts = at(); put({ timestamp: ts, type: 'event_msg', payload: { type: 'user_message', message: t, kind: 'plain' } }); return put({ timestamp: ts, type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: t }] } }); },
    reason: (t) => put({ timestamp: at(), type: 'response_item', payload: { type: 'reasoning', summary: [{ type: 'summary_text', text: t }], encrypted_content: 'c2lnbmF0dXJl' } }),
    call: (id, cmd) => put({ timestamp: at(), type: 'response_item', payload: { type: 'function_call', name: 'shell', arguments: JSON.stringify({ command: ['bash', '-lc', cmd] }), call_id: id } }),
    output: (id, out) => { const ts = at(); const k = put({ timestamp: ts, type: 'response_item', payload: { type: 'function_call_output', call_id: id, output: out } }); put({ timestamp: ts, type: 'event_msg', payload: { type: 'exec_command_end', call_id: id, stdout: out, exit_code: 0 } }); return k; },
    said: (t) => put({ timestamp: at(), type: 'response_item', payload: { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: t }] } }),
  };
}
const written = (name, recs) => { const fp = path.join(HOME, name), L = recs.map((r) => JSON.stringify(r)); fs.writeFileSync(fp, L.join('\n') + '\n'); return { fp, L }; };
/** THE WINDOW's OWN SEARCH over the WHOLE conversion of the records (the hub's conversion inputs: no sent rows, empty hooks hidden) */
function windowOf(recs, backend, query) {
  return HP.withInputs({ sent: [], hideEmptyHooks: true }, () => {
    const mm = createMessageManager(backend, PREFIX, { threadId: backend === 'codex' ? XID : SID });
    mm.convertHistory(recs);
    return mm.search(query).map((m) => m.id);
  });
}
const recordsOf = (L) => L.map((l, k) => HP.withLine(JSON.parse(l), k));
/** an in-process stand-in of the transcript pool: each op run as the lane's worker runs it (transcript-worker.js runOp); `hold(n)`
 *  is awaited before the n-th call (a placed wait, never a timing guess) */
function standIn(hold = null) {
  const P = { calls: [], call: async (op, payload, opts) => {
    P.calls.push({ op, query: payload && payload.q ? payload.q.query : null });
    if (hold) await hold(P.calls.length);
    if (opts && opts.signal && opts.signal.aborted) throw Object.assign(new Error('the request was closed before its turn'), { status: 499, code: 'request_gone' });
    const out = TW.runOp(op, payload);
    return (out && typeof out.then === 'function' ? await out : out).result;
  } };
  return P;
}
/** THE HUB's ASK (codex.js transcriptSearchAsync), journaled */
const ask = (CXm, fp, backend, query, opts = {}) => journaled(() => CXm.transcriptSearchAsync(fp, backend, query, { prefix: PREFIX, threadId: backend === 'codex' ? XID : SID, ...opts }));
const idsOf = (r) => (r && Array.isArray(r.hits) ? r.hits.map((h) => h.id) : []);
/** ONE ASK of a copy of the walk (its steps driven here as the hub's ask drives them) — the red copies' road */
const STAND_IN = (line, bytes) => ({ type: 'system', subtype: 'vs_record_not_read', uuid: `vsnotread-${line}-${bytes}`, line, bytes });   // the walk's own (codex.js notReadRecord: pinned in ④)
function askWith(TSm, fp, backend, query, { lineBound = CX.LINE_BOUND, ...more } = {}) {
  const ent = FOLDS.create().index(fp), fd = fs.openSync(fp, 'r');
  try {
    const b1 = Buffer.alloc(1), whole = ent.size > 0 && readExactSync(fd, b1, 0, 1, ent.size - 1) === 1 && b1[0] !== 0x0a ? ent.totalLines - 1 : ent.totalLines;
    const hits = [], notSearched = [];
    let cursor = null, bytes = 0, steps = 0;
    for (let n = 0; n < 1000; n++) {
      steps = n + 1;
      const r = TSm.searchStep({ backend, q: { query, prefix: PREFIX, threadId: backend === 'codex' ? XID : SID, cursor, bytes, found: hits.length, seen: hits.map((h) => h.id), ...more },
        ent, whole, lineBound, notRead: STAND_IN, name: path.basename(fp), read: (b, off, len, pos) => readExactSync(fd, b, off, len, pos) });
      cursor = r.cursor; bytes = r.bytes; hits.push(...r.hits); notSearched.push(...r.notSearched);
      if (r.done) break;
    }
    const walked = cursor == null ? 0 : (whole < ent.totalLines ? ent.offsets[whole] : ent.size) - (cursor < ent.totalLines ? ent.offsets[cursor] : ent.size);   // the bytes of the lines walked
    return { ids: hits.sort((x, y) => y.line - x.line).map((h) => h.id), notSearched, bytes, cursor, steps, walked };
  } finally { fs.closeSync(fd); }
}
const QUERIES = [];   // every query an op was asked here: none may reach the journal (⑦)

console.log('§① PARITY: a conversation converted WHOLE and searched by the window\'s own search, and the same file searched by the op — the same hit ids, newest first');
SECT.push(['①', Date.now()]);
CX._setTranscriptPoolForTest(standIn());
const C = maker();
C.person('where is the lantern kept?');                                   // a person's card
C.said('msg_e5c0000001', think('the lantern is in the shed, most likely')); // a thinking card
C.said('msg_e5c0000001', text('Let me look.'));
C.said('msg_e5c0000001', call('toolu_e5c0000001', 'ls shed'));
C.result('toolu_e5c0000001', 'lantern.txt rope.txt');                      // the call's card holds its RESULT's words
C.said('msg_e5c0000002', text('Found the lantern file.'));
C.person('grep for it too');
C.said('msg_e5c0000003', call('toolu_e5c0000002', 'grep lantern notes'));  // its input names it, its result does not: the card's text has no input
C.result('toolu_e5c0000002', 'no match found');
C.said('msg_e5c0000004', text('the lantern is broken'));                   // a streaming card whose words the message's next record REPLACES
C.said('msg_e5c0000004', text('the lamp works'));
C.person('and the notes?');
C.said('msg_e5c0000005', text('first lantern note'));                      // one message, three cards: m:…, its call, m:….1 (its `.n`)
C.said('msg_e5c0000005', call('toolu_e5c0000003', 'cat notes'));
C.said('msg_e5c0000005', text('second lantern note'));
C.result('toolu_e5c0000003', 'notes: none');
C.person('thanks');
C.said('msg_e5c0000006', text('You are welcome.'));
const CF = written('c1.jsonl', C.recs);
const X = codexMaker();
X.person('check the lantern config');                                     // its event twin is never a card
X.reason('planning the lantern check');
X.call('call_e5c0000001', 'ls conf'); X.output('call_e5c0000001', 'lantern.cfg');
X.said('The lantern config is there.');
X.call('call_e5c0000002', 'grep lantern conf'); X.output('call_e5c0000002', 'nothing');
X.person('thanks'); X.said('Done.');
const XF = written('x1.jsonl', X.recs);
QUERIES.push('lantern');
const wantC = windowOf(recordsOf(CF.L), 'claude', 'lantern').reverse(), wantX = windowOf(recordsOf(XF.L), 'codex', 'lantern').reverse();
const gotC = await ask(CX, CF.fp, 'claude', 'lantern'), gotX = await ask(CX, XF.fp, 'codex', 'lantern');
{
  const has = (ids, tail) => ids.some((id) => id.endsWith(tail));
  // the classes formed in the window's own answer (a parity of nothing would prove nothing)
  const formedC = wantC.length >= 5 && has(wantC, ':t:toolu_e5c0000001') && has(wantC, ':m:msg_e5c0000005.1') && has(wantC, ':m:msg_e5c0000005') && !has(wantC, ':t:toolu_e5c0000002') && !has(wantC, ':m:msg_e5c0000004');
  ok(formedC && J(idsOf(gotC)) === J(wantC) && gotC.more === false && gotC.before === null && J(gotC.covered) === J([0, CF.L.length]) && gotC.notSearched.length === 0,
    `claude: the op's ${idsOf(gotC).length} hits are the window's ${wantC.length}, the same ids, newest first — a call's card by its result's words, a message's second text card (its .1), never a call whose input alone names it, never a streaming card whose words were replaced; covered [${gotC.covered}] of ${CF.L.length} lines, more ${gotC.more}`,
    { want: wantC, got: idsOf(gotC), covered: gotC.covered, notSearched: gotC.notSearched });
  const formedX = wantX.length >= 3 && wantX.every((id) => !/:s\d+$/.test(id));   // cards of records, never a card minted outside one
  ok(formedX && J(idsOf(gotX)) === J(wantX) && gotX.more === false && gotX.notSearched.length === 0,
    `codex: the op's ${idsOf(gotX).length} hits are the window's ${wantX.length}, the same ids, newest first (a person's message and not its event twin, a reasoning card, a call's card by its output, the answer)`,
    { want: wantX, got: idsOf(gotX) });
  // RED: today's whole-file search over the same file — from line 0, the record's raw text, its key not the card's id
  const full = CX.searchJsonlFull(CF.fp, 'claude', 'lantern');
  const fullIds = full.matches.map((m) => (m.key ? `${PREFIX}:${m.key}` : `line ${m.line}`)), lines = full.matches.map((m) => m.line);
  ok(J(fullIds) !== J(wantC) && full.matches.length !== wantC.length && lines.length > 1 && lines.every((l, i) => i === 0 || l > lines[i - 1]),
    `RED (today's searchJsonlFull): ${full.matches.length} matches from the oldest line up (lines ${lines.join(', ')}) on the record's raw text — never the window's ${wantC.length} cards newest first`,
    { full: fullIds });
}

console.log('§② ESCAPED WORDS: a quote and a backslash in a tool\'s output and inside a tool\'s input, found on both roads');
SECT.push(['②', Date.now()]);
const E = maker();
E.person('print it');
E.said('msg_e5e0000001', call('toolu_e5e0000001', 'echo ok'));
E.result('toolu_e5e0000001', 'printed "ok" to C:\\out');   // the card's words: «printed "ok" to C:\out» — the line's: «printed \"ok\" to C:\\out»
E.said('msg_e5e0000002', text('Printed.'));
const EF = written('e1.jsonl', E.recs), QE = '"ok" to c:\\out';
const XE = codexMaker();
XE.person('find the tag');
XE.call('call_e5e0000001', 'grep "tag" C:\\work');          // still running: its card's text is its input's JSON — the line's, a string in a string
const XEF = written('e2.jsonl', XE.recs), QX = 'grep \\"tag\\" c:\\\\work';   // as the card's text spells it
QUERIES.push(QE, QX);
{
  const wE = windowOf(recordsOf(EF.L), 'claude', QE).reverse(), wX = windowOf(recordsOf(XEF.L), 'codex', QX).reverse();
  const gE = await ask(CX, EF.fp, 'claude', QE), gX = await ask(CX, XEF.fp, 'codex', QX);
  const RAW = MUT.load(TS_REL, anchored(TS_SRC, 'const low = text.toLowerCase(); cand = N.raw.some((x) => low.includes(x));', 'const low = text.toLowerCase(); cand = low.includes(N.q);', 'the raw spelling only'), 'raw-only');
  const rE = askWith(RAW, EF.fp, 'claude', QE), rX = askWith(RAW, XEF.fp, 'codex', QX);
  const nE = CT.needlesOf(QE), lineE = EF.L.find((l) => l.includes('printed'));
  ok(wE.length === 1 && wE[0].endsWith(':t:toolu_e5e0000001') && J(idsOf(gE)) === J(wE) && wX.length === 1 && J(idsOf(gX)) === J(wX)
     && nE.raw.length === 2 && !lineE.toLowerCase().includes(nE.raw[0]) && lineE.toLowerCase().includes(nE.raw[1]) && rE.ids.length === 0 && rX.ids.length === 0,
    `a quote and a backslash in a tool's output (claude) and inside a running call's input (codex): the window finds ${wE.length} + ${wX.length}, the op the same ids (${idsOf(gE).length} + ${idsOf(gX).length}) — the line holds the words only in their JSON spelling; RED (a copy that pre-filters on the raw spelling only): ${rE.ids.length} + ${rX.ids.length}`,
    { wE, gE: idsOf(gE), wX, gX: idsOf(gX), rE: rE.ids, rX: rX.ids });
  // the one extractor: the window's two forms are the module's (moved verbatim), and each normalizer names its own
  const card = { content: [{ type: 'tool_result', toolName: 'Bash', output: 'printed "ok"' }, { type: 'thinking', thinking: 'mulling' }] };
  ok(CT.cardSearchText(card, 'named') === CT.namedText(card) && CT.namedText(card) === 'Bash: printed "ok" mulling' && CT.windowText(card) === 'Bash printed "ok" '
     && CT.formOf(createMessageManager('claude', PREFIX)) === 'named' && CT.formOf(createMessageManager('codex', PREFIX)) === 'window',
    `ONE extractor (src/card-search-text.js): the claude manager's form «${CT.namedText(card)}», the window's «${CT.windowText(card)}» — each normalizer's search and the op read the form it names`);
}

console.log('§③ NEWEST FIRST, PAGED: 600 planted hits in pages of 50, from the newest back to the oldest');
SECT.push(['③', Date.now()]);
const P6 = maker();
for (let i = 0; i < 600; i++) { P6.person(`question ${i}`); P6.said(`msg_e5f${(0x100000 + i).toString(16)}`, text(`beacon ${i} answered`)); }
const P6F = written('p600.jsonl', P6.recs);
QUERIES.push('beacon');
const PAGES = [];
{
  const want = windowOf(recordsOf(P6F.L), 'claude', 'beacon').reverse();
  let before = null;
  for (let n = 0; n < 40; n++) { const r = await ask(CX, P6F.fp, 'claude', 'beacon', { before }); PAGES.push(r); if (!r.more) break; before = r.before; }
  const got = PAGES.flatMap(idsOf), sizes = PAGES.map((r) => r.hits.length);
  const chained = PAGES.every((r, i) => i === 0 ? r.covered[1] === P6F.L.length : r.covered[1] === PAGES[i - 1].before);
  ok(want.length === 600 && PAGES.length === 12 && sizes.every((s) => s === 50) && J(got) === J(want) && PAGES[PAGES.length - 1].more === false && PAGES[PAGES.length - 1].before === null && chained
     && PAGES[0].hits[0].id === want[0] && /beacon 599/.test(PAGES[0].hits[0].preview),
    `${PAGES.length} pages of ${[...new Set(sizes)].join('/')} hits, the first the newest («${PAGES[0] && PAGES[0].hits[0] && PAGES[0].hits[0].preview}»), each asked from the last one's \`before\`, the last \`more\` false — the 600 ids the window's, newest first`,
    { pages: PAGES.length, sizes, first: got.slice(0, 2), last: got.slice(-2) });
  const full = CX.searchJsonlFull(P6F.fp, 'claude', 'beacon'), newest = P6F.L.length - 1;
  ok(full.matches.length === 500 && full.truncated === true && full.matches[0].line < full.matches[499].line && !full.matches.some((m) => m.line === newest),
    `RED (today's searchJsonlFull): the OLDEST 500 from line 0 (lines ${full.matches[0] && full.matches[0].line}…${full.matches[499] && full.matches[499].line}), «truncated» — the newest 100 never reached`);
}

console.log('§④ NOT READ IS NEVER «NO MATCH»: a line past the line bound is named with its span, the lines around it searched');
SECT.push(['④', Date.now()]);
const B = 64 * 1024;   // the bound handed small for the leg (the product's is LINE_BOUND, 64 MiB)
const R = maker();
R.person('torch one'); R.said('msg_e5b0000001', text('torch two'));
const kBig = R.person('torch big ' + 'x'.repeat(B));            // past the bound: never read
R.said('msg_e5b0000002', text('torch three'));
R.person('torch four'); R.said('msg_e5b0000003', text('torch five'));
const RF = written('b1.jsonl', R.recs);
QUERIES.push('torch');
{
  const bigLen = Buffer.byteLength(RF.L[kBig]) + 1;
  CX._setLineBoundForTest(B);
  let g, slab;
  try {
    g = await ask(CX, RF.fp, 'claude', 'torch');
    slab = CX.readJsonlLineRange(RF.fp, 0, RF.L.length);   // the hub's own reader under the bound: the walk's stand-in in the line's place
  } finally { CX._setLineBoundForTest(null); }
  const stand = slab.find((x) => x && x.subtype === 'vs_record_not_read');
  const want = windowOf(slab, 'claude', 'torch').reverse(), wantAll = windowOf(recordsOf(RF.L), 'claude', 'torch').reverse();
  const NOREAD = MUT.load(TS_REL, anchored(TS_SRC, "    if (n > lineBound) { said(j, 'line-bound', n); k = j; continue; }   // NEVER READ: its length is the index's\n", '', 'the bound not asked'), 'reads-it');
  const UNSAID = MUT.load(TS_REL, anchored(TS_SRC, "    if (n > lineBound) { said(j, 'line-bound', n); k = j; continue; }", '    if (n > lineBound) { k = j; continue; }', 'passed over unsaid'), 'unsaid');
  const rRead = askWith(NOREAD, RF.fp, 'claude', 'torch', { lineBound: B }), rUnsaid = askWith(UNSAID, RF.fp, 'claude', 'torch', { lineBound: B });
  const named = J(g.notSearched) === J([{ from: kBig, to: kBig + 1, why: 'line-bound', bytes: bigLen }]);
  const { __line: standLine, ...standBody } = stand || {};   // the slab's record carries its line as a field of its own
  ok(!!stand && standLine === kBig && J(standBody) === J(STAND_IN(kBig, bigLen)) && wantAll.length === want.length + 1 && want.length === 5 && J(idsOf(g)) === J(want) && named,
    `a record of ${bigLen} bytes past the bound (${B}) at line ${kBig}: named not searched ${J(g.notSearched)}, the ${idsOf(g).length} cards around it found as the window draws them under the bound (the walk's stand-in in its place: ${want.length} of the whole's ${wantAll.length})`,
    { got: idsOf(g), want, notSearched: g.notSearched });
  ok(rRead.ids.length === wantAll.length && rRead.notSearched.length === 0 && rUnsaid.ids.length === want.length && rUnsaid.notSearched.length === 0,
    `RED (a copy that reads it): the line read and its card answered (${rRead.ids.length} hits, nothing named); RED (a copy that skips it unsaid): ${rUnsaid.ids.length} hits and NOTHING named — a reader of the page would take the line for «no match»`,
    { rRead, rUnsaid });
}

console.log('§⑤ SUPERSEDE: two asks of one conversation — the older answers { superseded } at once, the newer its page');
SECT.push(['⑤', Date.now()]);
QUERIES.push('question');
{
  const race = async (CXm) => {
    let release = null, released = false, settledA = null;
    const gate = new Promise((r) => { release = r; });
    const pool = standIn(async (n) => { if (n === 1) await gate; });   // the older ask's first step held in flight
    CXm._setTranscriptPoolForTest(pool);
    try {
      const pA = ask(CXm, P6F.fp, 'claude', 'question').then((r) => { settledA = { r, released }; return r; });
      for (let i = 0; i < 200 && pool.calls.length < 1; i++) await sleep(2);
      const pB = ask(CXm, P6F.fp, 'claude', 'beacon');
      for (let i = 0; i < 100 && !settledA; i++) await sleep(2);
      const early = settledA;
      released = true; release();
      const [rA, rB] = await Promise.all([pA, pB]);
      return { early, rA, rB, aSteps: pool.calls.filter((c) => c.query === 'question').length, bSteps: pool.calls.filter((c) => c.query === 'beacon').length };
    } finally { CXm._setTranscriptPoolForTest(standIn()); }
  };
  const g = await race(CX);
  let Q = anchored(CX_SRC, '  if (older) older.supersede();\n', '  if (older) await older.settled;\n', 'the newer waits for the older');
  Q = anchored(Q, '  const me = { supersede: () => { ac.abort(); drop({ superseded: true }); } };\n', '  let settle = null; const me = { supersede: () => { ac.abort(); drop({ superseded: true }); }, settled: new Promise((r) => { settle = r; }) };\n', 'the older says when it is done');
  Q = anchored(Q, '  finally { if (SEARCH_ASKS.get(key) === me) SEARCH_ASKS.delete(key);', '  finally { settle(); if (SEARCH_ASKS.get(key) === me) SEARCH_ASKS.delete(key);', 'settled at its end');
  const r = await race(MUT.load(CX_REL, Q, 'queues'));
  ok(!!g.early && g.early.released === false && g.early.r.superseded === true && J(Object.keys(g.rA)) === J(['superseded']) && g.aSteps === 1 && g.rB.hits.length === 50 && g.rB.more === true,
    `the older ask answers { superseded } while its step is still held (before its release), sends no step after it (${g.aSteps} step), the newer answers its page (${g.rB.hits.length} hits) — dropped, never queued`,
    { early: g.early && { released: g.early.released, r: g.early.r }, aSteps: g.aSteps, bHits: g.rB.hits.length });
  ok(!r.early && !r.rA.superseded && r.rA.hits.length > 0 && r.rB.hits.length === 50,
    `RED (a copy that queues the newer behind the older): the older is not dropped — it answers its own page (${r.rA.hits.length} hits) once released, the newer only after it`,
    { early: r.early, aHits: r.rA.hits && r.rA.hits.length });
}

console.log('§⑥ THE LANES: the real transcript pool — the search never waits on the walk, the walk never on a search');
SECT.push(['⑥', Date.now()]);
const LANE = {};
{
  const { SafeFs } = require(path.join(REPO, 'src/safe-fs.js'));
  const hold = async (L) => {
    const sab = new SharedArrayBuffer(4), p = L.call('__hold', { sab, ms: 8000 }).catch(() => null);
    for (let i = 0; i < 400 && !L.stats().inflight; i++) await sleep(5);
    return () => { Atomics.store(new Int32Array(sab), 0, 1); Atomics.notify(new Int32Array(sab), 0); return p; };
  };
  const timed = async (fn) => { const t = performance.now(); const r = await fn(); return { r, ms: Math.round(performance.now() - t) }; };
  const walk = () => CX.transcriptConvertAsync(CF.fp, 'claude', { prefix: PREFIX, threadId: SID, kind: 'status' });
  const search = (ms) => ask(CX, CF.fp, 'claude', 'lantern', { ms });
  const ASK_MS = 500, LATE_MS = 500;
  CX._setTranscriptPoolForTest(null);   // the reader builds its own pool (its laneFor, its lanes)
  const P = CX.transcriptPool();
  const laneFor = P._laneFor;
  try {
    await walk(); await search(5000);   // each lane's worker started, its modules loaded
    let free = await hold(P.lane('convert'));
    LANE.gSearch = await timed(() => search(ASK_MS));
    await free();
    free = await hold(P.lane('search'));
    // BY ORDER, never by a clock bound (test-ci-gate-scripts' wall-clock ratchet): the walk answers WHILE the search lane is still held —
    // the hold is let go only by the timer below, so an answer after it means the walk waited on the search
    let freedG = false; const lateG = setTimeout(() => { freedG = true; free(); }, LATE_MS);
    LANE.gWalk = await timed(walk); LANE.gWalk.whileHeld = !freedG;
    clearTimeout(lateG); await free();
  } finally { try { P.close(); } catch { } }
  const RP = new SafeFs({ workerPath: path.join(REPO, 'src/transcript-worker.js'), name: 'transcript-red', poolSize: 1, pathKeys: ['fp'], climb: false,
    laneFor: (op, p) => (op === 'search' ? 'convert' : laneFor(op, p)), laneOpts: { convert: { hungMs: 0 } }, timeouts: { default: 60000, convert: 60000, search: 30000 } });
  CX._setTranscriptPoolForTest(RP);
  try {
    await walk();
    let free = await hold(RP.lane('convert'));
    LANE.rSearch = await timed(() => search(ASK_MS));
    await free();
    free = await hold(RP.lane(RP._laneFor('search', { fp: CF.fp })));
    let freedR = false; const late = setTimeout(() => { freedR = true; free(); }, LATE_MS);
    LANE.rWalk = await timed(walk); LANE.rWalk.whileHeld = !freedR;
    clearTimeout(late); await free();
  } finally { try { RP.close(); } catch { } CX._setTranscriptPoolForTest(standIn()); }
  ok(laneFor('search', { fp: CF.fp }) === 'search' && laneFor('convert', { fp: CF.fp }) === 'convert' && LANE.gSearch.r.hits.length === wantC.length && LANE.gWalk.whileHeld === true,
    `the reader's pool sends the search op to its own lane: a search while the walk's convert lane is held answers its ${LANE.gSearch.r.hits.length} hits in ${LANE.gSearch.ms} ms (its bound ${ASK_MS} ms), a walk while the search lane is held answers in ${LANE.gWalk.ms} ms`,
    { gSearch: { ms: LANE.gSearch.ms, hits: LANE.gSearch.r.hits.length, notSearched: LANE.gSearch.r.notSearched }, gWalk: LANE.gWalk.ms });
  ok(LANE.rSearch.r.hits.length === 0 && LANE.rSearch.r.notSearched.some((s) => s.why === 'busy') && LANE.rWalk.whileHeld === false,
    `RED (the op on the convert lane): the search waits behind the held walk and finds nothing (${J(LANE.rSearch.r.notSearched)}, ${LANE.rSearch.ms} ms); the walk waits behind the «search» until it ends (${LANE.rWalk.ms} ms)`,
    { rSearch: LANE.rSearch.r, rWalk: LANE.rWalk.ms });
}

console.log('§⑦ THE BOUNDS AND THE JOURNAL: the numbers an ask keeps, and no query in any line the op wrote');
SECT.push(['⑦', Date.now()]);
{
  const MiB = 1048576, maxBytes = Math.max(...PAGES.map((r) => r.bytes)), maxHeld = Math.max(...PAGES.map((r) => r.held)), maxHits = Math.max(...PAGES.map((r) => r.hits.length));
  const small = await ask(CX, P6F.fp, 'claude', 'beacon', { maxBytes: 16384 });
  ok(TS.SEARCH_BYTES === 64 * MiB && TS.SEARCH_HITS === 50 && TS.SEARCH_HELD === 64 * MiB && TS.SEARCH_MS === 10000 && TS.SEARCH_CHUNK + TS.CTX_CHUNK + TS.PER_BYTE * TS.PAIR_BYTES < TS.SEARCH_HELD && TS.PREVIEW_MAX === 160 && TS.STEP.ms === 200
     && maxBytes <= TS.SEARCH_BYTES && maxHits <= TS.SEARCH_HITS && maxHeld > 0 && maxHeld <= TS.SEARCH_HELD && PAGES.every((r) => r.hits.every((h) => h.preview.length <= TS.PREVIEW_MAX + 2))
     && small.bytes <= 16384 && small.more === true && small.hits.length < 50 && small.notSearched.length === 0,
    `an ask's bounds: ≤ ${TS.SEARCH_BYTES} bytes read (the most here ${maxBytes}), ≤ ${TS.SEARCH_HITS} hits (the most here ${maxHits}), ≤ ${TS.SEARCH_HELD} bytes held, counted (the most here ${maxHeld}), ${TS.SEARCH_MS} ms; an ask handed 16384 bytes read ${small.bytes} and says \`more\` (${small.hits.length} hits, before ${small.before})`);
  console.log(`  NOTE bounds: an ask reads ≤ ${TS.SEARCH_BYTES} bytes (here at most ${maxBytes}), answers ≤ ${TS.SEARCH_HITS} hits, holds ≤ ${TS.SEARCH_HELD} counted (here at most ${maxHeld}), ends at ${TS.SEARCH_MS} ms`);
  const all = JOURNAL.join(''), low = all.toLowerCase();
  const leaked = QUERIES.filter((q) => low.includes(q.toLowerCase()));
  const own = /\[transcript-search\] 1 line\(s\) of b1\.jsonl not searched \(line-bound\)/.test(all);
  const redJ = [];
  const NAMES = MUT.load(TS_REL, anchored(TS_SRC, "not searched (${[...new Set(out.notSearched.map((s) => s.why))].join(', ')})`);   // never the query", "not searched (${[...new Set(out.notSearched.map((s) => s.why))].join(', ')}) for «${q.query}»`);", 'the line names the query'), 'names-query');
  await journaled(async () => askWith(NAMES, RF.fp, 'claude', 'torch', { lineBound: B }), redJ);
  const callsAndAnswers = TS.callsOf(C.recs[3]).concat(TS.answersOf(C.recs[4]));
  ok(QUERIES.length >= 5 && leaked.length === 0 && own && redJ.join('').includes('torch') && J(callsAndAnswers) === J(['toolu_e5c0000001', 'toolu_e5c0000001']),
    `the journal while the op ran (${JOURNAL.length} writes, the workers' included) holds the op's own line («[transcript-search] 1 line(s) of b1.jsonl …») and none of the ${QUERIES.length} queries; RED (a copy whose line names the query): the query in its line`,
    { leaked, own, red: redJ.join('').slice(0, 300) });
}

// ══ COMMIT 2 (主开发 r9267): THE ROUTE's PAGE ASK, THE PAGE's ONE SEARCH, THE LANDING ══
const RS_REL = 'src/routes/sessions.js', RS_SRC = read(RS_REL);
const SVC_REL = 'src/transcript-service.js', SVC_SRC = read(SVC_REL);
const SS = require(path.join(REPO, 'src/session-store.js'));
const CWD = '/srv/stand-in';
const PROJ_REL = path.join('.claude', 'projects', SS.cwdToProjectDir(CWD));
fs.mkdirSync(path.join(HOME, PROJ_REL), { recursive: true });
const CSID = 'e5e50000-0000-4000-8000-0000000a0003', CSID2 = 'e5e50000-0000-4000-8000-0000000a0004';   // two claude conversations of the hub's own
const SIDKEY = 'e5e50000-0000-4000-8000-0000000b0003', SIDKEY2 = 'e5e50000-0000-4000-8000-0000000b0004'; // their hub sessions (the page's `sid`)
const QK = 'lantern';
const keyOf = (id) => { const t = String(id == null ? '' : id), i = t.indexOf(':'); return i < 0 ? '' : t.slice(i + 1); };
/** the hub's LIVE list of a conversation: the records converted as the attach converts them (no line rides a live card) */
const liveOf = (recs, prefix) => HP.withInputs({ sent: [], hideEmptyHooks: true }, () => { const mm = createMessageManager('claude', prefix, { threadId: CSID }); mm.convertHistory(recs.map((r) => JSON.parse(JSON.stringify(r)))); return mm; });
// a conversation under the route's gate (34 MiB): its list holds two peer cards (no transcript record) — one after the shed answer, one newest
const K = maker();
K.person('where is the lantern?');
K.said('msg_e5d0000001', text('the lantern is in the shed'));
K.person('thanks');
K.said('msg_e5d0000002', text('lantern found'));
K.person('ok');
K.said('msg_e5d0000003', text('done'));
const KF = written(path.join(PROJ_REL, CSID + '.jsonl'), K.recs);
const KMM = liveOf(K.recs, SIDKEY);
const PEER2 = KMM.injectPeerCard({ fromName: 'a peer', text: 'a lantern note from a peer', kind: 'peer' });
KMM.messages.splice(KMM.messages.indexOf(PEER2), 1);
KMM.messages.splice(KMM.messages.findIndex((m) => m.id.endsWith(':m:msg_e5d0000001')) + 1, 0, PEER2);   // delivered after the shed answer
const PEER1 = KMM.injectPeerCard({ fromName: 'a peer', text: 'a peer says the lantern is lit', kind: 'peer' });   // the newest card
// a conversation PAST the gate: two old hits, 70 lines of 512 KiB, its tail (the resident the hub's live list holds)
const BG = maker();
BG.person('an old lantern question');
BG.said('msg_e5d0000101', text('an old lantern answer'));
{ const FILL = 'f'.repeat(512 * 1024); for (let i = 0; i < 70; i++) BG.person(`filler ${i} ${FILL}`); }
const kTail = BG.recs.length;
BG.person('a new lantern question');
BG.said('msg_e5d0000102', text('a new lantern answer'));
BG.person('bye');
const BGF = written(path.join(PROJ_REL, CSID2 + '.jsonl'), BG.recs);
const BMM = liveOf(BG.recs.slice(kTail), SIDKEY2);
const ACTIVE = new Map([
  [SIDKEY, { backend: 'claude', claudeSessionId: CSID, backendSessionId: CSID, host: null, cwd: CWD, _normalizer: KMM, _historyLoaded: true }],
  [SIDKEY2, { backend: 'claude', claudeSessionId: CSID2, backendSessionId: CSID2, host: null, cwd: CWD, _normalizer: BMM, _historyLoaded: true }],
]);
const ROUTE_CTX = { activeSessions: ACTIVE, webuiPids: new Set(), refreshWebuiPids: () => { }, createSessionMessages: (sh) => new SS.SessionMessages(sh, undefined, {}), BUFFERS_DIR: path.join(HOME, 'buffers'), PERMISSION_MODES: [], hosts: null, serverSetting: () => undefined };
/** the history route's handler of a copy of src/routes/sessions.js (its own router, set up on this suite's live conversations) */
const routeOf = (R) => { R.setup(ROUTE_CTX); const l = R.router.stack.find((x) => x.route && x.route.path === '/api/session-history-gap' && x.route.methods && x.route.methods.get); return l ? l.route.stack[0].handle : null; };
const fakeRes = () => { const r = { code: 200, body: undefined, writableEnded: false, on() { return r; }, set() { return r; }, status(c) { r.code = c; return r; }, json(b) { r.body = b; r.writableEnded = true; return r; }, end() { r.writableEnded = true; return r; } }; return r; };
const GET = async (handle, query) => { const res = fakeRes(); await handle({ query, socket: {}, on() { } }, res); return res; };
const askOf = (handle, sid, csid, search) => GET(handle, { backend: 'claude', backendSessionId: csid, cwd: CWD, sid, search, page: '1' });
const H8 = routeOf(require(path.join(REPO, RS_REL)));
const RJ = [];   // the journal while the route answered (⑨)
let small = null, big = null, none = null;

console.log('§⑧ THE ROUTE\'s PAGE ASK: a file of 34 MiB or less and one past it — the same page shape, newest first');
SECT.push(['⑧', Date.now()]);
{
  await journaled(async () => { small = await askOf(H8, SIDKEY, CSID, QK); big = await askOf(H8, SIDKEY2, CSID2, QK); none = await askOf(H8, SIDKEY, CSID, 'zzqx-absent'); }, RJ);
  const SHAPE = J(['before', 'covered', 'hits', 'more', 'notSearched']), shapeOf = (b) => J(Object.keys((b && typeof b === 'object') ? b : {}).sort());
  const gapS = CX.jsonlGapInfo(KF.fp), gapB = CX.jsonlGapInfo(BGF.fp), sizeB = fs.statSync(BGF.fp).size;
  const desc = (hs) => hs.every((h, i) => i === 0 || h.line <= hs[i - 1].line);
  const sh = (small.body && small.body.hits) || [], bh = (big.body && big.body.hits) || [];
  const wantS = KMM.search(QK).reverse();   // the live list's own order is the newest-first order here (each peer card after the card it follows)
  ok(gapS === null && small.code === 200 && shapeOf(small.body) === SHAPE && J(sh.map((h) => h.id)) === J(wantS.map((m) => m.id)) && J(sh.map((h) => h.index)) === J(wantS.map((m) => m.index))
     && desc(sh) && J(small.body.covered) === J([0, KF.L.length]) && small.body.more === false && small.body.before === null && small.body.notSearched.length === 0,
    `a file of ${fs.statSync(KF.fp).size} bytes (the route's gate answers {gap:null} for it): ${sh.length} hits newest first — the file's and the live list's own peer cards — each with its index in the hub's list, covered [${small.body && small.body.covered}], more false`,
    { got: sh.map((h) => [keyOf(h.id), h.line, h.index]), want: wantS.map((m) => [keyOf(m.id), m.index]) });
  const bKeys = bh.map((h) => keyOf(h.id)), held = bh.filter((h) => Number.isFinite(h.index)).length;
  ok(sizeB > CX.JSONL_TAIL_BYTES + 2 * 1048576 && gapB !== null && gapB.tailStartLine > 2 && big.code === 200 && shapeOf(big.body) === SHAPE && bh.length === 4 && desc(bh)
     && J(bKeys.slice(0, 2)) === J(['m:msg_e5d0000102', 'u:' + BG.recs[kTail].uuid]) && J(bKeys.slice(2)) === J(['m:msg_e5d0000101', 'u:' + BG.recs[0].uuid]) && held === 2 && !Number.isFinite(bh[2].index) && !Number.isFinite(bh[3].index)
     && J(big.body.covered) === J([0, BGF.L.length]) && big.body.more === false,
    `a file of ${sizeB} bytes (past the gate: its resident from line ${gapB && gapB.tailStartLine}): the same shape, ${bh.length} hits newest first — the two the hub holds with their index, the two below its resident without (they land by line)`,
    { got: bh.map((h) => [keyOf(h.id), h.line, h.index]), covered: big.body && big.body.covered });
  // THE WALK READS EACH BYTE ONCE (4ce39d053's own red: the big file's ask stopped at line 4 with 2 of its 4 hits — each step judged its
  // bytes mid-window, so the next step read the rest of that window again, about 1.8 times the file, and the ask's bytes ran out). A
  // query with no candidate (no context read), the ask's bytes 8 MiB and a step's 1 MiB (several steps), the step's clock lifted so the
  // fact is the bytes' alone: every byte read is a byte of a line walked
  const ONCE = { maxBytes: 8 * 1048576, step: { bytes: 1048576, ms: 600000 } };
  const g1 = askWith(TS, BGF.fp, 'claude', 'zzqx-absent', ONCE);
  const MIDW = MUT.load(TS_REL, anchored(TS_SRC, '    if (now() - t0 >= step.ms || (spent >= step.bytes && !inside(W, j))) break;', '    if (now() - t0 >= step.ms || spent >= step.bytes) break;', 'a step ends mid-window'), 'mid-window');
  const MIDL = MUT.load(TS_REL, anchored(TS_SRC, ': startFrom(Math.max(0, b - len), j), hi', ': Math.max(0, b - len), hi', 'a window begun mid-line'), 'mid-line');   // stale-pins: kept (the release's line: a red copy writes it)
  const r1 = askWith(MIDW, BGF.fp, 'claude', 'zzqx-absent', ONCE), r2 = askWith(MIDL, BGF.fp, 'claude', 'zzqx-absent', ONCE);
  ok(g1.steps > 1 && g1.cursor > 0 && g1.cursor < BGF.L.length && g1.bytes === g1.walked && g1.ids.length === 0 && r1.bytes > r1.walked && r2.bytes > r2.walked,
    `the walk reads each byte ONCE over its steps: ${g1.steps} steps read ${g1.bytes} bytes, the bytes of the lines walked (${g1.walked}, down to line ${g1.cursor}); RED (a step's bytes judged mid-window): ${r1.bytes} read for ${r1.walked} walked; RED (a window begun mid-line): ${r2.bytes} read for ${r2.walked} walked`);
  const REL = anchored(RS_SRC, "    const pageAsk = typeof req.query.search === 'string' && req.query.search !== '' && req.query.page === '1';\n    if (req.query.search && !pageAsk) return res.status(400).json({ error: 'search-page-required', code: 'search-page-required' });\n", "    const pageAsk = false;\n", 'the release: no page ask');
  const rSmall = await askOf(routeOf(MUT.load(RS_REL, REL, 'release-gate')), SIDKEY, CSID, QK);
  const full = CX.searchJsonlFull(BGF.fp, 'claude', QK), fl = full.matches.map((m) => m.line);
  ok(J(rSmall.body) === J({ gap: null }) && fl.length === 4 && fl.every((l, i) => i === 0 || l > fl[i - 1]),
    `RED (the release's route, no page ask): the small file answers ${J(rSmall.body)} — nothing searched; RED (today's file road, the big file): lines ${fl.join(', ')}, the oldest first`);
}

console.log('§⑨ NO ECHO: the answer and the journal carry no query');
SECT.push(['⑨', Date.now()]);
{
  const bare = (b) => J({ ...(b || {}), hits: ((b && b.hits) || []).map(({ preview, ...h }) => h) });
  const echoed = [small, big].filter((r) => bare(r.body).toLowerCase().includes(QK)).length + (J(none.body).includes('zzqx') ? 1 : 0);
  const inJournal = [QK, 'zzqx'].filter((q) => RJ.join('').toLowerCase().includes(q));
  const ECHO = anchored(RS_SRC, '      return res.json(page);   // E5: never the query (ruling (5))', '      return res.json({ ...page, query: String(req.query.search) });', 'echoes the query');
  const rEcho = await askOf(routeOf(MUT.load(RS_REL, ECHO, 'echoes')), SIDKEY, CSID, 'zzqx-absent');
  ok(echoed === 0 && inJournal.length === 0 && none.code === 200 && none.body.hits.length === 0 && none.body.notSearched.length === 0 && (small.body.hits || []).every((h) => String(h.preview).toLowerCase().includes(QK)),
    `three answers (two with hits, one with none) carry no query but in a preview's card text, and the journal while they were answered (${RJ.length} writes) none`, { echoed, inJournal });
  ok(J(rEcho.body).includes('zzqx'), 'RED (a copy that echoes the query): the answer carries it', rEcho.body);
}

console.log('§⑩ WHO MAY ASK: the page ask is classed as the route is today — nothing wider');
SECT.push(['⑩', Date.now()]);
{
  const DOOR_REL = 'src/door.js', DOOR_SRC = read(DOOR_REL), DC = require(path.join(REPO, DOOR_REL));
  const tok = (p) => [p, '_', 'e5'.repeat(16)].join('');   // a made-up credential, built at run time
  const AGENT = { authorization: 'Bearer ' + tok('vsst') }, JOB = { authorization: 'Bearer ' + tok('jbt') };
  const classOf = (D, p, headers, enabled = true) => D.doorClassOf({ method: 'GET', path: p, headers, encrypted: false }, { enabled }).kind;
  const ASK = '/api/session-history-gap';
  const h = RS_SRC.slice(RS_SRC.indexOf("  router.get('/api/session-history-gap'"), RS_SRC.indexOf("  router.get('/api/subagents'"));
  const code = h.split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '$1')).join('\n');
  const wide = MUT.load(DOOR_REL, anchored(DOOR_SRC, "  if (p.startsWith('/api/agent/')) return next();\n", "  if (p.startsWith('/api/agent/')) return next();\n  if (p === '/api/session-history-gap') return next();\n", 'the search wider'), 'wider');
  ok(classOf(DC, ASK, AGENT) === 'page' && classOf(DC, ASK, JOB) === 'page' && classOf(DC, ASK, {}) === 'page' && classOf(DC, '/api/agent/session-status', AGENT) === 'door' && classOf(DC, ASK, AGENT, false) === 'open'
     && h.length > 0 && !/req\.headers|authorization|vsst_|jbt_/i.test(code) && /const pageAsk = /.test(code),
    'the page ask\'s path is a PAGE (src/door.js — the owner\'s cookie decides, src/auth.js): an agent\'s bearer and a job\'s are no cookie (401, as on every range ask of this route today); an agent\'s own door stays /api/agent/; an instance nobody signs in to passes every same-origin ask; the route reads no credential of its own');
  ok(classOf(wide, ASK, AGENT) === 'door' && classOf(wide, ASK, JOB) === 'door', 'RED (a copy of the door class that names the history route a door): an agent\'s and a job\'s bearer pass the cookie gate — the search opened wider');
}

console.log('§⑪ HUB-ONLY CARDS: the peer cards of the live list, found by the same extractor and placed by their anchor line');
SECT.push(['⑪', Date.now()]);
{
  const svcOf = (TSm) => TSm.createTranscriptService({ activeSessions: ACTIVE, createSessionMessages: (sh) => new SS.SessionMessages(sh, undefined, {}), hosts: null });
  const kref = () => ({ backend: 'claude', sessionId: CSID, cwd: CWD, memo: {} });
  const g = await svcOf(require(path.join(REPO, SVC_REL))).searchPage(kref(), KF.fp, QK, { prefix: SIDKEY });
  const FILEONLY = MUT.load(SVC_REL, anchored(SVC_SRC, '    await joinResident(ref, page, query, { gap, first: !Number.isFinite(before) });\n', '', 'the file only'), 'file-only');
  const r = await svcOf(FILEONLY).searchPage(kref(), KF.fp, QK, { prefix: SIDKEY });
  const hs = g.hits || [], at = (id) => hs.findIndex((x) => x.id === id), line = (k) => (hs.find((x) => keyOf(x.id) === k) || {}).line;
  const p1 = hs[at(PEER1.id)], p2 = hs[at(PEER2.id)];
  ok(/^s\d+$/.test(keyOf(PEER1.id)) && p1 !== undefined && p2 !== undefined && p1.hubOnly === true && p2.hubOnly === true && at(PEER1.id) === 0 && at(PEER2.id) === at(SIDKEY + ':m:msg_e5d0000001') - 1
     && p1.line === line('m:msg_e5d0000002') && p2.line === line('m:msg_e5d0000001') && p1.index === KMM.messages.indexOf(PEER1) && p2.index === KMM.messages.indexOf(PEER2) && /lantern/.test(p2.preview),
    `two peer cards (no transcript record: ${keyOf(PEER1.id)}, ${keyOf(PEER2.id)}) found in the hub's list by the window's own extractor — the newest first, the other just newer than the shed answer it follows (its anchor line ${p2 && p2.line})`,
    hs.map((x) => [keyOf(x.id), x.line, x.index, x.hubOnly || false]));
  ok((r.hits || []).length === hs.length - 2 && !(r.hits || []).some((x) => x.hubOnly) && (r.hits || []).every((x) => !Number.isFinite(x.index)),
    `RED (a copy that searches the file only): ${(r.hits || []).length} hits, no peer card, no place in the hub's list`);
}

console.log('§⑫ A PAIRED MACHINE: today\'s device search, said as the old way');
SECT.push(['⑫', Date.now()]);
const OLD = {};
{
  const devCalls = [];
  const hostsOf = (caps, answers) => ({ deviceBounded: async () => ({ connect: async () => ({ info: { capabilities: caps } }), transcriptOp: async (m) => { devCalls.push(m); return answers[m]; } }) });
  const UK = U(77);
  const TSV = require(path.join(REPO, SVC_REL));
  const fileAns = { searchFull: { matches: [{ line: 3, ts: 1, role: 'user', preview: 'an old lantern', key: 'u:' + UK }, { line: 9, ts: 2, role: 'assistant', preview: 'lantern again' }], truncated: true } };
  const listAns = { searchIndexed: { matches: [{ index: 4, id: 'gap:u:' + UK, type: 'user', preview: 'lantern' }, { index: 9, id: 'gap:m:msg_e5d0000201', type: 'assistant', preview: 'lantern' }], total: 10 } };
  OLD.file = await TSV.createTranscriptService({ activeSessions: new Map(), createSessionMessages: () => ({}), hosts: hostsOf(['transcript-op', 'gap-snap'], fileAns) })
    .searchPage({ backend: 'claude', sessionId: CSID, cwd: CWD, host: 'paired-a', memo: {} }, '\u0000device:paired-a', QK, { gap: { totalLines: 40 } });
  OLD.list = await TSV.createTranscriptService({ activeSessions: new Map(), createSessionMessages: () => ({}), hosts: hostsOf(['transcript-op'], listAns) })
    .searchPage({ backend: 'claude', sessionId: CSID, cwd: CWD, host: 'paired-b', memo: {} }, path.join(HOME, 'a-hub-copy.jsonl'), QK, {});
  const f = OLD.file, l = OLD.list;
  ok(f.oldWay === true && f.oldRoad === 'file' && J(f.hits.map((x) => x.line)) === J([9, 3]) && f.hits[1].id === 'gap:u:' + UK && J(f.notSearched) === J([{ from: 10, to: 40, why: 'old-way-cap' }]) && f.more === false
     && l.oldWay === true && l.oldRoad === 'list' && J(l.hits.map((x) => x.index)) === J([9, 4]) && l.more === false && devCalls.every((m) => m === 'searchFull' || m === 'searchIndexed') && devCalls.length === 2,
    `a paired machine that serves the family: its agent's whole-file scan, newest first, the part past its 500 named (${J(f.notSearched)}); one that does not: its card list — both \`oldWay\`, \`more\` false, the agent asked only today's ops (${devCalls.join(', ')})`);
}

console.log('§⑬ THE PAGE: one search for every conversation, paged back newest first, what it could not read said');
SECT.push(['⑬', Date.now()]);
const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
const STUBS = {
  './i18n.js': "export const t = (s, p) => String(s).replace(/\\{(\\w+)\\}/g, (m, k) => (p && Object.prototype.hasOwnProperty.call(p, k) ? String(p[k]) : m)); export const tc = (c, s, p) => t(s, p); export const resolveLang = () => 'en'; export const deviceLocale = () => undefined;",
  './utils.js': 'export const toLayoutPx = (el, x) => x; export const zoomOf = () => 1;',
  './telemetry-client.js': 'export const metric = () => { };',
  './page-time.js': "export const clockOf = () => 'the clock';",
};
const stubPlugin = { name: 'e5-stub', setup(b) { b.onResolve({ filter: /^\.\/(i18n|utils|telemetry-client|page-time)\.js$/ }, (a) => ({ path: a.path, namespace: 'e5-stub' })); b.onLoad({ filter: /.*/, namespace: 'e5-stub' }, (a) => ({ contents: STUBS[a.path], loader: 'js' })); } };
/** the page's ChatSearch module, bundled from `contents` (the tree's, or a red copy) with its DOM-side imports stubbed */
const bundleSearch = async (contents) => {
  const r = await esbuild.build({ stdin: { contents, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'chat-search.js', loader: 'js' }, bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'silent', plugins: [stubPlugin] });
  return import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'));
};
const CS_SRC = read('src/lib/chat-search.js');
const CS = await bundleSearch(CS_SRC);
globalThis.CSS = globalThis.CSS || {};   // no highlight API here: the page's highlight layer returns at once
const pageOf = (CSm, own = {}) => {
  const cs = Object.create(CSm.ChatSearch.prototype);
  Object.assign(cs, { _bar: { classList: { contains: () => false, remove() { }, add() { } } }, _input: { value: '' }, _searchStatus: { textContent: '' }, _serverSearchResults: [], _searchResultIdx: -1,
    _messageList: { querySelectorAll: () => [] }, _getSessionIds: () => ({ backend: 'claude', backendSessionId: CSID, cwd: CWD, host: null }), _getSessionId: () => SIDKEY,
    _getWindowBounds: () => ({ windowStart: 0, windowEnd: 0 }), _jumpToIndex: async () => { }, _jumpToFileMatch: async () => null, landed: [] }, own);
  if (!own.real) cs._jumpToSearchResult = async (i) => { cs.landed.push(i); };   // the landing itself: ⑭
  return cs;
};
const withFetch = async (f, fn) => { const f0 = globalThis.fetch; globalThis.fetch = f; try { return await fn(); } finally { globalThis.fetch = f0; } };
const answer = (body, status = 200) => ({ ok: status === 200, status, json: async () => body });
const hitP = (k, line) => ({ id: `${SIDKEY}:m:msg_e5p000000${k}`, line, ts: T0 + line, role: 'assistant', preview: `lantern ${k}` });
const PAGES_A = [
  { hits: [hitP(5, 50), hitP(4, 45)], covered: [40, 60], notSearched: [], more: true, before: 40 },
  { hits: [hitP(4, 45), hitP(3, 30), hitP(2, 20)], covered: [10, 40], notSearched: [{ from: 12, to: 13, why: 'line-bound', bytes: 99 }], more: true, before: 10 },
  { hits: [hitP(1, 5)], covered: [0, 10], notSearched: [], more: false, before: null },
];
const urlOf = (u) => new URL(String(u), 'http://hub');
{
  const urls = [], said = [];
  const cs = pageOf(CS);
  await withFetch(async (u) => { urls.push(urlOf(u)); said.push(cs._searchStatus.textContent); return answer(PAGES_A[urls.length - 1]); }, () => cs._executeSearch('Lantern '));
  const ids = cs._serverSearchResults.map((h) => keyOf(h.id)), final = cs._searchStatus.textContent;
  const asked = urls.map((u) => [u.pathname, u.searchParams.get('search'), u.searchParams.get('page'), u.searchParams.get('before'), u.searchParams.get('sid'), u.searchParams.get('stream')]);
  ok(J(asked) === J([['/api/session-history-gap', QK, '1', null, SIDKEY, null], ['/api/session-history-gap', QK, '1', '40', SIDKEY, null], ['/api/session-history-gap', QK, '1', '10', SIDKEY, null]])
     && J(ids) === J([5, 4, 3, 2, 1].map((k) => `m:msg_e5p000000${k}`)) && J(cs.landed) === J([0])
     && said[1] === '1/2 for «Lantern» — searching older…' && said[2] === '1/4 for «Lantern» — searching older… · Not searched: lines 13–13 (too long to read)' && final === '1/5 · Not searched: lines 13–13 (too long to read)',
    `three page asks, each from the last one's \`before\` (never the retired stream): «${said[1]}», then «${final}» — the newest hit landed at once, a card of two asks kept once, the page's own copy of the words`,
    { asked, ids, said, final });
  // a NEWER search drops the older's answer (this page's token), and the hub's `superseded` adds nothing — said, never «No results»
  let release = null; const gate = new Promise((r) => { release = r; });
  const cs2 = pageOf(CS);
  await withFetch(async (u) => (urlOf(u).searchParams.get('search') === 'older' ? (await gate, answer({ hits: [hitP(9, 90)], covered: [0, 99], notSearched: [], more: false, before: null })) : answer({ hits: [hitP(8, 80)], covered: [0, 99], notSearched: [], more: false, before: null })),
    async () => { const pOld = cs2._executeSearch('older'); await cs2._executeSearch('newer'); release(); await pOld; });
  const cs3 = pageOf(CS);
  await withFetch(async () => answer({ superseded: true }), () => cs3._executeSearch('lantern'));
  ok(J(cs2._serverSearchResults.map((h) => keyOf(h.id))) === J(['m:msg_e5p0000008']) && J(cs2.landed) === J([0]) && cs2._searchStatus.textContent === '1/1'
     && cs3._serverSearchResults.length === 0 && /could not finish/.test(cs3._searchStatus.textContent),
    `a newer search supersedes the older: the older's answer, come late, is dropped (${cs2._serverSearchResults.length} hit, its own); the hub's \`superseded\` adds nothing and is said («${cs3._searchStatus.textContent}»)`);
  // NOT READ IS NEVER «NO RESULTS»; RED a copy whose status drops the spans
  const NOTREAD = { hits: [], covered: [5, 60], notSearched: [{ from: 0, to: 5, why: 'deadline' }], more: false, before: null };
  const cs4 = pageOf(CS);
  await withFetch(async () => answer(NOTREAD), () => cs4._executeSearch('lantern'));
  const UNSAID = await bundleSearch(anchored(CS_SRC, "  const old = oldRoad ? oldWayWords(oldRoad) : '', ns = notSearchedWords(notSearched);", "  const old = oldRoad ? oldWayWords(oldRoad) : '', ns = '';", 'the spans unsaid'));
  const cs4r = pageOf(UNSAID);
  await withFetch(async () => answer(NOTREAD), () => cs4r._executeSearch('lantern'));
  ok(cs4._searchStatus.textContent === 'No results in what was searched · Not searched: lines 1–5 (could not be read just now)' && cs4r._searchStatus.textContent === 'No results',
    `a page with no hit and a span the hub could not read: «${cs4._searchStatus.textContent}»; RED (a copy that drops the spans): «${cs4r._searchStatus.textContent}»`);
  // RED: the release's file / index split — a conversation whose probe found no gap asked the hub's LIST (its tail) and never the file
  const SPLIT = anchored(CS_SRC, "    const S = (this._pages = { going: true, notSearched: [], oldRoad: null, failed: null });\n",
    "    if (!this._getGapActive || !this._getGapActive()) { const res = await fetch(`/api/session-messages?backend=${encodeURIComponent(backend || 'claude')}&backendSessionId=${encodeURIComponent(backendSessionId)}&cwd=${encodeURIComponent(cwd)}&search=${encodeURIComponent(q)}`); const data = await res.json(); this._serverSearchResults = data.matches || []; this._searching = false; this._searchStatus.textContent = this._serverSearchResults.length ? `1/${this._serverSearchResults.length}` : t('No results'); return; }\n    const S = (this._pages = { going: true, notSearched: [], oldRoad: null, failed: null });\n", 'the release split');
  const both = (paths) => async (u) => { const x = urlOf(u); paths.push(x.pathname); if (x.pathname === '/api/session-messages') return answer({ matches: [{ index: 40, id: SIDKEY + ':m:msg_e5p0000005' }, { index: 41, id: SIDKEY + ':m:msg_e5p0000004' }], total: 42 }); return answer(PAGES_A[paths.filter((p) => p === '/api/session-history-gap').length - 1]); };
  const pg = [], pr = [];
  const cs5 = pageOf(CS), cs5r = pageOf(await bundleSearch(SPLIT), { _getGapActive: () => false });
  await withFetch(both(pg), () => cs5._executeSearch('lantern'));
  await withFetch(both(pr), () => cs5r._executeSearch('lantern'));
  ok(cs5._serverSearchResults.length === 5 && pg.every((p) => p === '/api/session-history-gap') && cs5r._serverSearchResults.length === 2 && J(pr) === J(['/api/session-messages']),
    `one search for every conversation: ${cs5._serverSearchResults.length} hits through the page ask; RED (the release's split, no gap found): ${cs5r._serverSearchResults.length} — the hub's list (its tail) only, the file never asked`);
  // the page's words for a paired machine (⑫'s answers) — by text, and their rows in zh and ja
  const ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js');
  const keys = ['searched the old way: quoted words, results past the first 500 and notices of this hub are left out', 'searched the old way: only the messages this hub has loaded', '{n} found for «{q}» — searching older…', 'Not searched: {what}', 'No results in what was searched'];
  const sf = CS.searchStatusWords({ n: OLD.file.hits.length, idx: 1, oldRoad: OLD.file.oldRoad, notSearched: OLD.file.notSearched }), sl = CS.searchStatusWords({ n: OLD.list.hits.length, idx: 1, oldRoad: OLD.list.oldRoad });
  ok(sf === `1/2 · ${keys[0]} · Not searched: lines 11–40 (past the first 500 found)` && sl === `1/2 · ${keys[1]}` && keys.every((k) => ZH.includes(J(k) + ':') && JA.includes(J(k) + ':')),
    `a paired machine's page says what the old way leaves out: «${sf}» · «${sl}» (each sentence a zh and a ja row)`);
}

console.log('§⑭ THE LANDING: by the card\'s id — drawn, or the jump read round the hit\'s line, then the id compare');
SECT.push(['⑭', Date.now()]);
{
  const SEEK_SRC = read('src/lib/chat-view-seek.js');
  const methodOf = (SRC, head, next, free = {}) => {
    const a = SRC.indexOf(head), b = a < 0 ? -1 : SRC.indexOf(next, a);
    if (a < 0 || b < 0) return null;
    const src = SRC.slice(a, b).trim().replace(/,$/, '').replace(/^async (\w+)\(/, 'async function $1(').replace(/^(\w+)\(/, 'function $1(');
    const names = Object.keys(free);
    try { return new Function(...names, `return (${src});`)(...names.map((k) => free[k])); } catch { return null; }
  };
  const cardEl = methodOf(SEEK_SRC, '    _searchCardEl(id) {', '\n  });\n}', { cardElOf: CS.cardElOf });
  const jumpOf = (SRC) => methodOf(SRC, '    async jumpToFileMatch(match) {', '    _scrollToNearestTs(', { cardElOf: CS.cardElOf });
  const HL = 2400, HT = T0 + 9999;
  const el = (d) => ({ dataset: d, isConnected: true });
  const SLAB = [el({ cardId: 'gap:u:' + U(91), line: String(HL - 1), ts: String(HT) }), el({ cardId: 'gap:m:msg_e5h0000001', line: String(HL), ts: String(HT + 4000) })];   // the line before (its time the hit's own), the hit's card
  const HIT = { id: `${SIDKEY}:m:msg_e5h0000001`, line: HL, ts: HT, role: 'assistant', preview: 'lantern' };
  const landWith = async (jump) => {
    const els = [];
    const v = { asked: [], landed: null, _teleported: false, _programmaticScroll: false, _jumpGuardTimer: null, _messageList: { querySelectorAll: () => els.slice() },
      _nearestElByTs: (ts) => { let best = null, d = Infinity; for (const e of els) { const x = Math.abs(Number(e.dataset.ts) - ts); if (x < d) { d = x; best = e; } } return best; },
      _tsOfRenderedEl: () => 0, _gapElForLine: (line) => els.find((e) => Number(e.dataset.line) === line) || null,
      _seekTeleport: async (line) => { v.asked.push(line); els.length = 0; els.push(...SLAB); v._teleported = true; return els[0]; },
      _scrollElStable: (e) => { v.landed = e; }, _reportVisibleTsRange() { }, _trace() { }, _searchCardEl: cardEl };
    const raf = globalThis.requestAnimationFrame; globalThis.requestAnimationFrame = (f) => setTimeout(f, 0);
    try { const got = await jump.call(v, HIT); clearTimeout(v._jumpGuardTimer); return { v, got }; } finally { if (raf) globalThis.requestAnimationFrame = raf; else delete globalThis.requestAnimationFrame; }
  };
  const real = jumpOf(SEEK_SRC);
  let M14 = anchored(SEEK_SRC, '    const byId = () => (match.id ? this._searchCardEl(match.id) : null);', '    const byId = () => null;', 'no id compare');
  M14 = anchored(M14, '    const target = byId() || (match.id ? null : this._nearestElByTs(match.ts)) || this._gapElForLine(line);', '    const target = byId() || this._nearestElByTs(match.ts) || this._gapElForLine(line);', 'the time neighbour');
  const g = await landWith(real), r = await landWith(jumpOf(M14));
  ok(typeof cardEl === 'function' && typeof real === 'function' && J(g.v.asked) === J([HL]) && g.got === SLAB[1] && g.v.landed === SLAB[1]
     && /let start = Math\.max\(0, line - 300\), r = null;/.test(SEEK_SRC) && /&startLine=\$\{start\}&count=600&whole=1/.test(SEEK_SRC) && /el\.dataset\.cardId = String\(msg\.id\)/.test(SEEK_SRC),
    `a hit past the window: the jump read asked round its line (${g.v.asked.join()}: E4's \`startLine\` 300 above, whole=1), then the card whose id equals the hit's (gap:… against ${SIDKEY.slice(0, 8)}…: the record part) — landed on it, not its time neighbour`);
  ok(r.got === SLAB[0], 'RED (the release\'s landing, by time): the card nearest the hit\'s time — the line before it, not the hit');
  // the page's own landing (the real _jumpToSearchResult): a card already drawn, compared by id across prefixes; past the window, by line
  const drawn = el({ msgId: `${SIDKEY}:m:msg_e5h0000001` }), other = el({ msgId: `${SIDKEY}:m:msg_e5h0000002` }), slabCard = el({ cardId: 'gap:m:msg_e5h0000003' });
  const seen = [];
  const csA = pageOf(CS, { real: true, _messageList: { querySelectorAll: () => [other, drawn] }, _serverSearchResults: [{ ...HIT, id: 'gap:m:msg_e5h0000001' }], _expandEl() { }, _revealInEl: (e) => seen.push(['in', e]), _revealNearest: (e) => seen.push(['near', e]), _onNav: () => { } });
  await csA._jumpToSearchResult(0);
  let drawnNow = [];
  const csB = pageOf(CS, { real: true, _messageList: { querySelectorAll: () => drawnNow }, _serverSearchResults: [{ ...HIT, id: `${SIDKEY}:m:msg_e5h0000003`, line: 77 }], _expandEl() { }, _revealInEl: (e) => seen.push(['in', e]), _revealNearest: (e) => seen.push(['near', e]), _onNav: () => { },
    _jumpToFileMatch: async (h) => { seen.push(['line', h.line]); drawnNow = [slabCard]; return slabCard; } });
  await csB._jumpToSearchResult(0);
  ok(seen.length === 3 && seen[0][0] === 'in' && seen[0][1] === drawn && seen[1][0] === 'line' && seen[1][1] === 77 && seen[2][0] === 'in' && seen[2][1] === slabCard,
    'the page\'s landing: a drawn card whose id equals the hit\'s (the jump read\'s «gap» prefix against the window\'s) is revealed in place; a hit past the window goes by its line, then inside its own card', seen.map(([k, e]) => [k, e && e.dataset ? (e.dataset.msgId || e.dataset.cardId) : e]));
  // THE DEEP HIT (ten lines 6(e)): the jump read keeps its page's FIRST 4 MiB from `startLine` — when the 300 lines above a hit hold
  // more, the page ends before the hit; the REAL _seekTeleport then asks once more from the hit's own line, and the hit's card is in
  // the page it draws (the heavy suite's leg ② lands on it in a real browser)
  const tele = (SRC) => methodOf(SRC, '    async _seekTeleport(line) {', '    async jumpToFileMatch(match) {', { t: (x) => x });
  const DEEP = 304, rect = () => ({ top: 0, height: 100 });
  const teleWith = async (fn) => {
    const drawn = [], asks = [];
    const v = { _disposed: false, _gapBounds: null, _windowGen: 0, _elements: new Map(), _renderedMsgIds: new Set(), _messages: [], _cvRestoreTimer: null,
      _gapQueryBase: () => 'q=1', _trace() { }, _traceExpect() { }, _beginHistoryLoad: () => () => { }, _stopGapSettle() { }, _clearWheelCarry() { }, _setStableHeights() { },
      _installSeekSentinel: () => ({}), _setPinned() { }, _scrollBtn: { classList: { remove() { } } }, _toListPx: (x) => x, _scheduleAxSync() { }, _showHistoryStatus() { }, _noteUserNav() { },
      _messageList: { querySelectorAll: () => [], appendChild: (e) => drawn.push(e), getBoundingClientRect: rect, scrollTop: 0, scrollHeight: 0 },
      _gapElForLine: (line) => drawn.find((e) => Number(e.dataset.line) === line) || null,
      _renderGapMsg: (m) => ({ dataset: { cardId: 'gap:' + m.key, line: String(m.line) }, getBoundingClientRect: rect }),
      _gapFetch: async (url) => {
        const from = Number(/startLine=(\d+)/.exec(url)[1]); asks.push(from);
        const to = from < DEEP ? from + 12 : from + 600;   // a page from 300 above ends 12 lines in (its 4 MiB); from the hit's own line it holds it
        return { ok: true, data: { messages: Array.from({ length: Math.min(to, DEEP + 3) - from }, (_, k) => ({ key: `u:${U(800 + from + k)}`, line: from + k })), fromLine: from, toLine: to } };
      } };
    const target = await fn.call(v, DEEP);
    clearTimeout(v._cvRestoreTimer);
    return { asks, line: target ? Number(target.dataset.line) : null, drawn: drawn.length };
  };
  const TELE1 = anchored(SEEK_SRC, '      if (this._disposed || !r.ok || start >= line || !(Number.isFinite(r.data?.toLine) && r.data.toLine <= line)) break;', '      break;', 'one ask, its first 4 MiB');
  const tg = await teleWith(tele(SEEK_SRC)), tr = await teleWith(tele(TELE1));
  ok(J(tg.asks) === J([DEEP - 300, DEEP]) && tg.line === DEEP && J(tr.asks) === J([DEEP - 300]) && tr.line !== DEEP,
    `a hit whose 300 lines above hold more than the page keeps: the jump read asks from ${tg.asks.join(', then from ')} and draws the hit's card (line ${tg.line}); RED (the release's one ask): asked from ${tr.asks.join()}, the page ends before the hit and the landing goes to line ${tr.line}`);
}

console.log('§⑮ THE MAP\'s «NOT KNOWN»: the fold\'s unjudged lines drawn on today\'s time axis, never absent (主开发 r9267 (4))');
SECT.push(['⑮', Date.now()]);
{
  const MM_REL = 'src/lib/chat-minimap.js', MM_SRC = read(MM_REL), CV_SRC = read('src/lib/chat-view.js');
  // the REAL ChatMinimap, bundled with its leaf imports stubbed (as ⑬ bundles ChatSearch): t() fills its params in English
  const MAP_STUBS = {
    './i18n.js': STUBS['./i18n.js'],
    './utils.js': "export const toLayoutPx = (el, x) => x; export const zoomOf = () => 1; export const createPopover = (anchor, cls) => { const p = document.createElement('div'); p.className = cls; document.body.appendChild(p); return p; };",
    './drag-feed.js': 'export const startPointerDrag = () => { };',
    './page-time.js': "export const stampAt = (d) => 'at ' + d.getTime();",
    './chat-run-summary.js': 'export const noteSentence = (n) => String(n);',
    '../queue-chips.js': 'export const movedIndex = (i) => i;',
  };
  const mapPlugin = { name: 'e5-map-stub', setup(b) { b.onResolve({ filter: /^(?:\.\/(?:i18n|utils|drag-feed|page-time|chat-run-summary)|\.\.\/queue-chips)\.js$/ }, (a) => ({ path: a.path, namespace: 'e5-map-stub' })); b.onLoad({ filter: /.*/, namespace: 'e5-map-stub' }, (a) => ({ contents: MAP_STUBS[a.path], loader: 'js' })); } };
  const bundleMap = async (contents) => {
    const r = await esbuild.build({ stdin: { contents, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'chat-minimap.js', loader: 'js' }, bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'silent', plugins: [mapPlugin] });
    return import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'));
  };
  // THE DOM STAND-IN — the repo's fast suites' own form (a `document` whose createElement makes a small element: test-chat-trim-guard,
  // test-agy-models-door): children in order, classes, style, attributes, text
  class El {
    constructor(tag) { this.tagName = String(tag).toUpperCase(); this.children = []; this.parentElement = null; this.style = {}; this.attrs = new Map(); this.cls = []; this.own = ''; this.title = ''; this.placeholder = ''; this.type = ''; this.value = ''; this.onclick = null; }
    get className() { return this.cls.join(' '); }
    set className(v) { this.cls = String(v).split(/\s+/).filter(Boolean); }
    get classList() { const e = this; return { add: (...c) => { for (const x of c) if (!e.cls.includes(x)) e.cls.push(x); }, remove: (...c) => { e.cls = e.cls.filter((x) => !c.includes(x)); }, contains: (c) => e.cls.includes(c),
      toggle: (c, on) => { const v = on === undefined ? !e.cls.includes(c) : !!on; e.cls = e.cls.filter((x) => x !== c); if (v) e.cls.push(c); return v; } }; }
    appendChild(c) { c.remove(); c.parentElement = this; this.children.push(c); return c; }
    append(...cs) { for (const c of cs) this.appendChild(c); }
    remove() { const p = this.parentElement; if (p) p.children.splice(p.children.indexOf(this), 1); this.parentElement = null; }
    get innerHTML() { return ''; }
    set innerHTML(v) { for (const c of [...this.children]) c.remove(); this.own = ''; }
    get textContent() { return this.own + this.children.map((c) => c.textContent).join(''); }
    set textContent(v) { for (const c of [...this.children]) c.remove(); this.own = String(v); }
    setAttribute(k, v) { this.attrs.set(k, String(v)); }
    getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
    addEventListener() { } removeEventListener() { } focus() { } select() { }
    getBoundingClientRect() { return { top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }; }
    all(cls) { const out = []; const walk = (e) => { for (const c of e.children) { if (c.cls.includes(cls)) out.push(c); walk(c); } }; walk(this); return out; }
  }
  const T9 = Date.UTC(2026, 11, 6, 9);
  const TURNS = () => [{ ts: T9, line: 10, preview: 'first' }, { ts: T9 + 100e3, line: 20, preview: 'second' }, { ts: T9 + 400e3, line: 30, preview: 'third' }, { ts: T9 + 1000e3, line: 40, preview: 'fourth' }];
  const UNJ = { code: 'line-unjudged', lines: [5, 6, 25, 27, 26, 50] };   // a run before the first turn (2 lines), one between the second and the third (3), one after the last (1)
  const TURNLESS = { code: 'line-unjudged', lines: [3, 4] };
  const g0 = { document: globalThis.document, ResizeObserver: globalThis.ResizeObserver, requestAnimationFrame: globalThis.requestAnimationFrame };
  const body = new El('body');
  globalThis.document = { createElement: (tag) => new El(tag), body };
  globalThis.ResizeObserver = class { observe() { } disconnect() { } };
  globalThis.requestAnimationFrame = () => 0;   // the outline's first scroll and focus wait for a frame no stand-in paints
  const words = (r) => { const x = r.all('chat-minimap-toc-text')[0]; return (r.classList.contains('unknown') ? 'U ' : '') + (x ? x.textContent : r.textContent); };
  const sceneOf = (M, ext) => {
    for (const c of [...body.children]) c.remove();
    const mm = new M.ChatMinimap(new El('div'), new El('div'), () => { }, () => { });
    mm.renderFullExtent(ext);
    const top = (e) => Number.parseFloat(e.style.top);
    const marks = mm._minimap.children.filter((e) => e !== mm._thumb);
    const users = marks.filter((e) => e.classList.contains('chat-minimap-user-mark')).map(top);
    const unknown = marks.filter((e) => e.classList.contains('chat-minimap-unknown')).map((e) => ({ top: top(e), title: e.title, person: e.classList.contains('chat-minimap-user-mark') }));
    mm._showToc();
    const pop = body.all('chat-minimap-toc')[0] || null, filter = pop ? pop.all('chat-minimap-toc-filter')[0] : null;
    return { shown: !mm._minimap.classList.contains('hidden'), users, unknown, toc: !!pop, rows: pop ? pop.all('chat-minimap-toc-row').map(words) : [], placeholder: filter ? filter.placeholder : null };
  };
  // THE PAGE's road (chat-view _initGapMinimap, the REAL method read out of the tree) over a stand-in view: what reaches the map
  const methodFrom = (SRC, head, next) => {
    const a = SRC.indexOf(head), b = a < 0 ? -1 : SRC.indexOf(next, a);
    if (a < 0 || b < 0) return null;
    const src = SRC.slice(a, b).trim().replace(/^async (\w+)\(/, 'async function $1(');
    try { return new Function(`return (${src});`)(); } catch { return null; }
  };
  const HEAD = '  async _initGapMinimap(', NEXT = "  // Report the visible viewport's time span to the minimap thumb.";
  const probeWith = async (init, data) => {
    const got = [];
    const v = { _canPaginate: true, _gapMinimapActive: false, _gapMinimapLoading: false, _disposed: false, _gapProbeFailed: null, sentinel: 0, _gapQueryBase: () => 'backend=claude', _gapSidQ: () => '',
      _gapFetch: async () => ({ ok: true, data }), _chatMinimap: { renderFullExtent: (ext) => { got.push(ext); } }, _installSeekSentinel() { v.sentinel++; }, _reportVisibleTsRange() { } };
    if (typeof init === 'function') await init.call(v, {});
    return { got, active: v._gapMinimapActive, sentinel: v.sentinel };
  };
  try {
    const MAP = await bundleMap(MM_SRC);
    const ext = () => ({ fullTurns: TURNS(), firstTs: T9, lastTs: T9 + 1000e3, unjudged: UNJ }), bare = () => ({ fullTurns: [], firstTs: 0, lastTs: 0, unjudged: TURNLESS });
    const g = sceneOf(MAP, ext()), d = sceneOf(MAP, bare());
    let REL = anchored(MM_SRC, '    if (!ext?.fullTurns?.length && !unknownRunsOf(ext).length) return;', '    if (!ext?.fullTurns?.length) return;', "the release's guard");   // stale-pins: kept (the release's line: a red copy writes it)
    REL = anchored(REL, '    this._drawUnknown(ext);', '', 'no mark drawn');
    REL = anchored(REL, '    const runs = this._fullExtent ? unknownRunsOf(this._fullExtent) : [];', '    const runs = [];', 'no outline row');
    const RELM = await bundleMap(REL);
    const r = sceneOf(RELM, ext()), rd = sceneOf(RELM, bare());
    const TITLE = (n) => `${n} line(s) could not be read here, so it is not known whether they hold a message of yours`, ROW = (n) => `U Not known: ${n} line(s) could not be read here`;
    ok(g.shown && g.unknown.length === 3 && g.unknown.every((u) => !u.person) && g.users.length === 4 && J(g.users) === J(r.users)
       && g.unknown[0].top === g.users[0] && g.users[1] < g.unknown[1].top && g.unknown[1].top < g.users[2] && g.unknown[2].top === g.users[3] && r.unknown.length === 0,
      `(a) six unjudged lines in three runs: three «not known» marks (none a person's), at ${g.unknown.map((u) => u.top + '%').join(', ')} — the run before the first turn at its place, the run between the second and the third turns (${g.users[1]}% and ${g.users[2]}%) between them, the run after the last at the axis's end; the four turns where the release draws them; RED (the release's renderFullExtent, \`unjudged\` dropped): ${r.unknown.length} marks`,
      { g, r });
    const ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js');
    const KEYS = ['{n} line(s) could not be read here, so it is not known whether they hold a message of yours', 'Not known: {n} line(s) could not be read here', '{n} line(s) not known'];
    ok(J(g.unknown.map((u) => u.title)) === J([2, 3, 1].map(TITLE)) && KEYS.every((k) => ZH.includes(J(k) + ':') && JA.includes(J(k) + ':') && MM_SRC.includes(`t('${k}'`)),
      `(b) each mark's title says its lines could not be read and whether they hold a message of the person's is not known («${g.unknown[1] && g.unknown[1].title}»), never «no messages»; each sentence through t() with a zh and a ja row`);
    ok(J(g.rows) === J([ROW(2), 'first', 'second', ROW(3), 'third', 'fourth', ROW(1)]) && g.placeholder === 'Filter 4 messages… · 6 line(s) not known'
       && J(r.rows) === J(['first', 'second', 'third', 'fourth']) && r.placeholder === 'Filter 4 messages…',
      `(c) the outline: a row each run where it lies among the turns (${g.rows.map((x) => (x.startsWith('U ') ? '«not known»' : x)).join(' · ')}), the count «${g.placeholder}» — the lines not known apart from the messages; RED (the release): ${r.rows.length} rows, «${r.placeholder}»`,
      { g: g.rows, r: r.rows });
    ok(d.shown && d.unknown.length === 1 && d.unknown[0].top === 0 && J(d.rows) === J([ROW(2)]) && d.placeholder === 'Filter 0 messages… · 2 line(s) not known' && rd.shown === false && rd.unknown.length === 0 && rd.toc === false,
      `(d) a fold that judged NO turn but left 2 lines unjudged: the strip shows one «not known» mark at its start and the outline its row; RED (the release): the strip stays hidden, no outline — «absent»`,
      { d, rd });
    // the page: the answer's `unjudged` handed to the map; a turnless answer with unjudged lines takes the same road; neither: as before
    const init = methodFrom(CV_SRC, HEAD, NEXT);
    let CVR = anchored(CV_SRC, '      if (this._disposed || !(data?.fullTurns?.length || data?.unjudged?.lines?.length)) return;', '      if (this._disposed || !data?.fullTurns?.length) return;', "the release's guard");   // stale-pins: kept (the release's line: a red copy writes it)
    CVR = anchored(CVR, ', unjudged: data.unjudged });', ' });', 'the field dropped');
    const initR = methodFrom(CVR, HEAD, NEXT);
    const ANS = { fullTurns: TURNS(), firstTs: T9, lastTs: T9 + 1000e3, unjudged: UNJ, tailStartLine: 45, totalLines: 60 };
    const BARE = { fullTurns: [], firstTs: 0, lastTs: 0, unjudged: TURNLESS, tailStartLine: 5, totalLines: 9 }, NONE = { fullTurns: [], firstTs: 0, lastTs: 0, tailStartLine: 5, totalLines: 9 };
    const p1 = await probeWith(init, ANS), p2 = await probeWith(init, BARE), p3 = await probeWith(init, NONE), q1 = await probeWith(initR, ANS), q2 = await probeWith(initR, BARE);
    ok(typeof init === 'function' && typeof initR === 'function' && p1.got.length === 1 && J(p1.got[0].unjudged) === J(UNJ) && p1.got[0].fullTurns === ANS.fullTurns && p1.active === true && p1.sentinel === 1
       && p2.got.length === 1 && p2.got[0].fullTurns.length === 0 && J(p2.got[0].unjudged) === J(TURNLESS) && p2.active === true && p2.sentinel === 1 && p3.got.length === 0 && p3.active === false && p3.sentinel === 0
       && q1.got.length === 1 && q1.got[0].unjudged === undefined && q2.got.length === 0 && q2.active === false,
      `the page (chat-view _initGapMinimap, real): the fold's answer's \`unjudged\` reaches the map; an answer with no judged turn but unjudged lines takes the same road (the map, the seek sentinel); an answer with neither returns as before; RED (the release's page): the field dropped (${q1.got.length && q1.got[0].unjudged === undefined ? 'no unjudged handed' : 'handed'}), the turnless answer returned unmapped (${q2.got.length} calls)`,
      { p1: p1.got.length, p2: { got: p2.got.length, active: p2.active }, p3: { got: p3.got.length, active: p3.active } });
  } finally {
    for (const [k, v] of Object.entries(g0)) { if (v === undefined) delete globalThis[k]; else globalThis[k] = v; }
  }
  try { if (typeof esbuild.stop === 'function') await esbuild.stop(); } catch { }   // the bundler's own process ends here (⑬–⑮'s bundles), not at the suite's exit
}

console.log('§⑯ THE HEAVY SUITE\'s PLANT, judged without a browser (r7403: scripts/test-history-search-chrome.mjs\'s setup)');
SECT.push(['⑯', Date.now()]);
{
  const P = plantHistorySearch(path.join(HOME, 'plant', 'long.jsonl'), { sessionId: SID });
  try {
    const gap = CX.jsonlGapInfo(P.fp), ent = FOLDS.create().index(P.fp), tail = gap ? gap.tailStartLine : -1;
    const found = Object.fromEntries(Object.entries(PLANT_WORDS).map(([k, q]) => [k, askWith(TS, P.fp, 'claude', q)]));
    const want = (k) => P.hits[k].map((h) => h.key).reverse();
    const L = P.deep.at, before300 = ent.offsets[L] - ent.offsets[Math.max(0, L - 300)];
    const old = (k, i) => P.hits[k][i].at < tail;
    ok(P.size === fs.statSync(P.fp).size && P.size > CX.JSONL_TAIL_BYTES + 2 * 1048576 && !!gap && ent.totalLines === P.totalLines
       && old('en', 0) && old('en', 1) && !old('en', 2) && !old('en', 3) && old('zh', 0) && old('zh', 1) && !old('zh', 2) && old('tool', 0) && P.totalLines - P.hits.en[3].at <= 50,
      `the planted conversation: ${P.size} bytes (past the gate's 34 MiB), ${P.totalLines} lines, its resident from line ${tail}; each word's oldest card in the part not resident (lines ${P.hits.en[0].at}, ${P.hits.zh[0].at}, ${P.hits.tool[0].at}), the English word's two newest in the resident, within the last 50 lines`);
    ok(['en', 'zh', 'tool'].every((k) => J(found[k].ids.map(keyOf)) === J(want(k)) && found[k].notSearched.length === 0) && want('en').length === 4 && want('zh').length === 3 && want('tool').length === 1,
      `the real op finds each word's planted cards newest first, on their cards' text: the English word ${found.en.ids.length}, the Chinese phrase ${found.zh.ids.length}, a quote and a backslash inside a call's result ${found.tool.ids.length} — the counts the heavy suite's page must say`,
      { got: Object.fromEntries(Object.entries(found).map(([k, x]) => [k, x.ids.map(keyOf)])), want: { en: want('en'), zh: want('zh'), tool: want('tool') } });
    ok(L === P.hits.en[0].at && L >= 300 && before300 > 4 * 1048576 && /const RANGE_BYTES = 4 \* 1024 \* 1024/.test(SVC_SRC) && /let start = Math\.max\(0, line - 300\), r = null;/.test(read('src/lib/chat-view-seek.js')),
      `the deep hit (line ${L}, the English word's oldest): the 300 lines before it hold ${before300} bytes — past the 4 MiB page E4's jump read keeps from its start (src/transcript-service.js RANGE_BYTES): its landing is the hard one`);
  } finally { fs.rmSync(P.fp, { force: true }); }   // ~38 MiB out of the scratch folder at once
}

SECT.push(['end', Date.now()]);
console.log(`  NOTE ⏱ sections (ms): ${SECT.slice(0, -1).map(([k, at], i) => `${k} ${SECT[i + 1][1] - at}`).join(' · ')}`);
console.log(`\n${counts.pass} passed, ${counts.fail} failed`);
process.exit(counts.fail ? 1 : 0);
