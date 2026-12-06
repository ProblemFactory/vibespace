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
// Nothing on a route or a page calls the op yet (the unit's second commit): every leg asks it directly.
import './scratch.mjs';   // FIRST (B-ba47): a temp home of its own before any of its code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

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
    let cursor = null, bytes = 0;
    for (let n = 0; n < 1000; n++) {
      const r = TSm.searchStep({ backend, q: { query, prefix: PREFIX, threadId: backend === 'codex' ? XID : SID, cursor, bytes, found: hits.length, seen: hits.map((h) => h.id), ...more },
        ent, whole, lineBound, notRead: STAND_IN, name: path.basename(fp), read: (b, off, len, pos) => readExactSync(fd, b, off, len, pos) });
      cursor = r.cursor; bytes = r.bytes; hits.push(...r.hits); notSearched.push(...r.notSearched);
      if (r.done) break;
    }
    return { ids: hits.sort((x, y) => y.line - x.line).map((h) => h.id), notSearched, bytes };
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

SECT.push(['end', Date.now()]);
console.log(`  NOTE ⏱ sections (ms): ${SECT.slice(0, -1).map(([k, at], i) => `${k} ${SECT[i + 1][1] - at}`).join(' · ')}`);
console.log(`\n${counts.pass} passed, ${counts.fail} failed`);
process.exit(counts.fail ? 1 : 0);
