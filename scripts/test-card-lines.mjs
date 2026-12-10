#!/usr/bin/env node
// E7 STEP THREE «A LIVE CARD LEARNS ITS LINE» (memo 3 §E7 laws 2–4; 主开发 r10696 / r10702; lane bl-chat-a) — in-process, over a made-up
// claude transcript written at run time and the REAL claude normalizer fed the live stream's records:
//   §1 THE KEY READ (src/transcript-folds.js keysAt): a line is placed ONLY by its key READ BACK — the record at it carries that very
//      key (u: its top-level uuid; t: a tool_use block's id; m: its message's id AND the card's own block); a key two lines carry or
//      none places nothing; a stamp's inode that is not the file's places nothing (moved). RED: a copy that takes the needle's line
//      without the read-back places a card on a line whose record is another's
//   §2 THE PLACING (src/server/card-lines.js place): the live cards of a turn learn their lines from the file, a typed prompt keyed by
//      its own bytes' hash takes its record's key (law 3), ONE op a landing carries both; a card a person still owes is left whole
//      until it settles (r10702 (b)); a paired machine and a moved file place nothing
//   §3 THE PAGE (src/lib/chat-view.js _onLinesOp / _rekeyCard): the op's lines on the cards the view holds, the re-key through every
//      map of the view — never two ids for one card
//   §4 LAW 4, THE CARD KINDS: every method of the claude normalizer that mints a card is a ROW (classed by its key, or hub-only); a
//      new minting site with no row is red; the hub's own makers' ids class as hub-only
//   §5 THE WIRING: the turn's end calls the placing from both feeds (the parse's `result` and its device-feed twin); the device feed's
//      call behaved (RED: no call at the turn's end)
//   §6 THE HUB's AT-NEED PLACING (src/server/card-lines.js placeNamed): the named cards placed by their keys read back, each answered
//      with its line and its id after a re-key; no session: nothing, said. NOT MOUNTED (主开发 r10970 B2): no route of the hub asks it
//      until step four gives it an asker (a GET that writes is a door open to a plain read)
//   §7 THE RE-KEY's CENSUS (主开发 r10970 B1): every field the converter keeps and every Map and Set the page's view makes is a row of
//      the re-key's closed list; after a re-key nothing holds the old id; a wrapper copy unclaimed at the re-key is claimed after it; a
//      search hit kept before it lands on its card after it; a row not moved keeps the re-key behind history.rangeCards (each with its RED)
//   §8 THE OLDER PAGE (E7 step four unit B, 主开发 r11220 / r11222): while a page without the «history-at» word holds the conversation the
//      re-key waits (read again after the walk) and ends when it leaves; two pages on one conversation each see every card once; the at
//      road names a typed message by the id the conversation holds (asHeld) and the page knows it by both names (cardNames), whichever
//      order the reply and the re-key come in; a card drawn above the window moves with the re-key; the journal's line once, bounded
//   r10970 B3/B4 inside §1 and §2: one cursor a question (RED: one a file); the owed set taken once after the wait; the re-key removed,
//      the owed card placed (REDs)
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { scratch, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { hubFiles, sessionWrites } from './lib/session-writes.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const ROOT = scratch('card-lines');
fs.mkdirSync(ROOT, { recursive: true });
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const J = (x) => JSON.stringify(x);
const MUT = mutantCopies('card-lines', REPO);
const CX = require(path.join(REPO, 'src/adapters/codex.js'));
const SS = require(path.join(REPO, 'src/session-store.js'));
const CL = require(path.join(REPO, 'src/server/card-lines.js'));
const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));
const realFolds = CX.transcriptFoldsAsync;
CX.transcriptFoldsAsync = async (fp, backend, q, sent) => CX.transcriptFolds(fp, backend, q, sent);   // the fold op in this process (the worker's own function)

const PREFIX = 'c1a00000-0000-4000-8000-0000000c0001', SID = 'c1a00000-0000-4000-8000-0000000a0001', CWD = path.join(ROOT, 'work');
const U1 = 'c1a00000-0000-4000-8000-000000000101', A1 = 'c1a00000-0000-4000-8000-000000000201', A2 = 'c1a00000-0000-4000-8000-000000000202';
const A3 = 'c1a00000-0000-4000-8000-000000000203', U2 = 'c1a00000-0000-4000-8000-000000000102', S9 = 'c1a00000-0000-4000-8000-000000000909';
const X = 'c1a00000-0000-4000-8000-000000000777', PH = 'c1a00000-0000-4000-8000-000000000001', T0 = Date.UTC(2026, 11, 9, 12);
const ts = (n) => new Date(T0 + n * 1000).toISOString();
// THE FILE (what the CLI wrote): a typed prompt, one message in three records (thinking, text, tool_use), its result, and a system
// record that carries X only NESTED (never as its own uuid)
const OLDER = Array.from({ length: 6 }, (_, i) => ({ type: 'user', uuid: `c1a00000-0000-4000-8000-0000000000${(10 + i).toString().padStart(2, '0')}`, timestamp: ts(i), message: { role: 'user', content: `older ${i}` } }));
const FILE = [...OLDER,
  { type: 'user', uuid: U1, timestamp: ts(10), message: { role: 'user', content: 'find the lantern' } },
  { type: 'assistant', uuid: A1, timestamp: ts(11), message: { id: 'msg_c1', role: 'assistant', content: [{ type: 'thinking', thinking: 'where is the lantern kept' }] } },
  { type: 'assistant', uuid: A2, timestamp: ts(12), message: { id: 'msg_c1', role: 'assistant', content: [{ type: 'text', text: 'Looking in the shed.' }] } },
  { type: 'assistant', uuid: A3, timestamp: ts(13), message: { id: 'msg_c1', role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_c1', name: 'Bash', input: { command: 'ls shed' } }] } },
  { type: 'user', uuid: U2, timestamp: ts(14), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_c1', content: 'lantern' }] } },
  { type: 'system', uuid: S9, timestamp: ts(15), subtype: 'informational', content: 'noted', data: { uuid: X } },
];
const STAMP_LINE = OLDER.length;   // the resident's first kept line: the lines above it are the file's older part
const fp = SS.knownPathOf(SID, CWD);
fs.mkdirSync(path.dirname(fp), { recursive: true });
fs.writeFileSync(fp, FILE.map((r) => JSON.stringify(r)).join('\n') + '\n');
const byteOf = (k) => FILE.slice(0, k).reduce((n, r) => n + Buffer.byteLength(JSON.stringify(r)) + 1, 0);
const st = fs.statSync(fp);
const L = (u) => FILE.findIndex((r) => r.uuid === u);

try {
  console.log('§1 THE KEY READ (src/transcript-folds.js keysAt)');
  {
    const keys = [{ k: 'u', v: U1 }, { k: 'm', v: 'msg_c1', b: { type: 'thinking', len: 25, head: 'where is the lantern kept' } }, { k: 'm', v: 'msg_c1', b: { type: 'text', len: 20, head: 'Looking in the shed.' } },
      { k: 't', v: 'toolu_c1' }, { k: 'u', v: X }, { k: 'm', v: 'msg_c1' }, { k: 'u', v: OLDER[2].uuid }];
    const a = CX.transcriptFolds(fp, 'claude', { kind: 'keysAt', fromByte: byteOf(STAMP_LINE), ino: st.ino, keys });
    const moved = CX.transcriptFolds(fp, 'claude', { kind: 'keysAt', fromByte: 0, ino: st.ino + 1, keys });
    const want = { 0: L(U1), 1: L(A1), 2: L(A2), 3: L(A3) };
    ok(J(a.lines) === J(want) && !(4 in a.lines) && !(5 in a.lines) && !(6 in a.lines) && a.twice.length === 0 && moved.moved === true && !moved.lines,
      `each key placed by its record READ BACK — the typed prompt's uuid ${L(U1)}, the thinking block ${L(A1)}, the text block ${L(A2)}, the tool call ${L(A3)}; X only nested (no line), a message id with no block (no line: several records share it), a key above the stamp (not walked); a stamp's inode not the file's: moved, nothing placed`,
      { a, moved });
    // RED (no read-back): the needle's line taken as the card's
    const SRC = read('src/transcript-folds.js');
    const NOBACK = MUT.load('src/transcript-folds.js', anchored(SRC, '          if (carriesKey(rec, x)) held.push(k);\n', '          held.push(k);\n', 'the read-back left out'), 'no-read-back');
    const store = NOBACK.create();
    const red = store.keysAt(fp, { fromByte: byteOf(STAMP_LINE), ino: st.ino, keys });
    ok(red.lines[4] === L(S9) && !(1 in red.lines) && red.twice.includes(1),
      `RED (the needle's line without the read-back): X placed on line ${red.lines[4]} — a record that only mentions it; the message's blocks found on several lines (twice)`, red);
    // 主开发 r10970 B3: ONE CURSOR A QUESTION — two asks of one file whose pages interleave each go on from their own place (each answers as
    // it does alone). RED (one cursor a file, as before): each page of one resets the other's place and neither ends
    const TF = require(path.join(REPO, 'src/transcript-folds.js'));
    const QA = { fromByte: byteOf(STAMP_LINE), ino: st.ino, keys: [{ k: 'u', v: U1 }] }, QB = { from: STAMP_LINE + 2, ino: st.ino, keys: [{ k: 't', v: 'toolu_c1' }] };
    const drive = (M, qs, cap = 400) => {
      const store = M.create(), done = qs.map(() => null);
      let pages = 0;
      while (done.some((d) => d === null) && pages < cap) for (let i = 0; i < qs.length; i++) if (done[i] === null) {
        pages++;
        const r = M.paged(store, { page: { bytes: 96, chunk: 96 } }, () => ({ result: store.keysAt(fp, qs[i]) })).result;
        if (!(r && r.__foldMore)) done[i] = r;
      }
      return { lines: done.map((d) => d && d.lines), pages };
    };
    const aloneA = drive(TF, [QA]), aloneB = drive(TF, [QB]), both = drive(TF, [QA, QB]);
    const ONESLOT = MUT.load('src/transcript-folds.js', anchored(SRC,
      "    const KP = s.keysPass instanceof Map ? s.keysPass : (s.keysPass = new Map());\n    let P = KP.get(sig);\n    if (!P) { if (KP.size >= KEYS_PASSES) KP.delete(KP.keys().next().value); P = { to: start, cand: new Map() }; KP.set(sig, P); }\n",
      "    const KP = { delete() { s.keysPass = null; } };\n    let P = s.keysPass && s.keysPass.sig === sig ? s.keysPass : null;\n    if (!P) P = s.keysPass = { sig, to: start, cand: new Map() };\n", 'one cursor a file'), 'one-slot');
    const reset = drive(ONESLOT, [QA, QB]);
    ok(aloneA.pages > 2 && aloneB.pages > 2 && J(aloneA.lines[0]) === J({ 0: L(U1) }) && J(aloneB.lines[0]) === J({ 0: L(A3) }) && J(both.lines) === J([aloneA.lines[0], aloneB.lines[0]]) && both.pages < 400
      && reset.lines.every((x) => x === null) && reset.pages >= 400,
      `two asks of one file, their pages interleaved, each answer as alone (${J(both.lines)} in ${both.pages} pages; alone ${aloneA.pages} and ${aloneB.pages}); RED (one cursor a file): neither ends in ${reset.pages} pages`, { aloneA, aloneB, both, reset });
  }

  console.log('§2 THE PLACING (src/server/card-lines.js place)');
  {
    // 主开发 r10970 B1: a census row is NOT MOVED (the search index's kept rows; an id on its way to a hub door), so the re-key waits
    // behind history.rangeCards — this section reads the placing with the switch ON (section 7 reads it off)
    CL.wire({ serverSetting: (k) => (k === 'history.rangeCards' ? true : undefined) });
    const live = () => {
      const mm = createMessageManager('claude', PREFIX, { threadId: SID });
      const ops = [];
      mm.onOp((op) => ops.push(op));
      // the live stream: the typed prompt (the hub's own record, hash-keyed), its frame stamp, the message's three events wearing the
      // stdout placeholder uuid, the tool result, a system record whose own uuid X never lands, the result
      mm.processLive({ type: 'user', message: { role: 'user', content: 'find the lantern' }, msgId: 'w-c1', timestamp: ts(10), _fromWebui: true });
      mm.processLive({ type: 'frame_stamp', msg_id: 'w-c1', cli_uuid: U1 });
      mm.processLive({ type: 'assistant', uuid: PH, message: { id: 'msg_c1', role: 'assistant', content: [{ type: 'thinking', thinking: 'where is the lantern kept' }] } });
      mm.processLive({ type: 'assistant', uuid: PH, message: { id: 'msg_c1', role: 'assistant', content: [{ type: 'text', text: 'Looking in the shed.' }] } });
      mm.processLive({ type: 'assistant', uuid: PH, message: { id: 'msg_c1', role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_c1', name: 'Bash', input: { command: 'ls shed' } }] } });
      mm.processLive({ type: 'user', uuid: PH, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_c1', content: 'lantern' }] } });
      mm.processLive({ type: 'system', subtype: 'informational', uuid: X, content: 'noted' });
      return { mm, ops };
    };
    const sessionOf = (mm, extra = {}) => ({ _normalizer: mm, backend: 'claude', backendSessionId: SID, cwd: CWD, _residentStart: { ino: st.ino, dev: st.dev, byte: byteOf(STAMP_LINE) }, ...extra });
    const { mm, ops } = live();
    const typed = mm.messages.find((m) => m.role === 'user' && !(m.content || []).some((b) => b && b.type === 'tool_result'));
    const typedId = typed && typed.id;
    const before = ops.length;
    const r = await CL.place(sessionOf(mm));
    const op = ops.slice(before);
    const byKey = (k) => mm.messages.find((m) => CL.keyPartOf(m.id) === k);
    const think = mm.messages.find((m) => m.content && m.content[0] && m.content[0].type === 'thinking'), text = mm.messages.find((m) => m.content && m.content[0] && m.content[0].type === 'text' && m.role === 'assistant');
    const tool = byKey('t:toolu_c1'), sys = byKey('u:' + X);
    const to = `${PREFIX}:u:${U1}`;
    ok(r.placed === 4 && r.rekeyed === 1 && typed.id === to && typed.srcLine === L(U1) && think.srcLine === L(A1) && text.srcLine === L(A2) && tool.srcLine === L(A3) && (!sys || !Number.isFinite(sys.srcLine))
       && op.length === 1 && op[0].op === 'lines' && J(op[0].rekeys) === J([{ from: typedId, to }]) && op[0].lines[to] === L(U1) && op[0].lines[tool.id] === L(A3)
       && mm.messageIndex.get(to) === typed && !mm.messageIndex.has(typedId),
      `a turn's live cards learn their lines (${J(op[0] && op[0].lines)}); the typed prompt, keyed by its own bytes' hash, takes its record's key (${typedId} → ${to}); X (its record never landed) keeps none${sys ? '' : ' (no card was minted for it)'}; ONE op a landing`,
      { r, op });
    // r10702 (b): a card whose answer a person still owes is left WHOLE — no line, no re-key — and placed at the first landing after it settles
    const w = live();
    const wtool = w.mm.messages.find((m) => CL.keyPartOf(m.id) === 't:toolu_c1');
    wtool.permission = { requestId: 'p1', toolName: 'Bash', input: {}, resolved: false };
    const r1 = await CL.place(sessionOf(w.mm));
    const held = wtool.srcLine;
    wtool.permission.resolved = 'allow';
    const r2 = await CL.place(sessionOf(w.mm));
    ok(!Number.isFinite(held) && r1.placed === 3 && r2.placed === 1 && wtool.srcLine === L(A3) && w.ops.filter((o) => o.op === 'lines').length === 2,
      `an owed card (an open permission) is left whole while the others are placed (${r1.placed}); once it settles, the next landing places it (line ${wtool.srcLine}) — nothing lost, nothing placed twice`, { r1, r2 });
    // a paired machine, a moved file, a harness whose cards carry no record uuid: nothing placed, said
    const p = live(), q = live();
    const rp = await CL.place(sessionOf(p.mm, { host: 'machine-b' })), rq = await CL.place(sessionOf(q.mm, { _residentStart: { ino: st.ino + 1, dev: st.dev, byte: 0 } }));
    const rh = await CL.place(sessionOf(live().mm, { backend: 'codex' }));
    ok(rp.said === 'paired-machine' && rq.said === 'file-moved' && rh.said === 'harness' && !p.ops.some((o) => o.op === 'lines') && !q.ops.some((o) => o.op === 'lines'),
      `nothing placed, said by name: a paired machine (${rp.said}), a file not the stamp's (${rq.said}), a harness whose cards carry no record uuid (${rh.said})`);
    // 主开发 r10970 B4 — THE REDS THAT WERE MISSING. The placing's source, a copy with ONE edit each (wired with the switch on, as above)
    const CLSRC = read('src/server/card-lines.js');
    const SW = { serverSetting: (k) => (k === 'history.rangeCards' ? true : undefined) };
    const mutant = (from, to, why, tag) => { const M = MUT.load('src/server/card-lines.js', anchored(CLSRC, from, to, why), tag); M.wire(SW); return M; };
    // (1) the re-key removed: the typed prompt keeps its hash id (the line is placed under it)
    const NOREKEY = mutant("    if (a.rekey && pre) { const to = `${pre}:u:${a.v}`; if (rekeyCard(mm, id, to, session)) { rekeys.push({ from: id, to }); id = to; } }\n", '', 'the re-key removed', 'no-rekey');
    const nr = live(), nrTyped = nr.mm.messages.find((m) => m.role === 'user' && !(m.content || []).some((b) => b && b.type === 'tool_result')), nrId = nrTyped && nrTyped.id;
    const rnr = await NOREKEY.place(sessionOf(nr.mm));
    ok(rnr.rekeyed === 0 && nrTyped.id === nrId && String(nrId).includes(':h:') && nr.mm.messageIndex.get(nrId) === nrTyped,
      `RED (the re-key removed): the typed prompt keeps its hash id (${String(nrId).slice(-14)}) though its record landed`, rnr);
    // (2) the owed card placed: both owed skips removed — the open permission's card is placed while a person still owes its answer
    const OP2 = MUT.load('src/server/card-lines.js', anchored(anchored(CLSRC, '    if (!m || owed.has(m.id) || (want && !want.has(m.id))) continue;\n', '    if (!m || (want && !want.has(m.id))) continue;\n', 'the ask\'s owed skip removed'),
      ' || owedNow.has(card.id) || ', ' || ', 'the landing\'s owed skip removed'), 'owed-placed');
    OP2.wire(SW);
    const ow = live(), owTool = ow.mm.messages.find((m) => CL.keyPartOf(m.id) === 't:toolu_c1');
    owTool.permission = { requestId: 'p2', toolName: 'Bash', input: {}, resolved: false };
    const rop = await OP2.place(sessionOf(ow.mm));
    ok(rop.placed === 4 && owTool.srcLine === L(A3),
      `RED (the owed skips removed): the card whose answer a person still owes is placed (${rop.placed} placed, its line ${owTool.srcLine})`, rop);
    // (3) THE OWED SET TAKEN ONCE AFTER THE WAIT (B4): an ask opened while the fold worker walks is left whole; RED (the set taken before
    // the wait): it is placed
    const during = async (M) => {
      const d = live(), dTool = d.mm.messages.find((m) => CL.keyPartOf(m.id) === 't:toolu_c1');
      const was = CX.transcriptFoldsAsync;
      CX.transcriptFoldsAsync = async (fp2, backend, q2, sent) => { dTool.permission = { requestId: 'p3', toolName: 'Bash', input: {}, resolved: false }; return was(fp2, backend, q2, sent); };
      try { return { r: await M.place(sessionOf(d.mm)), line: dTool.srcLine }; } finally { CX.transcriptFoldsAsync = was; }
    };
    const dReal = await during(CL), dRed = await during(mutant('  const owedNow = owedIds(mm);', '  const owedNow = owed;', 'the owed set taken before the wait', 'owed-before'));
    ok(dReal.r.placed === 3 && !Number.isFinite(dReal.line) && dRed.r.placed === 4 && dRed.line === L(A3),
      `an ask opened while the walk runs is left whole (${dReal.r.placed} placed, the card's line ${dReal.line}); RED (the owed set taken before the wait): it is placed (${dRed.r.placed})`, { dReal, dRed });
  }

  console.log('§3 THE PAGE (src/lib/chat-view.js _onLinesOp / _rekeyCard)');
  {
    const CVS = read('src/lib/chat-view.js');
    const methodFrom = (head, next) => {
      const a = CVS.indexOf(head), b = a < 0 ? -1 : CVS.indexOf(next, a);
      if (a < 0 || b < 0) return null;
      const src = CVS.slice(a, b).trim().replace(/^(_\w+)\(/, 'function $1(');
      try { return new Function(`return (${src});`)(); } catch { return null; }
    };
    // the page's census and its walk (主开发 r10970 B1): REKEY_PAGE and pageMapSet as the module writes them, the walk with them free
    const PAGE = (() => { const a = CVS.indexOf('function pageMapSet('), b = CVS.indexOf('class ChatView {'); try { return new Function(`${CVS.slice(a, b)}\nreturn { pageMapSet, REKEY_PAGE };`)(); } catch { return null; } })();
    const methodWith = (head, next, free) => {
      const a = CVS.indexOf(head), b = a < 0 ? -1 : CVS.indexOf(next, a);
      if (a < 0 || b < 0 || !free) return null;
      const src = CVS.slice(a, b).trim().replace(/^(_\w+)\(/, 'function $1(');
      try { return new Function('REKEY_PAGE', 'pageMapSet', `return (${src});`)(free.REKEY_PAGE, free.pageMapSet); } catch { return null; }
    };
    const onLines = methodFrom('  _onLinesOp(op) {', '  /** the re-key of one card (主开发 r10970 B1)'), rekey = methodWith('  _rekeyCard(from, to, rows = REKEY_PAGE) {', '  _onMoveMessage(op) {', PAGE);
    const elOf = (id) => ({ dataset: { msgId: id } });
    const v = { _messages: [{ id: 'P:h:1' }, { id: 'P:m:msg_c1' }], _elements: new Map([['P:h:1', elOf('P:h:1')], ['P:m:msg_c1', elOf('P:m:msg_c1')]]), _renderedMsgIds: new Set(['P:h:1', 'P:m:msg_c1']),
      _liveHeadIds: new Set(['P:h:1']), _pendingAsks: [{ msgId: 'P:h:1' }], _onLinesOp: onLines, _rekeyCard: rekey };
    if (onLines && rekey) v._onLinesOp({ op: 'lines', lines: { 'P:u:U': 6, 'P:m:msg_c1': 7, 'P:gone': 9 }, rekeys: [{ from: 'P:h:1', to: 'P:u:U' }] });
    const e = v._elements.get('P:u:U');
    ok(!!onLines && !!rekey && v._messages[0].id === 'P:u:U' && v._messages[0].srcLine === 6 && v._messages[1].srcLine === 7 && !!e && e.dataset.msgId === 'P:u:U' && e.dataset.line === '6'
       && !v._elements.has('P:h:1') && v._renderedMsgIds.has('P:u:U') && !v._renderedMsgIds.has('P:h:1') && v._liveHeadIds.has('P:u:U') && v._pendingAsks[0].msgId === 'P:u:U'
       && v._elements.get('P:m:msg_c1').dataset.line === '7',
      'the page: the re-key moves the card through every map of the view (the elements, the rendered ids, the live heads, the asks) and its element\'s id; the lines land on the cards it holds (an id it does not hold: nothing)');
    ok(/      \} else if \(op\.op === 'lines'\) \{\n        this\._onLinesOp\(op\);\n      \}/.test(CVS), 'the page\'s op dispatch hands the `lines` op to its handler');
  }

  console.log('§4 LAW 4, THE CARD KINDS');
  {
    const MS = read('src/message-manager.js');
    // every method of the claude normalizer that mints a card through `this._create(`: classed by its KEY (the record it came from
    // decides: kindOf), or HUB-ONLY (no record ever: the wrapper's own records, a peer's card)
    const ROWS = { _processAssistant: 'key', _processUser: 'key', _processSystem: 'key', _processResult: 'key', _processAttachment: 'key', _processCodeChange: 'key',
      _processRewindCut: 'key', _noteUnknownRecord: 'key', _noteDrift: 'key', _autoAllowLine: 'key', _safetyStopCard: 'key',
      _processQueuedInput: 'hub', _processQueueOpResult: 'hub', _processQueueSettle: 'hub', injectPeerCard: 'hub' };
    const sites = {};
    let fn = null;
    for (const line of MS.split('\n')) {
      const h = /^ {2}(?:async )?(?:static )?([_a-zA-Z][_a-zA-Z0-9]*)\(.*\) \{/.exec(line);
      if (h) fn = h[1];
      const n = line.split('this._create(').length - 1;
      if (n && fn) sites[fn] = (sites[fn] || 0) + n;
    }
    const unrowed = Object.keys(sites).filter((f) => !(f in ROWS)), gone = Object.keys(ROWS).filter((f) => !(f in sites));
    const total = Object.values(sites).reduce((a, b) => a + b, 0);
    const toolSite = /this\.messageIndex\.set\(msgId, msg\);/.test(MS) && MS.includes('`${this.sessionId}:t:${');
    const kinds = { hubIds: [`${PREFIX}:gm:g1:1`, `${PREFIX}:bp:b1`, `${PREFIX}:af:x1`, `${PREFIX}:bs:s:p`, `${PREFIX}:s12`, `${PREFIX}:s12.1`, `${PREFIX}:h:abc:12`].map((id) => CL.kindOf({ id })),
      fileIds: [`${PREFIX}:m:msg_1`, `${PREFIX}:m:msg_1.2`, `${PREFIX}:u:${U1}`, `${PREFIX}:t:toolu_1`].map((id) => CL.kindOf({ id })), stamped: CL.kindOf({ id: `${PREFIX}:h:abc:12`, uuid: U1 }), ph: CL.kindOf({ id: `${PREFIX}:h:abc:12`, uuid: PH }) };
    ok(!unrowed.length && !gone.length && toolSite && kinds.hubIds.every((k) => k === 'hub') && kinds.fileIds.every((k) => k === 'file') && kinds.stamped === 'file' && kinds.ph === 'hub',
      `every minting site is a row (${Object.keys(sites).length} methods, ${total} sites, the tool card's own), each card's kind read from its key: the hub's own makers (gm, bp, af, bs), a peer's s<seq> and an unstamped h: are hub-only; m:, u:, t: and a typed prompt stamped with its record's uuid are file-backed`,
      { sites, unrowed, gone, kinds });
    const less = { ...ROWS }; delete less._processSystem;
    const redUnrowed = Object.keys(sites).filter((f) => !(f in less));
    ok(redUnrowed.length === 1 && redUnrowed[0] === '_processSystem', `RED (a row taken out): the census names the minting method with no row (${redUnrowed.join(', ')})`);
  }

  console.log('§5 THE WIRING');
  {
    const PS = read('src/server/stdout/claude-stream-json.js'), SB = read('src/server/session-brain.js');
    ok(PS.includes("          if (msg.type === 'result') { try { noteTurnEnd?.(session, msg); } catch { } }\n          if (msg.type === 'result') { try { require('../card-lines.js').turnEnded(session); } catch { } }")
       && SB.includes("    if (msg.type === 'result') { try { require('./card-lines.js').turnEnded(session); } catch { } }"),
      'the turn\'s end places the turn\'s cards from both feeds — the parse\'s `result` (beside the turn\'s end) and its device-feed twin (claudeSideEffects) — fire-and-forget, never awaited by the stream');
    // 主开发 r10970 B4: THE CALL, BEHAVED — the device feed's `result` (session-brain claudeSideEffects) calls the placing once for its
    // session; RED (no call at the turn's end): the same feed with the line removed calls nothing (the parse's twin: the pin above)
    const SBM = require(path.join(REPO, 'src/server/session-brain.js'));
    const NOCALL = MUT.load('src/server/session-brain.js', anchored(SB, "    if (msg.type === 'result') { try { require('./card-lines.js').turnEnded(session); } catch { } }", '    { }', 'no call at the turn\'s end'), 'no-turn-end');
    const realTE = CL.turnEnded, calls = [];
    CL.turnEnded = (sess) => { calls.push(sess); };
    let got = -1, red = -1;
    try {
      const te = { sockName: 'w-te' };
      SBM.create({ engine: {} }).claudeSideEffects(te, 'w-te', { type: 'result', subtype: 'success', is_error: false });
      got = calls.filter((x) => x === te).length;
      const te2 = { sockName: 'w-te2' };
      NOCALL.create({ engine: {} }).claudeSideEffects(te2, 'w-te2', { type: 'result', subtype: 'success', is_error: false });
      red = calls.filter((x) => x === te2).length;
    } finally { CL.turnEnded = realTE; }
    ok(got === 1 && red === 0, `a turn's end on the device feed asks the placing once for its conversation (${got}); RED (no call at the turn's end): none (${red})`, { got, red });
  }

  console.log('§6 AT NEED (src/server/card-lines.js placeNamed — not mounted)');
  {
    // the named cards placed by their keys read back (the same placing as the turn's end) and answered {lines: {<asked id>: {id, line}}}
    // — the id after a re-key; no session: nothing, said
    const mm = createMessageManager('claude', PREFIX, { threadId: SID });
    mm.processLive({ type: 'user', message: { role: 'user', content: 'find the lantern' }, msgId: 'w-c6', timestamp: ts(10), _fromWebui: true });
    mm.processLive({ type: 'frame_stamp', msg_id: 'w-c6', cli_uuid: U1 });
    const typed = mm.messages[mm.messages.length - 1], asked = typed.id;
    const session = { _normalizer: mm, backend: 'claude', backendSessionId: SID, cwd: CWD, _residentStart: { ino: st.ino, dev: st.dev, byte: byteOf(STAMP_LINE) } };
    const got = await CL.placeNamed(session, [asked]), none = await CL.placeNamed(null, [asked]);
    ok(!!got && J(got.lines) === J({ [asked]: { id: `${PREFIX}:u:${U1}`, line: L(U1) } }) && none && none.said === 'no-session' && J(none.lines) === '{}',
      `at need: the card's own line read back and its re-keyed id answered (${J(got && got.lines)}); no session: nothing, said (${none && none.said})`, { got, none });
    // 主开发 r10970 B2: NOT MOUNTED — no route of the hub's sessions router names it, and no route file calls it (a GET that re-keys and
    // broadcasts is a door open to a plain read; mounted by step four as a write: same-origin, one in flight a conversation, its walks bound)
    const R = require(path.join(REPO, 'src/routes/sessions.js'));
    R.setup({ activeSessions: new Map(), webuiPids: new Set(), refreshWebuiPids: () => { }, createSessionMessages: (sh) => new SS.SessionMessages(sh, undefined, {}), BUFFERS_DIR: path.join(ROOT, 'buffers'), PERMISSION_MODES: [], hosts: null, serverSetting: () => undefined });
    const paths = R.router.stack.filter((x) => x.route).map((x) => x.route.path);
    const callers = fs.readdirSync(path.join(REPO, 'src/routes')).filter((f) => f.endsWith('.js') && /placeNamed/.test(read(`src/routes/${f}`)));
    ok(paths.length > 5 && !paths.some((x) => /card-lines/.test(String(x))) && callers.length === 0 && !read('server.js').includes('placeNamed'),
      `the at-need placing is mounted nowhere: the sessions router's ${paths.length} routes name no card-lines door, no route file and not server.js call it (${J(callers)}) — the at road's one call into card-lines is its PURE asHeld (section 8)`, { callers });
  }

  console.log('§7 THE RE-KEY\'s CENSUS (主开发 r10970 B1: an id moves, so every holder is counted)');
  {
    const WORDS = new Set(['moved', 'stable', 'cannot', 'not-moved']);
    const H = CL.REKEY_HOLDERS, mmRows = new Set(H.filter((r) => r.at === 'mm').map((r) => r.name)), sessRows = new Set(H.filter((r) => r.at === 'session').map((r) => r.name));
    // (a) THE LIST IS CLOSED: every field the converter keeps — each `this.<name> =` of its two files, each `mm.<name> =` its makers write
    // (normalizers.js, history-pass.js, session-store.js) — is a row; every row has a word of the four and its why. RED: the list without
    // one row names it
    const fieldsOf = (text, re) => { const out = new Set(); for (const m of text.matchAll(re)) out.add(m[1]); return out; };
    const CONV = new Set([...fieldsOf(read('src/message-manager.js') + read('src/message-window.js'), /this\.([A-Za-z_][A-Za-z0-9_]*) (?:=|\|\|=|\?\?=) /g),
      ...fieldsOf(read('src/normalizers.js') + read('src/history-pass.js') + read('src/session-store.js'), /\b(?:mm|_normalizer)\.([A-Za-z_][A-Za-z0-9_]*) (?:=|\|\|=|\?\?=) /g)]);
    const missing = (rows) => [...CONV].filter((n) => !rows.has(n));
    const lessOne = new Set([...mmRows].filter((n) => n !== '_webuiCopies'));
    ok(CONV.size > 60 && missing(mmRows).length === 0 && H.every((r) => WORDS.has(r.word) && typeof r.why === 'string' && r.why.length > 3) && J(missing(lessOne)) === J(['_webuiCopies']),
      `every field the converter keeps (${CONV.size}) is a row of the re-key's census, each with its word and its why${missing(mmRows).length ? ` — NOT ON IT: ${J(missing(mmRows))}` : ''}; RED (the list without a row): it names ${J(missing(lessOne))}`, { missing: missing(mmRows) });
    // (b) AFTER THE RE-KEY NOTHING HOLDS THE OLD ID: every field holding the typed prompt's id before it is a row, and after it none of
    // the conversation's fields nor the session's holds it. RED (a list whose row does not move its holder): the holder keeps the old id
    const holdersOf = (root, id, skip = []) => {
      const out = new Set(), seen = new Set();
      const walk = (x, top, d) => {
        if (x === id || (typeof x === 'string' && x.length > id.length && x.includes(id))) { out.add(top); return; }   // r11151 T5: an id inside a text (a ring's frames) is held too
        if (!x || typeof x !== 'object' || seen.has(x) || d > 5) return;
        seen.add(x);
        if (x instanceof Map) { for (const [k, v] of x) { if (k === id) out.add(top); walk(v, top, d + 1); } return; }
        if (x instanceof Set) { for (const v of x) walk(v, top, d + 1); return; }
        for (const k of Object.keys(x)) walk(x[k], top, d + 1);
      };
      for (const k of Object.keys(root)) if (!skip.includes(k)) walk(root[k], k, 0);
      return [...out].sort();
    };
    const scene = () => {
      const mm = createMessageManager('claude', PREFIX, { threadId: SID });
      mm.processLive({ type: 'user', message: { role: 'user', content: 'find the lantern' }, msgId: 'w-c7', timestamp: ts(10), _fromWebui: true });
      mm.processLive({ type: 'frame_stamp', msg_id: 'w-c7', cli_uuid: U1 });
      const typed = mm.messages[mm.messages.length - 1], from = typed.id;
      mm.noteRewindPressed({ id: 'r7', lastId: from });
      const session = { _normalizer: mm, _searchIx: { epoch: 0, mm, from: 1, sent: new Set([from]), walked: new Set([from]) } };
      return { mm, typed, from, to: `${PREFIX}:u:${U1}`, session };
    };
    const A = scene();
    const before = holdersOf(A.mm, A.from), beforeS = holdersOf(A.session, A.from, ['_normalizer']);
    const moved = CL.rekeyCard(A.mm, A.from, A.to, A.session);
    const after = holdersOf(A.mm, A.from), afterS = holdersOf(A.session, A.from, ['_normalizer']);
    const B = scene();
    CL.rekeyCard(B.mm, B.from, B.to, B.session, H.filter((r) => r.name !== '_rewindPressed'));
    const kept = holdersOf(B.mm, B.from);
    ok(moved && before.includes('_rewindPressed') && before.includes('messageIndex') && before.every((n) => mmRows.has(n)) && beforeS.every((n) => sessRows.has(n)) && beforeS.includes('_searchIx')
       && J(after) === '[]' && J(afterS) === '[]' && A.typed.id === A.to && A.mm.messageIndex.get(A.to) === A.typed && J(kept) === J(['_rewindPressed']),
      `the typed prompt's id held by ${J(before)} and the session's ${J(beforeS)} — every one a row; after the re-key by nothing (${J(after)} ${J(afterS)}); RED (a list that does not move the rewind's bound): ${J(kept)} keeps it`, { before, beforeS, after, afterS, kept });
    // (c) A WRAPPER COPY STILL UNCLAIMED WHEN ITS CARD IS RE-KEYED IS CLAIMED AFTER IT (the copy's card id moves). RED (the list without
    // the copies' row): the claim finds no card and the person's message never lands
    const U9 = 'c1a00000-0000-4000-8000-000000000999';
    const copyScene = (rows) => {
      const mm = createMessageManager('claude', PREFIX, { threadId: SID });
      mm.processLive({ type: 'user', message: { role: 'user', content: 'and the key' }, msgId: 'w-c8', cliUuid: U9, webui_copy: true, _fromWebui: true, timestamp: ts(20) });
      const card = mm.messages.find((m) => m.role === 'user'), afloatBefore = mm._afloat.includes(card);
      CL.rekeyCard(mm, card.id, `${PREFIX}:u:${U9}`, null, rows);
      mm.processLive({ type: 'user', uuid: U9, message: { role: 'user', content: 'and the key' }, timestamp: ts(21) });
      return { afloatBefore, afloat: mm._afloat.includes(card), copies: mm._webuiCopies.size, users: mm.messages.filter((m) => m.role === 'user').length, id: card.id };
    };
    const cOk = copyScene(H), cRed = copyScene(H.filter((r) => r.name !== '_webuiCopies'));
    ok(cOk.afloatBefore && !cOk.afloat && cOk.copies === 0 && cOk.users === 1 && cOk.id === `${PREFIX}:u:${U9}` && cRed.afloat,
      `a wrapper copy unclaimed at its card's re-key is claimed after it — the message lands (afloat ${cOk.afloat}), one card; RED (the copies' row left out): it never lands (afloat ${cRed.afloat})`, { cOk, cRed });
    // (d) THE SWITCH: a row is NOT MOVED (the search index's kept rows; an id on its way to a hub door), so the re-key waits behind
    // history.rangeCards — off (unset, as by default): a typed message keeps its id and learns no line, the turn's other cards are placed
    const notMoved = H.filter((r) => r.word === 'not-moved').map((r) => r.name);
    CL.wire({ serverSetting: () => undefined });
    const offGo = CL.rekeyOn();
    const off = scene();
    const ro = await CL.place({ ...off.session, backend: 'claude', backendSessionId: SID, cwd: CWD, _residentStart: { ino: st.ino, dev: st.dev, byte: byteOf(STAMP_LINE) } });
    CL.wire({ serverSetting: (k) => (k === 'history.rangeCards' ? true : undefined) });
    const onGo = CL.rekeyOn();
    ok(notMoved.length >= 1 && offGo === false && onGo === true && CL.rekeyOn([]) === true && off.typed.id === off.from && !Number.isFinite(off.typed.srcLine) && ro.rekeyed === 0,
      `a census row not moved (${J(notMoved)}): the re-key waits behind history.rangeCards — off: the typed message keeps its id and no line (${ro.said || ro.placed}); on: it runs; a census with no such row: it runs`, { ro });
    // 主开发 r11038 T1 — THE DEFAULT's SECOND HALF: a live turn with the switch OFF — the turn's other cards are placed (the scene's three:
    // the thinking, the text, the tool call), the typed message keeps its hash id and no line, and the op carries no re-key. RED (a
    // placing that stops when the switch is off): nothing placed
    const liveTurn = () => {
      const mm = createMessageManager('claude', PREFIX, { threadId: SID });
      const ops = [];
      mm.onOp((op) => ops.push(op));
      mm.processLive({ type: 'user', message: { role: 'user', content: 'find the lantern' }, msgId: 'w-c9', timestamp: ts(10), _fromWebui: true });
      mm.processLive({ type: 'frame_stamp', msg_id: 'w-c9', cli_uuid: U1 });
      mm.processLive({ type: 'assistant', uuid: PH, message: { id: 'msg_c1', role: 'assistant', content: [{ type: 'thinking', thinking: 'where is the lantern kept' }] } });
      mm.processLive({ type: 'assistant', uuid: PH, message: { id: 'msg_c1', role: 'assistant', content: [{ type: 'text', text: 'Looking in the shed.' }] } });
      mm.processLive({ type: 'assistant', uuid: PH, message: { id: 'msg_c1', role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_c1', name: 'Bash', input: { command: 'ls shed' } }] } });
      mm.processLive({ type: 'user', uuid: PH, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_c1', content: 'lantern' }] } });
      const typed = mm.messages.find((m) => m.role === 'user' && !(m.content || []).some((b) => b && b.type === 'tool_result'));
      return { mm, ops, typed, from: typed && typed.id, session: { _normalizer: mm, backend: 'claude', backendSessionId: SID, cwd: CWD, _residentStart: { ino: st.ino, dev: st.dev, byte: byteOf(STAMP_LINE) } } };
    };
    const OFF = { serverSetting: () => undefined };
    CL.wire(OFF);
    const t1 = liveTurn(), t1n = t1.ops.length, r1 = await CL.place(t1.session), op1 = t1.ops.slice(t1n).filter((o) => o.op === 'lines');
    const STOPS = MUT.load('src/server/card-lines.js', anchored(read('src/server/card-lines.js'), '    if (a && a.rekey && !rekeyGo) continue;', '    if (!rekeyGo) continue;', 'a placing that stops when the switch is off'), 'stops-off');
    STOPS.wire(OFF);
    const t2 = liveTurn(), r2 = await STOPS.place(t2.session);
    CL.wire({ serverSetting: (k) => (k === 'history.rangeCards' ? true : undefined) });
    ok(r1.placed === 3 && r1.rekeyed === 0 && t1.typed.id === t1.from && String(t1.from).includes(':h:') && !Number.isFinite(t1.typed.srcLine) && op1.length === 1
       && Object.keys(op1[0].lines).length === 3 && !('rekeys' in op1[0]) && !(t1.from in op1[0].lines) && r2.placed === 0,
      `the switch off, a live turn: its other cards placed (${r1.placed}: ${J(op1[0] && Object.values(op1[0].lines))}), the typed message keeps its hash id and no line, the op carries no re-key; RED (a placing that stops when the switch is off): ${r2.placed} placed`, { r1, r2 });
    // (e) THE PAGE's LIST IS CLOSED: every Map and Set the view makes (chat-view.js, chat-view-seek.js) is a row of REKEY_PAGE, each with a
    // word and its why. RED: the list without one row names it
    const CVS = read('src/lib/chat-view.js');
    const PG = (() => { const a = CVS.indexOf('function pageMapSet('), b = CVS.indexOf('class ChatView {'); try { return new Function(`${CVS.slice(a, b)}\nreturn { pageMapSet, REKEY_PAGE };`)(); } catch { return null; } })();
    const pageRows = new Set(((PG && PG.REKEY_PAGE) || []).map((r) => r[0]));
    const MADE = fieldsOf(CVS + read('src/lib/chat-view-seek.js'), /this\.([A-Za-z_][A-Za-z0-9_]*) (?:=|\|\|=|\?\?=) new (?:Map|Set|WeakMap|WeakSet)\b/g);
    const pMissing = (rows) => [...MADE].filter((n) => !rows.has(n));
    const pLess = new Set([...pageRows].filter((n) => n !== '_renderedMsgIds'));
    ok(!!PG && MADE.size > 15 && pMissing(pageRows).length === 0 && PG.REKEY_PAGE.every((r) => ['moved', 'stable', 'cannot'].includes(r[1]) && typeof r[2] === 'string' && r[2].length > 3)
       && pageRows.has('_search') && pageRows.has('_chatMinimap') && J(pMissing(pLess)) === J(['_renderedMsgIds']),
      `every Map and Set the page's view makes (${MADE.size}) is a row of its census (the search bar's kept hits and the minimap's marks rows too)${pMissing(pageRows).length ? ` — NOT ON IT: ${J(pMissing(pageRows))}` : ''}; RED (the list without a row): it names ${J(pMissing(pLess))}`, { missing: pMissing(pageRows) });
    // (f) A SEARCH HIT KEPT BEFORE A RE-KEY LANDS ON ITS CARD AFTER IT; (g) a view holding the card under BOTH ids re-reads itself
    const walkOf = (rows, SRC = CVS) => {
      const a = SRC.indexOf('  _rekeyCard(from, to, rows = REKEY_PAGE) {'), b = SRC.indexOf('  _onMoveMessage(op) {', a);
      try { return new Function('REKEY_PAGE', 'pageMapSet', `return (${SRC.slice(a, b).trim().replace(/^_rekeyCard\(/, 'function _rekeyCard(')});`)(rows, PG.pageMapSet); } catch { return null; }
    };
    const viewOf = (rows, ids) => ({ _messages: ids.map((id) => ({ id })), _elements: new Map(), _renderedMsgIds: new Set(ids), _search: { _serverSearchResults: [{ id: 'P:h:1', line: 6 }] },
      stale: [], _reorderStale(why) { this.stale.push(why); }, _rekeyCard: walkOf(rows) });
    const v1 = viewOf(PG ? PG.REKEY_PAGE : [], ['P:h:1']), v2 = viewOf(PG ? PG.REKEY_PAGE.filter((r) => r[0] !== '_search') : [], ['P:h:1']), v3 = viewOf(PG ? PG.REKEY_PAGE : [], ['P:h:1', 'P:u:U']);
    for (const v of [v1, v2, v3]) v._rekeyCard?.('P:h:1', 'P:u:U');
    const hit = v1._search._serverSearchResults[0];
    ok(!!v1._rekeyCard && hit.id === 'P:u:U' && v1._messages.some((m) => m.id === hit.id) && v2._search._serverSearchResults[0].id === 'P:h:1' && !v2._messages.some((m) => m.id === 'P:h:1')
       && J(v3.stale) === J(['rekey-twin']) && J(v1.stale) === '[]',
      `a search hit kept before the re-key names its card after it (${hit.id}); RED (the list without the search bar's row): the hit names an id no card holds; a view holding both ids re-reads itself (${J(v3.stale)})`, { v3: v3.stale });
    // 主开发 r11038 S2 / r11151 T5 — THE SESSION's HOLDERS, DERIVED NOT TYPED. (a) The session's fields come from the code: the registry
    // (src/session-schema.js SESSION_FIELDS) and every «session.<name> =» (also ||= and ??=) the tree writes; each is a row at «session» or
    // stands in the typed «holds no card id» list (card-lines.js SESSION_NO_CARD) with its why — a NEW field with neither is red by name
    // (RED: the list without one of its names names it). (b) A scene the real writers fill: the normalizer's ops through the hub's real
    // broadcast ring, the search index's real live cursor, the device feed's consumers — every field found holding the typed message's id
    // is a ROW, never a «holds no card id» name (RED: the list without the cursor's row names it)
    {
      const walkJs = (dir, out = []) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const f = path.join(dir, e.name); if (e.isDirectory()) { if (e.name !== 'node_modules') walkJs(f, out); } else if (e.name.endsWith('.js')) out.push(f); } return out; };
      const written = new Set();
      for (const f of [...walkJs(path.join(REPO, 'src')), path.join(REPO, 'server.js')]) for (const m of fs.readFileSync(f, 'utf8').matchAll(/\bsession\.([A-Za-z_][A-Za-z0-9_]*) (?:=|\|\|=|\?\?=) /g)) written.add(m[1]);
      const registry = Object.keys(require(path.join(REPO, 'src/session-schema.js')).SESSION_FIELDS || {});
      // r11211 W4: THE SCHEMA SUITE's OWN ANY-RECEIVER SCAN (scripts/lib/session-writes.mjs) with the three forms more — a bracket write,
      // Object.assign, a spread; the receivers those forms meet that are no session, each with its why (an entry that meets nothing is red)
      const EXTRA = [
        // 主开发 r11372 (3): EACH ENTRY HOLDS ONLY IN THE FILE IT WAS ADDED FOR — a session bound under one of these names elsewhere is
        // a session (its write counted, never hidden)
        { recv: 'api', files: ['src/server/feedback-store.js', 'src/server/feedback-forward.js'], why: 'a store\'s answer object (its _hold), not a session' },
        { recv: 'e', files: ['src/server/conversation-deliver.js'], why: 'an Error being thrown (_judgeThrew), not a session' },
        { recv: 'byAccount', files: ['src/usage-routes.js'], why: 'the usage pool\'s per-account map (its __global_codex__ key), not a session' },
        { recv: 'setOf', files: ['src/usage-routes.js'], why: 'the usage pool\'s per-account set map (its __global_codex__ key), not a session' },
      ];
      const scan = sessionWrites(REPO, hubFiles(REPO), { forms: 'all', extra: EXTRA });
      const deadExtra = EXTRA.filter((n) => !scan.others.has(n.recv)).map((n) => n.recv);
      const FIELDS = new Set([...registry, ...written, ...scan.writes.keys()]);
      const NO = CL.SESSION_NO_CARD || [], noNames = new Set(NO.map((r) => r[0]));
      const unclassed = (no) => [...FIELDS].filter((n) => !sessRows.has(n) && !no.has(n)).sort();
      const pick = NO.length ? NO[Math.floor(NO.length / 2)][0] : null, lessOneNo = new Set([...noNames].filter((n) => n !== pick));
      ok(registry.length > 200 && written.size > 150 && scan.writes.size > 40 && J(deadExtra) === '[]' && J(unclassed(noNames)) === '[]' && NO.every((r) => typeof r[1] === 'string' && r[1].length > 3) && [...noNames].every((n) => !sessRows.has(n))
         && !!pick && FIELDS.has(pick) && J(unclassed(lessOneNo)) === J([pick]),
        `every session field the code makes (${registry.length} in the registry, ${written.size} written by the tree as session.<name>, ${scan.writes.size} by the schema suite's any-receiver scan with a bracket write, Object.assign and a spread: ${FIELDS.size}) is a row (${sessRows.size}) or a «holds no card id» name with its why (${noNames.size})${unclassed(noNames).length ? ` — NEITHER: ${J(unclassed(noNames))}` : ''}; RED (the typed list without one name): it is named`, { unclassed: unclassed(noNames) });
      // r11372 (3)'s leg: a session bound under a one-letter allowlisted name in ANOTHER file (a planted tree) is a session — its write
      // counted; RED (the entry unscoped): it hides among the non-session receivers
      const plant = fs.mkdtempSync(path.join(ROOT, 'sw-plant-'));
      fs.mkdirSync(path.join(plant, 'src'), { recursive: true });
      fs.writeFileSync(path.join(plant, 'src/elsewhere.js'), 'function f(e) { e._plantedField = 1; }\n');
      const scoped = sessionWrites(plant, ['src/elsewhere.js'], { forms: 'all', extra: EXTRA });
      const unscoped = sessionWrites(plant, ['src/elsewhere.js'], { forms: 'all', extra: EXTRA.map(({ files, ...n }) => n) });
      ok(scoped.writes.has('_plantedField') && !scoped.others.has('e') && !unscoped.writes.has('_plantedField') && unscoped.others.has('e'),
        `each non-session receiver of the derivation holds only in the file it was added for: «e._plantedField =» in another file is a session field; RED (the entry unscoped): it hides`, { scoped: [...scoped.writes.keys()], unscoped: [...unscoped.others.keys()] });
      const S2 = scene(), sb = require(path.join(REPO, 'src/server/session-brain.js')).create({ engine: {} });
      const sess = { _normalizer: S2.mm, sockName: 'w-s2', backend: 'claude', backendSessionId: SID, clients: new Map(), _normEpoch: 1 };
      const { broadcastToSession } = require(path.join(REPO, 'src/server/session-broadcast.js')).createSessionBroadcast({ log: { warn() { } } });
      for (const m of S2.mm.messages) broadcastToSession(sess, PREFIX, { type: 'msg', sessionId: PREFIX, op: 'create', message: m });   // the hub's own road for every create
      for (const rec of [{ type: 'user', uuid: U1, message: { role: 'user', content: 'find the lantern' } },
        { type: 'assistant', uuid: A2, message: { id: 'msg_c1', role: 'assistant', content: [{ type: 'text', text: 'Looking in the shed.' }] } },
        { type: 'result', subtype: 'success', is_error: false }]) { try { sb.claudeSideEffects(sess, 'w-s2', rec); } catch { } }
      const SI = require(path.join(REPO, 'src/server/search-index.js'));
      const ixd = path.join(ROOT, 'ix-data'), ixh = path.join(ROOT, 'ix-home');
      fs.mkdirSync(ixd, { recursive: true }); fs.mkdirSync(ixh, { recursive: true });
      const ix = SI.create({ dataDir: ixd, homeDir: ixh, log: { log() { }, warn() { }, error() { } }, exitHook: false, bootDelayMs: 1e9, liveDebounceMs: 0 });
      let indexed = false;
      try {
        ix.noteLive(sess);
        const t0 = Date.now();
        while (Date.now() - t0 < 3000 && !(sess._searchIx && sess._searchIx.walked.has(S2.from))) await new Promise((r) => setTimeout(r, 5));
        indexed = !!(sess._searchIx && sess._searchIx.walked.has(S2.from));
      } finally { await ix.close({ final: true }); }
      const found = holdersOf(sess, S2.from, ['_normalizer']);
      const notRows = (rows) => found.filter((n) => !rows.has(n));
      const lessCursor = new Set([...sessRows].filter((n) => n !== '_searchIx'));
      // the broadcast ring keeps its frames inside its own closure (src/op-seq.js createOpRing): no walk of the session sees them — it is a
      // row by name («stable»: by seq, the lines op after the create), read here through its own answer
      const ringHolds = (() => { try { const r = sess._opRing; const v = r && typeof r.since === 'function' ? r.since(0) : null; return JSON.stringify(v || '').includes(S2.from); } catch { return null; } })();
      ok(indexed && found.includes('_searchIx') && sessRows.has('_opRing') && ringHolds === true && J(notRows(sessRows)) === '[]' && found.every((n) => !noNames.has(n)) && J(notRows(lessCursor)) === J(['_searchIx']),
        `a session the real writers filled (the ring, the search index's cursor, the device feed's consumers): the typed message's id held by ${J(found)} (the ring, in its closure: ${ringHolds}) — every one a row, none a «holds no card id» name; RED (the list without the cursor's row): it names ${J(notRows(lessCursor))}`, { found });
    }
    // 主开发 r11038 S3 / r11151 T6 — A READ-ONLY VIEW holding one card under BOTH ids drops the old card IN PLACE with the REAL helper
    // (_dropFromWindow): the window holds one card fewer (its end and its count follow), and every OTHER holder of the old id moves to the
    // new one (a kept search hit, the pointer's aim). RED (the read-only branch ends at the drop): the hit and the aim keep the old id
    const dropSrc = (() => { const a = CVS.indexOf('  _dropFromWindow(id, i) {'), b = CVS.indexOf('  /** Draw ONE card', a); try { return new Function(`return (${CVS.slice(a, b).trim().replace(/^_dropFromWindow\(/, 'function _dropFromWindow(')});`)(); } catch { return null; } })();
    const roOf = (SRC) => {
      const el = (id) => ({ dataset: { msgId: id }, removed: false, remove() { this.removed = true; } });
      return { _messages: [{ id: 'P:a' }, { id: 'P:h:1' }, { id: 'P:u:U' }], _elements: new Map([['P:a', el('P:a')], ['P:h:1', el('P:h:1')], ['P:u:U', el('P:u:U')]]), _renderedMsgIds: new Set(['P:a', 'P:h:1', 'P:u:U']),
        _windowStart: 7, _windowEnd: 10, _total: 10, _teleported: false, _readOnly: true, _aimKey: 'm:P:h:1|the words', _search: { _serverSearchResults: [{ id: 'P:h:1', line: 6 }] },
        stale: [], _reorderStale(why) { this.stale.push(why); }, _dropFromWindow: dropSrc, _rekeyCard: walkOf(PG ? PG.REKEY_PAGE : [], SRC) };
    };
    const rov = roOf(CVS);
    const oldEl = rov._elements.get('P:h:1');
    rov._rekeyCard?.('P:h:1', 'P:u:U');
    const RO_RED = CVS.replace("      this._dropFromWindow(from, i);\n    }", "      this._dropFromWindow(from, i);\n      return;\n    }");
    const roRed = roOf(RO_RED);
    roRed._rekeyCard?.('P:h:1', 'P:u:U');
    ok(!!dropSrc && RO_RED !== CVS && J(rov._messages.map((m) => m.id)) === J(['P:a', 'P:u:U']) && oldEl.removed && !rov._elements.has('P:h:1') && !rov._renderedMsgIds.has('P:h:1')
       && rov._windowEnd === 10 && rov._total === 10 && rov._windowStart === 7 && rov._search._serverSearchResults[0].id === 'P:u:U' && rov._aimKey === 'm:P:u:U|the words' && J(rov.stale) === '[]'
       && roRed._search._serverSearchResults[0].id === 'P:h:1' && roRed._aimKey === 'm:P:h:1|the words',
      `a read-only view holding both ids: the old card dropped in place by the real helper (${J(rov._messages.map((m) => m.id))}), the window ${rov._windowStart}..${rov._windowEnd} of ${rov._total} (kept: a slab read counted both, r11211 W5), the kept hit and the aim move (${rov._search._serverSearchResults[0].id}); RED (the branch ends at the drop): they keep ${roRed._search._serverSearchResults[0].id}`, { rov: rov._messages, roRed: roRed._search });
    // 主开发 r11211 W5 — WHICH ROAD A READ-ONLY VIEW's TWIN TAKES: none today. A view-only window attaches under its own id (viewIdFor:
    // never the live conversation's, so no live op of it — the `lines` op among them — reaches the view), and the tail hold that replays a
    // held create (the only road to a twin) opens only on a send, which a read-only view never makes
    {
      const AM = read('src/lib/agent-meta.js');
      const viewId = (() => { try { const m = AM.match(/export function viewIdFor\([^)]*\)\s*\{([^}]*)\}/); return m ? m[1] : ''; } catch { return ''; } })();
      const sendOnly = (CVS.match(/jumpToBottom\(\{[^}]*send: true/g) || []).length;
      ok(/`view-\$\{/.test(viewId) && sendOnly >= 1 && /const hold = this\._tailHold \|\| \(this\._tailHold = \{ ops: \[\] \}\);/.test(CVS) && /if \(this\._readOnly\)/.test(CVS),
        `no road gives a read-only view a twin today: a view-only window's id is its own (viewIdFor: ${viewId.trim().slice(0, 60)}), the tail hold opens on a send (${sendOnly} send road(s)), and a read-only view sends nothing — its drop in place keeps the count a slab read made`);
    }
    // 主开发 r11038 S4 — THE COUNT ROW: a re-keyed record's key is counted, so a later mint of that key in this conversation draws «.1» — a
    // second card, never the re-keyed card's id. RED (the count row left out): the same id minted twice
    const countScene = (rows) => {
      const c = scene();
      CL.rekeyCard(c.mm, c.from, c.to, c.session, rows);
      c.mm._currentRk = `u:${U1}`;
      const again = c.mm._nextId();
      c.mm._currentRk = null;
      return { counted: c.mm._rkCounts.get(`u:${U1}`), again, to: c.to };
    };
    const cnt = countScene(H), cntRed = countScene(H.filter((r) => r.name !== '_rkCounts'));
    ok(cnt.counted === 2 && cnt.again === `${cnt.to}.1` && cntRed.again === cntRed.to,
      `the re-keyed key counted: a later mint of it draws ${cnt.again} (never ${cnt.to}); RED (the count row left out): it mints ${cntRed.again} — two cards, one id`, { cnt, cntRed });
    // 主开发 r11038 S5 — THE SWITCH READ AGAIN AFTER THE WAIT: turned off while the walk runs, the typed message keeps its hash id and no line
    // (the turn's other cards placed). RED (the switch read before the wait only): it is re-keyed
    const offDuring = async (M) => {
      const t = liveTurn(), was = CX.transcriptFoldsAsync;
      M.wire({ serverSetting: (k) => (k === 'history.rangeCards' ? true : undefined) });
      CX.transcriptFoldsAsync = async (...args) => { M.wire({ serverSetting: () => undefined }); return was(...args); };
      try { const r = await M.place(t.session); return { r, id: t.typed.id, from: t.from, line: t.typed.srcLine }; } finally { CX.transcriptFoldsAsync = was; M.wire({ serverSetting: (k) => (k === 'history.rangeCards' ? true : undefined) }); }
    };
    const s5 = await offDuring(CL);
    const ONCE = MUT.load('src/server/card-lines.js', anchored(read('src/server/card-lines.js'), '  const rekeyStill = !asks.some((a) => a.rekey) || rekeyMay(session);', '  const rekeyStill = true;', 'the switch read before the wait only'), 'switch-once');
    const s5red = await offDuring(ONCE);
    ok(s5.r.placed === 3 && s5.r.rekeyed === 0 && s5.id === s5.from && !Number.isFinite(s5.line) && s5red.r.rekeyed === 1 && s5red.id !== s5red.from,
      `the switch turned off during the walk: the typed message keeps its id and no line, the other ${s5.r.placed} placed; RED (read before the wait only): it is re-keyed (${s5red.r.rekeyed})`, { s5, s5red });
  }

  console.log('§8 THE OLDER PAGE (E7 step four unit B: src/server/old-page.js; card-lines rekeyMay and asHeld; the page\'s two names)');
  {
    // 主开发 r11220 / r11222. A page whose attach did not say «history-at» is an older bundle: it reads no `lines` op. While one holds the
    // conversation the re-key WAITS (the typed message keeps its hash id and no line, the turn's other cards are placed); the wait ends
    // when the last one leaves. The page WITH the word reads older pages by range — E4's cards, a typed message under its record's key —
    // and the at road names such a card by the id the conversation HOLDS (asHeld); a page knows a typed message by either name (cardNames).
    const OP = require(path.join(REPO, 'src/server/old-page.js'));
    const HAT = require(path.join(REPO, 'src/history-at.js'));
    const HC = await import(pathToFileURL(path.join(REPO, 'src/lib/history-causes.js')).href);
    const realConvert = CX.transcriptConvertAsync;
    CX.transcriptConvertAsync = async (fp2, backend, q) => CX.transcriptConvert(fp2, backend, q);   // the converter as the pool's worker runs it
    const { createTranscriptService } = require(path.join(REPO, 'src/transcript-service.js'));
    const svc = createTranscriptService({ activeSessions: new Map(), createSessionMessages: (sh) => new SS.SessionMessages(sh, undefined, {}), hosts: null });
    const ON = { serverSetting: (k) => (k === 'history.rangeCards' ? true : undefined) };
    try {
      const P8 = 'c1a00000-0000-4000-8000-0000000c0008', SID8 = 'c1a00000-0000-4000-8000-0000000a0008';
      const V1 = 'c1a00000-0000-4000-8000-000000000801', V2 = 'c1a00000-0000-4000-8000-000000000802', VA1 = 'c1a00000-0000-4000-8000-000000000811', VA2 = 'c1a00000-0000-4000-8000-000000000812';
      const OLDER8 = Array.from({ length: 4 }, (_, i) => ({ type: 'user', uuid: `c1a00000-0000-4000-8000-0000000008${(20 + i).toString().padStart(2, '0')}`, timestamp: ts(20 + i), message: { role: 'user', content: `older eight ${i}` } }));
      const FILE8 = [...OLDER8,
        { type: 'user', uuid: V1, timestamp: ts(30), message: { role: 'user', content: 'light the lamp' } },
        { type: 'assistant', uuid: VA1, timestamp: ts(31), message: { id: 'msg_d1', role: 'assistant', content: [{ type: 'text', text: 'The lamp is lit.' }] } },
        { type: 'user', uuid: V2, timestamp: ts(32), message: { role: 'user', content: 'and the stove' } },
        { type: 'assistant', uuid: VA2, timestamp: ts(33), message: { id: 'msg_d2', role: 'assistant', content: [{ type: 'text', text: 'The stove is warm.' }] } },
      ];
      const fp8 = SS.knownPathOf(SID8, CWD);
      fs.writeFileSync(fp8, FILE8.map((r) => JSON.stringify(r)).join('\n') + '\n');
      const st8 = fs.statSync(fp8), byte8 = (k) => FILE8.slice(0, k).reduce((n, r) => n + Buffer.byteLength(JSON.stringify(r)) + 1, 0);
      const L8 = (u) => FILE8.findIndex((r) => r.uuid === u);
      const WORD = ['op-seq', 'history-on-show', 'history-let-go', 'history-at'], NOWORD = ['op-seq', 'history-on-show', 'history-let-go'];
      // the hub's side of one conversation: its normalizer fed the live stream, its clients — a page with the word, and an older page
      const hub8 = ({ old = true } = {}) => {
        const mm = createMessageManager('claude', P8, { threadId: SID8 });
        const ops = [];
        mm.onOp((op) => ops.push(op));
        const NEW = { page: 'with the word' }, OLD = { page: 'older' };
        const clients = new Map([[NEW, { cols: 120, rows: 30, caps: WORD }]]);
        if (old) clients.set(OLD, { cols: 120, rows: 30, caps: NOWORD });
        const session = { _normalizer: mm, backend: 'claude', backendSessionId: SID8, cwd: CWD, clients, _residentStart: { ino: st8.ino, dev: st8.dev, byte: byte8(OLDER8.length) } };
        return { mm, ops, session, NEW, OLD };
      };
      const turn = (mm, n) => {
        const [words, uuid, mid, text] = n === 1 ? ['light the lamp', V1, 'msg_d1', 'The lamp is lit.'] : ['and the stove', V2, 'msg_d2', 'The stove is warm.'];
        mm.processLive({ type: 'user', message: { role: 'user', content: words }, msgId: `w-d${n}`, timestamp: ts(28 + 2 * n), _fromWebui: true });
        mm.processLive({ type: 'frame_stamp', msg_id: `w-d${n}`, cli_uuid: uuid });
        mm.processLive({ type: 'assistant', uuid: PH, message: { id: mid, role: 'assistant', content: [{ type: 'text', text }] } });
        return mm.messages.find((m) => m.role === 'user' && m.uuid === uuid);
      };
      const CLSRC8 = read('src/server/card-lines.js');
      const WAIT_LINE = "  try { return !require('./old-page.js').holds(session); } catch { return false; }";
      const mut8 = (from, to, why, tag) => { const M = MUT.load('src/server/card-lines.js', anchored(CLSRC8, from, to, why), tag); M.wire(ON); return M; };
      CL.wire(ON);

      // (a) THE WAIT: an older page holds the conversation — the typed message keeps its hash id and no line, the turn's other card is
      // placed, the op carries no re-key. RED (the wait left out): it is re-keyed, and the older page — which reads no `lines` op — holds the
      // message under its hash id while its next read by index brings it under its record's: the message TWICE there
      const waitScene = async (M) => {
        const h = hub8();
        const t1 = turn(h.mm, 1), from = t1.id;
        const sent = h.mm.messages.map((m) => m.id);   // what the older page was sent (its creates); it reads no `lines` op
        const r = await M.place(h.session);
        const byIndex = new Set([...sent, ...h.mm.messages.map((m) => m.id)]);   // its next read by index, merged by id
        return { r, from, id: t1.id, line: t1.srcLine, ops: h.ops.filter((o) => o.op === 'lines'), twice: [...byIndex].filter((id) => id === from || id === `${P8}:u:${V1}`).length };
      };
      const wa = await waitScene(CL), waRed = await waitScene(mut8(WAIT_LINE, '  return true;', 'the wait left out', 'no-wait'));
      ok(wa.r.rekeyed === 0 && wa.r.placed === 1 && wa.id === wa.from && String(wa.from).includes(':h:') && !Number.isFinite(wa.line) && wa.ops.length === 1 && !('rekeys' in wa.ops[0]) && wa.twice === 1
         && waRed.r.rekeyed === 1 && waRed.id === `${P8}:u:${V1}` && waRed.twice === 2,
        `an older page holds the conversation: the typed message keeps its hash id and no line, the reply's card is placed (${wa.r.placed}), the op carries no re-key — the older page sees it once; RED (the wait left out): re-keyed (${waRed.r.rekeyed}), the older page holds it under both ids (${waRed.twice})`, { wa, waRed });
      // …READ AGAIN AFTER THE WALK (S5's place): an older page that attaches while the walk runs stops the re-key too. RED (read before only)
      const comeDuring = async (M) => {
        const h = hub8({ old: false }), t1 = turn(h.mm, 1), from = t1.id, was = CX.transcriptFoldsAsync;
        CX.transcriptFoldsAsync = async (...args) => { h.session.clients.set(h.OLD, { cols: 120, rows: 30, caps: NOWORD }); return was(...args); };
        try { const r = await M.place(h.session); return { r, kept: t1.id === from }; } finally { CX.transcriptFoldsAsync = was; }
      };
      const cd = await comeDuring(CL), cdRed = await comeDuring(mut8('  const rekeyStill = !asks.some((a) => a.rekey) || rekeyMay(session);', '  const rekeyStill = true;', 'the wait read before the walk only', 'before-only'));
      ok(cd.kept && cd.r.rekeyed === 0 && cd.r.placed === 1 && !cdRed.kept && cdRed.r.rekeyed === 1,
        `an older page that attaches while the walk runs: the typed message keeps its id (${cd.r.placed} other placed); RED (the wait read before the walk only): re-keyed`, { cd, cdRed });

      // (b) THE WAIT ENDS: the older page leaves (its detach, its close, its reload — its entry goes from the clients map); the next turn's
      // end re-keys that turn's typed message. The one that waited keeps its hash id and no line — THE ROAD of a typed message sent while the
      // switch was off and placed after it was turned on (kb-api THE LIMITS, B5: the next turn's walk starts past the highest line a card
      // holds) until its at-need placing or a rebuild — drawn ONCE meanwhile on every page (d). RED (a wait for ANY page): the second waits too
      const endScene = async (M) => {
        const h = hub8(), t1 = turn(h.mm, 1), f1 = t1.id;
        await M.place(h.session);
        h.session.clients.delete(h.OLD);
        const t2 = turn(h.mm, 2), f2 = t2.id;
        const r = await M.place(h.session);
        return { r, t1: { kept: t1.id === f1, line: t1.srcLine }, t2: { from: f2, id: t2.id, line: t2.srcLine }, last: h.ops.filter((o) => o.op === 'lines').pop() };
      };
      const en = await endScene(CL), enRed = await endScene(mut8(WAIT_LINE, '  return !(session && session.clients && session.clients.size);', 'a wait for any page', 'any-page'));
      ok(en.r.rekeyed === 1 && en.t2.id === `${P8}:u:${V2}` && en.t2.line === L8(V2) && en.last && J(en.last.rekeys) === J([{ from: en.t2.from, to: `${P8}:u:${V2}` }])
         && en.t1.kept && !Number.isFinite(en.t1.line) && enRed.r.rekeyed === 0 && enRed.t2.id === enRed.t2.from,
        `the older page gone, the next turn's end re-keys its typed message (${String(en.t2.from).slice(-10)} → u:…${V2.slice(-4)}, line ${en.t2.line}); the one that waited keeps its hash id and no line (B5's road); RED (a wait for any page): the second waits too (${enRed.r.rekeyed} re-keyed)`, { en, enRed });

      // THE PAGE, as src/lib/chat-view-seek.js draws an older page: what it holds by BOTH names (its window's cards, the older cards drawn
      // above it), then the hub's answer through slabCardsToDraw; its re-key is the real _rekeyCard over the real REKEY_PAGE
      const CVS8 = read('src/lib/chat-view.js'), SEEK8 = read('src/lib/chat-view-seek.js');
      const PAGE8 = (() => { const a = CVS8.indexOf('function pageMapSet('), b = CVS8.indexOf('class ChatView {'); try { return new Function(`${CVS8.slice(a, b)}\nreturn { pageMapSet, REKEY_PAGE };`)(); } catch { return null; } })();
      const rekeyFn = (rows) => { const a = CVS8.indexOf('  _rekeyCard(from, to, rows = REKEY_PAGE) {'), b = CVS8.indexOf('  _onMoveMessage(op) {', a); const src = CVS8.slice(a, b).trim().replace(/^(_\w+)\(/, 'function $1('); return new Function('REKEY_PAGE', 'pageMapSet', `return (${src});`)(rows, PAGE8.pageMapSet); };
      const pageOf = (cards, rows = PAGE8 && PAGE8.REKEY_PAGE) => {
        const gap = [];
        const v = { _messages: cards.map((c) => ({ id: c.id, uuid: c.uuid || null })), _elements: new Map(), _renderedMsgIds: new Set(cards.map((c) => c.id)), _readOnly: false, gap,
          _messageList: { querySelectorAll: (sel) => (sel === '.chat-gap-msg[data-gap-id]' ? gap.filter((g) => g.dataset.gapId) : []) }, _reorderStale() { this.restale = (this.restale || 0) + 1; } };
        v._rekeyCard = rekeyFn(rows);
        return v;
      };
      const drawInto = (v, msgs, H = HC) => {
        const held = new Set(v._messages.flatMap((m) => H.cardNames(m)));
        for (const g of v.gap) for (const n of H.cardNames({ id: g.dataset.gapId, uuid: g._gapUuid })) held.add(n);
        for (const m of H.slabCardsToDraw(msgs, held)) v.gap.push({ dataset: { gapId: m.id, cardId: m.id }, _gapUuid: m.uuid || null });
      };
      const onPage = (v) => [...v._messages.map((m) => m.id), ...v.gap.map((g) => g.dataset.gapId)];
      const gap8 = CX.jsonlGapInfo(fp8, null, { always: true });
      const olderOf = async (anchor) => (await svc.olderAt({ backend: 'claude', sessionId: SID8, cwd: CWD }, fp8, gap8, { before: anchor, prefix: P8, count: 2000 })).messages || [];
      const SEEN = (ids, u, h) => ids.filter((id) => id === h || id === `${P8}:u:${u}`).length;

      // (c) TWO PAGES ON ONE CONVERSATION (r11220): the older page holds it through two turns — both typed messages keep their hash ids.
      // The OLDER page reads by index: every card once, under the ids the conversation holds. The page WITH THE WORD holds a window that
      // begins at the second turn and reads its first older page by range, anchored at that window's first card with a record's uuid: the
      // range brings both typed messages under their records' keys, the at road names them by the held ids (the route's call: asHeld) —
      // the second is dropped (held), the first is drawn under the id the conversation holds. RED (the answer as drawn): the first is drawn
      // under an id no card of the conversation holds (a search hit and every op name the held one: a jump to it lands nowhere)
      const C = hub8(), c1 = turn(C.mm, 1);
      await CL.place(C.session);
      const c2 = turn(C.mm, 2);
      await CL.place(C.session);
      const hubIds = C.mm.messages.map((m) => m.id);
      const oldSeen = new Set([...hubIds, ...C.mm.messages.map((m) => m.id)]);   // its creates, then its next read by index, merged by id
      const win = C.mm.messages.slice(C.mm.messages.indexOf(c2));
      const anchor = HAT.anchorOf(win);
      const reply = await olderOf(anchor);
      const pg = pageOf(win), pgRed = pageOf(win);
      drawInto(pg, CL.asHeld(C.mm, reply));
      drawInto(pgRed, reply);
      const seen = onPage(pg), seenRed = onPage(pgRed);
      const RT = read('src/routes/sessions.js');
      ok(OP.holds(C.session) && String(c1.id).includes(':h:') && String(c2.id).includes(':h:') && anchor === V2 && reply.some((m) => m.id === `${P8}:u:${V1}`) && reply.some((m) => m.id === `${P8}:u:${V2}`)
         && oldSeen.size === hubIds.length && SEEN([...oldSeen], V1, c1.id) === 1 && SEEN([...oldSeen], V2, c2.id) === 1
         && new Set(seen).size === seen.length && SEEN(seen, V1, c1.id) === 1 && SEEN(seen, V2, c2.id) === 1 && seen.includes(c1.id) && seen.includes(c2.id) && OLDER8.every((r) => seen.includes(`${P8}:u:${r.uuid}`))
         && seenRed.includes(`${P8}:u:${V1}`) && !seenRed.includes(c1.id) && !hubIds.includes(`${P8}:u:${V1}`)
         && RT.includes('older = { ...older, messages: require(\'../server/card-lines.js\').asHeld(live._normalizer, older.messages) };'),
        `two pages on one conversation, an older one holding it: by index the older page sees ${oldSeen.size} cards, each once, under the conversation's ids; by range the page with the word sees ${seen.length} (its window from the second turn, ${pg.gap.length} drawn above it), each once — the first typed message under the id the conversation holds (the route names it so: asHeld); RED (the answer as drawn): it is drawn as ${String(seenRed.find((id) => id.endsWith(V1)) || '').slice(-14)}, an id no card of the conversation holds`, { seen, seenRed });

      // (d) THE ORDER (r11222 (1)): a reply composed BEFORE a re-key and read AFTER that re-key's `lines` op, and the other way round — the
      // page knows a typed message by its hash id and by its record's (cardNames: the card carries its record's uuid from the stamp on, and
      // the reply keeps it on the card it names by the held id), so either order draws it once. The re-key here is the real placing at need
      // (placeNamed — the turn's end does not reach a card below a later placed one). RED (one name a card — the draw by id only): twice
      const HSRC = read('src/lib/history-causes.js');
      const ONENAME = await import(pathToFileURL(MUT.write('src/lib/history-causes.js', anchored(HSRC, '  return i > 0 && UUID_SHAPE.test(u) && !/-0{11,}1?$/.test(u) ? [id, `${id.slice(0, i)}:u:${u}`] : [id];', '  return [id];', 'one name a card'), 'one-name', { esm: true })).href);
      const orderScene = async (H) => {
        const h = hub8(), t1 = turn(h.mm, 1);
        await CL.place(h.session);
        turn(h.mm, 2);
        await CL.place(h.session);
        const hashId = t1.id, w = h.mm.messages.slice(h.mm.messages.indexOf(t1));
        const before = CL.asHeld(h.mm, await olderOf(V1));   // composed before the re-key: the held (hash) id
        const A = pageOf(w), B = pageOf(w);
        h.session.clients.delete(h.OLD);
        const n0 = h.ops.length;
        const r = await CL.placeNamed(h.session, [hashId]);
        const op = h.ops.slice(n0).find((o) => o.op === 'lines');
        const after = CL.asHeld(h.mm, await olderOf(V1));    // composed after it: the record's id
        for (const x of op ? op.rekeys || [] : []) A._rekeyCard(x.from, x.to);   // A took the op first, then reads the earlier reply
        drawInto(A, before, H);
        drawInto(B, after, H);                                                     // B reads the later reply first, then takes the op
        for (const x of op ? op.rekeys || [] : []) B._rekeyCard(x.from, x.to);
        return { r, hashId, rec: `${P8}:u:${V1}`, before: before.find((m) => m.uuid === V1), A: onPage(A), B: onPage(B) };
      };
      const od = await orderScene(HC), odRed = await orderScene(ONENAME);
      ok(od.r.lines && od.r.lines[od.hashId] && od.r.lines[od.hashId].id === od.rec && od.before && od.before.id === od.hashId && od.before.uuid === V1
         && SEEN(od.A, V1, od.hashId) === 1 && od.A.includes(od.rec) && SEEN(od.B, V1, od.hashId) === 1 && od.B.includes(od.rec)
         && SEEN(odRed.A, V1, odRed.hashId) === 2 && SEEN(odRed.B, V1, odRed.hashId) === 2
         && SEEK8.includes('const held = new Set((this._messages || []).flatMap((m) => cardNames(m)));') && SEEK8.includes('for (const n of cardNames({ id: g.dataset.gapId, uuid: g._gapUuid })) held.add(n);'),
        `the order: a reply composed before the re-key (it names the card ${String(od.hashId).slice(-12)}, its uuid with it) read after the op moved the page's card to ${String(od.rec).slice(-12)} — once; a reply composed after it read before the op — once; RED (one name a card): twice each (${SEEN(odRed.A, V1, odRed.hashId)}, ${SEEN(odRed.B, V1, odRed.hashId)})`, { od, odRed });

      // (e) AFTER THE WAIT (r11222 (3)): a card a page DREW above its window from a range reply under the held id moves with the resident's
      // when its re-key runs — every card once, under its record's id, on the page with the word (the older page gone: it reloaded). RED (the
      // drawn older cards' row left out of the page's census): the drawn card keeps an id no card holds after the re-key
      const afterScene = async (rows) => {
        const h = hub8(), t1 = turn(h.mm, 1);
        await CL.place(h.session);
        const t2 = turn(h.mm, 2);
        await CL.place(h.session);
        const w = h.mm.messages.slice(h.mm.messages.indexOf(t2));
        const v = pageOf(w, rows);
        drawInto(v, CL.asHeld(h.mm, await olderOf(HAT.anchorOf(w))));
        const drawnAs = v.gap.map((g) => g.dataset.gapId).find((id) => id === t1.id) || null;
        h.session.clients.delete(h.OLD);
        const n0 = h.ops.length;
        await CL.placeNamed(h.session, [t1.id, t2.id]);
        for (const o of h.ops.slice(n0)) if (o.op === 'lines') for (const x of o.rekeys || []) v._rekeyCard(x.from, x.to);
        drawInto(v, CL.asHeld(h.mm, await olderOf(HAT.anchorOf(v._messages))));   // a later older page, after the re-key
        const g1 = v.gap.find((g) => g._gapUuid === V1);
        return { drawnAs, hub: h.mm.messages.map((m) => m.id), seen: onPage(v), g1: g1 && { gap: g1.dataset.gapId, card: g1.dataset.cardId } };
      };
      const af = await afterScene(PAGE8.REKEY_PAGE), afRed = await afterScene(PAGE8.REKEY_PAGE.filter((r) => !String(r[0]).startsWith('the older cards the at road drew')));
      const rec1 = `${P8}:u:${V1}`, rec2 = `${P8}:u:${V2}`;
      ok(!!af.drawnAs && String(af.drawnAs).includes(':h:') && af.hub.includes(rec1) && af.hub.includes(rec2) && af.g1 && af.g1.gap === rec1 && af.g1.card === rec1
         && new Set(af.seen).size === af.seen.length && af.seen.includes(rec1) && af.seen.includes(rec2) && !af.seen.some((id) => String(id).includes(':h:'))
         && afRed.g1 && afRed.g1.gap === afRed.drawnAs && !afRed.hub.includes(afRed.g1.gap),
        `after the wait: the card drawn above the window under the held id (${String(af.drawnAs).slice(-12)}) moves with the resident's when its re-key runs — ${af.seen.length} cards, each once, every typed message under its record's id; RED (the drawn cards' row left out): it keeps ${String(afRed.g1 && afRed.g1.gap).slice(-12)}, an id no card holds`, { af, afRed });

      // (f) THE JOURNAL's LINE (ii): an older page's attach is said ONCE a conversation a run, by its id only, only where the road would be
      // open for a page with the word, bounded (past `max` one line says the rest are not named); a page with the word, the switch off, a
      // paired machine's, a harness without record uuids: nothing. And who counts as an older page: a page's socket whose attach did not say
      // the word (none at all counts: the safe side); a headless creator's sink is no page
      const lines8 = [], say = OP.sayer({ max: 2, log: (x) => lines8.push(x) });
      const open = { rangeCards: true, cardUuid: true, host: null };
      const said = [say({ sid: 'conv-1', caps: NOWORD, ...open }), say({ sid: 'conv-1', caps: NOWORD, ...open }), say({ sid: 'conv-2', caps: WORD, ...open }), say({ sid: 'conv-3', caps: NOWORD, ...open, rangeCards: undefined }),
        say({ sid: 'conv-4', caps: NOWORD, ...open, host: 'machine-b' }), say({ sid: 'conv-5', caps: null, ...open, cardUuid: false }), say({ sid: 'conv-6', caps: null, ...open }), say({ sid: 'conv-7', caps: NOWORD, ...open }), say({ sid: 'conv-8', caps: NOWORD, ...open })];
      const who = [OP.oldPage({}, { caps: NOWORD }), OP.oldPage({}, { caps: null }), OP.oldPage({}, {}), OP.oldPage({}, { caps: WORD }), OP.oldPage({ _headless: true }, { caps: null })];
      const WH = read('src/ws-handler.js');
      ok(J(said) === J([true, false, false, false, false, false, true, false, false]) && lines8.length === 3 && lines8[0].includes('conv-1') && lines8[1].includes('conv-6') && lines8[2].includes('more than 2') && !lines8[2].includes('conv-7')
         && J(who) === J([true, true, true, false, false]) && OP.SAID_MAX === 256
         && WH.includes("              oldPageSay(data, session, serverSetting);   // 主开发 r11220 (ii): an older page's attach, said once a conversation a run\n              const livePayload = { type: 'attached',"),
        `the journal: an older page's attach said once a conversation (${lines8.length} lines: two named, then «more than 2» once), never for a page with the word, the switch off, a paired machine's or a harness without record uuids; older = a page's socket without the word (none counts), never a headless sink; the hub says it at every attach's answer`, { said, lines8, who });
    } finally { CX.transcriptConvertAsync = realConvert; CL.wire(ON); }
  }

} finally { CX.transcriptFoldsAsync = realFolds; }

report();
