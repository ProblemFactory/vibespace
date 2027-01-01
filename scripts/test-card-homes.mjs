#!/usr/bin/env node
// E8 cut (ii), the pure half of unit 10 (主开发 r15561; row B-54e3; lane lg-vault-file) — THE CLOSED TABLE OF A CARD's HOME
// (src/card-homes.js): where each kind of card is read back from once a hub lets it go. In-process: the REAL claude normalizer, the real
// older-page reader over made-up transcripts written at run time, the real stores over scratch folders. No server, no browser, no vendor
// call, no child of its own but `git ls-files`.
//   §1 THE CENSUS OF THE MAKERS: every place in the three managers and src/normalizers.js that makes a card, found by the code's own tree
//      (acorn), is claimed by one row of PLACES and names rows of the table; a place with no row, a row with no place, a kind no place
//      makes are each red by name (CONTROLS: a planted maker, a row taken out, a row left behind). The other agents' makers: the card each
//      literal writes has a row; their class stamps no record's id, so (§6) none of it is the file's
//   §2 WHO READS THE TABLE: the page of the older history (src/server/card-lines.js) and the step that sets a floor (src/server/history-floor.js)
//   §3 «THE FILE GIVES IT BACK», one leg a kind and a carrier: the real maker draws the card from the live record, the list drops it, the
//      older page's own reader (src/transcript-service.js gapSlabAt) draws it again: the same words but what the row says is less; and above a list that begins behind it, the row the walk writes of it is a cut's own
//   §4 «A NAMED STORE GIVES IT BACK», one leg a kind: fed live, the list dropped by a rebuild, back from its store with the same words;
//      with empty stores none is back; the bounds, and what a hub restart keeps
//   §5 WHAT STAYS: drawn by its own maker from a record no transcript carries; the size its maker lets it reach
//   §6 rowOf / standsBetween / ownOn / layIn: what is not known stays; the two lines a card kept as it is stands between; it stands and the page's own of the same fact goes; the order the list had them in; the hidden line
// The minting METHODS by the key of their card are another census's (scripts/test-card-lines.mjs §4): not repeated here.
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { trackedFiles } from './tracked-files.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const ROOT = scratch('card-homes');
fs.mkdirSync(ROOT, { recursive: true });
const J = (x) => JSON.stringify(x);
const src = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const mod = (rel) => require(path.join(REPO, rel));
const acorn = require('acorn');
const H = mod('src/card-homes.js');
const CX = mod('src/adapters/codex.js');
CX.readJsonlLineRangeAsync = async (fp, from, to) => CX.readJsonlLineRange(fp, from, to);   // the reader worker's own function, in this process (before the service takes its name)
const TS = mod('src/transcript-service.js');
const SS = mod('src/session-store.js');
const N = mod('src/normalizers.js');
const RS = mod('src/record-shape.js');
const SP = mod('src/sent-provenance.js');
const kindOf = (card, o) => H.rowOf(card, o).kind;
const rowNamed = new Map(H.ROWS.map((r) => [r.kind, r]));

// ═══ §1 THE CENSUS OF THE MAKERS ═══
console.log('— §1 every place that makes a card has a row');
const CLAUDE = 'src/message-manager.js', NORM = 'src/normalizers.js', OTHERS = ['src/codex-message-manager.js', 'src/acp-message-manager.js'];
/** The places a file makes a card: a call of `_create`, or of the placers (`_place`, `placeIn`) with a card made by hand, or a card put into
 *  a `messages` list directly (push, unshift, a splice that adds). The placer's own body and an override of `_create` are no makers. → [{ file, line, fn, text, arg }] — `text` with the declaration it is bound to, its blanks folded */
function placesOf(file, text) {
  const out = [], up = [];
  const nameHere = () => {
    for (let i = up.length - 1; i >= 0; i--) {
      const n = up[i];
      if (n.type === 'MethodDefinition') return n.key.name || String(n.key.value);
      if (n.type === 'FunctionDeclaration') return n.id ? n.id.name : '?';
      if (n.type === 'VariableDeclarator' && n.init && /^(Arrow)?FunctionExpression$/.test(n.init.type) && up[i + 1] === n.init) return n.id.name || '?';
    }
    return '(top)';
  };
  const walk = (n) => {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'CallExpression') {
      const c = n.callee, door = c.type === 'MemberExpression' && !c.computed ? c.property.name : c.type === 'Identifier' ? c.name : '';
      const fn = nameHere();
      const intoList = c.type === 'MemberExpression' && c.object.type === 'MemberExpression' && c.object.property.name === 'messages' && (['push', 'unshift'].includes(door) || (door === 'splice' && n.arguments.length > 2));
      if ((['_create', '_place', 'placeIn'].includes(door) || intoList) && !['placeIn', '_create'].includes(fn)) {
        const d = up[up.length - 1], bound = d && d.type === 'VariableDeclarator' && d.init === n ? `${up[up.length - 2].kind} ${d.id.name} = ` : '';
        out.push({ file, line: text.slice(0, n.start).split('\n').length, fn, text: bound + text.slice(n.start, n.end).replace(/\s+/g, ' '), arg: (door === 'splice' ? n.arguments[2] : n.arguments[0]) || null });
      }
    }
    up.push(n);
    for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach((x) => x && typeof x === 'object' && walk(x)); else if (v && typeof v === 'object' && typeof v.type === 'string') walk(v); }
    up.pop();
  };
  walk(acorn.parse(text, { ecmaVersion: 'latest', sourceType: 'script', allowHashBang: true, allowReturnOutsideFunction: true }));
  return out;
}
/** THE PLACES of the Claude normalizer and of the hub's own card doors: [file, method, words of the call, the kinds it can make] */
const PLACES = [
  [CLAUDE, 'injectPeerCard', 'text: body', ['peer', 'notice/own']],
  [CLAUDE, '_noteUnknownRecord', "noticeKind: 'unknown-record'", ['unknown-record']],
  [CLAUDE, '_noteDrift', "noticeKind: 'unknown-fields'", ['unknown-fields']],
  [CLAUDE, '_processRewindCut', "noticeKind: 'rewound'", ['rewound']],
  [CLAUDE, '_processSystem', 'notReadBlock(raw)', ['record-not-read']],
  [CLAUDE, '_processSystem', 'copyStandsBlock(raw)', ['copy-stands']],
  [CLAUDE, '_processSystem', 'clearedBlock(raw)', ['cleared']],
  [CLAUDE, '_initCard', 'initData: {', ['model-line']],
  [CLAUDE, '_processSystem', 'outcome: raw.outcome', ['hook/other']],
  [CLAUDE, '_processSystem', "noticeKind: 'model-refusal-fallback'", ['model-refusal-fallback']],
  [CLAUDE, '_processSystem', "noticeKind: 'model-refusal-no-fallback'", ['model-refusal-no-fallback']],
  [CLAUDE, '_processSystem', "event: 'Stop'", ['hook-summary']],
  [CLAUDE, '_processSystem', "noticeKind: 'harness-notification'", ['harness-notification']],
  [CLAUDE, '_processSystem', "say: 'per-turn-effort-off'", ['cli-notice']],
  [CLAUDE, '_processSystem', "say: 'instruction-size'", ['cli-notice']],
  [CLAUDE, '_processSystem', "say: 'writes-lost'", ['writes-lost']],
  [CLAUDE, '_processSystem', "say: 'attachments-missing'", ['cli-notice']],
  [CLAUDE, '_processSystem', 'text, level }]', ['banner']],
  [CLAUDE, '_processSystem', "role: 'user'", ['local-command']],
  [CLAUDE, '_processSystem', "noticeKind: 'away-summary'", ['away-summary']],
  [CLAUDE, '_safetyStopCard', "noticeKind: 'safety-stop'", ['safety-stop']],
  [CLAUDE, '_processCodeChange', "noticeKind: 'code-change-published'", ['code-change']],
  [CLAUDE, '_processAttachment', 'const nmsg = ', ['task-notification']],
  [CLAUDE, '_processAttachment', "const msg = this._create({ role: 'user'", ['message', 'peer']],
  [CLAUDE, '_processAttachment', "outcome: 'context'", ['hook']],
  [CLAUDE, '_processAttachment', 'outcome: a.type', ['hook', 'hook/other']],
  [CLAUDE, '_processJumpNotice', "noticeKind: 'jump'", ['jump']],
  [CLAUDE, '_processQueueSettle', "noticeKind: 'queue-backstop'", ['queue-backstop']],
  [CLAUDE, '_processQueuedInput', "noticeKind: 'notice'", ['queue-notice']],
  [CLAUDE, '_processQueueOpResult', "noticeKind: 'notice'", ['queue-notice']],
  [CLAUDE, '_processUser', 'const att = ', ['page-images']],
  [CLAUDE, '_processUser', 'const msg = ', ['message', 'message/undelivered', 'message/never-ran', 'message/waiting', 'peer', 'task-notification']],
  [CLAUDE, '_processAssistant', "noticeKind: 'model-fallback'", ['model-fallback']],
  [CLAUDE, '_processAssistant', "type: 'thinking'", ['thinking']],
  [CLAUDE, '_processAssistant', "status: 'streaming'", ['text']],
  [CLAUDE, 'letters', "status: 'streaming'", ['text']],   // row B-f955: the same card, made before its record comes
  [CLAUDE, '_processAssistant', 'this._place(msg)', ['tool']],
  [CLAUDE, '_processResult', 'const pm = ', ['peer']],
  [CLAUDE, '_processResult', 'const lm = ', ['result-line']],
  [CLAUDE, '_processResult', 'const hm = ', ['result-line']],
  [CLAUDE, '_processResult', 'const cm = ', ['result-line']],
  [CLAUDE, '_processResult', 'const msg = ', ['result-line']],
  [CLAUDE, '_autoAllowLine', "say: 'bypass-auto-allow'", ['auto-allow']],
  [NORM, 'placeGroupCard', 'placeIn(mm, msg)', ['group']],
  [NORM, 'placeProposalCard', 'placeIn(mm, msg)', ['browser-proposal', 'browser-proposal/passkey']],
  [NORM, 'placeArtifactCard', 'placeIn(mm, msg)', ['artifact', 'artifact/service']],
  [NORM, 'placeArtifactCard', 'mm.messages.splice(slot, 0, msg)', ['artifact', 'artifact/service']],
  [NORM, 'placeBrowserCard', 'placeIn(mm, msg)', ['browser-session']],
  [NORM, 'placeNoticeDue', "noticeKind: 'notices-dropped'", ['notice/dropped']],
];
/** the faults of PLACES against the places found: each names its place or its row */
function placeFaults(places, table) {
  const out = [];
  const claims = (r, p) => r[0] === p.file && r[1] === p.fn && p.text.includes(r[2]);
  for (const p of places) {
    const n = table.filter((r) => claims(r, p)).length;
    if (n !== 1) out.push(`${p.file}:${p.line} ${p.fn} makes a card ${n ? n + ' rows claim' : 'no row names'}: ${p.text.slice(0, 160)}`);
  }
  for (const r of table) {
    const n = places.filter((p) => claims(r, p)).length;
    if (n !== 1) out.push(`the row ${r[1]} «${r[2]}» finds ${n} places in ${r[0]}`);
    for (const k of r[3]) if (!rowNamed.has(k)) out.push(`the row ${r[1]} «${r[2]}» names «${k}», a kind the table has not`);
  }
  const made = new Set(table.flatMap((r) => r[3]));
  for (const r of H.ROWS) if (!r.only && !made.has(r.kind)) out.push(`the table's «${r.kind}» is made by no place`);
  return out;
}
const MMSRC = src(CLAUDE), found = [...placesOf(CLAUDE, MMSRC), ...placesOf(NORM, src(NORM))];
{
  const faults = placeFaults(found, PLACES);
  ok(faults.length === 0 && found.length > 40, `every place of ${CLAUDE} and ${NORM} that makes a card is claimed by one row (${found.length} places), and every kind of the table is made by a place`, faults);
  // CONTROLS: a planted maker; a row taken out; a row whose place is gone
  const plant = "    this._create({ role: 'system', status: 'complete', noticeKind: 'lantern', content: [{ type: 'text', text: 'lit' }] });\n";
  const at = '    const jump = jumpNoticeFacts(raw && raw.jump);\n';
  const planted = placeFaults([...placesOf(CLAUDE, anchored(MMSRC, at, plant + at, 'a maker planted in the jump notice')), ...placesOf(NORM, src(NORM))], PLACES);
  ok(planted.length === 1 && planted[0].includes('_processJumpNotice makes a card no row names') && planted[0].includes("'lantern'"), 'CONTROL: a planted maker with no row is red by its name', planted);
  const pushed = placeFaults([...placesOf(CLAUDE, anchored(MMSRC, at, plant.replace('this._create(', 'this.messages.push(') + at, 'a card pushed by hand in the jump notice')), ...placesOf(NORM, src(NORM))], PLACES);
  ok(pushed.length === 1 && pushed[0].includes('_processJumpNotice makes a card no row names: this.messages.push('), 'CONTROL: a card pushed into the list by hand is red the same way', pushed);
  const less = placeFaults(found, PLACES.filter((r) => r[1] !== '_autoAllowLine'));
  ok(less.length === 2 && less.some((x) => x.includes('_autoAllowLine makes a card no row names')) && less.some((x) => x.includes('«auto-allow» is made by no place')), 'CONTROL: a row taken out is red by its place and by its kind', less);
  const stale = placeFaults(found, [...PLACES, [CLAUDE, '_processSystem', "say: 'long-gone'", ['cli-notice']]]);
  ok(stale.length === 1 && stale[0].includes("'long-gone'» finds 0 places"), 'CONTROL: a row whose place is gone is red', stale);
}

// the other agents' makers: the card each literal writes, by the values the code can put there
const LATE = Symbol('a value read at run time');
const prop = (o, k) => { const p = o && o.type === 'ObjectExpression' ? o.properties.find((x) => x.type === 'Property' && (x.key.name || x.key.value) === k) : null; return p ? p.value : null; };
const words = (n) => (!n ? [] : n.type === 'Literal' ? [n.value] : n.type === 'TemplateLiteral' ? [n.quasis.map((q) => q.value.cooked).join('…')]
  : n.type === 'ConditionalExpression' ? [...words(n.consequent), ...words(n.alternate)] : n.type === 'LogicalExpression' ? [...words(n.left), ...words(n.right)] : [LATE]);
const firstBlocks = (n) => { const e = n && n.type === 'ArrayExpression' ? n.elements[0] : null; return !e ? [null] : e.type === 'ConditionalExpression' ? [e.consequent, e.alternate] : [e]; };
function cardsOf(place) {
  const o = place.arg, out = [], late = [];
  const or = (list, all, what) => { if (list.includes(LATE)) late.push(what); const w = list.filter((x) => x !== LATE); return list.includes(LATE) ? [...new Set([...w, ...all])] : w; };
  const status = prop(o, 'status') ? or(words(prop(o, 'status')), ['complete', 'error', 'interrupted'], 'status') : ['complete'];
  const kinds = prop(o, 'noticeKind') ? or(words(prop(o, 'noticeKind')), [], 'noticeKind') : [null];
  for (const role of words(prop(o, 'role'))) for (const st of status) for (const noticeKind of kinds) for (const b of firstBlocks(prop(o, 'content'))) {
    const types = b && prop(b, 'type') ? or(words(prop(b, 'type')), ['text', 'thinking'], 'type') : [role === 'user' ? 'text' : null];
    for (const type of types) out.push({ id: 'S:x', role: role === LATE ? null : role, status: st, noticeKind, content: [{ type, text: String((words(b && prop(b, 'text')).filter((x) => x !== LATE))[0] || ''), ...(b && prop(b, 'say') ? { say: words(prop(b, 'say'))[0] } : {}), ...(b && prop(b, 'initData') ? { initData: {} } : {}), ...(b && prop(b, 'hookData') ? { hookData: {} } : {}) }] });
  }
  return { cards: out, late };
}
function otherFaults(places) {
  const out = [];
  for (const p of places) {
    const { cards } = cardsOf(p), where = `${p.file}:${p.line} ${p.fn}`;
    if (!cards.length) out.push(`${where}: no card can be read off its literal: ${p.text.slice(0, 120)}`);
    for (const c of cards) {
      const r = H.rowOf(c, { ids: false });
      if (r.kind === 'unknown') out.push(`${where} makes a card no row knows: ${J({ role: c.role, status: c.status, noticeKind: c.noticeKind, type: c.content[0].type })}`);
    }
  }
  return out;
}
{
  const places = OTHERS.map((f) => placesOf(f, src(f))), faults = otherFaults(places.flat());
  const late = places.flat().filter((p) => cardsOf(p).late.includes('noticeKind')).map((p) => `${p.fn}:${p.line}`);
  ok(faults.length === 0 && places.every((l) => l.length > 10), `the other agents' makers (${places.map((l) => l.length).join(' + ')} places): each card has a row (a notice word handed on from the record is no row's: it stays as unknown — ${late.join(', ') || 'none'})`, faults);
  const at = '  _processJumpNotice(';
  const cx = src(OTHERS[0]), i = cx.indexOf(at), brace = cx.indexOf('{\n', i);
  const planted = otherFaults(placesOf(OTHERS[0], cx.slice(0, brace + 2) + "    this._create({ role: 'system', noticeKind: 'lantern', content: [{ type: 'text', text: 'lit' }] });\n" + cx.slice(brace + 2)));
  ok(i > 0 && planted.length === 1 && planted[0].includes('_processJumpNotice makes a card no row knows') && planted[0].includes('lantern'), 'CONTROL: a maker planted in another agent\'s manager with no row is red by its name', planted);
  const M = N.NORMALIZERS || {}, MM = mod(CLAUDE).MessageManager, CM = mod(OTHERS[0]).CodexMessageManager, AM = mod(OTHERS[1]).AcpMessageManager;
  ok(MM.CARD_UUID === true && !CM.CARD_UUID && !AM.CARD_UUID, 'the record\'s id is a word of the class: the Claude manager stamps it, the two others do not', { m: Object.keys(M) });
}
// the tree's own listing: no fourth manager, no other file that puts a card in a normalizer's list
const PRODUCT = trackedFiles(REPO, 'src', 'server.js', 'data/bin').filter((f) => /\.(m?js|cjs)$/.test(f) || /^data\/bin\/[^.]+$/.test(f));
{
  const texts = new Map(PRODUCT.map((f) => [f, src(f)]));
  const managers = [...texts].filter(([, t]) => /\bextends MessageWindow\b/.test(t)).map(([f]) => f).sort();
  ok(J(managers) === J([CLAUDE, ...OTHERS].sort()), 'the managers are three (a fourth has to join this census)', managers);
  const makers = [...texts].filter(([f, t]) => ![CLAUDE, NORM, ...OTHERS, 'src/record-state.js'].includes(f) && /\b(?:mm|normalizer|_normalizer)\._(?:create|place)\(|\b(?:mm|normalizer|_normalizer)\.messages\.(?:push|splice|unshift)\(/.test(t)).map(([f]) => f);
  ok(makers.length === 0, 'no other file makes a card in a normalizer or puts one in its list', makers);   // (src/record-state.js, row B-333c: puts the cards of a conversation's record back into the list of the reader that goes on with it, in the records' own thread; it makes none)
}

// ═══ §2 WHO READS THE TABLE ═══
console.log('— §2 who reads the table');
{
  const loads = (t) => t.split('\n').some((l) => /\b(?:require|import|from)\b/.test(l) && /\/card-homes(?:\.js)?['"`)]/.test(l));
  const users = PRODUCT.filter((f) => f !== 'src/card-homes.js' && loads(src(f)));
  ok(J(users) === J(['src/record-check.js', 'src/record-form.js', 'src/server/card-lines.js', 'src/server/history-floor.js', 'src/server/history-release.js', 'src/walk-rows.js']) && loads("const H = require('./card-homes.js');") && loads("import H from '../src/card-homes.js'"), `six files of the product load src/card-homes.js: a conversation's record and the check of it (src/record-form.js, src/record-check.js), the page of the older history (src/server/card-lines.js), the step that sets a floor (src/server/history-floor.js), the reading over the live lists (src/server/history-release.js) and the walk's table of what stands above a list (src/walk-rows.js; ${PRODUCT.length} files read; the two spellings of a load are caught by the same reading)`, users);
}

// ═══ §3 THE FILE GIVES IT BACK ═══
console.log('— §3 the file gives the card back');
const SID = 'ca4d0000-0000-4000-8000-0000000a0001', T0 = Date.UTC(2026, 11, 9, 12);
const uid = (n) => `ca4d0000-0000-4000-8000-000000000${100 + n}`, at = (n) => new Date(T0 + n * 1000).toISOString();
const F = (n, rec) => ({ parentUuid: null, isSidechain: false, sessionId: SID, uuid: uid(n), timestamp: at(n), ...rec });   // the transcript's row
const L = (n, rec) => ({ session_id: SID, uuid: uid(n), ...rec });   // the stream's record
const user = (content, more = {}) => ({ type: 'user', message: { role: 'user', content }, ...more });
const says = (mid, content) => ({ type: 'assistant', message: { id: mid, type: 'message', role: 'assistant', model: 'claude-opus-5-5', content } });
const sys = (subtype, more) => ({ type: 'system', subtype, ...more });
const attach = (attachment) => ({ type: 'attachment', attachment });
const OPEN = 'what is in the shed?', CLOSE = 'that is all of the shed';
const wordsOf = (m) => (m.content || []).map((b) => (b && typeof b.text === 'string' ? b.text : '')).join('');
const frame = (m) => wordsOf(m) === OPEN || wordsOf(m) === CLOSE;   // the two rows every made-up transcript opens and ends with
const svc = TS.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: null });
let fileNo = 0;
/** the made-up transcript [the question, …rows, the last message], and an older page of it from line `from` on, by the page's own reader */
async function pageOf(rows, { from = 0, to = null } = {}) {
  const fp = path.join(ROOT, `t-${++fileNo}.jsonl`);
  const all = [F(0, user(OPEN, { promptSource: 'sdk' })), ...rows, F(90, user(CLOSE, { promptSource: 'sdk' }))];   // a message, not an answer: an answer's text would be written into the text card still open above it
  fs.writeFileSync(fp, all.map(J).join('\n') + '\n');
  const slab = await svc.gapSlabAt({ backend: 'claude', sessionId: SID, cwd: '/tmp' }, fp, from, to == null ? all.length : to, { prefix: 'S' });
  return slab.messages.filter((m) => !frame(m));
}
/** the live manager fed the stream's records (a function = a delivery made by the hub itself) */
function live(records) {
  const mm = N.createMessageManager('claude', 'S');
  mm.onOp(() => {});
  for (const r of records) if (typeof r === 'function') r(mm); else mm.processLive(r);
  return mm;
}
const RAN = { type: 'result', subtype: 'success', session_id: SID, is_error: false };
const PIC = (data) => ({ type: 'image', source: { type: 'base64', media_type: 'image/png', data } });
const NUDGE = mod('src/safety-stop.js').SAFETY_STOP_ROWS.find((r) => r.id === 'err').text;
const STOPPED = "Opus 5.5's safeguards stopped the response above · continuing once with that noted";
const DONE = '<task-notification>\n<task-id>b1</task-id>\n<status>completed</status>\n<summary>the shed is swept</summary>\n</task-notification>';
const MAIL = 'Message from session "Lantern desk" (via vibespace-msg): the lantern is lit';
const byPeer = { origin: { kind: 'peer', from: 'unknown', msg_id: 'pm-1' } };
const delivered = (mm) => mm.injectPeerCard({ fromName: 'Lantern desk', text: 'the lantern is lit', kind: 'peer', msgId: 'pm-1', channel: { convId: 'c-1', name: 'The shed' } });
const machineCard = (mm) => mm.injectPeerCard({ fromName: 'Machines · shed', text: 'swept', kind: 'notification', belongsTo: () => true });   // a machine's words about a call still running ride that call's card
const URL_ = 'https://example.com/shed/pull/608', PR = { provider: 'github', url: URL_, repo: 'shed/lanterns', identifier: '608', action: 'pushed', branch: 'wick' };
const REFUSED = { snake: { original_model: 'claude-a', fallback_model: 'claude-b', api_refusal_category: 'other', api_refusal_explanation: 'a rule was met', content: 'the CLI moved on' }, camel: { originalModel: 'claude-a', fallbackModel: 'claude-b', apiRefusalCategory: 'other', content: 'the CLI moved on' } };
const CONTINUE = 'go on with the shed';
let anyones = false;   // …of the conversations that are made of these records under an id of their own too (the leg above a list, below)
SP.setSource((id) => (id === SID || anyones ? [SP.rowOf(CONTINUE, 'auto-resume', T0 + 1000)] : null));   // the hub's own record of what it sent (src/server/sent-record.js holds it): a digest, never the words
const without = (o, k) => { const c = { ...o }; delete c[k]; return c; };
const same = (kind, carrier, rec) => ({ kind, carrier: [carrier], live: [F(1, rec)], rows: [F(1, rec)] });   // a record only the file has: a running conversation's card of it was drawn from the file too
const CALL = [{ type: 'tool_use', id: 'toolu_ca1', name: 'Bash', input: { command: 'ls shed' } }], GOT = [{ type: 'tool_result', tool_use_id: 'toolu_ca1', content: 'lantern' }];
/** one leg: `live` = what the hub was fed, `rows` = what the CLI wrote; `framed`: the file's words hold the live's; `words` false: why not compared */
const LEGS = [
  { kind: 'task-notification', carrier: ['user'], live: [L(1, user(DONE, { origin: { kind: 'task-notification' }, timestamp: at(1) }))], rows: [F(1, user(DONE, { origin: { kind: 'task-notification' } }))] },
  same('task-notification', 'attachment/queued_command', attach({ type: 'queued_command', prompt: DONE, commandMode: 'prompt' })),
  { kind: 'peer', carrier: ['user'], framed: true, live: [delivered], rows: [F(1, user(MAIL, { ...byPeer, isMeta: true }))] },
  { kind: 'peer', carrier: ['attachment/queued_command'], framed: true, live: [delivered], rows: [F(1, attach({ type: 'queued_command', prompt: MAIL, commandMode: 'prompt', ...byPeer }))] },
  { kind: 'peer', carrier: ['user'], note: "from the turn's own result", live: [L(1, { ...RAN, origin: { ...byPeer.origin, body: MAIL } })], rows: [F(2, user(MAIL, { ...byPeer, isMeta: true }))] },
  same('local-command', 'system/local_command', sys('local_command', { content: '<command-name>/clear</command-name>' })),
  { kind: 'page-images', carrier: ['user'], live: [L(1, user([PIC('AAAA')], { isSynthetic: true })), L(2, user([PIC('BBBB')], { isSynthetic: true }))], rows: [F(3, user([PIC('AAAA'), PIC('BBBB')], { isMeta: true }))] },
  { kind: 'message', carrier: ['user'], live: [user('light the lamp', { _fromWebui: true, msgId: 'w-1', timestamp: at(1) })], rows: [F(1, user('light the lamp', { promptSource: 'sdk' }))] },
  { kind: 'message', carrier: ['attachment/queued_command'], note: 'sent into a running turn', live: [L(1, says('msg_run', [{ type: 'text', text: 'Looking.' }])), user('and the stove', { _fromWebui: true, msgId: 'w-2', timestamp: at(2) }), { type: 'input_handover', state: 'handed', msg_ids: ['w-2'] }, { type: 'input_handover', state: 'landed', msg_ids: ['w-2'] }],
    rows: [F(1, says('msg_run', [{ type: 'text', text: 'Looking.' }])), F(2, attach({ type: 'queued_command', prompt: [{ type: 'text', text: 'and the stove' }], source_uuid: uid(7), commandMode: 'prompt' }))] },
  { kind: 'message', carrier: ['user'], note: "VibeSpace's own continue, by its record of what it sent", live: [user(CONTINUE, { _fromWebui: true, msgId: 'w-3', originKind: 'auto-resume', originNote: 'the limit was lifted', timestamp: at(1) })], rows: [F(1, user(CONTINUE, { promptSource: 'sdk' }))] },
  { kind: 'thinking', carrier: ['assistant'], live: [L(1, says('msg_t', [{ type: 'thinking', thinking: 'where is it kept' }]))], rows: [F(1, says('msg_t', [{ type: 'thinking', thinking: 'where is it kept' }]))] },
  { kind: 'text', carrier: ['assistant'], live: [L(1, says('msg_x', [{ type: 'text', text: 'It is on the shelf.' }])), RAN], rows: [F(1, says('msg_x', [{ type: 'text', text: 'It is on the shelf.' }]))] },
  { kind: 'tool', carrier: ['assistant', 'user'], live: [L(1, says('msg_c', CALL)), machineCard, { type: 'control_request', request_id: 'ask-1', request: { subtype: 'can_use_tool', tool_name: 'Bash', tool_use_id: 'toolu_ca1', input: { command: 'ls shed' } } },
    { type: 'control_response', response: { subtype: 'success', request_id: 'ask-1', response: { behavior: 'allow' } } }, L(3, sys('task_started', { task_id: 'b1', tool_use_id: 'toolu_ca1', description: 'ls shed', task_type: 'local_bash' })),
    { type: 'control_request', request_id: 'ask-2', parent_tool_use_id: 'toolu_ca1', request: { subtype: 'can_use_tool', agent_id: 'b1', tool_name: 'Bash', tool_use_id: 'toolu_ca2', input: { command: 'ls' } } }, L(2, user(GOT, { timestamp: at(2) }))],
    rows: [F(1, says('msg_c', CALL)), F(2, user(GOT))] },
  { kind: 'model-fallback', carrier: ['assistant'], live: [L(1, says('msg_f', [{ type: 'fallback', from: { model: 'claude-a' }, to: { model: 'claude-b' } }]))], rows: [F(1, says('msg_f', [{ type: 'fallback', from: { model: 'claude-a' }, to: { model: 'claude-b' } }]))] },
  { kind: 'model-refusal-fallback', carrier: ['system/model_refusal_fallback'], live: [L(1, sys('model_refusal_fallback', REFUSED.snake))], rows: [F(1, sys('model_refusal_fallback', REFUSED.camel))] },
  { kind: 'model-refusal-no-fallback', carrier: ['system/model_refusal_no_fallback'], live: [L(1, sys('model_refusal_no_fallback', without(REFUSED.snake, 'fallback_model')))], rows: [F(1, sys('model_refusal_no_fallback', without(REFUSED.camel, 'fallbackModel')))] },
  { kind: 'harness-notification', carrier: ['system/notification'], live: [L(1, sys('notification', { key: 'stop-hook-error', text: 'a hook failed', priority: 'high' }))], rows: [F(1, sys('notification', { key: 'stop-hook-error', text: 'a hook failed', priority: 'high' }))] },
  { kind: 'banner', carrier: ['system/informational'], live: [L(1, sys('informational', { content: 'the shed is locked at night', level: 'info' }))], rows: [F(1, sys('informational', { content: 'the shed is locked at night', level: 'info' }))] },
  { kind: 'safety-stop', carrier: ['system/informational', 'user'], live: [L(1, sys('informational', { content: STOPPED, level: 'notice' })), L(2, user([{ type: 'text', text: NUDGE }], { isSynthetic: true, timestamp: at(2) }))],
    rows: [F(1, sys('informational', { content: STOPPED, level: 'notice' })), F(2, user([{ type: 'text', text: NUDGE }], { isMeta: true, turnCompanion: true }))] },
  same('away-summary', 'system/away_summary', sys('away_summary', { content: 'While you were away the shed was swept.' })),
  { kind: 'code-change', carrier: ['system/code_change_published'], note: 'the file has the same record', whole: true, live: [L(1, sys('code_change_published', PR))], rows: [F(1, sys('code_change_published', PR))] },
  { kind: 'code-change', carrier: ['pr-link'], note: 'the file has the pointer alone', live: [L(1, sys('code_change_published', PR))], rows: [{ type: 'pr-link', sessionId: SID, prNumber: 608, prUrl: URL_, prRepository: 'shed/lanterns', timestamp: at(1) }] },
  { kind: 'rewound', carrier: ['last-prompt'], live: [L(1, user('take this back', { promptSource: 'sdk', timestamp: at(1) })), L(2, says('msg_b', [{ type: 'text', text: 'Taken.' }])), { type: 'control_response', response: { subtype: 'success', request_id: 'vsr-1', response: { rewound: true, targetMessageUuid: uid(1) } } }],
    rows: [F(1, user('take this back', { promptSource: 'sdk' })), F(2, says('msg_b', [{ type: 'text', text: 'Taken.' }])), { type: 'last-prompt', rewound: true, cutUuid: uid(1), sessionId: SID }] },
  same('hook', 'attachment/hook_success', attach({ type: 'hook_success', hookName: 'PostToolUse:Bash', hookEvent: 'PostToolUse', stdout: 'the floor is dry', exitCode: 0 })),
  same('hook', 'attachment/hook_additional_context', attach({ type: 'hook_additional_context', content: ['<shed-notes> the key is on the nail'] })),
  { kind: 'hook-summary', carrier: ['system/stop_hook_summary'], words: 'the stream spells its counts in snake_case, and which spelling the maker reads is another suite\'s (test-unknown-records)', live: [L(1, sys('stop_hook_summary', { hook_count: 2, hook_infos: [{ command: 'node sweep.js' }, { command: 'node lock.js' }] }))],
    rows: [F(1, sys('stop_hook_summary', { hookCount: 2, hookInfos: [{ command: 'node sweep.js' }, { command: 'node lock.js' }] }))] },
];
// what says WHERE and WHEN a card stands and not what it says: never compared (`meta` = the request's own facts, which the two carriers spell differently)
const PLACE_KEYS = new Set(['id', 'uuid', 'ts', 'srcLine', 'turnIndex', 'turnStart', 'midTurn', 'webuiMsgId', 'queueState', 'settling', 'meta']);
const steady = (v, k) => (k === 'status' && v === 'streaming' ? 'complete' : v === undefined ? null : v);
/** what two cards say differently, by name: the card's own fields, then its first block's; `less` names left out */
function differs(a, b, { less = [], words: compare = true } = {}) {
  const out = [];
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (!PLACE_KEYS.has(k) && k !== 'content' && !less.includes(k) && J(steady(a[k], k)) !== J(steady(b[k], k))) out.push(k);
  if (!compare) return out;
  const bare = (m) => (m.content || []).map((x, i) => (i ? x : Object.fromEntries(Object.entries(x).filter(([k]) => !less.includes(k)))));
  if (J(bare(a)) !== J(bare(b))) out.push(`content ${J(bare(a)).slice(0, 200)} ≠ ${J(bare(b)).slice(0, 200)}`);
  return out;
}
const saysOf = (m, k) => { const b = (m.content || [])[0] || {}; return k in b ? b[k] : m[k] === undefined ? null : m[k]; };
const base = await pageOf([]);
ok(base.length === 0, 'the page of a transcript without the record holds only its two frame messages (the control of every leg below)', base.map((m) => kindOf(m)));
const proved = new Map(), lessSeen = new Map(), otherIds = new Set();
async function fileLeg(leg, { drawn = null, page = null } = {}) {
  const row = rowNamed.get(leg.kind), mm = drawn || live(leg.live), of = (list) => list.filter((m) => kindOf(m) === leg.kind && !frame(m));
  const [card, ...more] = of(mm.messages);
  if (card) mm.messages.splice(mm.messages.indexOf(card), 1);   // the list lets it go
  const back = of(page || await pageOf(leg.rows)), got = back[0], less = leg.whole ? [] : row.less || [];
  const words = !!card && !!got && (leg.framed ? wordsOf(got).includes(wordsOf(card)) && !!wordsOf(card) : true);
  const diff = card && got ? differs(card, got, { less, words: !leg.framed && !leg.words }) : ['no card'];
  const lineRight = !!got && Number.isFinite(got.srcLine) && !!card && !Number.isFinite(leg.kind === 'record-not-read' ? null : card.srcLine);   // the page's card names its line, a live one none
  const idRight = !!card && !!got && (row.id === 'other' || card.id === got.id);
  if (card && got) { if (card.id !== got.id) otherIds.add(leg.kind); for (const k of less) if (J(saysOf(card, k)) !== J(saysOf(got, k))) lessSeen.set(leg.kind, (lessSeen.get(leg.kind) || new Set()).add(k)); }
  const good = row.home === 'file' && !!card && more.length === 0 && of(mm.messages).length === 0 && back.length === 1 && words && diff.length === 0 && idRight && lineRight;
  if (good) proved.set(leg.kind, new Set([...(proved.get(leg.kind) || []), ...leg.carrier]));
  ok(good, `«${leg.kind}» from ${leg.carrier.join(' + ')}${leg.note ? ` (${leg.note})` : ''}: drawn live, dropped, back on the older page once — ${leg.framed ? 'its words inside the record\'s own' : leg.words ? 'its words not compared: ' + leg.words : `the same words${less.length ? ' but ' + less.join(', ') : ''}`}${row.id === 'own' ? ', the same id from the same uuid' : ''}${row.line === false ? '; neither card names a line' : ''}`,
    { live: card ? card.id : null, more: more.length, back: back.map((m) => m.id), diff, line: got ? got.srcLine : null, liveLine: card ? card.srcLine : null, kinds: { live: mm.messages.map((m) => kindOf(m)) } });
}
for (const leg of LEGS) await fileLeg(leg);
{
  // …AND EACH ABOVE A LIST THAT BEGINS BEHIND IT (src/walk-rows.js, 主开发 r18345): the walk writes a row of it, whether it left the walk's window or not, and that row is the one a cut of the whole list would leave
  const { headed, judged } = await import('./lib/rows-above.mjs'), bad = []; let n = 0; anyones = true;
  for (const leg of LEGS) for (const behind of [100, 0]) {
    const { recs, from } = headed([F(0, user(OPEN, { promptSource: 'sdk' })), ...leg.rows, F(90, user(CLOSE, { promptSource: 'sdk' }))].map((r) => JSON.parse(J(r))), behind), x = await judged(recs, from);
    if (x.word !== 'home' || x.d.bad.length || x.a.bare.length || x.d.n < 3) bad.push([leg.kind, leg.carrier.join('+'), behind, x.word, x.a.bare, ...x.d.bad.slice(0, 3)]);
    n += x.d.n;
  }
  anyones = false;
  ok(bad.length === 0 && n > 1500, `each of these ${LEGS.length} above a list that begins behind it: the row the walk writes of it says all that a cut of the whole list would say (${n} rows)`, bad.slice(0, 6));
}
{
  // the reader's stand-in for a line past its bound: the bound handed small, the line read by the resident's tail and by the page alike
  CX._setLineBoundForTest(2000);
  try {
    const big = F(1, sys('informational', { content: 'x'.repeat(3000), level: 'info' }));
    const probe = path.join(ROOT, 'not-read.jsonl');
    fs.writeFileSync(probe, [F(0, user(OPEN, { promptSource: 'sdk' })), big].map(J).join('\n') + '\n');
    const stand = CX.readJsonlLineRange(probe, 1, 2);
    ok(stand.length === 1 && stand[0].subtype === 'vs_record_not_read', 'a line past the reader\'s bound is read as its stand-in', stand.map((r) => r.subtype));
    await fileLeg({ kind: 'record-not-read', carrier: ['line'], live: stand, rows: [big] });
  } finally { CX._setLineBoundForTest(null); }
}
{
  // a page that holds none of what a rewind took back: the notice is there, its count is not
  const leg = LEGS.find((l) => l.kind === 'rewound'), part = (await pageOf(leg.rows, { from: 3 })).filter((m) => kindOf(m) === 'rewound');
  const whole = (await pageOf(leg.rows)).filter((m) => kindOf(m) === 'rewound');
  ok(part.length === 1 && !/\d/.test(wordsOf(part[0])) && whole.length === 1 && /\b2 messages\b/.test(wordsOf(whole[0])), '«rewound» on a page that starts at its row: the notice without the count; on a page that holds what was taken back: with it', { part: part.map(wordsOf), whole: whole.map(wordsOf) });
  // …and the MARK it leaves on what it took back is a later record's: a page that ends before that record draws the card unmarked
  const taken = (list) => list.filter((m) => kindOf(m) === 'message').map((m) => !!m.rewound), hub = live(leg.live);
  const marks = { live: taken(hub.messages), whole: taken(await pageOf(leg.rows)), before: taken(await pageOf(leg.rows, { to: 3 })) };
  ok(J(marks) === J({ live: [true], whole: [true], before: [false] }), 'the mark «taken back» is not in the card\'s own record: a page that ends before the rewind\'s row draws the message without it (whoever lets the card go keeps the mark)', marks);
}
{
  const files = H.ROWS.filter((r) => r.home === 'file');
  const missing = files.filter((r) => !r.unproved && !(proved.has(r.kind) && r.from.every((f) => proved.get(r.kind).has(f)))).map((r) => `${r.kind}: ${r.from.filter((f) => !(proved.get(r.kind) || new Set()).has(f)).join(', ')}`);
  ok(missing.length === 0, `every «file» row is proved by a leg for each carrier it names, or says «not proved» (${files.length} rows; not proved: ${files.filter((r) => r.unproved).map((r) => r.kind).join(', ') || 'none'})`, missing);
  // that the CLI writes the record at all: the kinds real transcripts were SEEN to hold (主开发 r15629: a word a kind, never a number). A
  // carrier that was not seen is said on its row, never forgotten
  const SEEN = Object.fromEntries(['user', 'assistant', 'attachment/queued_command', 'attachment/hook_success', 'attachment/hook_additional_context', 'system/local_command', 'system/informational', 'system/model_refusal_fallback',
    'system/model_refusal_no_fallback', 'system/away_summary', 'system/stop_hook_summary', 'pr-link'].map((k) => [k, 'seen']).concat(['system/notification', 'system/code_change_published', 'last-prompt'].map((k) => [k, 'not seen'])));   // last-prompt: a row that says a rewind (a plain one was seen); «line» is no record of the CLI's
  const notAsked = files.flatMap((r) => r.from.filter((f) => f !== 'line' && !SEEN[f]).map((f) => `${r.kind}: ${f}`));
  const saidUnseen = files.filter((r) => { const none = r.from.filter((f) => SEEN[f] === 'not seen'), all = none.length === r.from.length; return J(all ? [] : none) !== J(r.unseen || []) || all !== !!r.unproved; }).map((r) => r.kind);
  ok(notAsked.length === 0 && saidUnseen.length === 0, `a row whose record no real transcript was seen to hold says «not proved» (${files.filter((r) => r.unproved).map((r) => r.kind).join(', ')}), one carrier of several is named (${files.filter((r) => r.unseen).map((r) => `${r.kind}: ${r.unseen.join(', ')}`).join('; ')}), and no other row does`, { notAsked, saidUnseen });
  const unseen = files.flatMap((r) => (r.less || []).filter((k) => !(lessSeen.get(r.kind) || new Set()).has(k)).map((k) => `${r.kind}.${k}`));
  ok(unseen.length === 0, 'what a row says the file says less of really differs in a leg', unseen);
  const others = files.filter((r) => r.id === 'other' && !otherIds.has(r.kind)).map((r) => r.kind);
  ok(others.length === 0, 'a row whose page card has another id shows it in a leg', others);
  // each carrier is a shape the transcript is known to hold (src/record-shape.js), an attachment a card is made of, the rewind's own row or a line
  const known = (f) => (f.startsWith('attachment/') ? String(RS.ATTACHMENT_PAYLOADS[f.slice(11)] || '').startsWith('known') : f === 'last-prompt' ? /case 'last-prompt': return this\._processLastPrompt/.test(MMSRC) : f === 'line' || !!RS.SHAPES['claude:transcript:' + f]);
  const strange = files.flatMap((r) => r.from.filter((f) => !known(f)).map((f) => `${r.kind}: ${f}`));
  ok(strange.length === 0 && !known('system/init') && !known('attachment/never_heard'), 'every carrier a row names is a shape the transcript is known to hold (a stream\'s own record and an unknown attachment are not)', strange);
}

// ═══ §4 A NAMED STORE GIVES IT BACK ═══
console.log('— §4 a named store gives the card back');
const quiet = { log() {}, warn() {}, error() {}, info() {} };
const KA = 'bk-0000000a', P1 = 'bp-00000001';
const GC = mod('src/group-card.js'), NR = mod('src/notice-ring.js'), AF = mod('src/artifacts.js'), HR = mod('src/handed-records.js');
const WL = mod('src/server/writes-lost.js'), BT = mod('src/server/browser-trace.js'), K = mod('src/server/browser-keeper.js'), PRO = mod('src/server/browser-propose.js'), SW = mod('src/browser-switch.js');
const CL = mod('src/server/cleared-line.js');   // row B-8656: the line of a chat that was cleared
const BD = mod('src/server/browser-dialogs.js'), PF = mod('src/server/browser-passkey-file.js');
const sessionOf = () => ({ backend: 'claude', _normalizer: N.createMessageManager('claude', 'S'), _historyLoaded: true, claudeSessionId: SID, backendSessionId: SID, _browserKey: KA, cwd: '/tmp' });
const HISTORY = () => [F(0, user(OPEN, { promptSource: 'sdk' })), F(60, says('msg_end', [{ type: 'text', text: CLOSE }]))];
const groupMail = (n, text = 'the ladder is back') => ({ kind: 'group', fromName: 'Lantern desk', group: { id: 'g-0000abcd', name: 'The shed', at: T0 + n, from: 'Lantern desk', via: 'report' }, shownAt: T0 + 5000 + n, text });
const lostRec = (n) => L(n, sys('session_writes_lost', { error_code: 'ENOSPC', lost: ['transcript'] }));
const DATA = path.join(ROOT, 'data'), HANDED = path.join(ROOT, 'buffers');
for (const d of [DATA, path.join(ROOT, 'home'), path.join(ROOT, 'bin'), path.join(ROOT, 'sock'), path.join(HANDED, HR.DIRNAME)]) fs.mkdirSync(d, { recursive: true });
let clock = T0 + 10000;
const lost = WL.create({ dataDir: DATA, log: () => {}, now: () => clock }), cleared = CL.create({ dataDir: DATA, log: () => {}, now: () => clock, writer: { dirty: (file, { produce }) => fs.writeFileSync(file, produce()) } });   // (its writes land at once: the store writer is another suite's)
// the recorder over a stand-in keeper and bridge (scripts/test-browser-sessions.mjs has the whole of them): a lease granted, then given back
const heard = new Set();
const leaseKeeper = { profile: (id) => (id === P1 ? { id: P1, label: 'shed', provider: 'chromium', record: false, host: null } : null), browserOf: () => ({ state: 'ready', pid: 1 }), leasesOn: () => [], _reg: () => ({ profiles: [], leases: [], browsers: {} }), isEphemeral: () => false,
  onLease: (fn) => { heard.add(fn); return () => heard.delete(fn); }, addDigest: () => () => {}, list: () => ({ profiles: [] }), holdersFor: () => [] };
const relays = new Map(), bridge = { _relays: relays, async tap(sessionId, ref) { const key = `${sessionId}|${ref}`; relays.set(key, { key, sessionId, browserKey: KA, target: { kind: 'attachment', profileId: P1 } }); return { ok: true, key, untap: () => relays.delete(key) }; }, broadcastTo() { return 1; } };
const recorder = () => BT.create({ dataDir: DATA, homeDir: path.join(ROOT, 'home'), keeper: leaseKeeper, bridge, serverSetting: (k) => (k === 'browser.actionTrace' ? true : undefined), broadcast: () => {}, log: quiet, now: () => clock, sweepEveryMs: 0, onSession: () => {}, execFileImpl: (c, a, o, cb) => setTimeout(() => cb(null, '', ''), 1) });
const trace = recorder();
trace.install();
const lease = (kind) => Promise.all([...heard].map((fn) => fn({ kind, browserKey: KA, profileId: P1, sessionId: 's-a' })));
const keeperOf = () => K.create({ dataDir: DATA, homeDir: path.join(ROOT, 'home'), socketDirBase: path.join(ROOT, 'sock'), env: () => ({ PATH: path.join(ROOT, 'bin'), HOME: path.join(ROOT, 'home') }), serverSetting: () => undefined, liveKeys: () => new Set([KA]), install: false, log: quiet, hostKnown: () => false });
const watchOf = () => BD.create({ passkeys: PF.passkeyFileStore({ dataDir: DATA }), log: quiet });   // the passkey watch over the production store's file: no browser, its asks alone
const claims = keeperOf(), watch = watchOf(), proposalsOf = (kp, w) => PRO.cardSource({ proposals: { cardsFor: (key) => kp.proposalsFor(key).map(SW.proposalCardBlock).filter(Boolean) }, dialogs: w });
const cardsOfTrace = (tr) => ({ session } = {}) => (session && session._browserKey ? tr.chatCardsFor(session._browserKey) : []);
const sources = (o) => { N.setBrowserCardSource(o ? cardsOfTrace(o.trace) : null); N.setWritesLostSource(o ? o.lost.cards : null); N.setClearedSource(o ? o.cleared.cards : null); N.setProposalCardSource(o ? proposalsOf(o.keeper, o.watch) : null); };
const handedCopy = { type: 'user', webui_copy: true, _fromWebui: true, msgId: 'w-9', cliUuid: uid(9), timestamp: at(9), message: { role: 'user', content: [{ type: 'text', text: 'bring the ladder' }] } };
const handedFile = (state) => fs.writeFileSync(path.join(HANDED, HR.DIRNAME, SID + '.json'), J({ v: 1, frames: [{ msgId: 'w-9', state, at: T0 + 9000, copy: J(handedCopy) }] }));
/** the history as the hub reads it, with the handed records its folder holds (src/session-store.js, the one drawer) */
async function historyWithHanded(dir) {
  await HR.warm([SID], { dir });
  const sm = Object.assign(Object.create(SS.SessionMessages.prototype), { _all: HISTORY(), _display: [], _buffersDir: dir });
  sm._drawHanded({}, SID);
  return sm._all;
}
const s = sessionOf();
s._normalizer.onOp(() => {});
N.feedLive(s, cleared.note(SID, { before: 'conv-before-0001', name: 'the old shed' }));   // the clear itself, told in the step: what the list holds from here on is the new conversation's
await lease('attach'); clock += 60000; await lease('detach');
N.feedGroupCard(s, groupMail(1));
N.feedPeerCard(s, { fromName: 'VibeSpace', text: 'the account was changed', kind: 'notification' });
s._normalizer.processLive(lostRec(3)); lost.note(lostRec(3), SID); await lost.flush();
for (const c of trace.chatCardsFor(KA)) N.feedBrowserCard(s, c);
claims.blocked({ url: 'https://example.com/login', why: 'sign-in-refused', evidence: 'the page said no', tier: 2, browserKey: KA, sessionId: 's-a', sessionName: 'the shed' });
for (const p of claims.proposalsFor(KA)) N.feedProposalCard(s, SW.proposalCardBlock(p));
await watch.passkeyRegister({ profileId: P1, browserKey: KA, sessionId: 's-a', rpId: 'example.com', user: 'lamp' });
for (const block of watch.passkeyCards(KA)) N.feedProposalCard(s, block);
s._artifacts = AF.apply({}, { op: 'write', path: '/tmp/shed/report.html', host: '', at: T0 + 20000 }).rows;
for (const r of Object.values(s._artifacts)) N.feedArtifactCard(s, AF.cardBlock(r));
s._normalizer.processLive(user('bring the ladder', { _fromWebui: true, msgId: 'w-9', timestamp: at(9) }));
s._normalizer.processLive({ type: 'input_handover', state: 'undelivered', msg_ids: ['w-9'] });
handedFile('undelivered');
const KEPT = H.ROWS.filter((r) => r.home === 'kept');
const byKind = (list) => { const m = new Map(); for (const c of list) { const k = kindOf(c); if (rowNamed.has(k) && rowNamed.get(k).home === 'kept') m.set(k, [...(m.get(k) || []), c]); } return m; };
const saidBy = (list) => list.map((c) => J(c.content)).sort();
const LIVE_KEPT = KEPT.filter((r) => !r.unproved && r.kind !== 'notice/dropped');   // the counted line is only ever drawn from the ring: below
const before = byKind(s._normalizer.messages), first = s._normalizer;
sources({ trace, lost, cleared, keeper: claims, watch });
await N.rebuildHistory(s, 'S', await historyWithHanded(HANDED), {});
const after = byKind(s._normalizer.messages);
ok(s._normalizer !== first, 'the rebuild let the whole list go: a new manager stands');
for (const r of LIVE_KEPT) {
  const a = before.get(r.kind) || [], b = after.get(r.kind) || [], n = r.kind === 'browser-session' ? 2 : 1;
  ok(a.length === n && b.length === n && J(saidBy(a)) === J(saidBy(b)), `«${r.kind}»: fed live, gone with the list, back from ${H.STORES[r.store].at} ${n === 1 ? 'once' : 'as its two cards'} with the same words`, { live: saidBy(a), back: saidBy(b) });
}
{
  sources(null);
  const bare = sessionOf(), empty = path.join(ROOT, 'no-buffers');
  await N.rebuildHistory(bare, 'S', await historyWithHanded(empty), {});
  ok(byKind(bare._normalizer.messages).size === 0 && bare._normalizer.messages.length === 2, 'CONTROL: the same history with empty stores gives none of them back', [...byKind(bare._normalizer.messages).keys()]);
  // «Not confirmed»: the CLI died with no word — only a rebuild draws it, and the next one again
  handedFile('handed');
  const u = sessionOf(), draw = async () => { await N.rebuildHistory(u, 'S', await historyWithHanded(HANDED), {}); return u._normalizer.messages.filter((m) => m.queueState === 'unconfirmed'); };
  const one = await draw(), two = await draw();
  ok(one.length === 1 && two.length === 1 && kindOf(two[0]) === 'message/undelivered' && wordsOf(two[0]) === 'bring the ladder', 'a message whose fate nobody said is drawn from the same record at every rebuild', { one: one.length, two: two.length });
}
{
  // THE BOUNDS: the numbers are the stores' own, and past them the card is not there
  const own = { groups: GC.RING_MAX, notices: NR.RING_BYTES, artifacts: AF.MAX_ROWS, proposals: SW.BLOCKED_KEEP_MAX, lost: WL.MAX_PER_CONVERSATION, cleared: CL.MAX, handed: Number((/^const HANDED_MAX = (\d+);/m.exec(src(H.STORES.handed.by)) || [])[1]), passkeys: Number((/if \(pkAsks\.size > (\d+)\)/.exec(src(H.STORES.passkeys.by)) || [])[1]) };
  const off = Object.entries(H.STORES).filter(([k, v]) => (k in own ? v.keeps !== own[k] : v.keeps !== null)).map(([k, v]) => `${k}: ${v.keeps} ≠ ${own[k]}`);
  ok(off.length === 0, 'each store\'s bound is the store\'s own number (a store with none says null)', off);
  ok(/^const HANDED_FILE_MAX = 8 \* 1024 \* 1024;/m.test(src(H.STORES.handed.by)) && HR.FILE_MAX === 8 * 1024 * 1024 && /^const RECORD_COPY_MAX = 2 \* 1024 \* 1024;/m.test(src(H.STORES.handed.by)) && H.STORES.handed.unit.includes('8 MiB') && H.STORES.handed.unit.includes('2 MiB') && src(H.STORES.handed.by).includes('KC.capDir(dir)') && mod('src/kept-copies.js').CAP_BYTES === 64 * 1024 * 1024 && H.STORES.handed.unit.includes('64 MiB'), 'the handed records\' three other bounds are the wrapper\'s own (a file\'s bytes, the pictures beside it, a picture that stays in its record)');
  const homes = new Set(PRODUCT), used = new Set(KEPT.map((r) => r.store));
  const adrift = Object.entries(H.STORES).filter(([k, v]) => !homes.has(v.by) || !used.has(k)).map(([k]) => k);
  ok(adrift.length === 0 && KEPT.every((r) => !!H.STORES[r.store]), 'each store names a tracked file that keeps its bound and is the home of a row, each kept row names a store', adrift);
  const g = sessionOf();
  for (let i = 1; i <= GC.RING_MAX + 1; i++) N.feedGroupCard(g, groupMail(i, `word ${i}`));
  for (let i = 0; i < 3; i++) N.feedPeerCard(g, { fromName: 'VibeSpace', text: `notice ${i} ` + 'n'.repeat(100000), kind: 'notification' });
  const drawnLive = byKind(g._normalizer.messages);
  await N.rebuildHistory(g, 'S', HISTORY(), {});
  const g1 = byKind(g._normalizer.messages), mails = (m) => (m.get('group') || []).map(wordsOf);
  ok(mails(drawnLive).length === GC.RING_MAX + 1 && mails(g1).length === GC.RING_MAX && !mails(g1).includes('word 1') && mails(g1).includes('word 2'), `past the ring's bound the oldest group card is not given back (${mails(drawnLive).length} live, ${mails(g1).length} back): a trim asks the store, never the kind`);
  await N.rebuildHistory(g, 'S', HISTORY(), {});
  const g2 = byKind(g._normalizer.messages), line = (m) => (m.get('notice/dropped') || []).map(wordsOf);
  ok((g1.get('notice/own') || []).length === 2 && line(g1).length === 1 && J(line(g1)) === J(line(g2)) && line(g1)[0] === NR.droppedText(1), '«notice/dropped»: past the ring\'s bytes the oldest notice is not given back and one counted line says so, at every rebuild', { own: (g1.get('notice/own') || []).length, line: line(g1), again: line(g2) });
  const deep = WL.create({ dataDir: path.join(ROOT, 'home'), log: () => {}, now: () => ++clock });
  for (let i = 1; i <= WL.MAX_PER_CONVERSATION + 1; i++) deep.note(lostRec(20 + i), SID);
  const rows = deep.rowsFor(SID).map((r) => r.uuid);
  ok(rows.length === WL.MAX_PER_CONVERSATION && !rows.includes(uid(21)), 'past its bound the lost-write store drops its oldest record', rows);
}
{
  // A HUB RESTART: a second instance reads the same folder; what a session keeps is in its meta or it is not
  ok(claims.landNow() === true, 'the claim is on disk before the second instance reads it');
  const again = { trace: recorder(), lost: WL.create({ dataDir: DATA, log: () => {}, now: () => clock }), cleared: CL.create({ dataDir: DATA, log: () => {}, now: () => clock }), keeper: keeperOf(), watch: watchOf() };
  const f = sessionOf();
  f._groupCards = JSON.parse(J(s._groupCards)); f._artifacts = JSON.parse(J(s._artifacts));   // as the meta gives them back
  handedFile('undelivered');
  sources(again);
  await N.rebuildHistory(f, 'S', await historyWithHanded(HANDED), {});
  sources(null);
  const back = byKind(f._normalizer.messages);
  const wrong = LIVE_KEPT.filter((r) => H.STORES[r.store].restart !== ((back.get(r.kind) || []).length > 0)).map((r) => `${r.kind}: ${(back.get(r.kind) || []).length}`);
  ok(wrong.length === 0, 'after a hub restart a kept card is back exactly where its store says it outlives one', wrong);
  const { SESSION_FIELDS } = mod('src/session-schema.js'), meta = (k) => (SESSION_FIELDS[k] || {}).persisted;
  ok(!!meta('_groupCards') && !!meta('_artifacts') && meta('_noticeCards') === null, 'the session\'s own stores: group cards and deliverables are in its meta, the notices are not', { g: meta('_groupCards'), a: meta('_artifacts'), n: meta('_noticeCards') });
}
{
  // not proved, by name: the deliverable card of a running service
  const block = { type: 'artifact', key: 'job:jb-0000abcd', kind: 'service', name: 'the shed page', path: '', firstAt: T0, state: 'running' }, v = sessionOf();
  N.feedArtifactCard(v, block);
  const c = v._normalizer.messages[0];
  ok(!!c && kindOf(c) === 'artifact/service' && !!rowNamed.get('artifact/service').unproved && J(KEPT.filter((r) => r.unproved).map((r) => r.kind)) === J(['artifact/service']), '«artifact/service» has its own row and says it is not proved; no other row of a store does', KEPT.filter((r) => r.unproved).map((r) => r.kind));
}

// ═══ §5 WHAT STAYS ═══
console.log('— §5 what neither the file nor a store gives back');
const BIG = 200000, big = 'x'.repeat(BIG);
const sent = (text) => user(text, { _fromWebui: true, msgId: 'w-5', timestamp: at(5) });
const chipBy = (rec) => (text) => [sent(text), rec];
const hand = (state) => ({ type: 'input_handover', state, msg_ids: ['w-5'] });
/** each maker of a row that stays: [kind, what it is, (words) → the records; its last one is the record the row names] */
const STAYS = [
  ['message/never-ran', 'removed from the queue', chipBy({ type: 'queue_op_result', op: 'remove', ok: true, msg_id: 'w-5' })],
  ['message/never-ran', 'put back by a Stop', chipBy({ type: 'queue_dropped', dropId: 'd-1', by: 'stop', items: [{ msgId: 'w-5', text: 'x', started: true }] })],
  ['message/never-ran', 'sent again', chipBy(hand('resent'))],
  ['message/never-ran', 'dismissed', chipBy(hand('dismissed'))],
  ['message/waiting', 'queued', chipBy({ type: 'queue_changed', items: [{ msgId: 'w-5' }] })],
  ['message/waiting', 'handed over', chipBy(hand('handed'))],
  ['message/waiting', 'kept by a Stop', chipBy(hand('kept'))],
  ['hook/other', 'a hook that failed, by a record no transcript was seen to hold', (w) => [L(1, attach({ type: 'hook_error', hookName: 'PostToolUse:Bash', hookEvent: 'PostToolUse', stderr: w }))]],
  ['hook/other', "the stream's own hook record", (w) => [L(1, sys('hook_response', { hook_name: 'PostToolUse:Bash', hook_event: 'PostToolUse', outcome: 'success', exit_code: 0, output: w }))]],
  ['model-line', 'the first record', (w) => [L(1, sys('init', { model: 'claude-opus-5-5', permissionMode: 'default', slash_commands: [w] }))]],
  ['result-line', 'an error', (w) => [{ ...RAN, uuid: uid(1), subtype: 'error_max_turns', is_error: true, result: w }]],
  ['result-line', 'an interrupted turn', (w) => [{ ...RAN, uuid: uid(1), subtype: 'error_during_execution', is_error: true, result: w }]],
  ['result-line', 'a Stop that came late', () => [{ ...RAN, uuid: uid(1), webui_stop_late: { how: 'answered' } }], 'small'],
  ['result-line', 'a turn the CLI began after a Stop', () => [{ ...RAN, uuid: uid(1), webui_stop_hold: { by: 'task', tasks: [{ description: 'sweep' }] } }], 'small'],
  ['auto-allow', 'an ask bypass answered', (w) => [L(1, sys('vs_auto_allow', { request_id: 'ask-9', tool: 'Bash', head: 'ls shed', reason_type: w, reason: w }))]],
  ['copy-stands', 'a copy that stands still', (w) => [L(1, sys('vs_copy_stands', { part: true, host: w }))]],
  ['cli-notice', 'the effort', () => [L(1, sys('per_turn_effort_changed', { per_turn_effort_active: false }))]],
  ['cli-notice', 'the instructions\' size', () => [L(1, sys('instruction_size_warning', { total_chars: 9e15, total_limit_chars: 9e15, file_count: 9e15 }))]],
  ['cli-notice', 'files that did not arrive', (w) => [L(1, sys('file_attachments_missing', { sent_count: 9e15, missing: Array.from({ length: 40 }, (_, i) => ({ reason: i + w })) }))]],
  ['queue-notice', 'a held frame with no bubble', () => [{ type: 'queued_input', msg_id: 'none' }], 'small'],
  ['queue-notice', 'an act on the queue that failed', (w) => [{ type: 'queue_op_result', ok: false, op: 'remove', reason: 'other', detail: w }]],
  ['queue-backstop', 'the turn did not answer', () => [{ type: 'queue_settle', state: 'backstop', ms: 9e15, msg_ids: ['w-5'] }]],
  ['jump', 'a message that jumped the queue', (w) => [{ type: 'jump_notice', text: w, jump: { level: 'now', sender: w, cliName: w, back: w === big ? Array.from({ length: BIG / 4 }, () => 'goal') : [] } }]],
  ['unknown-record', 'a record nobody knows', (w) => [L(1, { type: 'zz_lantern', oil: w })]],
  ['unknown-fields', 'a known record that grew', (w) => [L(1, sys('informational', { content: 'lit', level: 'info', ['zz_' + w]: 1 }))]],
];
const chars = (v) => (typeof v === 'string' ? v.length : v && typeof v === 'object' ? Object.values(v).reduce((n, x) => n + chars(x), 0) : 0);
{
  const reached = new Map();
  for (const [kind, what, make, small] of STAYS) {
    const row = rowNamed.get(kind), of = (w) => live(make(w)).messages.filter((m) => kindOf(m) === kind), one = of('lit'), full = of(big), n = full.length ? chars(full[0].content) : -1;
    const last = make('lit').at(-1), inner = last.type === 'attachment' ? last.attachment.type : null, shape = last.type === 'system' ? 'system/' + last.subtype : inner ? 'attachment/' + inner : last.type;
    const absent = kind === 'unknown-fields' || (inner ? !RS.ATTACHMENT_PAYLOADS[inner] : !RS.SHAPES['claude:transcript:' + shape]);
    reached.set(kind, Math.max(reached.get(kind) || 0, n));
    ok(row.home === 'stays' && one.length === 1 && full.length === 1 && absent && (row.most === null || n <= row.most), `«${kind}», ${what}: its maker draws one card${kind === 'unknown-fields' ? ' of all that grew' : `, no transcript is known to hold «${shape}»`}${small ? '' : `; ${n} characters from words of ${BIG}${row.most === null ? '' : ` (${row.most} at most)`}`}`, { one: one.length, full: full.length, shape, absent, n, most: row.most });
  }
  const free = [...reached].filter(([k, n]) => rowNamed.get(k).most === null && n < BIG).map(([k, n]) => `${k}: ${n}`);
  ok(free.length === 0, 'a row that says its maker sets no bound shows one card as long as it was handed', free);
  const wide = [...reached].filter(([k, n]) => rowNamed.get(k).most !== null && n * 4 < rowNamed.get(k).most).map(([k, n]) => `${k}: ${n} of ${rowNamed.get(k).most}`);
  ok(wide.length === 0, 'a bound a row names is near what its maker reaches (never four times over it)', wide);
  const untold = H.ROWS.filter((r) => r.home === 'stays' && !r.only && !reached.has(r.kind)).map((r) => r.kind);
  ok(untold.length === 0 && H.ROWS.filter((r) => r.home === 'stays').every((r) => typeof r.why === 'string' && r.why.length > 10), 'every row that stays has a leg here and says why', untold);
}

// ═══ §6 WHAT IS NOT KNOWN, AND WHERE A CARD THAT STAYS IS LAID ═══
console.log('— §6 the row of a card, the place of a card that stays');
{
  const strange = { id: 'S:x', role: 'system', status: 'complete', noticeKind: 'lantern', content: [{ type: 'text', text: 'lit' }] };
  ok(H.rowOf(strange) === H.UNKNOWN && H.rowOf(null) === H.UNKNOWN && H.rowOf({}) === H.UNKNOWN && H.UNKNOWN.home === 'stays', 'a card no row knows stays');
  const text = { id: 'S:m:1', role: 'assistant', status: 'complete', content: [{ type: 'text', text: 'lit' }] };
  ok(kindOf(text) === 'text' && H.rowOf(text, { ids: false }) === H.NO_IDS && H.NO_IDS.home === 'stays', 'a card the file would give back stays where its agent stamps no record\'s id');
  ok(H.rowOf({ ...text, role: 'user', ownNotice: true }, { ids: false }).home === 'kept', '…and a card a store gives back is that store\'s for every agent');
  const lostWord = { ...text, role: 'user', queueState: 'undelivered' };
  ok(kindOf(lostWord) === 'message/undelivered' && H.rowOf(lostWord, { ids: false }) === H.NO_IDS && H.STORES.handed.ids === true, '…but for the records only the Claude wrapper writes: another agent\'s undelivered message stays');
  const kinds = H.ROWS.map((r) => r.kind);
  ok(new Set(kinds).size === kinds.length && H.ROWS.every((r) => H.HOMES.includes(r.home) && Object.isFrozen(r)) && Object.isFrozen(H.ROWS), `the table is closed: ${kinds.length} kinds, one row each, one of three homes, frozen`);
  const own = (id) => ({ id, noticeKind: 'jump', content: [{ text: 'lit' }] }), at = (srcLine, more) => ({ role: 'assistant', content: [{ type: 'text', text: 'lit' }], srcLine, ...more });
  const [a, b, c] = ['a', 'b', 'c'].map(own), stand = (list, line = 20, mine = [a, b, c]) => { const m = H.standsBetween(list, new Set(mine), line); return mine.filter((x) => m.has(x)).map((x) => [m.get(x).after, m.get(x).pos]); };
  ok(J(stand([at(4), a, b, at(9), c])) === J([[4, 9], [4, 9], [9, 20]]) && J(stand([a, at(0)], 20, [a])) === J([[-1, 0]]), 'a card kept as it is stands between the record above it in the list and the next one behind it; with none behind it, before the floor');
  ok(J(stand([a, at(12), b, at(7), at(15)], 20, [a, b])) === J([[-1, 7], [-1, 7]]), '…the smallest line behind it, for a card may stand a little out of its record\'s place, and above it none but a smaller one');
  ok(J(stand([a, at(3, { role: 'user', originKind: 'peer-message' }), at(2, { noticeKind: 'code-change-published', role: 'system' }), at(null), at(9)], 20, [a])) === J([[-1, 9]]) && J(stand([at(2), at(5, { role: 'user', originKind: 'peer-message' }), a, at(9)], 20, [a])) === J([[2, 9]]), '…and a card that is told elsewhere than its record stands (another agent\'s message, a code change) says nothing of it');
  // WHAT THE PAGE DRAWS OF THE SAME FACT
  const T = Date.UTC(2026, 3, 1), due = (card, pos, more) => ({ card, pos, at: card.ts || 0, came: card.ts || 0, own: true, ...more }), left = (cards, dues) => { const r = H.ownOn(cards, dues); return [r.cards.map((x) => x.id), r.dues.map((d) => d.card.id)]; };
  const hook = (id, name, output, ts, more) => ({ id, role: 'system', ts, content: [{ type: 'system_info', hookData: { name, output } }], ...more }), told = hook('told', 'SessionStart', 'the tide is out', T);
  const page = (more) => [{ ...at(5), id: 'r5' }, more, { ...at(9), id: 'r9' }];
  const ONE = J([['r5', 'r9'], ['told']]), BOTH = J([['r5', 'file', 'r9'], ['told']]), file6 = (name, output, ts) => page(hook('file', name, output, ts, { srcLine: 6 }));
  ok(J(left(file6('SessionStart', '', T + 400), [due(told, 7)])) === ONE && J(left(file6('Stop', 'the tide is out', T - 400), [due(told, 7)])) === ONE, 'a hook both sides tell is drawn once, the list\'s own: the page\'s goes, of the same name or the same words, within five seconds');
  ok(J(left(file6('SessionStart', 'the tide is out', T + H.HOOK_MS), [due(told, 7)])) === BOTH && J(left(file6('Stop', 'another', T), [due(told, 7)])) === BOTH, '…one of another time, or of another name and other words, is another hook');
  ok(J(H.ownOn(file6('SessionStart', '', T), [due(told, 7)], { knows: (id) => id === 'file' }).cards.map((x) => x.id)) === J(['r5', 'file', 'r9']), '…and one the hub\'s list had beside it is another too');
  const twins = [{ ...at(5), id: 'r5' }, hook('f1', 'SessionStart', '', T, { srcLine: 6 }), hook('f2', 'SessionStart', '', T, { srcLine: 6 }), { ...at(9), id: 'r9' }];
  ok(J(left(twins, [due(told, 7)])[0]) === J(['r5', 'f2', 'r9']) && J(left(twins, [due(told, 7), due({ ...told, id: 'told2' }, 7)])[0]) === J(['r5', 'r9']), 'each kept one answers for one of the page\'s');
  // A PAGE THAT ENDS BETWEEN THE TWO LINES: the next one lays the kept card, and this one draws no second of it
  const cutAt6 = (name, d, to = 7) => { const r = H.ownOn([{ ...at(5), id: 'r5' }, hook('file', name, '', T, { srcLine: 6 })], [due(told, 9, d)], { to }); return [r.cards.map((x) => x.id), r.dues.length]; };
  ok(J([cutAt6('SessionStart', { after: 5 }), cutAt6('SessionStart', { after: 6 }), cutAt6('Stop', { after: 5 }), cutAt6('SessionStart', { after: 6 }, 9)]) === J([[['r5'], 0], [['r5', 'file'], 0], [['r5', 'file'], 0], [['r5'], 1]]), 'a page that ends between the two lines of a kept one draws no second of it and leaves it to the page that has its place; a record outside those lines, or of another name, is drawn', cutAt6('SessionStart', { after: 5 }));
  const odd = (id, kind, ts, more) => ({ id, role: 'system', noticeKind: 'unknown-record', ts, content: [{ kind }], ...more });
  ok(J(left(page(odd('file', 'zz_lantern', T, { srcLine: 6 })), [due(odd('o1', 'zz_lantern', T + 10), 7), due(odd('o2', 'zz_beacon', T + 10), 7)])) === J([['r5', 'r9'], ['o1', 'o2']]) && J(left(page(odd('file', 'zz_lantern', T, { srcLine: 6 })), [due(odd('o2', 'zz_beacon', T + 10), 7)])[0]) === J(['r5', 'file', 'r9']), 'a record no table knows: the page\'s own of that kind goes, another kind\'s stands beside it');
  const cutNote = (id, text, more) => ({ id, role: 'system', noticeKind: 'rewound', content: [{ text }], ...more });
  const both = H.ownOn(page(cutNote('file', 'in no number', { srcLine: 6 })), [due(cutNote('told', 'four taken back'), 7, { after: 5 }), due(own('beside'), 7)]);
  ok(J(both.cards.map((x) => x.id)) === J(['r5', 'told', 'r9']) && J(both.dues.map((d) => d.card.id)) === J(['beside']) && !both.cards[1].rewound, 'a rewind\'s notice goes in the place of the page\'s own of that cut, unmarked, and first: the cards laid after it look for one there', both.cards);
  ok(J(left(page(cutNote('file', 'in no number', { srcLine: 5 })), [due(cutNote('told', 'four', { srcLine: 3 }), 7, { after: 2 })])[0].filter((x) => x !== 'r5' && x !== 'r9').sort()) === J(['file', 'told']) && J(left(page(cutNote('file', 'in no number', { srcLine: 6 })), [due(cutNote('told', 'four'), 7, { after: 6 })])[0].filter((x) => x !== 'r5' && x !== 'r9').sort()) === J(['file', 'told']), '…another cut\'s stands beside it: one whose row is another line, or stands outside the two lines');
  // THE ORDER THE LIST HAD THEM IN (`seat`), whatever their clocks say
  const seatDue = (id, clock, seat, more) => due({ ...own(id), role: 'system', ts: clock }, 9, { seat, ...more }), laid = (dues, opts, cards = [{ ...at(5), id: 'r5' }, { ...at(9), id: 'r9' }]) => { const r = H.ownOn(cards, dues); return H.putIn(r.cards, H.layIn(r.cards, r.dues, opts)).map((x) => x.id); };
  ok(J(laid([seatDue('typed', T, 4), seatDue('ended', T + 20, 3)])) === J(['r5', 'ended', 'typed', 'r9']) && J(laid([{ ...seatDue('typed', T, 4), seat: undefined }, { ...seatDue('ended', T + 20, 3), seat: undefined }])) === J(['r5', 'typed', 'ended', 'r9']), 'two kept ones stand in the order the list had them; a store\'s cards, which have no such place, by their clocks');
  ok(J(laid([seatDue('typed', T, 4), seatDue('ended', T + 20, 3), { ...seatDue('store', T + 10, 0), seat: undefined, own: false }])) === J(['r5', 'store', 'ended', 'typed', 'r9']), '…and a store\'s card between their clocks comes between no two of them in the wrong order');
  const rewoundAt = (seat) => ({ card: cutNote('note', 'four taken back', { ts: T + 5 }), pos: 9, after: 5, at: T + 5, came: T + 5, own: true, seat });
  ok(J(laid([rewoundAt(3), seatDue('hook', T + 9, 4)])) === J(['r5', 'note', 'hook', 'r9']) && J(laid([rewoundAt(5), seatDue('hook', T + 9, 4)])) === J(['r5', 'hook', 'note', 'r9']), 'what was told behind a rewind\'s notice stands behind it, no press known; what stood above it, above');
  // THE LINE OF A CARD's RECORD, beside the card: asked for by who must know where the file has it, and told to no page
  const peer = { id: 'S:s1', role: 'user', originKind: 'peer-message', content: [] }, seen = J(peer); H.setRecordLine(peer, 31); const got31 = H.fileLine(peer), quiet = J(peer) === seen && H.fileLine({ ...peer }) === null && peer.srcLine === undefined; H.setRecordLine(peer, null);
  ok(got31 === 31 && quiet && H.fileLine(peer) === null && H.fileLine({ srcLine: 0 }) === 0 && H.fileLine(null) === null, 'the line of a card\'s record, where the card stands elsewhere: known beside it, and no page is told', { got31, quiet });
  ok(J(left(page({ ...at(6), id: 'x' }), [{ card: told, pos: 7, at: T, came: T }])) === J([['r5', 'x', 'r9'], ['told']]), 'a store\'s card is no business of this: it is laid as ever');
  // THE CHIP OF A MESSAGE says whether the agent ever had it: every state of the chip's own table has its answer here, a new one is red
  const CHIPS = { queued: 'message/waiting', handed: 'message/waiting', kept: 'message/waiting', steered: 'message', read: 'message', undelivered: 'message/undelivered', unconfirmed: 'message/undelivered', removed: 'message/never-ran', stopped: 'message/never-ran', resent: 'message/never-ran', dismissed: 'message/never-ran' };
  const states = mod('src/queue-chips.js').QUEUE_STATES, chipOff = [...new Set([...states, ...Object.keys(CHIPS)])].filter((q) => !states.includes(q) || kindOf({ id: 'S:u', role: 'user', queueState: q, content: [{ type: 'text', text: 'lit' }] }) !== CHIPS[q]);
  ok(chipOff.length === 0, `each of the ${states.length} chip states (src/queue-chips.js) has its row: only a message the agent read is the file's`, chipOff);
}
report();
