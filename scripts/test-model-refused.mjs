#!/usr/bin/env node
// test-model-refused — ROW B-e243 PIECE ONE (lane lg-providers, 主开发 r12727 / r12733): WHERE A HARNESS's OWN STREAM SAYS THE VENDOR
// REFUSED THE CONVERSATION's MODEL for this sign-in with this CLI, the failed turn's message is MARKED (errorKind 'model-refused') so the
// conversation draws ONE plain sentence with the two ways out (src/lib/chat-renderers.js appendModelRefusedCard), the raw words kept.
// FAST, in-process: the descriptors' readers (src/harnesses/model-refusals.js), the harness-neutral core (src/model-refusal.js), the two
// REAL normalizers (Codex's failed task — THE MEASURED CASE, a remote compact task's failure words — and Claude's result error), the
// journal's words, and the card's wiring and its three languages by their text. Each leg with its RED (a copy without the mark, a second
// copy of a pattern, the hook made a non-reader). The card itself, drawn in a live ChatView: the heavy test-turn-truth-ui.
// THE FOLLOW (主开发 r12808, r12813): F3 the Codex reader accepts THE MEASURED RECORD's form and nothing wider (its body parsed whole,
// its status field the number 400, the inner error's code; the subreason the second code; the model where the vendor named it) — a
// person's typed word that the wrapper's own line repeats is no card (the wrapper's REAL lines, read from it); the no-model sentence
// says no more than the vendor did. F4 the Claude journal line is session-brain's ONE consumer (the parse and the
// device feed), a backlog's record not said — by behaviour. F5 a RED for the Claude mark; the model ask's refusal driven on its real road.
// F6 (r12869): ONE refusal through BOTH feeds, in BOTH orders (the REAL parse over a fake pty, the REAL device gate) — exactly one line;
// its RED: the parse's first-seen guard cut in a copy says it twice.
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { verdictOf, gateOf } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${n}`); } else { fail++; console.log(`  ✗ ${n}${e !== undefined ? ` — ${typeof e === 'string' ? e : JSON.stringify(e)}`.slice(0, 600) : ''}`); } };
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const MR = require(REPO + '/src/harnesses/model-refusals.js');
const CORE = require(REPO + '/src/model-refusal.js');
const H = require(REPO + '/src/harnesses');
const MK = mutantCopies('model-refused', REPO);
// THE MEASURED CASE — THE MEASURED RECORD, BYTE FOR BYTE (the incident's window, read by 主开发, r12813): a failed REMOTE COMPACT task's
// words, the CLI's own prefix and the vendor's JSON body to their end — its status field the number 400, the inner error's code and
// subreason, its message naming the model in single quotes. It rides the wrapper's task_failed as its error words, into the normalizer.
const COMPACT_WORDS = `Error running remote compact task: {"type":"error","status":400,"error":{"type":"invalid_request_error","message":"The 'gpt-6.3-astra' model is not supported when using Codex with a ChatGPT account.","code":"model_not_found","subreason":"model_not_in_accessible_catalog"}}`;
const BODY = COMPACT_WORDS.slice(COMPACT_WORDS.indexOf('{'));
/** the measured body with its parts moved (each NOT the measured form unless said) */
const bodyWith = (edit) => { const b = JSON.parse(BODY); edit(b); return `Error running remote compact task: ${JSON.stringify(b)}`; };
// A PERSON's TYPED WORD THAT THE WRAPPER's OWN LINE REPEATS (r12808 F3 (i)) — its two REAL lines, read from the wrapper: an unknown
// response style, a failed command's echo
const WRAP = read('data/bin/codex-chat-wrapper.js');
const fill = (tpl, typed) => (tpl ? tpl.replace(/\$\{(?:want|e\.message)\}/g, typed).replace(/\$\{cmd\}/g, 'review').replace(/\$\{[^}]*\}/g, 'x') : null);
const STYLE_LINE = fill((/emitTaskEvent\('task_failed', \{ error: `(Unknown response style "\$\{want\}"[^`]*)` \}\)/.exec(WRAP) || [])[1], BODY);   // the person typed the WHOLE measured body
const CMD_LINE = fill((/emitTaskEvent\('task_failed', \{ error: `(\/\$\{cmd\} failed: \$\{e\.message\})` \}\)/.exec(WRAP) || [])[1], 'unknown style "model_not_found" (subreason model_not_in_accessible_catalog)');
const failed = (extra) => ({ timestamp: new Date().toISOString(), type: 'event_msg', payload: { type: 'task_failed', ...extra } });
/** a Claude turn's RESULT that is an error (the API's 404 by default) */
const result = (text, extra = {}) => ({ type: 'result', subtype: 'success', is_error: true, api_error_status: 404, num_turns: 1, result: text, session_id: 'c1', ...extra });

console.log('① THE DESCRIPTORS — each harness declares its measured reader, or null (NOT MEASURED)');
{
  const kinds = Object.fromEntries(H.ids().map((id) => [id, H.get(id).refusalOf]));
  ok(kinds.codex === MR.codexRefusalOf && kinds.claude === MR.claudeRefusalOf, 'Codex and Claude declare THEIR readers (src/harnesses/model-refusals.js)', Object.keys(kinds));
  const measured = (id) => id === 'codex' || id === 'claude';
  ok(H.ids().every((id) => measured(id) || ('refusalOf' in H.get(id) && kinds[id] === null)) && H.ids().length >= 5, 'every other built-in (Antigravity, OpenCode, the shell) DECLARES null — NOT MEASURED (no card; their words as today)', Object.keys(kinds));
  let threw = null;
  try { H.register({ id: 'zz-refusal-probe', label: 'ZZ', kind: 'chat', quota: H.NULL_QUOTA, refusalOf: 'not a reader' }); } catch (e) { threw = String(e.message || e); }
  ok(!!threw && /refusalOf must be a function or null/.test(threw), 'the registry REFUSES a refusalOf that is no reader, by name', threw);
  let absentOk = true;
  class ZzNormalizer { constructor(id, opts) { this.got = opts; } }   // a stand-in normalizer: it keeps what the factory handed it
  try { H.register({ id: 'zz-refusal-absent', label: 'ZZ2', kind: 'chat', quota: H.NULL_QUOTA, Normalizer: ZzNormalizer }); } catch (e) { absentOk = false; }
  const N = require(REPO + '/src/normalizers.js');
  const zz = absentOk ? N.createMessageManager('zz-refusal-absent', 'zz') : null;
  ok(!!zz && !(zz.got && 'refusalOf' in zz.got), 'a contributed harness that declares none hands none — NOT MEASURED, the safe default', zz && zz.got);
  ok(N.createMessageManager('codex', 'h1')._refusalOf === H.get('codex').refusalOf && N.createMessageManager('claude', 'h2')._refusalOf === H.get('claude').refusalOf,
    'THE DESCRIPTOR HANDS ITS READER IN: the registry\'s own factory (src/normalizers.js) gives each normalizer its harness\'s refusalOf');
  ok(!/require\(/.test(read('src/model-refusal.js')), 'the core requires NOTHING — no registry asked from a file the normalizers load (r12743 (p2))');
}

console.log('② CODEX — THE MEASURED FORM AND NOTHING WIDER (r12813): the body parsed whole, status the number 400, the inner error\'s code');
{
  const R = (x) => MR.codexRefusalOf(x);
  const both = R({ error: COMPACT_WORDS });
  ok(!!both && JSON.stringify(both) === JSON.stringify({ codes: ['model_not_found', 'model_not_in_accessible_catalog'], model: 'gpt-6.3-astra' }),
    'THE MEASURED RECORD → refused: the code, the subreason beside it (the second code), the model its message names (rules 1 to 3)', both);
  const codeOnly = R({ error: bodyWith((b) => { delete b.error.subreason; }) }), otherMsg = R({ error: bodyWith((b) => { b.error.message = 'This model is not available.'; }) });
  ok(JSON.stringify(codeOnly) === JSON.stringify({ codes: ['model_not_found'], model: 'gpt-6.3-astra' }) && !!otherMsg && otherMsg.model === null && otherMsg.codes.length === 2,
    'the code without its subreason → the one code; a message not of the measured form → no model claimed (the «asked for» sentence)', { codeOnly, otherMsg });
  ok(!!STYLE_LINE && STYLE_LINE.includes(`Unknown response style "${BODY}"`) && !!CMD_LINE && /^\/review failed: /.test(CMD_LINE) && R({ error: STYLE_LINE }) === null && R({ error: CMD_LINE }) === null,
    'F3 (i): a person\'s typed word in the wrapper\'s OWN lines — its real unknown-style line holding the WHOLE measured body, its failed-command echo — → NONE', { STYLE_LINE, CMD_LINE });
  const wider = {
    'status in words': 'unexpected status 400 Bad Request: {"error":{"code":"model_not_found"}}',
    'status a string': bodyWith((b) => { b.status = '400'; }),
    'status 404': bodyWith((b) => { b.status = 404; }),
    'no status field': bodyWith((b) => { delete b.status; }),
    'the code outside the inner object': bodyWith((b) => { b.code = b.error.code; b.error.code = 'invalid_request_error'; }),
    'the code under another key': bodyWith((b) => { b.error.code = 'invalid_request_error'; b.error.subreason = 'model_not_found'; }),
    'the subreason alone beside another code': bodyWith((b) => { b.error.code = 'other_code'; }),
    'words cut short': COMPACT_WORDS.slice(0, -2),
    'words after the body': `${COMPACT_WORDS} (retrying)`,
    'a code inside a longer word': bodyWith((b) => { b.error.code = 'model_not_foundx'; }),
  };
  const gave = Object.entries(wider).filter(([, w]) => R({ error: w }) !== null).map(([k]) => k);
  ok(gave.length === 0 && R({ error: 'stream error', codexErrorInfo: { other: { code: 'model_not_in_accessible_catalog' } } }) === null && R({ error: 'model_not_found' }) === null && R(null) === null && R(COMPACT_WORDS) === null,
    `nothing wider — NONE for each of ${Object.keys(wider).length}: ${Object.keys(wider).join('; ')}; a code in codexErrorInfo alone, a bare word, no record (rule 4: a cut body makes no card at all)`, gave);
}

console.log('③ THE MEASURED CASE — a remote COMPACT task\'s failure: the REAL Codex normalizer marks its message; its words kept; nothing started');
{
  const { CodexMessageManager } = require(REPO + '/src/codex-message-manager.js');
  const { createMessageManager } = require(REPO + '/src/normalizers.js');
  const viaFactory = { make: (id) => createMessageManager('codex', id) };
  const handed = (Mgr) => ({ make: (id) => new Mgr(id, { refusalOf: MR.codexRefusalOf }) });
  const run = (M, payload) => { const mm = M.make('mr-' + Math.random().toString(36).slice(2)); const ops = []; mm.onOp((o) => ops.push(o)); mm.processLive(failed(payload)); return ops; };
  const ops = run(viaFactory, { error: COMPACT_WORDS });
  const sys = ops.filter((o) => o.op === 'create' && o.message.role === 'system').map((o) => o.message);
  ok(sys.length === 1 && sys[0].status === 'error' && sys[0].errorKind === 'model-refused' && JSON.stringify(sys[0].refusal) === JSON.stringify({ codes: ['model_not_found', 'model_not_in_accessible_catalog'], model: 'gpt-6.3-astra' }),
    'THE MEASURED RECORD through the REAL normalizer → ONE error message marked model-refused, its two codes and the model the vendor named (its card stands)', sys[0]);
  ok(sys[0].content[0].text === `Error: ${COMPACT_WORDS}`, 'its words are its content unchanged (the card draws them under «Details», never alone)');
  ok(ops.filter((o) => o.op === 'create').length === 1, 'NOTHING STARTED: the one message is all it makes (no retry, no turn, no model chosen)', ops.map((o) => o.op));
  const other = run(viaFactory, { error: bodyWith((b) => { b.status = 500; b.error = { type: 'server_error', message: 'The server had an error.' }; }) }).filter((o) => o.op === 'create').map((o) => o.message);
  const unhanded = run({ make: (id) => new CodexMessageManager(id) }, { error: COMPACT_WORDS }).filter((o) => o.op === 'create').map((o) => o.message);
  ok(unhanded.length === 1 && !unhanded[0].errorKind, 'a normalizer handed no reader marks nothing (the reader is the descriptor\'s, never a guess of its own)', unhanded[0]);
  ok(other.length === 1 && !other[0].errorKind && !('refusal' in other[0]), 'another failure stays the plain error line (no mark)', other[0]);
  const typed = run(viaFactory, { error: STYLE_LINE }).filter((o) => o.op === 'create').map((o) => o.message);
  ok(typed.length === 1 && !typed[0].errorKind && typed[0].content[0].text === `Error: ${STYLE_LINE}`, 'F3 LEG: the wrapper\'s line repeating a person\'s typed word, through the REAL normalizer → its plain error line, NO card', typed[0]);
  const ANCHOR = "          markRefusal(msg, refusal);\n";
  const Cut = MK.load('src/codex-message-manager.js', anchored(read('src/codex-message-manager.js'), ANCHOR, '', 'the mark cut'), 'no-mark').CodexMessageManager;
  const red = run(handed(Cut), { error: COMPACT_WORDS }).filter((o) => o.op === 'create').map((o) => o.message);
  ok(red.length === 1 && !red[0].errorKind, 'RED (the mark cut, in a copy): the compact\'s refusal is the raw error line alone — the incident\'s window', red[0]);
  // 主开发 r13471 B3 (narrow): ONE REFUSAL, ONE CARD — the wrapper's two reports of one failed turn (the app-server's error notification,
  // then the turn's end), each a task_failed: known as one turn's by no task_started between them and the same model named
  const seq = (M, recs) => { const mm = M.make('mr-' + Math.random().toString(36).slice(2)); const ops = []; mm.onOp((o) => ops.push(o)); for (const r of recs) mm.processLive(r); return ops.filter((o) => o.op === 'create' && o.message.status === 'error').map((o) => o.message); };
  const started = (id) => ({ timestamp: new Date().toISOString(), type: 'event_msg', payload: { type: 'task_started', turn_id: id } });
  const twice = seq(viaFactory, [started('t1'), failed({ error: COMPACT_WORDS }), failed({ turn_id: 't1', error: COMPACT_WORDS })]);
  const nextTurn = seq(viaFactory, [started('t1'), failed({ error: COMPACT_WORDS }), started('t2'), failed({ turn_id: 't2', error: COMPACT_WORDS })]);
  const thenOther = seq(viaFactory, [started('t1'), failed({ error: COMPACT_WORDS }), failed({ turn_id: 't1', error: 'stream disconnected before completion' })]);
  const AGAIN = "        const again = !!refusal && !!this._refusedTurn && this._refusedTurn.model === refusal.model;\n";
  const NoSkip = MK.load('src/codex-message-manager.js', anchored(read('src/codex-message-manager.js'), AGAIN, "        const again = false;\n", 'the second report drawn again'), 'no-one-card').CodexMessageManager;
  const redTwice = seq(handed(NoSkip), [started('t1'), failed({ error: COMPACT_WORDS }), failed({ turn_id: 't1', error: COMPACT_WORDS })]);
  ok(twice.length === 1 && twice[0].errorKind === 'model-refused' && nextTurn.filter((m) => m.errorKind === 'model-refused').length === 2 && thenOther.length === 2 && thenOther[0].errorKind === 'model-refused' && !thenOther[1].errorKind && redTwice.length === 2,
    'r13471 B3: ONE REFUSAL, ONE CARD — the wrapper\'s two reports of one failed turn (its error notification, then its end) draw ONE card (no turn started between them, the same model named); a refusal in the NEXT turn is its own card; another failure after it is drawn as before (not measured); RED (a copy that draws the second report again): two cards', { twice: twice.length, nextTurn: nextTurn.length, thenOther: thenOther.map((m) => m.errorKind || 'plain'), redTwice: redTwice.length });
  // 主开发 r13556: THE MARK CLEARS AT EVERY NEW ATTEMPT the reader can see — the person's own message, a compaction start (neither has a
  // turn start in front of it; the refusal this card was built for was met at a compaction): a second refusal after either is its own card
  const said = (text) => ({ timestamp: new Date().toISOString(), type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text }] } });
  const compactStart = () => ({ timestamp: new Date().toISOString(), type: 'event_msg', payload: { type: 'compact_started' } });
  const refusedOf = (ms) => ms.filter((m) => m.errorKind === 'model-refused').length;
  const afterMsg = seq(viaFactory, [started('t1'), failed({ error: COMPACT_WORDS }), said('try again'), failed({ error: COMPACT_WORDS })]);
  const afterCompact = seq(viaFactory, [started('t1'), failed({ error: COMPACT_WORDS }), compactStart(), failed({ error: COMPACT_WORDS })]);
  const CMM = read('src/codex-message-manager.js');
  const TipForm = MK.load('src/codex-message-manager.js', anchored(anchored(CMM, "    if (msg.role === 'user') this._refusedTurn = null;   // 主开发 r13556: the person's own message is a new attempt — a refusal after it is its own card\n", '', 'the message road cut'),
    "    if (type === 'compact_started') this._refusedTurn = null;   // 主开发 r13556: a compaction is a new attempt (the refusal this card was built for was MET AT ONE)\n", '', 'the compaction road cut'), 'mark-at-turn-start-only').CodexMessageManager;
  const redMsg = seq(handed(TipForm), [started('t1'), failed({ error: COMPACT_WORDS }), said('try again'), failed({ error: COMPACT_WORDS })]);
  const redCompact = seq(handed(TipForm), [started('t1'), failed({ error: COMPACT_WORDS }), compactStart(), failed({ error: COMPACT_WORDS })]);
  ok(refusedOf(afterMsg) === 2 && refusedOf(afterCompact) === 2 && refusedOf(redMsg) === 1 && refusedOf(redCompact) === 1,
    'r13556: THE ONE-CARD MARK CLEARS AT EVERY NEW ATTEMPT — a refusal, then the person\'s own message (or a compaction start), then a second refusal with no turn start between: TWO cards (never a failed act that reaches nobody); RED (the tip\'s form: the mark cleared at a turn start alone): the second vanishes', { afterMsg: refusedOf(afterMsg), afterCompact: refusedOf(afterCompact), redMsg: refusedOf(redMsg), redCompact: refusedOf(redCompact) });
}

console.log('④ CLAUDE — THE recogniser the model ask stands on, ONE copy: the tree\'s measured note at CLI 2.1.321 (its probe file is not in the tree)');
{
  const { createMessageManager } = require(REPO + '/src/normalizers.js');
  const fresh = () => { const mm = createMessageManager('claude', 'mr-c' + Math.random().toString(36).slice(2)); const ops = []; mm.onOp((o) => ops.push(o)); return { mm, ops }; };
  let { mm, ops } = fresh();
  mm.processLive(result("There's an issue with the selected model (claude-nope-9). It may not exist or you may not have access to it."));
  let sys = ops.filter((o) => o.op === 'create' && o.message.role === 'system').map((o) => o.message);
  ok(sys.length === 1 && sys[0].errorKind === 'model-refused' && JSON.stringify(sys[0].refusal) === JSON.stringify({ codes: ['http-404'], model: 'claude-nope-9' }), 'the API\'s 404 naming the model → marked, the model its words name carried', sys[0]);
  ({ mm, ops } = fresh());
  mm.processLive(result('API Error: 404 not_found'));
  mm.processLive(result("There's an issue with the selected model (x)", { api_error_status: 400 }));
  mm.processLive(result('Prompt is too long', { api_error_status: undefined }));
  sys = ops.filter((o) => o.op === 'create' && o.message.role === 'system').map((o) => o.message);
  ok(sys.length === 3 && !sys[0].errorKind && !sys[1].errorKind && sys[2].errorKind === 'prompt-too-long', 'a 404 without those words, the words on a 400, a full context → no refusal (prompt-too-long keeps its own card)', sys.map((m) => m.errorKind || null));
  // F5: THE CLAUDE MARK's RED — the mark cut in a copy of the normalizer, the reader still handed in: the 404 is the raw error line alone
  const MARK = "      else markRefusal(msg, refusalBy(this._refusalOf, raw));   // B-e243 (lane lg-providers, 主开发 r12733): the API's 404 naming the model — its card\n";
  const CutMM = MK.load('src/message-manager.js', anchored(read('src/message-manager.js'), MARK, '', 'the Claude mark cut'), 'no-claude-mark').MessageManager;
  const cut = new CutMM('mr-cut', { refusalOf: MR.claudeRefusalOf }), cutOps = []; cut.onOp((o) => cutOps.push(o));
  cut.processLive(result("There's an issue with the selected model (claude-nope-9). It may not exist or you may not have access to it."));
  const cutSys = cutOps.filter((o) => o.op === 'create' && o.message.role === 'system').map((o) => o.message);
  ok(cutSys.length === 1 && cutSys[0].status === 'error' && !cutSys[0].errorKind && !('refusal' in cutSys[0]), 'RED (the Claude mark cut, in a copy): the 404 naming the model is the raw error line alone', cutSys[0]);
  // ONE COPY: the model ask stands on the SAME recogniser (its pattern written nowhere else in src/)
  const ask = read('src/server/model-ask.js');
  const copies = ['src/server/model-ask.js', 'src/harnesses/model-refusals.js', 'src/message-manager.js', 'src/model-refusal.js'].filter((f) => read(f).includes('issue with the selected model \\('));
  ok(gateOf(ask.includes("require('../harnesses/model-refusals.js')")) && verdictOf(ask.includes('selectedModelRefused(rec)')) && JSON.stringify(copies) === '["src/harnesses/model-refusals.js"]',
    'the model ask asks THE one recogniser; its pattern is written once (src/harnesses/model-refusals.js)', copies);
  // F5: THE MODEL ASK's REFUSAL ON ITS REAL ROAD — the conversation's own pick (the field the ask reads), the 404 naming it: told once,
  // written once; again: not told; a 404 naming ANOTHER model: not told (the recogniser is the one copy above)
  const MA = require(REPO + '/src/server/model-ask.js');
  const s = { id: 'w', backend: 'claude', sockName: 'cw-w', _pickedModel: 'claude-nope-9' }, writes = [];
  const io = { readSessionMeta: () => ({}), writeSessionMeta: (id, meta) => { writes.push(meta); } };
  const said = (rec) => { try { return MA.noteRefusal(s, rec, io); } catch (e) { return String(e.message || e); } };
  const first = said(result("There's an issue with the selected model (claude-nope-9)")), again = said(result("There's an issue with the selected model (claude-nope-9)"));
  const s2 = { id: 'w2', backend: 'claude', sockName: 'cw-w2', _pickedModel: 'claude-other-1' };
  let otherTold = null; try { otherTold = MA.noteRefusal(s2, result("There's an issue with the selected model (claude-nope-9)"), io); } catch (e) { otherTold = String(e.message || e); }
  ok(first === true && s._askRefused === 'claude-nope-9' && writes.length === 1 && again === false && otherTold === false && !s2._askRefused,
    'the model ask\'s own refusal answers through it on its real road: the pick refused → told once and written once; again → not told; a 404 naming another model → not told', { first, again, otherTold, writes: writes.length, refused: s._askRefused });
}

console.log('⑤ THE CORE — a reader is kept to its shape; the journal names codes and the machine\'s id, never the vendor\'s words');
{
  ok(CORE.refusalBy(() => { throw new Error('x'); }, {}) === null && CORE.refusalBy(() => ({ codes: [] }), {}) === null && CORE.refusalBy(() => ({ codes: ['ok', 'bad code with spaces'] }), {}).codes.length === 1 && CORE.refusalBy(null, {}) === null,
    'a reader that throws, an empty answer, an odd code, no reader → none (the odd code dropped)');
  const line = CORE.refusalLine({ sessionId: 'sess-1', hostId: 'h-dev7', codes: ['model_not_found'] });
  ok(/conversation sess-1 on machine h-dev7/.test(line) && /model_not_found/.test(line) && !/invalid_request_error|not available\./.test(line) && /nothing was started/.test(line), 'the journal\'s line: the conversation, the machine by its id, the codes — never the vendor\'s words', line);
  const ce = read('src/server/stdout/codex-events.js'), cs = read('src/server/stdout/claude-stream-json.js');
  ok(gateOf(ce.includes('!recordIsLate?.(session, msg)) {')) && verdictOf(ce.includes("try { const r = refusalBy(codexRefusalOf, msg.payload); if (r) console.warn(refusalLine(")),
    'Codex: the hub says it ONCE where the failed task arrives, a backlog\'s record not said — by the core\'s line');
  // F4 (r12808): CLAUDE's LINE IS session-brain's ONE CONSUMER, fed by the parse AND the device stream, a backlog's record not said — BY
  // BEHAVIOUR (the real create, its late rule handed in as the engine's)
  const SB = require(REPO + '/src/server/session-brain.js');
  const brain = SB.create({ engine: { recordIsLate: (sess, m) => m.late === true } });
  const warned = [], wasWarn = console.warn; console.warn = (...a) => { warned.push(a.join(' ')); };
  const sess = { host: 'h-dev7' }, r404 = (extra = {}) => result("There's an issue with the selected model (claude-nope-9)", extra);
  let live, late, plain, viaDevice;
  try {
    live = brain.noteModelRefusal(sess, 'w-mr', r404()); const nLive = warned.length;
    late = brain.noteModelRefusal(sess, 'w-mr', r404({ late: true })); plain = brain.noteModelRefusal(sess, 'w-mr', result('API Error: 404 not_found'));
    brain.claudeSideEffects(sess, 'w-dev', r404({ uuid: 'u-dev' })); viaDevice = warned.slice(nLive).filter((l) => /^\[models\] /.test(l));
  } finally { console.warn = wasWarn; }
  const lines = warned.filter((l) => /^\[models\] conversation /.test(l));
  ok(live === true && late === false && plain === false && lines.length === 2 && /conversation w-mr on machine h-dev7/.test(lines[0]) && /\(http-404\)/.test(lines[0]) && !/selected model/.test(lines.join('\n')) && viaDevice.length === 1 && /conversation w-dev/.test(viaDevice[0]),
    'F4: the Claude line is said by session-brain\'s ONE consumer — a live 404 naming the model once, a backlog\'s record (late) NOT, another 404 not; the device feed (claudeSideEffects) says it through the SAME consumer; never the vendor\'s words', warned);
  ok(gateOf(cs.includes("if (firstSeen && msg.type === 'result' && msg.is_error === true) { try { brainRef?.noteModelRefusal?.(session, id, msg); }")) && !/refusalBy\(|refusalLine\(/.test(cs) && verdictOf(read('src/server/session-brain.js').includes("if (msg.type === 'result' && msg.is_error === true) { try { noteModelRefusal(session, sid, msg); } catch { } }")),
    'F4: the parse hands an ERROR result it saw FIRST to the consumer (no inline journal line left in the parse block; a plain turn end handed to nothing); claudeSideEffects calls the SAME one');
}

console.log('⑤b F6 (r12869) — ONE refusal through BOTH feeds, in BOTH orders: exactly ONE journal line (the first-seen guard)');
{
  // the REAL parse (src/server/stdout/claude-stream-json.js attach over a fake pty) and the REAL device door (server.js: a record goes to
  // claudeSideEffects only where sbSeenFirst says it is first) on ONE session; the same refusal (one uuid) delivered by both feeds
  const { createMessageManager } = require(REPO + '/src/normalizers.js');
  const SB = require(REPO + '/src/server/session-brain.js');
  const SID = 'e2e00000-0000-4000-8000-0000000000e3';
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const csSrc = read('src/server/stdout/claude-stream-json.js');
  const linesOf = async (consumer, order) => {
    const brain = SB.create({ engine: {}, applyTaskToolUpdate() {}, updateSessionTodos() {}, getUsageHistory: () => null });
    const engine = { _vsuPending: new Map(), resolveUsageKey: () => '__global__', usageEstimator: { noteLive() {} }, modelsMatch: () => false, servedDefinesModel: () => false, rerouteAnnouncedBy: () => null };
    for (const part of (/const \{([^}]*)\} = engine;/.exec(csSrc) || ['', ''])[1].split(',')) {
      const name = part.split(':')[0].replace(/\/\/.*$/, '').trim();
      if (/^[A-Za-z_$][\w$]*$/.test(name) && !(name in engine)) engine[name] = () => {};
    }
    const activeSessions = new Map();
    const { attach } = consumer.create({ activeSessions, engine, CLAUDE_STREAM_TYPES: new Set(['system', 'assistant', 'user', 'result']), _seenStreamTypes: new Set(),
      USAGE_SCANNER_PATH: path.join(os.tmpdir(), 'vs-mr-none'), checkClaudeGoalStatus() {}, noteModelSeen() {}, sbSeenFirst: brain.sbSeenFirst, hosts: null, usageHistory: null, pagesRef: { current: null }, brainRef: brain });
    const helpers = { feedLive: (x, m) => { x._normalizer?.processLive(m); }, broadcastToSession() {}, broadcastActiveSessions() {}, readSessionMeta: () => ({}), writeSessionMeta() {},
      updateSessionTodos() {}, applyTaskToolUpdate() {}, emitTaskListTodos() {} };
    const s = { mode: 'chat', backend: 'claude', name: 'mr2', cwd: os.tmpdir(), host: null, claudeSessionId: SID, backendSessionId: SID, sockName: 'cw-mr2', buffer: '', createdAt: Date.now() };
    s._normalizer = createMessageManager('claude', 'w-mr2');
    activeSessions.set('w-mr2', s);
    const h = { data: null, onData(cb) { h.data = cb; }, onExit() {} };
    const said = [], warn = console.warn, log = console.log; console.warn = (...a) => { said.push(a.join(' ')); }; console.log = () => {};
    try {
      attach(s, 'w-mr2', h, helpers);
      h.data(JSON.stringify({ session_id: SID, type: 'system', subtype: 'init', cwd: os.tmpdir(), model: 'claude-nope-9', tools: [], claude_code_version: '2.1.321', uuid: 'u-init' }) + '\n'); await sleep(20);
      const refused = result("There's an issue with the selected model (claude-nope-9). It may not exist or you may not have access to it.", { session_id: SID, uuid: 'u-refused-1' });
      const device = () => { const m = { ...refused }; if (brain.sbSeenFirst(s, m)) brain.claudeSideEffects(s, 'w-mr2', m); };
      const parse = async () => { h.data(JSON.stringify(refused) + '\n'); await sleep(20); };
      if (order === 'device-first') { device(); await parse(); } else { await parse(); device(); }
    } finally { console.warn = warn; console.log = log; }
    return said.filter((l) => /^\[models\] conversation /.test(l));
  };
  const CS = require(REPO + '/src/server/stdout/claude-stream-json.js');
  const devFirst = await linesOf(CS, 'device-first'), parseFirst = await linesOf(CS, 'parse-first');
  ok(devFirst.length === 1 && parseFirst.length === 1 && /\(http-404\)/.test(devFirst[0] || '') && /\(http-404\)/.test(parseFirst[0] || ''),
    'F6: the same refusal through BOTH feeds — the device feed ahead, or the parse ahead — says exactly ONE journal line', { devFirst, parseFirst });
  const GUARD = "          if (firstSeen && msg.type === 'result' && msg.is_error === true) { try { brainRef?.noteModelRefusal?.(";
  const Off = MK.load('src/server/stdout/claude-stream-json.js', anchored(csSrc, GUARD, "          if (msg.type === 'result' && msg.is_error === true) { try { brainRef?.noteModelRefusal?.(", 'the first-seen guard off'), 'no-first-seen');
  const redDev = await linesOf(Off, 'device-first');
  ok(redDev.length === 2, 'F6 RED (the parse\'s first-seen guard cut, in a copy): the device feed ahead and the parse after say ONE refusal TWICE', redDev);
}

console.log('⑥ THE CARD — one sentence, two existing doors, the raw words under «Details»; three languages (its drawing: test-turn-truth-ui)');
{
  const cr = read('src/lib/chat-renderers.js'), cv = read('src/lib/chat-view.js');
  ok(gateOf(cr.includes("      if (msg.errorKind === 'model-refused') {   // B-e243\n        const el = this.appendModelRefusedCard(text, msg.refusal || null);")) && verdictOf(cr.includes('appendModelRefusedCard(text, refusal = null) {')),
    'the error branch draws the card for a marked message (beside prompt-too-long)');
  ok(gateOf(cr.includes('app._showAgentsFor(hostId)')) && gateOf(cr.includes('this._onOpenModelPicker() === true')) && gateOf(cr.includes("techFoldHtml([String(text || '')], { summary: 'details', mono: true, className: 'chat-refused-raw' })")) && verdictOf(cv.includes("querySelector('.chat-status-model'); if (!m) return false; m.click(); return true;")),
    'its doors are the page\'s own: Manage agents at that machine (_showAgentsFor), the conversation\'s model picker (the status bar\'s click); the words as TEXT');
  const card = cr.slice(cr.indexOf('appendModelRefusedCard(text, refusal = null) {'), cr.indexOf('// ── Code block helpers'));
  // F2 (r12808): ITS OWN CLASSES — the compaction's resolver reads .chat-ctx-full alone; the refused card wears none of its classes (its
  // drawing beside a resolved context-full card: test-turn-truth-ui)
  const resolver = cr.slice(cr.indexOf('resolveContextFullCards({'), cr.indexOf('resolveContextFullCards({') + 400);
  ok(gateOf(resolver.includes("querySelectorAll?.('.chat-ctx-full')")) && card.length > 400 && !card.includes('chat-ctx-full') && verdictOf(card.includes('<div class="chat-system chat-model-refused">')),
    'F2: the card wears its OWN classes — none the compaction\'s resolver dims and strikes (.chat-ctx-full)');
  ok(card.length > 400 && gateOf(card.includes("app.hostName(hostId)")) && gateOf(card.includes('app._ensureHostNames()')) && !card.includes('_hostsData'), 'the machine is named through App\'s own accessor (hostName), said again once App has the names — never a list read behind App');
  ok(verdictOf(cr.includes("t('There is no model picker in this window — nothing opened.')")) && cr.includes("if (opened || el.querySelector('.chat-refused-nopicker')) return;"), 'r12743 NO SILENT PRESS: a «Choose a model» that opened nothing says so, once (its drawing: test-turn-truth-ui)');
  const ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js');
  const keys = [...cr.matchAll(/t\('([^']*(?:vendor answered|Update the CLI|Choose a model|Update door|the update of it|no model picker)[^']*)'/g)].map((m) => m[1]);
  const missing = keys.filter((k) => !ZH.includes(JSON.stringify(k) + ':') || !JA.includes(JSON.stringify(k) + ':'));
  ok(keys.length === 8 && missing.length === 0, `the card's ${keys.length} sentences each have their zh and ja (three languages)`, missing);
  ok(keys.every((k) => !/version|newer|older/i.test(k)), 'the words say what the vendor answered — never that it gates a model by the CLI\'s version', keys.filter((k) => /version|newer|older/i.test(k)));
  ok(keys.includes('On {machine}, the vendor answered that the model it was asked for is not available to this sign-in with this CLI.') && keys.every((k) => !/conversation/i.test(k)),
    'F3 (ii): where no model is named the sentence claims no more than the vendor said — «the model it was asked for», never whose (no «this conversation\'s model»)', keys);
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
