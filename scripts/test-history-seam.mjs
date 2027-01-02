#!/usr/bin/env node
// E1 «THE SEAM TELLS THE TRUTH» (主开发 r7068 / r7081 / r7092; memo-3 §3) — the chat history's seam between the resident tail and
// the older slabs, over MADE-UP claude transcripts written at run time (no fixture). The readers' tail bound is handed small through a
// patched copy of src/adapters/codex.js (64 KiB, not 32 MiB: the fast tier writes no 32 MiB file — the heavy twin does); the real
// session store, the real transcript service and its real worker read the same files.
//   §1 THE STAMP: a conversation that grew after its load is never offered a line the hub holds (red: the release's ceiling at the
//      current size); the line that starts exactly at `size − TAIL` is in a slab (red: the release's `<`, in neither)
//   §2 THE RESIDENT's RUN START (src/session-store.js _seamCut): a tail cut inside a message hands the rebuild the records after that
//      message, stamped at the first kept one; a tail from byte 0 skips nothing; a tail inside ONE message skips nothing, `runCut` said
//   §3 PARITY: the resident + every older slab = the whole conversion, by id and in order, with a message cut at the tail's bound AND at
//      slab bounds (red: no run snap — an id drawn twice / out of order); a downward read ends at a run start, and the next one, read from
//      there, begins with that very message: pages read downward = the whole conversion (red: the message on neither of the two)
//   §3b A CALL's RESULT BETWEEN TWO PARTS OF ONE MESSAGE (主开发 r16095), OR A PERSON's WORDS (r16150): every line of six files the first of a page read upward, of
//      the loaded part and of a page read downward = the whole conversion (red: a message is the records that touch; a person's words end the look;
//      its name told to one page alone); the same with the REAL readers (the store's cut, the ceiling without a stamp in small windows: red, one window's
//      word); did a page's message begin above it: the second look, and «not known» (red: one look; «not known» as «no»)
//   §4 ONE ID FORM: a slab mints the conversation's own ids (red: the release's `gap:`)
//   §5 THE PLACEHOLDER: a prompt the hub keyed by hash live (its stdout copy carried the placeholder uuid) is never re-read by a slab
//      (red: the release's ceiling offers its file twin — the prompt twice)
//   §6 THE EXIT: a message longer than a slab — no card dropped, none twice, the answer says `runCut`
//   §7 A PAIRED MACHINE THAT DID NOT ANSWER is a cause on a slab, a search, the page ask (E5) and the turn map — a code word, none of
//      the machine's raw words (red: the release's empty slab)
//   §8 THE LANDING and THE PAGE: a file-mode match carries its record key; the landing compares it and takes hit 0; the probe at every
//      size; «No earlier messages» only where the start is known; every cause sentence in zh and ja with no slot for raw words
//   §10 THE WINDOW's OWN LOAD (主开发 r7885): a transcript that is there and cannot be read answers «not loaded» with its cause, on the
//      real load (find + parse, a planted mode 000) — never nought messages (red: the release's catch, every failure read as none)
//   §11 ONE MORE DOOR (主开发 r7942): a conversation whose MACHINE DID NOT ANSWER (no copy here) — the real fetch (hosts.fetchTranscript
//      over a stand-in transport) notes it, the real load says «not loaded» with `unreachable`, the gap family's throttled fetch reads
//      the note (red: the release's fetch — nought messages; the release's gap info — «no gap» on a Retry)
//   §12 主开发 r8097: THE ONE CUT RULE on the file — a reader that carries NO stamp meets its resident at the same line (the unstamped
//      ceiling keeps the run rule), over three shapes of transcript, by id and by what each card draws (red: d1c14f8f1's ceiling —
//      the records the resident handed on are in no slab); hold (d) for real: an open ask at the tail's top is never moved out
//   §13 the route's decision (src/history-seam.js seamOfAsk) on every arm, a history window's own stamp; the rebuild's stamp line
//   §14 the page's drop of a card it holds — in the conversation's own id form only (src/lib/history-causes.js slabCardsToDraw)
//   §15 主开发 r8119: an agent WITHOUT 'gap-snap' (or, r16099, 'gap-parts') is never asked the gap — the hub's own road on its own copy (red: the tip that asked it);
//      where no copy stands here it is asked (r16182; red: only of a file too large; a copy from before not looked for)
//   §16 r8119 (4): a short read during the ceiling's snap answers «not read» and keeps nothing (red: the tip kept a line for that size)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { anchored, scratch } from './scratch.mjs';   // FIRST after node's own (§113)
import { checker, gateOf } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const ROOT = scratch('history-seam');
fs.mkdirSync(ROOT, { recursive: true });   // scratch() names the folder; the suite makes it
const MB = mutantCopies('history-seam', REPO);
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const SEAM = require(path.join(REPO, 'src/history-seam.js'));
const SS = require(path.join(REPO, 'src/session-store.js'));
const { MessageManager } = require(path.join(REPO, 'src/message-manager.js'));
const { createTranscriptService } = require(path.join(REPO, 'src/transcript-service.js'));
const TAIL = 64 * 1024, HEAD = 4 * 1024;
const CODEX_SRC = read('src/adapters/codex.js');
const SMALL = require(MB.write('src/adapters/codex.js', anchored(CODEX_SRC, 'const JSONL_HEAD_BYTES = 2 * 1024 * 1024;\nconst JSONL_TAIL_BYTES = 32 * 1024 * 1024;\n', `const JSONL_HEAD_BYTES = ${HEAD};\nconst JSONL_TAIL_BYTES = ${TAIL};\n`, 'the readers\' bounds, small'), 'small-bounds'));
const RELEASE_EDGE = require(MB.write('src/adapters/codex.js', anchored(anchored(anchored(CODEX_SRC, 'const JSONL_HEAD_BYTES = 2 * 1024 * 1024;\nconst JSONL_TAIL_BYTES = 32 * 1024 * 1024;\n', `const JSONL_HEAD_BYTES = ${HEAD};\nconst JSONL_TAIL_BYTES = ${TAIL};\n`, 'small'), '  else while (tailStartLine < totalLines && offsets[tailStartLine] <= tailStartByte) tailStartLine++;\n', '  else while (tailStartLine < totalLines && offsets[tailStartLine] < tailStartByte) tailStartLine++;\n', 'the release\'s edge'), "  if (!stamped) { const snap = _snapUnstamped(fp, stat, offsets, totalLines, tailStartLine, runs); tailStartLine = snap.line; runCut = snap.runCut; }   // r8097: the resident's run rule, on the file\n", '', 'the release: no snap'), 'release-edge'));

// ── made-up transcripts ──
let uN = 100, tN = 1788550000000;
const uid = () => `5e000000-0000-4000-8000-${String(++uN).padStart(12, '0')}`;
const ts = () => new Date(tN += 1000).toISOString();
const PAD = (n) => 'w'.repeat(n);
const userRec = (i, extra = {}) => ({ type: 'user', uuid: uid(), timestamp: ts(), message: { role: 'user', content: `seam question ${i} ${PAD(300)}` }, ...extra });
const resultRec = (tu) => ({ type: 'user', uuid: uid(), timestamp: ts(), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: tu, content: `out ${tu} ${PAD(120)}` }] } });
/** ONE claude message written as `n` lines sharing its id (thinking, tool_use, thinking, text, …) + the tool results after it */
const message = (mid, n = 4, { tools = true } = {}) => {
  const lines = [], tus = [];
  for (let k = 0; k < n; k++) {
    const kind = k === n - 1 ? 'text' : k % 2 === 0 || !tools ? 'thinking' : 'tool_use';
    const block = kind === 'thinking' ? { type: 'thinking', thinking: `thinking ${mid}/${k} ${PAD(260)}` } : kind === 'tool_use' ? { type: 'tool_use', id: `toolu_${mid}_${k}`, name: 'Bash', input: { command: `ls ${k}` } } : { type: 'text', text: `answer ${mid} ${PAD(260)}` };
    if (kind === 'tool_use') tus.push(block.id);
    lines.push({ type: 'assistant', uuid: uid(), timestamp: ts(), message: { id: mid, role: 'assistant', model: 'claude-x', content: [block] } });
  }
  return [...lines, ...tus.map(resultRec)];
};
const conversation = (turns, n = 4, tag = '') => { const out = []; for (let i = 0; i < turns; i++) out.push(userRec(i), ...message(`msg_${tag}${i}`, n)); return out; };
let fN = 0;
const writeT = (recs) => { const fp = path.join(ROOT, `t${++fN}.jsonl`); fs.writeFileSync(fp, recs.map((r) => JSON.stringify(r)).join('\n') + '\n'); return fp; };
const append = (fp, recs) => fs.appendFileSync(fp, recs.map((r) => JSON.stringify(r)).join('\n') + '\n');
const fileRecs = (fp) => fs.readFileSync(fp, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const lineStarts = (fp) => { const b = fs.readFileSync(fp); const out = [0]; for (let i = 0; i < b.length; i++) if (b[i] === 10 && i + 1 < b.length) out.push(i + 1); return out; };
/** a transcript whose tail (the small bound) begins INSIDE a message — appended to until the first tail line continues a run */
const midRunFile = (turns) => {
  const recs = conversation(turns);
  const fp = writeT(recs);
  for (let k = 0; k < 400; k++) {
    const e = SMALL.readJsonlTail(fp, null, { dropSubagent: true }).entry;
    const before = fileRecs(fp)[lineStarts(fp).indexOf(e.starts[0]) - 1];
    if (e.spanStart > 0 && SEAM.runKeyOf(e.messages[0]) && SEAM.runKeyOf(before) === SEAM.runKeyOf(e.messages[0])) return fp;
    append(fp, [{ type: 'system', subtype: 'informational', uuid: uid(), timestamp: ts(), content: 'x'.repeat(37) }]);
  }
  return null;
};
const idsOf = (cards) => cards.map((m) => m.id);
const convert = (prefix, recs) => { const mm = new MessageManager(prefix); mm.convertHistory(recs); return mm.tail(mm.total); };
const svc = createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: null });
const REF = { backend: 'claude', sessionId: 'seam-conv', cwd: '/tmp' };
/** the resident exactly as the load hands it: the session store's own `_seamCut` over the tail entry of the small readers */
const residentOf = (fp, id) => {
  const e = SMALL.readJsonlTail(fp, null, { dropSubagent: true }).entry;
  const put = SS.jsonlCacheTestPut(id, e.spanEnd);
  Object.assign(put, e);
  const sm = Object.create(SS.SessionMessages.prototype);
  sm._all = put.messages; sm._display = put.messages.slice();
  sm._seamCut(put.messages, id);
  sm._ensureParsed = () => { };
  const records = sm.raw();
  return { entry: e, records, stamp: SS.residentStartOf(records), sm };
};
/** every older slab, from the stamp's line down to line 0, as the page asks them (endLine = the cursor; the answer's fromLine moves it) */
const slabsDown = async (S, fp, ceilLine, count, opts = {}) => {
  const out = []; let cursor = ceilLine, guard = 0;
  while (cursor > 0 && guard++ < 10000) {
    const from = Math.max(0, cursor - count);
    const r = await S.gapSlabAt(REF, fp, from, cursor, { prefix: 'S', ...(typeof opts === 'function' ? opts(guard - 1) : opts) });
    r.asked = from;
    out.unshift(r);
    if (!(r.fromLine < cursor)) break;
    cursor = r.fromLine;
  }
  return out;
};

console.log('§1 the stamp: the ceiling of every older read');
{
  const fp = midRunFile(60);
  ok(!!fp, 'PLANT: a made-up transcript whose small tail begins inside a message');
  const R = residentOf(fp, 'seam-1');
  const st = fs.statSync(fp);
  ok(!!R.stamp && R.stamp.ino === st.ino && R.stamp.byte > R.entry.spanStart && R.stamp.skipped > 0, `the load stamped its resident start past the message it cut (byte ${R.stamp && R.stamp.byte}, ${R.stamp && R.stamp.skipped} records handed to the slab below)`, JSON.stringify(R.stamp));
  const held = new Set(R.records.map((r) => r.uuid));
  append(fp, conversation(30).map((r) => ({ ...r, uuid: uid() })));   // the conversation GREW while open (past the tail bound)
  const st2 = fs.statSync(fp);
  const stamped = SMALL.jsonlGapInfo(fp, { ino: R.stamp.ino, byte: R.stamp.byte });
  const release = SMALL.jsonlGapInfo(fp);
  const below = (n) => fileRecs(fp).slice(0, n);
  const over = (n) => below(n).filter((r) => held.has(r.uuid)).length;
  ok(stamped.ceiling === 'stamp' && over(stamped.tailStartLine) === 0 && lineStarts(fp)[stamped.tailStartLine] === R.stamp.byte, `GREW from ${st.size} to ${st2.size} bytes: the older reads end at the stamp (line ${stamped.tailStartLine}) — no line the hub holds is offered (${over(stamped.tailStartLine)})`, JSON.stringify(stamped));
  ok(release.ceiling === 'current' && over(release.tailStartLine) > 0, `RED (the release's ceiling at the CURRENT size, line ${release.tailStartLine}): ${over(release.tailStartLine)} lines the hub holds are offered again`, JSON.stringify(release));
  const other = SMALL.jsonlGapInfo(fp, { ino: R.stamp.ino + 1, byte: R.stamp.byte });
  ok(other.ceiling === 'current' && other.tailStartLine === release.tailStartLine, 'a file that is not the stamp\'s (another inode: an adopted fork, a replaced file) gets the release\'s ceiling AND says so (`ceiling: current`)', JSON.stringify(other));
  // the line that starts EXACTLY at size − TAIL: the tail drops it (jsonlTailLower: strictly after), so the slab must hold it
  const fe = writeT(conversation(70));
  let edge = null;
  { // ONE padded record makes a line start land exactly at size − TAIL: delta = starts[L] + TAIL − size, written to the byte
    const size = fs.statSync(fe).size, starts = lineStarts(fe);
    const L = starts.findIndex((b) => b + TAIL - size >= 400);
    const delta = starts[L] + TAIL - size;
    const base = JSON.stringify({ type: 'system', subtype: 'informational', uuid: uid(), timestamp: ts(), content: '' }) + '\n';
    const rec = JSON.parse(base); rec.content = 'y'.repeat(delta - base.length);
    fs.appendFileSync(fe, JSON.stringify(rec) + '\n');
    const size2 = fs.statSync(fe).size;
    if (size2 - TAIL === starts[L]) edge = { line: L, size: size2 };
  }
  ok(!!edge, 'PLANT: a line that starts exactly at size − TAIL');
  if (edge) {
    const g = SMALL.jsonlGapInfo(fe), gR = RELEASE_EDGE.jsonlGapInfo(fe);
    const tailHas = SMALL.readJsonlTail(fe, null, {}).entry.starts.includes(fs.statSync(fe).size - TAIL);
    ok(!tailHas && g.tailStartLine > edge.line, `the line at exactly size − TAIL (line ${edge.line}) is not in the tail and IS below the ceiling (line ${g.tailStartLine}): a slab holds it`);
    ok(gR.tailStartLine === edge.line, `RED (the release's \`<\`): the ceiling is that very line (${gR.tailStartLine}) — it was in neither the tail nor any slab`);
  }
}

console.log('§2 the resident starts at a run start (src/session-store.js _seamCut)');
{
  const small = writeT(conversation(3));
  const R0 = residentOf(small, 'seam-2a');
  ok(R0.entry.spanStart === 0 && !!R0.stamp && R0.stamp.skipped === 0 && R0.stamp.byte === 0 && R0.records.length === R0.entry.messages.length, 'r7092 (a): a tail that begins at the file\'s first byte skips NOTHING (stamp 0)', JSON.stringify(R0.stamp));
  const one = writeT([userRec(0), ...message('msg_long', 900, { tools: false })]);
  const R1 = residentOf(one, 'seam-2b');
  ok(R1.entry.spanStart > 0 && !!R1.stamp && R1.stamp.skipped === 0 && R1.stamp.runCut === 'm:msg_long' && R1.records.length === R1.entry.messages.length,
    `THE EXIT: a tail lying whole inside ONE message (${R1.entry.messages.length} records of one id) skips nothing — the stamp names the run (${R1.stamp && R1.stamp.runCut})`, JSON.stringify(R1.stamp));
  const fp = midRunFile(60), R = residentOf(fp, 'seam-2c');
  const first = R.records[0], before = R.entry.messages[R.stamp.skipped - 1];
  ok(R.stamp.skipped > 0 && SEAM.runKeyOf(first) !== SEAM.runKeyOf(before) && R.sm._display.length <= R.records.length, `a tail cut inside a message: its ${R.stamp.skipped} leading records of that message are not handed on — the resident begins at a run start`);
  ok(R.entry.messages.length === R.records.length + R.stamp.skipped && R.entry.messages.slice(R.stamp.skipped).every((r, i) => r === R.records[i]), 'the shared tail array is never touched (a filtered copy); the kept records are the tail\'s, in order');
  ok([R, R0, R1].every((x) => x.stamp.records === x.records.length && x.stamp.load.from === x.stamp.byte && x.stamp.load.to === x.entry.spanEnd) && R.stamp.records < R.entry.messages.length, `the stamp says how many records were read from its bytes, the ones handed to the slab below not counted (${R.stamp.records} of ${R.entry.messages.length}): how close they stand says how long a seed of the list takes (主开发 r17988)`, JSON.stringify([R.stamp, R0.stamp, R1.stamp]));
  const others = R.entry.messages.slice(0, R.stamp.skipped).filter((r) => (SEAM.runKeyOf(r) || SEAM.runKeyOf(before)) !== SEAM.runKeyOf(before));
  ok(others.length === 0, `r7092 (d), r16099: what was skipped is one message, with what stands between its parts, and no part of another (${others.length} others) — §3b cuts at every line; the real hold is §12 (an open ask at the tail's top)`);
  // 主开发 r16180: THE OUTPUT KEPT BESIDE THE FILE MAY REACH FURTHER UP THAN THE TAIL: its messages stand in front of the tail's first one, so the list holds
  // cards from above its own stamp, and the stamp says so (`ahead`: the route then asks no line where that list begins). The tail's own first five records
  // go to the page above (a person's words, one message's four parts: the cut above), so the first of the tail's left is `talk[K + CUT]`
  const talk = conversation(6), K = 18, CUT = 5, tail = () => ({ messages: talk.slice(K), starts: talk.slice(K).map((_, i) => 4000 + i * 100), spanStart: 4000, spanEnd: 4000 + (talk.length - K) * 100, ino: 1, dev: 1 });
  const merged = (ring, tag, entry = tail()) => { const sm = new SS.SessionMessages({ backend: 'claude', mode: 'chat', claudeSessionId: tag, backendSessionId: tag, cwd: '/tmp', clients: new Map(), buffer: ring.map((r) => JSON.stringify(r)).join('\n') + '\n' }, undefined, {}); sm._takenEntry = entry; try { sm._ensureParsed(); } finally { sm._takenEntry = null; } return { ahead: sm._residentStart && sm._residentStart.ahead, first: sm._all.indexOf(talk[K + CUT]), cut: (sm._residentStart || {}).skipped, n: sm._all.length }; };
  const own = tail(), up = merged(talk.slice(K - 3), 'seam-2d', own), again = merged(talk.slice(K - 3), 'seam-2d', own), level = merged(talk.slice(K), 'seam-2e'), later = merged([...talk.slice(K + 2), ...message('msg_unwritten', 2, { tools: false })], 'seam-2f'), apart = merged(message('msg_unwritten2', 2, { tools: false }), 'seam-2g');
  ok(talk[K].type === 'user' && typeof talk[K].message.content === 'string' && up.ahead === true && up.first === 3 && up.cut === CUT && JSON.stringify(again) === JSON.stringify(up), 'the output kept beside the file begins three messages above the tail: they stand in front of it, and the stamp says it, at a second reading too', JSON.stringify({ up, again }));
  ok([level, later, apart].every((x) => x.ahead === undefined && x.first === 0) && later.n === talk.length - K - CUT + 2 && apart.n === later.n, 'one that begins at the tail\'s first message, inside it, or holds only what the file has not yet: nothing stands in front, and the stamp says nothing', JSON.stringify({ level, later, apart }));
}

console.log('§3 parity: the resident + every older slab = the whole conversion');
{
  const fp = midRunFile(90), R = residentOf(fp, 'seam-3');
  const g = SMALL.jsonlGapInfo(fp, { ino: R.stamp.ino, byte: R.stamp.byte });
  const whole = idsOf(convert('S', fileRecs(fp)));
  for (const count of [37, 50, 113]) {
    const slabs = await slabsDown(svc, fp, g.tailStartLine, count);
    const ids = [...slabs.flatMap((s) => idsOf(s.messages)), ...idsOf(convert('S', R.records))];
    const dup = ids.length - new Set(ids).size;
    const cutInside = slabs.some((s) => s.fromLine > s.asked);   // r7092 (e): an answer says the line it REALLY began at
    ok(dup === 0 && JSON.stringify(ids) === JSON.stringify(whole) && slabs[0].fromLine === 0, `slabs of ${count} lines (bounds inside messages: ${cutInside}) + the resident = the whole conversion: ${ids.length} cards, by id and in order, none twice`, dup ? `dup ${dup}` : `${ids.length} vs ${whole.length}`);
  }
  const TS = read('src/transcript-service.js');
  const NOSNAP = require(MB.write('src/transcript-service.js', anchored(TS, '      else if (lead.n) { records = records.slice(lead.n); from = lineOf(records[0], fromLine); }\n', '', 'the slab\'s run snap'), 'no-snap'));
  const svcR = NOSNAP.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: null });
  const slabsR = await slabsDown(svcR, fp, g.tailStartLine, 37);
  const idsR = [...slabsR.flatMap((s) => idsOf(s.messages)), ...idsOf(convert('S', R.entry.messages))];
  ok(idsR.length !== new Set(idsR).size || JSON.stringify(idsR) !== JSON.stringify(whole), `RED (no run snap, the resident from the tail's first line): ${idsR.length - new Set(idsR).size} ids drawn twice — a page dropping held ids would drop a real card`);
  // a downward read ends at a run start: the next one begins there (asked to end INSIDE a message)
  const recs = fileRecs(fp);
  const L = recs.findIndex((r, i) => i > 20 && !!SEAM.runKeyOf(r) && SEAM.runKeyOf(r) === SEAM.runKeyOf(recs[i - 1]));
  const down = await svc.gapSlabAt(REF, fp, 10, L, { prefix: 'S', snapEnd: true, totalLines: g.totalLines });
  const k1 = SEAM.runKeyOf(recs[down.toLine - 1]), k2 = SEAM.runKeyOf(recs[down.toLine]);
  ok(L > 20 && down.toLine < L && down.toLine > 10 && (!k1 || k1 !== k2), `r7092 (e): a downward read asked to end inside a message (line ${L}) answers the line it REALLY ended at (${down.toLine}), a run start — the next one begins there`, JSON.stringify({ L, from: down.fromLine, to: down.toLine }));
  // …AND THE NEXT ONE BEGINS WITH IT: a reader going down after a jump, page by page to the file's end, each asked from the line the last one said
  const slabsUp = async (S, file, start, count) => {
    const total = fileRecs(file).length, out = []; let at = start;
    while (at < total && out.length < 10000) { const r = await S.gapSlabAt(REF, file, at, Math.min(total, at + count), { prefix: 'S', snapEnd: true, follows: at !== start, totalLines: total }); out.push(r); if (!(r.toLine > at)) break; at = r.toLine; }
    return out;
  };
  const last = writeT([...conversation(12), userRec('and last'), ...message('msg_last', 3, { tools: false })]);   // the file ends with one message, a page of its own
  const joined = async (S) => {
    const out = {};
    for (const [name, file, starts, counts] of [['inside a message', fp, [10, L], [37, 50, 113]], ['the last message alone', last, [0], [fileRecs(last).length - 1]]]) for (const s of starts) for (const count of counts) {
      const pages = await slabsUp(S, file, s, count), ids = pages.flatMap((p) => idsOf(p.messages)), all = idsOf(convert('S', fileRecs(file))), from = all.indexOf(ids[0]);
      out[`${name}, from ${s} by ${count}`] = { pages: pages.length, twice: ids.length - new Set(ids).size, gone: all.slice(from).filter((id) => !ids.includes(id)).length, same: JSON.stringify(ids) === JSON.stringify(all.slice(from)) };
    }
    return out;
  };
  const kept = await joined(svc), SKIPS = require(MB.write('src/transcript-service.js', anchored(TS, 'Object.assign(lead, { n: 0, whole: false });', '{ }', 'a page keeps the message it begins with'), 'skips'));
  const skipped = await joined(SKIPS.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: null }));
  ok(Object.values(kept).every((x) => x.pages > 1 && x.same && !x.gone && !x.twice), `pages read downward, each from the line the last one ended at, hold the whole conversion's cards from the first on: none missing, none twice (${Object.values(kept).map((x) => x.pages).join(', ')} pages)`, JSON.stringify(kept));
  ok(Object.values(skipped).every((x) => !x.same) && Object.values(skipped).some((x) => x.gone > 0), 'RED (a page that begins at a message skips it as if it had begun above): the message is on neither page, or the last one is drawn under an id of its own', JSON.stringify(skipped));
  // ASKED FROM INSIDE A MESSAGE: a page that goes on from one drawn down to this very line (trimmed there, or the file grew there) keeps the rest of
  // it under the exit's ids; a jump's page leaves it to the older page above. A call's result between two parts of a message hides neither from the other
  const [w0, w1, w2, w3] = message('msg_woven', 3), rows = [userRec('before'), ...message('msg_before', 2, { tools: false }), userRec('woven'), w0, w1, w3, w2, userRec('after'), ...message('msg_after', 2, { tools: false })];
  const woven = writeT(rows), n = rows.length, all = idsOf(convert('S', fileRecs(woven))), rest = all.slice(all.findIndex((id) => id.includes(rows[8].uuid)));
  const from = async (S, at, follows) => { const r = await S.gapSlabAt(REF, woven, at, n, { prefix: 'S', snapEnd: true, follows, totalLines: n }); return { line: r.fromLine, ids: idsOf(r.messages) }; };
  const copyOf = (a, b, tag) => require(MB.write('src/transcript-service.js', anchored(TS, a, b, tag), tag)).createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: null });
  const on7 = await from(svc, 7, true), on5 = await from(svc, 5, true), jump7 = await from(svc, 7, false), jump5 = await from(svc, 5, false);
  ok(rest.length >= 2 && on7.line === 7 && JSON.stringify(on7.ids) === JSON.stringify(['S:m:msg_woven@L7', ...rest]) && on5.line === 5 && on5.ids.some((id) => id.startsWith('S:t:')) && on5.ids.some((id) => id.startsWith('S:m:msg_woven@L5')) && JSON.stringify(on5.ids.slice(-rest.length)) === JSON.stringify(rest),
    'a page that goes on from inside a message holds the rest of it, by ids no other part of it wears', JSON.stringify({ on7, on5 }));
  ok([jump7, jump5].every((j) => j.line === 8 && JSON.stringify(j.ids) === JSON.stringify(rest)), 'a jump set down inside a message, at its last part or above a call\'s result between two, says the line behind the message: the older page above ends there and brings it', JSON.stringify({ jump7, jump5 }));
  const deaf = await from(copyOf('else if (snapEnd && follows && !lead.whole)', 'else if (false)', 'no-follows'), 7, true), near = await from(copyOf('!isSubagentMessage(rec) && SEAM.runKeyOf(rec));', '!isSubagentMessage(rec));', 'nearest'), 7, false);
  ok(deaf.line === 8 && near.line === 7 && near.ids[0] === 'S:m:msg_woven' && all.includes(near.ids[0]), 'RED (the page\'s word not read): the rest of the message is on no page; RED (the nearest record asked, whatever it is): a jump keeps it under the id of the message\'s first part, which the older page then drops', JSON.stringify({ deaf, near }));
  const said = [[read('src/lib/chat-view-seek.js'), '&startLine=${this._gapCursorDown}&count=${this._foldedRow?.down ? 600 : 2000}&whole=1${this._gapSidQ()}&follows=1'], [read('src/routes/sessions.js'), "follows: req.query.follows === '1'"], [TS, '...(follows ? { follows: 1 } : {})'], [TS, 'follows: !!p.follows']].map(([s, x]) => s.split(x).length - 1);
  ok(said.every((x) => x === 1), 'the word goes from the page that reads on downward, by the route, to the hub\'s own read and to a paired machine\'s', said.join());
  // NOT KNOWN (主开发 r16099): no part of any message in the 1,024 lines above the page, a helper's long work lies there. The answer is «yes», whether the
  // message went on there or begins here: read on downward it stays under the exit's ids, after a jump the older page brings it. Neither ask loses a card
  const helper = Array.from({ length: 1030 }, (_, i) => userRec(i, { isSidechain: true, message: { role: 'user', content: `a helper's line ${i}` } })), [f0, f1, f2] = message('msg_far', 3, { tools: false }), at = 2 + helper.length;
  const tailRows = () => [userRec('behind'), ...message('msg_behind', 2, { tools: false })], far = [userRec('far'), f0, ...helper, f1, f2, ...tailRows()], fresh = [userRec('old'), ...message('msg_old', 1), ...helper, ...message('msg_fresh', 2, { tools: false }), ...tailRows()];
  const unknown = async (S, list) => {
    const file = writeT(list), whole = idsOf(convert('S', fileRecs(file).filter((r) => !r.isSidechain))), behind = idsOf(convert('S', list.slice(at + 2))), ask = (a, b, o) => S.gapSlabAt(REF, file, a, b, { prefix: 'S', totalLines: list.length, ...o });
    const on = await ask(at, list.length, { snapEnd: true, follows: true }), jump = await ask(at, list.length, { snapEnd: true }), older = await ask(0, jump.fromLine), onIds = idsOf(on.messages), both = [...idsOf(older.messages), ...idsOf(jump.messages)];
    return { on: on.fromLine, kept: onIds.length === behind.length + idsOf(convert('S', list.slice(at, at + 2))).length && JSON.stringify(onIds.slice(-behind.length)) === JSON.stringify(behind) && onIds.slice(0, -behind.length).every((id) => id.includes(`@L${at}`)), jump: jump.fromLine, joined: JSON.stringify(both) === JSON.stringify(whole), twice: both.length - new Set(both).size };
  };
  const u1 = await unknown(svc, far), u2 = await unknown(svc, fresh), guessed = await unknown(copyOf('      if (!from) return false;\n    }\n    return true;\n', '      if (!from) return false;\n    }\n    return false;\n', 'not-known-is-no'), far);
  ok([u1, u2].every((u) => u.on === at && u.kept && u.jump === at + 2 && u.joined && u.twice === 0), 'no part of a message within the second look: the page that reads on keeps every card of it under the exit\'s ids, and a jump\'s page with the older one above it holds the whole conversion\'s cards, none missing, none twice', JSON.stringify({ u1, u2 }));
  ok(!guessed.kept && guessed.jump === at && !guessed.joined && guessed.twice > 0, 'RED (not known read as «it begins here»): a message that had begun above the look stands under the id of its first part, which the older page wears too', JSON.stringify(guessed));
}

console.log('§3b a call\'s result, or a person\'s words, between two parts of one message (主开发 r16095, r16150): every line as a page\'s first line');
{
  // the CLI runs a call while the message is still being written: the result's record lands before the later parts (seen: a text and a thinking part)
  const HC = await import(pathToFileURL(path.join(REPO, 'src/lib/history-causes.js')).href);
  const file = (tag, mid, tail = true) => [userRec(`${tag} before`), ...message(`msg_${tag}_a`, 2, { tools: false }), userRec(tag), ...mid, ...(tail ? [userRec(`${tag} after`), ...message(`msg_${tag}_z`, 2, { tools: false })] : [])];
  const [p0, c0, t0, r0] = message('msg_mid', 3), [q0, d0, q1, d1, u0, s0, s1] = message('msg_two', 5), [v0, e0, v1, e1, w0, o0, o1] = message('msg_par', 5), [x0, f0, x1, f1, y1, m0] = message('msg_open', 5);
  const [a0, b0, a1, b1] = message('msg_said', 3), [g0, h0, g1, h1, i0, j0, j1] = message('msg_talk', 5);
  const FILES = [
    ['part, call, result, part', file('mid', [p0, c0, r0, t0])],
    ['two results between three parts', file('two', [q0, d0, s0, q1, d1, s1, u0])],
    ['two results in a row', file('par', [v0, e0, e1, o0, o1, v1, w0])],
    ['its last call not answered', file('open', [x0, f0, m0, x1, f1, y1], false)],
    // a person's words between two parts of one message (seen: 主开发 r16150): they do not say that the message is over
    ['a person\'s words before the last part', file('said', [a0, b0, b1, userRec('typed meanwhile'), a1])],
    ['a person\'s words twice, a result behind each', file('talk', [g0, h0, userRec('one more'), j0, g1, userRec('and another'), h1, j1, i0])],
  ];
  /** what a card says: a call by its own id, anything else by its words */
  const says = (m) => (m.role === 'tool' ? String(m.id).replace(/^[^:]*:/, '') : `${m.role} ${(m.content || []).map((b) => String(b.text || '').slice(0, 28)).join('|')}`);
  const judge = (cards, whole) => { const ids = idsOf(cards), got = cards.map(says); return { lost: whole.filter((x) => !got.includes(x)), twice: got.length - new Set(got).size, names: ids.length - new Set(ids).size, order: got.filter((x) => whole.includes(x)).join('\n') === whole.filter((x) => got.includes(x)).join('\n') }; };
  const fine = (v) => !v.lost.length && !v.twice && !v.names && v.order;
  /** the older pages laid above what the window holds, by the window's own rule */
  const above = (slabs, held) => { const have = new Set(idsOf(held)); return slabs.slice().reverse().reduce((out, s) => [...HC.slabCardsToDraw(s.messages, have), ...out], []); };
  /** one read a page, however often the walks below come by it */
  const once = (S) => { const had = new Map(); return { gapSlabAt: (ref, ...a) => { const k = JSON.stringify(a); if (!had.has(k)) had.set(k, S.gapSlabAt(ref, ...a)); return had.get(k); } }; };
  /** the cells of one file that do not hold the whole file's cards, by the pages of service `S` and the rule `M`; `named(k)`: does the k-th page above a
   *  loaded part that begins inside a message hear that message's name */
  const misses = async ({ fp, n, whole }, svcOf = svc, M = SEAM, named = () => true) => {
    const up = [], down = [], load = [], S = once(svcOf);
    for (let b = 1; b < n; b++) {
      // read upward: a page of the lines from b on, then the pages above it, of a few lines or of all
      const low = await S.gapSlabAt(REF, fp, b, n, { prefix: 'S' });
      for (const count of [3, n]) { const v = judge([...above(await slabsDown(S, fp, low.fromLine, count), low.messages), ...low.messages], whole); if (!fine(v)) up.push([b, count, v]); }
      // the loaded part begins at b: the one rule both readers of it keep, then the pages above
      const cut = M.leadCut(fileRecs(fp).slice(b)), held = convert('S', fileRecs(fp).slice(b + cut.k));
      for (const count of [2, 3, n]) { const v = judge([...above(await slabsDown(S, fp, b + cut.k, count, (k) => (cut.runCut && named(k) ? { cutKey: cut.runCut } : {})), held), ...held], whole); if (!fine(v)) load.push([b, count, v]); }
      // a jump set down at a, read on downward from b, then upward from the jump's first line
      for (let a = 0; a < b; a++) {
        const jump = await S.gapSlabAt(REF, fp, a, b, { prefix: 'S', snapEnd: true, totalLines: n });
        const next = await S.gapSlabAt(REF, fp, jump.toLine, n, { prefix: 'S', snapEnd: true, follows: true, totalLines: n }), window = [...jump.messages, ...next.messages];
        const v = judge([...above(await slabsDown(S, fp, jump.fromLine, n), window), ...window], whole); if (!fine(v)) down.push([a, b, v]);
      }
    }
    return { up, load, down };
  };
  /** a page of any lines, a jump's or an older one: the cards that wear another name than the whole file gives them, though their message begins on that
   *  page (with that name the hub finds the card its own list holds, and the page the card a search hit names) */
  const misnamed = async ({ fp, n, w }, S) => {
    const recs = fileRecs(fp), own = new Map(w.map((m) => [says(m), m.id])), out = [];
    for (let b = 1; b <= n; b++) for (let a = 0; a < b; a++) for (const [road, o] of [['down', { snapEnd: true, totalLines: n }], ['up', {}]]) {
      const page = await S.gapSlabAt(REF, fp, a, b, { prefix: 'S', ...o });
      for (const m of page.messages) {
        const first = recs.findIndex((r) => `S:${SEAM.runKeyOf(r)}` === String(m.id).replace(/@L.*$/, ''));
        if (m.id !== own.get(says(m)) && !(first >= 0 && first < page.fromLine)) out.push([road, a, b, m.id]);
      }
    }
    return out;
  };
  /** the loaded part read while the file had `at` lines, the later ones drawn as they came: the cells that do not hold the whole file's cards. `bare`: the
   *  loads that held no part of any message, not judged (a call's results alone: no name to tell the pages above, a limit, said in the essay) */
  const lateParts = async ({ fp, n, whole }, M = SEAM) => {
    const out = [], recs = fileRecs(fp), S = once(svc); let bare = 0;
    for (let at = 2; at < n; at++) for (let b = 1; b < at; b++) {
      if (!recs.slice(b, at).some((r) => SEAM.runKeyOf(r))) { bare++; continue; }
      const cut = M.leadCut(recs.slice(b, at)), held = convert('S', recs.slice(b + cut.k));
      for (const count of [2, 3, n]) { const v = judge([...above(await slabsDown(S, fp, b + cut.k, count, cut.runCut ? { cutKey: cut.runCut } : {}), held), ...held], whole); if (!fine(v)) out.push([at, b, count, v]); }
    }
    return { out, bare };
  };
  // RED: the rule as it was, a message is the records that touch
  const TOUCH = MB.write('src/history-seam.js', anchored(read('src/history-seam.js'), 'if (k && key && k !== key) break;', 'if (!k || key && k !== key) break;', 'a message is the records that touch'), 'touching');
  const pagesBy = (rule, tag) => require(MB.write('src/transcript-service.js', anchored(read('src/transcript-service.js'), "require('./history-seam.js')", `require(${JSON.stringify(rule)})`, 'the pages\' rule'), tag)).createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: null });
  const touching = pagesBy(TOUCH, 'touching-pages');
  // RED: the look ended by a person's words, before the message's first part or behind its last (this rule's own form before r16150)
  const ENDED = MB.write('src/history-seam.js', anchored(anchored(read('src/history-seam.js'), 'if (k && key && k !== key) break;', 'if (k ? key && k !== key : !key && asks(list[i])) break;', 'a person\'s words before it'), 'whole: n > 0 && open', 'whole: n > 0 && open && !list.slice(n).some(asks)', 'a person\'s words behind it')
    + "\nfunction asks(rec) { return rec?.type === 'user' && !rec.isMeta && !toolResultIdsOf(rec).length; }\n", 'ended-by-words');
  const byWords = pagesBy(ENDED, 'ended-by-words-pages'), SAID = /^a person's words/;
  // RED: the rule's first form, «that message alone» asked of its parts only, so a load that ended with a call's result handed the whole message up
  const ALONE = require(MB.write('src/history-seam.js', anchored(read('src/history-seam.js'), 'whole: n > 0 && open', 'whole: n > 0 && n === list.length', 'the exit only where the last record is a part'), 'parts-only'));   // stale-pins: kept — the red copy's own text
  // RED: a page that holds one message alone not asked whether it began there: on neither road (but at the file's end), or not on the road up
  const asking = (to, tag) => require(MB.write('src/transcript-service.js', anchored(read('src/transcript-service.js'), 'if (lead.n && (snapEnd || lead.whole)) {', to, 'one message alone, not asked'), tag)).createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: null });
  const unasked = asking('if (snapEnd && lead.n && (!lead.whole || toLine >= totalLines)) {', 'one-message-unasked'), upUnasked = asking('if (snapEnd && lead.n) {', 'one-message-unasked-above');   // stale-pins: kept — the red copies' own text
  const was = {}, ended = {}, cutShort = {}, strange = {}, strangeUp = {}, bareLoads = {}; let told = [];
  for (const [name, recs] of FILES) {
    const fp = writeT(recs), n = recs.length, w = convert('S', fileRecs(fp)), whole = w.map(says), it = { fp, n, whole, w };
    ok(new Set(whole).size === whole.length && new Set(idsOf(w)).size === whole.length && w.some((m) => /:m:msg_(mid|two|par|open|said|talk)\.1$/.test(m.id)), `a premise (${name}): the whole file draws every part by its own words, the later part with a number`, idsOf(w).join(' '));
    const { up, load, down } = await misses(it);
    ok(up.length === 0, `${name}: read upward from any line, every card once, in its order, each under a name of its own (${up.length} of ${2 * (n - 1)} not)`, JSON.stringify(up.slice(0, 3)));
    ok(load.length === 0, `${name}: a loaded part that begins at any line, with the pages above it (${load.length} of ${3 * (n - 1)} not)`, JSON.stringify(load.slice(0, 3)));
    ok(down.length === 0, `${name}: a jump to any line, read on downward from any other, then upward (${down.length} of ${n * (n - 1) / 2} not)`, JSON.stringify(down.slice(0, 3)));
    const other = await misnamed(it, svc); strange[name] = await misnamed(it, unasked); strangeUp[name] = await misnamed(it, upUnasked);
    ok(other.length === 0, `${name}: a page of any lines, a jump's or an older one, gives a message that begins on it the whole file's own names (${other.length} not)`, JSON.stringify(other.slice(0, 4)));
    was[name] = await misses(it, touching, require(TOUCH));
    if (SAID.test(name)) cutShort[name] = await misses(it, byWords, require(ENDED));
    if (name === 'its last call not answered') told = (await misses(it, svc, SEAM, (k) => k === 0)).load;
    const late = await lateParts(it); ended[name] = (await lateParts(it, ALONE)).out;
    bareLoads[name] = late.bare;
    ok(late.out.length === 0, `${name}: loaded while the message was still being written, its later parts drawn as they came, with the pages above (${late.out.length} not; ${late.bare} loads with no part of any message left out, the limit)`, JSON.stringify(late.out.slice(0, 3)));
  }
  ok(JSON.stringify(Object.values(bareLoads)) === '[3,4,5,2,5,7]', 'the loads left out as holding no part of any message are these and no more, a file (what is not judged cannot grow unseen)', JSON.stringify(bareLoads));
  const cells = Object.entries(was).map(([name, v]) => `${name}: ${v.up.length}, ${v.load.length}, ${v.down.length}`).join(' · ');
  ok(Object.values(was).every((v) => [v.up, v.load, v.down].every((x) => x.length && x.some(([, , j]) => j.lost.length))), `RED (a message is the records that touch): in each file a card is lost read upward, above a loaded part and downward (${cells})`, cells);
  const shorts = Object.values(cutShort).map((v) => [v.up, v.load, v.down]);
  ok(shorts.length === 2 && shorts.every((v) => v.every((x) => x.some(([, , j]) => j.lost.length))), `RED (a person's words end the look): in both files that hold them between two parts a card is lost read upward, above a loaded part and downward (${shorts.map((v) => v.map((x) => x.length).join(', ')).join(' · ')})`, JSON.stringify(shorts).slice(0, 600));
  ok(Object.values(strange).every((x) => x.length), `RED (a page that holds one message alone not asked whether it began there): in each file its cards go by names the list does not know (${Object.values(strange).map((x) => x.length).join(', ')})`, JSON.stringify(strange).slice(0, 600));
  ok(Object.values(strangeUp).every((x) => x.length && x.every(([road]) => road === 'up')), `RED (asked of a page read downward alone): in each file an older page's cards go by names the list does not know (${Object.values(strangeUp).map((x) => x.length).join(', ')})`, JSON.stringify(strangeUp).slice(0, 600));
  ok(told.some(([, , j]) => j.lost.length), 'RED (the held message\'s name told to the first page above alone): the page above that one mints its first part under the name the loaded part wears, and it is lost (the two roads that tell it: test-page-as-held §7)', JSON.stringify(told));
  ok(Object.values(ended).every((x) => x.some(([, , , j]) => j.lost.length)), `RED (a load whose last record is a call's result hands the message up): the part that comes next is numbered as the message's first, and the first is lost (${Object.values(ended).map((x) => x.length).join(', ')})`, JSON.stringify(ended).slice(0, 600));
  const sayings = (cards) => cards.filter((m) => m.noticeKind !== 'unknown-fields');   // the notice of a record's new shape is minted once a conversion (§12)
  // THE REAL READERS OF THAT RULE, their bounds small, the loaded part's first line at every line of the six files: the load (the session store's own
  // cut), a reader that carries no stamp (it reads forward in windows, doubled until the rule decides: here from 1 KiB), and the older pages above
  {
    const BOUNDS = 'const JSONL_HEAD_BYTES = 2 * 1024 * 1024;\nconst JSONL_TAIL_BYTES = 32 * 1024 * 1024;\n', small = anchored(anchored(CODEX_SRC, BOUNDS, `const JSONL_HEAD_BYTES = ${HEAD};\nconst JSONL_TAIL_BYTES = ${TAIL};\n`, 'small'), 'from + 65536', 'from + 1024', 'its first window small');
    const STEPS = require(MB.write('src/adapters/codex.js', small, 'small-windows')), GUESS = require(MB.write('src/adapters/codex.js', anchored(small, 'SEAM.leadCut(records, { complete, runs })', 'SEAM.leadCut(records, { complete: true, runs })', 'decided on what one window holds'), 'one-window'));
    const talk = (w, k) => Array.from({ length: k }, (_, i) => [userRec(`${w}${i}`), ...message(`msg_${w}${i}`, 2, { tools: false })]).flat(), size = (recs) => recs.reduce((s, r) => s + Buffer.byteLength(JSON.stringify(r)) + 1, 0);
    const pad = (k) => ({ type: 'system', subtype: 'informational', uuid: uid(), timestamp: ts(), content: 'x'.repeat(k) });
    const first = talk('p', 8), behind = talk('s', 30), rows = [...FILES.map(([name, recs]) => [name, [...first, ...recs], behind]), ['a person\'s words alone, to the file\'s end', first, Array.from({ length: 100 }, (_, i) => userRec(`w${i}`))]];
    const bad = [], guessed = []; let cells = 0, handed = 0, exits = 0;
    for (const [name, head, tail] of rows) for (let k = tail === behind ? first.length : head.length + 5; k < (tail === behind ? head.length : head.length + 6); k++) {
      const recs = [...head, ...tail], room = TAIL - 1 - size(recs.slice(k)) - size([pad(0)]), fp = writeT([...recs, pad(Math.max(0, room))]), R = residentOf(fp, `seam-3c-${++cells}`), whole = sayings(convert('S', fileRecs(fp))).map(says);
      const at = (mod, stamp) => { const g = mod.jsonlGapInfo(fp, stamp); return `${g.tailStartLine} ${g.runCut || ''}`; }, held = `${k + R.stamp.skipped} ${R.stamp.runCut || ''}`, line = k + R.stamp.skipped;
      const formed = room >= 0 && R.entry.starts[0] === lineStarts(fp)[k], reads = [at(SMALL), at(STEPS)], stamped = SMALL.jsonlGapInfo(fp, { ino: R.stamp.ino, byte: R.stamp.byte }).tailStartLine;
      if (R.stamp.skipped) handed++; if (R.stamp.runCut) exits++;
      const lay = []; for (const count of [7, recs.length]) { const v = judge(sayings([...above(await slabsDown(svc, fp, line, count, R.stamp.runCut ? { cutKey: R.stamp.runCut } : {}), convert('S', R.records)), ...convert('S', R.records)]), whole); if (!fine(v)) lay.push([count, v]); }
      if (!formed || stamped !== line || reads.some((x) => x !== held) || lay.length) bad.push({ name, k, formed, held, stamped, reads, lay });
      if (at(GUESS) !== held) guessed.push([name, k]);
    }
    ok(bad.length === 0 && handed > 0 && exits > 0, `the loaded part as the load hands it, begun at every line of the six files and in a person's words that go on to the file's end: a reader with no stamp says that very line, whatever its windows, and with the older pages above every card stands once, in its order (${cells} files; ${handed} handed a message up, ${exits} kept a held one)`, JSON.stringify(bad.slice(0, 3)).slice(0, 900));
    ok(guessed.length > 0, `RED (decided on what one window holds): the older pages end at another line than the loaded part begins at (${guessed.length} of ${cells})`, JSON.stringify(guessed.slice(0, 4)));
  }
  // DID ITS MESSAGE BEGIN ABOVE THE PAGE: the sixteen lines above are looked through, then a thousand; where neither holds a part of any message it is not known, and taken as «yes»
  {
    const quietly = (k) => Array.from({ length: k }, () => ({ type: 'progress', uuid: uid(), timestamp: ts() })), TS3 = read('src/transcript-service.js');
    const M = (w) => message(`msg_${w}`, 2, { tools: false }), end = (w) => [userRec(`${w} after`), ...message(`msg_${w}_z`, 2, { tools: false })];
    const [n0, n1] = M('near'), [o0, o1] = M('own'), [f0, f1] = M('far'), [l0, l1] = M('lone');
    const FAR = { 'its part twenty lines above': [[userRec('near'), n0, ...quietly(20), n1, ...end('near')], n1], 'another message\'s part twenty lines above': [[userRec('own'), ...M('prior'), ...quietly(20), o0, o1, ...end('own')], o0],
      'its part eleven hundred lines above': [[userRec('far'), f0, ...quietly(1100), f1, ...end('far')], f1], 'no part for eleven hundred lines, its own beginning': [[userRec('lone'), ...quietly(1100), l0, l1, ...end('lone')], l0] };
    const jumps = async (S) => { const out = {}; for (const [name, [recs, part]] of Object.entries(FAR)) { const fp = writeT(recs), k = recs.indexOf(part), page = await S.gapSlabAt(REF, fp, k - 3, recs.length, { prefix: 'S', snapEnd: true, totalLines: recs.length }), v = judge(sayings([...above(await slabsDown(S, fp, page.fromLine, 5000), page.messages), ...page.messages]), sayings(convert('S', recs)).map(says)); out[name] = [page.fromLine > k ? 'left to the page above' : 'kept', fine(v) ? 'whole' : 'a card lost']; } return out; };
    const from = (a, b, tag) => require(MB.write('src/transcript-service.js', anchored(TS3, a, b, tag), tag)).createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: null });
    const got = await jumps(svc), once16 = await jumps(from('for (const back of [16, 1024]) {', 'for (const back of [16]) {', 'one-look')), sure = await jumps(from("      if (!from) return false;\n    }\n    return true;\n", "      if (!from) return false;\n    }\n    return false;\n", 'not-known-is-no'));
    const [A, B, C, D] = Object.keys(FAR), UP = 'left to the page above', want = { [A]: [UP, 'whole'], [B]: ['kept', 'whole'], [C]: [UP, 'whole'], [D]: [UP, 'whole'] };
    ok(JSON.stringify(got) === JSON.stringify(want), 'a jump\'s page that begins among records of none: a message with a part above is left to the older page, one that begins on the page is kept, and where it is not known the older page has it; no card is lost', JSON.stringify(got));
    ok(JSON.stringify(once16) === JSON.stringify({ ...want, [B]: [UP, 'whole'] }) && JSON.stringify(sure) === JSON.stringify({ ...want, [C]: ['kept', 'a card lost'], [D]: ['kept', 'whole'] }), 'RED (one look alone): a message that begins on the page is not on it; RED (not known taken as «no»): the later part goes by the first one\'s name, and the first is lost', JSON.stringify({ once16, sure }));
  }
  // THE FILE'S LAST LINE STILL BEING WRITTEN when a page read downward reaches it: the page ends above it, and the next one, asked from there, brings it whole
  {
    const recs = [userRec('torn before'), ...message('msg_torn_a', 2, { tools: false }), userRec('torn'), ...message('msg_torn_z', 2, { tools: false })], text = recs.map((r) => JSON.stringify(r)).join('\n') + '\n', whole = convert('S', recs.slice(3)).map(says);
    const NEAR = require(MB.write('src/transcript-service.js', anchored(read('src/transcript-service.js'), 'to = snapEnd && toLine >= totalLines && read < toLine ? read : toLine,', 'to = toLine,', 'the end as asked'), 'end-as-asked')).createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: null });
    const down = async (S) => {
      const fp = path.join(ROOT, `torn${++fN}.jsonl`), o = { prefix: 'S', snapEnd: true, totalLines: recs.length }; fs.writeFileSync(fp, text.slice(0, -40));
      const one = await S.gapSlabAt(REF, fp, 3, recs.length, o); fs.appendFileSync(fp, text.slice(-40));
      const two = one.toLine < recs.length ? await S.gapSlabAt(REF, fp, one.toLine, recs.length, { ...o, follows: true }) : { messages: [], toLine: null }, v = judge([...one.messages, ...two.messages], whole);
      return [one.toLine, two.toLine, fine(v) ? 'whole' : v.lost.length ? 'a card lost' : 'another fault'];
    };
    const got = await down(svc), red = await down(NEAR);
    ok(JSON.stringify(got) === JSON.stringify([5, 6, 'whole']), 'a page read downward to a last line half written ends above it; written to its end, it comes with the next page', JSON.stringify(got));
    ok(JSON.stringify(red) === JSON.stringify([6, null, 'a card lost']), 'RED (the page says it covered the line it could not read): no page asks for it again, and its card is on none', JSON.stringify(red));
  }
  // THE HARNESS SAYS WHETHER ITS FILE HOLDS SUCH MESSAGES (store.messageRuns), on both roads that look for one, the reader in its worker too: lines a message
  // could be read from, in a file of an agent whose descriptor has no such word, are cut nowhere
  {
    const MIB = 1024 * 1024, size = (recs) => recs.reduce((s, r) => s + Buffer.byteLength(JSON.stringify(r)) + 1, 0), pad = (k) => ({ type: 'system', subtype: 'informational', uuid: uid(), timestamp: ts(), content: 'x'.repeat(k) });
    const [long, part] = message('msg_word', 2, { tools: false }), next = [part, userRec('word after'), ...message('msg_word_z', 2, { tools: false })];
    long.message.content[0].thinking = 'y'.repeat(100 * 1024);   // the loaded part's bound (32 MiB from the end) falls inside it: the first line behind is its message's later part, line 3
    const id = (k) => `5e0000cc-0000-4000-8000-00000000000${k}`, at = (k) => path.join(ROOT, `rollout-2026-12-22T00-00-00-${id(k)}.jsonl`), place = require(path.join(REPO, 'src/harnesses')).get('codex').store.notePlace;
    fs.renameSync(writeT([pad(3 * MIB), userRec('word'), long, ...next, pad(32 * MIB - 50 * 1024 - size(next) - size([pad(0)]))]), at(1)); fs.linkSync(at(1), at(2));   // two names: what the reader keeps, it keeps by name
    const ALL = require(MB.write('src/transcript-service.js', anchored(read('src/transcript-service.js'), 'const runsIn = (r) => storeOf(r).messageRuns === true;', 'const runsIn = () => true;', 'every file looked into'), 'every-harness')).createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: null });
    const said = async (S, k) => { place(id(k), at(k)); const ref = { backend: 'codex', sessionId: id(k), cwd: '/tmp' }, info = await S.gapInfo(ref), page = await S.gapSlabAt(ref, at(k), 3, 7, { prefix: 'S' }); return [info.fp === at(k), info.gap && info.gap.tailStartLine, page.fromLine]; };
    const own = await said(svc, 1), all = await said(ALL, 2), claudes = (await svc.gapSlabAt(REF, at(1), 3, 7, { prefix: 'S' })).fromLine;
    ok(JSON.stringify(own) === '[true,3,3]' && claudes === 4, 'a file of an agent whose descriptor names no message of several records: its older pages end at the loaded part\'s own bound, and a page begins at the line it was asked from; the same lines in a claude file begin one line on', JSON.stringify({ own, claudes }));
    ok(JSON.stringify(all) === '[true,4,4]', 'RED (every file looked into, whatever its harness says): both begin behind that line, and the loaded part, which no such rule cut, begins at it: it is drawn twice', JSON.stringify(all));
    fs.unlinkSync(at(1)); fs.unlinkSync(at(2));
  }
  // what the rule says of the records themselves
  const helper = { type: 'user', isMeta: true, message: { role: 'user', content: 'a note of the CLI\'s own' } }, hook = { type: 'attachment', attachment: { type: 'hook' } }, line = { type: 'response_item', payload: { type: 'message' } };
  const cut = (records, o) => JSON.stringify(SEAM.leadCut(records, o));
  ok(cut([r0, helper, hook, t0, userRec('next'), ...message('msg_other', 1)]) === '{"k":4,"runCut":null,"held":false}' && cut([hook, userRec('next'), p0, t0, ...message('msg_other', 1)]) === '{"k":4,"runCut":null,"held":false}' && [[line, line], [hook, hook], [hook, t0, ...message('msg_other', 1)]].every((l) => cut(l, { complete: false, runs: false }) === '{"k":0,"runCut":null,"held":false}'),
    'records of no message before a message\'s first part go with it, a person\'s words too; a file whose harness names no message in it is decided at its first record, whatever the record holds');
  ok(cut([p0, c0, r0], { complete: false }) === '{"undecided":true}' && cut([hook, hook], { complete: false }) === '{"undecided":true}' && cut([hook, hook]) === '{"k":0,"runCut":null,"held":false}' && cut([x0, f1, x1, ...message('msg_other', 1)], { complete: false }) === '{"undecided":true}' && JSON.parse(cut([x0, f1, x1, ...message('msg_other', 1)])).held === true
    && [hook, userRec('next')].every((x) => cut([r0, t0, x]) === '{"k":0,"runCut":"m:msg_mid","held":false}'),
    'no part of another message met, and more of the file to read: not decided yet; a call no record answers holds its message in the loaded part; one message alone, whatever of no message stands behind it, a person\'s words too, stays there');
}

console.log('§4 one id form');
{
  const fp = midRunFile(40), R = residentOf(fp, 'seam-4');
  const g = SMALL.jsonlGapInfo(fp, { ino: R.stamp.ino, byte: R.stamp.byte });
  const live = new Set(idsOf(convert('hub-sid-1', fileRecs(fp))));
  const mine = await svc.gapSlabAt(REF, fp, 0, g.tailStartLine, { prefix: 'hub-sid-1' });
  const rel = await svc.gapSlabAt(REF, fp, 0, g.tailStartLine);
  ok(mine.messages.length > 0 && mine.messages.every((m) => live.has(m.id)), `a slab's card ids are the conversation's own (${mine.messages[0] && mine.messages[0].id}) — the live card's id for the same record`);
  ok(rel.messages.length > 0 && rel.messages.every((m) => !live.has(m.id) && m.id.startsWith('gap:')), `RED (the release's prefix): \`${rel.messages[0] && rel.messages[0].id}\` — no slab card has the live card's id, the page can drop none`);
}

console.log('§5 the placeholder: a prompt keyed by hash live is never re-read at the edge');
{
  const fp = midRunFile(40), R = residentOf(fp, 'seam-5');
  const twin = userRec('live-twin');   // its FILE copy (a real uuid); the hub drew its STDOUT copy, keyed by hash (the placeholder uuid)
  append(fp, [twin]);
  append(fp, conversation(40).map((r) => ({ ...r, uuid: uid() })));   // then the conversation grows past the tail bound
  const g = SMALL.jsonlGapInfo(fp, { ino: R.stamp.ino, byte: R.stamp.byte }), gR = SMALL.jsonlGapInfo(fp);
  const has = (n) => fileRecs(fp).slice(0, n).some((r) => r.uuid === twin.uuid);
  ok(!has(g.tailStartLine), 'the prompt\'s file twin lies past the stamp: no older read offers it — the hub\'s hash-keyed card is the only one (never twice, never dropped)');
  ok(has(gR.tailStartLine), 'RED (the release\'s ceiling at the current size): the twin is offered by a slab, keyed `u:` — the person\'s prompt drawn twice');
}

console.log('§6 the exit: a message longer than a slab');
{
  const fp = writeT([...conversation(5), userRec('big'), ...message('msg_huge', 120), ...conversation(5, 4, 'after_')]);   // its own message ids (the fixture's first form repeated msg_0..msg_4 after the message: the whole conversion merged them)
  const total = fileRecs(fp).length;
  const slabs = await slabsDown(svc, fp, total, 20);
  const ids = slabs.flatMap((s) => idsOf(s.messages));
  const whole = convert('S', fileRecs(fp));
  const cut = slabs.filter((s) => s.runCut === 'inside-one-message');
  const all = JSON.stringify(slabs.map((x) => x.messages));
  const lost = [];
  for (let k = 0; k < 119; k += 2) if (!all.includes(`thinking msg_huge/${k} `)) lost.push(k);
  ok(cut.length > 0 && ids.length === new Set(ids).size && lost.length === 0, `slabs of 20 lines over a 120-line message: ${cut.length} said \`runCut\`; no id twice (${ids.length} cards, the whole conversion ${whole.length}); none of its 60 thinking blocks dropped (${lost.length})`, { twice: ids.filter((x, i) => ids.indexOf(x) !== i).slice(0, 10) });
  ok(cut.every((s) => s.messages.filter((m) => /:m:msg_huge/.test(m.id)).every((m) => /@L\d+/.test(m.id))), 'the exit\'s cards of that message take the piece\'s first line in their id (`@L<line>`) — they collide with nothing');
}

console.log('§7 a paired machine that did not answer is a cause');
{
  const HOST = 'secret-box-17.internal', ADDR = '10.9.8.7:4242';
  const quiet = console.warn; const warned = []; console.warn = (...a) => warned.push(a.join(' '));
  const dsvc = createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: { deviceBounded: async () => { throw new Error(`connect ECONNREFUSED ${ADDR} (${HOST})`); } } });
  const ref = { ...REF, host: HOST }, handle = '\u0000device:' + HOST;
  const tryIt = async (fn) => { try { await fn(); return null; } catch (e) { return e; } };
  const got = [await tryIt(() => dsvc.gapSlabAt(ref, handle, 0, 10)), await tryIt(() => dsvc.searchFull(ref, handle, 'x')), await tryIt(() => dsvc.searchPage(ref, handle, 'x', { gap: { totalLines: 10 } })), await tryIt(() => dsvc.fullTurnmap(ref, handle))];   // E5: the page ask's old way in the streamed search's place (a file WITH a gap: the agent's scan; r9484 MUST 2: with none, the release's card list)
  const rel = await dsvc.gapSlab(ref, handle, 0, 10);
  console.warn = quiet;
  ok(got.every((e) => e && e.code === 'device-unreachable'), `a slab, a search, the page ask (E5: its old way) and the turn map each answer the code word \`device-unreachable\` — never an empty answer (${got.map((e) => e && e.code).join(', ')})`);
  ok(got.every((e) => e && !String(e.message).includes(HOST) && !String(e.message).includes('10.9.8.7')), 'r7081 (b): none carries the machine\'s raw words (its name, its address) — they went to the journal only');
  ok(warned.some((w) => w.includes('10.9.8.7')), 'the journal said the raw words (tryDevice\'s warning)');
  ok(Array.isArray(rel) && rel.length === 0, 'RED (the release\'s slab road, kept for its callers): the same dead link answers an EMPTY slab — walked as history');
}

console.log('§8 the landing and the page');
{
  const fp = writeT([userRec('alpha', { uuid: 'aaaaaaaa-0000-4000-8000-0000000000aa' }), ...message('msg_land'), userRec('ph', { uuid: 'bbbbbbbb-0000-4000-8000-000000000001' })]);
  const m = await SMALL.searchJsonlFull(fp, 'claude', 'seam question');
  const keys = (m.matches || []).map((x) => x.key || null);
  ok(keys[0] === 'u:aaaaaaaa-0000-4000-8000-0000000000aa' && keys.length === 2 && keys[1] === null, `a file-mode match carries its record KEY (the manager's rule); a placeholder uuid gives none (${JSON.stringify(keys)})`);
  const a = await SMALL.searchJsonlFull(fp, 'claude', 'answer msg_land');
  ok((a.matches || [])[0] && a.matches[0].key === 'm:msg_land', 'an assistant line\'s key is its message id');
  const cs = read('src/lib/chat-search.js');
  ok(/const want = !mid \? null : \(m\) => \{ const k = cardKeyOf\(m && m\.id\)\.replace\(\/@L\\d\+\/, ''\); return !!k && \(k === mid \|\| k === base/.test(cs) && /await this\._executeSearch\(query, \{ want \}\);/.test(cs) && /const i = want \? this\._serverSearchResults\.findIndex\(want\) : /.test(cs) && !/if \(i > 0\)/.test(cs),
    'the landing compares the card id\'s record part (E5: every page ask\'s hit carries its card\'s id; E1: the key) on whichever page it comes, and takes hit 0 like any other (src/lib/chat-search.js seek)');
  ok(/failed = \(body && typeof body\.code === 'string' && body\.code\) \|\| 'unknown'/.test(cs) && /searchFailedWords\(failed\)/.test(cs), 'a search that could not finish says its cause, never «No results»');
  const rs = read('src/routes/sessions.js');
  ok(/if \(!fp && hostFetchError\) \{ console\.warn\([^\n]*\n(?:\s+if \(hostFetchCause === '(?:unwritten'|unreadable'|not-looked'|agent-old' && !pageAsk)\) return res\.status\(503\)\.json\(\{ error: '[a-z-]+', code: '[a-z-]+' \}\);(?:   \/\/[^\n]*)?\n){4}\s+if \(hostFetchCause !== 'agent-old'\) return res\.status\(503\)\.json\(\{ error: 'device-unreachable', code: 'device-unreachable' \}\); \}/.test(rs) && !/error: hostFetchError/.test(rs), 'a machine that did not answer (no local copy) is 503 `device-unreachable` — its raw words to the journal, never `{gap: null, error: <its words>}` (the release)');
  const cv = read('src/lib/chat-view.js');
  ok(/\n    if \(this\._canPaginate(?: && !ringSlab)?\) this\._initGapMinimap\(\);\n/.test(cv) && !/this\._total > 50 && this\._canPaginate(?: && !ringSlab)?\) this\._initGapMinimap\(\)/.test(cv), 'the probe runs for every conversation that can paginate (the release: past 50 cards only); on the train in stage B\'s _probeTurns, a ring slab still asks nothing (r8396)');
  ok(/this\._gapProbeFailed = r\.ok \? null : \{ code: r\.code \|\| null \};/.test(cv) && /if \(this\._gapProbeFailed && !this\._atStart\) \{ this\._showHistoryStatus\(this\._probeFailedWords\(this\._gapProbeFailed\.code\), \{ kind: 'error', code: this\._gapProbeFailed\.code, /.test(cv) && /this\._showHistoryStatus\(slabFailedWords\(code\), \{[^\n]*\n\s+kind: 'error', code, /.test(read('src/lib/chat-view-seek.js')) && /if \(!info\.ok\) \{ failed\(true, info\.code\); return; \}/.test(read('src/lib/chat-view-seek.js')), 'a failed probe latches its cause; the top then draws the retry row, never «No earlier messages»; that row and an older page\'s take the code with their words (test-copy-stands-windows ⑥: an old agent\'s way to its update)');
  const words = [...read('src/lib/history-causes.js').matchAll(/t\('((?:[^'\\]|\\.)*)'\)/g)].map((x) => x[1].replace(/\\'/g, "'"));
  const dict = (f) => { const t = read(f); const out = new Map(); for (const x of t.matchAll(/^ {2}("(?:[^"\\]|\\.)*"): ("(?:[^"\\]|\\.)*"),$/gm)) out.set(JSON.parse(x[1].replace(/\\'/g, "'")), JSON.parse(x[2].replace(/\\'/g, "'"))); return out; };
  const ZH = dict('src/lib/i18n-zh.js'), JA = dict('src/lib/i18n-ja.js');
  ok(words.length === 24 && words.every((w) => ZH.has(w) && JA.has(w)) && words.every((w) => !/\{/.test(w)),   // 12 causes + the three of an agent too old to give lines (B-1309 step A, 主开发 r16778 (5)) + E4's three notes of an older page drawn by itself (rangeNoteWords, 主开发 r8943 / r9089) + E7's one (a page sent back: range-not-ready — 主开发 r9361) + E7 step two's one (file-moved — 主开发 r9479) + the page not checked for messages taken back later (notCheckedWords, 主开发 r15902) + the three of a list kept while its files changed (copy-moved, B-1309 step A3)
     `every cause sentence (${words.length}) is whole in en, zh and ja, with no slot a raw error could fill`, words.filter((w) => !ZH.has(w) || !JA.has(w)).join(' | '));
}

console.log('§9 a short read is never taken for the whole (主开发 r7299 (1); lane lg-store-writes\' find): the slab\'s line range counts its read');
{
  const fp = writeT(conversation(30));
  const total = fileRecs(fp).length;
  const shortRead = (mod) => {
    mod.readJsonlLineRange(fp, 0, total);   // the line index built FIRST (its own reads are not the range's)
    const oo = fs.openSync, rr = fs.readSync, lp = path.resolve(fp); const fds = new Set(); let fired = false;
    fs.openSync = function (pth, ...x) { const fd = oo.call(this, pth, ...x); if (path.resolve(String(pth)) === lp) fds.add(fd); return fd; };
    fs.readSync = function (fd, buf, off, len, pos) { if (fds.has(fd) && !fired && len > 1024) { fired = true; return rr.call(this, fd, buf, off, Math.floor(len / 2), pos); } return rr.call(this, fd, buf, off, len, pos); };
    let out; try { out = { recs: mod.readJsonlLineRange(fp, 0, total).length }; } catch (e) { out = { threw: e.code || e.message }; } finally { fs.openSync = oo; fs.readSync = rr; }
    return { fired, ...out };
  };
  const g = shortRead(SMALL);
  // a short count that the loop completes (the read asked again for the rest) is the whole; only a read that ENDS short is «not read»
  ok(g.fired && (g.recs === total || g.threw === 'ESHORTREAD'), `a planted half read: the line range reads the rest or answers «not read» (${g.threw || g.recs + ' of ' + total}) — never half a slab as the whole`, g);
  const ends = (mod) => {
    mod.readJsonlLineRange(fp, 0, total);   // the line index built FIRST
    const oo = fs.openSync, rr = fs.readSync, lp = path.resolve(fp); const fds = new Set(); let n = 0;
    fs.openSync = function (pth, ...x) { const fd = oo.call(this, pth, ...x); if (path.resolve(String(pth)) === lp) fds.add(fd); return fd; };
    fs.readSync = function (fd, buf, off, len, pos) { if (fds.has(fd) && len > 1024) { n++; return n === 1 ? rr.call(this, fd, buf, off, Math.floor(len / 2), pos) : 0; } return rr.call(this, fd, buf, off, len, pos); };
    let out; try { out = { recs: mod.readJsonlLineRange(fp, 0, total).length }; } catch (e) { out = { threw: e.code || e.message }; } finally { fs.openSync = oo; fs.readSync = rr; }
    return out;
  };
  const e1 = ends(SMALL);
  ok(e1.threw === 'ESHORTREAD', `a read that ENDS short (the file cut under it): «not read» by name (${e1.threw})`, e1);
  const REL = require(MB.write('src/adapters/codex.js', anchored(anchored(CODEX_SRC, "const JSONL_HEAD_BYTES = 2 * 1024 * 1024;\nconst JSONL_TAIL_BYTES = 32 * 1024 * 1024;\n", `const JSONL_HEAD_BYTES = ${HEAD};\nconst JSONL_TAIL_BYTES = ${TAIL};\n`, 'the readers\' small bounds'), '    try { n = readWholeSync(fd, buf, 0, len, startByte); } catch', '    try { n = fs.readSync(fd, buf, 0, len, startByte); } catch', 'the release\'s one read'), 'lr-uncounted'));
  const er = ends(REL);
  ok(!er.threw && er.recs < total, `RED (the release's single read): half a slab answered as the whole — ${er.recs} of ${total} records, no «not read»`, er);
}

console.log('§10 the window\'s own load of a transcript that cannot be read (主开发 r7885): «not loaded» with its cause, never nought messages');
{
  // THE REAL LOAD: SessionMessages over a made-up conversation in a made-up home (the find walks its projects folder, the parse reads
  // it) — exactly what the view's attach, a live attach and /api/session-messages read. THE PLANT, said as a plant: its mode set to
  // 000 (the file there, its open refused); lifted after.
  const HOME0 = process.env.HOME, home = path.join(ROOT, 'home10'), cwd = path.join(ROOT, 'cwd10');
  const sid = '5e0000aa-0000-4000-8000-0000000000a1', proj = path.join(home, '.claude', 'projects', 'seam-load'), fp = path.join(proj, `${sid}.jsonl`);
  fs.mkdirSync(proj, { recursive: true }); fs.mkdirSync(cwd, { recursive: true });
  fs.writeFileSync(fp, conversation(3).map((r) => JSON.stringify(r)).join('\n') + '\n');
  // the RED: the release's catch — every failure of the read answered as no history (the ENOENT line made the whole rule)
  const RELEASE = require(MB.write('src/session-store.js', anchored(read('src/session-store.js'), "    if (e && e.code === 'ENOENT') return [];\n", '    return [];\n', 'the load\'s catch: the release\'s every failure as none')));
  const load = (mod) => { const sm = new mod.SessionMessages({ cwd, backend: 'claude', buffer: '', backendSessionId: sid, claudeSessionId: sid }, 'history-seam'); const raw = sm.raw(); return { n: raw.length, notLoaded: sm.notLoaded, cause: sm.notLoadedReaderCause }; };
  const w0 = console.warn, st0 = fs.statSync, warns = [];
  process.env.HOME = home;   // the transcript lives here — never the machine's own home
  try {
    fs.chmodSync(fp, 0o000);   // THE PLANT: the transcript there and unreadable
    let refused = null; try { fs.closeSync(fs.openSync(fp, 'r')); refused = 'opened'; } catch (e) { refused = e.code || 'threw'; }
    const formed = refused === 'EACCES';   // 主开发 r8097 (4): a plant that cannot form (a runner that reads every mode) is SAID, never a red
    if (!formed) console.log(`  ⊘ SKIP §10's unreadable transcript: NOT FORMED — its open answered ${refused} (this runner reads every mode); the legs on it are not judged`);
    if (formed) {
    console.warn = (...a) => { warns.push(a.map(String).join(' ')); };
    const a = load(SS), b = load(SS);
    console.warn = w0;
    ok(a.n === 0 && a.notLoaded === 'transcript_reader_restarting' && a.cause === 'unreadable', `the window's load answers «not loaded» with its cause «unreadable» (${JSON.stringify(a)}) — the road of a history not loaded yet: the page draws its line in that cause's words, asks again by itself, and probes`, a);
    const told = warns.filter((x) => x.includes(sid));
    ok(b.notLoaded === 'transcript_reader_restarting' && b.cause === 'unreadable' && told.length === 1 && told[0].includes('EACCES'), `a second load says the same; the journal was told the raw code ONCE (${told.length}: ${told[0] || 'none'})`, warns);
    const r = load(RELEASE);
    ok(r.n === 0 && r.notLoaded === null, `RED (the release's catch): nought messages and no «not loaded» — the page then says «No messages in this session's transcript yet.» (${JSON.stringify(r)})`, r);
    }
    fs.chmodSync(fp, 0o600);   // the plant lifted
    const c = load(SS);
    ok(c.n > 0 && c.notLoaded === null, `the transcript readable again: the next load (the page's own re-ask) carries its ${c.n} records, untagged`, c);
    // a transcript GONE between its find and its read reads as none — there the empty sentence is true
    const lp = path.resolve(fp);
    fs.statSync = function (p, ...x) { if (path.resolve(String(p)) === lp) throw Object.assign(new Error('ENOENT: the plant'), { code: 'ENOENT' }); return st0.call(this, p, ...x); };
    let d; try { d = load(SS); } finally { fs.statSync = st0; }
    ok(d.n === 0 && d.notLoaded === null, `a transcript gone between its find and its read (a planted ENOENT) reads as none, untagged (${JSON.stringify(d)})`, d);
  } finally { console.warn = w0; fs.statSync = st0; process.env.HOME = HOME0; try { fs.chmodSync(fp, 0o600); } catch { } }
  // THE PAGE's WORDS: the cause's own sentence (one table), the storage's and a gone reader's outrank it; zh and ja rows whole
  const RW = await import(pathToFileURL(path.join(REPO, 'src/lib/reader-words.js')).href);
  const U = { readerCause: 'unreadable' }, LINE = "This conversation's saved history could not be read, so it is not loaded (or not all of it). Trying again at {time}.", ASK = "This conversation's saved history could not be read — try again in a moment.";
  ok(RW.readerKindOf(U) === 'unreadable' && RW.readerLineWords(U, '12:00:00') === LINE.replace('{time}', '12:00:00') && RW.readerAskWords(U, null) === ASK, `the line and the ask say the cause: «${RW.readerLineWords(U, '12:00:00')}» · «${RW.readerAskWords(U, null)}»`);
  ok(RW.readerKindOf({ ...U, storageHung: true }) === 'storage' && RW.readerKindOf({ ...U, readerGone: true }) === 'gone', 'the storage\'s and a gone reader\'s causes outrank it');
  const dict = (f) => { const t = read(f); const out = new Map(); for (const x of t.matchAll(/^ {2}("(?:[^"\\]|\\.)*"): ("(?:[^"\\]|\\.)*"),$/gm)) out.set(JSON.parse(x[1].replace(/\\'/g, "'")), JSON.parse(x[2].replace(/\\'/g, "'"))); return out; };   // a JS escape (\') read as §8 reads it
  const ZH = dict('src/lib/i18n-zh.js'), JA = dict('src/lib/i18n-ja.js');
  ok([LINE, ASK].every((w) => ZH.has(w) && JA.has(w)) && [ZH, JA].every((d) => d.get(LINE).includes('{time}')), 'both sentences whole in zh and ja (the line keeps its time)');
  // 主开发 r8097 (L1): ONE LINE, ONE PRESS — the line drawn, nothing is probed for it, and the top of an empty window says nothing
  const cv = read('src/lib/chat-view.js'), body = cv.slice(cv.indexOf('  _sayHistoryNotLoaded(code, '), cv.indexOf('  _historyLoadedNow(msg = null) {'));
  const noEarlier = cv.slice(cv.indexOf('  _noEarlier(atEdge) {'), cv.indexOf('  noteHistoryInFlight(on) {'));
  ok(!/_initGapMinimap/.test(body) && /const lineStands = !!\(this\._historyNotLoadedEl && this\._historyNotLoadedEl\.isConnected\);/.test(noEarlier) && noEarlier.indexOf('if (lineStands || this._clearedAtTop()) return;') > 0 && noEarlier.indexOf('if (lineStands || this._clearedAtTop()) return;') < noEarlier.indexOf('this._showHistoryStatus(') && /this\._historyLineSay\(words, \{ press: true \}\);/.test(body),
    'r8097 (L1) + r8396: the «not loaded» line alone speaks, with its one press «Try now» (stage B\'s writer) — nothing is probed for it, and while it stands (over an empty window, or over a ring\'s recent messages) the top draws no retry row and says no «No earlier messages»');
  ok(/link\.style\.cssText = 'cursor:pointer;text-decoration:underline;white-space:nowrap;flex:none;';/.test(cv) && /try \{ this\._seatRo\?\.disconnect\(\); \} catch \{ \} this\._seatRo = null;   \/\/ 主开发 r8097 \(5\)/.test(cv),
    'r8097 (L2) the Retry word never wraps; (5) the observer on the line ends with the view');
  const show = cv.slice(cv.indexOf('  _showHistoryStatus(text, '), cv.indexOf('  _hideHistoryStatus() {')), css = read('public/chat.css');
  const hide = cv.slice(cv.indexOf('  _hideHistoryStatus() {'), cv.indexOf('  _seatHistoryStatus() {'));
  ok(/this\._container\.classList\.toggle\('chat-history-row-on', !!retry\);/.test(show) && /this\._container\?\.classList\.remove\('chat-history-row-on'\);/.test(hide) && /\.chat-view\.chat-history-row-on \.chat-pos-indicator \{ visibility: hidden; \}/.test(css), 'r8035: while a retry row shows the position pill behind it is not drawn; it comes back when the row leaves — the scene measures it, with its red');
  ok(/el\.appendChild\(pill\);\n\s*this\._seatHistoryStatus\(\);/.test(show) && /\.chat-history-status\.chat-history-status-below \{ top: var\(--chat-status-below, calc\(6px \+ var\(--chat-kept-h, 0px\)\)\); \}/.test(css) && /el\.classList\.toggle\('chat-history-status-below', below > 0\);/.test(cv), 'the row is seated below a «not loaded» line standing at the list\'s top (the seat at every show; its place the stylesheet\'s) — the scene measures it, with its red');
}

console.log('§11 a conversation whose machine did not answer (主开发 r7942): «not loaded» with that cause, never nought messages');
{
  // THE REAL FETCH's door: src/hosts.js fetchTranscript over a STAND-IN transport (its `_fetchRemoteByFind`: the machine's answer,
  // said as a plant), the harness's real store; then THE REAL LOAD in a made-up home that holds no copy
  const HOME0 = process.env.HOME, home = path.join(ROOT, 'home11'), cwd = path.join(ROOT, 'cwd11');
  fs.mkdirSync(path.join(home, '.claude', 'projects', 'seam-far'), { recursive: true }); fs.mkdirSync(cwd, { recursive: true });
  const HSRC = read('src/hosts.js'), { HostManager } = require(path.join(REPO, 'src/hosts.js'));
  const NOTE = "    catch (e) { if (require('./device-acts.js').refusedByName(e)) return this._heldLook(e, look, { id, backend, sessionId, maxBytes, by }); const cause = fetchFailCause(e); noteUn(cause !== 'replaced' ? cause : STANDS.conversation(id, h.id, sessionId) ? null : 'unreadable'); throw e; }   // nothing was brought: whoever draws takes the copy that is kept here, if one stands (copySlotOf), and else says that its history could not be read\n    const said = (flight && flight.said) || {};\n    if (said.held && said.unanswered && !said.landed) { if (require('./device-acts.js').kindOf(by) === 'human' && !(look && look.again)) return this._heldLook(null, look, { id, backend, sessionId, maxBytes, by }); if (look) look.held = said.held; }\n    if (!said.unanswered || said.landed || said.replaced) noteUn(null);   // a copy that landed is the machine's own answer, whatever rung handed it back; and one that saw another file was answered\n";   // r10988 / r11050: only the machine's answer forgets the note (a landing is one)
  const RELH = require(MB.write('src/hosts.js', anchored(HSRC, NOTE, '    catch (e) { throw e; }\n', 'the fetch: the release\'s (nothing noted)'))).HostManager;
  const machine = (answer) => ({ calls: 0, dataDir: path.join(ROOT, 'data11'), convIndex: { note() { } }, _copyRecord: HostManager.prototype._copyRecord, _standsOfRecords: HostManager.prototype._standsOfRecords, _standsWord: HostManager.prototype._standsWord, async _fetchRemoteByFind() { this.calls++; return answer(); } });
  const DOWN = () => { throw Object.assign(new Error('ssh: connect to host far.example port 22: Connection refused'), { code: 255 }); };
  const fetchVia = async (HM, m, sid) => { try { await HM.prototype.fetchTranscript.call(m, 'host-far', 'claude', sid); return 'answered'; } catch (e) { return `threw: ${e.message}`; } };
  const load = (sid) => { const sm = new SS.SessionMessages({ cwd, backend: 'claude', buffer: '', backendSessionId: sid, claudeSessionId: sid, host: 'host-far' }, 'history-seam'); const raw = sm.raw(); return { n: raw.length, notLoaded: sm.notLoaded, cause: sm.notLoadedReaderCause }; };
  const sid = '5e0000aa-0000-4000-8000-0000000000b1', sidRed = '5e0000aa-0000-4000-8000-0000000000b2', sidBig = '5e0000aa-0000-4000-8000-0000000000b3';
  const told = []; const off = SS.onHistoryReadable((id) => told.push(id));
  process.env.HOME = home;   // no copy of these conversations here — never the machine's own home
  try {
    const down = machine(DOWN);
    const f1 = await fetchVia(HostManager, down, sid);
    ok(f1.startsWith('threw: ssh: connect') && down.calls === 1 && SS.hostUnansweredOf(sid, 'host-far') === 'unreachable', `the plant formed: the machine did not answer the real fetch (${f1}) — the caller's catch keeps its words for the journal; the harness's store noted «${SS.hostUnansweredOf(sid, 'host-far')}» for that machine`);
    const a = load(sid);
    ok(a.n === 0 && a.notLoaded === 'transcript_reader_restarting' && a.cause === 'unreachable', `the window's load answers «not loaded» with its cause «unreachable» (${JSON.stringify(a)}) — the page draws its line, asks again by itself, and probes`, a);
    const fr = await fetchVia(RELH, machine(DOWN), sidRed), r = load(sidRed);
    ok(fr.startsWith('threw:') && SS.hostUnansweredOf(sidRed, 'host-far') === null && r.n === 0 && r.notLoaded === null, `RED (the release's fetch, nothing noted): nought messages and no «not loaded» — the page then says «No messages in this session's transcript yet.» (${JSON.stringify(r)})`, r);
    const big = await fetchVia(HostManager, machine(() => { throw new Error('remote transcript too large (80MB)'); }), sidBig);
    ok(big.startsWith('threw: remote transcript too large') && load(sidBig).cause === 'unreadable', 'a copy that could not be taken whole (past the fetch cap) is said as a history that could not be read');
    // THE GAP FAMILY: its own fetch is throttled (one a 10 s per conversation) — a Retry soon after reads the note, never «no gap»
    const viaHub = (HM, m) => ({ fetchTranscript: (id, b, s) => HM.prototype.fetchTranscript.call(m, id, b, s) });
    const svcFar = createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: viaHub(HostManager, machine(DOWN)) });
    const ref = { backend: 'claude', sessionId: sid, cwd, host: 'host-far' };
    const g1 = await svcFar.gapInfo(ref), g2 = await svcFar.gapInfo(ref);
    ok(g1.fp === null && typeof g1.hostFetchError === 'string' && g2.fp === null && typeof g2.hostFetchError === 'string' && /did not answer its last fetch \(unreachable\)/.test(g2.hostFetchError), `the probe and a Retry within the throttle both carry the machine's failure (the route's 503 device-unreachable): «${g1.hostFetchError}» · «${g2.hostFetchError}»`, { g1, g2 });
    const TSRC = read('src/transcript-service.js');
    const RELS = require(MB.write('src/transcript-service.js', anchored(TSRC, "hostFetchError: hostFetchError || (r.held ? 'nobody looked at its machine' : unanswered ? `its machine did not answer its last fetch (${unanswered})` : null), hostFetchCause: r.held ? NOT_LOOKED : unanswered || (hostFetchError ? 'unreachable' : null) };\n", 'hostFetchError };\n', 'the gap info: the release\'s (no note read)')));
    const svcRel = RELS.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: viaHub(HostManager, machine(DOWN)) });
    const h1 = await svcRel.gapInfo(ref), h2 = await svcRel.gapInfo(ref);
    ok(typeof h1.hostFetchError === 'string' && h2.hostFetchError === null && h2.fp === null, `RED (the release's gap info): the Retry within the throttle answers «no gap» (${JSON.stringify(h2)}) — the route's {gap: null}, read by the page as the conversation's start`, h2);
    // row B-0577: THAT MACHINE'S LIST HELD THE HUB'S OWN LOOK BACK: a second one within the throttle asks nothing and is «not looked at» as the first was, never «no gap»
    const heldBack = { fetchTranscript: async (h, b, s, { look }) => { look.held = 'hub_act_denied'; } }, twice = async (TX) => { const svc = TX.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: heldBack }), out = []; for (let i = 0; i < 2; i++) { const g = await svc.gapInfo({ ...ref, sessionId: `${sid}-held` }); out.push(`${g.hostFetchCause}, ${g.hostFetchError ? 'said' : 'nothing said'}`); } return out; };
    const n1 = await twice({ createTranscriptService }), n2 = await twice(require(MB.write('src/transcript-service.js', anchored(TSRC, "(r.held ? 'nobody looked at its machine' : unanswered ? ", '(unanswered ? ', 'the second look\'s refusal not said'), 'held-not-said')));
    ok(gateOf(/hostFetchCause: old \? 'agent-old' : r\.held \? NOT_LOOKED : 'unreachable' \}; \}/.test(TSRC)) && n1.join(' · ') === 'not-looked, said · not-looked, said' && n2[1] === 'not-looked, nothing said', 'held back by that machine\'s list, twice within the throttle: both say so (the route\'s 503 device-not-looked); RED (a copy): the second answers «no gap»', { n1, n2 });
    // THE MACHINE ANSWERS: none there (its find found nothing) — the note forgotten, the waiting page told; the empty sentence is true now
    const g = await fetchVia(HostManager, machine(() => null), sid), e = load(sid);
    ok(g === 'answered' && SS.hostUnansweredOf(sid, 'host-far') === null && told.includes(sid) && e.n === 0 && e.notLoaded === null, `the machine answers (none there): the note forgotten, the page waiting on it told (history-ready), and the load is nought messages, untagged — true now (${JSON.stringify(e)})`, { told, e });
    // r8097 (1): A PERSON's RETRY IS ATTENDED — inside the throttle the page's own ask reads the note; a person's press asks the machine
    const mP = machine(DOWN), svcP = createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: viaHub(HostManager, mP) });
    const refP = { backend: 'claude', sessionId: sidBig, cwd, host: 'host-far' };
    await svcP.gapInfo(refP); const p1 = mP.calls; await svcP.gapInfo(refP); const p2 = mP.calls; const gp = await svcP.gapInfo(refP, { press: true }); const p3 = mP.calls;
    const RELP = require(MB.write('src/transcript-service.js', anchored(read('src/transcript-service.js'), "await refreshRemote(r, { throttled: !press });", 'await refreshRemote(r, { throttled: true });', 'd1c14f8f1: every ask throttled'), 'press-red'));
    const mR = machine(DOWN), svcPR = RELP.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: viaHub(HostManager, mR) });
    await svcPR.gapInfo(refP); const q1 = mR.calls; await svcPR.gapInfo(refP, { press: true }); const q2 = mR.calls;
    ok(p2 === p1 && p3 === p1 + 1 && typeof gp.hostFetchError === 'string' && q2 === q1, `r8097 (1): inside the throttle the page's own ask asks nothing (${p2 - p1}); a person's PRESS asks the machine (${p3 - p2}) — RED (d1c14f8f1: every ask throttled): the press asked nothing (${q2 - q1})`);
    // r8097 (2): ONLY A TRANSPORT's FAILURE IS «THE MACHINE DID NOT ANSWER» — the hub's own write of the copy failing is the hub's
    const sidW = '5e0000aa-0000-4000-8000-0000000000b4';
    const DISK = () => { throw Object.assign(new Error('ENOSPC: no space left on device, write'), { code: 'ENOSPC', syscall: 'write', errno: -28 }); };
    const fw = await fetchVia(HostManager, machine(DISK), sidW), w = load(sidW);
    const HM2 = require(path.join(REPO, 'src/hosts.js'));
    const RELC = require(MB.write('src/hosts.js', anchored(HSRC, "  if (e && HUB_WRITE_CODES.has(e.code) && typeof e.syscall === 'string' && HUB_FILE_CALLS.test(e.syscall)) return 'unwritten';\n", '', 'd1c14f8f1: every failure the machine\'s'), 'cause-red'));
    const svcW = createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: viaHub(HostManager, machine(DISK)) });
    const gw = await svcW.gapInfo({ backend: 'claude', sessionId: sidW, cwd, host: 'host-far' }, { press: true });
    ok(fw.startsWith('threw: ENOSPC') && w.cause === 'unwritten' && gw.hostFetchCause === 'unwritten' && HM2.fetchFailCause({ code: 'ECONNREFUSED', syscall: 'connect' }) === 'unreachable' && HM2.fetchFailCause(Object.assign(new Error('x'), { code: 'EACCES', syscall: 'spawn ssh' })) === 'unreachable' && RELC.fetchFailCause({ code: 'ENOSPC', syscall: 'write' }) === 'unreachable',
      `r8097 (2): the hub's own write failing (ENOSPC on a write) is noted «${w.cause}» and the gap family says «${gw.hostFetchCause}» — a refused connection or a transport that would not start is the machine's — RED (d1c14f8f1): the full disk was «the machine did not answer»`);
    // r8097 (3): the note's key is the machine AND the conversation; the machine's removal forgets its notes
    const sidK = '5e0000aa-0000-4000-8000-0000000000b5';
    SS.noteHostUnanswered(sidK, 'unreachable', 'host-a');
    const kOther = SS.hostUnansweredOf(sidK, 'host-b'), kLoad = (() => { const sm = new SS.SessionMessages({ cwd, backend: 'claude', buffer: '', backendSessionId: sidK, claudeSessionId: sidK, host: 'host-b' }, 'history-seam'); sm.raw(); return sm.notLoaded; })();
    SS.forgetHostUnanswered('host-a');
    ok(kOther === null && kLoad === null && SS.hostUnansweredOf(sidK, 'host-a') === null && /try \{ for \(const hx of require\('\.\/harnesses'\)\.list\(\)\) hx\?\.store\?\.forgetUnanswered\?\.\(id\); \} catch \{ \}/.test(HSRC.slice(HSRC.indexOf('  remove(id) {'), HSRC.indexOf('  remove(id) {') + 2400)),
      'r8097 (3): one machine\'s note says nothing of the same conversation on another machine; a removed machine\'s notes are forgotten (src/hosts.js remove asks every harness)');
  } finally { off(); process.env.HOME = HOME0; }
  // THE PAGE's WORDS, THE HUB's RE-ASK, THE HARNESS's HOOKS
  const RW = await import(pathToFileURL(path.join(REPO, 'src/lib/reader-words.js')).href);
  const OLD = { readerCause: 'agent-old' }, AGE_ASK = 'The VibeSpace agent on the machine this conversation runs on is too old to read this conversation\'s history — reconnect the machine to upgrade it.', AGE_LINE = 'The VibeSpace agent on the machine this conversation runs on is too old to read this conversation\'s history, so it is not loaded. Reconnect the machine to upgrade it. Trying again at {time}.';
  ok(RW.readerKindOf(OLD) === 'agent-old' && RW.readerLineWords(OLD, '12:00:00') === AGE_LINE.replace('{time}', '12:00:00') && RW.readerAskWords(OLD, null) === AGE_ASK && !RW.readerFinal(OLD) && RW.readerKindOf({ ...OLD, storageHung: true }) === 'storage', `an agent too old to read it (B-1309 step A) is said as that, and asked again: «${RW.readerAskWords(OLD, null)}»`);
  const U = { readerCause: 'unreachable' }, LINE = 'The machine this conversation runs on did not answer, so its saved history is not loaded. Trying again at {time}.', ASK = 'The machine this conversation runs on did not answer — try again in a moment.';
  ok(RW.readerKindOf(U) === 'unreachable' && RW.readerLineWords(U, '12:00:00') === LINE.replace('{time}', '12:00:00') && RW.readerAskWords(U, null) === ASK && RW.readerKindOf({ ...U, storageHung: true }) === 'storage', `the line and the ask say the cause: «${RW.readerLineWords(U, '12:00:00')}» · «${RW.readerAskWords(U, null)}» (the storage's outranks it)`);
  const dict = (f) => { const t = read(f); const out = new Map(); for (const x of t.matchAll(/^ {2}("(?:[^"\\]|\\.)*"): ("(?:[^"\\]|\\.)*"),$/gm)) out.set(JSON.parse(x[1].replace(/\\'/g, "'")), JSON.parse(x[2].replace(/\\'/g, "'"))); return out; };   // a JS escape (\') read as §8 reads it
  const ZH = dict('src/lib/i18n-zh.js'), JA = dict('src/lib/i18n-ja.js');
  ok([LINE, ASK, AGE_LINE, AGE_ASK].every((w) => ZH.has(w) && JA.has(w)) && [ZH, JA].every((d) => [LINE, AGE_LINE].every((w) => d.get(w).includes('{time}'))), 'the two causes\' sentences whole in zh and ja (the lines keep their time)');
  const ws = read('src/ws-handler.js'), askCase = ws.slice(ws.indexOf("case 'history-ask': {"), ws.indexOf("case 'attach': {"));
  ok(/const bsid = data\.backendSessionId \|\| data\.claudeSessionId;\n\s*const first = data\.host && hosts && Number\.isFinite\(data\.oldCopy\) \? openLooks[^\n]*\n\s*if \(first\) [^\n]*\n\s*else if \(data\.host && hosts\) \{ try \{ await hosts\.fetchTranscript\(data\.host, data\.backend \|\| 'claude', bsid, \{ by: pressedBy\(ws, data\), look \}\); \} catch \(e\) \{ copyFailed = \(e && e\.message\) \|\| 'failed'; \} \}/.test(askCase), 'a view\'s re-ask asks its machine again before it reads, or waits for the look of its opening (its note follows the answer: never «ready» while the machine does not answer)');
  const CL = require(path.join(REPO, 'src/harnesses/claude.js'));
  const st = (CL.store || (CL.default && CL.default.store) || {});
  ok(st.noteUnanswered === SS.noteHostUnanswered && st.hostUnanswered === SS.hostUnansweredOf && st.forgetUnanswered === SS.forgetHostUnanswered, 'the claude harness hands the fetch its note, the gap family its read and the removal its forgetting (the descriptor\'s three hooks)');
  const RT = read('src/routes/sessions.js'), PG = read('src/lib/chat-view-seek.js'), SR = read('src/lib/chat-search.js'), CV = read('src/lib/chat-view.js');
  ok(/press: req\.query\.press === '1'/.test(RT) && /&fullturnmap=1\$\{this\._gapSidQ\(\)\}\$\{press \? '&press=1' : ''\}/.test(CV) && /&info=1\$\{this\._gapSidQ\(\)\}\$\{auto \|\| quiet \? '' : '&press=1'\}/.test(PG) && /\$\{where\}&count=\$\{via === 'folded' \? 600 : 2000\}\$\{this\._gapSidQ\(\)\}/.test(PG) && /: `&endLine=\$\{markerEl\._gapCursor\}\$\{whole\}\$\{meetsQ\(markerEl\._gapBare \|\| markerEl\._gapAnchor\)\}`;/.test(PG) && /_gapSidQ\(\) \{ const sid = \(this\._residentMark && this\._residentSid\) \|\| this\.sessionId; return sid \? `&sid=\$\{encodeURIComponent\(sid\)\}/.test(CV) && /this\._initGapMinimap\(\{ press: true \}\)/.test(CV) && /\$\{auto \|\| quiet \? '' : '&press=1'\}/.test(PG) && /base\.set\('search', q\);\n\s+base\.set\('page', '1'\);/.test(SR) && /if \(host\) base\.set\('host', host\);/.test(SR) && !/press=1/.test(SR) && /if \(hostFetchCause === 'unwritten'\) return res\.status\(503\)\.json\(\{ error: 'copy-unwritten', code: 'copy-unwritten' \}\);/.test(RT),
    'r8097 (A)(1)(2), r8119 (3): the page\'s id rides the probe, the «info» ask and every older page (the stamp from the first ask); its presses say so (the probe\'s Retry, an older page\'s Retry and its «info» ask) — a search, fired after typing pauses, keeps the throttle; the route takes the press and says the noted cause by its code');
}

console.log('§12 主开发 r8097: THE ONE CUT RULE on the file — a reader with no stamp meets its resident at the same line');
{
  // THE SHAPES, written at run time: (A) uniform runs (the §3 file); (B) runs of 2..7 lines, sub-agent records INSIDE runs (the
  // history parse drops them), a blank and an unparseable line, system lines between turns; (C) an OPEN ASK at the tail's top
  const lines = (fp) => fs.readFileSync(fp, 'utf8').split('\n');
  const readable = (fp) => lines(fp).map((l) => l.trim()).filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } }).filter((r) => !(r.parent_tool_use_id || r.isSidechain));
  const writeRaw = (rows) => { const fp = path.join(ROOT, `t${++fN}.jsonl`); fs.writeFileSync(fp, rows.join('\n') + '\n'); return fp; };
  /** pad with short system lines until the small tail begins at a message's part, its leading records CUT by the rule (k > 0): each of them draws a card */
  const insideRun = (fp) => { for (let k = 0; k < 800; k++) { const e = SMALL.readJsonlTail(fp, null, { dropSubagent: true }).entry;
      if (e.spanStart > 0 && SEAM.runKeyOf(e.messages[0]) && SEAM.leadCut(e.messages).k > 0) return fp;
      append(fp, [{ type: 'system', subtype: 'informational', uuid: uid(), timestamp: ts(), content: 'x'.repeat(37) }]); } return null; };
  const shapeB = () => { const rows = []; for (let i = 0; i < 70; i++) { const n = 2 + (i % 6), mid = `msg_b${i}`, tus = [];
      rows.push(JSON.stringify(userRec(i)));
      for (let k = 0; k < n; k++) { const kind = k === n - 1 ? 'text' : k % 2 ? 'tool_use' : 'thinking'; const block = kind === 'thinking' ? { type: 'thinking', thinking: `b ${mid}/${k} ${PAD(200)}` } : kind === 'tool_use' ? { type: 'tool_use', id: `toolu_${mid}_${k}`, name: 'Bash', input: { command: `ls ${k}` } } : { type: 'text', text: `answer ${mid} ${PAD(150)}` };
        if (kind === 'tool_use') tus.push(block.id);
        rows.push(JSON.stringify({ type: 'assistant', uuid: uid(), timestamp: ts(), message: { id: mid, role: 'assistant', model: 'claude-x', content: [block] } }));
        if (i % 5 === 0 && k === 0) rows.push(JSON.stringify({ type: 'assistant', isSidechain: true, uuid: uid(), timestamp: ts(), message: { id: `side_${i}`, role: 'assistant', content: [{ type: 'text', text: 'sub' }] } }));
        if (i % 7 === 0 && k === 0) rows.push('', '{not json');
      }
      for (const tu of tus) rows.push(JSON.stringify(resultRec(tu)));
      if (i % 3 === 0) rows.push(JSON.stringify({ type: 'system', subtype: 'informational', uuid: uid(), timestamp: ts(), content: `between ${i}` }));
    } return insideRun(writeRaw(rows)); };
  const shapeC = (answered) => { const rows = conversation(60, 4, answered ? 'ca' : 'co').map((r) => JSON.stringify(r));   // past the head + tail bound
    for (let k = 0; k < 4; k++) rows.push(JSON.stringify({ type: 'assistant', uuid: uid(), timestamp: ts(), message: { id: answered ? 'msg_asked' : 'msg_ask', role: 'assistant', model: 'claude-x', content: [k < 3 ? { type: 'thinking', thinking: `weighing ${k} ${PAD(300)}` } : { type: 'tool_use', id: answered ? 'toolu_asked' : 'toolu_ask', name: 'AskUserQuestion', input: { question: 'which one?' } }] } }));
    if (answered) rows.push(JSON.stringify(resultRec('toolu_asked')));
    rows.push(...message('msg_later', 1).map((r) => JSON.stringify(r)));   // a later message behind it: alone in the tail, the exit keeps the message, whatever it asks
    const fp = writeRaw(rows);
    for (let k = 0; k < 1500; k++) { const e = SMALL.readJsonlTail(fp, null, { dropSubagent: true }).entry; const m0 = e.messages[0];
      if (e.spanStart > 0 && SEAM.runKeyOf(m0) === (answered ? 'm:msg_asked' : 'm:msg_ask') && !(m0.message.content[0].type === 'tool_use')) return fp;   // the tail begins inside the ask's run, the call still ahead
      append(fp, [{ type: 'system', subtype: 'informational', uuid: uid(), timestamp: ts(), content: 'x'.repeat(37) }]); }
    return null; };
  // what a card DRAWS: its role and its blocks' own words (never a pairing state, which is E4's): a call's card whose result arrived
  // holds a «tool_result» block in place of its «tool_call» (message-manager.js, the result's merge) — read as the call it was, so a
  // slab whose edge parts a call from its result draws the same call
  const drawn = (m) => JSON.stringify({ role: m.role, content: (m.content || []).map((b) => (b && (b.type === 'tool_call' || b.type === 'tool_result') ? { type: 'call', name: b.toolName, input: b.input } : { type: b && b.type, text: b && b.text, name: b && b.name, input: b && b.input })) });
  // a record-shape drift card is minted ONCE A CONVERSION (message-manager.js `_shapeDrift`, a shape at a time): the whole draws one,
  // and every slab holding that shape draws its own — per-conversion state, which is E4's (the plan check's finds 3 / 22, closed by its
  // pass); E1's law is the records', so neither side counts one
  const notDrift = (m) => m.noticeKind !== 'unknown-fields';
  // where a walk first parts from the whole (said on a red: the index, then two cards of each)
  const partAt = (got, want) => { let i = 0; while (i < got.length && i < want.length && got[i] === want[i]) i++; return i === got.length && i === want.length ? null : { i, got: got.slice(i, i + 2).map((x) => String(x).slice(0, 240)), whole: want.slice(i, i + 2).map((x) => String(x).slice(0, 240)) }; };
  const NOSNAP = require(MB.write('src/adapters/codex.js', anchored(anchored(CODEX_SRC, 'const JSONL_HEAD_BYTES = 2 * 1024 * 1024;\nconst JSONL_TAIL_BYTES = 32 * 1024 * 1024;\n', `const JSONL_HEAD_BYTES = ${HEAD};\nconst JSONL_TAIL_BYTES = ${TAIL};\n`, 'small'), "  if (!stamped) { const snap = _snapUnstamped(fp, stat, offsets, totalLines, tailStartLine, runs); tailStartLine = snap.line; runCut = snap.runCut; }   // r8097: the resident's run rule, on the file\n", '', 'd1c14f8f1: no snap'), 'no-file-snap'));
  const shapes = [['A uniform runs', midRunFile(90)], ['B mixed runs, sub-agent and broken lines', shapeB()], ['C an open ask at the tail\'s top', shapeC(false)]];
  for (const [name, fp] of shapes) {
    if (!fp) { ok(false, `PLANT ${name}: the tail could not be made to begin inside a run`); continue; }
    const id = `seam-12-${name[0]}`, R = residentOf(fp, id);
    const whole = convert('S', readable(fp)).filter(notDrift), wholeIds = idsOf(whole), wholeDrawn = whole.map(drawn);
    const gS = SMALL.jsonlGapInfo(fp, { ino: R.stamp.ino, byte: R.stamp.byte }), gU = SMALL.jsonlGapInfo(fp), gN = NOSNAP.jsonlGapInfo(fp);
    const walk = async (g) => { const slabs = await slabsDown(svc, fp, g.tailStartLine, 50, g.runCut || R.stamp.runCut ? { cutKey: g.runCut || R.stamp.runCut } : {}); const cards = [...slabs.flatMap((x) => x.messages), ...convert('S', R.records)].filter(notDrift); return { cards, ids: idsOf(cards), drawn: cards.map(drawn), first: slabs.length ? slabs[0].fromLine : 0 }; };
    const S = await walk(gS), U = await walk(gU), N = await walk(gN);
    const exitIds = !!R.stamp.runCut;   // the held exit mints its run's slab cards apart (@L) — by what they draw it is the whole
    ok(gU.tailStartLine === gS.tailStartLine && gU.ceiling === 'current' && (gU.runCut || null) === (R.stamp.runCut || null), `§12 ${name}: with NO stamp the ceiling is the resident's own first line (${gU.tailStartLine} = the stamp's ${gS.tailStartLine}; ${R.stamp.skipped} records handed on${R.stamp.held ? ', the ask HELD' : ''})`, JSON.stringify({ gU, stamp: R.stamp }));
    ok((exitIds || JSON.stringify(S.ids) === JSON.stringify(wholeIds)) && JSON.stringify(S.drawn) === JSON.stringify(wholeDrawn) && (exitIds || JSON.stringify(U.ids) === JSON.stringify(wholeIds)) && JSON.stringify(U.drawn) === JSON.stringify(wholeDrawn) && S.first === 0 && U.first === 0,
      `§12 ${name}: resident + slabs to line 0 = the whole conversion (${wholeIds.length} cards) — with the stamp AND with none, ${exitIds ? 'by what each card draws (the held run\'s slab cards minted apart)' : 'by id and by what each card draws'}`, JSON.stringify({ S: S.drawn.length, U: U.drawn.length, whole: wholeDrawn.length, sDrawn: partAt(S.drawn, wholeDrawn), sIds: exitIds ? null : partAt(S.ids, wholeIds), uDrawn: partAt(U.drawn, wholeDrawn), first: [S.first, U.first] }));
    if (R.stamp.skipped) ok(gN.tailStartLine < gU.tailStartLine && N.drawn.length === wholeDrawn.length - R.stamp.skipped, `§12 ${name}: RED (d1c14f8f1's unstamped ceiling, line ${gN.tailStartLine}): the ${R.stamp.skipped} records the resident handed on are in NO slab — ${N.drawn.length} of ${wholeDrawn.length} cards`);
  }
  // HOLD (d), FOR REAL: an OPEN ask at the tail's top is never moved out of the resident; the same run ANSWERED is cut as any run
  const Cfp = shapes[2][1], CA = shapeC(true);
  if (Cfp && CA) {
    const RC = residentOf(Cfp, 'seam-12-held'), RA = residentOf(CA, 'seam-12-asked');
    const askIn = RC.records.some((r) => SEAM.toolUseIdsOf(r).includes('toolu_ask'));
    const rel = SEAM.leadingRun(RC.entry.messages), relMoves = RC.entry.messages.slice(0, rel.whole ? 0 : rel.n).some((r) => SEAM.toolUseIdsOf(r).includes('toolu_ask'));
    const alone = SEAM.leadCut(RC.entry.messages.filter((r) => SEAM.runKeyOf(r) !== 'm:msg_later'));
    ok(RC.stamp.skipped === 0 && RC.stamp.held === true && RC.stamp.runCut === 'm:msg_ask' && askIn && RA.stamp.skipped > 0 && !RA.stamp.held && JSON.stringify(alone) === '{"k":0,"runCut":"m:msg_ask","held":false}',
      `§12 hold (d): an OPEN ask at the tail's top stays in the resident (nothing cut, its run named «${RC.stamp.runCut}» for the slab below); the same run ANSWERED is cut (${RA.stamp.skipped} records handed on); with no later message behind it, the exit keeps it`, JSON.stringify({ held: RC.stamp, asked: RA.stamp, alone }));
    ok(relMoves, 'RED (the rule at d1c14f8f1: the leading run alone): the open ask would have been handed to the slab — out of the window a person answers it in');
  }
}

console.log('§13 the route\'s decision on every arm; a history window\'s own stamp; the rebuild\'s stamp line');
{
  const st = { ino: 7, byte: 500, runCut: null };
  const live = { claudeSessionId: 'conv-1', _residentStart: st }, other = { claudeSessionId: 'conv-2', _residentStart: st };
  const A = (o) => SEAM.seamOfAsk(o);
  const own = A({ sid: 'hub-1', conv: 'conv-1', active: live }), foreign = A({ sid: 'hub-2', conv: 'conv-1', active: other }), unknown = A({ sid: 'nobody', conv: 'conv-1' });
  const hostOwn = A({ sid: 'hub-1', host: 'box', conv: 'conv-1', active: live }), view = A({ sid: 'view-conv-1', conv: 'conv-1', view: { conv: 'conv-1', stamp: st } }), viewOther = A({ sid: 'view-conv-2', conv: 'conv-1', view: { conv: 'conv-2', stamp: st } });
  ok(own.prefix === 'hub-1' && own.stamp === st && foreign.prefix === 'gap' && !foreign.stamp && unknown.prefix === 'gap' && !unknown.stamp && hostOwn.prefix === 'gap' && !hostOwn.stamp && view.prefix === 'gap' && view.stamp === st && viewOther.prefix === 'gap' && !viewOther.stamp,
    'the route\'s decision: its own live session → its ids and its stamp; another conversation\'s session or none → the release\'s ids, no stamp; a HOST ask → no stamp (its file is the machine\'s); a history window of THIS conversation → the release\'s ids with ITS stamp; of another → none');
  const SEAMR = require(MB.write('src/history-seam.js', anchored(read('src/history-seam.js'), "  if (sid && view && view.conv === conv) return { prefix: VIEW_PREFIX, stamp: stampOf(view.stamp), by: 'view' };\n", '', 'd1c14f8f1: no window stamp'), 'no-view-stamp'));
  ok(!SEAMR.seamOfAsk({ sid: 'view-conv-1', conv: 'conv-1', view: { conv: 'conv-1', stamp: st } }).stamp, 'RED (d1c14f8f1): a history window had no stamp — after the conversation grew its older reads offered what its resident holds');
  SS.noteViewStamp('view-conv-1', 'conv-1', st);
  const RT = read('src/routes/sessions.js'), WS = read('src/ws-handler.js');
  ok(SS.viewStampOf('view-conv-1').stamp === st && /require\('\.\.\/history-seam'\)\.seamOfAsk\(\{ sid, host: req\.query\.host \|\| '', conv: resolvedSessionId, active, view \}\)/.test(RT) && /return sid \? require\('\.\.\/session-store'\)\.viewStampOf\(sid, resolvedSessionId, rs && \/\^\(\?:follow\|record\):\/\.test\(rs\) \? null : rs\) \|\| found : null; \};/.test(RT) && /const view = sid && !active \? viewOf\(\) : null;/.test(RT)
    && /const viewMark = data\.host \|\| !data\.sessionId \? null : require\('\.\/session-store'\)\.noteViewStamp\(data\.sessionId, backendSessionId, viewStamp, own, still\);/.test(WS),
    'the route asks THIS decision with the session, the host and the history window\'s stamp the hub kept at that window\'s attach, of two such windows the one whose mark the page hands');
  // THE REBUILD's ONE LINE: a real rebuild carries the resident's stamp to the session (deleted → every session falls back to «current»)
  const NZ = read('src/normalizers.js'), LINE = "  session._residentStart = require('./session-store').residentStartOf(records);   // E1 (主开发 r7081 (1), ONE line): the load's stamp, re-taken at every rebuild\n";
  const R = residentOf(midRunFile(60), 'seam-13-rb');
  const rebuild = (mod) => { const session = { backend: 'claude', claudeSessionId: 'seam-13-rb', cwd: '/tmp', buffer: '' }; let p; try { p = mod.rebuildHistory(session, 'hub-rb', R.records); } catch { p = null; } if (p && typeof p.catch === 'function') p.catch(() => { }); return session._residentStart || null; };
  const got = rebuild(require(path.join(REPO, 'src/normalizers.js'))), gone = rebuild(require(MB.write('src/normalizers.js', anchored(NZ, LINE, '', 'the stamp line deleted'), 'no-stamp-line')));
  ok(!!got && got.byte === R.stamp.byte && got.skipped === R.stamp.skipped && gone === null, `the rebuild carries the resident's stamp to the session (byte ${got && got.byte}) — RED (its one line deleted): ${gone === null ? 'no stamp: every older read falls back to the current ceiling' : 'a stamp'}`);
}

console.log('§14 the page\'s drop of a card it holds — in the conversation\'s own id form only');
{
  const HC = await import(pathToFileURL(path.join(REPO, 'src/lib/history-causes.js')).href);
  const held = new Set(['hub-1:m:X', 'hub-1:u:1']);
  const a = HC.slabCardsToDraw([{ id: 'hub-1:m:X' }, { id: 'hub-1:m:Y' }, { id: 'gap:m:Z' }], held), b = HC.slabCardsToDraw([{ id: 'gap:m:Z' }, { id: 'hub-1:m:Y' }], held);
  const relDrop = (msgs, h) => msgs.filter((m) => !(m.id && h.has(m.id)));   // d1c14f8f1's loop: every held id dropped
  const h2 = new Set(['gap:m:Z']);
  ok(a.map((m) => m.id).join() === 'hub-1:m:Y,gap:m:Z' && b.map((m) => m.id).join() === 'gap:m:Z' && relDrop([{ id: 'gap:m:Z' }], h2).length === 0,
    'a slab card in this conversation\'s own form that the page holds is not drawn again (hub-1:m:X; a second slab\'s hub-1:m:Y) — a `gap:` card is drawn every time (a paired machine\'s slabs, or a reader with no stamp, may mint one id for two parts of a message) — RED (d1c14f8f1: every held id dropped): the second gap:m:Z, a REAL card, was dropped');
  const PG = read('src/lib/chat-view-seek.js');
  ok(/for \(const msg of slabCardsToDraw\(msgs, held, \{ lines \}\)\) \{/.test(PG) && !/if \(msg && msg\.id && held\.has\(msg\.id\)\) continue;/.test(PG), 'the page draws an older slab through that rule (src/lib/chat-view-seek.js)');
}

console.log('§15 主开发 r8119: an agent WITHOUT \'gap-snap\' is never asked the gap — the hub takes its own road on its own copy');
{
  const HOME0 = process.env.HOME, home = path.join(ROOT, 'home15'), cwd = path.join(ROOT, 'cwd15'), sid = '5e0000aa-0000-4000-8000-0000000000c1';
  const proj = path.join(home, '.claude', 'projects', 'seam-old-agent'); fs.mkdirSync(proj, { recursive: true }); fs.mkdirSync(cwd, { recursive: true });
  fs.writeFileSync(path.join(proj, `${sid}.jsonl`), conversation(4).map((r) => JSON.stringify(r)).join('\n') + '\n');   // the hub's own copy of the machine's conversation
  const agent = (caps) => { const a = { asked: [] }; a.hosts = { fetchTranscript: async () => null, deviceBounded: async () => ({ connect: async () => ({ info: { capabilities: caps } }), transcriptOp: async (m) => { a.asked.push(m); return m === 'gapInfo' ? { gap: null, hasFile: true } : { messages: [] }; } }) }; return a; };
  const ref = { backend: 'claude', sessionId: sid, cwd, host: 'box' };
  const mk = (TSm, a) => TSm.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: a.hosts });
  const TSRC = read('src/transcript-service.js'), GATE = "      if (LINED_OPS.has(method) && !(caps.includes('gap-parts') && (caps.includes('read-once') || !BY_PLACE.has(method))) && runsIn(r) && !(await noCopyHere(r))) return undefined;\n";
  const TIP = require(MB.write('src/transcript-service.js', anchored(anchored(TSRC, "      if ((method === 'gapInfo' || method === 'gapSlab') && !caps.includes('gap-snap')) return undefined;\n", '', 'the tip: every agent asked the gap'), GATE, '', 'the tip: every agent asked the gap'), 'no-gap-word'));
  const late = SS.transcriptPathOf(sid, cwd); fs.mkdirSync(path.dirname(late), { recursive: true }); fs.copyFileSync(path.join(proj, `${sid}.jsonl`), late);   // the same copy where the reading thread, begun before this section, looks for one
  process.env.HOME = home;
  try {
    const old = agent(['transcript-op']), first = agent(['transcript-op', 'gap-snap']), neu = agent(['transcript-op', 'gap-snap', 'gap-parts']), oldTip = agent(['transcript-op']);
    const gOld = await mk({ createTranscriptService }, old).gapInfo(ref), gFirst = await mk({ createTranscriptService }, first).gapInfo(ref), gNew = await mk({ createTranscriptService }, neu).gapInfo(ref), gTip = await TIP.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: oldTip.hosts }).gapInfo(ref);
    const dev = (fp) => typeof fp === 'string' && fp.startsWith('\u0000device:');
    ok(old.asked.length === 0 && !!gOld.fp && !dev(gOld.fp) && neu.asked.includes('gapInfo') && dev(gNew.fp),
      `an agent that does not name 'gap-snap' (the release's) is asked nothing of the gap: the hub reads its own copy (${old.asked.length} asks; ${dev(gOld.fp) ? 'the device' : 'the copy'}), whose ceiling it snaps itself — an agent that names it is asked (${neu.asked.join(',')})`);
    ok(first.asked.length === 0 && !!gFirst.fp && !dev(gFirst.fp), '…nor is one that names the word of the rule\'s first form alone (no \'gap-parts\', 主开发 r16099): it cuts a file at another line than the hub\'s loaded part, and what lay between was on neither side');
    // every ask answered from the line the machine's own loaded part begins at: its list counts its positions from there, and is the window's (drawn from the
    // hub's copy) only under one rule. Where no copy stands here (the last fetch failed, and none is kept from before) the machine's answer is the only one;
    // another agent's file has no such lines: asked as ever
    const asks = async (caps, { mod = { createTranscriptService }, backend = 'claude', id = sid } = {}) => { const a = agent(caps), S = mk(mod, a), rf = { ...ref, backend, sessionId: id }; for (const f of [() => S.gapInfo(rf), () => S.page(rf, {}), () => S.turnmap(rf), () => S.searchIndexed(rf, 'seam')]) { try { await f(); } catch { } } return a.asked.join(' '); };
    const FIRST = ['transcript-op', 'gap-snap'], ANY = require(MB.write('src/transcript-service.js', anchored(TSRC, GATE, '', 'an agent of another rule asked as any'), 'no-parts-word'));
    const said = { before: await asks(['transcript-op']), first: await asks(FIRST), parts: await asks([...FIRST, 'gap-parts']), now: await asks([...FIRST, 'gap-parts', 'read-once']), codex: await asks(FIRST, { backend: 'codex' }), any: await asks(FIRST, { mod: ANY }) };
    const L3 = 'page turnmap searchIndexed', L4 = `gapInfo ${L3}`, CAUSES = ['unreadable', 'unwritten', 'unreachable'], FAR = '5e0000aa-0000-4000-8000-0000000000c2';   // FAR: no copy of it anywhere here
    ok(JSON.stringify(said) === JSON.stringify({ before: '', first: '', parts: 'gapInfo', now: L4, codex: L4, any: L4 }), '…nor its list, its turn map or its list\'s search, nor is one from before that word; one that does not say that it reads a record once (\'read-once\', 主开发 r16307) is asked the gap alone, for its list counts every place; an agent of this rule is asked, and another agent\'s file as ever — RED (the first form asked as any): all four', JSON.stringify(said));
    const by = async (mod) => { const out = []; for (const id of [FAR, sid]) for (const why of CAUSES) { SS.noteHostUnanswered(id, why, 'box'); try { out.push([await asks(FIRST, { id, mod }), await asks(['transcript-op'], { id, mod })].join(' / ')); } finally { SS.noteHostUnanswered(id, null, 'box'); } } return out; };
    const gateAs = (to, tag) => require(MB.write('src/transcript-service.js', anchored(TSRC, '!(await noCopyHere(r))', to, tag), tag)), none = await by(), narrow = await by(gateAs("uncopied(r) !== 'unreadable'", 'too-large-alone')), blind = await by(gateAs('!uncopied(r)', 'copy-not-looked-for'));   // stale-pins: kept — the red copy's own text
    const only = `${L4} / ${L3}`, not = ' / ';
    ok(JSON.stringify(none) === JSON.stringify([only, only, only, not, not, not]), 'a file too large to copy, one whose copy could not be written here, one that could not be brought: where no copy stands the machine is asked whatever its rule, for its answer is the only one; where one stands from before, the window is drawn from it, and it is not', JSON.stringify(none));
    ok(JSON.stringify(narrow) === JSON.stringify([only, not, not, only, not, not]) && JSON.stringify(blind) === JSON.stringify(Array(6).fill(only)), 'RED (asked of a file too large alone): the other two are refused though the machine would answer; RED (a copy from before not looked for): positions of another list than the window\'s', JSON.stringify({ narrow, blind }));
    ok(oldTip.asked.includes('gapInfo') && dev(gTip.fp), `RED (the tip 4b2e44171): the release's agent WAS asked the gap (${oldTip.asked.join(',')}) — its unsnapped ceiling met the hub's cut resident: a hole`);
    const AG = read('src/agentd/agentd.js');
    ok(/'cli-level' \/\*[^*]*\*\/, (?:'dtach-fact' \/\*[^*]*\*\/, )?(?:'transcript-folds' \/\*[^*]*\*\/, )?'gap-snap' \/\* E1 \(主开发 r8097 \/ r8119\)[^*]*\*\/, (?:'gap-results' \/\*[^*]*\*\/, )?'gap-parts' \/\*[^*]*\*\/, 'read-once' \/\*[^*]*\*\/, 'peer-state' \/\*/.test(AG), 'the agent\'s hello names \'gap-snap\' after \'cli-level\' (B-fb3d\'s \'dtach-fact\' and the train\'s \'transcript-folds\' first, 主开发 r8126), before the run the release pins: peer-state, peer-post-wait, sent-rows, stream-offer (road (B)\'s gap-results beside it, 主开发 r10681; gap-parts behind that, r16099; then read-once, r16307)');
  } finally { process.env.HOME = HOME0; fs.rmSync(late, { force: true }); try { fs.rmdirSync(path.dirname(late)); } catch { /* another scene's files stand there */ } }
}

console.log('§16 r8119 (4): a short read during the ceiling\'s snap answers «not read» and keeps nothing for that size');
{
  const fp = midRunFile(60), R = residentOf(fp, 'seam-16');
  const gS = SMALL.jsonlGapInfo(fp, { ino: R.stamp.ino, byte: R.stamp.byte });
  const SHORTSRC = anchored(anchored(anchored(CODEX_SRC, 'const JSONL_HEAD_BYTES = 2 * 1024 * 1024;\nconst JSONL_TAIL_BYTES = 32 * 1024 * 1024;\n', `const JSONL_HEAD_BYTES = ${HEAD};\nconst JSONL_TAIL_BYTES = ${TAIL};\n`, 'small'),
    "      if (buf.length < to - from) throw Object.assign(new Error('the transcript changed under the read of its ceiling: not read'), { code: 'ESHORTREAD' });\n", '', 'the tip: a short read decided on'),
    '      if (complete) break;\n', '      if (complete || buf.length < to - from) break;   // (a short read: the file moved under it — the line as it stands)\n', 'the tip: the line kept');
  const TIPC = require(MB.write('src/adapters/codex.js', SHORTSRC, 'short-kept'));
  /** a planted SHORT read of the snap's window (the file cut under it): ten bytes, then nothing */
  const shortOnce = (mod) => { mod.jsonlGapInfo(fp, { ino: R.stamp.ino, byte: R.stamp.byte });   // the line index built FIRST (a stamped ask reads no snap)
    const oo = fs.openSync, rr = fs.readSync, lp = path.resolve(fp), fds = new Set(); let n = 0;
    fs.openSync = function (p, ...x) { const fd = oo.call(this, p, ...x); if (path.resolve(String(p)) === lp) fds.add(fd); return fd; };
    fs.readSync = function (fd, buf, off, len, pos) { if (fds.has(fd) && len >= 1024) { n++; return n === 1 ? rr.call(this, fd, buf, off, 10, pos) : 0; } return rr.call(this, fd, buf, off, len, pos); };
    let out; try { out = { line: mod.jsonlGapInfo(fp).tailStartLine }; } catch (e) { out = { threw: e.code || e.message }; } finally { fs.openSync = oo; fs.readSync = rr; }
    return { ...out, fired: n > 0 }; };
  const a = shortOnce(SMALL), a2 = SMALL.jsonlGapInfo(fp).tailStartLine;
  ok(a.fired && a.threw === 'ESHORTREAD' && a2 === gS.tailStartLine, `a planted short read: «not read» by name (${a.threw || a.line}); the next ask reads again and meets the resident (line ${a2} = the stamp's ${gS.tailStartLine}) — nothing was kept`);
  const t = shortOnce(TIPC), t2 = TIPC.jsonlGapInfo(fp).tailStartLine;
  ok(t.fired && !t.threw && t2 !== gS.tailStartLine, `RED (the tip: a short read decided on, its line kept for that size): the next ask still answers line ${t2}, not the resident's ${gS.tailStartLine} — the records between in no slab`);
}

report();
