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
//   §5 THE WIRING: the turn's end calls the placing from both feeds (the parse's `result` and its device-feed twin)
//   §6 THE HUB's AT-NEED PLACING (src/routes/sessions.js /api/session-card-lines): the named cards placed by their keys read back, each
//      answered with its line and its id after a re-key; a page with no live session here: nothing, said (no page asks it today: r10868)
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
  }

  console.log('§2 THE PLACING (src/server/card-lines.js place)');
  {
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
    const onLines = methodFrom('  _onLinesOp(op) {', '  _rekeyCard(from, to) {'), rekey = methodFrom('  _rekeyCard(from, to) {', '  _onMoveMessage(op) {');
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
  }

  console.log('§6 AT NEED (src/routes/sessions.js /api/session-card-lines)');
  {
    // a jump that meets a card with no line asks ONCE: the hub places it by its key read back (the same placing as the turn's end) and
    // answers {lines: {<asked id>: {id, line}}} — the id after a re-key; a page with no live session here: nothing, said
    const mm = createMessageManager('claude', PREFIX, { threadId: SID });
    mm.processLive({ type: 'user', message: { role: 'user', content: 'find the lantern' }, msgId: 'w-c6', timestamp: ts(10), _fromWebui: true });
    mm.processLive({ type: 'frame_stamp', msg_id: 'w-c6', cli_uuid: U1 });
    const typed = mm.messages[mm.messages.length - 1], asked = typed.id;
    const session = { _normalizer: mm, backend: 'claude', backendSessionId: SID, cwd: CWD, _residentStart: { ino: st.ino, dev: st.dev, byte: byteOf(STAMP_LINE) } };
    const ACTIVE = new Map([[PREFIX, session]]);
    const R = require(path.join(REPO, 'src/routes/sessions.js'));
    R.setup({ activeSessions: ACTIVE, webuiPids: new Set(), refreshWebuiPids: () => { }, createSessionMessages: (sh) => new SS.SessionMessages(sh, undefined, {}), BUFFERS_DIR: path.join(ROOT, 'buffers'), PERMISSION_MODES: [], hosts: null, serverSetting: () => undefined });
    const layer = R.router.stack.find((x) => x.route && x.route.path === '/api/session-card-lines' && x.route.methods && x.route.methods.get);
    const GET = async (query) => { const r = { body: undefined, json(b) { r.body = b; return r; }, status() { return r; }, set() { return r; } }; await layer.route.stack[0].handle({ query }, r); return r.body; };
    const got = layer ? await GET({ sid: PREFIX, ids: asked }) : null, none = layer ? await GET({ sid: 'not-here', ids: asked }) : null;
    ok(!!layer && !!got && J(got.lines) === J({ [asked]: { id: `${PREFIX}:u:${U1}`, line: L(U1) } }) && none && none.said === 'no-session' && J(none.lines) === '{}',
      `at need: the card's own line read back and its re-keyed id answered (${J(got && got.lines)}); a page whose session is not here: nothing, said (${none && none.said})`, { got, none });
  }

} finally { CX.transcriptFoldsAsync = realFolds; }

report();
