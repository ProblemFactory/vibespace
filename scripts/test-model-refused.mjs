#!/usr/bin/env node
// test-model-refused — ROW B-e243 PIECE ONE (lane lg-providers, 主开发 r12727 / r12733): WHERE A HARNESS's OWN STREAM SAYS THE VENDOR
// REFUSED THE CONVERSATION's MODEL for this sign-in with this CLI, the failed turn's message is MARKED (errorKind 'model-refused') so the
// conversation draws ONE plain sentence with the two ways out (src/lib/chat-renderers.js appendModelRefusedCard), the raw words kept.
// FAST, in-process: the descriptors' readers (src/harnesses/model-refusals.js), the harness-neutral core (src/model-refusal.js), the two
// REAL normalizers (Codex's failed task — THE MEASURED CASE, a remote compact task's failure words — and Claude's result error), the
// journal's words, and the card's wiring and its three languages by their text. Each leg with its RED (a copy without the mark, a second
// copy of a pattern, the hook made a non-reader). The card itself, drawn in a live ChatView: the heavy test-turn-truth-ui.
import './scratch.mjs';
import fs from 'node:fs';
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
// THE MEASURED CASE (主开发 r12727): a 400 at a remote COMPACT task, its codes model_not_found and model_not_in_accessible_catalog. The
// wrapper says a failed /compact as «/compact failed: <the error's message>» on a task_failed (data/bin/codex-chat-wrapper.js); a failed
// turn carries the error's message and its codexErrorInfo. The words around the codes here are a stand-in: the codes are what is measured.
const COMPACT_WORDS = '/compact failed: unexpected status 400 Bad Request: {"error":{"message":"The model is not available.","type":"invalid_request_error","code":"model_not_found","details":["model_not_in_accessible_catalog"]}}';
const failed = (extra) => ({ timestamp: new Date().toISOString(), type: 'event_msg', payload: { type: 'task_failed', ...extra } });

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

console.log('② CODEX — the two measured codes, as whole tokens in the failed task\'s words or its codexErrorInfo');
{
  const R = (x) => MR.codexRefusalOf(x);
  const both = R({ error: COMPACT_WORDS });
  ok(!!both && JSON.stringify(both.codes) === JSON.stringify(['model_not_found', 'model_not_in_accessible_catalog']) && both.model === null, 'the compact\'s failure words carry BOTH codes → refused (no model named: its words name none)', both);
  ok(JSON.stringify((R({ error: 'stream error', codexErrorInfo: { other: { code: 'model_not_in_accessible_catalog' } } }) || {}).codes) === '["model_not_in_accessible_catalog"]', 'a code in the failed turn\'s codexErrorInfo alone → refused');
  ok(R({ error: 'model_not_foundx and xmodel_not_found' }) === null && R({ error: 'unexpected status 400: invalid_request_error' }) === null && R({ error: 'usage_limit_exceeded' }) === null && R(null) === null && R('model_not_found') === null,
    'a code inside a longer word, another 400, a usage wall, no record → NONE (never a guess)');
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
  ok(sys.length === 1 && sys[0].status === 'error' && sys[0].errorKind === 'model-refused' && JSON.stringify(sys[0].refusal) === JSON.stringify({ codes: ['model_not_found', 'model_not_in_accessible_catalog'] }),
    'the compact\'s failed task → ONE error message marked model-refused with its codes (its card stands)', sys[0]);
  ok(sys[0].content[0].text === `Error: ${COMPACT_WORDS}`, 'its words are its content unchanged (the card draws them under «Details», never alone)');
  ok(ops.filter((o) => o.op === 'create').length === 1, 'NOTHING STARTED: the one message is all it makes (no retry, no turn, no model chosen)', ops.map((o) => o.op));
  const other = run(viaFactory, { error: 'unexpected status 500 Internal Server Error' }).filter((o) => o.op === 'create').map((o) => o.message);
  const unhanded = run({ make: (id) => new CodexMessageManager(id) }, { error: COMPACT_WORDS }).filter((o) => o.op === 'create').map((o) => o.message);
  ok(unhanded.length === 1 && !unhanded[0].errorKind, 'a normalizer handed no reader marks nothing (the reader is the descriptor\'s, never a guess of its own)', unhanded[0]);
  ok(other.length === 1 && !other[0].errorKind && !('refusal' in other[0]), 'another failure stays the plain error line (no mark)', other[0]);
  const ANCHOR = "        markRefusal(msg, refusalBy(this._refusalOf, event));\n";
  const Cut = MK.load('src/codex-message-manager.js', anchored(read('src/codex-message-manager.js'), ANCHOR, '', 'the mark cut'), 'no-mark').CodexMessageManager;
  const red = run(handed(Cut), { error: COMPACT_WORDS }).filter((o) => o.op === 'create').map((o) => o.message);
  ok(red.length === 1 && !red[0].errorKind, 'RED (the mark cut, in a copy): the compact\'s refusal is the raw error line alone — the incident\'s window', red[0]);
}

console.log('④ CLAUDE — THE recogniser the model ask stands on, ONE copy: the tree\'s measured note at CLI 2.1.321 (its probe file is not in the tree)');
{
  const { createMessageManager } = require(REPO + '/src/normalizers.js');
  const result = (text, extra = {}) => ({ type: 'result', subtype: 'success', is_error: true, api_error_status: 404, num_turns: 1, result: text, session_id: 'c1', ...extra });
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
  // ONE COPY: the model ask stands on the SAME recogniser (its pattern written nowhere else in src/)
  const ask = read('src/server/model-ask.js');
  const copies = ['src/server/model-ask.js', 'src/harnesses/model-refusals.js', 'src/message-manager.js', 'src/model-refusal.js'].filter((f) => read(f).includes('issue with the selected model \\('));
  ok(gateOf(ask.includes("require('../harnesses/model-refusals.js')")) && verdictOf(ask.includes('selectedModelRefused(rec)')) && JSON.stringify(copies) === '["src/harnesses/model-refusals.js"]',
    'the model ask asks THE one recogniser; its pattern is written once (src/harnesses/model-refusals.js)', copies);
  const MA = require(REPO + '/src/server/model-ask.js');
  const s = { id: 'w', backend: 'claude', model: 'claude-nope-9', _askModel: 'claude-nope-9' };
  let told = null; try { told = MA.noteRefusal(s, result("There's an issue with the selected model (claude-nope-9)"), { readSessionMeta: () => ({}), writeSessionMeta: () => { } }); } catch (e) { told = String(e.message || e); }
  ok(typeof told === 'boolean', 'the model ask\'s own refusal still answers through it (true or false, never a throw)', told);
}

console.log('⑤ THE CORE — a reader is kept to its shape; the journal names codes and the machine\'s id, never the vendor\'s words');
{
  ok(CORE.refusalBy(() => { throw new Error('x'); }, {}) === null && CORE.refusalBy(() => ({ codes: [] }), {}) === null && CORE.refusalBy(() => ({ codes: ['ok', 'bad code with spaces'] }), {}).codes.length === 1 && CORE.refusalBy(null, {}) === null,
    'a reader that throws, an empty answer, an odd code, no reader → none (the odd code dropped)');
  const line = CORE.refusalLine({ sessionId: 'sess-1', hostId: 'h-dev7', codes: ['model_not_found'] });
  ok(/conversation sess-1 on machine h-dev7/.test(line) && /model_not_found/.test(line) && !/invalid_request_error|not available\./.test(line) && /nothing was started/.test(line), 'the journal\'s line: the conversation, the machine by its id, the codes — never the vendor\'s words', line);
  const ce = read('src/server/stdout/codex-events.js'), cs = read('src/server/stdout/claude-stream-json.js');
  ok(gateOf(ce.includes('!recordIsLate?.(session, msg)) {')) && gateOf(ce.includes("try { const r = refusalBy(codexRefusalOf, msg.payload); if (r) console.warn(refusalLine(")) && verdictOf(cs.includes("MR.refusalBy(require('../../harnesses/model-refusals.js').claudeRefusalOf, msg)")),
    'the hub says it ONCE where the failed turn arrives (Codex: a backlog\'s record is not said) — by the core\'s line');
}

console.log('⑥ THE CARD — one sentence, two existing doors, the raw words under «Details»; three languages (its drawing: test-turn-truth-ui)');
{
  const cr = read('src/lib/chat-renderers.js'), cv = read('src/lib/chat-view.js');
  ok(gateOf(cr.includes("if (msg.errorKind === 'model-refused') return { el: this.appendModelRefusedCard(text, msg.refusal || null), sideEffect: null };")) && verdictOf(cr.includes('appendModelRefusedCard(text, refusal = null) {')),
    'the error branch draws the card for a marked message (beside prompt-too-long)');
  ok(gateOf(cr.includes('app._showAgentsFor(hostId)')) && gateOf(cr.includes('this._onOpenModelPicker() === true')) && gateOf(cr.includes("techFoldHtml([String(text || '')], { summary: 'details', mono: true, className: 'chat-refused-raw' })")) && verdictOf(cv.includes("querySelector('.chat-status-model'); if (!m) return false; m.click(); return true;")),
    'its doors are the page\'s own: Manage agents at that machine (_showAgentsFor), the conversation\'s model picker (the status bar\'s click); the words as TEXT');
  const card = cr.slice(cr.indexOf('appendModelRefusedCard(text, refusal = null) {'), cr.indexOf('// ── Code block helpers'));
  ok(card.length > 400 && gateOf(card.includes("app.hostName(hostId)")) && gateOf(card.includes('app._ensureHostNames()')) && !card.includes('_hostsData'), 'the machine is named through App\'s own accessor (hostName), said again once App has the names — never a list read behind App');
  ok(verdictOf(cr.includes("t('There is no model picker in this window — nothing opened.')")) && cr.includes("if (opened || el.querySelector('.chat-refused-nopicker')) return;"), 'r12743 NO SILENT PRESS: a «Choose a model» that opened nothing says so, once (its drawing: test-turn-truth-ui)');
  const ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js');
  const keys = [...cr.matchAll(/t\('([^']*(?:vendor answered|Update the CLI|Choose a model|Update door|no model picker)[^']*)'/g)].map((m) => m[1]);
  const missing = keys.filter((k) => !ZH.includes(JSON.stringify(k) + ':') || !JA.includes(JSON.stringify(k) + ':'));
  ok(keys.length === 8 && missing.length === 0, `the card's ${keys.length} sentences each have their zh and ja (three languages)`, missing);
  ok(keys.every((k) => !/version|newer|older/i.test(k)), 'the words say what the vendor answered — never that it gates a model by the CLI\'s version', keys.filter((k) => /version|newer|older/i.test(k)));
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
