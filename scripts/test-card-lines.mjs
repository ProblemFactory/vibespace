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
//   §8 THE OLDER PAGE (E7 step four unit B, 主开发 r11220 / r11222; its follow r11411 / r11414): while a page without the «history-at» word
//      holds the conversation — attached, or attached once in its epoch (the mark) — the re-key waits (read again after the walk), past
//      its socket's close until the epoch moves; it returns by seq or past the ring with every card once; two pages on one conversation
//      each see every card once; the at road names a typed message by the id the conversation holds (asHeld) and the page knows it by
//      both names, whichever order the reply and the re-key come in (order B through the page's own edit handler); a card drawn above
//      the window moves with the re-key; the journal's line once, bounded, and the hub's own step; a viewer-only entry is no older page;
//      two folded sends both drawn; a search hit lands by both names; a page that slept past the ring keeps the hash id and no line
//      (r11614, the second follow) two folded sends never re-keyed, both drawn with the switch on; the landing tries the held id first;
//      an older page's first attach after a re-key; a mark across a replaced session object; a resize of a viewer-only entry (the safe side)
//   §10 A LONG TURN (主开发 r15264 (2), B-54e3): every card of a turn of 400 learns its line, in portions, one a turn of the loop, bounded a
//      turn's end, the newest first (r15294: the turn after a hub's start); a card missed above placed ones is reached, the second card of
//      one record too; one that never landed is asked three times, a typed one 32; the walk's start (PURE)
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
    // r10702 (b): a card whose answer a person still owes is left WHOLE — no line, no re-key — and placed at the first landing after it settles;
    // 主开发 r15902: but a CALL's card, whose id never moves, learns its line while its question waits
    const typedOf = (h) => h.mm.messages.find((m) => m.role === 'user' && !(m.content || []).some((b) => b && b.type === 'tool_result'));
    const w = live();
    const wtool = w.mm.messages.find((m) => CL.keyPartOf(m.id) === 't:toolu_c1'), wtyped = typedOf(w), wId = wtyped.id;
    wtool.permission = { requestId: 'p1', toolName: 'Bash', input: {}, resolved: false }; wtyped.permission = { resolved: false };
    const r1 = await CL.place(sessionOf(w.mm));
    const held = wtyped.srcLine, heldId = wtyped.id, callLine = wtool.srcLine, callId = wtool.id;
    wtyped.permission.resolved = 'allow';
    const r2 = await CL.place(sessionOf(w.mm));
    ok(!Number.isFinite(held) && heldId === wId && r1.placed === 3 && r1.rekeyed === 0 && callLine === L(A3) && callId === `${PREFIX}:t:toolu_c1` && r2.placed === 1 && r2.rekeyed === 1 && wtyped.srcLine === L(U1) && w.ops.filter((o) => o.op === 'lines').length === 2,
      `an owed typed message is left whole while the others are placed (${r1.placed}), the call whose question waits among them (line ${callLine}, its id as it was); once it settles, the next landing places it (line ${wtyped.srcLine}) — nothing lost, nothing placed twice`, { r1, r2 });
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
    // (2) the owed card placed: both owed skips removed — the typed message's card is placed, and its id moves, while a person still owes its answer
    const OP2 = MUT.load('src/server/card-lines.js', anchored(anchored(CLSRC, '    if (!m || (owed.has(m.id) && !isCall(m)) || (want && !want.has(m.id))) continue;\n', '    if (!m || (want && !want.has(m.id))) continue;\n', 'the ask\'s owed skip removed'),
      ' || (owedNow.has(card.id) && !isCall(card)) || ', ' || ', 'the landing\'s owed skip removed'), 'owed-placed');
    OP2.wire(SW);
    const ow = live(), owTyped = typedOf(ow), owId = owTyped.id;
    owTyped.permission = { resolved: false };
    const rop = await OP2.place(sessionOf(ow.mm));
    ok(rop.placed === 4 && owTyped.srcLine === L(U1) && owTyped.id !== owId,
      `RED (the owed skips removed): the card whose answer a person still owes is placed (${rop.placed} placed, its line ${owTyped.srcLine}) and its id moved`, rop);
    // (2b) 主开发 r15902 — RED: the call's exception removed: a call that waits for a person has no line, as before
    const cw = live(), cwTool = cw.mm.messages.find((m) => CL.keyPartOf(m.id) === 't:toolu_c1');
    cwTool.permission = { requestId: 'p2', toolName: 'Bash', input: {}, resolved: false };
    const rcw = await mutant("const isCall = (m) => keyPartOf(m && m.id).startsWith('t:');", 'const isCall = () => false;', 'the call\'s exception removed', 'call-whole').place(sessionOf(cw.mm));
    ok(rcw.placed === 3 && !Number.isFinite(cwTool.srcLine), `RED (the call's exception removed): the call whose question waits has no line (${rcw.placed} others placed)`, rcw);
    // (3) THE OWED SET TAKEN ONCE AFTER THE WAIT (B4): an answer that comes to be owed while the fold worker walks is left whole; RED (the set
    // taken before the wait): it is placed
    const during = async (M) => {
      const d = live(), dTyped = typedOf(d), id = dTyped.id;
      const was = CX.transcriptFoldsAsync;
      CX.transcriptFoldsAsync = async (fp2, backend, q2, sent) => { dTyped.permission = { resolved: false }; return was(fp2, backend, q2, sent); };
      try { return { r: await M.place(sessionOf(d.mm)), line: dTyped.srcLine, kept: dTyped.id === id }; } finally { CX.transcriptFoldsAsync = was; }
    };
    const dReal = await during(CL), dRed = await during(mutant('  const owedNow = owedIds(mm);', '  const owedNow = owed;', 'the owed set taken before the wait', 'owed-before'));
    ok(dReal.r.placed === 3 && !Number.isFinite(dReal.line) && dReal.kept && dRed.r.placed === 4 && dRed.line === L(U1) && !dRed.kept,
      `a card that comes to be owed while the walk runs is left whole (${dReal.r.placed} placed, its line ${dReal.line}); RED (the owed set taken before the wait): it is placed (${dRed.r.placed})`, { dReal, dRed });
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
      _processQueuedInput: 'hub', _processQueueOpResult: 'hub', _processQueueSettle: 'hub', _processJumpNotice: 'hub', injectPeerCard: 'hub' };   // _processJumpNotice: B-60a0 U3 — the chat wrapper's own jump_notice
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
    const dotted = [{ id: `${PREFIX}:t:toolu_7.5`, toolCallId: 'toolu_7.5' }, { id: `${PREFIX}:t:toolu_7` }].map((m) => CL.askOf(m));
    ok(J(dotted) === J([{ k: 't', v: 'toolu_7.5' }, { k: 't', v: 'toolu_7' }]), 'a call is asked for by its agent\'s own id, also where that ends in a point and a number (the id without it names another call, or none)', dotted);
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
    // 主开发 r11411 R2: THE CENSUS NOT LOOSENED — no line of a route file names placeNamed or card-lines, but for the ONE exact line that takes the
    // module for its six helpers that change no card of the list (r15902, r16001, r16180), allowed by name (a comment line calls nothing), and that name
    // is used for those six alone; a route line that called the writing functions is caught, by either name (the controls: planted lines)
    const ASHELD_LINE = "    const HELD = require('../server/card-lines.js');";
    const heldUses = (text) => {   // «<times the bare name stands> <what is taken of it>», comment lines left out
      const hits = [...text.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n').matchAll(/\bHELD\b(?:\.(\w+))?/g)].map((x) => x[1] || '');
      return `${hits.filter((x) => !x).length} ${[...new Set(hits.filter(Boolean))].sort().join(' ')}`;
    };
    // 主开发 r11659 (E7 step four unit C): THE DOOR's two lines, allowed by name too — its POST path and its one call into card-lines (askAtNeed)
    const DOOR_LINES = ["  router.post('/api/session-card-lines', async (req, res) => {", "    try { r = await require('../server/card-lines.js').askAtNeed(live, b.ids); } catch { r = { lines: {}, said: 'not-read' }; }"];
    const namesCL = (text) => text.split('\n').filter((l) => /placeNamed|card-lines/.test(l) && l !== ASHELD_LINE && !DOOR_LINES.includes(l) && !/^\s*(\/\/|\*|\/\*)/.test(l));   // a comment line calls nothing
    const callers = fs.readdirSync(path.join(REPO, 'src/routes')).filter((f) => f.endsWith('.js') && namesCL(read(`src/routes/${f}`)).length);
    const RTL = read('src/routes/sessions.js').split('\n'), allowedOnce = RTL.filter((l) => l === ASHELD_LINE).length, doorOnce = DOOR_LINES.map((d) => RTL.filter((l) => l === d).length);
    const cardPaths = R.router.stack.filter((x) => x.route && /card-lines/.test(String(x.route.path))).map((x) => `${Object.keys(x.route.methods || {}).join(',')} ${x.route.path}`);
    const planted = namesCL(`${ASHELD_LINE}\n      const r = await require('../server/card-lines.js').place(live);`).length;
    const uses = heldUses(read('src/routes/sessions.js')), usesPlanted = heldUses(`${read('src/routes/sessions.js')}\n      await HELD.place(live);`);
    ok(uses === '1 asHeld dueLines findOwn hitsApart ownCards takenBack' && usesPlanted === '1 asHeld dueLines findOwn hitsApart ownCards place takenBack', `the module's name in that router stands once, for its six helpers that change no card of the list (${uses}); the control: a planted HELD.place is seen (${usesPlanted})`, { uses, usesPlanted });
    ok(paths.length > 5 && J(cardPaths) === J(['post /api/session-card-lines']) && callers.length === 0 && allowedOnce === 1 && J(doorOnce) === '[1,1]' && planted === 1 && !read('server.js').includes('placeNamed'),
      `the at-need placing is mounted ONCE, as a write: the sessions router's ${paths.length} routes name one card-lines door, ${J(cardPaths)} (E7 step four unit C, section 9); no other route line and not server.js call it (${J(callers)}); the lines allowed by name — the gap route's helpers (section 8) and the door's two — each stand once (${allowedOnce}, ${J(doorOnce)}); the control: a planted route line calling place is caught (${planted})`, { callers, cardPaths });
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
    // (h) A PRESS OF «Rewind to here» KEEPS ITS MESSAGE BY ID (row B-437e unit 3b): one still out (in the tab's storage too), one that ended in no yes, and
    // the newest card this page has shown. RED (the list without their rows): each goes on naming a card that is not there
    const heldIds = (rows) => {
      const v = Object.assign(viewOf(rows, ['P:h:1']), { _rewindBound: new Map([['vsr-1', { msgId: 'P:h:1' }], ['vsr-2', { msgId: 'P:h:2' }]]), _rewindLate: { msgId: 'P:h:1' }, _shownTo: 'P:h:1', kept: [], _keepRewind(id, b) { this.kept.push(`${id}:${b.msgId}`); } });
      v._rekeyCard?.('P:h:1', 'P:u:U'); return [v._rewindBound.get('vsr-1').msgId, v._rewindBound.get('vsr-2').msgId, v.kept.join('+'), v._rewindLate.msgId, v._shownTo].join();
    };
    const hw = heldIds(PG ? PG.REKEY_PAGE : []), hr = heldIds(PG ? PG.REKEY_PAGE.filter((r) => !['_rewindBound', '_rewindLate', '_shownTo'].includes(r[0])) : []);
    ok(hw === 'P:u:U,P:h:2,vsr-1:P:u:U,P:u:U,P:u:U' && hr === 'P:h:1,P:h:2,,P:h:1,P:h:1', `a rewind's press and the newest card shown move with their card, another press stays (${hw}); RED (the list without their rows): none does (${hr})`, { hw, hr });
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
      const VG = 'c1a00000-0000-4000-8000-0000000008f1';   // r11614 T1: ONE record the CLI folded two queued sends into
      const V1 = 'c1a00000-0000-4000-8000-000000000801', V2 = 'c1a00000-0000-4000-8000-000000000802', VA1 = 'c1a00000-0000-4000-8000-000000000811', VA2 = 'c1a00000-0000-4000-8000-000000000812';
      const OLDER8 = Array.from({ length: 4 }, (_, i) => ({ type: 'user', uuid: `c1a00000-0000-4000-8000-0000000008${(20 + i).toString().padStart(2, '0')}`, timestamp: ts(20 + i), message: { role: 'user', content: `older eight ${i}` } }));
      const FILE8 = [...OLDER8,
        { type: 'user', uuid: V1, timestamp: ts(30), message: { role: 'user', content: 'light the lamp' } },
        { type: 'assistant', uuid: VA1, timestamp: ts(31), message: { id: 'msg_d1', role: 'assistant', content: [{ type: 'text', text: 'The lamp is lit.' }] } },
        { type: 'user', uuid: V2, timestamp: ts(32), message: { role: 'user', content: 'and the stove' } },
        { type: 'assistant', uuid: VA2, timestamp: ts(33), message: { id: 'msg_d2', role: 'assistant', content: [{ type: 'text', text: 'The stove is warm.' }] } },
        { type: 'user', uuid: VG, timestamp: ts(35), message: { role: 'user', content: 'gather the logs\nand the traces' } },   // r11614 T1: the two folded sends' one record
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
        const session = { _normalizer: mm, backend: 'claude', backendSessionId: SID8, cwd: CWD, clients, _normEpoch: 1000, _residentStart: { ino: st8.ino, dev: st8.dev, byte: byte8(OLDER8.length) } };
        if (old) OP.mark(session, NOWORD, OLD);   // r11414: its attach marks the conversation with its epoch (src/ws-handler.js → old-page.js atAttach)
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

      // (b) THE WAIT OUTLIVES THE SOCKET, ONE EPOCH (主开发 r11411 M1 / r11414): the older page's socket closes (its entry goes from the
      // clients map — a sleeping laptop, a lost link, or its reload: the hub cannot tell which); its attach MARKED the conversation with its
      // epoch, so the next turn's typed message WAITS too. The epoch moves (a hub restart, a rebuild of the history): the wait ends — the
      // at-need placing re-keys the waited ones, their lines placed. RED (the mark left out — the wait for the attached only): both
      // are re-keyed while the older page is away; RED (a wait for ANY page): after the epoch moved the page with the word still holds both
      const MARKLESS = "  try { const P = require('./old-page.js'); for (const [w, c] of (session && session.clients) || []) if (P.oldPage(w, c)) return false; return true; } catch { return false; }";
      const endScene = async (M) => {
        const h = hub8(), t1 = turn(h.mm, 1), f1 = t1.id;
        await M.place(h.session);
        h.session.clients.delete(h.OLD);
        const t2 = turn(h.mm, 2), f2 = t2.id;
        const r2 = await M.place(h.session);
        const away = { t2: t2.id, marked: OP.marked(h.session) };
        h.session._normEpoch += 1;   // the epoch moves
        await M.placeNamed(h.session, [f1, f2]);
        return { r2, away, f1, f2, t1: { id: t1.id, line: t1.srcLine }, t2: { id: t2.id, line: t2.srcLine }, marked: OP.marked(h.session) };
      };
      const MKL = mut8(WAIT_LINE, MARKLESS, 'the mark left out (the wait for the attached only)', 'markless');
      const en = await endScene(CL), enRed = await endScene(MKL),
        enAny = await endScene(mut8(WAIT_LINE, '  return !(session && session.clients && session.clients.size);', 'a wait for any page', 'any-page'));
      ok(en.r2.rekeyed === 0 && en.away.t2 === en.f2 && en.away.marked && !en.marked && en.t1.id === `${P8}:u:${V1}` && en.t2.id === `${P8}:u:${V2}` && en.t1.line === L8(V1) && en.t2.line === L8(V2)
         && enRed.r2.rekeyed === 2 && enRed.away.t2 === `${P8}:u:${V2}` && enAny.t1.id === enAny.f1 && enAny.t2.id === enAny.f2,
        `the older page's socket closed: the next turn's typed message waits too (${en.r2.rekeyed} re-keyed — the mark stands at the epoch); the epoch moved: the at-need placing re-keys both (lines ${en.t1.line}, ${en.t2.line}); RED (the mark left out): re-keyed while the page is away (${enRed.r2.rekeyed}); RED (a wait for any page): both kept after the epoch moved`, { en, enRed, enAny });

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
        const held = new Map();
        for (const m of v._messages) H.holdNames(held, m);
        for (const g of v.gap) H.holdNames(held, { id: g.dataset.gapId, uuid: g._gapUuid });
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
      // (r11411 R5: the older page's half reads what it was SENT — its creates as they went out — then its next read by index, merged by
      // id; RED (the wait left out): the same page holds both typed messages under both ids)
      const sentOf = (h) => { const ids = []; h.mm.onOp((op) => { if (op.op === 'create' && op.message && op.message.id != null) ids.push(String(op.message.id)); }); return ids; };
      const twoTurns = async (M) => { const h = hub8(), sent = sentOf(h), a = turn(h.mm, 1); await M.place(h.session); const b = turn(h.mm, 2); await M.place(h.session); return { h, a, b, sent }; };
      const { h: C, a: c1, b: c2, sent: sent8 } = await twoTurns(CL);
      const hubIds = C.mm.messages.map((m) => m.id);
      const oldSeen = new Set([...sent8, ...hubIds]);   // its creates, then its next read by index, merged by id
      const tr = await twoTurns(mut8(WAIT_LINE, '  return true;', 'the wait left out', 'no-wait-c'));
      const trHash = tr.sent.filter((id) => id.includes(':h:')), oldSeenRed = [...new Set([...tr.sent, ...tr.h.mm.messages.map((m) => m.id)])];
      const win = C.mm.messages.slice(C.mm.messages.indexOf(c2));
      const anchor = HAT.anchorOf(win);
      const reply = await olderOf(anchor);
      const pg = pageOf(win), pgRed = pageOf(win);
      drawInto(pg, CL.asHeld(C.mm, reply));
      drawInto(pgRed, reply);
      const seen = onPage(pg), seenRed = onPage(pgRed);
      const RT = read('src/routes/sessions.js');
      ok(OP.holds(C.session) && String(c1.id).includes(':h:') && String(c2.id).includes(':h:') && anchor === V2 && reply.some((m) => m.id === `${P8}:u:${V1}`) && reply.some((m) => m.id === `${P8}:u:${V2}`)
         && sent8.filter((id) => id.includes(':h:')).length === 2 && SEEN([...oldSeen], V1, c1.id) === 1 && SEEN([...oldSeen], V2, c2.id) === 1
         && trHash.length === 2 && SEEN(oldSeenRed, V1, trHash[0]) === 2 && SEEN(oldSeenRed, V2, trHash[1]) === 2
         && new Set(seen).size === seen.length && SEEN(seen, V1, c1.id) === 1 && SEEN(seen, V2, c2.id) === 1 && seen.includes(c1.id) && seen.includes(c2.id) && OLDER8.every((r) => seen.includes(`${P8}:u:${r.uuid}`))
         && seenRed.includes(`${P8}:u:${V1}`) && !seenRed.includes(c1.id) && !hubIds.includes(`${P8}:u:${V1}`)
         && RT.includes("const s = seamOf().by === 'live' ? activeSessions.get(req.query.sid) : null; return (s && s._normalizer) || null;") && RT.includes('const mm = listOf(); return mm ? HELD.asHeld(mm, cards, { from: listFrom(), ring: ringOf() }) : cards;') && RT.includes('...(back.cards ? { ...withOwn(asHeld(back.cards), older),'),
        `two pages on one conversation, an older one holding it: by index the older page sees ${oldSeen.size} cards, each once, under the conversation's ids; by range the page with the word sees ${seen.length} (its window from the second turn, ${pg.gap.length} drawn above it), each once — the first typed message under the id the conversation holds (the route names it so: asHeld); RED (the wait left out): the older page holds each typed message under both ids; RED (the answer as drawn): it is drawn as ${String(seenRed.find((id) => id.endsWith(V1)) || '').slice(-14)}, an id no card of the conversation holds`, { seen, seenRed });

      // (d) THE ORDER (r11222 (1)): a reply composed BEFORE a re-key and read AFTER that re-key's `lines` op, and the other way round — the
      // page knows a typed message by its hash id and by its record's (cardNames: the card carries its record's uuid from the stamp on, and
      // the reply keeps it on the card it names by the held id), so either order draws it once. The re-key here is the real placing at need
      // (placeNamed: at a moment the leg chooses). RED (one name a card — the draw by id only): twice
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
        h.session.clients.delete(h.OLD); h.session._normEpoch += 1;   // the older page gone and the epoch moved: the wait ends (r11414)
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
         && SEEK8.includes('        for (const m of this._messages || []) holdNames(held, m);') && SEEK8.includes("        for (const g of this._messageList.querySelectorAll('.chat-gap-msg[data-gap-id]')) { holdNames(held, { id: g.dataset.gapId, uuid: g._gapUuid });"),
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
        h.session.clients.delete(h.OLD); h.session._normEpoch += 1;   // the older page gone and the epoch moved: the wait ends (r11414)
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

      // (f) THE JOURNAL's LINE (ii) AND THE MARK (r11414): an older page's attach is said ONCE a conversation a run, by its id only, only where
      // the road would be open for a page with the word, bounded (past `max` one line says the rest are not named); a page with the word, the
      // switch off, a paired machine's, a harness without record uuids: nothing. Who counts as an older page: a page's socket whose attach did
      // not say the word (none at all counts: the safe side); a headless creator's sink is no page, nor a viewer-only entry. r11411 R5: THE
      // HUB's OWN STEP DRIVEN — old-page.js atAttach over the attach's own frame, the session, the switch and the REAL harness registry
      // (src/harnesses: claude's cards carry their record's uuid, codex's do not): the conversation marked at its epoch and the line said;
      // a page with the word marks nothing; a headless sink nothing. The hub calls it at every attach's answer, the create marks too (pinned)
      const lines8 = [], say = OP.sayer({ max: 2, log: (x) => lines8.push(x) });
      const open = { rangeCards: true, cardUuid: true, host: null };
      const said = [say({ sid: 'conv-1', caps: NOWORD, ...open }), say({ sid: 'conv-1', caps: NOWORD, ...open }), say({ sid: 'conv-2', caps: WORD, ...open }), say({ sid: 'conv-3', caps: NOWORD, ...open, rangeCards: undefined }),
        say({ sid: 'conv-4', caps: NOWORD, ...open, host: 'machine-b' }), say({ sid: 'conv-5', caps: null, ...open, cardUuid: false }), say({ sid: 'conv-6', caps: null, ...open }), say({ sid: 'conv-7', caps: NOWORD, ...open }), say({ sid: 'conv-8', caps: NOWORD, ...open })];
      const who = [OP.oldPage({}, { caps: NOWORD }), OP.oldPage({}, { caps: null }), OP.oldPage({}, {}), OP.oldPage({}, { caps: WORD }), OP.oldPage({ _headless: true }, { caps: null }), OP.oldPage({}, { caps: null, viewer: true, viewerOnly: true })];
      const HR = require(path.join(REPO, 'src/harnesses'));
      const lines9 = [], say9 = OP.sayer({ log: (x) => lines9.push(x) });
      const sC = { backend: 'claude', host: null, _normEpoch: 77 }, sW = { backend: 'claude', host: null, _normEpoch: 77 }, sX = { backend: 'codex', host: null, _normEpoch: 77 }, sH = { backend: 'claude', host: null, _normEpoch: 77 };
      const at = [OP.atAttach({ ws: {}, data: { sessionId: 'conv-c', caps: NOWORD }, session: sC, rangeCards: true, harnessOf: HR.get, say: say9 }),
        OP.atAttach({ ws: {}, data: { sessionId: 'conv-w', caps: WORD }, session: sW, rangeCards: true, harnessOf: HR.get, say: say9 }),
        OP.atAttach({ ws: {}, data: { sessionId: 'conv-x', caps: NOWORD }, session: sX, rangeCards: true, harnessOf: HR.get, say: say9 }),
        OP.atAttach({ ws: { _headless: true }, data: { sessionId: 'conv-h' }, session: sH, rangeCards: true, harnessOf: HR.get, say: say9 })];
      const WH = read('src/ws-handler.js'), WC = read('src/ws-create.js');
      ok(J(said) === J([true, false, false, false, false, false, true, false, false]) && lines8.length === 3 && lines8[0].includes('conv-1') && lines8[1].includes('conv-6') && lines8[2].includes('more than 2') && !lines8[2].includes('conv-7')
         && J(who) === J([true, true, true, false, false, false]) && OP.SAID_MAX === 256
         && J(at) === J([{ marked: true, said: true }, { marked: false, said: false }, { marked: true, said: false }, { marked: false, said: false }])
         && OP.marked(sC) && sC._olderPageEpoch === 77 && !OP.marked(sW) && OP.marked(sX) && !OP.marked(sH) && lines9.length === 1 && lines9[0].includes('conv-c')
         && WH.includes("              try { require('./server/old-page.js').atAttach({ ws, data, session, rangeCards: serverSetting('history.rangeCards'), harnessOf }); } catch { }   // 主开发 r11220 (ii) / r11414: an older page's attach marks the conversation (its epoch) and is said once a conversation a run\n              const livePayload = { type: 'attached',")
         && WC.includes("            session._normEpoch = Date.now();\n            try { require('./server/old-page.js').mark(session, clientCaps(data), ws); } catch { }"),
        `the journal: an older page's attach said once a conversation (${lines8.length} lines: two named, then «more than 2» once), never for a page with the word, the switch off, a paired machine's or a harness without record uuids; older = a page's socket without the word (none counts), never a headless sink nor a viewer-only entry; the hub's own step (atAttach, the real harness registry): marked and said for claude, marked and not said for codex, nothing for a page with the word or a headless sink — called at every attach's answer, and the create marks`, { said, lines8, who, at, lines9 });

      // (g) THE RETURN (主开发 r11411 M1 / r11414): the older page's socket closes (a sleeping laptop, a lost link); a turn ends while it is
      // away, and an at-need placing asks for the first turn's typed message (another page's jump). It comes back BY SEQ (the ring's frames
      // since its last — the real ring and the real resume rung; it reads no `lines` op) or PAST THE RING (its catch-up from its window's
      // end). The mark holds every re-key through the absence: whichever way it returns, every card once, under the ids the hub holds. RED
      // (the mark left out — the wait for the attached only): re-keyed in the gap — by seq the second typed message, past the ring the first,
      // each held under both ids. Then the epoch moves: the wait ends, it returns BY EPOCH (its own handler rebuilds the window from the slab,
      // under the hub's ids) and its attach marks the new epoch
      const SB = require(path.join(REPO, 'src/server/session-broadcast.js'));
      const returnScene = async (M) => {
        const h = hub8(), sent = sentOf(h), bc = SB.createSessionBroadcast({ log: { warn() { } }, event: () => { } });
        h.mm.onOp((op) => bc.broadcastToSession(h.session, P8, { type: 'msg', sessionId: P8, ...op }));
        const t1 = turn(h.mm, 1);
        await M.place(h.session);
        const win = h.mm.messages.map((m) => String(m.id)), seq0 = SB.opRingOf(h.session).seq;   // what the older page holds when it leaves
        h.session.clients.delete(h.OLD);
        turn(h.mm, 2);
        await M.place(h.session);
        await M.placeNamed(h.session, [t1.id]);
        const hub = h.mm.messages.map((m) => String(m.id));
        const rung = SB.resumeFor(h.session, { sinceSeq: seq0, sinceEpoch: h.session._normEpoch });
        const bySeq = [...win];   // an older bundle applies the replay: a create adds its card, a `lines` op is not read
        for (const f of rung.held ? rung.replay : []) { const o = JSON.parse(f); if (o.op === 'create' && o.message && o.message.id != null && !bySeq.includes(String(o.message.id))) bySeq.push(String(o.message.id)); }
        const pastRing = [...win, ...hub.slice(win.length)];   // the catch-up: the cards past its window's end, as the hub holds them
        const merged = (ids) => [...new Set([...ids, ...hub])];   // its next read by index, merged by id
        return { held: rung.held, seq: merged(bySeq), past: merged(pastRing), hx: sent.filter((id) => id.includes(':h:')), h };
      };
      const rt = await returnScene(CL), rtRed = await returnScene(MKL);
      rt.h.session._normEpoch += 1;   // the epoch moves: the wait ends, the at-need placing re-keys
      await CL.placeNamed(rt.h.session, rt.hx);
      const byEpoch = SB.resumeFor(rt.h.session, { sinceSeq: SB.opRingOf(rt.h.session).seq, sinceEpoch: rt.h.session._normEpoch - 1 });
      const rebuilt = rt.h.mm.messages.map((m) => String(m.id));   // its own handler rebuilds the window from the slab: the hub's ids
      rt.h.session.clients.set(rt.h.OLD, { cols: 120, rows: 30, caps: NOWORD });
      const reAt = OP.atAttach({ ws: rt.h.OLD, data: { sessionId: P8, caps: NOWORD }, session: rt.h.session, rangeCards: true, harnessOf: null, say: () => false });
      const once = (r, ids) => r.hx.length === 2 && SEEN(ids, V1, r.hx[0]) === 1 && SEEN(ids, V2, r.hx[1]) === 1;
      ok(rt.held && once(rt, rt.seq) && once(rt, rt.past) && rtRed.held && SEEN(rtRed.seq, V2, rtRed.hx[1]) === 2 && SEEN(rtRed.past, V1, rtRed.hx[0]) === 2
         && byEpoch.held === false && byEpoch.why === 'epoch' && once(rt, rebuilt) && rebuilt.includes(`${P8}:u:${V1}`) && rebuilt.includes(`${P8}:u:${V2}`) && reAt.marked && OP.marked(rt.h.session),
        `the older page returns after a turn and an at-need placing in its absence: by seq (the ring's replay) and past the ring (the catch-up), every card once under the hub's ids; RED (the mark left out): by seq the second typed message twice, past the ring the first twice; the epoch moved: it returns by epoch (${byEpoch.why}), its window rebuilt under the record ids, and its attach marks the new epoch`, { rt: { seq: rt.seq, past: rt.past }, rtRed: { seq: rtRed.seq, past: rtRed.past }, rebuilt });

      // (h) THE PAGE's RULE READS NO SWITCH (r11411 R4 (b)): two queued sends the CLI folded into ONE record — the wrapper stamps both frames
      // with that record's uuid (the real normalizer; no placing, no re-key: as with history.rangeCards off). The window holds the second; the
      // index road's slab brings the first, and a range brings the record's own card: the first is DRAWN (a card is never lost by the rule),
      // the record's card is dropped (a second copy of one record); the rule reads no setting. RED (the record's id a hash card wears held as
      // a card — this unit's rule before its follow): the first send is lost
      const WORNASID = await import(pathToFileURL(MUT.write('src/lib/history-causes.js', anchored(HSRC, "  if (rec && held.get(rec) !== 'id') held.set(rec, 'worn');", "  if (rec) held.set(rec, 'id');", 'the worn name held as a card'), 'worn-as-id', { esm: true })).href);
      const VF = 'c1a00000-0000-4000-8000-0000000008f0';
      const mmF = createMessageManager('claude', P8, { threadId: SID8 });
      mmF.processLive({ type: 'user', message: { role: 'user', content: 'first of two' }, msgId: 'w-f1', timestamp: ts(40), _fromWebui: true });
      mmF.processLive({ type: 'user', message: { role: 'user', content: 'second of two' }, msgId: 'w-f2', timestamp: ts(41), _fromWebui: true });
      mmF.processLive({ type: 'frame_stamp', msg_id: 'w-f1', cli_uuid: VF });
      mmF.processLive({ type: 'frame_stamp', msg_id: 'w-f2', cli_uuid: VF });
      const [fA, fB] = mmF.messages.filter((m) => m.role === 'user');
      const foldDraw = (H) => { const v = pageOf([fB]); drawInto(v, [{ id: fA.id, uuid: fA.uuid, role: 'user' }, { id: `${P8}:u:${VF}`, uuid: VF, role: 'user' }], H); return onPage(v); };
      const fd = foldDraw(HC), fdRed = foldDraw(WORNASID);
      const SRC_DRAW = HSRC.slice(HSRC.indexOf('export function slabCardsToDraw('), HSRC.indexOf('export function holdNames('));
      ok(!!fA && !!fB && fA.uuid === VF && fB.uuid === VF && fA.id !== fB.id && fd.length === 2 && fd.includes(fA.id) && fd.includes(fB.id) && !fd.includes(`${P8}:u:${VF}`)
         && !fdRed.includes(fA.id) && SRC_DRAW.length > 200 && !/setting|rangeCards/i.test(SRC_DRAW),
        `two folded sends (one record …${VF.slice(-4)}): the window holds the second, the slab brings the first and the record's card — the first drawn, the record's card dropped (${fd.length} cards); the rule reads no setting; RED (the worn name held as a card): the first send lost (${fdRed.length})`, { fd, fdRed });

      // (i) A CURRENT PAGE NEVER HOLDS THE RE-KEY (r11411 R1 / r11414): a page that opened only a helper's view of the conversation — its entry
      // made with no entry of the page for the parent: VIEWER-ONLY (src/ws-handler.js through old-page.js viewerOnly) — is no older page: the
      // typed message is re-keyed. A page that has the parent open and then opens a helper's view (one socket, one entry, rewritten as a
      // viewer's) still counts by its own bundle: an older one holds the wait, a current one does not. RED (viewer entries counted, as before
      // this follow: no caps, the safe side): the re-key waits for a page that draws none of the parent's cards
      const OPSRC = read('src/server/old-page.js');
      const OP_VIEW = MUT.write('src/server/old-page.js', anchored(OPSRC, ' && !(c && c.viewerOnly === true)', '', 'viewer entries counted'), 'viewer-counted');
      const CL_VIEW = mut8(WAIT_LINE, `  try { return !require(${JSON.stringify(OP_VIEW)}).holds(session); } catch { return false; }`, 'viewer entries counted (old-page)', 'viewer-counted');
      const viewerScene = async (M) => {
        const out = {};
        for (const [name, prevCaps] of [['viewer-only', null], ['older parent then a helper view', NOWORD], ['current parent then a helper view', WORD]]) {
          const h = hub8({ old: false }), t1 = turn(h.mm, 1), from = t1.id, VW = { page: name };
          const prev = prevCaps ? { cols: 120, rows: 30, caps: prevCaps } : undefined;
          if (prev) { h.session.clients.set(VW, prev); OP.mark(h.session, prevCaps, VW); }   // the parent's own attach (an older one marks)
          const prevV = h.session.clients.get(VW);   // the helper view's entry, as src/ws-handler.js makes it
          h.session.clients.set(VW, { ...(prevV ? { caps: prevV.caps || null, resumeArmed: false, lagged: null } : {}), cols: 120, rows: 30, viewer: true, ...(OP.viewerOnly(prevV) ? { viewerOnly: true } : {}) });
          const r = await M.place(h.session);
          out[name] = { rekeyed: r.rekeyed, kept: t1.id === from };
        }
        return out;
      };
      const vw = await viewerScene(CL), vwRed = await viewerScene(CL_VIEW);
      ok(vw['viewer-only'].rekeyed === 1 && vw['older parent then a helper view'].rekeyed === 0 && vw['older parent then a helper view'].kept && vw['current parent then a helper view'].rekeyed === 1
         && vwRed['viewer-only'].rekeyed === 0 && vwRed['viewer-only'].kept
         && WH.includes("                  { const prevV = sess.clients.get(ws); let vOnly = false; try { vOnly = require('./server/old-page.js').viewerOnly(prevV); } catch { } sess.clients.set(ws, { ...seqStateOf(prevV), cols: 120, rows: 30, viewer: true, ...(vOnly ? { viewerOnly: true } : {}) }); }"),
        `a page with only a helper's view: no older page, the typed message re-keyed; a page with the parent open, then a helper's view: an older one holds the wait, a current one does not; RED (viewer entries counted): the re-key waits for a page that draws none of the parent's cards`, { vw, vwRed });

      // (d') ORDER B WHERE IT HAPPENS (r11411 R5): the page's card is born of the CREATE op — no uuid yet — and the wrapper's stamp reaches it
      // as the EDIT op {uuid} through the page's OWN handler (src/lib/chat-view.js _onEditMessage, run here over the page's cards); the
      // re-key runs; a reply composed AFTER it (the record's id) is read BEFORE its `lines` op: once — and once after the op. RED (the
      // handler's assign left out: the stamp never reaches the card): twice
      const POINT = require(path.join(REPO, 'src/rewind-door.js')).POINT_FIELDS;
      const editOf = (src) => { const a = src.indexOf('  _onEditMessage(id, fields) {'), b = src.lastIndexOf('\n  /**', src.indexOf('  _setWorkflowVerdict(', a)); return new Function('POINT_FIELDS', 'ChatRenderers', `return ({ ${src.slice(a, b).trim()} });`)(POINT, {})._onEditMessage; };
      const EDIT_REAL = editOf(CVS8), EDIT_RED = editOf(anchored(CVS8, '    Object.assign(msg, fields);\n', '    void fields;\n', 'the edit handler\'s assign left out'));
      const livePage = (h, edit) => {   // a page fed the hub's ops as they go out: a create draws a card (no uuid yet), an edit runs through the page's handler
        const v = pageOf([]);
        Object.assign(v, { _onEditMessage: edit, _syncReviewAvailability() { }, _renderers: { patchRewindBtn() { } }, _editGapCard() { }, _pinned: false });
        h.mm.onOp((op) => { if (op.op === 'create' && op.message && op.message.id != null) { v._messages.push({ id: String(op.message.id), uuid: null }); v._renderedMsgIds.add(String(op.message.id)); } else if (op.op === 'edit' && op.fields && 'uuid' in op.fields) v._onEditMessage(op.id, { ...op.fields }); });   // the stamp's edit
        return v;
      };
      const orderB = async (edit) => {
        const h = hub8(), v = livePage(h, edit), t1 = turn(h.mm, 1), hashId = t1.id;
        await CL.place(h.session);   // the older page holds it: it waits
        h.session.clients.delete(h.OLD); h.session._normEpoch += 1;   // gone, the epoch moved: the wait ends
        const n0 = h.ops.length;
        await CL.placeNamed(h.session, [hashId]);
        const op = h.ops.slice(n0).find((o) => o.op === 'lines');
        drawInto(v, CL.asHeld(h.mm, await olderOf(V1)));   // a reply composed after the re-key, read BEFORE its op
        const pre = onPage(v);
        for (const x of op ? op.rekeys || [] : []) v._rekeyCard(x.from, x.to);
        return { hashId, worn: (v._messages.find((m) => m.uuid === V1) || {}).id || null, pre, post: onPage(v) };
      };
      const ob = await orderB(EDIT_REAL), obRed = await orderB(EDIT_RED);
      ok(ob.worn != null && SEEN(ob.pre, V1, ob.hashId) === 1 && SEEN(ob.post, V1, ob.hashId) === 1 && SEEN(obRed.pre, V1, obRed.hashId) === 2,
        `order B where it happens: the page's card, born of the create op, wears its record's uuid from the stamp's edit op through the page's own handler — a reply composed after the re-key and read before its op draws the message once (once after the op too); RED (the handler's assign left out): twice (${SEEN(obRed.pre, V1, obRed.hashId)})`, { ob, obRed });

      // (j) A SEARCH HIT LANDS ON ITS OWN CARD (r11411 R3) — and THE NAMED LIMIT of a page WITH the word that slept past the ring while a re-key
      // ran (r11414): no `lines` op reaches it (its resume is the catch-up from its window's end), so its card keeps the hash id and lacks its
      // line until the view reads itself again; nothing is drawn twice (the at road's reply under the record's id is dropped: the card wears
      // it), and a search hit naming the record's id lands on it — a window card or a drawn older card (src/lib/chat-search.js cardElOf, by
      // both names). RED (the landing by one name, as before this follow): «another card»
      const CSRC = read('src/lib/chat-search.js');
      const landOf = (src) => { const a = src.indexOf('export function cardKeyOf('), b = src.indexOf('/** why a span was not searched', a); const body = anchored(anchored(anchored(src.slice(a, b), 'export function placeCardOf(', 'function placeCardOf(', 'the module form'), 'export function cardKeyOf(', 'function cardKeyOf(', 'the module form'), 'export function cardElOf(', 'function cardElOf(', 'the module form'); return new Function('cardNames', 'placeId', `${anchored(anchored(body, 'export function elsewhere(', 'function elsewhere(', 'the module form'), 'export function hitCardOf(', 'function hitCardOf(', 'the module form')}\nreturn cardElOf;`)(HC.cardNames, require(path.join(REPO, 'src/history-seam.js')).placeId); };
      const LAND = landOf(CSRC), LAND_RED = landOf(anchored(CSRC, '    if (cardNames({ id: d.msgId || d.cardId, uuid }).some((n) => cardKeyOf(n) === want)) return el;', '    if (cardKeyOf(d.msgId || d.cardId) === want) return el;', 'the landing by one name'));
      const S = hub8({ old: false }), pageS = livePage(S, EDIT_REAL), s1 = turn(S.mm, 1), hashS = s1.id;
      await CL.place(S.session);   // no older page: the turn's end re-keys it — this page slept past the ring: its `lines` op never reached it
      drawInto(pageS, CL.asHeld(S.mm, await olderOf(V1)));   // the at road's reply after the re-key: the record's id
      const listOf = (els) => ({ querySelectorAll: () => els });
      const winList = listOf(pageS._messages.map((m) => ({ dataset: { msgId: m.id }, _rawMsg: m }))), gapList = listOf([{ dataset: { cardId: hashS }, _gapUuid: V1 }]);
      const hitS = `${P8}:u:${V1}`, cardS = pageS._messages.find((m) => m.id === hashS);
      const lw = LAND(winList, hitS), lg = LAND(gapList, hitS), lwRed = LAND_RED(winList, hitS), lgRed = LAND_RED(gapList, hitS);
      ok(s1.id === hitS && S.mm.messages.find((m) => m.id === hitS).srcLine === L8(V1) && !!cardS && cardS.uuid === V1 && !Number.isFinite(cardS.srcLine)
         && SEEN(onPage(pageS), V1, hashS) === 1 && !!lw && lw.dataset.msgId === hashS && !!lg && lwRed === null && lgRed === null,
        `a page with the word that slept past the ring while its typed message was re-keyed: its card keeps ${String(hashS).slice(-12)}, no line (the hub's is ${L8(V1)}); drawn once (the reply's record card dropped); a search hit naming the record's id lands on it — in the window and drawn above it; RED (the landing by one name): «another card»`, { lw: !!lw, lg: !!lg });

      // (h2) 主开发 r11614 T1: R4's LAW IN EVERY ORDER — the switch ON and a turn's end over two queued sends the CLI folded into ONE record
      // (both cards wear its uuid; the real normalizer, the real placing over the written transcript): the hub re-keys NEITHER (both keep
      // their hash ids and no line); a page whose window's edge falls between them (it starts at the second) reads the first by range — the
      // record's card answered as the two cards that wear it (asHeld), the first DRAWN. RED (the folded sends re-keyed: the older, asked first, moves to the
      // record's id, the newer is refused and keeps its hash id): the window's card wears the record's uuid, so the range card, answered under
      // the record's id, is dropped beside it — the first send lost
      const FOLD_LINE = "    if (a && a.rekey && (worn.get(m.uuid) || 0) > 1) continue;   // T1: a folded send is never re-keyed (another hash card wears its record)\n";
      const foldScene = async (M) => {
        const h = hub8({ old: false });
        h.mm.processLive({ type: 'user', message: { role: 'user', content: 'gather the logs' }, msgId: 'w-g1', timestamp: ts(36), _fromWebui: true });
        h.mm.processLive({ type: 'user', message: { role: 'user', content: 'and the traces' }, msgId: 'w-g2', timestamp: ts(37), _fromWebui: true });
        h.mm.processLive({ type: 'frame_stamp', msg_id: 'w-g1', cli_uuid: VG });
        h.mm.processLive({ type: 'frame_stamp', msg_id: 'w-g2', cli_uuid: VG });
        const [gA, gB] = h.mm.messages.filter((m) => m.role === 'user' && m.uuid === VG);
        const fromA = gA && gA.id, fromB = gB && gB.id;
        const r = await M.place(h.session);
        const v = pageOf([gB]);   // the window starts at the second send, as the hub holds it now
        drawInto(v, M.asHeld(h.mm, await olderOf(VG)));
        return { r, fromA, fromB, a: gA && gA.id, b: gB && gB.id, seen: onPage(v) };
      };
      const fo = await foldScene(CL), foRed = await foldScene(mut8(FOLD_LINE, '', 'the folded sends re-keyed as before', 'fold-rekey'));
      const recG = `${P8}:u:${VG}`;
      ok(!!fo.fromA && !!fo.fromB && fo.fromA !== fo.fromB && fo.r.rekeyed === 0 && fo.a === fo.fromA && fo.b === fo.fromB && fo.seen.includes(fo.fromA) && fo.seen.includes(fo.fromB) && !fo.seen.includes(recG)
         && foRed.r.rekeyed === 1 && foRed.a === recG && foRed.b === foRed.fromB && !foRed.seen.includes(recG) && !foRed.seen.includes(foRed.fromA) && foRed.seen.includes(foRed.fromB),
        `two folded sends, the switch on: the hub re-keys neither (${fo.r.rekeyed}), both keep their hash ids; a window from the second reads the first by range under its held id — both drawn (${fo.seen.length} cards); RED (re-keyed all the same): the older moves to the record's id (${foRed.r.rekeyed}), and it is not drawn above the edge`, { fo, foRed });

      // (j2) 主开发 r11614 T2: THE LANDING TRIES THE CARD THAT HOLDS THE ID FIRST — a hash card that WEARS a record's uuid drawn above the card
      // that HOLDS that record's id as its own: a hit naming the record's id lands on the card that holds it, never on its neighbour of the same
      // record; a hit naming the hash card's own id lands on it. RED (by both names in one pass, as before): the hit lands on the neighbour
      const LAND_ONEPASS = landOf(anchored(CSRC, "  for (const el of els) { const d = el.dataset || {}, k = cardKeyOf(d.msgId || d.cardId); if (k === want || k === here) return el; }\n", '', 'the landing in one pass by both names'));
      const hA = `${P8}:h:foldaaa1:1`;
      const wornThenHeld = listOf([{ dataset: { msgId: hA }, _rawMsg: { id: hA, uuid: VG } }, { dataset: { msgId: recG }, _rawMsg: { id: recG, uuid: VG } }]);
      const tRec = LAND(wornThenHeld, recG), tA = LAND(wornThenHeld, hA), tRecRed = LAND_ONEPASS(wornThenHeld, recG);
      ok(!!tRec && tRec.dataset.msgId === recG && !!tA && tA.dataset.msgId === hA && !!tRecRed && tRecRed.dataset.msgId === hA,
        `a hit naming the record's id lands on the card that holds it (not on the hash card above it that wears it); a hit naming the hash card's own id lands on it; RED (one pass by both names): the record's hit lands on the neighbour`, { tRec: tRec && tRec.dataset.msgId, tA: tA && tA.dataset.msgId, tRecRed: tRecRed && tRecRed.dataset.msgId });

      // (k) 主开发 r11614 T5 (1): AN OLDER PAGE WHOSE FIRST ATTACH IN AN EPOCH COMES AFTER A RE-KEY RAN — it asks no seq (a first attach): the
      // slab, under the ids the hub holds (the re-keyed one under its record's id), nothing replayed; its attach marks the conversation; its
      // socket drops; the next turn waits; it returns by seq: every card once. RED (the mark left out): the next turn is re-keyed while it is
      // away — returned by seq, it holds that typed message under both ids
      const firstLate = async (M) => {
        const h = hub8({ old: false }), sent = sentOf(h), bc = SB.createSessionBroadcast({ log: { warn() { } }, event: () => { } });
        h.mm.onOp((op) => bc.broadcastToSession(h.session, P8, { type: 'msg', sessionId: P8, ...op }));
        turn(h.mm, 1);
        await M.place(h.session);   // no older page yet: re-keyed
        const rung = SB.resumeFor(h.session, {});   // its first attach: no seq
        const win = h.mm.messages.map((m) => String(m.id)), seq0 = SB.opRingOf(h.session).seq;   // the slab: the hub's ids now
        h.session.clients.set(h.OLD, { cols: 120, rows: 30, caps: NOWORD });
        const at = OP.atAttach({ ws: h.OLD, data: { sessionId: P8, caps: NOWORD }, session: h.session, rangeCards: true, harnessOf: null, say: () => false });
        h.session.clients.delete(h.OLD);   // its socket drops
        turn(h.mm, 2);
        const r2 = await M.place(h.session);
        const back = SB.resumeFor(h.session, { sinceSeq: seq0, sinceEpoch: h.session._normEpoch });
        const bySeq = [...win];
        for (const f of back.held ? back.replay : []) { const o = JSON.parse(f); if (o.op === 'create' && o.message && o.message.id != null && !bySeq.includes(String(o.message.id))) bySeq.push(String(o.message.id)); }
        const hub = h.mm.messages.map((m) => String(m.id));
        return { rung, at, r2, win, merged: [...new Set([...bySeq, ...hub])], hx: sent.filter((id) => id.includes(':h:')) };
      };
      const fl = await firstLate(CL), flRed = await firstLate(MKL);
      ok(fl.rung.held === false && fl.rung.why === 'no-since' && fl.hx.length === 2 && fl.win.includes(`${P8}:u:${V1}`) && !fl.win.includes(fl.hx[0]) && fl.at.marked === true && fl.r2.rekeyed === 0
         && SEEN(fl.merged, V1, fl.hx[0]) === 1 && SEEN(fl.merged, V2, fl.hx[1]) === 1 && flRed.r2.rekeyed === 1 && SEEN(flRed.merged, V2, flRed.hx[1]) === 2,
        `an older page's first attach after a re-key: no seq (${fl.rung.why}), the slab under the hub's ids (the first typed message under its record's id), nothing replayed; marked at that attach, its next turn waits; returned by seq, every card once; RED (the mark left out): the next turn re-keyed while it was away — twice`, { fl: { win: fl.win, merged: fl.merged }, flRed: { merged: flRed.merged } });

      // (l) T5 (2): A MARK ACROSS A REPLACED SESSION OBJECT — the hub's restart (or a rebuild into a new object) builds a new session object for
      // the same conversation, with a new epoch: the mark was a field of the old object, so it is gone and the re-key runs there. RED (a mark
      // kept by the conversation's id beyond its object): the new object still waits
      const OP_BYID_PATH = MUT.write('src/server/old-page.js', anchored(anchored(anchored(OPSRC,
        'const epochOf = (session) => ', 'const BYID = new Map();\nconst epochOf = (session) => ', 'a mark kept by id: its map'),
        '  session._olderPageEpoch = epochOf(session);\n', '  session._olderPageEpoch = epochOf(session); BYID.set(String(session.backendSessionId), true);\n', 'a mark kept by id: its write'),
        'function marked(session) { return !!session && session._olderPageEpoch != null && session._olderPageEpoch === epochOf(session); }', 'function marked(session) { return !!session && BYID.has(String(session.backendSessionId)); }', 'a mark kept by id: its read'), 'mark-by-id');
      const OP_BYID = require(OP_BYID_PATH);
      const CL_BYID = mut8(WAIT_LINE, `  try { return !require(${JSON.stringify(OP_BYID_PATH)}).holds(session); } catch { return false; }`, 'a mark kept by the conversation id (old-page)', 'mark-by-id');
      const replaced = async (opMod, M) => {
        const a = hub8({ old: false });
        a.session.clients.set(a.OLD, { cols: 120, rows: 30, caps: NOWORD }); opMod.mark(a.session, NOWORD, a.OLD); a.session.clients.delete(a.OLD);
        const b = hub8({ old: false }); b.session._normEpoch = 2000;   // the new object a restart builds for the same conversation: its new epoch
        const t = turn(b.mm, 1), from = t.id;
        const r = await M.place(b.session);
        return { aMarked: opMod.marked(a.session), bMarked: opMod.marked(b.session), r, kept: t.id === from };
      };
      const rp = await replaced(OP, CL), rpRed = await replaced(OP_BYID, CL_BYID);
      ok(rp.aMarked === true && rp.bMarked === false && rp.r.rekeyed === 1 && !rp.kept && rpRed.bMarked === true && rpRed.r.rekeyed === 0 && rpRed.kept,
        `a mark across a replaced session object: the old object marked, the new one (its new epoch) not — the re-key runs there (${rp.r.rekeyed}); RED (a mark kept by the conversation's id beyond its object): the new object still waits`, { rp, rpRed });

      // (m) T5 (3): A RESIZE THAT REWRITES A VIEWER-ONLY ENTRY (src/ws-handler.js: the resize writes { ...seqStateOf(prev), cols, rows, real }) —
      // seqStateOf carries no viewerOnly, so the rewritten entry (no caps) counts as an older page: it fails to the safe side, the re-key waits
      // (pinned: seqStateOf's own text, run here). RED (a seqStateOf that carried every field of its entry): the viewer-only mark kept
      const seqOf = (src) => { const k = 'const seqStateOf = ', a = src.indexOf(k), b = src.indexOf(';   // B-299b A2 r4', a); return new Function(`return ${src.slice(a + k.length, b)};`)(); };   // the arrow whole: (prev) => (…)
      const resizedOf = (seqStateOf) => { const prev = { cols: 120, rows: 30, viewer: true, viewerOnly: true }; return { ...seqStateOf(prev), cols: 100, rows: 40, real: true }; };
      const rz = resizedOf(seqOf(WH)), rzRed = resizedOf(seqOf(anchored(WH, 'const seqStateOf = (prev) => (prev ? {', 'const seqStateOf = (prev) => (prev ? { ...prev,', 'a seqStateOf that carried every field')));
      ok(OP.oldPage({}, rz) === true && !('viewerOnly' in rz) && OP.oldPage({}, rzRed) === false && WH.includes("session.clients.set(ws, { ...seqStateOf(prev), cols: data.cols, rows: data.rows, real: true });"),
        `a resize that rewrites a viewer-only entry: its entry counts as an older page again (the safe side: the re-key waits) — seqStateOf carries no viewerOnly; RED (a seqStateOf that carried every field): the viewer-only mark kept`, { rz, rzRed });

      console.log('§9 THE AT-NEED PLACING\'s DOOR (E7 step four unit C, 主开发 r11659: src/routes/sessions.js POST /api/session-card-lines; card-lines askAtNeed; the page\'s road)');
      // (n) THE DOOR, driven through the sessions router's own handler: a page of this hub only (a bearer and a cross-site page refused by name);
      // the switch off walks nothing; an unknown conversation answered by name. Its answer is the turn's-end placing's own (RED: a door that
      // does not place); one walk in flight a conversation — a second ask waits for it (RED: no wait, two walks); a floor after the
      // conversation's last walk ended, read at the ask (RED: no floor, a second walk inside it); owed, folded and waiting cards answered
      // «nothing-to-place», no line
      const RS = require(path.join(REPO, 'src/routes/sessions.js')), LIVE9 = new Map();
      RS.setup({ activeSessions: LIVE9, webuiPids: new Set(), refreshWebuiPids: () => { }, createSessionMessages: (sh) => new SS.SessionMessages(sh, undefined, {}), BUFFERS_DIR: path.join(ROOT, 'buffers'), PERMISSION_MODES: [], hosts: null, serverSetting: ON.serverSetting });
      const doorLayer = RS.router.stack.filter((x) => x.route && x.route.path === '/api/session-card-lines' && x.route.methods && x.route.methods.post).pop();
      const PAGE_H = { 'sec-fetch-site': 'same-origin', host: 'hub.test' };
      const door = async (body, headers = PAGE_H) => { const res = { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } }; await doorLayer.route.stack[0].handle({ method: 'POST', headers, body, socket: {} }, res); return { code: res.statusCode, ...(res.body || {}) }; };
      const walksOf = async (fn) => { const was = CX.transcriptFoldsAsync; let n = 0; CX.transcriptFoldsAsync = async (...a) => { n++; return was(...a); }; try { const r = await fn(); return { r, walks: n }; } finally { CX.transcriptFoldsAsync = was; } };
      const s9 = hub8({ old: false }), t9 = turn(s9.mm, 1), from9 = t9.id, reply9 = s9.mm.messages.find((m) => m.role === 'assistant');
      LIVE9.set('door-9', s9.session);
      const bearer = await door({ sessionId: 'door-9', ids: [from9] }, { ...PAGE_H, authorization: 'Bearer vsst_' + 'x'.repeat(8) });
      const bearerCookie = await door({ sessionId: 'door-9', ids: [from9] }, { ...PAGE_H, authorization: 'Bearer vsst_' + 'y'.repeat(8), cookie: 'vs_session=' + 'z'.repeat(12) });   // r11739 T4: a bearer WITH the person's cookie
      const cross = await door({ sessionId: 'door-9', ids: [from9] }, { 'sec-fetch-site': 'cross-site', host: 'hub.test' });
      CL.wire({ serverSetting: () => undefined });
      const off9 = await walksOf(() => door({ sessionId: 'door-9', ids: [from9] }));
      CL.wire(ON);
      const none9 = await door({ sessionId: 'no-such-conversation', ids: [from9] });
      ok(!!doorLayer && bearerCookie.code === 403 && bearerCookie.error === 'page-only' && bearerCookie.why === 'bearer' && bearer.code === 403 && bearer.error === 'page-only' && bearer.why === 'bearer' && cross.code === 403 && cross.error === 'page-only' && cross.why === 'cross-site'
         && off9.r.code === 200 && off9.r.said === 'switch-off' && off9.walks === 0 && J(off9.r.lines) === '{}' && t9.id === from9 && !Number.isFinite(t9.srcLine) && none9.said === 'no-session',
        `the door: a bearer and a cross-site page refused by name (403 page-only: ${bearer.why}, ${cross.why}); with the switch off nothing walked (${off9.r.said}, ${off9.walks} walks); an unknown conversation said (${none9.said})`, { bearer, cross, off: off9.r, none9 });
      const ans9 = await walksOf(() => door({ sessionId: 'door-9', ids: [from9, reply9.id] }));
      const tw = hub8({ old: false }), tt = turn(tw.mm, 1), tfrom = tt.id, treply = tw.mm.messages.find((m) => m.role === 'assistant');
      await CL.place(tw.session);   // the turn's end, the twin
      const NOPLACE = mut8('  const p = placeNamed(session, want);', "  const p = Promise.resolve({ lines: {}, said: 'none-held' });", 'the door that does not place', 'door-noplace');
      const tr9 = hub8({ old: false }), ttr = turn(tr9.mm, 1), noPlace = await NOPLACE.askAtNeed(tr9.session, [ttr.id]);
      ok(ans9.r.code === 200 && ans9.walks === 1 && J(ans9.r.lines[from9]) === J({ id: `${P8}:u:${V1}`, line: L8(V1) }) && J(ans9.r.lines[reply9.id]) === J({ id: reply9.id, line: L8(VA1) })
         && tt.id === `${P8}:u:${V1}` && tt.srcLine === L8(V1) && treply.srcLine === L8(VA1) && t9.id === tt.id && reply9.srcLine === treply.srcLine
         && J(noPlace.lines) === '{}' && !Number.isFinite(ttr.srcLine),
        `the door's answer is the turn's-end placing's own: the typed message re-keyed to its record's id at line ${L8(V1)}, the reply at ${L8(VA1)}, one walk (${ans9.walks}); RED (a door that does not place): no line`, { lines: ans9.r.lines });
      const s9b = hub8({ old: false }); turn(s9b.mm, 1); const ids9b = s9b.mm.messages.map((m) => m.id);
      const both = await walksOf(() => Promise.all([CL.askAtNeed(s9b.session, ids9b), CL.askAtNeed(s9b.session, ids9b)]));
      const NOWAIT = mut8("  if (st.p) {   // one in flight: this ask waits for that walk's answer", '  if (false) {', 'no wait for the walk in flight', 'door-nowait');
      const s9br = hub8({ old: false }); turn(s9br.mm, 1); const ids9br = s9br.mm.messages.map((m) => m.id);
      const bothRed = await walksOf(() => Promise.all([NOWAIT.askAtNeed(s9br.session, ids9br), NOWAIT.askAtNeed(s9br.session, ids9br)]));
      ok(both.walks === 1 && J(both.r[0].lines) === J(both.r[1].lines) && Object.keys(both.r[1].lines).length === ids9b.length && bothRed.walks === 2,
        `one walk in flight a conversation: two asks at once walk once (${both.walks}), the second answered from the first; RED (no wait): two walks (${bothRed.walks})`, { both: both.r, bothRed: bothRed.walks });
      let clock9 = 1e6; const now9 = () => clock9;
      const floorScene = async (M) => {
        const h = hub8({ old: false }); turn(h.mm, 1); const ids = h.mm.messages.map((m) => m.id);
        await M.askAtNeed(h.session, [ids[0]], { now: now9 });   // a walk, ended at the clock
        clock9 += 500; const inside = await walksOf(() => M.askAtNeed(h.session, ids, { now: now9 }));
        clock9 += M.AT_NEED_FLOOR_MS; const past = await walksOf(() => M.askAtNeed(h.session, ids, { now: now9 }));
        return { inside, past };
      };
      const fl9 = await floorScene(CL), fl9Red = await floorScene(mut8("  if (now() - st.endedAt < floorMs) return { lines: {}, said: 'busy' };\n", '', 'no floor', 'door-nofloor'));
      ok(CL.AT_NEED_FLOOR_MS === 2000 && fl9.inside.r.said === 'busy' && fl9.inside.walks === 0 && J(fl9.inside.r.lines) === '{}' && fl9.past.r.said !== 'busy' && fl9.past.walks === 1 && Object.keys(fl9.past.r.lines).length === 1
         && fl9Red.inside.r.said !== 'busy' && fl9Red.inside.walks === 1,
        `the floor: an ask inside ${CL.AT_NEED_FLOOR_MS} ms of the conversation's last walk is «busy», nothing walked; past it, a walk; RED (no floor): it walks inside it`, { fl9, fl9Red: fl9Red.inside.r });
      // r11739 S1: THE FLOOR ON A CLOCK THAT DOES NOT STEP — the door's own default clock (no clock handed): a walk ends, the wall clock is
      // stepped back an hour while the steady clock passes the floor: the next ask walks. RED (the wall clock): «busy» for the whole step
      const stepScene = async (M) => {
        const pd = Object.getOwnPropertyDescriptor(globalThis, 'performance'), realNow = Date.now;
        let steady = 5e6, wall = realNow();
        Object.defineProperty(globalThis, 'performance', { value: { now: () => steady }, configurable: true, writable: true });
        Date.now = () => wall;
        try {
          const h = hub8({ old: false }); turn(h.mm, 1); const [uId, rId] = h.mm.messages.map((m) => m.id);
          await M.askAtNeed(h.session, [rId]);   // a walk, ended at the door's own clock
          wall -= 3600000; steady += M.AT_NEED_FLOOR_MS + 1;
          return await walksOf(() => M.askAtNeed(h.session, [uId]));
        } finally { if (pd) Object.defineProperty(globalThis, 'performance', pd); Date.now = realNow; }
      };
      const st9 = await stepScene(CL), st9Red = await stepScene(mut8('const steadyNow = () => globalThis.performance.now();', 'const steadyNow = () => Date.now();', 'the floor on the wall clock', 'door-wallclock'));
      ok(st9.walks === 1 && st9.r.said !== 'busy' && st9Red.walks === 0 && st9Red.r.said === 'busy',
        `the floor on a steady clock: the wall clock stepped back an hour, the steady one past the floor — the next ask walks (${st9.walks}); RED (the wall clock): «${st9Red.r.said}» for the whole step`, { st9: st9.r, st9Red: st9Red.r });
      // r11739 S2: NO WALK WHERE NOTHING IS ASKED OF IT — inside the floor an ask whose every id has its line is answered from what the
      // conversation holds (no walk) and the floor does not move: past it, counted from the WALK's end, an ask walks. RED: «busy»
      const keptScene = async (M) => {
        let c = 1e6; const nowF = () => c;
        const h = hub8({ old: false }); turn(h.mm, 1); const [uId, rId] = h.mm.messages.map((m) => m.id);
        await M.askAtNeed(h.session, [rId], { now: nowF });   // the reply placed
        c += 500; const kept = await walksOf(() => M.askAtNeed(h.session, [rId], { now: nowF }));
        c += M.AT_NEED_FLOOR_MS - 400; const next = await walksOf(() => M.askAtNeed(h.session, [uId], { now: nowF }));
        return { kept, next, rId };
      };
      const kp9 = await keptScene(CL), kp9Red = await keptScene(mut8('  if (Object.keys(kept).length === want.length) return { lines: kept, said: null };\n', '', 'every id placed, walked anyway', 'door-kept'));
      ok(kp9.kept.walks === 0 && kp9.kept.r.said === null && J(kp9.kept.r.lines) === J({ [kp9.rId]: { id: kp9.rId, line: L8(VA1) } }) && kp9.next.walks === 1 && kp9Red.kept.r.said === 'busy',
        `an ask whose every id has its line: answered from what is held (line ${L8(VA1)}), ${kp9.kept.walks} walks, the floor not moved (the next ask past the walk's floor walks: ${kp9.next.walks}); RED (walked anyway): «${kp9Red.kept.r.said}» inside the floor`, { kept: kp9.kept.r, kp9Red: kp9Red.kept.r });
      const owe = hub8({ old: false }); turn(owe.mm, 1); const oweReply = owe.mm.messages.find((m) => m.role === 'assistant'); oweReply.permission = { resolved: false };   // an open ask on it: owed
      const owed9 = await CL.askAtNeed(owe.session, [oweReply.id]);
      const fo9 = hub8({ old: false });
      fo9.mm.processLive({ type: 'user', message: { role: 'user', content: 'gather the logs' }, msgId: 'w-n1', timestamp: ts(36), _fromWebui: true });
      fo9.mm.processLive({ type: 'user', message: { role: 'user', content: 'and the traces' }, msgId: 'w-n2', timestamp: ts(37), _fromWebui: true });
      fo9.mm.processLive({ type: 'frame_stamp', msg_id: 'w-n1', cli_uuid: VG }); fo9.mm.processLive({ type: 'frame_stamp', msg_id: 'w-n2', cli_uuid: VG });
      const fold9 = fo9.mm.messages.filter((m) => m.role === 'user' && m.uuid === VG), foldFrom = fold9.map((m) => m.id), folded9 = await CL.askAtNeed(fo9.session, foldFrom);
      const wt9 = hub8(), wtt = turn(wt9.mm, 1), wtFrom = wtt.id, wtReply = wt9.mm.messages.find((m) => m.role === 'assistant'), waited9 = await CL.askAtNeed(wt9.session, [wtFrom, wtReply.id]);
      ok(owed9.said === 'nothing-to-place' && J(owed9.lines) === '{}' && !Number.isFinite(oweReply.srcLine)
         && folded9.said === 'nothing-to-place' && J(folded9.lines) === '{}' && J(fold9.map((m) => m.id)) === J(foldFrom)
         && !waited9.lines[wtFrom] && wtt.id === wtFrom && J(waited9.lines[wtReply.id]) === J({ id: wtReply.id, line: L8(VA1) }),
        `owed, folded and waiting cards: an open ask's card «nothing-to-place», two folded sends «nothing-to-place» (both keep their ids), a typed message an older page holds waits (no line, its id kept) while the reply beside it is placed`, { owed9, folded9, waited9 });

      // (o) THE PAGE's ROAD CHOOSER (src/lib/history-causes.js heldRoad, PURE; 主开发 r11663): a card the hub does not hold → by line (today);
      // the road closed → the index road (today); its own line → THE AT ROAD's read by that line; none → ask once; asked → the index road (its
      // fallback). A RED for each branch (the search's use of it, and the at road's fallback to the index road: test-history-search ⑭)
      const ROAD = [{ held: false }, { held: true, lineOwn: true, line: 7, open: false }, { held: true, lineOwn: true, line: 7, open: true }, { held: true, open: true }, { held: true, open: true, asked: true }];
      const roads = (H) => ROAD.map((x) => H.heldRoad(x));
      const roadRed = async (from, to, tag) => roads(await import(pathToFileURL(MUT.write('src/lib/history-causes.js', anchored(HSRC, from, to, tag), tag, { esm: true })).href));
      const rd = roads(HC);
      const rdRed = [await roadRed("  if (!held) return 'line';\n", '', 'held not asked'), await roadRed("  if (!open) return 'index';\n", '', 'the closed road not asked'),
        await roadRed("  if (lineOwn && Number.isInteger(line)) return 'at';\n", '', 'its own line not asked'), await roadRed("  return asked ? 'index' : 'ask';\n", "  return 'index';\n", 'never asked'), await roadRed("  return asked ? 'index' : 'ask';\n", "  return 'ask';\n", 'asked again')];
      const ids16 = HC.askIdsOf('a', ['b', 'a', ...Array.from({ length: 20 }, (_, i) => `x${i}`)]);
      ok(J(rd) === J(['line', 'index', 'at', 'ask', 'index']) && rdRed[0][0] !== 'line' && rdRed[1][1] !== 'index' && rdRed[2][2] !== 'at' && rdRed[3][3] !== 'ask' && rdRed[4][4] !== 'index'
         && ids16.length === 16 && ids16[0] === 'a' && ids16[1] === 'b' && new Set(ids16).size === 16,
        `the road chooser: not held → line, closed → index, its own line → the at road, none → ask, asked → index (${J(rd)}); each branch's red bites; the ask's ids: the pressed first, at most 16, once each`, { rd, rdRed });

    } finally { CX.transcriptConvertAsync = realConvert; CL.wire(ON); }
  }

  console.log('§10 A LONG TURN (主开发 r15264 (2); B-54e3): every card learns its line, in portions; the walk begins by the oldest card still without one');
  {
    const SID10 = 'c1a00000-0000-4000-8000-0000000a0010', P10 = 'c1a00000-0000-4000-8000-0000000c0010', N10 = 1200;
    const block = (i) => ({ id: `msg_e${i}`, role: 'assistant', content: [{ type: 'tool_use', id: `toolu_e${i}`, name: 'Bash', input: { command: `ls shelf-${i}` } }] });
    const PAIR = { id: 'msg_pair', role: 'assistant', content: ['toolu_p1', 'toolu_p2'].map((id) => ({ type: 'tool_use', id, name: 'Bash', input: { command: `ls ${id}` } })) };   // one record, two cards: the file's last line
    const FILE10 = [{ type: 'user', uuid: 'c1a00000-0000-4000-9000-000000009999', timestamp: ts(99), message: { role: 'user', content: 'list every shelf' } },
      ...Array.from({ length: N10 }, (_, i) => ({ type: 'assistant', uuid: `c1a00000-0000-4000-9000-${String(i).padStart(12, '0')}`, timestamp: ts(100 + i), message: block(i) })),
      { type: 'assistant', uuid: 'c1a00000-0000-4000-9000-000000008888', timestamp: ts(100 + N10), message: PAIR }];
    const fp10 = SS.knownPathOf(SID10, CWD);
    fs.writeFileSync(fp10, FILE10.map((r) => J(r)).join('\n') + '\n');
    const st10 = fs.statSync(fp10), byte10 = Buffer.byteLength(J(FILE10[0])) + 1, line10 = (i) => 1 + i;
    const hub10 = () => {
      const mm = createMessageManager('claude', P10, { threadId: SID10 }), ops = [];
      mm.onOp((op) => { if (op.op === 'lines') ops.push(Object.keys(op.lines).length); });
      const tool = (i) => { mm.processLive({ type: 'assistant', uuid: PH, message: block(i) }); return mm.messages.findLast((m) => CL.keyPartOf(m.id) === `t:toolu_e${i}`); };
      return { mm, ops, tool, session: { _normalizer: mm, backend: 'claude', backendSessionId: SID10, cwd: CWD, _residentStart: { ino: st10.ino, dev: st10.dev, byte: byte10 } } };
    };
    // each walk as the worker is asked it: its keys, its start, the turn of the loop it was asked in; `during`: a step of the leg while one is out
    const walks10 = async (fn, during = null) => {
      const was = CX.transcriptFoldsAsync, walks = [];
      let turns = 0, on = true;
      const tick = () => { if (on) { turns++; setImmediate(tick); } };
      setImmediate(tick);
      CX.transcriptFoldsAsync = async (...a) => { walks.push({ keys: a[2].keys.map((k) => k.v), from: Number.isInteger(a[2].from) ? a[2].from : null, turn: turns }); if (during) during(walks.length); return was(...a); };
      try { await fn(); return walks; } finally { on = false; CX.transcriptFoldsAsync = was; }
    };
    const CLS10 = read('src/server/card-lines.js');
    const copy10 = (edits, tag) => { const M = MUT.load('src/server/card-lines.js', edits.reduce((s, [from, to, why]) => anchored(s, from, to, why), CLS10), tag); M.wire({ serverSetting: (k) => (k === 'history.rangeCards' ? true : undefined) }); return M; };
    CL.wire({ serverSetting: (k) => (k === 'history.rangeCards' ? true : undefined) });
    const HIGHEST = ['const from = want ? null : startLine(mm.messages, first);', 'const from = want ? null : mm.messages.reduce((t, m) => Math.max(t, m && Number.isFinite(m.srcLine) ? m.srcLine : -1), -1) + 1 || null;', 'the walk past the highest line known'];   // the release's start, planted back as the RED
    const RELEASE = copy10([HIGHEST, ['const PORTIONS_MAX = 4;', 'const PORTIONS_MAX = 1;', 'one landing a turn\'s end']], 'release-placing');
    // (a) a turn of 400 cards, and the turn after it; (b) 1 200: bounded a turn's end, the rest at the next
    const turnOf = async (M, n, ends) => {
      const h = hub10(), cards = Array.from({ length: n }, (_, i) => h.tool(i)), after = [];
      const walks = await walks10(async () => { for (let e = 0; e < ends; e++) { await M.place(h.session); after.push(cards.filter((c) => Number.isFinite(c.srcLine)).length); } });
      return { after, right: cards.every((c, i) => !Number.isFinite(c.srcLine) || c.srcLine === line10(i)), oldest: cards.findIndex((c) => Number.isFinite(c.srcLine)), ops: h.ops, asked: walks.map((w) => w.keys.length), froms: walks.map((w) => w.from), turns: walks.map((w) => w.turn) };
    };
    const t400 = await turnOf(CL, 400, 1), t400Red = await turnOf(RELEASE, 400, 2), t1200 = await turnOf(CL, 1200, 2);
    const SAMETURN = copy10([['    if (n) await new Promise((r) => setImmediate(r));\n', '', 'the portions without a turn of the loop between them']], 'same-turn');
    const sameTurn = await turnOf(SAMETURN, 400, 1);
    ok(J(t400.after) === J([400]) && t400.right && J(t400.asked) === J([256, 144]) && J(t400.ops) === J([256, 144]) && J(t400.froms) === J([null, null]) && J(t1200.froms) === J([null, null, line10(255), line10(511), line10(767)])
       && J(t400Red.after) === J([256, 256]) && t400Red.right && t400Red.oldest === 144 && t400Red.froms[1] === line10(400),
      `a turn of 400 cards: ${t400.after[0]} have their line at its end, in portions of ${t400.asked.join(' and ')}, one op each, the oldest from the resident's own start (of 1 200 cards the walks begin at the start, the start, then lines ${t1200.froms.slice(2).join(', ')}); RED (the release: the newest 256, the next walk past the highest line known): ${t400Red.after.join(', then ')} — the oldest 144 never`, { t400, t400Red, froms: t1200.froms });
    ok(t400.turns[1] > t400.turns[0] && sameTurn.turns[1] === sameTurn.turns[0] && J(t1200.after) === J([1024, 1200]) && J(t1200.asked) === J([256, 256, 256, 256, 176]) && t1200.right,
      `one portion a turn of the loop (asked in turns ${t400.turns.join(', ')}; RED, no turn between them: ${sameTurn.turns.join(', ')}); bounded: of 1 200 cards ${t1200.after[0]} at the turn's end, the rest at the next (${t1200.asked.join(', ')} asked)`, { t400: t400.turns, sameTurn: sameTurn.turns, t1200 });
    // (b2) 主开发 r15294 (1) (a): after a hub's start the loaded cards hold no line — more than a turn's end asks — and one new turn of 40 ends:
    // its cards have their lines at that very end. RED (the oldest first from the first portion on): none of them
    const afterStart = async (M) => {
      const h = hub10(); for (let i = 0; i < 1100; i++) h.tool(i);
      const turn = Array.from({ length: 40 }, (_, k) => h.tool(1100 + k)), walks = await walks10(() => M.place(h.session));
      return { turn: turn.filter((c, k) => c.srcLine === line10(1100 + k)).length, all: h.mm.messages.filter((m) => Number.isFinite(m.srcLine)).length, asked: walks.map((w) => w.keys.length), firstKey: walks[0].keys[0] };
    };
    const OLDEST = copy10([['const newest = !!run && run.asked.size === 0;', 'const newest = false;', 'the oldest first from the first portion on']], 'oldest-first');
    const as = await afterStart(CL), asRed = await afterStart(OLDEST);
    ok(as.turn === 40 && as.all === 1024 && as.firstKey === 'toolu_e884' && J(as.asked) === J([256, 256, 256, 256]) && asRed.turn === 0 && asRed.all === 1024,
      `1 100 loaded cards with no line and a new turn of 40: ${as.turn} of the turn's cards have their line at its end (${as.all} cards placed, the newest portion asked in the order it is drawn); RED (oldest first): ${asRed.turn}`, { as, asRed });
    // (b3) no portion follows one that was not read. RED (its word unread): the walks go on
    const unread = async (M) => {
      const h = hub10(), was = CX.transcriptFoldsAsync; let n = 0; for (let i = 0; i < 1200; i++) h.tool(i);
      CX.transcriptFoldsAsync = async (...a) => (++n === 2 ? null : was(...a));
      try { const r = await M.place(h.session); return { walks: n, placed: r.placed }; } finally { CX.transcriptFoldsAsync = was; }
    };
    const ur = await unread(CL), urRed = await unread(copy10([["    if (!run.more || r.said === 'not-read' || r.said === 'file-moved') break;", '    if (!run.more) break;', 'the portion\'s word unread']], 'word-unread'));
    ok(ur.walks === 2 && ur.placed === 256 && urRed.walks === 4, `the second walk not read: no third is sent (${ur.walks} walks, ${ur.placed} placed); RED (its word unread): ${urRed.walks}`, { ur, urRed });
    // (c) a card whose record the first walk did not find (not written yet) while the ones after it are placed: the next turn's end reaches it. RED
    // (past the highest line known): never. (主开发 r15902: a call that waits for a person is no such card any more: it learns its line)
    const missedOnce = async (key, fn) => {
      const was = CX.transcriptFoldsAsync;
      CX.transcriptFoldsAsync = async (...x) => { const r = await was(...x), i = x[2].keys.findIndex((k) => k.v === key), lines = { ...r.lines }; delete lines[i]; return { ...r, lines }; };
      try { await fn(); } finally { CX.transcriptFoldsAsync = was; }
    };
    const settled = async (M) => {
      const h = hub10(), [a, b, c] = [0, 1, 2].map((i) => h.tool(i));
      const walks = await walks10(async () => { await missedOnce('toolu_e1', () => M.place(h.session)); await M.place(h.session); });
      return { a: a.srcLine, b: Number.isFinite(b.srcLine) ? b.srcLine : null, c: c.srcLine, from: walks[1] && walks[1].from };
    };
    const HIGH = copy10([HIGHEST], 'highest-line'), se = await settled(CL), seRed = await settled(HIGH);
    ok(J(se) === J({ a: line10(0), b: line10(1), c: line10(2), from: line10(0) }) && J(seRed) === J({ a: line10(0), b: null, c: line10(2), from: line10(3) }),
      `a card the first walk did not find, the cards after it placed: the next turn's end walks from line ${se.from} and places it (line ${se.b}); RED (past the highest line known): from line ${seRed.from}, never placed`, { se, seRed });
    // (c2) 主开发 r15294 (1) (b): two cards of ONE record, the first placed and the second asked later: its walk begins AT that record's line.
    // RED (one past it): never found
    const pairOf = async (M) => {
      const h = hub10(); h.tool(0); h.mm.processLive({ type: 'assistant', uuid: PH, message: PAIR });
      const [x, y] = ['toolu_p1', 'toolu_p2'].map((k) => h.mm.messages.findLast((m) => CL.keyPartOf(m.id) === `t:${k}`));
      const walks = await walks10(async () => { await missedOnce('toolu_p2', () => M.place(h.session)); await M.place(h.session); });
      return { x: x.srcLine, y: Number.isFinite(y.srcLine) ? y.srcLine : null, from: walks[1] && walks[1].from };
    };
    const pr = await pairOf(CL), prRed = await pairOf(copy10([['  return at;\n}\n\n/** ONE LANDING', '  return at === null ? null : at + 1;\n}\n\n/** ONE LANDING', 'one past the line above']], 'one-past'));
    ok(J(pr) === J({ x: line10(N10), y: line10(N10), from: line10(N10) }) && prRed.y === null && prRed.from === line10(N10) + 1, `the second card of a record whose first is placed: the walk begins at that record's line (${pr.from}) and both hold it; RED (one past it): from ${prRed.from}, never placed`, { pr, prRed });
    // (d) a card whose record never lands is asked at three turns' ends, a typed message whose record waits for its queue at 32
    const ghosts = async (M, typed, ends = 5) => {
      const h = hub10(), key = typed ? 'c1a00000-0000-4000-9000-00000000aaaa' : 'toolu_ghost';
      h.tool(0);
      if (typed) { h.mm.processLive({ type: 'user', message: { role: 'user', content: 'and the cellar, later' }, msgId: 'w-z1', timestamp: ts(400), _fromWebui: true }); h.mm.processLive({ type: 'frame_stamp', msg_id: 'w-z1', cli_uuid: key }); }
      else h.mm.processLive({ type: 'assistant', uuid: PH, message: { id: 'msg_ghost', role: 'assistant', content: [{ type: 'tool_use', id: key, name: 'Bash', input: { command: 'ls attic' } }] } });
      const last = [];
      const walks = await walks10(async () => { for (let i = 1; i <= ends; i++) { last.push(h.tool(i)); await M.place(h.session); } });
      return { asked: walks.map((w) => w.keys.includes(key)), froms: walks.map((w) => w.from), placed: last.every((c, i) => c.srcLine === line10(i + 1)) };
    };
    const EVER = copy10([['const MISSES_MAX = 3,', 'const MISSES_MAX = Infinity,', 'a card never found asked for ever']], 'for-ever');
    const gh = await ghosts(CL, false), ghRed = await ghosts(EVER, false), ty = await ghosts(CL, true, 34);
    ok(J(gh.asked) === J([true, true, true, false, false]) && gh.froms[2] === line10(0) && gh.froms[4] === line10(4) && gh.placed && ghRed.asked.every(Boolean) && ghRed.froms[4] === line10(0)
       && ty.asked.length === 34 && ty.asked.slice(0, 32).every(Boolean) && !ty.asked[32] && !ty.asked[33] && ty.placed,
      `a card whose record is not in the file is asked at three turns' ends (${gh.asked.map(Number).join('')}), then the walk's start moves on (lines ${gh.froms.join(', ')}); a typed message at ${ty.asked.filter(Boolean).length} of ${ty.asked.length}, then no more; RED (asked for ever): every walk stays at line ${ghRed.froms[4]}`, { gh, ghRed, ty });
    // (e) a card drawn while the portions run waits for its own turn's end. RED (the last card of this turn's end not kept): asked at once
    const QUEUE10 = 'c1a00000-0000-4000-9000-00000000aaab';
    const queue10 = (h) => {   // a message a person queued: it waits below the last placed card
      h.mm.processLive({ type: 'user', message: { role: 'user', content: 'then the loft' }, msgId: 'w-z2', timestamp: ts(401), _fromWebui: true }); h.mm.processLive({ type: 'frame_stamp', msg_id: 'w-z2', cli_uuid: QUEUE10 });
      const card = h.mm.messages.find((m) => m.uuid === QUEUE10); h.mm._floatMsg(card);
      return card;
    };
    const meanwhile = async (M, queued = false) => { const h = hub10(); for (let i = 0; i < 400; i++) h.tool(i); if (queued) queue10(h); let late = null; const walks = await walks10(() => M.place(h.session), (n) => { if (n === 1) late = h.tool(700); }); const w2 = walks[1].keys.includes('toolu_e700'); await M.place(h.session); return { asked: w2, then: late.srcLine }; };
    const mw = await meanwhile(CL), mwRed = await meanwhile(copy10([['const lastAt = run ? mm.messages.lastIndexOf(run.last) : -1,', 'const lastAt = -1,', 'the last card of this turn\'s end not kept']], 'no-last'));
    ok(mw.asked === false && mw.then === line10(700) && mwRed.asked === true, `a card drawn while the portions run is asked at its own turn's end (line ${mw.then}); RED (no last card kept): in the portion that follows`, { mw, mwRed });
    // …with a queued message waiting below: a card goes ABOVE it, so the last card of this turn's end is the last PLACED one, never the list's
    // last. RED (the list's last card): the late card is asked at once
    const LISTEND = ["last: (mm && typeof mm._lastPlaced === 'function' && mm._lastPlaced()) || null", 'last: mm.messages[mm.messages.length - 1]', 'the list\'s last card as the end'];
    const mq = await meanwhile(CL, true), mqRed = await meanwhile(copy10([LISTEND], 'list-end'), true);
    ok(mq.asked === false && mq.then === line10(700) && mqRed.asked === true, `…and with a queued message waiting below it the same (line ${mq.then}); RED (the list's last card as the end): in the portion that follows`, { mq, mqRed });
    // (e2) a message a person queued, still waiting below the last placed card, spends none of its turns' ends: asked once it took its place.
    // Two rules hold it, each alone enough (it stands below the last placed card; it is owed: owedIds). RED (neither): asked while it waits
    const waiting = async (M) => {
      const h = hub10(); h.tool(0);
      const card = queue10(h);
      const walks = await walks10(async () => { await M.place(h.session); h.mm._landFloat(card, { opens: true }); h.tool(1); await M.place(h.session); });
      return walks.map((w) => w.keys.includes(QUEUE10));
    };
    const UNOWED = ['  for (const m of (mm._afloat || [])) if (m && m.id) out.add(m.id);   // a person\'s message the agent has not read yet\n', '', 'a waiting message is not owed'];
    const wt = await waiting(CL), wtRed = await waiting(copy10([LISTEND, UNOWED], 'waiting-asked'));
    ok(J(wt) === J([false, true]) && J(wtRed) === J([true, true]), `a queued message still waiting below the last card is not asked, and is once it took its place (${J(wt)}); RED (neither rule): ${J(wtRed)}`, { wt, wtRed });
    // (f) THE START (PURE startLine): a person's message says nothing, a line over one a later card holds neither. REDs: each belt left out
    const A = (srcLine) => ({ role: 'assistant', ...(srcLine == null ? {} : { srcLine }) }), QUEUED = [A(5), { role: 'user', srcLine: 50 }, A(null), A(60)], CROSSED = [A(5), A(40), A(null), A(30)];
    const starts = (M) => [M.startLine(QUEUED, 2), M.startLine(CROSSED, 2), M.startLine([A(null), A(9)], 0)];
    const TYPEDCOUNTS = copy10([["c && c.role !== 'user' ? c.srcLine : null", 'c ? c.srcLine : null', 'a person\'s message counted']], 'typed-counts'), NOBELT = copy10([['else if (line < under && (at === null', 'else if ((at === null', 'the later lines not read']], 'no-belt');
    ok(J(starts(CL)) === J([5, 5, null]) && starts(TYPEDCOUNTS)[0] === 50 && starts(NOBELT)[1] === 40, `the walk's start: at the last card above that says something of the file's order (${J(starts(CL))}); REDs: a queued message counted (${starts(TYPEDCOUNTS)[0]}), a line over a later card's (${starts(NOBELT)[1]})`);
  }

} finally { CX.transcriptFoldsAsync = realFolds; }

report();
