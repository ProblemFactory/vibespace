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
//   ⑥ THE LANES — the real transcript pool: a search while the walk's convert lane is held answers WHILE that hold stands, and a walk
//      while the search lane is held answers while that one stands — judged BY ORDER (r9484: never a clock bound on a loaded box) — RED: a
//      pool that sends the search op to the convert lane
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
//      each word's planted cards newest first, more than 4 MiB in the 300 lines before the deep hit (E4's jump read keeps a 4 MiB page);
//      r9484: the MANY word's 60 cards — more than one ask answers (the heavy suite pictures its second page held)
// THE FOLLOW (主开发 r9484: the two musts, (a)–(e), the legs the third reader found missing):
//   ⑰ NOT READ IS NEVER EMPTY ON THE FIRST ASK — a stand-in pool answering the line index's «more» until the ask's time is out: the hub
//      names the whole file not searched ('deadline'), `more` true, `before` null; the real page asks the first page again (AGAIN_MAX in a
//      row at most), says the span meanwhile, never «No results» — REDS: today's line (the hub), the page's rule at :265
//      — the pick form (主开发 r9687 (b)): an OLDER page whose ask walks nothing (the hub gives its `before` back) shares AGAIN_MAX,
//      then stops with the lines below it said and Enter offered — RED: today's unbounded re-ask; (c) stopped with not one line
//      walked it says «No line of the file searched yet», the span and Enter — RED: «No results in what was searched»
//   ⑱ A HIT THAT DOES NOT LAND — a paired machine's file with no gap takes the card list (hits with their index); a hit whose jump draws
//      no card is said in one sentence (its cause when known) and nothing is revealed; a landing where no card's id equals the hit's is
//      said too — REDS: the file road for every device conversation, today's _revealNearest fallback, the silent id compare (d)
//      — the pick form (主开发 r9687 (a)): a late jump's sentence judged by its PRESS — two presses, the first's jump slow and empty, the
//      second landed on a drawn hit: no miss sentence — RED: today's guard (the search only)
//      — THE PICK FORM's FOLLOW (主开发 r9914): (i) the index road judged by its press too — the first press's window jump held, the
//      second landed on a drawn hit: nothing of the older hit revealed — RED: a copy without the index road's check; (ii) a stale press
//      moves nothing, the newer landing made again — over a stand-in view kept in order: a teleport back stale (the file road), a window
//      jump back stale (the index road), the newest hit revealed after the swap — REDS: today's form (cb0082d65: the view left at the
//      older press's place); the newest press still out: nothing made again, it lands once by itself — RED: a copy that makes it again
//      whatever the newest press
//      — TWO PLACES OF THE FILE ARE TWO CARDS (主开发 r16180): a stretch written twice is found twice, kept twice, and a press lands on the
//      card of its hit's own place, the other's drawn or not; a card two steps of one search meet is told once — REDS: the walk, the steps, the bar, each look of the press and the landing by the name alone
//   ⑲ ENTER TRIES AGAIN — in the failed state, and stopped past AGAIN_MAX, the box's Enter asks the first page again — RED: today's Enter
//   ⑳ ONE ASK AN ASKER AND A FILE — two askers of one file both answer; the same asker's newer ask supersedes; the route hands the
//      checked token down (another shape ignored); the page sends one token a bar — RED: the file-only key
//   ㉑ THE SEAM — a live card whose record is not a whole line on disk yet is found once, from memory, with its index — RED: today's
//      joinResident
//   ㉒ THE POSITION PILL — a jump's landing hides the window's «a–b / n»; the open search bar counts in what floats over the list —
//      REDS: no update at the landing, the release's height; the pick form (主开发 r9687 (d)): the bar measures itself, so a status
//      that wraps moves the chip and the pill below it (the real wiring and the real _keptHeight) — RED: the class watcher only
//   ㉓ THE LEGS FOUND MISSING — 1 the page cap, 2 closing stops the paging, 3 the asker hanging up ends the walk, 4 a file replaced
//      mid-ask says changed, 5 the retired asks' 400, 6 a hub conversation with no file takes the card list — each with its RED
// THE PICK FORM (主开发 r9687): (a) in ⑱, (b) (c) in ⑰, (d) in ㉒, and
//   ㉔ ONE NUMBER — the hub loop's longest turn at a first-page ask over a live list of about 2000 cards (a tenth of them tool cards
//      with a 512 KiB result, made up): the seam's text pass, the release's card-list search beside it, one pass each; PRINTED in a
//      NOTE line, judged nothing by the clock — only that both ran and their hits agree in count; the follow (主开发 r9914 (v)): the same
//      NOTE says how much of a tool card's 512 KiB result stood in the text pass (its search text as the seam reads it), judged only read
import './scratch.mjs';   // FIRST (B-ba47): a temp home of its own before any of its code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { plantHistorySearch, PLANT_WORDS, PLANT_MANY } from './lib/history-search-plant.mjs';   // ⑯: the heavy suite's plant, ONE maker (r7403)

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
function askWith(TSm, fp, backend, query, { lineBound = CX.LINE_BOUND, from = null, ...more } = {}) {   // `from`: an older ask's cursor (the next page)
  const ent = FOLDS.create().index(fp), fd = fs.openSync(fp, 'r');
  try {
    const b1 = Buffer.alloc(1), whole = ent.size > 0 && readExactSync(fd, b1, 0, 1, ent.size - 1) === 1 && b1[0] !== 0x0a ? ent.totalLines - 1 : ent.totalLines;
    const hits = [], notSearched = [];
    let cursor = from, bytes = 0, steps = 0;
    for (let n = 0; n < 1000; n++) {
      steps = n + 1;
      const r = TSm.searchStep({ backend, q: { query, prefix: PREFIX, threadId: backend === 'codex' ? XID : SID, cursor, bytes, found: hits.length, seen: hits.map(TSm.placeKey), ...more },
        ent, whole, lineBound, notRead: STAND_IN, name: path.basename(fp), read: (b, off, len, pos) => readExactSync(fd, b, off, len, pos) });
      cursor = r.cursor; bytes = r.bytes; hits.push(...r.hits); notSearched.push(...r.notSearched);
      if (r.done) break;
    }
    const walked = cursor == null ? 0 : (whole < ent.totalLines ? ent.offsets[whole] : ent.size) - (cursor < ent.totalLines ? ent.offsets[cursor] : ent.size);   // the bytes of the lines walked
    return { ids: hits.sort((x, y) => y.line - x.line).map((h) => h.id), at: hits.map((h) => `${h.line} ${h.id}`), notSearched, bytes, cursor, steps, walked };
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

// 主开发 r16095: A CALL's RESULT BETWEEN TWO PARTS OF ONE MESSAGE (the CLI runs the call while the message is still being written): the later part's hit names that part
{
  const M = maker();
  M.person('look for the beacon'); M.said('msg_e5c0000011', think('it may be by the harbour')); M.said('msg_e5c0000011', call('toolu_e5c0000011', 'ls harbour')); M.result('toolu_e5c0000011', 'nets and rope');
  M.said('msg_e5c0000011', text('the beacon stands on the mole')); M.said('msg_e5c0000011', call('toolu_e5c0000012', 'ls mole')); M.result('toolu_e5c0000012', 'one beacon');
  M.said('msg_e5c0000011', text('so the beacon is found')); M.person('thanks');
  const MF = written('c-mid.jsonl', M.recs); QUERIES.push('beacon');
  const want = windowOf(recordsOf(MF.L), 'claude', 'beacon').reverse(), got = await ask(CX, MF.fp, 'claude', 'beacon');
  ok(want.length === 4 && want.some((id) => id.endsWith(':m:msg_e5c0000011.1')) && want.some((id) => id.endsWith(':m:msg_e5c0000011.2')) && J(idsOf(got)) === J(want) && got.notSearched.length === 0,
    'a hit in a part behind a call\'s result names that part, never the message\'s first', { want, got: idsOf(got) });
  const TOUCH = MUT.load(TS_REL, anchored(TS_SRC, `if (t === undefined || !(t.includes(idWord) || t.includes('"role":"assistant"'))) continue;`, `if (t === undefined || !(t.includes(idWord) || t.includes('"role":"assistant"'))) return true;`, 'a message is the records that touch'), 'touching');
  const all = askWith(TS, MF.fp, 'claude', 'beacon').ids, red = askWith(TOUCH, MF.fp, 'claude', 'beacon').ids, first = (id) => id.endsWith(':m:msg_e5c0000011');
  ok(J(all) === J(want) && !want.some(first) && red.some(first), 'RED (a message is the records that touch): the later part\'s hit wears the id of the message\'s first part, which holds none of the words', { all, red });
}
// 主开发 r16182: TWO TEXT PARTS OF ONE MESSAGE WITH NOTHING BUT A PERSON's WORDS OR A CALL's RESULT BETWEEN THEM: the whole closes the first one's card there, and the
// second is a card of its own; with no such record between, it is written into the first
{
  const K = 'msg_e5c0000012', two = (name, fill) => { const M = maker(); M.person('what of the harbour?'); fill(M); M.person('thanks'); return written(name, M.recs); };
  const said = (M, line, words) => { M.said(K, text(line)); words(M); M.said(K, text('a spring tide tonight')); }, ls = (M) => M.said(K, call('toolu_e5c0000021', 'ls tides'));
  const TWO = [['a person\'s words', '.1', two('c-two-words.jsonl', (M) => said(M, 'the tide is out', () => M.person('and this evening?')))], ['a call\'s result', '.1', two('c-two-result.jsonl', (M) => { ls(M); said(M, 'the tide table comes', () => M.result('toolu_e5c0000021', 'april.txt')); })],
    ['nothing', '', two('c-two-touching.jsonl', (M) => said(M, 'the tide is out', () => { }))]];
  QUERIES.push('spring tide', 'tide');
  const cards = (F, q) => HP.withInputs({ sent: [], hideEmptyHooks: true }, () => { const mm = createMessageManager('claude', PREFIX, { threadId: SID }); mm.convertHistory(recordsOf(F.L)); return mm.search(q).map((x) => mm.messages.find((m) => m.id === x.id)).reverse().map((m) => `${m.srcLine} ${m.id}`); });
  const at = (r) => r.hits.map((h) => `${h.line} ${h.id}`), OPEN = MUT.load(TS_REL, anchored(TS_SRC, '          feed(b, r);\n', '', 'what stands between two parts not read'), 'left-open'), out = [];
  for (const [between, n, F] of TWO) { const one = await ask(CX, F.fp, 'claude', 'spring tide'), both = await ask(CX, F.fp, 'claude', 'tide'); out.push({ between, n, one: at(one), wantOne: cards(F, 'spring tide'), both: at(both), wantBoth: cards(F, 'tide'), red: askWith(OPEN, F.fp, 'claude', 'spring tide').at, line: F.L.findIndex((l) => l.includes('spring tide')) }); }
  ok(out.every((x) => x.one.length === 1 && x.one[0].endsWith(`:m:${K}${x.n}`) && J(x.one) === J(x.wantOne) && J(x.both) === J(x.wantBoth)) && out.slice(0, 2).every((x) => x.one[0].startsWith(`${x.line} `) && x.both.length === 2),
    'a hit in a message\'s second text part names that part\'s own card and its line, as the whole conversation has them, where a person\'s words or a call\'s result stand between the two; with nothing between, the one card both are written into', out);
  ok(out.slice(0, 2).every((x) => x.red.length === 1 && x.red[0] === `${x.line - 2} ${PREFIX}:m:${K}`), 'RED (what stands between them not read): the hit names the first part\'s card, at the first part\'s line, and the press lands there', out.map((x) => x.red));
  // THE BOUND: how much that is no part of any message may stand between two parts (4 MiB; here 2 KiB in a copy). Past it the message is taken to begin behind it: the
  // hit wears the first part's name, and its own line
  const FARF = (k) => two(`c-two-far-${k}.jsonl`, (M) => { ls(M); said(M, 'the tide table comes', () => M.result('toolu_e5c0000021', 'x'.repeat(k))); }), NEARB = MUT.load(TS_REL, anchored(TS_SRC, 'const RUN_GAP_BYTES = 4 * MiB;', 'const RUN_GAP_BYTES = 2048;', 'the bound, small'), 'small-gap');
  const [within, past] = [512, 4096].map((k) => { const F = FARF(k); return { line: F.L.findIndex((l) => l.includes('spring tide')), small: askWith(NEARB, F.fp, 'claude', 'spring tide').at, real: askWith(TS, F.fp, 'claude', 'spring tide').at }; });
  const own = (x, n) => J([`${x.line} ${PREFIX}:m:${K}${n}`]);
  ok(J(within.small) === own(within, '.1') && J(past.small) === own(past, '') && J(past.real) === own(past, '.1'), 'more than the bound between two parts: the hit is still found, at its own line, under the name of the message\'s first part; within it, under its own', { within, past });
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
    let ended = false;   // the hold's op returned (let go, or its own bound): read BY ORDER against an answer (r9484 leg 7)
    const sab = new SharedArrayBuffer(4), p = L.call('__hold', { sab, ms: 8000 }).catch(() => null).then((x) => { ended = true; return x; });
    for (let i = 0; i < 400 && !L.stats().inflight; i++) await sleep(5);
    const free = () => { Atomics.store(new Int32Array(sab), 0, 1); Atomics.notify(new Int32Array(sab), 0); return p; };
    free.ended = () => ended;
    return free;
  };
  const timed = async (fn) => { const t = performance.now(); const r = await fn(); return { r, ms: Math.round(performance.now() - t) }; };
  const walk = () => CX.transcriptConvertAsync(CF.fp, 'claude', { prefix: PREFIX, threadId: SID, kind: 'status' });
  const search = (ms) => ask(CX, CF.fp, 'claude', 'lantern', ms ? { ms } : {});   // no ms: the ask's own time (SEARCH_MS)
  const ASK_MS = 500, LATE_MS = 500;
  CX._setTranscriptPoolForTest(null);   // the reader builds its own pool (its laneFor, its lanes)
  const P = CX.transcriptPool();
  const laneFor = P._laneFor;
  try {
    await walk(); await search(5000);   // each lane's worker started, its modules loaded
    let free = await hold(P.lane('convert'));
    // BY ORDER (主开发 r9484, the legs found missing 7 — never a clock bound on a loaded box): the search, at the ask's own time, answers
    // WHILE the walk's hold still stands — the hold is let go only after it, so an answer after the hold ended means it waited on the walk
    LANE.gSearch = await timed(() => search()); LANE.gSearch.whileHeld = !free.ended();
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
  ok(laneFor('search', { fp: CF.fp }) === 'search' && laneFor('convert', { fp: CF.fp }) === 'convert' && LANE.gSearch.r.hits.length === wantC.length && LANE.gSearch.whileHeld === true && LANE.gWalk.whileHeld === true,
    `the reader's pool sends the search op to its own lane: a search while the walk's convert lane is held answers its ${LANE.gSearch.r.hits.length} hits WHILE the hold still stands (by order; ${LANE.gSearch.ms} ms, said only), a walk while the search lane is held answers while that hold stands (${LANE.gWalk.ms} ms)`,
    { gSearch: { ms: LANE.gSearch.ms, whileHeld: LANE.gSearch.whileHeld, hits: LANE.gSearch.r.hits.length, notSearched: LANE.gSearch.r.notSearched }, gWalk: LANE.gWalk.ms });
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
  const SHAPE = J(['before', 'covered', 'file', 'hits', 'more', 'notSearched']),   /* 主开发 r10742 (2): the page names the file it was read from */ shapeOf = (b) => J(Object.keys((b && typeof b === 'object') ? b : {}).sort());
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

console.log('§⑧b THE ROUTE\'s MARK (主开发 r10702 (c), law 1 at the search bar): a page ask that carries another file\'s mark is refused by name');
SECT.push(['⑧b', Date.now()]);
{
  // the bar's page ask carries the ROAD's mark of the file its lines belong to (`file`, src/transcript-service.js fileMark); a mark of ANOTHER
  // file — an adopted fork, a replaced file — is refused BY NAME before its search runs, with the present mark; the same mark, or none, is
  // answered as before. A file the hub holds WHOLE (the small one: no gap) is asked `always` for such an ask, so its mark is read too.
  // REDS: the route without the refusal (another file's mark answered with its hits); the route without `always` for the page ask (the
  // whole file's wrong mark answered: no mark read)
  const ask = (h, sid, csid, file) => GET(h, { backend: 'claude', backendSessionId: csid, cwd: CWD, sid, search: QK, page: '1', ...(file ? { file } : {}) });
  const moved = { s: await ask(H8, SIDKEY, CSID, 'AAAAAAAAAAAAAAAA'), b: await ask(H8, SIDKEY2, CSID2, 'AAAAAAAAAAAAAAAA') };
  const markOf = (r) => (r && r.body && r.body.refused === 'file-moved' && typeof r.body.file === 'string' && r.body.file.length === 16 ? r.body.file : null);
  const MS = markOf(moved.s), MB = markOf(moved.b);
  const same = { s: await ask(H8, SIDKEY, CSID, MS), b: await ask(H8, SIDKEY2, CSID2, MB) };
  const hitsOf = (r) => (r && r.body && Array.isArray(r.body.hits) ? r.body.hits.map((h) => h.id) : null);
  const REFUSAL = "    if (pageAsk && fileQ && gap && gap.file && fileQ !== gap.file) return res.json({ refused: 'file-moved', file: gap.file });\n";
  const noRefusal = await ask(routeOf(MUT.load(RS_REL, anchored(RS_SRC, REFUSAL, '', 'the search refusal left out'), 'no-search-refusal')), SIDKEY2, CSID2, 'AAAAAAAAAAAAAAAA');
  const noAlways = await ask(routeOf(MUT.load(RS_REL, anchored(RS_SRC, 'always: (at && !atWhy) || (pageAsk && !ref.host), ', 'always: at && !atWhy, ', 'the page ask not asked always'), 'no-always')), SIDKEY, CSID, 'AAAAAAAAAAAAAAAA');
  ok(!!MS && !!MB && MS !== MB && J(Object.keys(moved.s.body).sort()) === J(['file', 'refused']) && J(Object.keys(moved.b.body).sort()) === J(['file', 'refused'])
     && J(hitsOf(same.s)) === J(hitsOf(small)) && J(hitsOf(same.b)) === J(hitsOf(big)) && (hitsOf(small) || []).length > 0 && (hitsOf(big) || []).length > 0,
    `another file's mark is refused by name before the search runs (the small file, held whole: ${J(moved.s.body)}; the big one: ${J(moved.b.body)}); the present mark is answered as an ask with none was (${(hitsOf(same.s) || []).length} and ${(hitsOf(same.b) || []).length} hits)`,
    { moved: [moved.s.body, moved.b.body], same: [hitsOf(same.s), hitsOf(same.b)] });
  ok(J(hitsOf(noRefusal)) === J(hitsOf(big)) && J(hitsOf(noAlways)) === J(hitsOf(small)),
    `RED (no refusal): another file's mark answered with ${(hitsOf(noRefusal) || []).length} hits; RED (the page ask not asked always): the whole file's wrong mark answered with ${(hitsOf(noAlways) || []).length} hits — no mark read`,
    { noRefusal: noRefusal.body, noAlways: noAlways.body });
}

console.log('§⑨ NO ECHO: the answer and the journal carry no query');
SECT.push(['⑨', Date.now()]);
{
  const bare = (b) => J({ ...(b || {}), hits: ((b && b.hits) || []).map(({ preview, ...h }) => h) });
  const echoed = [small, big].filter((r) => bare(r.body).toLowerCase().includes(QK)).length + (J(none.body).includes('zzqx') ? 1 : 0);
  const inJournal = [QK, 'zzqx'].filter((q) => RJ.join('').toLowerCase().includes(q));
  const ECHO = anchored(RS_SRC, '      return res.json(gap && gap.file && page && Array.isArray(page.hits) ? { ...page, file: gap.file } : page);', '      return res.json({ ...page, query: String(req.query.search) });', 'echoes the query');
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
  const FILEONLY = MUT.load(SVC_REL, anchored(SVC_SRC, '    await joinResident(ref, page, query, { gap, first: !Number.isFinite(before), lineOwn, listFrom, rs, sid });\n', '', 'the file only'), 'file-only');
  const r = await svcOf(FILEONLY).searchPage(kref(), KF.fp, QK, { prefix: SIDKEY });
  const hs = g.hits || [], at = (id) => hs.findIndex((x) => x.id === id), line = (k) => (hs.find((x) => keyOf(x.id) === k) || {}).line;
  const p1 = hs[at(PEER1.id)], p2 = hs[at(PEER2.id)];
  ok(/^s\d+$/.test(keyOf(PEER1.id)) && p1 !== undefined && p2 !== undefined && p1.hubOnly === true && p2.hubOnly === true && at(PEER1.id) === 0 && at(PEER2.id) === at(SIDKEY + ':m:msg_e5d0000001') - 1
     && p1.line === line('m:msg_e5d0000002') && p2.line === line('m:msg_e5d0000001') && p1.index === KMM.messages.indexOf(PEER1) && p2.index === KMM.messages.indexOf(PEER2) && /lantern/.test(p2.preview),
    `two peer cards (no transcript record: ${keyOf(PEER1.id)}, ${keyOf(PEER2.id)}) found in the hub's list by the window's own extractor — the newest first, the other just newer than the shed answer it follows (its anchor line ${p2 && p2.line})`,
    hs.map((x) => [keyOf(x.id), x.line, x.index, x.hubOnly || false]));
  ok((r.hits || []).length === hs.length - 2 && !(r.hits || []).some((x) => x.hubOnly) && (r.hits || []).every((x) => !Number.isFinite(x.index)),
    `RED (a copy that searches the file only): ${(r.hits || []).length} hits, no peer card, no place in the hub's list`);
  // 主开发 r16180: TWO HITS OF ONE CARD — the file holds a stretch twice, the list begins at the second place and nothing says its line: a peer's card behind
  // that card stands where the LATER hit does
  const TW = maker(), CSIDT = 'e5e50000-0000-4000-8000-0000000a0011', SIDT = 'e5e50000-0000-4000-8000-0000000b0011';
  TW.person('who keeps the quay?'); TW.said('msg_e5d0000201', text('a lantern keeper')); TW.person('good'); TW.said('msg_e5d0000202', text('good indeed'));
  const half = TW.recs.length; TW.recs.push(...TW.recs.map((x) => JSON.parse(J(x))));
  const { fp: twice } = written(path.join(PROJ_REL, CSIDT + '.jsonl'), TW.recs), TMM = liveOf(TW.recs.slice(half), SIDT), PEERT = TMM.injectPeerCard({ fromName: 'a peer', text: 'a lantern from a peer', kind: 'peer' });
  ACTIVE.set(SIDT, { backend: 'claude', claudeSessionId: CSIDT, backendSessionId: CSIDT, host: null, cwd: CWD, _normalizer: TMM, _historyLoaded: true });
  try {
    const placed = async (TSm) => (await svcOf(TSm).searchPage({ backend: 'claude', sessionId: CSIDT, cwd: CWD, memo: {} }, twice, QK, { prefix: SIDT })).hits.map((h) => [h.line, h.index, h.hubOnly === true]);
    const OLDER = MUT.load(SVC_REL, anchored(SVC_SRC, 'if (k && (begins !== null || !lineOf.has(k))) lineOf.set(k, h.line);', 'if (k) lineOf.set(k, h.line);', 'the older hit\'s line kept'), 'older-line');   // stale-pins: kept — the red copy's own text
    const x = TMM.messages.findIndex((m) => keyOf(m.id) === 'm:msg_e5d0000201'), p = TMM.messages.indexOf(PEERT), t = await placed(require(path.join(REPO, SVC_REL))), o = await placed(OLDER);
    ok(x >= 0 && p > x && J(t) === J([[half + 1, p, true], [half + 1, x, false], [1, x, false]]) && J(o) === J([[half + 1, x, false], [1, p, true], [1, x, false]]),
      `two hits of one card: the peer's card behind it stands at the later one's line (${half + 1}); RED (the older hit's line kept): at the older one's (1), below the card it follows`, { t, o, x, p });
  } finally { ACTIVE.delete(SIDT); fs.rmSync(twice, { force: true }); }
  // …and in a Codex conversation, whose cards are named by their words: the same words typed three times, a first page that holds the newest of them alone
  const XT = codexMaker(), CSIDX = 'e5e50000-0000-4000-8000-0000000a0012', SIDX = 'e5e50000-0000-4000-8000-0000000b0012';
  for (const t of ['One.', 'Two.', 'Three.']) { XT.person('light the lantern'); XT.said(t); }
  const { fp: typed3 } = written('x3.jsonl', XT.recs), XMM = createMessageManager('codex', SIDX, { threadId: CSIDX }); XMM.convertHistory(XT.recs.map((x) => JSON.parse(J(x))));
  ACTIVE.set(SIDX, { backend: 'codex', backendSessionId: CSIDX, host: null, cwd: CWD, _normalizer: XMM, _historyLoaded: true });
  const asked = CX.transcriptSearchAsync;
  try {
    const newest = async (TSm) => { let one = null; CX.transcriptSearchAsync = async (...x) => { const a = await asked(...x); one = a.hits[0]; return { ...a, hits: a.hits.slice(0, 1) }; }; await svcOf(TSm).searchPage({ backend: 'codex', sessionId: CSIDX, cwd: CWD, memo: {} }, typed3, QK, { prefix: SIDX }); return one && one.index; };
    const BYID = MUT.load(SVC_REL, anchored(SVC_SRC, ' : c && /^h:/.test(cardKeyOf(c.id)) ? partOf(c.id) : null; };', ' : null; };', 'a record by its id alone'), 'record-by-id');
    const cards = XMM.messages.flatMap((m, i) => (m.role === 'user' && /lantern/.test(J(m.content)) ? [i] : [])), n = await newest(require(path.join(REPO, SVC_REL))), r1 = await newest(BYID);
    ok(cards.length === 3 && n === cards[2] && cards.slice(0, 2).includes(r1), 'the same words typed three times in a Codex conversation: the newest hit is the last card; RED (a record known by its id alone): an earlier one', { cards, n, r1 });
  } finally { CX.transcriptSearchAsync = asked; ACTIVE.delete(SIDX); fs.rmSync(typed3, { force: true }); }
  // …and in one that runs, read anew or not: each message's card bears the name of the wrapper's record (its first piece, else its whole), its line in the file the name of the program's own (row B-dec5)
  const XR = codexMaker(), CSIDR = 'e5e50000-0000-4000-8000-0000000a0013', SIDR = 'e5e50000-0000-4000-8000-0000000b0013', late = (r, s) => new Date(Date.parse(r.timestamp) + s * 1000).toISOString(), agents = (r) => r.payload.role === 'assistant';
  XR.person('go on'); for (const t of ['a lantern at one', 'light the lantern', 'light the lantern', 'light the lantern']) XR.said(t);
  const wrapped = (r, s, it = r.timestamp) => ({ ...r, timestamp: late(r, s), payload: { ...r.payload, item_id: `it_${it}`, thread_id: CSIDR, turn_id: 't1' } }), first = XR.recs.find(agents), piece = { timestamp: late(first, -0.4), type: 'event_msg', payload: { type: 'agent_message_delta', item_id: `it_${first.timestamp}`, delta: 'a lantern ' } };
  // …(in the file the fourth one holds a citation, which the program's screen leaves out)
  const cited = (r) => (r === XR.recs.at(-1) ? [{ type: 'output_text', text: 'light the lantern<cite>a note</cite>' }] : r.payload.content), { fp: runs } = written('runs.jsonl', XR.recs.map((r) => (agents(r) ? { ...r, payload: { ...r.payload, id: `msg_${r.timestamp}`, status: 'completed', content: cited(r) } } : r))), RMM = createMessageManager('codex', SIDR, { threadId: CSIDR });
  // the last one was said a moment ago, and the program has not written it yet
  RMM.convertHistory([...XR.recs.flatMap((r) => (r === first ? [piece, wrapped(r, 0.02)] : agents(r) ? [wrapped(r, 0.02)] : [r])), wrapped(XR.recs.at(-1), 5, 'unwritten')].map((x) => JSON.parse(J(x))));
  ACTIVE.set(SIDR, { backend: 'codex', backendSessionId: CSIDR, host: null, cwd: CWD, _normalizer: RMM, _historyLoaded: true });
  try {
    const found = async (TSm) => (await svcOf(TSm).searchPage({ backend: 'codex', sessionId: CSIDR, cwd: CWD, memo: {} }, runs, QK, { prefix: SIDR })).hits, place = (h) => [h.line, h.index === undefined ? 'no place' : h.index], linesOf = XR.recs.flatMap((r, i) => (agents(r) ? [i] : []));
    const cards = RMM.messages.flatMap((m, i) => (m.role === 'assistant' ? [i] : [])), [r, one, any] = [await found(require(path.join(REPO, SVC_REL))), await found(MUT.load(SVC_REL, anchored(SVC_SRC, '    if (nameless.length) {', '    if (false) {', 'one name alone'), 'one-name')), await found(MUT.load(SVC_REL, anchored(SVC_SRC, 'while (x >= 0 && Number(alike[x].ts) > h.ts + CLOCKS_MS) x--;', '', 'the last alike'), 'last-alike'))], byName = await found(MUT.load(SVC_REL, anchored(SVC_SRC, 'if (hits[0].nameInFile) return named;', '', 'judged once more'), 'judged-again'));
    const placed = (hs) => J(hs.filter((h) => h.index !== undefined).map(place).sort((a, b) => a[1] - b[1])), joined = (hs) => J(hs.filter((h) => h.nameInFile).map((h) => cards.indexOf(h.index)).reverse()), WANT = [[linesOf[0], cards[0]], [linesOf[1], cards[1]], [linesOf[2], cards[2]], [linesOf[2], cards[3]], [linesOf[2], cards[4]]];   // (the last two: found in the list alone, behind the line before them)
    ok(cards.length === 5 && placed(r) === J(WANT) && joined(r) === '[0,1,2]' && r.every((h) => !h.nameInFile || (keyOf(h.nameInFile) !== keyOf(h.id) && RMM.messages[h.index].id === h.id)), 'in a Codex conversation that runs each message is found once, at its card, under that card\'s name and with the one its line has; the one not written yet too', { hits: r.map((h) => [...place(h), h.id, h.nameInFile]), cards });
    ok(r.length === 6 && r.filter((h) => h.index === undefined).map((h) => h.line).join() === String(linesOf[3]), 'NAMED: one whose words differ in the file (a citation) takes no other\'s card: it stays beside its own, at no place', r.map(place));
    ok(one.length === 9 && one.filter((h) => h.index === undefined).length === 4 && joined(any) === '[0,2,3]' && placed(byName) !== J(WANT), 'RED (known by one name alone): each written one is found twice, once at no place; RED (of those alike the last, whenever it began): a line stands for a later message; RED (judged once more by the name three cards bear): so it does', { one: one.map(place), any: any.map(place), byName: byName.map(place) });
  } finally { ACTIVE.delete(SIDR); fs.rmSync(runs, { force: true }); }
  // …while a person's message takes no card but its own (the same words typed again wait for their line), and an agent's none that was begun more than half an hour before its line
  const XP = codexMaker(), CSIDP = 'e5e50000-0000-4000-8000-0000000a0014', SIDP = 'e5e50000-0000-4000-8000-0000000b0014';
  XP.person('bring the lantern'); XP.said('a lantern far off');
  const { fp: apart } = written('apart.jsonl', XP.recs.flatMap((r) => (r.payload.role === 'user' ? [{ ...r, payload: { ...r.payload, another: 1 } }] : agents(r) ? [{ ...r, timestamp: late(r, 1860), payload: { ...r.payload, status: 'completed' } }] : r.type === 'event_msg' ? [] : [r]))), PMM = createMessageManager('codex', SIDP, { threadId: CSIDP });
  PMM.convertHistory(XP.recs.map((x) => JSON.parse(J(x))));
  ACTIVE.set(SIDP, { backend: 'codex', backendSessionId: CSIDP, host: null, cwd: CWD, _normalizer: PMM, _historyLoaded: true });
  try {
    const taken = async (TSm) => { const { hits } = await svcOf(TSm).searchPage({ backend: 'codex', sessionId: CSIDP, cwd: CWD, memo: {} }, apart, QK, { prefix: SIDP }); return [hits.length, ...hits.filter((h) => h.nameInFile).map((h) => h.role)]; };
    const own = await taken(require(path.join(REPO, SVC_REL))), anyone = await taken(MUT.load(SVC_REL, anchored(SVC_SRC, "h.role !== 'user' && byHash(h.id)", 'byHash(h.id)', 'a person\'s too'), 'a-persons-too')), whenever = await taken(MUT.load(SVC_REL, anchored(SVC_SRC, 'SAID_WITHIN_MS = 30 * 60000;', 'SAID_WITHIN_MS = 3000 * 60000;', 'whenever it began'), 'whenever'));
    ok(J(own) === J([4]) && J(anyone) === J([3, 'user']) && J(whenever) === J([3, 'assistant']), 'NAMED: a person\'s message whose name differs, and an agent\'s begun 31 minutes before its line, stay beside their cards; RED (a person\'s too), RED (whenever it began): each takes one', { own, anyone, whenever });
  } finally { ACTIVE.delete(SIDP); fs.rmSync(apart, { force: true }); }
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
  OLD.file = await TSV.createTranscriptService({ activeSessions: new Map(), createSessionMessages: () => ({}), hosts: hostsOf(['transcript-op', 'gap-snap', 'gap-parts', 'read-once'], fileAns) })
    .searchPage({ backend: 'claude', sessionId: CSID, cwd: CWD, host: 'paired-a', memo: {} }, '\u0000device:paired-a', QK, { gap: { totalLines: 40 } });
  OLD.list = await TSV.createTranscriptService({ activeSessions: new Map(), createSessionMessages: () => ({}), hosts: hostsOf(['transcript-op', 'gap-snap', 'gap-parts', 'read-once'], listAns) })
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
  const cardEl = methodOf(SEEK_SRC, '    _searchCardEl(id, hit = null, landed = false) {', '\n  });\n}', { cardElOf: CS.cardElOf, placeCardOf: CS.placeCardOf, hitCardOf: CS.hitCardOf });
  const jumpOf = (SRC) => methodOf(SRC, '    async jumpToFileMatch(match) {', '    _scrollToNearestTs(', { cardElOf: CS.cardElOf });
  const HL = 2400, HT = T0 + 9999;
  const el = (d) => ({ dataset: d, isConnected: true });
  const SLAB = [el({ cardId: 'gap:u:' + U(91), line: String(HL - 1), ts: String(HT) }), el({ cardId: 'gap:m:msg_e5h0000001', line: String(HL), ts: String(HT + 4000) })];   // the line before (its time the hit's own), the hit's card
  const HIT = { id: `${SIDKEY}:m:msg_e5h0000001`, line: HL, ts: HT, role: 'assistant', preview: 'lantern' };
  const landWith = async (jump, first = []) => {   // `first`: what is drawn already
    const els = [...first];
    const v = { asked: [], landed: null, _teleported: false, _programmaticScroll: false, _jumpGuardTimer: null, _messageList: { querySelectorAll: () => els.slice() },
      _nearestElByTs: (ts) => { let best = null, d = Infinity; for (const e of els) { const x = Math.abs(Number(e.dataset.ts) - ts); if (x < d) { d = x; best = e; } } return best; },
      _tsOfRenderedEl: () => 0, _gapElForLine: (line) => els.find((e) => Number(e.dataset.line) === line) || null,
      _seekTeleport: async (line) => { v.asked.push(line); els.length = 0; els.push(...SLAB); v._teleported = true; return els[0]; },
      _scrollElStable: (e) => { v.landed = e; }, _reportVisibleTsRange() { }, _trace() { }, _searchCardEl: cardEl };
    const raf = globalThis.requestAnimationFrame; globalThis.requestAnimationFrame = (f) => setTimeout(f, 0);
    try { const got = await jump.call(v, HIT); clearTimeout(v._jumpGuardTimer); return { v, got }; } finally { if (raf) globalThis.requestAnimationFrame = raf; else delete globalThis.requestAnimationFrame; }
  };
  const real = jumpOf(SEEK_SRC);
  let M14 = anchored(SEEK_SRC, '    const byId = () => (match.id ? this._searchCardEl(match.id, match) : null);', '    const byId = () => null;', 'no id compare');
  M14 = anchored(M14, '    const target = byId() || (match.id ? this._searchCardEl(match.id, match, true) : this._nearestElByTs(match.ts)) || this._gapElForLine(line);', '    const target = byId() || this._nearestElByTs(match.ts) || this._gapElForLine(line);', 'the time neighbour');
  const g = await landWith(real), r = await landWith(jumpOf(M14));
  ok(typeof cardEl === 'function' && typeof real === 'function' && J(g.v.asked) === J([HL]) && g.got === SLAB[1] && g.v.landed === SLAB[1]
     && /let start = Math\.max\(0, line - 300\), r = null;/.test(SEEK_SRC) && /&startLine=\$\{start\}&count=600&whole=1/.test(SEEK_SRC) && /el\.dataset\.cardId = String\(msg\.id\)/.test(SEEK_SRC),
    `a hit past the window: the jump read asked round its line (${g.v.asked.join()}: E4's \`startLine\` 300 above, whole=1), then the card whose id equals the hit's (gap:… against ${SIDKEY.slice(0, 8)}…: the record part) — landed on it, not its time neighbour`);
  ok(r.got === SLAB[0], 'RED (the release\'s landing, by time): the card nearest the hit\'s time — the line before it, not the hit');
  // 主开发 r16180: a card of the hit's name is drawn from ANOTHER LINE (the file holds that stretch twice): the hit's own place is read all the same
  const TWIN = el({ cardId: 'gap:m:msg_e5h0000001', line: String(HL + 2000), ts: String(HT + 90000) }), tw = await landWith(real, [TWIN]), twRed = await landWith(jumpOf(anchored(SEEK_SRC, '    const byId = () => (match.id ? this._searchCardEl(match.id, match) : null);', '    const byId = () => (match.id ? this._searchCardEl(match.id) : null);', 'the drawn card by its name alone')), [TWIN]);   // stale-pins: kept — the red copy's own text
  ok(J(tw.v.asked) === J([HL]) && tw.got === SLAB[1] && twRed.v.asked.length === 0 && twRed.got === TWIN, 'a card of the same name drawn from another line of the file: the hit\'s own place is read and landed on; RED (by the name alone): the press lands on the other place', { asked: tw.v.asked, red: twRed.v.asked });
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
      _gapQueryBase: () => 'q=1', _gapSidQ: () => '', _atQ: () => '', _trace() { }, _traceExpect() { }, _beginHistoryLoad: () => () => { }, _stopGapSettle() { }, _clearWheelCarry() { }, _setStableHeights() { },   // the jump read's stamp words (E7 step one): no session, the road off
      _installSeekSentinel: () => ({}), _forgetOlder() { }, _setPinned() { }, _scrollBtn: { classList: { remove() { } } }, _toListPx: (x) => x, _scheduleAxSync() { }, _showHistoryStatus() { }, _noteUserNav() { },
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
    const v = { _canPaginate: true, _gapMinimapActive: false, _gapMinimapLoading: false, _disposed: false, _gapProbeFailed: null, sentinel: 0, _gapQueryBase: () => 'backend=claude', _gapSidQ: () => '', _atQ: () => '',   // the map's ask carries E7 step one's road word: off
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
    // r9484: the MANY word — more cards than one ask answers (the heavy suite's «… — searching older…» picture holds the SECOND page)
    const many1 = found.many, many2 = askWith(TS, P.fp, 'claude', PLANT_WORDS.many, { from: many1.cursor });   // the first ask: ⑯'s own (every planted word)
    ok(P.hits.many.length === PLANT_MANY && PLANT_MANY > TS.SEARCH_HITS && P.hits.many.every((h) => h.at < tail) && many1.ids.length === TS.SEARCH_HITS && J(many1.ids.concat(many2.ids).map(keyOf)) === J(want('many')) && many1.notSearched.length === 0 && many2.notSearched.length === 0,
      `the MANY word «${PLANT_WORDS.many}»: ${P.hits.many.length} cards, all in the part not resident — the first ask answers ${many1.ids.length} (the ask's ${TS.SEARCH_HITS}), the next from its cursor the other ${many2.ids.length}, newest first: the page asks a second page`,
      { first: many1.ids.length, second: many2.ids.length, want: P.hits.many.length });
    ok(L === P.hits.en[0].at && L >= 300 && before300 > 4 * 1048576 && /const RANGE_BYTES = 4 \* 1024 \* 1024/.test(SVC_SRC) && /let start = Math\.max\(0, line - 300\), r = null;/.test(read('src/lib/chat-view-seek.js')),
      `the deep hit (line ${L}, the English word's oldest): the 300 lines before it hold ${before300} bytes — past the 4 MiB page E4's jump read keeps from its start (src/transcript-service.js RANGE_BYTES): its landing is the hard one`);
  } finally { fs.rmSync(P.fp, { force: true }); }   // ~38 MiB out of the scratch folder at once
}

// ══ THE FOLLOW (主开发 r9484): the two musts, (a)–(e), and the legs the third reader found missing ══
/** a method read out of a source (a mixin's `name(` or `async name(` head up to the next head), its free names handed in */
const fnOf = (SRC, head, next, free = {}) => {
  const a = SRC.indexOf(head), b = a < 0 ? -1 : SRC.indexOf(next, a);
  if (a < 0 || b < 0) return null;
  const src = SRC.slice(a, b).trim().replace(/,$/, '').replace(/^async (\w+)\(/, 'async function $1(').replace(/^(\w+)\(/, 'function $1(');
  const names = Object.keys(free);
  try { return new Function(...names, `return (${src});`)(...names.map((k) => free[k])); } catch { return null; }
};
const svcWith = (TSm, hosts = null) => TSm.createTranscriptService({ activeSessions: ACTIVE, createSessionMessages: (sh) => new SS.SessionMessages(sh, undefined, {}), hosts });
/** a stand-in pool whose FIRST search step is held until `release()` (the gap info and every later step pass) */
const heldPool = () => {
  let release = null, searches = 0;
  const gate = new Promise((r) => { release = r; });
  const pool = standIn(async (n) => { const c = pool.calls[n - 1]; if (c && c.op === 'search' && ++searches === 1) await gate; });
  return { pool, release: () => release(), searches: () => searches };
};
/** a bounded wait on a condition, counted in turns (never a clock judged) */
const until = async (cond, turns = 200) => { for (let i = 0; i < turns && !cond(); i++) await sleep(2); return !!cond(); };
/** the route asked without awaiting its answer: the response stand-in keeps its listeners (`fire` = the asker hangs up) */
const GETbg = (handle, query) => {
  const res = fakeRes(), ons = {};
  res.on = (ev, fn) => { (ons[ev] = ons[ev] || []).push(fn); return res; };
  res.fire = (ev) => { for (const f of ons[ev] || []) f(); };
  return { res, done: Promise.resolve(handle({ query, socket: {}, on() { } }, res)) };
};
const q8 = (o = {}) => ({ backend: 'claude', backendSessionId: CSID, cwd: CWD, sid: SIDKEY, ...o });
const P2 = { hits: [hitP(2, 20), hitP(1, 10)], covered: [0, 30], notSearched: [], more: false, before: null };
/** the page's search over a stand-in fetch answering `answers` in turn (the last again and again) */
const pageScene = async (CSm, answers, own = {}) => {
  const cs = pageOf(CSm, own), urls = [], said = [];
  await withFetch(async (u) => { urls.push(urlOf(u)); said.push(cs._searchStatus.textContent); return answer(answers[Math.min(urls.length, answers.length) - 1]); }, () => cs._executeSearch('lantern'));
  return { cs, urls, said, final: cs._searchStatus.textContent, befores: urls.map((x) => x.searchParams.get('before')) };
};
const SPAN_WORDS = 'Not searched: lines 1–… (could not be read just now)';
const noBare = (x) => !x.said.concat(x.final).some((w) => w === 'No results');
let AGAIN_ANSWER = null;   // ⑰'s hub answer (the first ask that walked nothing), read again by ⑲

console.log('§⑰ NOT READ IS NEVER EMPTY ON THE FIRST ASK (主开发 r9484 MUST 1): the lane still builds its line index when the ask\'s time runs out');
SECT.push(['⑰', Date.now()]);
{
  // a stand-in pool whose every answer is the folds' «more» (`__foldMore`: the search lane's OWN line index still being built), each given
  // when the wait the driver hands the lane is over — the ask's time runs out with no step walked. The ask's time handed is the walk's own
  // step bound (src/transcript-search.js STEP.ms): the product's number, never a clock judged here
  const building = () => { const P = { calls: 0, call: async (op, payload, opts) => { P.calls++; await sleep(Math.max(1, Number(opts && opts.waitMs) || 1)); return { __foldMore: { at: P.calls } }; } }; return P; };
  const firstAsk = async (CXm) => { const P = building(); CXm._setTranscriptPoolForTest(P); try { return { r: await ask(CXm, CF.fp, 'claude', 'lantern', { ms: TS.STEP.ms }), calls: P.calls }; } finally { CXm._setTranscriptPoolForTest(standIn()); } };
  const g = await firstAsk(CX);
  const r = await firstAsk(MUT.load(CX_REL, anchored(CX_SRC, '  else if (top == null && cursor == null && !signal.aborted) {', '  else if (false) {', "today's line: more with no before, nothing said"), 'more-unsaid'));
  AGAIN_ANSWER = g.r;
  ok(J(g.r.notSearched) === J([{ from: 0, to: null, why: 'deadline' }]) && g.r.more === true && g.r.before === null && g.r.covered === null && g.r.hits.length === 0,
    `a first ask whose every answer was the line index's «more» until its time ran out (${g.calls} answer(s)): nothing walked, and SAID — ${J(g.r.notSearched)}, \`more\` ${g.r.more}, \`before\` ${g.r.before}: the page asks the first page again`, g.r);
  ok(r.r.notSearched.length === 0 && r.r.more === true && r.r.before === null && r.r.covered === null,
    `RED (today's line): \`more\` true, \`before\` ${r.r.before} and NOTHING said — a page reading it as the end says «No results» for a file nobody read`, r.r);
  const a1 = await pageScene(CS, [g.r, g.r, P2]);   // asked again twice, then the walk answers
  const a2 = await pageScene(CS, [g.r]);            // never walked: past AGAIN_MAX the page stops, the span stays said, Enter offered
  const a3 = await pageScene(CS, [r.r, P2]);        // the release's hub answer (no span): the page names the whole file not searched meanwhile
  const RULE = await bundleSearch(anchored(CS_SRC, '        const again = !!(data && data.more) && !Number.isFinite(data && data.before);', '        const again = false;', 'the page rule at :265: `more` with no number is the end'));
  const a3r = await pageScene(RULE, [r.r, P2]);
  const going0 = `0 found for «lantern» — searching older… · ${SPAN_WORDS}`;
  ok(a1.urls.length === 3 && a1.befores.every((b) => b === null) && a1.said[1] === going0 && a1.said[2] === going0 && a1.final === '1/2' && noBare(a1),
    `the page asks the FIRST page again while the hub has walked nothing (${a1.urls.length} asks, every one with no \`before\`), saying meanwhile «${a1.said[1]}»; the walk's answer then: «${a1.final}» — never «No results»`, { said: a1.said, final: a1.final });
  ok(CS.AGAIN_MAX === 6 && a2.urls.length === 1 + CS.AGAIN_MAX && a2.befores.every((b) => b === null) && a2.cs._pages.stalled === true && a2.final === `No line of the file searched yet · ${SPAN_WORDS} · Press Enter to search again` && noBare(a2),
    `a hub that never walks: the first ask and AGAIN_MAX (${CS.AGAIN_MAX}) more in a row, then it stops — «${a2.final}»`, { asks: a2.urls.length, final: a2.final });
  ok(a3.urls.length === 2 && a3.said[1] === going0 && a3.final === '1/2' && noBare(a3) && a3r.urls.length === 1 && a3r.final === 'No results',
    `a hub answer with \`more\` and no number and no span (the release's line): the page still asks again and says the whole file not searched meanwhile («${a3.said[1]}»); RED (the page rule at :265, \`more\` with no number read as the end): ${a3r.urls.length} ask, «${a3r.final}»`, { a3: a3.said, a3r: a3r.final });
  // r9687 (b): AN OLDER PAGE THAT WALKS NOTHING — the hub's own answer to an older ask (`before` 40) whose every step answer was the line
  // index's «more»: its `before` back, `more` true, nothing covered. The page asks it again SHARING AGAIN_MAX with the first ask, then
  // stops with the lines below 40 said not searched, and Enter searches again
  const olderAsk = async () => { const P = building(); CX._setTranscriptPoolForTest(P); try { return await ask(CX, CF.fp, 'claude', 'lantern', { ms: TS.STEP.ms, before: 40 }); } finally { CX._setTranscriptPoolForTest(standIn()); } };
  const STILL = await olderAsk();
  const FIRST40 = { hits: [hitP(5, 50)], covered: [40, 60], notSearched: [], more: true, before: 40 };
  const END40 = { hits: [], covered: [0, 40], notSearched: [], more: false, before: null };   // the stand-in's own end: a red copy is never left asking here
  const CAPB = 3 * CS.AGAIN_MAX;
  const stillScene = async (CSm) => {
    const cs = pageOf(CSm), urls = [], said = [];
    await withFetch(async (u) => { const x = urlOf(u); urls.push(x); said.push(cs._searchStatus.textContent); return answer(x.searchParams.get('before') == null ? FIRST40 : urls.length > CAPB ? END40 : STILL); }, () => cs._executeSearch('lantern'));
    return { cs, asks: urls.length, said, stalled: !!(cs._pages && cs._pages.stalled), final: cs._searchStatus.textContent, befores: urls.map((x) => x.searchParams.get('before')) };
  };
  const STILLR = await bundleSearch(anchored(CS_SRC, '        const still = !again && before != null && !!(data && data.more) && data.before === before;', '        const still = false;', "today's older page: asked again with no bound"));
  const b1 = await stillScene(CS), b1r = await stillScene(STILLR);
  const SPAN40 = 'Not searched: lines 1–40 (could not be read just now)';
  const eUrls = [];   // Enter in the stopped state: a new search, from the first page
  b1.cs._input.value = 'lantern';
  await withFetch(async (u) => { eUrls.push(urlOf(u)); return answer(P2); }, async () => { b1.cs._enterPressed(1); await until(() => eUrls.length >= 1 && !!b1.cs._pages && !b1.cs._pages.going && !b1.cs._searching, 50); });
  ok(STILL.more === true && STILL.before === 40 && STILL.covered === null && STILL.hits.length === 0
     && b1.asks === 2 + CS.AGAIN_MAX && J(b1.befores) === J([null, ...Array(1 + CS.AGAIN_MAX).fill('40')]) && b1.said[2] === `1/1 for «lantern» — searching older… · ${SPAN40}`
     && b1.stalled === true && b1.final === `1/1 · ${SPAN40} · Press Enter to search again` && eUrls.length === 1 && eUrls[0].searchParams.get('before') === null,
    `(b) an older page that walks nothing (the hub's answer: \`before\` ${STILL.before} back, \`more\` ${STILL.more}): its ask and AGAIN_MAX (${CS.AGAIN_MAX}) more, then it stops — «${b1.final}»; Enter asks the first page again`, { asks: b1.asks, befores: b1.befores, final: b1.final, enter: eUrls.length });
  ok(b1r.asks === CAPB + 1 && b1r.stalled === false && !/Press Enter/.test(b1r.final),
    `RED (today's older page, no bound of its own): asked ${b1r.asks} times — only the stand-in's end stopped it («${b1r.final}»)`, { asks: b1r.asks, final: b1r.final });
  // r9687 (c): THE WORDS AFTER THE LAST RE-ASK when not one line was walked (⑰'s hub that never walks): «No line of the file searched yet», the span
  // and Enter — never «No results in what was searched»; a page that walked and found nothing keeps those words (⑬)
  const NOWORDS = await bundleSearch(anchored(CS_SRC, "  if (!n && !searched) return [t('No line of the file searched yet'), old, ns, ...end].filter(Boolean).join(' · ');   // r9687 (c): not one line walked (every answer «ask again»): never «No results in what was searched»\n", '', 'the words as they were'));
  const c1r = await pageScene(NOWORDS, [AGAIN_ANSWER]);
  const NSY = 'No line of the file searched yet', zhC = read('src/lib/i18n-zh.js'), jaC = read('src/lib/i18n-ja.js');
  ok(a2.final.startsWith(`${NSY} · `) && !a2.final.includes('No results') && zhC.includes(J(NSY) + ':') && jaC.includes(J(NSY) + ':'),
    `(c) stopped past AGAIN_MAX with not one line walked: «${a2.final}» (its zh and ja rows)`, a2.final);
  ok(c1r.final === `No results in what was searched · ${SPAN_WORDS} · Press Enter to search again`, `RED (the words as they were): «${c1r.final}» — when nothing was searched`, c1r.final);
}

console.log('§⑱ A HIT THAT DOES NOT LAND (主开发 r9484 MUST 2, (d)): the card list for a paired machine\'s file with no gap; a hit not shown is SAID, never a neighbour');
SECT.push(['⑱', Date.now()]);
{
  const devCalls = [];
  const hostsOf = (caps, answers) => ({ deviceBounded: async () => ({ connect: async () => ({ info: { capabilities: caps } }), transcriptOp: async (m) => { devCalls.push(m); return answers[m]; } }) });
  const UK = U(78);
  const ANS = { searchIndexed: { matches: [{ index: 4, id: 'gap:u:' + UK, type: 'user', preview: 'lantern' }, { index: 9, id: 'gap:m:msg_e5d0000301', type: 'assistant', preview: 'lantern' }], total: 10 },
    searchFull: { matches: [{ line: 3, ts: 1, role: 'user', preview: 'lantern', key: 'u:' + UK }, { line: 9, ts: 2, role: 'assistant', preview: 'lantern', key: 'm:msg_e5d0000301' }], truncated: false } };
  const dref = () => ({ backend: 'claude', sessionId: CSID, cwd: CWD, host: 'paired-c', memo: {} });
  const devSvc = (TSm) => TSm.createTranscriptService({ activeSessions: new Map(), createSessionMessages: () => ({}), hosts: hostsOf(['transcript-op', 'gap-snap', 'gap-parts', 'read-once'], ANS) });
  devCalls.length = 0;
  const g = await devSvc(require(path.join(REPO, SVC_REL))).searchPage(dref(), '\u0000device:paired-c', QK, { gap: null });
  const gCalls = devCalls.splice(0);
  const FILEROAD = MUT.load(SVC_REL, anchored(SVC_SRC, '    if (fp && isDeviceHandle(fp) && gap) {', '    if (fp && isDeviceHandle(fp)) {', 'the file road for every device conversation'), 'file-road');   // stale-pins: kept (the release's line: a red copy writes it)
  const r = await devSvc(FILEROAD).searchPage(dref(), '\u0000device:paired-c', QK, { gap: null });
  const rCalls = devCalls.splice(0);
  ok(g.oldWay === true && g.oldRoad === 'list' && J(g.hits.map((h) => h.index)) === J([9, 4]) && g.more === false && J(gCalls) === J(['searchIndexed']),
    `a paired machine that serves the family, its file with NO gap: the card list (the release's road), its hits with their index (${g.hits.map((h) => h.index).join(', ')}) — landed in the window; the agent asked ${gCalls.join(', ')}`);
  ok(r.oldRoad === 'file' && r.hits.length === 2 && r.hits.every((h) => !Number.isFinite(h.index)) && rCalls.includes('searchFull'),
    `RED (the file road for every device conversation): ${r.hits.length} hits with a line and NO index — their jump read asks a gap the file does not have`);
  // the page's landing (the REAL _jumpToSearchResult) of a hit with no index
  const HITX = { id: `${SIDKEY}:m:msg_e5h0000009`, line: 88, ts: T0 + 88, role: 'assistant', preview: 'lantern' };
  const other = { dataset: { cardId: 'gap:m:msg_e5h000000a', line: '88' }, isConnected: true };
  const landScene = async (CSm, { jump = null, miss = null, hit = HITX, drawnAfter = [] } = {}) => {
    const seen = []; let drawnNow = [], jumped = 0;
    const cs = pageOf(CSm, { real: true, _messageList: { querySelectorAll: () => drawnNow }, _serverSearchResults: [hit], _searchResultIdx: 0, _expandEl() { }, _onNav: () => { },
      _revealInEl: (e) => seen.push(['in', e]), _revealNearest: (e) => seen.push(['near', e]), _jumpToFileMatch: async () => { jumped++; drawnNow = drawnAfter; return jump; }, _jumpMissOf: () => miss });
    await cs._jumpToSearchResult(0);
    return { seen: seen.map(([k, e]) => [k, e && e.dataset ? e.dataset.cardId : e]), status: cs._searchStatus.textContent, jumped };
  };
  const e1 = await landScene(CS, { miss: 'empty' }), e2 = await landScene(CS, { miss: 'read' }), e3 = await landScene(CS, {}), e4 = await landScene(CS, { hit: { id: HITX.id, ts: HITX.ts, role: 'assistant', preview: 'lantern' } });
  // today's fallback (the release of this unit): neither the no-card line nor (d)'s sentence — the nearest highlight revealed, nothing said
  const NEAR = await bundleSearch(anchored(anchored(CS_SRC, "      if (!el) { if (results === this._serverSearchResults) this._sayLandMiss((typeof this._jumpMissOf === 'function' && this._jumpMissOf()) || 'none'); return; }   // its search still the bar's\n", '', "today's fallback: the nearest highlight revealed"), "      if (hit.id && results === this._serverSearchResults) this._sayLandMiss('other-card');", '      void 0;', "today's fallback: no sentence"));
  const e1r = await landScene(NEAR, { miss: 'empty' });
  const W1 = 'This result could not be shown', W2 = 'was not found where the jump landed';
  const saysNone = (x) => !String(x.status).includes(W1) && !String(x.status).includes(W2);   // a red says no landing sentence (its status may stay unrendered)
  ok(J(e1.seen) === '[]' && e1.status === `1/1 · ${W1}: this window cannot open that part of the conversation` && e2.status === `1/1 · ${W1}: the conversation history could not be read` && e3.status === `1/1 · ${W1}` && J(e2.seen) === '[]' && J(e3.seen) === '[]'
     && e4.jumped === 0 && J(e4.seen) === '[]' && e4.status === `1/1 · ${W1}: its place in the conversation is not known`,
    `a hit with no index whose jump drew no card: NOTHING revealed, one sentence in the bar, its cause when the view knows it — «${e1.status}» · «${e2.status}» · «${e3.status}»; a hit naming no line: «${e4.status}»`, { e1, e2, e3, e4 });
  ok(J(e1r.seen) === J([['near', null]]) && saysNone(e1r), `RED (today's fallback): the nearest highlight revealed as the hit (_revealNearest(null)), nothing said («${e1r.status}»)`, e1r);
  // (d): the jump landed, but no drawn card's id equals the hit's
  const d1 = await landScene(CS, { jump: other, drawnAfter: [other] });
  const SILENT = await bundleSearch(anchored(CS_SRC, "      if (hit.id && results === this._serverSearchResults) this._sayLandMiss('other-card');", '      void 0;', 'the id compare failing in silence'));
  const d1r = await landScene(SILENT, { jump: other, drawnAfter: [other] });
  ok(J(d1.seen) === J([['near', 'gap:m:msg_e5h000000a']]) && d1.status === '1/1 · The message of this result was not found where the jump landed, so the nearest match is shown' && J(d1r.seen) === J(d1.seen) && saysNone(d1r),
    `(d) the jump landed where no drawn card's id equals the hit's: the nearest match shown AND said — «${d1.status}»; RED (the release of this unit): the same card shown, «${d1r.status}» — nothing said`, { d1, d1r });
  // 主开发 r16099: a jump into a message begun above its page: the page keeps the later parts under ids of its own (`@L<its first line>`), so the hit's card
  // is the one of its message at its own line; the same message's card at another line is a neighbour, and said
  {
    const HIT3 = { ...HITX, id: `${HITX.id}.3` }, partAt = (line) => ({ dataset: { cardId: 'gap:m:msg_e5h0000009@L20.1', line: String(line) }, isConnected: true }), here = partAt(88), off = partAt(90), two = { dataset: { cardId: 'gap:m:msg_e5h0000009@L20', line: '88' }, isConnected: true };
    const BYID = await bundleSearch(anchored(CS_SRC, 'hit.id ? hitCardOf(this._messageList, hit) : null;', 'hit.id ? cardElOf(this._messageList, hit.id) : null;', 'by the id alone'));   // stale-pins: kept — the red copy's own text
    const i1 = await landScene(CS, { hit: HIT3, jump: here, drawnAfter: [here] }), i2 = await landScene(CS, { hit: HIT3, jump: off, drawnAfter: [off] }), i3 = await landScene(CS, { hit: HIT3, jump: other, drawnAfter: [other] }), i4 = await landScene(CS, { hit: HIT3, jump: two, drawnAfter: [two, here] }), i1r = await landScene(BYID, { hit: HIT3, jump: here, drawnAfter: [here] });
    ok(J(i1.seen) === J([['in', here.dataset.cardId]]) && saysNone(i1) && J(i2.seen) === J([['near', off.dataset.cardId]]) && i2.status.includes(W2) && J(i3.seen) === J([['near', other.dataset.cardId]]) && i3.status.includes(W2) && J(i4.seen) === J([['near', two.dataset.cardId]]) && i4.status.includes(W2)
       && J(i1r.seen) === J([['near', here.dataset.cardId]]) && i1r.status.includes(W2),
      `a hit inside a long message, landed on at its own line under the page's own id: its words shown in it, nothing said («${i1.status}»); another line's part, another message, or two cards of that one line: said; RED (by the id alone): «${i1r.status}» though the hit's own card stands there`, { i1, i2, i3, i4, i1r });
  }
  // 主开发 r16180: TWO PLACES OF THE FILE ARE TWO CARDS — a program started again writes a stretch of its conversation once more, ids and all: a search finds
  // both, the bar keeps both, and a press lands on the card of the hit's own place
  {
    const TWICE = maker(), SAY = 'msg_e5t0000001', idAt = (p, line = null) => `${p}:m:${SAY}${line === null ? '' : `@L${line}`}`;
    TWICE.person('what is on the quay?'); TWICE.said(SAY, text('A lantern on the quay.')); TWICE.person('and behind it?'); TWICE.said('msg_e5t0000002', text('Rope.'));
    TWICE.recs.push(...TWICE.recs.map((x) => JSON.parse(J(x))));
    const { fp } = written('twice.jsonl', TWICE.recs), BYNAME = MUT.load(TS_REL, anchored(TS_SRC, 'const placeKey = (h) => `${h.id}@${h.line}`;', 'const placeKey = (h) => String(h.id);', 'a hit by its name alone'), 'place-by-name');
    const found = askWith(TS, fp, 'claude', 'lantern on'), foundRed = askWith(BYNAME, fp, 'claude', 'lantern on');
    ok(J(found.at) === J([`5 ${idAt(PREFIX)}`, `1 ${idAt(PREFIX)}`]) && J(foundRed.at) === J([`5 ${idAt(PREFIX)}`]), 'a stretch written twice: the words are found at both places, each with its line; RED (once by its name): the first place is not found', { found: found.at, red: foundRed.at });
    // …and a card that two steps of one ask meet (a call whose words its result says again) is answered once: the hub tells each step what it has, by name and line
    const MET = maker(); MET.person('raise it'); MET.said('msg_e5t0000003', call('toolu_e5t0000001', 'turn the winch')); for (let k = 0; k < 4; k++) MET.person(`a long note ${k} ${'n'.repeat(6000)}`); MET.result('toolu_e5t0000001', 'the winch turns');
    const met = written('met-twice.jsonl', MET.recs).fp, stepped = async (CXm) => { const P = standIn(); CXm._setTranscriptPoolForTest(P); try { const r = await ask(CXm, met, 'claude', 'winch', { chunk: 4096, step: { bytes: 4096, ms: 600000 } }); return { steps: P.calls.length, at: r.hits.map((h) => `${h.line} ${h.id}`) }; } finally { CXm._setTranscriptPoolForTest(standIn()); } };
    const metOnce = await stepped(CX), metTwice = await stepped(MUT.load(CX_REL, anchored(CX_SRC, 'seen: out.hits.map(TS.placeKey)', 'seen: out.hits.map((h) => h.id)', 'what was found, by its name alone'), 'seen-by-name')), WINCH = `1 ${PREFIX}:t:toolu_e5t0000001`;
    ok(metOnce.steps > 1 && J(metOnce.at) === J([WINCH]) && J(metTwice.at) === J([WINCH, WINCH]), `a card two steps of one search meet is told once (${metOnce.steps} steps); RED (the hub hands the steps the plain names): twice`, { metOnce, metTwice });
    const two = [5, 1].map((line) => ({ id: idAt('gap'), line, ts: T0 + line, role: 'assistant', preview: 'A lantern on the quay.' }));
    const kept = async (CSm) => { const b = pageOf(CSm); await withFetch(async () => answer({ hits: two, covered: [0, 8], notSearched: [], more: false, before: null, windowFrom: 4 }), () => b._executeSearch('lantern')); return b._serverSearchResults.map((h) => [h.line, h.from]); };
    const bar = await kept(CS), barRed = await kept(await bundleSearch(anchored(CS_SRC, 'k = name && !data.oldWay && !Number.isFinite(h.index) && Number.isFinite(h.line) ? `${name}@${h.line}` : name;', 'k = name;', 'the bar by the name alone')));
    ok(J(bar) === J([[5, 4], [1, 4]]) && J(barRed) === J([[5, 4]]), 'the bar keeps both, each with the line the window\'s list begins at; RED (by the name alone): one', { bar, barRed });
    // what is drawn: the first place and the second one on pages read by line (under the page's own names, or the conversation's), the window's card (it says no line)
    const card = (id, line = null, own = 'cardId') => ({ dataset: { [own]: id, ...(line === null ? {} : { line: String(line) }) }, isConnected: true }), says = (el) => (el ? `${el.dataset.line || 'the window\'s'} ${el.dataset.cardId || el.dataset.msgId}` : null);
    const first = card(idAt('gap'), 1), second = card(idAt('gap'), 5), named = card(idAt(SIDKEY, 1), 1), later = card(idAt(SIDKEY), 5), numbered = card(`${idAt('gap')}.1`, 5), besides = card(`${idAt('gap')}.2`, 5), moved = Object.assign(card(idAt('gap'), 9), { _lineFile: 'f:before' }), learned = card(idAt(SIDKEY), 7, 'msgId'), win = card(idAt(SIDKEY), null, 'msgId'), hit = (line, x = {}) => ({ id: idAt('gap'), line, ...x });
    const CASES = [['the first place, under the name with its line', hit(1), [named, later], named], ['the second one beside it', hit(5), [named, later], later], ['one the hub named by its place', hit(1, { id: idAt(SIDKEY, 1) }), [win, named], named],
      ['a view\'s hit above the line its window begins at', hit(1, { from: 4 }), [win, first], first], ['a view\'s hit the window holds', hit(5, { index: 1, from: 4 }), [first, win], win], ['the second of two of one name', hit(5), [first, second], second],
      ['the old way\'s hit, whose line is its match\'s', hit(7, { oldWay: true }), [second], second], ['no card of its line stands there: by its name', hit(2), [second], second],
      ['one page holds both and numbered the second itself', hit(5), [first, numbered], numbered], ['…and the first of them', hit(1), [first, numbered], first], ['two cards of its line, neither of its name', hit(5), [first, numbered, besides], null],
      ['a card read from another file, its line that file\'s', hit(5, { file: 'f:here' }), [moved], moved], ['a hit the list holds, its line its card\'s own, beside a page\'s card of another line', hit(5, { index: 1, lineOwn: true }), [first, second], second]];
    const lands = (CSm) => CASES.map(([, h, els]) => says(CSm.hitCardOf({ querySelectorAll: () => els }, h))), want = CASES.map((c) => says(c[3])), got = lands(CS);
    const LOOSE = await bundleSearch(anchored(CS_SRC, '  if (!hit || hit.oldWay || hit.hubOnly) return false;\n', '  return false;\n', 'a landing by the name alone')), red = lands(LOOSE);
    ok(J(got) === J(want), `${CASES.length} presses over a stretch drawn twice, each on the card of its hit's own place`, CASES.map(([what], i) => [what, got[i], want[i]]).filter((x) => x[1] !== x[2]));
    ok(J(CASES.map((c) => c[0]).filter((_, i) => red[i] !== want[i])) === J([CASES[3][0], CASES[4][0], CASES[5][0], CASES[8][0], CASES[10][0], CASES[12][0]]), 'RED (by the name alone): a view\'s hits and the second of two land on the other place', red);
    const redO = lands(await bundleSearch(anchored(CS_SRC, 'known && el.dataset.msgId == null && (hit.lineOwn === true ? l !== hit.line : l < from)', 'known && el.dataset.msgId == null && l < from', 'a held hit\'s own line not read')));   // stale-pins: kept — the red copy's own text
    ok(J(CASES.map((c) => c[0]).filter((_, i) => redO[i] !== want[i])) === J([CASES[12][0]]), 'RED (a held hit\'s own line not read): it lands on the page\'s card of the other place', redO);
    const ONLYL = await bundleSearch(anchored(CS_SRC, 'lineIn(el, hit) === hit.line && messageOf', '/@L\\d/.test(el.dataset.cardId) && lineIn(el, hit) === hit.line && messageOf', 'only a name that says its line')), redL = lands(ONLYL);
    const placed = (CSm) => [[hit(5), [first, numbered]], [hit(5, { index: 1 }), [first, numbered]], [hit(5, { file: 'f:here' }), [moved]], [hit(2), [second]], [hit(5, { index: 1, lineOwn: true }), [learned]]].map(([h, els]) => says(CSm.placeCardOf({ querySelectorAll: () => els }, h)));
    ok(J(CASES.map((c) => c[0]).filter((_, i) => redL[i] !== want[i])) === J([CASES[8][0], CASES[10][0]]), 'RED (a page\'s own number not read as the message\'s): the second place lands on the first', redL);
    const NOFILE = await bundleSearch(anchored(CS_SRC, ' && !(el._lineFile && hit.file && el._lineFile !== hit.file) ?', ' ?', 'a line of another file read as the hit\'s'));
    const ALLEL = await bundleSearch(anchored(CS_SRC, 'known && el.dataset.msgId == null && (', 'known && (', 'the window\'s own card asked its line'));
    ok(J(placed(CS)) === J([says(numbered), says(first), says(moved), null, says(learned)]) && J(placed(NOFILE)) === J([says(numbered), says(first), null, null, says(learned)]), 'before a jump: the card of the hit\'s own place or none; a hit the list holds, whose line may be its match\'s, goes by its name; a card read from another file by its name (RED: its line read as this file\'s, and it is not found)', [placed(CS), placed(NOFILE)]);
    ok(J(placed(ALLEL)) === J([says(numbered), says(first), says(moved), null, null]), 'the window\'s own card is known by the hit\'s place in the list, whatever line it learned; RED (asked its line): the card in view is not found', placed(ALLEL));
    // THE PRESS ITSELF (the real _jumpToSearchResult), the other place's card standing in the pane: before it, for a hit past the window and for one the list
    // holds whose road by line is closed; and on the page that road brings
    const inList = hit(5, { index: 1, lineOwn: true }), PRESSES = [[hit(1), false, [second], [first, second]], [inList, true, [], [first, second]], [inList, false, [first], [first, win]]];
    const presses = async (CSm) => {
      const out = [];
      for (const [h, open, before, after] of PRESSES) {
        const did = []; let now = before;
        const cs = pageOf(CSm, { real: true, _messageList: { querySelectorAll: () => now }, _serverSearchResults: [{ ...h }], _searchResultIdx: 0, _expandEl() { }, _onNav: () => { }, _historyAtOpen: () => open, _getWindowBounds: () => ({ windowStart: 100, windowEnd: 150 }),
          _revealInEl: (e) => did.push(says(e)), _revealNearest: (e) => did.push(`near ${says(e)}`), _jumpToIndex: async () => { did.push('by place'); now = after; }, _jumpToFileMatch: async (m) => { did.push(m.held ? 'by line, held' : 'by line'); now = after; return after[0]; } });
        await cs._jumpToSearchResult(0); out.push(did.join(' → '));
      }
      return out;
    };
    const LANDED = [`by line → ${says(first)}`, `by line, held → ${says(second)}`, `by place → ${says(win)}`], pressed = await presses(CS), ASKS = [['before the press', 'const drawn = hit.id ? placeCardOf(this._messageList, hit) : null;'], ['on the page the line brought', 'const own = atEl && hit.id ? placeCardOf(this._messageList, hit) : null;'], ['in the window', 'const targetEl = (hit.id ? placeCardOf(this._messageList, hit) : null)']], plain = [];
    for (const [where, line] of ASKS) plain.push(await presses(await bundleSearch(anchored(CS_SRC, line, line.replace('placeCardOf(this._messageList, hit)', 'cardElOf(this._messageList, hit.id)'), `${where}: by the name alone`))));
    ok(J(pressed) === J(LANDED), 'a press while the other place\'s card stands in the pane lands on its hit\'s own: past the window, by the line of a hit the list holds, by its place in the list', { pressed, LANDED });
    ok(J(plain) === J([[says(second), LANDED[1], says(first)], [LANDED[0], `by line, held → ${says(first)}`, LANDED[2]], [LANDED[0], LANDED[1], `by place → ${says(first)}`]]), 'REDS (each of the three looks by the name alone): the press shows the other place, twice without asking for its own', plain);
    // the global search's landing (search-window.js: seek with the record's name): a live conversation's hits come named by the hub, the first place under the name with its line
    const sought = async (CSm, mid = 'msg_e5p0000004') => { const b = pageOf(CSm); await withFetch(async () => answer({ hits: [hitP(5, 50), { ...hitP(4, 45), id: `${hitP(4, 45).id}@L45` }], covered: [0, 60], notSearched: [], more: false, before: null }), () => b.seek('lantern', { mid })); return b.landed; };
    const s1 = await sought(CS), s2 = await sought(await bundleSearch(anchored(CS_SRC, "cardKeyOf(m && m.id).replace(/@L\\d+/, '');", 'cardKeyOf(m && m.id);', 'the wanted card by the name as it stands')));
    // …and a row the global search kept of a record's second place, from when both were cards of the list (the row says «m:X.1», a card's name behind the conversation's; a record is read once now): it lands on the record's one card
    const s3 = await sought(CS, 'm:msg_e5p0000004.1'), s4 = await sought(await bundleSearch(anchored(CS_SRC, "(k === mid || k === base || k.replace(/\\.\\d+$/, '') === base || k.endsWith(':' + mid))", "(k === mid || k.endsWith(':' + mid))", 'the wanted card by its whole name alone')), 'm:msg_e5p0000004.1');
    ok(J(s3) === J([1]) && J(s4) === J([0]), 'an old row of a second card, a card that is no more, lands on the record\'s one card; RED (its whole name alone): the newest hit instead', { s3, s4 });
    // …and a Codex message by the name its line in the file has: the hub names its hit as the card (`nameInFile`: the other name), or found the card on a page before that line was walked
    const TWO = { id: `${SIDKEY}:h:card1:9`, line: 45, ts: T0, role: 'assistant', preview: 'lantern' }, known = { ...TWO, nameInFile: 'gap:h:line1:9' }, cxPages = [[[hitP(5, 50), known]], [[hitP(5, 50), TWO], [known]]];
    const byFile = async (CSm) => { const out = []; for (const pages of cxPages) { const b = pageOf(CSm); let k = 0; await withFetch(async () => { const hits = pages[k++].map((h) => ({ ...h })); return answer({ hits, covered: [0, 60], notSearched: [], more: k < pages.length, before: k < pages.length ? 40 : null }); }, () => b.seek('lantern', { mid: 'h:line1:9' })); out.push(b.landed.at(-1), b._serverSearchResults.length); } return out; };
    const cx1 = await byFile(CS), cx2 = await byFile(await bundleSearch(anchored(CS_SRC, ' || !!(m && m.nameInFile) && want({ id: m.nameInFile })', '', 'the card\'s name alone'))), cx3 = await byFile(await bundleSearch(anchored(CS_SRC, 'if (kept && !kept.nameInFile) kept.nameInFile = h.nameInFile;', '', 'the second name dropped')));
    ok(J(cx1) === J([1, 2, 1, 2]) && J(cx2) === J([0, 2, 0, 2]) && J(cx3) === J([1, 2, 0, 2]), 'a pressed row that bears the name of a Codex message\'s line lands on that message, found on one page or on two, and it is counted once; RED (the card\'s name alone), RED (the second name dropped): the newest hit instead', { cx1, cx2, cx3 });
    ok(J(s1) === J([1]) && J(s2) === J([0]), 'a landing by the record\'s name finds the hit the hub named with its line; RED (the name as it stands): the newest hit instead', { s1, s2 });
  }
  // E7 STEP FOUR UNIT C (主开发 r11659 / r11663): A HELD HIT's ROAD (the REAL _jumpToSearchResult). A hit the hub holds (its `index`) whose
  // line is its card's own (`lineOwn`), the view's road open: THE AT ROAD's read by that line (jumpToFileMatch handed `held: true`), then
  // its own card by id — no index jump, nothing said. The read drew no card by id (it failed, the file moved, a re-key between the ask and
  // the draw — or it drew only a neighbour): THE INDEX ROAD, exact for a held card, nothing said (law (b): never a neighbour said as the
  // hit); RED (the at road with no fallback — the line road's ending): nothing landed, «could not be shown» said. The road closed: the
  // index road, no jump read (the release). No own line: the door asked ONCE, the pressed hit first with the list's other held hits that
  // have none; answered, the at road by the answered line; not answered, the index road
  const HELD = (o = {}) => ({ id: `${SIDKEY}:m:msg_e5h00000c1`, index: 7, line: 140, lineOwn: true, ts: T0 + 140, role: 'assistant', preview: 'lantern', ...o });
  const heldEl = { dataset: { msgId: HELD().id }, isConnected: true }, nearEl = { dataset: { cardId: 'gap:m:msg_e5h00000c2', line: '140' }, isConnected: true };
  const heldScene = async (CSm, { open = true, hit = HELD(), jump = 'own', others = [], answer = null } = {}) => {
    const seen = [], jumps = [], indexJumps = [], asks = []; let drawnNow = [];
    const cs = pageOf(CSm, { real: true, _messageList: { querySelectorAll: () => drawnNow }, _serverSearchResults: [hit, ...others], _searchResultIdx: 0, _expandEl() { }, _onNav: () => { },
      _revealInEl: (e) => seen.push(['in', e && e.dataset ? e.dataset.msgId || e.dataset.cardId : e]), _revealNearest: (e) => seen.push(['near', e && e.dataset ? e.dataset.cardId : e]),
      _historyAtOpen: () => open, _askCardLines: async (ids) => { asks.push(ids); return answer; }, _getWindowBounds: () => ({ windowStart: 100, windowEnd: 150 }),
      _jumpToIndex: async (i) => { indexJumps.push(i); drawnNow = [heldEl]; },
      _jumpToFileMatch: async (m) => { jumps.push([m.line, m.held === true]); if (jump === 'moved') m.line = 90; if (jump === 'own' || jump === 'moved') { drawnNow = [heldEl]; return heldEl; } if (jump === 'near') { drawnNow = [nearEl]; return nearEl; } return null; } });
    await cs._jumpToSearchResult(0);
    return { seen, jumps, indexJumps, asks, status: cs._searchStatus.textContent, hit };
  };
  const OWN = J([['in', HELD().id]]);
  const u1 = await heldScene(CS), u2 = await heldScene(CS, { jump: 'none' }), u3 = await heldScene(CS, { jump: 'near' }), u4 = await heldScene(CS, { open: false });
  ok(J(u1.jumps) === J([[140, true]]) && J(u1.indexJumps) === '[]' && J(u1.seen) === OWN && saysNone(u1)
     && J(u2.jumps) === J([[140, true]]) && J(u2.indexJumps) === '[7]' && J(u2.seen) === OWN && saysNone(u2)
     && J(u3.jumps) === J([[140, true]]) && J(u3.indexJumps) === '[7]' && J(u3.seen) === OWN && saysNone(u3)
     && J(u4.jumps) === '[]' && J(u4.indexJumps) === '[7]' && J(u4.seen) === OWN && saysNone(u4),
    `unit C: a held hit by its own line takes the at road (${J(u1.jumps)}: the line, held) and lands on its own card, no index jump; its read drew no card by id, or only a neighbour: the index road (${J(u2.indexJumps)}, ${J(u3.indexJumps)}) lands on its own card, nothing said; the road closed: the index road alone`, { u1, u2, u3, u4 });
  // …AND THE HIT LEARNS WHERE ITS RECORD WAS READ (row B-54e3): a jump that came to another line than the one asked for says so, and the row goes by that line from there on
  const DEAF = await bundleSearch(anchored(CS_SRC, 'hit.line = asked.line;', '', 'the line a jump came to not taken')), m1 = await heldScene(CS, { jump: 'moved' }), m2 = await heldScene(DEAF, { jump: 'moved' });
  ok(m1.hit.line === 90 && J(m1.seen) === OWN && m2.hit.line === 140 && J(m2.seen) === OWN, 'a held hit whose jump came to its record\'s first line: the row holds that line; RED (not taken): the old one, asked for again at the next press', { m1, m2 });
  const NOFALL = await bundleSearch(anchored(CS_SRC, "        road = 'index';\n      }\n", "        if (results === this._serverSearchResults) this._sayLandMiss('none'); return;\n      }\n", 'the at road with no fallback to the index road'));
  const u2r = await heldScene(NOFALL, { jump: 'none' }), u3r = await heldScene(NOFALL, { jump: 'near' });
  ok(J(u2r.indexJumps) === '[]' && J(u2r.seen) === '[]' && String(u2r.status).includes(W1) && J(u3r.indexJumps) === '[]' && J(u3r.seen) === '[]' && String(u3r.status).includes(W1),
    `RED (law (b): the at road with no fallback): its read missed — nothing landed, «${u2r.status}» said of a card the index road lands exactly`, { u2r, u3r });
  const OTHER = { id: `${SIDKEY}:m:msg_e5h00000c3`, index: 9, line: 5, ts: T0 + 5, role: 'assistant', preview: 'lantern' }, OWNED = { id: `${SIDKEY}:m:msg_e5h00000c4`, index: 11, line: 6, lineOwn: true, ts: T0 + 6, role: 'assistant', preview: 'lantern' }, PAST = { id: `${SIDKEY}:m:msg_e5h00000c5`, line: 8, ts: T0 + 8, role: 'assistant', preview: 'lantern' };
  const ua1 = await heldScene(CS, { hit: HELD({ lineOwn: undefined, line: 3 }), others: [OTHER, OWNED, PAST].map((h) => ({ ...h })), answer: { [HELD().id]: { id: HELD().id, line: 140 }, [OTHER.id]: { id: OTHER.id, line: 141 } } });
  const ua2 = await heldScene(CS, { hit: HELD({ lineOwn: undefined, line: 3 }), answer: null });
  ok(J(ua1.asks) === J([[HELD().id, OTHER.id]]) && J(ua1.jumps) === J([[140, true]]) && J(ua1.indexJumps) === '[]' && J(ua1.seen) === OWN && ua1.hit.lineOwn === true && ua1.hit.line === 140 && saysNone(ua1)
     && J(ua2.asks) === J([[HELD().id]]) && J(ua2.jumps) === '[]' && J(ua2.indexJumps) === '[7]' && J(ua2.seen) === OWN && saysNone(ua2),
    `unit C: a held hit with no own line asks the door ONCE (${J(ua1.asks.map((x) => x.map((i) => i.slice(-3))))}: the pressed first, the list's other held hit with none — never one with its own line, never one the hub does not hold); answered, the at road by the answered line; not answered, the index road`, { ua1, ua2 });
  // 主开发 r11739, THE FOLLOW's LEGS ON THE REAL LANDING. M1 as restated (r11745): ONLY A NEWER ACT OF THE PERSON ENDS A LANDING — the
  // person acts (the way back, a minimap press) during the at read or during the door's wait: nothing moves, no fallback; r11889 F2: so
  // does the bar's close (or a new query: the results the press came from are no longer the bar's); with nothing crossed, a read that drew
  // no card takes the index road (the control — the stale refusal with no act of the person is the same landing here: its own leg is the
  // real teleport's, test-history-at-chrome scene L, r11889 F5). M2: the
  // jump's own load row from the press, gone at every end (landed, the index road, a newer act) — never for a drawn hit or a closed road.
  // T1: a late answer of the door after a second search press moves nothing. Each with its red (the guard taken out of the real landing)
  const actScene = async (CSm, { during = 'none', close = 'none', hit = HELD(), answer = null, open = true, jump = 'none', drawn = false } = {}) => {
    const seen = [], jumps = [], indexJumps = [], asks = [], loads = []; let drawnNow = drawn ? [heldEl] : [], acted = false, cs = null;
    const closeBar = () => { cs._serverSearchResults = []; };   // the bar's close (chat-search: a new empty list), or a new query's first page
    cs = pageOf(CSm, { real: true, _messageList: { querySelectorAll: () => drawnNow }, _serverSearchResults: [hit], _searchResultIdx: 0, _expandEl() { }, _onNav: () => { },
      _revealInEl: (e) => seen.push(['in', e && e.dataset ? e.dataset.msgId || e.dataset.cardId : e]), _revealNearest: (e) => seen.push(['near', e && e.dataset ? e.dataset.cardId : e]),
      _historyAtOpen: () => open, _getWindowBounds: () => ({ windowStart: 100, windowEnd: 150 }),
      _actedSince: (t) => acted && Number.isFinite(t), _beginJumpLoad: () => { loads.push('begin'); return () => loads.push('end'); },
      _askCardLines: async (ids) => { asks.push(ids); if (during === 'ask') acted = true; if (close === 'ask') closeBar(); return answer; },
      _jumpToIndex: async (i) => { indexJumps.push(i); drawnNow = [heldEl]; },
      _jumpToFileMatch: async (m) => { jumps.push([m.line, m.held === true, Number.isFinite(m.since)]); if (during === 'at') acted = true; if (close === 'at') closeBar(); if (jump === 'own') { drawnNow = [heldEl]; return heldEl; } return null; } });
    await cs._jumpToSearchResult(0);
    return { seen, jumps, indexJumps, asks, loads, status: cs._searchStatus.textContent };
  };
  const ASKED = { hit: HELD({ lineOwn: undefined, line: 3 }), answer: { [HELD().id]: { id: HELD().id, line: 140 } } };
  const m1at = await actScene(CS, { during: 'at' }), m1ask = await actScene(CS, { during: 'ask', ...ASKED }), m1none = await actScene(CS, {});
  const f2at = await actScene(CS, { close: 'at' }), f2ask = await actScene(CS, { close: 'ask', ...ASKED });
  const AT_GUARD = "        if (actedSince()) return;   // r11745: the person acted since the press — that act stands, no fallback (a stale refusal alone takes the index road)\n";
  const NOACT_AT = await bundleSearch(anchored(CS_SRC, AT_GUARD, '', 'the at road\'s fallback after a newer act'));
  // r11889 F2's red: the press's question without the bar's own (the results still the bar's) — the landing moves the view after the bar closed
  const NOCLOSE = await bundleSearch(anchored(CS_SRC, "    const actedSince = () => results !== this._serverSearchResults || !!(this._actedSince && this._actedSince(pressAt));", '    const actedSince = () => !!(this._actedSince && this._actedSince(pressAt));', 'the bar\'s close unheard'));
  const NOACT_ASK = await bundleSearch(anchored(CS_SRC, "        if (actedSince()) return;   // r11739 M1: the person went elsewhere while the door was asked — that act stands\n", '', 'the landing after the door\'s wait, a newer act unheard'));
  const m1atR = await actScene(NOACT_AT, { during: 'at' }), m1askR = await actScene(NOACT_ASK, { during: 'ask', ...ASKED });
  const f2atR = await actScene(NOCLOSE, { close: 'at' }), f2askR = await actScene(NOCLOSE, { close: 'ask', ...ASKED });
  ok(J(m1at.jumps) === J([[140, true, true]]) && J(m1at.indexJumps) === '[]' && J(m1at.seen) === '[]' && saysNone(m1at)
     && J(f2at.indexJumps) === '[]' && J(f2at.seen) === '[]' && J(f2ask.jumps) === '[]' && J(f2ask.indexJumps) === '[]' && J(f2ask.seen) === '[]'
     && m1ask.asks.length === 1 && J(m1ask.jumps) === '[]' && J(m1ask.indexJumps) === '[]' && J(m1ask.seen) === '[]' && saysNone(m1ask)
     && J(m1none.indexJumps) === '[7]' && J(m1none.seen) === OWN,
    `r11739 M1 / r11745: the person acts during the at read (the read carries the press's moment: ${J(m1at.jumps)}) — no index road, nothing revealed; the person acts during the door's wait — no at read, no index road; r11889 F2: the bar closed during the at read or the door's wait — nothing moves; nothing crossed: the read that drew no card takes the index road (${J(m1none.indexJumps)})`, { m1at, m1ask, m1none, f2at, f2ask });
  ok(J(m1atR.indexJumps) === '[7]' && J(m1atR.seen) === OWN && J(m1askR.jumps) === J([[140, true, true]]) && J(f2atR.indexJumps) === '[7]' && f2askR.jumps.length === 1,
    `REDS: M1's guard taken out — after a newer act the index road moves the view to the hit (${J(m1atR.indexJumps)}), and after the door the at road goes on (${J(m1askR.jumps)}); F2's — the bar's close unheard: after the at read the index road (${J(f2atR.indexJumps)}), after the door the at road (${J(f2askR.jumps)})`, { m1atR, m1askR, f2atR, f2askR });
  const m2land = await actScene(CS, { jump: 'own' }), m2drawn = await actScene(CS, { drawn: true }), m2closed = await actScene(CS, { open: false });
  const NOLOAD = await bundleSearch(anchored(CS_SRC, "    const endLoad = (road === 'ask' || road === 'at') && this._beginJumpLoad ? this._beginJumpLoad() : null;", '    const endLoad = null;', 'no load row from the press'));
  const m2R = await actScene(NOLOAD, { ...ASKED });
  const BE = J(['begin', 'end']);
  ok(J(m2land.loads) === BE && J(m1none.loads) === BE && J(m1at.loads) === BE && J(m1ask.loads) === BE && J(f2at.loads) === BE && J(m2drawn.loads) === '[]' && J(m2closed.loads) === '[]' && J(m2R.loads) === '[]',
    `r11739 M2: the jump's own load row from the press, ended once at every end — landed (${J(m2land.loads)}), the index road, a newer act during the read or the door's wait, the bar's close; none for a drawn hit or a closed road; RED (no row from the press): ${J(m2R.loads)}`, { m2land, m2drawn, m2closed, m2R });
  const DR = { id: `${SIDKEY}:m:msg_e5h00000d1`, index: 3, line: 120, ts: T0 + 120, role: 'assistant', preview: 'lantern' }, drEl = { dataset: { msgId: DR.id }, isConnected: true };
  const lateDoor = async (CSm) => {
    let release = null; const gate = new Promise((r) => { release = r; });
    const seen = [], jumps = [], indexJumps = [];
    const cs = pageOf(CSm, { real: true, _messageList: { querySelectorAll: () => [drEl] }, _serverSearchResults: [HELD({ lineOwn: undefined, line: 3 }), DR], _searchResultIdx: 0, _expandEl() { }, _onNav: () => { },
      _revealInEl: (e) => seen.push(['in', e && e.dataset ? e.dataset.msgId || e.dataset.cardId : e]), _revealNearest: (e) => seen.push(['near', e]),
      _historyAtOpen: () => true, _getWindowBounds: () => ({ windowStart: 100, windowEnd: 150 }),
      _askCardLines: async () => { await gate; return { [HELD().id]: { id: HELD().id, line: 140 } }; },
      _jumpToIndex: async (i) => { indexJumps.push(i); }, _jumpToFileMatch: async (m) => { jumps.push(m.line); return null; } });
    const first = cs._jumpToSearchResult(0);   // the first press: the door still asked
    cs._searchNav(1);                          // the second press: a drawn hit, landed at once
    release(); await first; await new Promise((r) => setTimeout(r, 0));
    return { seen, jumps, indexJumps };
  };
  const NOPRESS = await bundleSearch(anchored(CS_SRC, "        if (press !== this._landPress) return;   // r9687 (a): a newer press has landed while the ask was out\n", '', 'the door\'s late answer, its press unheard'));
  const t1 = await lateDoor(CS), t1R = await lateDoor(NOPRESS);
  ok(J(t1.jumps) === '[]' && J(t1.indexJumps) === '[]' && J(t1.seen) === J([['in', DR.id]]) && (t1R.jumps.length + t1R.indexJumps.length) > 0,
    `r11739 T1: the door's late answer after a second search press moves nothing (the second's landing stands: ${J(t1.seen.map(([k, i]) => [k, String(i).slice(-3)]))}); RED (its press unheard): the first press goes on (${J(t1R.jumps)} at, ${J(t1R.indexJumps)} index)`, { t1, t1R });
  // r9687 (a): A LATE JUMP's SENTENCE IS JUDGED BY ITS PRESS — the first press goes to a hit past the window (its jump read slow, then
  // empty); before it comes back the second press lands on a hit that IS drawn: the bar keeps that landing's words, nothing «could not be shown»
  const DRAWN = { id: `${SIDKEY}:m:msg_e5h000000b`, index: 3, line: 120, ts: T0 + 120, role: 'assistant', preview: 'lantern' };
  const drawnEl = { dataset: { msgId: DRAWN.id }, isConnected: true };
  const lateScene = async (CSm) => {
    let release = null; const slow = new Promise((r) => { release = r; });
    const seen = [];
    const cs = pageOf(CSm, { real: true, _messageList: { querySelectorAll: () => [drawnEl] }, _serverSearchResults: [HITX, DRAWN], _searchResultIdx: 0, _expandEl() { }, _onNav: () => { },
      _revealInEl: (e) => seen.push(['in', e && e.dataset ? e.dataset.msgId || e.dataset.cardId : e]), _revealNearest: (e) => seen.push(['near', e]),
      _jumpToFileMatch: async () => { await slow; return null; }, _jumpMissOf: () => 'empty' });
    const first = cs._jumpToSearchResult(0);   // the first press: its jump read still out
    cs._searchNav(1);                          // the second press: hit 2, drawn — landed at once
    const landed = cs._searchStatus.textContent;
    release(); await first;                    // the first press's jump comes back with no card, after the second landed
    return { seen, landed, status: cs._searchStatus.textContent };
  };
  const LATE = await bundleSearch(anchored(CS_SRC, '      if (press !== this._landPress) return;   // r9687 (a): a newer press has landed while this jump was out — its words stand\n', '', "today's guard: the search only"));
  const a1 = await lateScene(CS), a1r = await lateScene(LATE);
  ok(a1.landed === '2/2' && a1.status === '2/2' && J(a1.seen) === J([['in', DRAWN.id], ['in', DRAWN.id]]),
    `(a) a late jump writes nothing: the second press landed on its drawn hit («${a1.landed}»), the first press's jump came back empty after it — the bar still says «${a1.status}», nothing of the older hit revealed (r9914 (ii): the newer landing made again, its own hit once more)`, a1);
  ok(a1r.landed === '2/2' && a1r.status === `2/2 · ${W1}: this window cannot open that part of the conversation`,
    `RED (today's guard, the search only): the first press's empty jump writes «${a1r.status}» beside a hit that IS shown`, a1r);
  // 主开发 r9914 (i) (ii): THE INDEX ROAD JUDGED BY ITS PRESS, AND A STALE PRESS MOVES NOTHING — over a stand-in view that keeps, IN ORDER, each
  // jump as it goes out, the view it leaves as it comes back (a teleport replaces the view with the hit's slab, no window card drawn; a
  // window jump moves the window) and each reveal; the first jump (or the first two) held until the scene lets it go, in its press's
  // order; every landing the page makes kept and awaited — judged by the order, never a clock
  const FAR = { id: `${SIDKEY}:m:msg_e5h000000c`, index: 40, line: 160, ts: T0 + 160, role: 'assistant', preview: 'lantern' };   // in the hub's list, outside the window 0–10
  const HITY = { id: `${SIDKEY}:m:msg_e5h000000d`, line: 99, ts: T0 + 99, role: 'assistant', preview: 'lantern' };              // past what the hub holds: by line
  const short = (id) => (id === DRAWN.id ? 'D' : id === FAR.id ? 'FAR' : id === HITX.id ? 'X' : id === HITY.id ? 'Y' : String(id));
  const raceScene = async (CSm, results, { held = 1, keep = false } = {}) => {
    const log = [], gates = [], lands = [];
    const V = { cards: [drawnEl], win: [drawnEl], bounds: { windowStart: 0, windowEnd: 10 } };   // the window 0–10, hit D drawn in it
    const cardOf = (h) => (h === DRAWN ? drawnEl : { dataset: { msgId: h.id }, isConnected: true });
    const named = (e) => short(e && e.dataset ? e.dataset.msgId : e);
    const hold = async () => { if (gates.length < held) await new Promise((r) => { gates.push(r); }); };
    const cs = pageOf(CSm, { real: true, _messageList: { querySelectorAll: (sel) => (/chat-gap-msg/.test(sel) ? V.win : V.cards) }, _getWindowBounds: () => V.bounds,
      _serverSearchResults: results, _searchResultIdx: 0, _expandEl() { }, _onNav: () => { }, _jumpMissOf: () => null,
      _revealInEl: (e) => log.push(`in ${named(e)}`), _revealNearest: (e) => log.push(`near ${named(e)}`),
      _jumpToFileMatch: async (m) => { log.push(`jump line ${m.line}`); await hold(); const el = cardOf(m); V.cards = [el]; V.win = []; log.push(`teleport ${named(el)}`); return el; },
      _jumpToIndex: async (i) => {
        log.push(`jump index ${i}`); await hold(); const el = cardOf(results.find((h) => h.index === i));
        if (keep) { V.cards = [drawnEl, el]; V.bounds = { windowStart: 0, windowEnd: 50 }; } else { V.cards = [el]; V.bounds = { windowStart: i, windowEnd: i + 10 }; }
        V.win = V.cards; log.push(`window ${named(el)}`);
      } });
    const real = cs._jumpToSearchResult;
    cs._jumpToSearchResult = function (i) { const p = real.call(this, i); lands.push(p); return p; };   // every landing the page makes, counted
    cs._jumpToSearchResult(0);   // the first press: its jump held
    cs._searchNav(1);            // the second press
    const landed = cs._searchStatus.textContent;
    for (let k = 0; k < gates.length; k++) { gates[k](); await lands[k]; }   // each held jump let go in its press's order, its landing (and what it makes) awaited
    for (let k = 0; k < lands.length; k++) await lands[k];
    return { log, landed, status: cs._searchStatus.textContent, landings: lands.length };
  };
  const ICHECK = '      if (press !== this._landPress) return;   // r9914 (i): the index road judged by its press too — a window jump back after a newer press reveals nothing\n';
  const AGAIN = '    const again = () => (press !== this._landPress && !out.has(this._landPress) ? this._jumpToSearchResult(this._searchResultIdx) : null);\n';
  const NOCHECK = await bundleSearch(anchored(CS_SRC, ICHECK, '', 'the index road with no press check'));
  const TODAY = await bundleSearch(anchored(anchored(CS_SRC, AGAIN, '    const again = () => null;\n', "today's form: no landing made again"), ICHECK, '', "today's form: the index road with no press check"));
  const ALWAYS = await bundleSearch(anchored(CS_SRC, ' && !out.has(this._landPress)', '', 'made again whatever the newest press'));
  // (i) the first press's hit in the hub's list outside the window: its window jump held; the second press lands on drawn hit D; the
  // first's jump comes back (the window now holds both)
  const i1 = await raceScene(CS, [FAR, DRAWN], { keep: true }), i1r = await raceScene(NOCHECK, [FAR, DRAWN], { keep: true });
  ok(i1.landed === '2/2' && i1.status === '2/2' && J(i1.log) === J(['jump index 40', 'in D', 'window FAR', 'in D']),
    `(i) the index road judged by its press: the second press landed on its drawn hit, the first press's window jump came back after it — nothing of the older hit revealed (the newer made again), the bar says «${i1.status}» — ${i1.log.join(' → ')}`, i1);
  ok(i1r.log.includes('in FAR'), `RED (a copy without the index road's check): the older hit revealed after the newer landed — ${i1r.log.join(' → ')}`, i1r);
  // (ii) the file road: the first press's jump held, the second lands on drawn hit D and finishes, the first comes back having teleported
  const f1 = await raceScene(CS, [HITX, DRAWN]), f1r = await raceScene(TODAY, [HITX, DRAWN]);
  ok(J(f1.log) === J(['jump line 88', 'in D', 'teleport X', 'jump index 3', 'window D', 'in D']) && f1.landings === 3 && f1.status === '2/2',
    `(ii) a stale press moves nothing (the file road): the first press's jump came back stale having teleported — the newer landing made again, hit D revealed after the swap — ${f1.log.join(' → ')}`, f1);
  ok(J(f1r.log) === J(['jump line 88', 'in D', 'teleport X']) && f1r.landings === 2,
    `RED (today's form, cb0082d65): the view left at the first press's slab, no reveal after the swap — ${f1r.log.join(' → ')}`, f1r);
  // (ii) the index road: the same scene, the first press's window jump comes back having moved the window off D
  const w1 = await raceScene(CS, [FAR, DRAWN]), w1r = await raceScene(TODAY, [FAR, DRAWN]);
  ok(J(w1.log) === J(['jump index 40', 'in D', 'window FAR', 'jump index 3', 'window D', 'in D']) && w1.landings === 3 && w1.status === '2/2',
    `(ii) a stale press moves nothing (the index road): the first press's window jump came back stale — the newer landing made again, hit D revealed after the swap — ${w1.log.join(' → ')}`, w1);
  ok(J(w1r.log) === J(['jump index 40', 'in D', 'window FAR', 'in FAR']) && w1r.landings === 2,
    `RED (today's form, cb0082d65): the window left at the first press's place, its older hit revealed — ${w1r.log.join(' → ')}`, w1r);
  // (ii) the newer press still out when the older comes back: both by line, both held; the first let go, then the second
  const s1 = await raceScene(CS, [HITX, HITY], { held: 2 }), s1r = await raceScene(ALWAYS, [HITX, HITY], { held: 2 });
  ok(J(s1.log) === J(['jump line 88', 'jump line 99', 'teleport X', 'teleport Y', 'in Y']) && s1.landings === 2 && s1.status === '2/2',
    `(ii) the newest press still out when the older came back stale: nothing made again — the newer lands once, by itself — ${s1.log.join(' → ')}`, s1);
  ok(s1r.landings > 2 && s1r.log.filter((x) => x === 'in Y').length > 1,
    `RED (a copy that makes the newest landing again whatever its press): ${s1r.landings} landings, hit Y revealed ${s1r.log.filter((x) => x === 'in Y').length} times — ${s1r.log.join(' → ')}`, s1r);
}

console.log('§⑲ ENTER TRIES AGAIN (主开发 r9484 (a)): «press Enter to try again» is true — in the failed state, and stopped past AGAIN_MAX, Enter searches again');
SECT.push(['⑲', Date.now()]);
{
  // the REAL constructor over a DOM stand-in (the box's keydown listener is the one the person presses)
  class FakeEl {
    constructor() { this.cls = new Set(); this.on = {}; this.kids = []; this.textContent = ''; this.value = ''; this.placeholder = ''; this.type = ''; this.title = ''; this.onclick = null; this.dataset = {}; }
    get className() { return [...this.cls].join(' '); }
    set className(v) { this.cls = new Set(String(v).split(/\s+/).filter(Boolean)); }
    get classList() { const c = this.cls; return { add: (x) => c.add(x), remove: (x) => c.delete(x), contains: (x) => c.has(x) }; }
    append(...k) { this.kids.push(...k); }
    addEventListener(type, fn) { this.on[type] = fn; }
    focus() { } select() { } querySelectorAll() { return []; }
  }
  const ENTER = { key: 'Enter', shiftKey: false, isComposing: false, keyCode: 13, preventDefault() { } };
  const barOf = (CSm) => {
    const d0 = globalThis.document; globalThis.document = { createElement: () => new FakeEl() };
    try {
      const cs = new CSm.ChatSearch(new FakeEl(), { getSessionIds: () => ({ backend: 'claude', backendSessionId: CSID, cwd: CWD, host: null }), getSessionId: () => SIDKEY, jumpToIndex: async () => { }, getWindowBounds: () => ({ windowStart: 0, windowEnd: 0 }), jumpToFileMatch: async () => null });
      cs._jumpToSearchResult = async (i) => { cs.landed = (cs.landed || []).concat(i); };   // the landing itself: ⑭ / ⑱
      cs.open(); cs._input.value = 'lantern';
      return cs;
    } finally { if (d0 === undefined) delete globalThis.document; else globalThis.document = d0; }
  };
  const enterScene = async (CSm) => {
    const cs = barOf(CSm), urls = [];
    let failedWords = '';
    await withFetch(async (u) => { urls.push(urlOf(u)); return urls.length === 1 ? answer({ error: 'search-failed', code: 'search-failed' }, 502) : answer(P2); }, async () => {
      await cs._executeSearch('lantern');
      failedWords = cs._searchStatus.textContent;
      cs._input.on.keydown(ENTER);   // the person presses Enter in the box
      await until(() => urls.length >= 2 && !!cs._pages && !cs._pages.going && !cs._searching, 50);
    });
    return { asks: urls.length, befores: urls.map((x) => x.searchParams.get('before')), failedWords, final: cs._searchStatus.textContent };
  };
  const g = await enterScene(CS);
  const r = await enterScene(await bundleSearch(anchored(CS_SRC, 'if (enterSubmits(e)) { e.preventDefault(); this._enterPressed(e.shiftKey ? -1 : 1); }', 'if (enterSubmits(e)) { e.preventDefault(); this._searchNav(e.shiftKey ? -1 : 1); }', "today's Enter: the next hit")));   // stale-pins: kept (the release's line: a red copy writes it)
  // stopped past AGAIN_MAX (⑰'s hub answer, every time): Enter asks the first page again
  const st = await pageScene(CS, [AGAIN_ANSWER]);
  const sUrls = [];
  st.cs._input.value = 'lantern';
  await withFetch(async (u) => { sUrls.push(urlOf(u)); return answer(P2); }, async () => { st.cs._enterPressed(1); await until(() => sUrls.length >= 1 && !!st.cs._pages && !st.cs._pages.going && !st.cs._searching, 50); });
  ok(g.failedWords === 'The search could not finish — press Enter to try again' && g.asks === 2 && J(g.befores) === J([null, null]) && g.final === '1/2'
     && st.cs._pages && sUrls.length === 1 && sUrls[0].searchParams.get('before') === null && st.cs._searchStatus.textContent === '1/2',
    `the bar says «${g.failedWords}» and Enter (the box's own keydown) asks the first page again (${g.asks} asks): «${g.final}»; a search stopped past AGAIN_MAX the same («${st.final}» → Enter → «${st.cs._searchStatus.textContent}»)`, { g, stopped: sUrls.length });
  ok(r.asks === 1 && r.final === r.failedWords, `RED (today's Enter — the next hit, none here): ${r.asks} ask, the bar still «${r.final}» — its words untrue`, r);
  // THE READER's REFUSAL OF THE FIRST PAGE IS SAID IN ITS OWN WORDS, where it names its cause (B-574d: a machine that cannot unpack the record), and Enter asks again;
  // with no cause named, or a page found already, the general sentence stands
  const REFUSED = { error: 'transcript_reader_restarting', code: 'transcript_reader_restarting', readerCause: 'cannot-unpack', readerDetail: { node: 'v20.11.0', machine: 'the lab box' }, retryIn: 0 };
  const refusedBar = async (CSm, body, first = null, status = 503) => { const cs = barOf(CSm), urls = [], d0 = globalThis.document; let words = '', door = false; globalThis.document = { createElement: () => new FakeEl() }; try { await withFetch(async (u) => { urls.push(urlOf(u)); return first && urls.length === 1 ? answer(first) : urls.length === (first ? 2 : 1) ? answer(body, status) : answer(P2); }, async () => { await cs._executeSearch('lantern'); words = cs._searchStatus.textContent; door = cs._searchStatus.kids.some((k) => k && k.dataset && !!k.dataset.agentDoor); if (!first) { cs._input.on.keydown(ENTER); await until(() => urls.length >= 2 && !!cs._pages && !cs._pages.going && !cs._searching, 50); } }); } finally { if (d0 === undefined) delete globalThis.document; else globalThis.document = d0; } return { words, door, asks: urls.length }; };
  const NONE_YET = 'before == null && !this._serverSearchResults.length && readerKindOf(body)', OF_ITS = `            if (${NONE_YET}) data = { ...body, notLoaded: failed };\n`;
  const said = await refusedBar(CS, REFUSED), noCause = await refusedBar(CS, { ...REFUSED, readerCause: null }), later = await refusedBar(CS, REFUSED, PAGES_A[0]), unsaid = await refusedBar(await bundleSearch(anchored(CS_SRC, OF_ITS, '', 'its cause dropped')), REFUSED);
  ok(/20\.11\.0 on the lab box cannot unpack it/.test(said.words) && said.asks === 2 && /could not finish/.test(noCause.words) && noCause.asks === 2 && /could not finish/.test(later.words) && /2/.test(later.words) && /could not finish/.test(unsaid.words),
    `a first page that the reader refused by its cause: «${said.words}», and Enter asks again; with no cause named, or after a page was read: «${noCause.words}» · «${later.words}»; RED (its cause dropped): «${unsaid.words}»`, { said, noCause, later, unsaid });
  // …and the same where the page itself says that the history is not loaded (a search that went on past an old agent's older lines): Enter asks again
  const PAGE_SAYS = { hits: [], covered: null, notSearched: [], more: false, before: null, oldWay: true, oldRoad: 'list', notLoaded: 'transcript_reader_restarting', readerCause: 'agent-old', readerDetail: null }, aged = await refusedBar(CS, PAGE_SAYS, null, 200), stuck = await refusedBar(await bundleSearch(anchored(CS_SRC, 'S.failed = failed || data.notLoaded;', 'S.failed = failed;', 'a page that says it is no failure')), PAGE_SAYS, null, 200);
  const bare = await refusedBar(await bundleSearch(anchored(CS_SRC, 'if (isAgentOld(readerKindOf(data))) this._searchStatus.append(', 'if (false) this._searchStatus.append(', 'the old agent, and no way to its update')), PAGE_SAYS, null, 200);
  ok(aged.asks === 2 && stuck.asks === 1 && aged.words === stuck.words && !/No results/.test(aged.words) && aged.door && !said.door && !bare.door, `a page that says the history is not loaded, that machine's agent being too old: «${aged.words}», the way to its update beside it (none where the cause is another), and Enter asks again (${aged.asks} asks); RED (it is no failure): ${stuck.asks} ask, the words untrue; RED (the door left out): the words alone`, { aged, stuck, bare });
  // …and where the first page is asked again (it found some and names no line to go on from): what was found stays said
  const SOME = { hits: [hitP(2, 20)], covered: null, notSearched: [], more: true, before: null }, found = await refusedBar(CS, REFUSED, SOME), wiped = await refusedBar(await bundleSearch(anchored(CS_SRC, NONE_YET, 'before == null && readerKindOf(body)', 'what was found not looked at')), REFUSED, SOME);
  ok(/1/.test(found.words) && /could not finish/.test(found.words) && found.asks === 2 && /cannot unpack it/.test(wiped.words) && !/could not finish/.test(wiped.words), `a first page asked again and refused keeps the count that stands: «${found.words}»; RED (what was found not looked at): «${wiped.words}» in its place`, { found, wiped });
}

console.log('§⑳ ONE ASK AN ASKER AND A FILE (主开发 r9484 (b)): two windows or devices searching one conversation each keep their search');
SECT.push(['⑳', Date.now()]);
{
  const twoAsks = async (CXm, askerA, askerB) => {
    const H = heldPool(); CXm._setTranscriptPoolForTest(H.pool);
    try {
      let a = null;
      const pA = ask(CXm, P6F.fp, 'claude', 'question', askerA ? { asker: askerA } : {}).then((x) => { a = x; return x; });
      await until(() => H.searches() >= 1);
      const rB = await ask(CXm, P6F.fp, 'claude', 'beacon', askerB ? { asker: askerB } : {});
      const early = a;   // A's answer before its held step was let go: only a superseded ask answers then (by order)
      H.release();
      return { early, rA: await pA, rB };
    } finally { CXm._setTranscriptPoolForTest(standIn()); }
  };
  const A1 = 'a1b2c3d4e5f60001', A2 = 'a1b2c3d4e5f60002';
  const two = await twoAsks(CX, A1, A2), same = await twoAsks(CX, A1, A1);
  const FILEKEY = MUT.load(CX_REL, anchored(CX_SRC, "  const key = FOLDS.laneKeyOf(fp) + '|' + (opts && typeof opts.asker === 'string' ? opts.asker : ''), older = SEARCH_ASKS.get(key);", '  const key = FOLDS.laneKeyOf(fp), older = SEARCH_ASKS.get(key);', 'the file-only key'), 'file-key');   // stale-pins: kept (the release's line: a red copy writes it)
  const twoR = await twoAsks(FILEKEY, A1, A2);
  ok(two.early === null && !two.rA.superseded && two.rA.hits.length > 0 && two.rB.hits.length === 50 && !!same.early && same.early.superseded === true,
    `two askers of one file: both answer their pages (${two.rA.hits.length} and ${two.rB.hits.length} hits), neither ends the other; the SAME asker's newer ask still supersedes its older (${J(same.early)})`);
  ok(!!twoR.early && twoR.early.superseded === true, `RED (the file-only key): the second asker's ask ends the first's (${J(twoR.early)}) — «could not finish» on the person's other device`);
  // the route hands the checked token down; any other shape is ignored (one key with the asker-less ask)
  const routeTwo = async (qa, qb) => {
    const H = heldPool(); CX._setTranscriptPoolForTest(H.pool);
    try {
      const A = GETbg(H8, q8({ search: QK, page: '1', ...qa }));
      await until(() => H.searches() >= 1);
      const B = GETbg(H8, q8({ search: QK, page: '1', ...qb }));
      await B.done;
      const early = A.res.writableEnded ? A.res.body : null;
      H.release(); await A.done;
      return { early, a: A.res.body, b: B.res.body };
    } finally { CX._setTranscriptPoolForTest(standIn()); }
  };
  const rt = await routeTwo({ asker: A1 }, { asker: A2 }), rbad = await routeTwo({ asker: 'NOT-A-TOKEN!' }, {});
  ok(rt.early === null && !!rt.a && rt.a.hits.length > 0 && !!rt.b && rt.b.hits.length > 0 && !!rbad.early && rbad.early.superseded === true,
    `the route: two pages' tokens on one conversation both answer (${rt.a && rt.a.hits && rt.a.hits.length} and ${rt.b && rt.b.hits && rt.b.hits.length} hits); a token of another shape is ignored — it shares the asker-less key (${J(rbad.early)})`, { rt, rbad: rbad.early });
  // the page: ONE token a bar, made once, sent on every ask; another bar's is another
  const t1 = pageOf(CS), t2 = pageOf(CS), toks = [];
  await withFetch(async (u) => { toks.push(urlOf(u).searchParams.get('asker')); return answer(P2); }, async () => { await t1._executeSearch('lantern'); await t1._executeSearch('beacon'); await t2._executeSearch('lantern'); });
  ok(toks.length === 3 && toks.every((x) => /^[0-9a-f]{16}$/.test(String(x))) && toks[0] === toks[1] && toks[2] !== toks[0],
    `the page sends \`asker\` — one token a bar (${toks[0] === toks[1] ? 'the same on its two searches' : 'NOT the same'}), another bar's another; hex, no secret, no person's data`, toks);
}

console.log('§㉑ THE SEAM (主开发 r9484 (c)): a card the hub holds whose record is not a whole line on disk yet is found once, from memory');
SECT.push(['㉑', Date.now()]);
{
  const CSID3 = 'e5e50000-0000-4000-8000-0000000a0005', SIDKEY3 = 'e5e50000-0000-4000-8000-0000000b0005';
  const SM = maker();
  SM.person('where is the seam?');
  SM.said('msg_e5e5000001', text('the seam is on disk'));
  SM.person('and now?');
  const kLast = SM.said('msg_e5e5000002', text('the seam is still being written'));   // the streaming reply: its record not a whole line yet
  const fp3 = path.join(HOME, PROJ_REL, CSID3 + '.jsonl');
  fs.writeFileSync(fp3, SM.recs.slice(0, kLast).map((x) => JSON.stringify(x)).join('\n') + '\n' + JSON.stringify(SM.recs[kLast]));   // no line end after it: its writer still writing
  const SMM = liveOf(SM.recs, SIDKEY3);   // the hub's live list: every card, the streaming reply too
  ACTIVE.set(SIDKEY3, { backend: 'claude', claudeSessionId: CSID3, backendSessionId: CSID3, host: null, cwd: CWD, _normalizer: SMM, _historyLoaded: true });
  try {
    const ref3 = () => ({ backend: 'claude', sessionId: CSID3, cwd: CWD, memo: {} });
    const g = await svcWith(require(path.join(REPO, SVC_REL))).searchPage(ref3(), fp3, 'seam', { prefix: SIDKEY3 });
    const NOSEAM = MUT.load(SVC_REL, anchored(SVC_SRC, '    const seam = first && N ? { top: span ? span[1] : -Infinity, form: CT.formOf(mm) } : null;', '    const seam = null;', "today's joinResident: hub-only cards only"), 'no-seam');
    const r = await svcWith(NOSEAM).searchPage(ref3(), fp3, 'seam', { prefix: SIDKEY3 });
    const at = (k) => SMM.messages.findIndex((m) => keyOf(m.id) === k);
    const want = ['m:msg_e5e5000002', 'm:msg_e5e5000001', 'u:' + SM.recs[0].uuid];
    const gk = g.hits.map((h) => keyOf(h.id)), last = g.hits.find((h) => keyOf(h.id) === want[0]);
    ok(J(gk) === J(want) && new Set(gk).size === gk.length && !!last && last.index === at(want[0]) && last.index === SMM.messages.length - 1 && J(g.covered) === J([0, kLast]) && g.more === false && /still being written/.test(last.preview),
      `a live list whose last card's record is not a whole line on disk (the walk covered [${g.covered}]): its words found ONCE, from the hub's memory, with its index (${last && last.index}) — before the disk's hits, each card once (${gk.join(', ')})`, g.hits.map((h) => [keyOf(h.id), h.line, h.index]));
    ok(J(r.hits.map((h) => keyOf(h.id))) === J(want.slice(1)), `RED (today's joinResident — hub-only cards only): ${r.hits.length} hits, the streaming reply found by neither road`, r.hits.map((h) => keyOf(h.id)));
  } finally { ACTIVE.delete(SIDKEY3); fs.rmSync(fp3, { force: true }); }
}

console.log('§㉒ THE POSITION PILL (主开发 r9484 (e)): a jump\'s landing hides the window\'s «a–b / n»; the open search bar counts in what floats over the list');
SECT.push(['㉒', Date.now()]);
{
  const SEEK_SRC = read('src/lib/chat-view-seek.js'), CVS = read('src/lib/chat-view.js'), CSSX = read('public/chat.css');
  const upd = fnOf(CVS, '  _updatePosIndicator() {', '  // Convert to read-only mode');
  const tele = (SRC) => fnOf(SRC, '    async _seekTeleport(line) {', '    async jumpToFileMatch(match) {', { t: (x) => x });
  const rect = () => ({ top: 0, height: 100 });
  const pillAfter = async (fn) => {
    const cls = new Set();
    const pill = { textContent: '95–144 / 144', classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c), contains: (c) => cls.has(c) } };
    const v = { _disposed: false, _gapBounds: null, _windowGen: 0, _elements: new Map(), _renderedMsgIds: new Set(), _messages: [], _cvRestoreTimer: null, _teleported: false,
      _posIndicator: pill, _total: 144, _windowStart: 94, _windowEnd: 144, _pinned: false, _updatePosIndicator: upd,
      _gapQueryBase: () => 'q=1', _gapSidQ: () => '', _atQ: () => '', _trace() { }, _traceExpect() { }, _beginHistoryLoad: () => () => { }, _stopGapSettle() { }, _clearWheelCarry() { }, _setStableHeights() { },   // the jump read's stamp words (E7 step one): no session, the road off
      _installSeekSentinel: () => ({}), _forgetOlder() { }, _setPinned() { }, _scrollBtn: { classList: { remove() { } } }, _toListPx: (x) => x, _scheduleAxSync() { }, _showHistoryStatus() { }, _noteUserNav() { },
      _messageList: { querySelectorAll: () => [], appendChild() { }, getBoundingClientRect: rect, scrollTop: 0, scrollHeight: 0 },
      _gapElForLine: () => null, _renderGapMsg: (m) => ({ dataset: { cardId: 'gap:' + m.key, line: String(m.line) }, getBoundingClientRect: rect }),
      _gapFetch: async () => ({ ok: true, data: { messages: [{ key: 'u:' + U(950), line: 40 }], fromLine: 40, toLine: 41 } }) };
    const target = typeof fn === 'function' ? await fn.call(v, 40) : null;
    clearTimeout(v._cvRestoreTimer);
    return { hidden: cls.has('hidden'), teleported: v._teleported, target: !!target };
  };
  const g = await pillAfter(tele(SEEK_SRC));
  const r = await pillAfter(tele(anchored(SEEK_SRC, '    this._updatePosIndicator?.();', '    void 0;', 'no pill update at the landing')));
  ok(typeof upd === 'function' && g.teleported === true && g.target === true && g.hidden === true,
    'a jump\'s landing (the REAL _seekTeleport, the REAL _updatePosIndicator): the window\'s «95–144 / 144» pill is hidden at once — a jump read\'s page has no window range (the release\'s rule for a teleported view), and the landing\'s own scrolls are programmatic (the scroll handler never reaches the pill)', g);
  ok(r.teleported === true && r.hidden === false, 'RED (the landing as it was): the view teleported and the pill still reads «95–144 / 144», the window it left — the picture\'s stale chip', r);
  // the open bar's height in what floats over the list's top edge (--chat-kept-h: the pill, the history status, the run bar, the left-behind line)
  const kh = (SRC) => fnOf(SRC, '  _keptHeight() {', '  _redrawKeptLines() {');
  const khWith = (fn, open) => {
    const props = {}, bar = { isConnected: true, offsetHeight: 37, classList: { contains: (c) => c === 'hidden' && !open } };
    const v = { _container: { style: { setProperty: (k, x) => { props[k] = x; } } }, _keptStrip: null, _headNoteEl: null, _search: { element: bar } };
    if (typeof fn === 'function') fn.call(v);
    return props['--chat-kept-h'];
  };
  const KHR = kh(anchored(CVS, "    st.setProperty('--chat-kept-h', `${kept + head + sb}px`);", "    st.setProperty('--chat-kept-h', `${kept + head}px`);", "the release's: the open bar not counted"));   // stale-pins: kept (the release's line: a red copy writes it)
  ok(khWith(kh(CVS), true) === '37px' && khWith(kh(CVS), false) === '0px' && /this\._searchBarObserver = new MutationObserver\(\(\) => \{ this\._updateRuns\(\); this\._keptHeight\?\.\(\); if \(this\._search\._bar\.classList\.contains\('hidden'\)\) this\._fillFolded\?\.\(\); \}\);/.test(CVS)
     && /\.chat-pos-indicator \{\n  position: absolute; top: calc\(8px \+ var\(--chat-kept-h, 0px\)\)/.test(CSSX),
    'the chat\'s search bar, while OPEN, counts in what floats over the list (its 37 px; closed, nothing) — measured at each open and close (the bar\'s class watcher), so the pill sits below the box, never over the typed words');
  ok(khWith(KHR, true) === '0px', 'RED (the release): the open bar not counted — the pill sits on the search box');
  // r9687 (d): THE BAR's OWN HEIGHT — the wiring the view runs once its bar exists (chat-view.js: the microtask with the bar's class
  // watcher), read out of the tree and run over a bar stand-in. A status that wraps grows the bar with NO class change; the REAL
  // _keptHeight follows through the bar's own size watcher (the browser's observers stood in: each calls back what watches the bar)
  const WIRE = '    queueMicrotask(() => {\n';
  const wireOf = (SRC) => {
    const a = SRC.indexOf(WIRE + '      if (this._disposed || !this._search?._bar) return;\n'), b = a < 0 ? -1 : SRC.indexOf('\n    });\n', a);
    if (a < 0 || b < 0) return null;
    try { return new Function(`return (function () {\n${SRC.slice(a + WIRE.length, b)}\n});`)(); } catch { return null; }
  };
  const grows = (wire) => {
    const props = {}, watched = [];
    let open = false;
    const bar = { isConnected: true, offsetHeight: 0, classList: { contains: (c) => c === 'hidden' && !open } };
    const g0 = { MutationObserver: globalThis.MutationObserver, ResizeObserver: globalThis.ResizeObserver };
    globalThis.MutationObserver = class { constructor(cb) { this.cb = cb; } observe(el) { watched.push({ kind: 'class', el, cb: this.cb }); } disconnect() { } };
    globalThis.ResizeObserver = class { constructor(cb) { this.cb = cb; } observe(el) { watched.push({ kind: 'size', el, cb: this.cb }); } disconnect() { } };
    try {
      const v = { _disposed: false, _search: { _bar: bar, element: bar }, _updateRuns() { }, _keptHeight: kh(CVS), _container: { style: { setProperty: (k, x) => { props[k] = x; } } }, _keptStrip: null, _headNoteEl: null };
      if (typeof wire === 'function') wire.call(v);
      const fire = (kind) => { for (const w of watched) if (w.kind === kind && w.el === bar) w.cb([]); };
      open = true; bar.offsetHeight = 37; fire('class');   // the person opens the bar: its class changes
      const one = props['--chat-kept-h'];
      bar.offsetHeight = 58; fire('size');                // a long status wraps to a second line: the bar grows, its class unchanged
      return { one, two: props['--chat-kept-h'], watchers: watched.map((w) => w.kind) };
    } finally { for (const k of Object.keys(g0)) { if (g0[k] === undefined) delete globalThis[k]; else globalThis[k] = g0[k]; } }
  };
  const CLASSONLY = anchored(CVS, "      if (typeof ResizeObserver === 'function') { try { this._searchBarRo = new ResizeObserver(() => this._keptHeight?.()); this._searchBarRo.observe(this._search._bar); } catch { } }\n", '', 'the class watcher only');
  const d1 = grows(wireOf(CVS)), d1r = grows(wireOf(CLASSONLY));
  ok(typeof wireOf(CVS) === 'function' && d1.one === '37px' && d1.two === '58px' && J(d1.watchers) === J(['class', 'size']),
    `(d) the bar measured itself: opened, the kept height is ${d1.one} (the class watcher's call, kept); its status wrapped to a second line, the kept height follows to ${d1.two} — the chip and the pill sit below it`, d1);
  ok(d1r.one === '37px' && d1r.two === '37px', `RED (the class watcher only): the bar grew with no class change and the kept height stayed ${d1r.two} — the chip and the pill cover the second line`, d1r);
}

console.log('§㉓ THE LEGS THE THIRD READER FOUND MISSING (主开发 r9484): the page cap, closing stops the paging, the asker hanging up, a file replaced mid-ask, the retired asks, a conversation with no file');
SECT.push(['㉓', Date.now()]);
{
  // 1. THE PAGE CAP: PAGE_HITS_MAX results a search, then the older part said not searched ('page-cap'). No seam hands the cap small: the
  //    stand-in answers pages of 1000 hits
  const CAPN = 1000, PAGESK = 7;
  const capPage = (k) => ({ hits: Array.from({ length: CAPN }, (_, j) => ({ id: `${SIDKEY}:m:msg_e5a${(k * CAPN + j).toString(16).padStart(8, '0')}`, line: 100000 - (k * CAPN + j), ts: 0, role: 'assistant', preview: 'lantern' })),
    covered: [100000 - (k + 1) * CAPN, 100000 - k * CAPN], notSearched: [], more: k < PAGESK - 1, before: k < PAGESK - 1 ? 100000 - (k + 1) * CAPN : null });
  const capScene = async (CSm) => { const cs = pageOf(CSm); let n = 0; await withFetch(async () => answer(capPage(n++)), () => cs._executeSearch('lantern')); return { asks: n, kept: cs._serverSearchResults.length, status: cs._searchStatus.textContent }; };
  const NOCAP = await bundleSearch(anchored(CS_SRC, "        else if (this._serverSearchResults.length >= PAGE_HITS_MAX) { S.notSearched.push({ from: 0, to: data.before, why: 'page-cap' }); S.going = false; }\n", '', 'no page cap'));
  const c1 = await capScene(CS), c1r = await capScene(NOCAP);
  const CAPW = `Not searched: lines 1–${100000 - 5 * CAPN} (past the ${CS.PAGE_HITS_MAX} results this window keeps)`;
  ok(CS.PAGE_HITS_MAX === 5 * CAPN && c1.asks === 5 && c1.kept === CS.PAGE_HITS_MAX && c1.status === `1/${CS.PAGE_HITS_MAX} · ${CAPW}`,
    `1. the page cap: ${c1.asks} pages, ${c1.kept} results kept, then no older page — «${c1.status}»`, c1);
  ok(c1r.asks === PAGESK && c1r.kept === PAGESK * CAPN && !/past the/.test(c1r.status), `1. RED (the cap's line removed): ${c1r.asks} pages, ${c1r.kept} results, nothing said («${c1r.status}»)`, c1r);
  // 2. CLOSING THE SEARCH STOPS THE PAGING: a bar the person closes while the first page is asked
  const closeScene = async (CSm) => {
    let closed = false, n = 0;
    const cs = pageOf(CSm, { _bar: { classList: { contains: (c) => c === 'hidden' && closed, remove() { }, add() { } } } });
    await withFetch(async () => { const a = answer(PAGES_A[Math.min(n, PAGES_A.length - 1)]); n++; closed = true; return a; }, () => cs._executeSearch('lantern'));
    return { asks: n, kept: cs._serverSearchResults.length };
  };
  const NOCLOSE = await bundleSearch(anchored(CS_SRC, "        if (this._bar?.classList?.contains('hidden')) return;   // the person closed the search: no older page is asked\n", '', 'paging on behind a closed bar'));
  const k2 = await closeScene(CS), k2r = await closeScene(NOCLOSE);
  ok(k2.asks === 1 && k2.kept === 0, `2. the bar closed while its first page was asked: ${k2.asks} ask, nothing kept, no older page asked`, k2);
  ok(k2r.asks === PAGES_A.length && k2r.kept === 5, `2. RED (the line removed): ${k2r.asks} asks behind a closed bar`, k2r);
  // 3. THE ASKER HANGING UP ENDS THE WALK: the route's `res.on('close')` aborts the ask; the answer is `stopped` (nothing written)
  const hangUp = async (handle) => {
    const H = heldPool(); CX._setTranscriptPoolForTest(H.pool);
    try {
      const A = GETbg(handle, q8({ search: QK, page: '1' }));
      await until(() => H.searches() >= 1);
      A.res.fire('close');   // the asker hangs up while the walk's first step is out
      H.release(); await A.done;
      return { body: A.res.body, ended: A.res.writableEnded, searches: H.searches() };
    } finally { CX._setTranscriptPoolForTest(standIn()); }
  };
  const NOABORT = routeOf(MUT.load(RS_REL, anchored(RS_SRC, "      res.on('close', () => { if (!res.writableEnded) ac.abort(); });\n", '', 'no abort'), 'no-abort'));
  const h3 = await hangUp(H8), h3r = await hangUp(NOABORT);
  ok(h3.body === undefined && h3.ended === true && h3.searches === 1, `3. the asker hung up while the first step was out: the walk ended (${h3.searches} step), the answer \`stopped\` — nothing written`, h3);
  ok(!!h3r.body && Array.isArray(h3r.body.hits) && h3r.body.hits.length > 0, `3. RED (no abort): the walk went on and answered ${h3r.body && h3r.body.hits ? h3r.body.hits.length : 0} hits to nobody`, h3r.body);
  // 4. A FILE REPLACED MID-ASK SAYS CHANGED: before the ask's second step the file is replaced (the same bytes, another file)
  const GF = path.join(HOME, 'gone.jsonl');
  { const G = maker(), FILLG = 'g'.repeat(512 * 1024); for (let i = 0; i < 12; i++) G.person(`gone filler ${i} ${FILLG}`); fs.writeFileSync(GF, G.recs.map((x) => JSON.stringify(x)).join('\n') + '\n'); }
  const replaced = async (CXm) => {
    const pool = standIn(async (n) => { if (n === 2) { const tmp = GF + '.next'; fs.copyFileSync(GF, tmp); fs.renameSync(tmp, GF); } });
    CXm._setTranscriptPoolForTest(pool);
    try { return { r: await ask(CXm, GF, 'claude', 'zzqx-absent', { step: { bytes: 1048576, ms: 600000 } }), calls: pool.calls.length }; } finally { CXm._setTranscriptPoolForTest(standIn()); }
  };
  const IGN = MUT.load(CX_REL, anchored(CX_SRC, "    if (!r || r.gone) { fault = Object.assign(new Error('the transcript changed while it was searched'), { code: FOLDS.SHORT }); break; }", '    if (!r || r.gone) break;', 'the change ignored'), 'gone-ignored');
  let f4, f4r;
  try { f4 = await replaced(CX); f4r = await replaced(IGN); } finally { fs.rmSync(GF, { force: true }); fs.rmSync(GF + '.next', { force: true }); }
  ok(f4.calls >= 2 && f4.r.notSearched.some((x) => x.why === 'changed' && x.from === 0) && f4.r.more === false && f4.r.before === null,
    `4. the file replaced between the ask's steps (${f4.calls} steps asked): the rest said not searched — ${J(f4.r.notSearched)}, \`more\` false`, f4.r);
  ok(f4r.calls >= 2 && !f4r.r.notSearched.some((x) => x.why === 'changed'), `4. RED (a copy that ignores the step's { gone }): nothing said (${J(f4r.r.notSearched)}), \`more\` ${f4r.r.more}`, f4r.r);
  // 5. THE RETIRED ASKS ANSWER 400: `search=` without `page=1`, and `&stream=1`
  const r5 = [await GET(H8, q8({ search: QK })), await GET(H8, q8({ search: QK, stream: '1' }))];
  const OPEN5 = routeOf(MUT.load(RS_REL, anchored(RS_SRC, "    if (req.query.search && !pageAsk) return res.status(400).json({ error: 'search-page-required', code: 'search-page-required' });\n", '', 'the retired asks answered'), 'retired-open'));
  const r5r = await GET(OPEN5, q8({ search: QK, stream: '1' }));
  ok(r5.every((x) => x.code === 400 && !!x.body && x.body.code === 'search-page-required'), `5. the retired asks (\`search=\` alone, \`&stream=1\`) answer ${r5.map((x) => x.code).join(', ')} search-page-required, nothing read`);
  ok(r5r.code === 200 && J(r5r.body) === J({ gap: null }), `5. RED (the line removed): ${r5r.code} ${J(r5r.body)} — a retired ask answered as if nothing were there`);
  // 6. A HUB CONVERSATION WITH NO FILE (a harness that keeps none here: an ACP or Antigravity session — its live list stands in): the card list
  const kref6 = () => ({ backend: 'claude', sessionId: CSID, cwd: CWD, memo: {} });
  const n6 = await svcWith(require(path.join(REPO, SVC_REL))).searchPage(kref6(), null, QK, { prefix: SIDKEY });
  const TOOP = MUT.load(SVC_REL, anchored(SVC_SRC, '    if (!fp || (r.host && (!gap || isDeviceHandle(fp)))) return', '    if (r.host && (!gap || isDeviceHandle(fp))) return', 'the search op asked for a conversation with no file'), 'no-file-op');
  let n6r; try { n6r = await svcWith(TOOP).searchPage(kref6(), null, QK, { prefix: SIDKEY }); } catch (e) { n6r = { threw: String((e && e.message) || e) }; }
  const want6 = KMM.search(QK).map((m) => m.index).reverse();
  ok(n6.oldWay === true && n6.oldRoad === 'list' && n6.more === false && want6.length >= 3 && J(n6.hits.map((h) => h.index)) === J(want6),
    `6. a conversation of the hub's with no file here: its card list, the old way (${n6.hits.length} hits, each with its index)`, n6.hits.map((h) => h.index));
  ok(!n6r.oldWay, `6. RED (the search op asked for it): ${n6r.threw ? 'it threw — ' + n6r.threw.slice(0, 80) : 'no card list (' + J(n6r).slice(0, 120) + ')'}`);
  try { if (typeof esbuild.stop === 'function') await esbuild.stop(); } catch { }   // the bundler's own process ends here (⑬–⑮'s and the follow's bundles), not at the suite's exit
}

console.log('§㉔ ONE NUMBER (主开发 r9687 (e)): the hub loop\'s longest turn at a first-page ask over a large live list — the seam\'s text pass, the release\'s card-list search beside it');
SECT.push(['㉔', Date.now()]);
{
  // A LIVE LIST of about 2000 cards (made up), a tenth of them tool cards whose result is 512 KiB: the resident list of a large live
  // conversation. The REAL first-page ask (searchPage: the op over a one-line file that holds no hit, then joinResident — the seam reads
  // the text of every card the walk cannot see, a live card carrying no line) and, beside it, the release's road over the same list
  // (searchIndexed → mm.search), each ONCE; the loop's longest turn read by perf_hooks' delay histogram (1 ms resolution). The numbers
  // are PRINTED and judged nothing (no clock bound in a fast suite): only that both ran and their hits agree in count.
  const { monitorEventLoopDelay } = require('node:perf_hooks');
  const CSID6 = 'e5e50000-0000-4000-8000-0000000a0006', SIDKEY6 = 'e5e50000-0000-4000-8000-0000000b0006', WORD = 'cormorant';
  const OUT = 'a made-up line of a tool\'s output, nothing to find in it\n'.repeat(Math.ceil(512 * 1024 / 56)).slice(0, 512 * 1024);   // ONE string, every result holds it
  const L = maker();
  for (let g = 0; g < 200; g++) {   // ten cards a round: four questions and answers (the first answer holds the word), a question, a tool card
    for (let k = 0; k < 4; k++) { L.person(`note ${g}.${k}`); L.said(`msg_e59${(g * 8 + k).toString(16).padStart(7, '0')}`, text(k === 0 ? `Noted ${g}: a ${WORD} on the pier.` : `Noted ${g}.${k}.`)); }
    L.person(`run ${g}`);
    const tid = `toolu_e59${g.toString(16).padStart(7, '0')}`;
    L.said(`msg_e59${(g * 8 + 7).toString(16).padStart(7, '0')}`, call(tid, `cat made-up-${g}.log`));
    L.result(tid, OUT);
  }
  const LMM = HP.withInputs({ sent: [], hideEmptyHooks: true }, () => { const mm = createMessageManager('claude', SIDKEY6, { threadId: CSID6 }); mm.convertHistory(L.recs); return mm; });
  const fp6 = path.join(HOME, PROJ_REL, CSID6 + '.jsonl');
  fs.writeFileSync(fp6, JSON.stringify(L.recs[0]) + '\n');   // the walk's first page: one line, no hit on disk
  ACTIVE.set(SIDKEY6, { backend: 'claude', claudeSessionId: CSID6, backendSessionId: CSID6, host: null, cwd: CWD, _normalizer: LMM, _historyLoaded: true });
  /** the loop's longest turn while `fn` runs: the delay histogram's max, read after one more turn of the loop (its sample lands there) */
  const longest = async (fn) => {
    const h = monitorEventLoopDelay({ resolution: 1 });
    h.enable();
    try { const r = await fn(); await sleep(2); return { r, ms: Math.round(h.max / 1e6) }; } finally { h.disable(); }
  };
  try {
    const ref6 = () => ({ backend: 'claude', sessionId: CSID6, cwd: CWD, memo: {} });
    const svc = svcWith(require(path.join(REPO, SVC_REL)));
    const seam = await longest(() => svc.searchPage(ref6(), fp6, WORD, { prefix: SIDKEY6 }));
    const rel = await longest(() => svc.searchIndexed(ref6(), WORD));
    const hits = Array.isArray(seam.r && seam.r.hits) ? seam.r.hits : [], matches = Array.isArray(rel.r && rel.r.matches) ? rel.r.matches : [];
    // 主开发 r9914 (v): WHETHER THE WHOLE 512 KiB STOOD IN THE TEXT PASS — a tool card's search text as the seam reads it (card-search-text
    // cardSearchText in the list's own form), its length printed in the same NOTE; judged only that it was read
    const tool = LMM.messages.find((m) => Array.isArray(m && m.content) && m.content.some((b) => b && (b.type === 'tool_result' || b.type === 'tool_call')));
    let toolText = null;
    try { toolText = tool ? String(CT.cardSearchText(tool, CT.formOf(LMM)) || '') : null; } catch { toolText = null; }
    const RESULT_BYTES = Buffer.byteLength(OUT);
    const toolSaid = toolText == null ? 'not read' : toolText.includes(OUT) ? `${toolText.length} characters, the whole ${RESULT_BYTES}-byte result` : `${toolText.length} characters of the ${RESULT_BYTES}-byte result`;
    console.log(`  NOTE ⏱ the seam's text pass on a first page: the loop's longest turn ${seam.ms} ms over ${LMM.messages.length} cards (the release's card-list search: ${rel.ms} ms) — a tool card's text in the pass: ${toolSaid}`);
    ok(hits.length > 0 && hits.length === matches.length,
      `(e) both ran over the same live list (${LMM.messages.length} cards): the first page's seam found ${hits.length} from memory, the release's card-list search ${matches.length} — the same count`, { hits: hits.length, matches: matches.length, covered: seam.r && seam.r.covered });
    ok(toolText != null, `(e) 主开发 r9914 (v): a tool card's search text read as the seam reads it — ${toolSaid} (printed, judged nothing by the clock)`, { tool: tool ? tool.id : null });
  } finally { ACTIVE.delete(SIDKEY6); fs.rmSync(fp6, { force: true }); }
}

console.log('§㉕ THE BAR ON A MOVED FILE (主开发 r10702 (c)): its asks carry the road\'s mark; refused, it searches again ONCE in the present file and says so');
SECT.push(['㉕', Date.now()]);
{
  // the bar's page asks carry the mark the view's road holds (`fileMark`); the hub's `file-moved` refusal drops what was found (lines of the
  // file before it moved) and the search starts again from its newest page in the PRESENT file (the refusal's mark), once, said beside the
  // count; moved AGAIN meanwhile, the search stops and says so — never «No results». A view whose road holds no mark asks as before.
  // RED: the bar without the restart — the hits of the moved file kept as the search's
  const MOVED = 'This conversation\'s saved history moved (forked or replaced) — searched again in it as it is now';
  const AGAIN = 'This conversation\'s saved history moved again while it was searched — press Enter to search it as it is now';
  const run = async (CSm, answers, own = {}) => {
    const urls = [];
    const cs = pageOf(CSm, own);
    await withFetch(async (u) => { urls.push(urlOf(u)); return answer(answers[urls.length - 1] || { hits: [], covered: null, notSearched: [], more: false, before: null }); }, () => cs._executeSearch('Lantern '));
    return { cs, asked: urls.map((u) => [u.searchParams.get('before'), u.searchParams.get('file')]), ids: cs._serverSearchResults.map((h) => keyOf(h.id)), said: cs._searchStatus.textContent };
  };
  const REF = { refused: 'file-moved', file: 'MARK-B' };
  const A = [{ hits: [hitP(5, 50), hitP(4, 45)], covered: [40, 60], notSearched: [], more: true, before: 40 }, REF, { hits: [hitP(9, 90)], covered: [0, 100], notSearched: [], more: false, before: null }];
  const once = await run(CS, A, { _fileMark: () => 'MARK-A' });
  const twice = await run(CS, [REF, { refused: 'file-moved', file: 'MARK-C' }], { _fileMark: () => 'MARK-A' });
  const none = await run(CS, [{ hits: [hitP(1, 5)], covered: [0, 10], notSearched: [], more: false, before: null }]);
  ok(J(once.asked) === J([[null, 'MARK-A'], ['40', 'MARK-A'], [null, 'MARK-B']]) && J(once.ids) === J(['m:msg_e5p0000009']) && J(once.cs.landed) === J([0, 0]) && once.said === '1/1 · ' + MOVED,
    `the asks carry the road's mark (${J(once.asked)}); refused on the older page, the moved file's 2 hits are dropped and the search starts again in the present file: ${J(once.ids)}, landed again, said «${once.said}»`, once);
  ok(J(twice.asked) === J([[null, 'MARK-A'], [null, 'MARK-B']]) && twice.ids.length === 0 && twice.said === AGAIN && J(none.asked) === J([[null, null]]) && J(none.ids) === J(['m:msg_e5p0000001']),
    `moved again while it searched: it stops, said «${twice.said}» (never «No results»); a view whose road holds no mark asks with none (${J(none.asked)})`, { twice, none });
  const NORESTART = await bundleSearch(anchored(CS_SRC, "        if (data && data.refused === 'file-moved') {\n", "        if (false) {\n", 'the bar without its restart'));
  const red = await run(NORESTART, A, { _fileMark: () => 'MARK-A' });
  ok(J(red.ids) === J(['m:msg_e5p0000005', 'm:msg_e5p0000004']) && red.asked.length === 2,
    `RED (the bar without its restart): the moved file's hits are kept as the search's (${J(red.ids)}), nothing asked of the present file`, red);
  // row B-1309 step A3: of a paired machine's conversation the asks carry the mark of the view's own read of the copy. Refused (another file landed
  // over it) the search stops, what it found is dropped, and the VIEW is told: it is drawn again. RED: the bar that does not know the refusal
  const PAIRED = [{ hits: [hitP(5, 50)], covered: null, notSearched: [], more: true, before: 40 }, { refused: 'resident-moved' }], ofCopy = async (CSm) => {
    const told = [], urls = [], cs = pageOf(CSm, { _getSessionIds: () => ({ backend: 'claude', backendSessionId: CSID, cwd: CWD, host: 'h-1' }), _listMark: () => '41', _listSid: () => 'v-1', _listMoved: (m) => told.push(m) });
    await withFetch(async (u) => { urls.push(urlOf(u)); return answer(PAIRED[urls.length - 1] || { hits: [], covered: null, notSearched: [], more: false, before: null }); }, () => cs._executeSearch('Lantern '));
    return { asked: urls.map((u) => u.searchParams.get('rs')), told, ids: cs._serverSearchResults.map((h) => keyOf(h.id)), said: cs._searchStatus.textContent };
  };
  const paired = await ofCopy(CS), unheard = await ofCopy(await bundleSearch(anchored(CS_SRC, "if (data && data.refused === 'resident-moved') {", 'if (false) {', 'the refusal not known')));
  ok(J(paired.asked) === J(['41', '41']) && J(paired.told) === J(['41']) && paired.ids.length === 0 && paired.said === AGAIN && unheard.told.length === 0 && J(unheard.ids) === J(['m:msg_e5p0000005']),
    `a paired machine's copy that another file landed over: each ask carries the view's mark, the refusal stops the search and tells the view (${J(paired)}); RED: the old file's hit is kept, the view not told (${J(unheard)})`, { paired, unheard });
  // …and a search that has ended: the view is drawn from another file's list, what was found is dropped and said, and Enter searches again. RED: the hits kept without their places
  const OUT = 'This conversation was read again, so what this search had found is out of date — press Enter to search it again', GONE = '    if (!this._searchQuery) return;\n    this._searchAbort?.abort();';
  const redrawn = async (CSm) => {
    let asks = 0; const cs = pageOf(CSm); cs._input.value = 'Lantern';
    return withFetch(async () => { asks++; return answer({ hits: [hitP(5, 50)], covered: null, notSearched: [], more: false, before: null }); }, async () => {
      await cs._executeSearch('Lantern'); cs.placesGone(); const left = cs._serverSearchResults.length, said = cs._searchStatus.textContent;
      cs._enterPressed(1); for (let i = 0; i < 200 && (asks < 2 || cs._searching); i++) await new Promise((r) => setTimeout(r, 5));
      return { left, said, asks, then: cs._serverSearchResults.length };
    });
  };
  const anew = await redrawn(CS), keeps = await redrawn(await bundleSearch(anchored(CS_SRC, GONE, '    for (const h of this._serverSearchResults || []) h.index = null;\n    if (true) return;', 'the hits kept without their places')));
  ok(anew.left === 0 && anew.said === OUT && anew.asks === 2 && anew.then === 1 && keeps.left === 1 && keeps.asks === 1, `the view drawn from another file's list drops what a search had found and says so, and Enter searches again (${J(anew)}); RED: ${J(keeps)}`, { anew, keeps });
}

console.log('§㉗ ONE FILE FROM THE FIRST PAGE ON, AND A PRESS ATTENDED (主开发 r10742): the page names its file; a hit\'s jump carries the bar\'s mark');
SECT.push(['㉗', Date.now()]);
{
  // (2) the page ask NAMES the file it was read from (`file`, the hub's mark) — asked with no mark too; a bar whose view holds no mark takes
  //     the first page's and sends it with every later page (the search is of ONE file from its first page on). RED: the bar that never learns
  // (1) after the bar searched again in the present file, its hits name THAT file, and a press's jump carries it (jumpToFileMatch hands it
  //     to the teleport, once) — the hit lands on its own card in the present file; a file moved again since: the road's own «moved» row.
  //     RED: the jump that drops the hit's mark (the view's map mark rides: the stale file's, refused as moved — the hit lands nowhere)
  const named = { s: await askOf(H8, SIDKEY, CSID, QK), b: await askOf(H8, SIDKEY2, CSID2, QK) };
  const MS2 = await GET(H8, { backend: 'claude', backendSessionId: CSID, cwd: CWD, sid: SIDKEY, search: QK, page: '1', file: 'AAAAAAAAAAAAAAAA' });
  ok(typeof named.s.body.file === 'string' && named.s.body.file.length === 16 && named.s.body.file === MS2.body.file && typeof named.b.body.file === 'string' && named.b.body.file !== named.s.body.file,
    `a page asked with no mark names its file (the small one, held whole: ${named.s.body.file}; the big one: ${named.b.body.file}) — the mark a refusal names for it`, { s: named.s.body.file, b: named.b.body.file });
  const run = async (CSm, answers, own = {}) => {
    const urls = [];
    const cs = pageOf(CSm, own);
    await withFetch(async (u) => { urls.push(urlOf(u)); return answer(answers[urls.length - 1] || { hits: [], covered: null, notSearched: [], more: false, before: null }); }, () => cs._executeSearch('Lantern '));
    return { cs, asked: urls.map((u) => [u.searchParams.get('before'), u.searchParams.get('file')]) };
  };
  const P2 = [{ hits: [hitP(5, 50)], covered: [40, 60], notSearched: [], more: true, before: 40, file: 'MARK-A' }, { hits: [hitP(3, 30)], covered: [0, 40], notSearched: [], more: false, before: null, file: 'MARK-A' }];
  const learn = await run(CS, P2);
  const NOLEARN = await bundleSearch(anchored(CS_SRC, "        if (!S.file && data && typeof data.file === 'string' && data.file) S.file = data.file;\n", '', 'the bar that never learns its file'));
  const blind = await run(NOLEARN, P2);
  ok(J(learn.asked) === J([[null, null], ['40', 'MARK-A']]) && J(blind.asked) === J([[null, null], ['40', null]]),
    `a view with no mark: the first page names its file and every later page carries it (${J(learn.asked)}); RED (the bar that never learns): the older page asked with none (${J(blind.asked)})`);
  const REF = { refused: 'file-moved', file: 'MARK-B' };
  const again = await run(CS, [REF, { hits: [hitP(9, 90)], covered: [0, 100], notSearched: [], more: false, before: null, file: 'MARK-B' }], { _fileMark: () => 'MARK-A' });
  const hitFile = again.cs._serverSearchResults.map((h) => h.file);
  // the press: the real jumpToFileMatch hands the hit's mark to the teleport (once); the real _seekTeleport's ask carries it
  const SEEK_SRC = read('src/lib/chat-view-seek.js');
  const fnOf = (SRC, head, next, free = {}) => {
    const a = SRC.indexOf(head), b = a < 0 ? -1 : SRC.indexOf(next, a);
    if (a < 0 || b < 0) return null;
    const src = SRC.slice(a, b).trim().replace(/,$/, '').replace(/^async (\w+)\(/, 'async function $1(');
    const names = Object.keys(free);
    try { return new Function(...names, `return (${src});`)(...names.map((k) => free[k])); } catch { return null; }
  };
  const jumpOf = (SRC) => fnOf(SRC, '    async jumpToFileMatch(match) {', '    _scrollToNearestTs(', { cardElOf: CS.cardElOf });
  const teleOf = (SRC) => fnOf(SRC, '    async _seekTeleport(line) {', '    async jumpToFileMatch(match) {', { t: (x) => x });
  const press = async (jump, tele, hit, own = {}) => {
    const asks = [];
    const v = { _teleported: true, _gapMapFile: 'MARK-A', _programmaticScroll: false, _jumpGuardTimer: null, _disposed: false, _messageList: { querySelectorAll: () => [] },
      _searchCardEl: () => null, _gapElForLine: () => null, _nearestElByTs: () => null, _tsOfRenderedEl: () => 0, _scrollElStable() { }, _reportVisibleTsRange() { }, _trace() { },
      _gapQueryBase: () => 'q=1', _gapSidQ: () => '', _atQ: () => '', _beginHistoryLoad: () => () => { }, _showHistoryStatus() { },
      _gapFetch: async (url) => { asks.push(new URL(url, 'http://hub').searchParams.get('file')); return { ok: true, data: { refused: 'file-moved', file: 'MARK-B' } }; }, ...own };
    v._seekTeleport = tele;
    const raf = globalThis.requestAnimationFrame; globalThis.requestAnimationFrame = (f) => setTimeout(f, 0);
    try { await jump.call(v, hit); clearTimeout(v._jumpGuardTimer); } catch { } finally { if (raf) globalThis.requestAnimationFrame = raf; else delete globalThis.requestAnimationFrame; }
    return { asks, left: v._teleFileNext == null };
  };
  const HIT2 = { id: `${SIDKEY}:m:msg_e5r0000009`, line: 90, ts: T0 + 90, file: 'MARK-B' };
  const real = await press(jumpOf(SEEK_SRC), teleOf(SEEK_SRC), HIT2), map = await press(jumpOf(SEEK_SRC), teleOf(SEEK_SRC), { ...HIT2, file: undefined });
  const DROP = anchored(SEEK_SRC, 'this._teleFileNext = match.file || null; ', '', 'the jump that drops the hit\'s mark');
  const red = await press(jumpOf(DROP), teleOf(DROP), HIT2);
  ok(J(hitFile) === J(['MARK-B']) && J(real.asks) === J(['MARK-B']) && real.left && J(map.asks) === J(['MARK-A']) && J(red.asks) === J(['MARK-A']),
    `after the bar searched again in the present file its hits name it (${J(hitFile)}); a press's jump carries the hit's mark (${J(real.asks)}), handed once; a jump with no hit mark carries the map's (${J(map.asks)}); RED (the jump that drops the hit's mark): the stale map's (${J(red.asks)}) — refused as moved`);
  // 主开发 r10970 B4: a jump whose teleport returns early (no query base) leaves NO hit mark for the next, unrelated jump; RED (the mark
  // taken after the early return, as before): the next jump would carry it and be refused as moved
  const EARLY = { _gapQueryBase: () => null };
  const early = await press(jumpOf(SEEK_SRC), teleOf(SEEK_SRC), HIT2, EARLY);
  const LATE = anchored(SEEK_SRC, '    const handed = this._teleFileNext;\n    this._teleFileNext = null;\n    const base = this._gapQueryBase();\n    if (!base) return null;\n',
    '    const base = this._gapQueryBase();\n    if (!base) return null;\n    const handed = this._teleFileNext;\n    this._teleFileNext = null;\n', 'the hit\'s mark taken after the early return');
  const lingers = await press(jumpOf(LATE), teleOf(LATE), HIT2, EARLY);
  ok(early.left && J(early.asks) === '[]' && !lingers.left && J(lingers.asks) === '[]',
    `a jump whose teleport asks nothing (no query base) leaves no hit mark behind (${early.left}); RED (the mark taken after the early return): it lingers for the next jump (${!lingers.left})`, { early, lingers });
}

console.log('§㉘ THE OLD WAY\'s SCAN AND THE LINE BOUND (row B-54e3, 主开发 r11142 / r11145): a paired machine\'s whole-file scan rides the one carry');
SECT.push(['㉘', Date.now()]);
{
  // (1) A LINE PAST THE BOUND (of bytes) is never decoded, pre-filtered, parsed or held whole: read, counted, let go, said ONCE
  //     (`notRead`); the lines under it are matched as before, with the line numbers a plain reader gives. RED: today's scan
  //     (70628e80a), planted — the whole line lowered and parsed, a match inside it answered, nothing said.
  // (2) THE LAST LINE, past the bound with no newline after it, is said too; THE LIST IS BOUNDED: the first NOT_READ_MAX in file order,
  //     the rest a count. RED: a copy whose list has no bound.
  // (3) THE HUB: the agent's answer is ANOTHER PARTY's DATA — its lines become the page's spans only as whole numbers inside the file's
  //     own lines, in order, at most NOT_READ_MAX, the rest ONE counted span; a bad shape is one span with no place («not read»), never a
  //     throw and never empty; an older agent's answer (no field) reads as today. REDS: the mapping cut (the long line unsaid); a copy
  //     that trusts the agent's list (a bad shape unsaid, a list as long as the agent's).
  // (4) THE PAGE: the counted span joins «and N more». RED: today's words (the count drawn as a span with no count).
  const BOUND = 64 * 1024, CHUNK = 16 * 1024;
  const rec = (i, text) => JSON.stringify({ type: 'user', uuid: U(900 + i), timestamp: '2026-12-10T00:00:00Z', message: { role: 'user', content: text } });
  const fileOf = (name, lines, nl = true) => { const fp = path.join(HOME, `${name}.jsonl`); fs.writeFileSync(fp, lines.join('\n') + (nl ? '\n' : '')); return fp; };
  const measured = (fn) => {   // the longest string handed to the decoder, the pre-filter's lowering and the parse, while fn runs
    const mx = { decode: 0, lower: 0, parse: 0 };
    const P = JSON.parse, L = String.prototype.toLowerCase, D = Buffer.prototype.toString;
    JSON.parse = function (s, ...a) { if (typeof s === 'string' && s.length > mx.parse) mx.parse = s.length; return P.call(this, s, ...a); };
    String.prototype.toLowerCase = function () { if (this.length > mx.lower) mx.lower = this.length; return L.call(this); };
    Buffer.prototype.toString = function (...a) { const s = D.apply(this, a); if (s.length > mx.decode) mx.decode = s.length; return s; };
    try { return { r: fn(), mx }; } finally { JSON.parse = P; String.prototype.toLowerCase = L; Buffer.prototype.toString = D; }
  };
  const TODAY = MUT.load(CX_REL, anchored(CX_SRC, "// ROW B-54e3 (主开发 r11142 / r11145, lane lg-rewind): THE OLD WAY's SCAN RIDES THE ONE CARRY (src/line-bound.js: the one number,\n// the one carry). A line longer than the line bound — of BYTES — is never decoded, never handed to the pre-filter or the parse and\n// never held whole: its bytes are read, counted and let go, and it is SAID once in the answer (`notRead`: its line and its bytes, the\n// first NOT_READ_MAX in file order, then `notReadMore`: how many more, a count). The lines under it are matched as before, with the\n// same line numbers; a line is decoded whole (a character across two chunks is never cut in two). What the scan holds at once: its\n// one chunk and, of an unfinished line, at most the bound (the carry's heldMax); a line across chunks is handed as ONE buffer of at\n// most the bound. `opts` (tests only): bound, chunk, and `seen` (the carry's heldMax, given back). The time of the pass on the\n// agent's loop is the device op's (E10's block), not this bound's\nconst NOT_READ_MAX = 32;\nfunction searchJsonlFull(fp, backend, query, maxResults = 500, { bound = lineBound, chunk = LINE_INDEX_CHUNK, seen = null, to = Infinity } = {}) {   // to: the first line not read (B-437e unit 1 B2: an earlier file's, where the history left it)\n  const q = String(query || '').toLowerCase();\n  if (!q) return { matches: [], truncated: false };\n  fp = plainJsonlPath(fp);\n  const stat = fs.statSync(fp);\n  const fd = fs.openSync(fp, 'r');\n  const matches = [], notRead = [];\n  let truncated = false, full = false, notReadMore = 0, line = 0;\n  const carry = lineCarry({ bound });\n  /** one line's fact, in file order → false once the answer is full (a line past the 500th match: truncated, as before) */\n  const take = (f) => {\n    if (line >= to) { full = true; return false; }\n    if (matches.length >= maxResults) { truncated = true; full = true; return false; }\n    const at = line++;\n    if (f.over) { if (notRead.length < NOT_READ_MAX) notRead.push({ line: at, bytes: f.bytes }); else notReadMore++; return true; }\n    const m = _matchJsonlLine(f.line.toString('utf-8').trim(), at, backend, q);\n    if (m) matches.push(m);\n    return true;\n  };\n  try {\n    const size = Math.max(1, Math.floor(Number(chunk) || LINE_INDEX_CHUNK));\n    const buf = Buffer.alloc(size);\n    let pos = 0;\n    while (pos < stat.size && !full && matches.length < maxResults) {\n      const n = readExactSync(fd, buf, 0, size, pos);   // r7700: the counted reader — the walk moves by the count\n      if (n <= 0) break;\n      for (const f of carry.push(buf.subarray(0, n), pos)) if (!take(f)) break;   // each fact read before the next push (a view of buf)\n      pos += n;\n    }\n    if (matches.length >= maxResults && line < to && (pos < stat.size || carry.tail())) truncated = true;   // r11150 (2): an unfinished last line after the last match is said too («past the first N found»)\n    else if (!full && matches.length < maxResults) for (const f of carry.end()) take(f);   // the last line, with no newline after it\n  } finally { fs.closeSync(fd); }\n  if (seen && typeof seen === 'object') seen.heldMax = carry.heldMax;\n  return { matches, truncated, ...(notRead.length ? { notRead, notReadMore } : {}) };\n}\n", "const NOT_READ_MAX = 32;   // (kept: the module names it)\nfunction searchJsonlFull(fp, backend, query, maxResults = 500) {\n  const q = String(query || '').toLowerCase();\n  if (!q) return { matches: [], truncated: false };\n  fp = plainJsonlPath(fp);\n  const stat = fs.statSync(fp);\n  const fd = fs.openSync(fp, 'r');\n  const matches = [];\n  let truncated = false;\n  try {\n    const buf = Buffer.alloc(LINE_INDEX_CHUNK);\n    let pos = 0, line = 0, carry = '';\n    while (pos < stat.size && matches.length < maxResults) {\n      const n = readExactSync(fd, buf, 0, LINE_INDEX_CHUNK, pos);   // r7700: the counted reader — the walk moves by the count\n      if (n <= 0) break;\n      const text = carry + buf.toString('utf-8', 0, n);\n      const parts = text.split('\\n');\n      carry = parts.pop();\n      for (const raw of parts) {\n        if (matches.length >= maxResults) { truncated = true; break; }\n        const m = _matchJsonlLine(raw.trim(), line++, backend, q);\n        if (m) matches.push(m);\n      }\n      pos += n;\n    }\n    if (matches.length >= maxResults && pos < stat.size) truncated = true;\n    else if (matches.length < maxResults) { const m = _matchJsonlLine(carry.trim(), line, backend, q); if (m) matches.push(m); }\n  } finally { fs.closeSync(fd); }\n  return { matches, truncated };\n}\n", "today's scan"), 'scan-today');
  const UNBOUNDED = MUT.load(CX_REL, anchored(CX_SRC, "    if (f.over) { if (notRead.length < NOT_READ_MAX) notRead.push({ line: at, bytes: f.bytes }); else notReadMore++; return true; }\n", "    if (f.over) { notRead.push({ line: at, bytes: f.bytes }); return true; }\n", 'the list with no bound'), 'scan-list');
  // (1)
  const BIG = rec(2, 'an old lantern ' + 'x'.repeat(BOUND * 3));
  const L1 = [rec(0, 'a lantern lit'), rec(1, 'nothing here'), BIG, rec(3, 'the lantern again'), rec(4, 'nothing'), rec(5, 'lantern, the last')];
  const F1 = fileOf('scan-bound', L1);
  const want1 = L1.map((l, i) => (l.includes(QK) && Buffer.byteLength(l) <= BOUND ? i : -1)).filter((i) => i >= 0);
  const seen1 = {};
  const c1 = measured(() => CX.searchJsonlFull(F1, 'claude', QK, 500, { bound: BOUND, chunk: CHUNK, seen: seen1 }));
  const t1 = measured(() => TODAY.searchJsonlFull(F1, 'claude', QK, 500));
  const big = Buffer.byteLength(BIG);
  ok(J(c1.r.matches.map((m) => m.line)) === J(want1) && J(c1.r.notRead) === J([{ line: 2, bytes: big }]) && c1.r.notReadMore === 0 && c1.r.truncated === false
     && seen1.heldMax <= BOUND && c1.mx.decode <= BOUND && c1.mx.lower <= BOUND && c1.mx.parse <= BOUND,
    `(1) a line of ${big} bytes past the bound of ${BOUND} (a chunk of ${CHUNK}): the lines around it matched with a plain reader's numbers (${J(c1.r.matches.map((m) => m.line))}); it is said once (${J(c1.r.notRead)}); the carry held at most ${seen1.heldMax} bytes of a line; the longest decoded ${c1.mx.decode}, lowered ${c1.mx.lower}, parsed ${c1.mx.parse} — none past the bound`, { c1: { ...c1.r, mx: c1.mx }, seen1 });
  ok((J(t1.r.matches.map((m) => m.line)) !== J(want1) && t1.r.notRead === undefined && t1.mx.parse >= big && t1.mx.lower >= big),
    `RED (today's scan): a match inside the long line answered (${J(t1.r.matches.map((m) => m.line))}), the line lowered (${t1.mx.lower}) and parsed (${t1.mx.parse}) whole, nothing said (${J(t1.r.notRead)})`);
  // (2)
  const L2 = [rec(0, 'a lantern lit'), rec(1, 'the last line, a lantern ' + 'y'.repeat(BOUND * 2))];
  const F2 = fileOf('scan-last', L2, false);
  const c2 = CX.searchJsonlFull(F2, 'claude', QK, 500, { bound: BOUND, chunk: CHUNK }), t2 = TODAY.searchJsonlFull(F2, 'claude', QK, 500);
  const SMALL = 256, L3 = [];
  for (let i = 0; i < 80; i++) L3.push(i % 2 ? rec(i, 'lantern ' + i) : rec(i, 'z'.repeat(SMALL * 2)));
  const F3 = fileOf('scan-many', L3);
  const c3 = CX.searchJsonlFull(F3, 'claude', QK, 500, { bound: SMALL, chunk: 1024 }), u3 = UNBOUNDED.searchJsonlFull(F3, 'claude', QK, 500, { bound: SMALL, chunk: 1024 });
  const evens = (n) => Array.from({ length: n }, (_, k) => 2 * k);
  ok(J(c2.matches.map((m) => m.line)) === J([0]) && J(c2.notRead) === J([{ line: 1, bytes: Buffer.byteLength(L2[1]) }])
     && CX.NOT_READ_MAX === 32 && J(c3.notRead.map((x) => x.line)) === J(evens(32)) && c3.notReadMore === 8 && c3.matches.length === 40,
    `(2) the last line past the bound with no newline: said (${J(c2.notRead)}), its match not answered; forty lines past the bound: the first ${CX.NOT_READ_MAX} said in file order, ${c3.notReadMore} more counted, the forty matches between them answered`);
  ok((J(t2.matches.map((m) => m.line)) !== J([0]) && t2.notRead === undefined && u3.notRead.length === 40),
    `RED: today's scan answers the long last line (${J(t2.matches.map((m) => m.line))}) and says nothing; a list with no bound names all ${u3.notRead.length}`);
  // r11150 (2): THE ANSWER EXACTLY FULL — the last match on the last whole line with an unfinished line after it: truncated, so the hub's
  // «past the first N found» names it. RED: the release's rule (only bytes not yet read made it truncated: the unfinished line unsaid)
  const L4 = [rec(0, 'lantern a'), rec(1, 'lantern b'), rec(2, 'lantern c'), rec(3, 'an unfinished line')];
  const F4 = fileOf('scan-full', L4, false), F4n = fileOf('scan-full-nl', L4.slice(0, 3));
  const FULL_RED = MUT.load(CX_REL, anchored(CX_SRC, "    if (matches.length >= maxResults && line < to && (pos < stat.size || carry.tail())) truncated = true;   // r11150 (2): an unfinished last line after the last match is said too («past the first N found»)\n    else if (!full && matches.length < maxResults) for (const f of carry.end()) take(f);", "    if (matches.length >= maxResults && pos < stat.size) truncated = true;\n    else if (!full && matches.length < maxResults) for (const f of carry.end()) take(f);", 'the unfinished last line unsaid'), 'scan-full');
  const c4 = CX.searchJsonlFull(F4, 'claude', QK, 3, { bound: BOUND, chunk: CHUNK }), c4n = CX.searchJsonlFull(F4n, 'claude', QK, 3, { bound: BOUND, chunk: CHUNK });
  const r4f = FULL_RED.searchJsonlFull(F4, 'claude', QK, 3, { bound: BOUND, chunk: CHUNK });
  ok(c4.matches.length === 3 && c4.truncated === true && c4n.matches.length === 3 && c4n.truncated === false,
    `(2b) the answer exactly full (3 of 3) with an unfinished line after its last match: truncated (${c4.truncated}); the same file ending on its last match's newline: not (${c4n.truncated})`);
  ok(r4f.truncated === false, `RED (the release's rule): the unfinished last line after the 3rd match unsaid (truncated ${r4f.truncated})`);
  // (3)
  const hostsOf28 = (ans) => ({ deviceBounded: async () => ({ connect: async () => ({ info: { capabilities: ['transcript-op', 'gap-snap', 'gap-parts', 'read-once'] } }), transcriptOp: async () => ans }) });
  const pageWith = async (TSVm, extra, lines = 40) => {
    try { return await TSVm.createTranscriptService({ activeSessions: new Map(), createSessionMessages: () => ({}), hosts: hostsOf28({ matches: [{ line: 9, ts: 2, role: 'user', preview: 'a lantern' }], truncated: false, ...extra }) })
      .searchPage({ backend: 'claude', sessionId: CSID, cwd: CWD, host: 'paired-a', memo: {} }, '\u0000device:paired-a', QK, { gap: { totalLines: lines } }); }
    catch (e) { return { threw: String((e && e.message) || e) }; }
  };
  const TSV28 = require(path.join(REPO, SVC_REL));
  const CUT = MUT.load(SVC_REL, anchored(SVC_SRC, ' : []), ...notReadSpans(res, to)], more: false', ' : [])], more: false', 'the mapping cut'), 'map-cut');
  const TRUST = MUT.load(SVC_REL, anchored(SVC_SRC, '  const notReadSpans = (res, lines) => {\n',
    "  const notReadSpans = (res) => (Array.isArray(res && res.notRead) ? res.notRead.map((x) => ({ from: x.line, to: x.line + 1, why: 'line-bound' })) : []);\n  const judgedForRed = (res, lines) => {\n", 'the agent trusted'), 'map-trust');
  const range = (a, b) => Array.from({ length: b - a }, (_, k) => ({ line: a + k, bytes: 70000000 }));
  const g1 = await pageWith(TSV28, { notRead: [{ line: 4, bytes: 70000000 }], notReadMore: 0 });
  const g2 = await pageWith(TSV28, { notRead: range(1, 33), notReadMore: 5 });
  const g3 = await pageWith(TSV28, { notRead: range(0, 100000), notReadMore: 0 }, 200000);
  const old = await pageWith(TSV28, {});
  const BADS = { 'not a list': { notRead: 'x' }, 'a line past whole numbers': { notRead: [{ line: 1e21, bytes: 5 }] },
    'a negative size': { notRead: [{ line: 3, bytes: -1 }] }, 'out of order': { notRead: [{ line: 5, bytes: 9 }, { line: 2, bytes: 9 }] }, 'a line as words': { notRead: [{ line: '3', bytes: 9 }] },
    'a negative count': { notRead: [{ line: 1, bytes: 9 }], notReadMore: -3 }, 'a count with no line': { notRead: [], notReadMore: 4 } };
  const bads = {};
  for (const [k, v] of Object.entries(BADS)) bads[k] = await pageWith(TSV28, v);
  const badOk = Object.values(bads).every((p) => !p.threw && J(p.notSearched) === J([{ why: 'line-bound' }]));
  // r11150 (1): AT OR PAST THE HUB's COUNT is TRUE BUT BEYOND (the file grew after the hub counted it): counted, never placed
  const GROWN = { notRead: [{ line: 4, bytes: 9 }, { line: 45, bytes: 9 }, { line: 47, bytes: 9 }] };
  const grown = await pageWith(TSV28, GROWN), allPast = await pageWith(TSV28, { notRead: [{ line: 40, bytes: 9 }, { line: 41, bytes: 9 }] });
  const countPast = await pageWith(TSV28, { notRead: [{ line: 1, bytes: 9 }], notReadMore: 100 }), noCount = await pageWith(TSV28, { notRead: [{ line: 1, bytes: 9 }, { line: 3, bytes: 9 }] }, null);
  const beyondOk = J(grown.notSearched) === J([{ from: 4, to: 5, why: 'line-bound', bytes: 9 }, { why: 'line-bound', more: 2 }])
    && J(allPast.notSearched) === J([{ why: 'line-bound' }, { why: 'line-bound', more: 1 }])
    && J(countPast.notSearched) === J([{ why: 'line-bound' }])   // r11164 K2: 101 named lines no file of 40 can hold — a bad shape
    && J(noCount.notSearched) === J([{ why: 'line-bound' }, { why: 'line-bound', more: 1 }]);
  ok(J(g1.notSearched) === J([{ from: 4, to: 5, why: 'line-bound', bytes: 70000000 }]) && g2.notSearched.length === 33 && J(g2.notSearched[32]) === J({ why: 'line-bound', more: 5 })
     && g3.notSearched.length === 33 && J(g3.notSearched[32]) === J({ why: 'line-bound', more: 100000 - 32 }) && J(old.notSearched) === '[]' && badOk && beyondOk,
    `(3) the hub: one line said → one span (${J(g1.notSearched)}); 32 + 5 → 32 spans and one counted (${J(g2.notSearched[32])}); an agent's list of 100000 → 33 (${J(g3.notSearched[32])}); an older agent: none, as today; every bad shape (${Object.keys(bads).join(', ')}) → one span with no place, no throw. r11150 (1) AT OR PAST THE HUB's COUNT, true but beyond: a file grown after the count — its line inside placed, the two past it counted (${J(grown.notSearched)}); all past it (${J(allPast.notSearched)}); r11164 K2 — 101 named against a count of 40, a bad shape (${J(countPast.notSearched)}); no count known — none placed (${J(noCount.notSearched)})`, Object.fromEntries(Object.entries(bads).map(([k, p]) => [k, p.threw || p.notSearched])));
  const PASTBAD = MUT.load(SVC_REL, anchored(SVC_SRC, '      else beyond++;', '      else return bad;', 'a line past the count judged bad (the first form)'), 'map-pastbad');
  const grownRed = await pageWith(PASTBAD, GROWN);
  ok(J(grownRed.notSearched) === J([{ why: 'line-bound' }]), `RED (the first form: a line at or past the hub's count judged a bad shape): the true line inside loses its place — ${J(grownRed.notSearched)}`);
  const r1 = await pageWith(CUT, { notRead: [{ line: 4, bytes: 70000000 }], notReadMore: 0 });
  const r2 = await pageWith(TRUST, { notRead: 'x' }), r3 = await pageWith(TRUST, { notRead: range(0, 100000) }, 200000), r4 = await pageWith(TRUST, { notRead: [{ line: 1e21, bytes: 5 }] });
  ok((J(r1.notSearched) === '[]' && J(r2.notSearched) === '[]' && r3.notSearched.length === 100000 && r4.notSearched[0].from === 1e21),
    `RED: the mapping cut — the long line unsaid (${J(r1.notSearched)}); the agent trusted — a bad shape unsaid (${J(r2.notSearched)}), a list as long as the agent's (${r3.notSearched.length}), a line outside the file (${r4.notSearched[0] && r4.notSearched[0].from})`);
  // (4)
  const SPANS = [{ from: 4, to: 5, why: 'line-bound' }, { from: 9, to: 10, why: 'line-bound' }, { why: 'line-bound', more: 7 }, { from: 30, to: 40, why: 'old-way-cap' }];
  const W = CS.notSearchedWords(SPANS), WR = (await bundleSearch(anchored(CS_SRC, "export function notSearchedWords(list) {\n  const all = Array.isArray(list) ? list.filter((x) => x && typeof x === 'object') : [];\n  // row B-54e3 (主开发 r11145 (b)): a span with no place and a count (`more`) is lines the hub names by their count only (a paired\n  // machine's scan past its list) — counted into «and N more», never drawn as a span of its own\n  const counted = (x) => !Number.isFinite(x.from) && Number.isSafeInteger(x.more) && x.more > 0;\n  const spans = all.filter((x) => !counted(x)), extra = all.reduce((n, x) => n + (counted(x) ? x.more : 0), 0);\n  if (!spans.length && !extra) return '';\n  const one = (x) => (Number.isFinite(x.from) ? t('lines {from}–{to} ({why})', { from: x.from + 1, to: Number.isFinite(x.to) ? x.to : '…', why: notSearchedWhyWords(x.why) }) : notSearchedWhyWords(x.why));\n  const parts = spans.slice(0, 3).map(one);\n  const rest = Math.max(0, spans.length - 3) + extra;\n  if (rest) parts.push(t('and {n} more', { n: rest }));\n  return t('Not searched: {what}', { what: parts.join('; ') });\n}", "export function notSearchedWords(list) {\n  const spans = Array.isArray(list) ? list.filter((x) => x && typeof x === 'object') : [];\n  if (!spans.length) return '';\n  const one = (x) => (Number.isFinite(x.from) ? t('lines {from}–{to} ({why})', { from: x.from + 1, to: Number.isFinite(x.to) ? x.to : '…', why: notSearchedWhyWords(x.why) }) : notSearchedWhyWords(x.why));\n  const parts = spans.slice(0, 3).map(one);\n  if (spans.length > 3) parts.push(t('and {n} more', { n: spans.length - 3 }));\n  return t('Not searched: {what}', { what: parts.join('; ') });\n}", 'the count unsaid'))).notSearchedWords(SPANS);
  ok(W === 'Not searched: lines 5–5 (too long to read); lines 10–10 (too long to read); lines 31–40 (past the first 500 found); and 7 more',
    `(4) the page: the counted span joins «and N more» — «${W}»`);
  ok((!/and 7 more/.test(WR)), `RED (today's words): «${WR}»`);
  // ── r11164 (the tiny follow): K1 the cap's span said first; K2 the count bounded again where the hub knows the file's lines; K3 each
  // match's key and role bounded; K5 the cured scan EQUAL to the base's on ordinary files at a tiny chunk, and the judge's guards
  // K1 — in the product's own order: three placed lines and an answer cut at its cap
  const CAPANS = { matches: [{ line: 20, ts: 1, role: 'user', preview: 'a lantern' }], truncated: true, notRead: [{ line: 4, bytes: 9 }, { line: 9, bytes: 9 }, { line: 12, bytes: 9 }], notReadMore: 0 };
  const capPage = await pageWith(TSV28, CAPANS);
  const CAPLAST = MUT.load(SVC_REL, anchored(SVC_SRC, "notSearched: [...(res && res.truncated && last ? [{ from: Number(last.line) + 1, to, why: 'old-way-cap' }] : []), ...notReadSpans(res, to)], more: false, before: null, oldWay: true, oldRoad: 'file' };   // row B-54e3: the part past its 500 FIRST (r11164 K1: the page draws three spans — the cap's is never folded into «and N more»), then the lines its scan passed over\n", "notSearched: [...notReadSpans(res, to), ...(res && res.truncated && last ? [{ from: Number(last.line) + 1, to, why: 'old-way-cap' }] : [])], more: false, before: null, oldWay: true, oldRoad: 'file' };   // row B-54e3: the lines its scan passed over, then the part past its 500\n", 'the cap span after the lines'), 'map-caplast');
  const capRed = await pageWith(CAPLAST, CAPANS);
  const capW = CS.notSearchedWords(capPage.notSearched), capWR = CS.notSearchedWords(capRed.notSearched);
  ok(capPage.notSearched[0] && capPage.notSearched[0].why === 'old-way-cap' && capW === 'Not searched: lines 22–40 (past the first 500 found); lines 5–5 (too long to read); lines 10–10 (too long to read); and 1 more',
    `K1: three lines past the bound and an answer cut at its cap — the cap's span said first: «${capW}»`);
  ok(!/past the first 500 found/.test(capWR), `RED (the cap's span after the lines): folded into «and N more» — «${capWR}»`);
  // K2 — its red: the bound cut (a count no file of 40 lines can hold, counted)
  const NOK2 = MUT.load(SVC_REL, anchored(SVC_SRC, '    if (known && out.length + rest > Math.max(L, prev + 1)) return bad;\n', '', 'the count unbounded'), 'map-nok2');
  const k2r = await pageWith(NOK2, { notRead: [{ line: 1, bytes: 9 }], notReadMore: 100 });
  ok(J(k2r.notSearched) === J([{ from: 1, to: 2, why: 'line-bound', bytes: 9 }, { why: 'line-bound', more: 100 }]),
    `RED (K2 cut): 101 lines named against a count of 40, counted as said — ${J(k2r.notSearched)}`);
  // K3 — a record whose message id and role are 100000 characters: the hit has no key and no role; a plain record keeps both
  const LONGID = 'msg_' + 'k'.repeat(100000), LONGROLE = 'r'.repeat(100000);
  const L5 = [JSON.stringify({ type: 'assistant', uuid: U(950), timestamp: '2026-12-10T00:00:00Z', message: { id: LONGID, role: LONGROLE, content: 'a long-keyed lantern' } }), rec(1, 'a plain lantern')];
  const F5 = fileOf('scan-keys', L5);
  const KEYRED = MUT.load(CX_REL, anchored(anchored(CX_SRC, "  // r11164 K3: EACH MATCH's KEY HAS A BOUND — the last part of the answer that could grow with one record: an id past MATCH_KEY_MAX\n  // gives the hit NO key (it lands by its line, as a keyless hit does), never a cut id (a cut one could name another record)\n  const key = mid ? (mid.length <= MATCH_KEY_MAX ? 'm:' + mid : null) : (typeof rec.uuid === 'string' && rec.uuid && rec.uuid.length <= MATCH_KEY_MAX && !/-0{11,}1?$/.test(rec.uuid) ? 'u:' + rec.uuid : null);\n", "  const key = mid ? 'm:' + mid : (typeof rec.uuid === 'string' && rec.uuid && !/-0{11,}1?$/.test(rec.uuid) ? 'u:' + rec.uuid : null);\n", 'the key unbounded'), "  const said = backend === 'codex'\n    ? (rec.payload?.role || rec.payload?.type || rec.type || '')\n    : (rec.message?.role || rec.type || '');\n  const role = typeof said === 'string' && said.length <= MATCH_WORD_MAX ? said : '';   // r11164 K3: a role is a word — past its bound, none\n", "  const role = backend === 'codex'\n    ? (rec.payload?.role || rec.payload?.type || rec.type || '')\n    : (rec.message?.role || rec.type || '');\n", 'the role unbounded'), 'scan-keys');
  const c5 = CX.searchJsonlFull(F5, 'claude', QK, 500), r5 = KEYRED.searchJsonlFull(F5, 'claude', QK, 500);
  ok(c5.matches.length === 2 && c5.matches[0].key === undefined && c5.matches[0].role === '' && c5.matches[1].key === 'u:' + U(901) && c5.matches[1].role === 'user' && J(c5).length < 1000,
    `K3: a message id and a role of 100000 characters — the hit has no key and no role (it lands by its line); the plain record keeps its key (${c5.matches[1].key}) and role; the answer ${J(c5).length} characters`);
  ok(r5.matches[0].key.length > 100000 && r5.matches[0].role.length === 100000, `RED (the key and role unbounded): a key of ${r5.matches[0].key.length} characters, a role of ${r5.matches[0].role.length}`);
  // K5 — THE CURED SCAN EQUALS THE BASE's on ordinary files at a tiny chunk (the base's own text, its chunk handed): blank lines, CRLF ends,
  // a last line with no newline, a line ending at a chunk's end, a one-line file, an empty file, the 3rd match cut inside a chunk; the
  // one difference by design: a character cut across two chunks is decoded whole (the base: U+FFFD halves)
  const BASE = MUT.load(CX_REL, anchored(CX_SRC, "// ROW B-54e3 (主开发 r11142 / r11145, lane lg-rewind): THE OLD WAY's SCAN RIDES THE ONE CARRY (src/line-bound.js: the one number,\n// the one carry). A line longer than the line bound — of BYTES — is never decoded, never handed to the pre-filter or the parse and\n// never held whole: its bytes are read, counted and let go, and it is SAID once in the answer (`notRead`: its line and its bytes, the\n// first NOT_READ_MAX in file order, then `notReadMore`: how many more, a count). The lines under it are matched as before, with the\n// same line numbers; a line is decoded whole (a character across two chunks is never cut in two). What the scan holds at once: its\n// one chunk and, of an unfinished line, at most the bound (the carry's heldMax); a line across chunks is handed as ONE buffer of at\n// most the bound. `opts` (tests only): bound, chunk, and `seen` (the carry's heldMax, given back). The time of the pass on the\n// agent's loop is the device op's (E10's block), not this bound's\nconst NOT_READ_MAX = 32;\nfunction searchJsonlFull(fp, backend, query, maxResults = 500, { bound = lineBound, chunk = LINE_INDEX_CHUNK, seen = null, to = Infinity } = {}) {   // to: the first line not read (B-437e unit 1 B2: an earlier file's, where the history left it)\n  const q = String(query || '').toLowerCase();\n  if (!q) return { matches: [], truncated: false };\n  fp = plainJsonlPath(fp);\n  const stat = fs.statSync(fp);\n  const fd = fs.openSync(fp, 'r');\n  const matches = [], notRead = [];\n  let truncated = false, full = false, notReadMore = 0, line = 0;\n  const carry = lineCarry({ bound });\n  /** one line's fact, in file order → false once the answer is full (a line past the 500th match: truncated, as before) */\n  const take = (f) => {\n    if (line >= to) { full = true; return false; }\n    if (matches.length >= maxResults) { truncated = true; full = true; return false; }\n    const at = line++;\n    if (f.over) { if (notRead.length < NOT_READ_MAX) notRead.push({ line: at, bytes: f.bytes }); else notReadMore++; return true; }\n    const m = _matchJsonlLine(f.line.toString('utf-8').trim(), at, backend, q);\n    if (m) matches.push(m);\n    return true;\n  };\n  try {\n    const size = Math.max(1, Math.floor(Number(chunk) || LINE_INDEX_CHUNK));\n    const buf = Buffer.alloc(size);\n    let pos = 0;\n    while (pos < stat.size && !full && matches.length < maxResults) {\n      const n = readExactSync(fd, buf, 0, size, pos);   // r7700: the counted reader — the walk moves by the count\n      if (n <= 0) break;\n      for (const f of carry.push(buf.subarray(0, n), pos)) if (!take(f)) break;   // each fact read before the next push (a view of buf)\n      pos += n;\n    }\n    if (matches.length >= maxResults && line < to && (pos < stat.size || carry.tail())) truncated = true;   // r11150 (2): an unfinished last line after the last match is said too («past the first N found»)\n    else if (!full && matches.length < maxResults) for (const f of carry.end()) take(f);   // the last line, with no newline after it\n  } finally { fs.closeSync(fd); }\n  if (seen && typeof seen === 'object') seen.heldMax = carry.heldMax;\n  return { matches, truncated, ...(notRead.length ? { notRead, notReadMore } : {}) };\n}\n", "const NOT_READ_MAX = 32;   // (kept: the module names it)\nfunction searchJsonlFull(fp, backend, query, maxResults = 500, { chunk = LINE_INDEX_CHUNK } = {}) {   // (the base's scan, its chunk handed: K5)\n  const q = String(query || '').toLowerCase();\n  if (!q) return { matches: [], truncated: false };\n  fp = plainJsonlPath(fp);\n  const stat = fs.statSync(fp);\n  const fd = fs.openSync(fp, 'r');\n  const matches = [];\n  let truncated = false;\n  try {\n    const buf = Buffer.alloc(chunk);\n    let pos = 0, line = 0, carry = '';\n    while (pos < stat.size && matches.length < maxResults) {\n      const n = readExactSync(fd, buf, 0, chunk, pos);   // r7700: the counted reader — the walk moves by the count\n      if (n <= 0) break;\n      const text = carry + buf.toString('utf-8', 0, n);\n      const parts = text.split('\\n');\n      carry = parts.pop();\n      for (const raw of parts) {\n        if (matches.length >= maxResults) { truncated = true; break; }\n        const m = _matchJsonlLine(raw.trim(), line++, backend, q);\n        if (m) matches.push(m);\n      }\n      pos += n;\n    }\n    if (matches.length >= maxResults && pos < stat.size) truncated = true;\n    else if (matches.length < maxResults) { const m = _matchJsonlLine(carry.trim(), line, backend, q); if (m) matches.push(m); }\n  } finally { fs.closeSync(fd); }\n  return { matches, truncated };\n}\n", "the base's scan, its chunk handed"), 'scan-base');
  const R0 = rec(0, 'a lantern lit'), R1 = rec(1, 'nothing here'), R2 = rec(2, 'the lantern again'), R3 = rec(3, 'lantern three'), R4 = rec(4, 'lantern four');
  const SHAPES = [
    ['blank lines', [R0, '', R2, '', ''].join('\n') + '\n', 16, 500], ['CRLF ends', [R0, R1, R2].join('\r\n') + '\r\n', 16, 500],
    ['a last line with no newline', [R0, R2].join('\n'), 16, 500], ['a line ending at a chunk\'s end', [R0, R2].join('\n') + '\n', Buffer.byteLength(R0) + 1, 500],
    ['a one-line file', R0, 16, 500], ['an empty file', '', 16, 500], ['the 3rd match cut inside a chunk', [R0, R2, R3, R4, R1].join('\n') + '\n', 4096, 3],
  ];
  const eq = SHAPES.map(([name, body, chunk, max], i) => { const fp = path.join(HOME, `parity-${i}.jsonl`); fs.writeFileSync(fp, body); const a = CX.searchJsonlFull(fp, 'claude', QK, max, { chunk }), b = BASE.searchJsonlFull(fp, 'claude', QK, max, { chunk }); return [name, J(a) === J(b), a.matches.length, a.truncated]; });
  const RM = rec(0, '灯笼 lantern'), at = Buffer.from(RM).indexOf(Buffer.from('灯'));
  const FM = path.join(HOME, 'parity-mb.jsonl'); fs.writeFileSync(FM, RM + '\n');
  const cm = CX.searchJsonlFull(FM, 'claude', QK, 500, { chunk: at + 1 }), bm = BASE.searchJsonlFull(FM, 'claude', QK, 500, { chunk: at + 1 });
  ok(eq.every((x) => x[1]) && eq[6][2] === 3 && eq[6][3] === true && /灯笼/.test(cm.matches[0].preview) && /�/.test(bm.matches[0].preview),
    `K5: the cured scan equals the base's at a tiny chunk — ${eq.map((x) => `${x[0]} ${x[1] ? 'equal' : 'DIFFERS'} (${x[2]} found${x[3] ? ', cut' : ''})`).join('; ')}; the one difference by design: a character cut across two chunks — «${cm.matches[0].preview.slice(0, 12)}» against the base's «${bm.matches[0].preview.slice(0, 12)}»`, eq);
  // K5 — the judge's guards (no count known, so K2 does not stand in): a count that is no number, endless, past the safe range, and
  // lines plus count leaving it. RED: both guards cut
  const GUARDS = { 'no number': { notRead: [{ line: 1, bytes: 9 }], notReadMore: '5' }, 'endless': { notRead: [{ line: 1, bytes: 9 }], notReadMore: Infinity },
    'past the safe range': { notRead: [{ line: 1, bytes: 9 }], notReadMore: 2 ** 53 }, 'lines plus count past it': { notRead: [{ line: 1, bytes: 9 }, { line: 3, bytes: 9 }], notReadMore: Number.MAX_SAFE_INTEGER - 1 } };
  const NOGUARD = MUT.load(SVC_REL, anchored(anchored(SVC_SRC, '!Number.isSafeInteger(more) || more < 0', 'more < 0', 'the count guard cut'), '    if (!Number.isSafeInteger(rest)) return bad;\n', '', 'the sum guard cut'), 'map-noguard');
  const gd = {}, gr = {};
  for (const [k, v] of Object.entries(GUARDS)) { gd[k] = await pageWith(TSV28, v, null); gr[k] = await pageWith(NOGUARD, v, null); }
  ok(Object.values(gd).every((p) => !p.threw && J(p.notSearched) === J([{ why: 'line-bound' }])),
    `K5: the judge's guards — ${Object.keys(GUARDS).join(', ')} — each one span with no place, no throw`, Object.fromEntries(Object.entries(gd).map(([k, p]) => [k, p.threw || p.notSearched])));
  ok(Object.values(gr).every((p) => p.threw || J(p.notSearched) !== J([{ why: 'line-bound' }])),
    `RED (both guards cut): ${Object.entries(gr).map(([k, p]) => `${k} → ${p.threw ? 'threw' : J(p.notSearched)}`).join('; ')}`);
}

SECT.push(['end', Date.now()]);
console.log(`  NOTE ⏱ sections (ms): ${SECT.slice(0, -1).map(([k, at], i) => `${k} ${SECT[i + 1][1] - at}`).join(' · ')}`);
console.log(`\n${counts.pass} passed, ${counts.fail} failed`);
process.exit(counts.fail ? 1 : 0);
