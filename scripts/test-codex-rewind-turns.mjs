#!/usr/bin/env node
// B-437e unit 3a: A CODEX CONVERSATION IS TAKEN BACK BY TURN. Codex's thread/revert names a TURN; the page holds MESSAGES. Held here, in this
// process, over the real normalizer, the real merge and the real reader (the wrapper's own side: test-codex-rewind-wrapper):
//   ① which turns went (src/codex-turns.js)      ② which message began which turn, from the files of the real program
//   ③ …and live, from the wrapper's `user_turn`  ④ the merge: our copy takes over the turn the program's copy names, and what that copy says of it
//   ⑤ our own take-back: struck, one notice, the answer      ⑥ a hub that starts again draws the same page, a message that waited too
//   ⑦ a take-back somebody else made             ⑧ the file it goes on in, known with no walk
//   ⑨ the press «Rewind to here»: what it says first, the one frame, every refusal by name, two pages at once through the hub's own door for
//     a page's frames (the page over it: test-codex-rewind-chrome)
// THE BYTES ARE THE REAL PROGRAM's (scripts/fixtures/codex-taken-back-0.177.3.json, its `about`): the conversation 11 15 16, taken back
// before 16, then 17 101. The output ring is laid here in the wrapper's own shapes. No CLI, no process, no vendor call.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const HOME = scratch('codex-rewind-turns');
fs.mkdirSync(HOME, { recursive: true });
process.env.HOME = HOME;   // BEFORE the codex modules load: their sessions root is the scratch HOME's ~/.codex/sessions
delete process.env.CODEX_HOME;
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const MUT = mutantCopies('codex-rewind-turns', REPO);
const TURNS = 'src/codex-turns.js', MANAGER = 'src/codex-message-manager.js', STORE = 'src/codex-session-store.js', MERGE = 'src/codex-merge.js';
const { isPersonPrompt } = require(path.join(REPO, 'src/rewind-cut.js')), { takenBack, turnOfItem } = require(path.join(REPO, TURNS));
const { CodexMessageManager } = require(path.join(REPO, MANAGER));
const S = require(path.join(REPO, STORE)), C = require(path.join(REPO, 'src/adapters/codex.js')), F = require(path.join(REPO, 'src/discovery-facts.js'));
const red = (file, from, to, tag) => MUT.load(file, anchored(read(file), from, to, tag), tag);

// ── the conversation ──
const FIX = JSON.parse(read('scripts/fixtures/codex-taken-back-0.177.3.json')).files, names = Object.keys(FIX).sort();
const [A1, A2, A3, A4, B1, B2, K1, K2] = ['01', '1a', '25', '30', '31', '46', '47', '53'].map((t) => names.find((n) => F.codexFileIdOf(n).endsWith('0000000000' + t)));
const ONE = F.codexThreadIdOf(A1), recsOf = (n) => FIX[n].map((l) => JSON.parse(l));
const numOf = (p) => (/VS-U(\d+)/.exec((p.content || []).map((c) => c.text || '').join('')) || [])[1] || null;
const said = (r) => (r.type === 'response_item' && r.payload.type === 'message' ? r.payload : null);
/** the turn of each question, as the program's own files name it: number → turn id */
const TURN = Object.fromEntries(names.flatMap(recsOf).map(said).filter((p) => p && p.role === 'user' && numOf(p)).map((p) => [numOf(p), p.internal_chat_message_metadata_passthrough.turn_id]));
const later = (ts, ms) => new Date(Date.parse(ts) + ms).toISOString();
const event = (ts, type, fields) => ({ timestamp: ts, type: 'event_msg', payload: { type, ...fields } });
const bubble = (ts, words, msgId) => ({ timestamp: ts, type: 'response_item', payload: { type: 'message', role: 'user', webui_msg_id: msgId, content: [{ type: 'input_text', text: words }] } });
/** what the wrapper's output ring holds of a file's turns: our copy of the question (the server's and the wrapper's, one id) before the
 *  turn's begin, the begin, `user_turn`, the answer, the end */
function ringOf(n, { userTurn = true } = {}) {
  const recs = recsOf(n), out = [];
  for (const r of recs) {
    const p = said(r), t = r.type === 'event_msg' ? r.payload.type : '';
    if (t === 'task_started') {
      const q = recs.map((x) => [x, said(x)]).find(([, u]) => u && u.role === 'user' && numOf(u) && u.internal_chat_message_metadata_passthrough.turn_id === r.payload.turn_id);
      const id = 'm-' + numOf(q[1]), words = q[1].content[0].text;
      out.push(bubble(later(r.timestamp, -30), words, id), bubble(later(r.timestamp, -25), words, id), event(r.timestamp, 'task_started', { turn_id: r.payload.turn_id }));
      if (userTurn) out.push(event(later(r.timestamp, 3), 'user_turn', { msg_id: id, turn_id: r.payload.turn_id, began: true }));
    } else if (t === 'task_complete') out.push(event(r.timestamp, t, { turn_id: r.payload.turn_id }));
    else if (p && p.role === 'assistant') { const { id, internal_chat_message_metadata_passthrough: md } = p; out.push({ timestamp: r.timestamp, type: 'response_item', payload: { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: p.content.map((b) => b.text).join('') }], phase: null, item_id: id, thread_id: ONE, turn_id: md.turn_id } }); }
  }
  return out;
}
const R3 = ringOf(A3), R4 = ringOf(A4), META4 = recsOf(A4)[0], ASKED_AT = later(META4.timestamp, -10), DONE_AT = later(META4.timestamp, 5);
const ask = event(ASKED_AT, 'rewind_out', { request_id: 'vsr-1', before_turn_id: TURN[16], at: Date.parse(ASKED_AT) });
const answered = event(DONE_AT, 'rewind_answer', { request_id: 'vsr-1', before_turn_id: TURN[16], result: { path: `/srv/${A4}` } });

/** the page a list of messages draws: a question's number, an answer's in brackets, a struck one between ~, a notice as its count */
const page = (messages) => messages.map((m) => {
  if (m.noticeKind === 'rewound') { const d = m.content[0].rewindData; return `[back ${d.placed ? `${d.taken}/${d.prompts}` : d.unread ? 'unread' : '?'}]`; }
  const t = (m.content || []).map((c) => c.text || '').join(''), hit = /VS-([UA])(\d+)/.exec(t);
  if (!hit) return null;
  const s = hit[1] === 'U' ? hit[2] : `(${hit[2]})`; return m.rewound ? `~${s}~` : s;
}).filter(Boolean).join(' ');
const managed = (recs, MM = CodexMessageManager) => { const mm = new MM('w-rewind'); mm.convertHistory(recs); return mm; };
const byNum = (mm, n) => mm.messages.find((m) => m.role === 'user' && numOf(m) === String(n));
/** each question's stamp: the turn it began, `joined`, or none */
const stamps = (mm) => mm.messages.filter((m) => m.role === 'user' && numOf(m)).map((m) => `${numOf(m)}:${m.turnId ? Object.keys(TURN).find((k) => TURN[k] === m.turnId) || m.turnId : m.startsTurn === false ? 'joined' : 'none'}`).join(' ');
/** feed records as they come in; → the operations every page of the conversation gets */
function live(mm, recs) { const ops = []; mm.onOp((op) => ops.push(op)); for (const r of recs) mm.processLive(r); return ops; }

console.log('— ① which turns went');
{
  const t = (n, ms) => `${(1767225600000 + ms).toString(16).padStart(12, '0').replace(/^(.{8})/, '$1-')}-7${String(n).padStart(3, '0')}-8000-000000000000`;
  const ALL = { a: t(1, 0), b: t(2, 1000), c: t(3, 2000), d: t(4, 3000) }, none = () => undefined;
  const which = (at, placeOf = none, of = takenBack) => { const goes = of(at, placeOf); return Object.keys(ALL).filter((k) => goes(ALL[k])).join(''); };
  ok(which({ before: ALL.b }) === 'bcd' && which({ before: ALL.a }) === 'abcd' && which({ before: t(9, 2500) }) === 'd', 'our own ask names a turn: it and every later one, also where this view holds none of its cards', [which({ before: ALL.b }), which({ before: ALL.a }), which({ before: t(9, 2500) })]);
  ok(which({ after: ALL.b }) === 'cd' && which({ after: null }) === 'abcd' && which({ after: ALL.d }) === '' && which({}) === '', 'known by the last turn that stands: the later ones; none stands: all; not known: none', [which({ after: ALL.b }), which({ after: null }), which({ after: ALL.d }), which({})]);
  ok(which({ after: ALL.b, since: [ALL.d] }) === 'c' && which({ after: null, since: [ALL.d] }) === 'abc', 'a turn begun while the list was on its way stands', [which({ after: ALL.b, since: [ALL.d] }), which({ after: null, since: [ALL.d] })]);
  ok(which({ before: ALL.b, through: ALL.c }) === 'bc' && which({ after: ALL.a, through: ALL.c }) === 'bc' && which({ before: ALL.b, through: ALL.d }) === 'bcd' && which({ before: ALL.b, since: [ALL.d] }) === 'bc', 'none that began after it: known by the last one begun by then, or by name', [which({ before: ALL.b, through: ALL.c }), which({ after: ALL.a, through: ALL.c }), which({ before: ALL.b, through: ALL.d }), which({ before: ALL.b, since: [ALL.d] })]);
  ok(which({ before: ALL.b, at: 1767225600000 + 2500 }) === 'bc' && which({ after: null, at: 1767225600000 + 3000 }) === 'abc', '…or by the moment it was asked, where no begin had been read by then: a turn\'s id says when it began', [which({ before: ALL.b, at: 1767225600000 + 2500 }), which({ after: null, at: 1767225600000 + 3000 })]);
  ok(takenBack({ before: ALL.a }, none)('') === false && takenBack({ after: null }, none)('') === false, 'what belongs to no turn is in none that went');
  const placed = { [ALL.d]: 1, [ALL.a]: 2, [ALL.b]: 3, [ALL.c]: 4 };   // the machine's clock was set back after the first of them
  ok(which({ before: ALL.a }, (x) => placed[x]) === 'abc' && which({ before: 'turn-2' }, (x) => ({ 'turn-2': 1, [ALL.c]: 2 })[x]) === 'c' && takenBack({ before: 'turn-2' }, none)('turn-3') === false, 'the order their begins were read in comes first, the id\'s time only where one was not read; an id that says no time: itself alone', which({ before: ALL.a }, (x) => placed[x]));
  const Timed = red(TURNS, 'if (i !== undefined && j !== undefined) return i > j;', '', 'by-id-alone').takenBack;
  ok(which({ before: ALL.a }, (x) => placed[x], Timed) === 'abcd', 'RED (the order read not asked): a turn that began before it goes with it', which({ before: ALL.a }, (x) => placed[x], Timed));
}

console.log('— ② which message began which turn, from the files');
{
  const all = names.map((n) => [n, stamps(managed(recsOf(n)))]);
  const want = { [A1]: '11:11 12:12 13:13', [A2]: '14:14', [A3]: '15:15 16:16', [A4]: '17:17 101:101', [B1]: '41:41 42:42', [B2]: '43:43', [K1]: '102:102', [K2]: '103:103' };
  ok(all.every(([n, s]) => s === want[n]), 'each question bears its own turn, in all eight files of the real run', all.filter(([n, s]) => s !== want[n]));
  const users = managed(recsOf(A1)).messages.filter((m) => m.role === 'user'), places = users.filter(isPersonPrompt);
  ok(users.length === 4 && !numOf(users[0]) && users[0].originKind === 'program-note' && places.map(numOf).join() === '11,12,13', 'the surroundings the program writes first in a turn are no message of the person\'s: no turn, no place to go back to', users.map((m) => [numOf(m), m.turnId, m.startsTurn]));
  // …and what an AGENTS.md says, which Codex puts before them in that record under a source of its own (`agents_md`; laid here by its source, 0.177.3: the recorded run had none). Read as a person's words it would begin the turn, and the message would not
  const withAgents = (type) => recsOf(A1).map((r) => {
    if (!said(r) || said(r).role !== 'user' || numOf(said(r))) return r;
    const s = JSON.parse(JSON.stringify(r)), md = s.payload.internal_chat_message_metadata_passthrough;
    s.payload.content.unshift({ type: 'input_text', text: '# AGENTS.md instructions for /srv/stand-in\n\n<INSTRUCTIONS>\nIndent with tabs.\n</INSTRUCTIONS>' });
    md.content_item_kinds.unshift('agents_md.instructions'); md.content_item_metadata.unshift({ provenance: { type } }); return s;
  });
  const PLAIN = '|11:11 12:12 13:13', head = (mm) => { const u = mm.messages.find((m) => m.role === 'user'); return `${isPersonPrompt(u) ? 'a place' : ''}|${stamps(mm)}`; };
  const agents = withAgents('agents_md'), withOurs = (store) => stamps(managed(store.mergeCodexRecords(agents, ringOf(A1, { userTurn: false }))));   // …with our own copies of the messages, whose turns the merge tells
  const Alone = MUT.write(TURNS, anchored(read(TURNS), "new Set(['harness', 'agents_md', 'skills', 'tool', 'developer_instructions'])", "new Set(['harness'])", 'harness-alone'), 'harness-alone');
  const alone = (file) => red(file, "require('./codex-turns.js')", `require(${JSON.stringify(Alone)})`, 'harness-alone'), wrong = [head(managed(agents, alone(MANAGER).CodexMessageManager)), withOurs(alone(MERGE))];
  ok(head(managed(agents)) === PLAIN && `|${withOurs(S)}` === PLAIN, 'with an AGENTS.md before them in that record: the first message still began its turn, from the files alone and beside our own copy of it, and the record is no place to go back to', [head(managed(agents)), withOurs(S)]);
  ok(wrong.join(' / ') === 'a place|11:joined 12:12 13:13 / 11:joined 12:12 13:13', 'RED (the program\'s own context alone known as its words, by the normalizer and by the merge): the instructions are a place to go back to, and the first message is none', wrong);
  const OTHERS = ['skills', 'tool', 'developer_instructions'];
  ok(OTHERS.every((type) => head(managed(withAgents(type))) === PLAIN), 'the same for each other source Codex names as its own: a skill, a tool, the settings\' instructions', OTHERS.map((type) => head(managed(withAgents(type)))));
  ok(['user', 'a-later-name'].every((type) => head(managed(withAgents(type))) !== PLAIN), 'a part of a person\'s, or of a name not known here: never taken for the program\'s words');
  // files of 0.153 to 0.160 name each part's kind and no source; a file written on by a later program names the source «unknown» (B-2057: src/codex-turns.js programsNote)
  const sourceless = agents.map((r) => { const s = JSON.parse(JSON.stringify(r)), p = said(s); if (p && p.internal_chat_message_metadata_passthrough) delete p.internal_chat_message_metadata_passthrough.content_item_metadata; return s; });
  const NoKind = red(MANAGER, "require('./codex-turns.js')", `require(${JSON.stringify(MUT.write(TURNS, anchored(read(TURNS), ' || !!programsNote(item);', ';', 'kind-unread'), 'kind-unread'))})`, 'kind-unread').CodexMessageManager, unread = head(managed(sourceless, NoKind));
  ok(head(managed(sourceless)) === PLAIN && ['unknown', 'user_configured'].every((type) => head(managed(withAgents(type))) === PLAIN), 'where a record names the kind of its parts and no source, the kind says it: the first message began its turn there too', [head(managed(sourceless)), head(managed(withAgents('unknown'))), head(managed(withAgents('user_configured')))]);
  ok(unread === '|11:joined 12:12 13:13', 'RED (the kind not asked): the first message is no place to go back to', unread);
  // a picture alone that the program could not take: it puts words of its own in its place, under its own source; the message is the person's all the same
  const pictured = recsOf(A1).map((r) => { if (!said(r) || said(r).role !== 'user' || numOf(said(r)) !== '11') return r; const s = JSON.parse(JSON.stringify(r)), md = s.payload.internal_chat_message_metadata_passthrough; md.content_item_kinds = ['images.unsupported']; md.content_item_metadata = [{ provenance: { type: 'harness', hook: false } }]; return s; });
  const Media = red(MANAGER, "require('./codex-turns.js')", `require(${JSON.stringify(MUT.write(TURNS, anchored(read(TURNS), ' && !(Array.isArray(kinds) && LOST_MEDIA.test(kinds[i]))', '', 'media-unread'), 'media-unread'))})`, 'media-unread').CodexMessageManager;
  ok(head(managed(pictured)) === PLAIN && head(managed(pictured, Media)) === '|11:joined 12:12 13:13', 'a message of one picture the program could not take began its turn; RED (its kind not asked): it is no place to go back to', [head(managed(pictured)), head(managed(pictured, Media))]);
  const joinedBy = (recs, k, words = 'VS-U900 and this too') => { const i = recs.findIndex((r) => said(r) && said(r).role === 'user' && numOf(said(r)) === k); const s = JSON.parse(JSON.stringify(recs[i])); s.payload.content[0].text = words; s.timestamp = later(s.timestamp, 4); return [...recs.slice(0, i + 1), s, ...recs.slice(i + 1)]; };
  const steered = managed(joinedBy(recsOf(A1), '12'));
  ok(stamps(steered) === '11:11 12:12 900:joined 13:13' && !isPersonPrompt(byNum(steered, 900)) && isPersonPrompt(byNum(steered, 12)), 'a message steered into a running turn joined it: no turn of its own, no place to go back to', stamps(steered));
  const goalRecs = recsOf(A1).map((r) => { if (!said(r) || numOf(said(r)) !== '12') return r; const g = JSON.parse(JSON.stringify(r)); g.payload.content[0].text = 'Continue working toward the active thread goal.\n<objective>\nship it\n</objective>'; return g; });
  const goal = managed(joinedBy(goalRecs, '13', 'VS-U901 more')), i12 = goalRecs.findIndex((r) => said(r) && said(r).role === 'user' && /active thread goal/.test(said(r).content[0].text));
  const typed = JSON.parse(JSON.stringify(goalRecs[i12])); typed.payload.content[0].text = 'VS-U902 a word meanwhile'; typed.timestamp = later(typed.timestamp, 4);
  const intoGoal = managed([...goalRecs.slice(0, i12 + 1), typed, ...goalRecs.slice(i12 + 1)]);
  ok(stamps(goal) === '11:11 13:13 901:joined' && stamps(intoGoal) === '11:11 902:joined 13:13', 'a goal\'s own words begin its turn: a message typed into it joined it', [stamps(goal), stamps(intoGoal)]);
  const begun = recsOf(A1).findIndex((r) => r.type === 'event_msg' && r.payload.type === 'task_started' && r.payload.turn_id === TURN[12]);
  const tail = managed(recsOf(A1).slice(begun + 1));
  ok(stamps(tail) === '12:none 13:13', 'a view that begins inside a turn: whether that question began it is not known, so it bears none', stamps(tail));
  const bare = managed(recsOf(A1).map((r) => { if (!said(r)) return r; const x = JSON.parse(JSON.stringify(r)); delete x.payload.internal_chat_message_metadata_passthrough; return x; }));
  ok(stamps(bare) === '11:none 12:none 13:none', 'an older program\'s file names no turn: none is made up', stamps(bare));
  ok(turnOfItem({ type: 'agent_message', turn_id: TURN[17], internal_chat_message_metadata_passthrough: { turn_id: TURN[17] } }) === '' && turnOfItem({ type: 'reasoning', turn_id: TURN[17] }) === TURN[17], 'a sub-agent\'s message names no turn of this conversation: what it bears is the sub-agent\'s');
  const Own = red(MANAGER, 'if (row && (ours ? began === true : opensTurn(item))) row.opened = true;', 'if (row) row.opened = true;', 'own-words').CodexMessageManager;
  ok(stamps(managed(recsOf(A1), Own)) === '11:joined 12:12 13:13', 'RED (the program\'s own words taken for what the turn began with): the first question of a conversation is no place to go back to', stamps(managed(recsOf(A1), Own)));
}

console.log('— ③ live: the bubble, the turn\'s begin, the wrapper\'s word');
{
  const mm = managed([]), ops = live(mm, R3), m15 = byNum(mm, 15), m16 = byNum(mm, 16);
  ok(stamps(mm) === '15:15 16:16' && mm.messages.filter((m) => m.role === 'user').length === 2, 'each question, drawn once from its two copies, bears its turn', stamps(mm));
  const edits = ops.filter((o) => o.op === 'edit' && o.fields && 'turnId' in o.fields);
  ok(edits.length === 2 && edits[0].id === m15.id && edits[0].fields.turnId === TURN[15] && edits[1].id === m16.id && edits[1].fields.turnId === TURN[16], 'every page is told: one edit a question, the turn alone', edits);
  const n = managed([]), late = live(n, [...ringOf(A3, { userTurn: false }), event(later(R3.at(-1).timestamp, 5), 'user_turn', { msg_id: 'm-16', turn_id: TURN[16], began: false }), event(later(R3.at(-1).timestamp, 6), 'user_turn', { msg_id: 'm-none', turn_id: TURN[15], began: true })]);
  ok(stamps(n) === '15:none 16:joined' && late.some((o) => o.op === 'edit' && o.fields && o.fields.startsTurn === false && o.id === byNum(n, 16).id), 'one that joined a turn is said as such; a word about a message that is not here changes nothing', stamps(n));
  const q = managed([]); live(q, [...ringOf(A3, { userTurn: false }), event(later(R3.at(-1).timestamp, 5), 'user_turn', { msg_id: 'm-16', turn_id: TURN[16] })]);
  ok(stamps(q) === '15:none 16:none' && page((live(q, [answered]), q.messages)) === '15 (15) ~16~ ~(16)~ [back 2/1]', 'whether it began that turn is not known: it bears neither word, and goes with its turn', [stamps(q), page(q.messages)]);
  const word = event(R3[0].timestamp, 'user_turn', { msg_id: 'm-77', turn_id: TURN[15], began: false }), f = managed([]); live(f, [word, bubble(later(R3[0].timestamp, 1), 'VS-U77 in between', 'm-77')]);
  ok(stamps(f) === '77:joined', 'the word may come before the bubble it is about (a steer\'s answer and its item in one piece)', stamps(f));
  const Early = red(MANAGER, 'if (said) this._joinTurn(', 'if (false) this._joinTurn(', 'word-lost').CodexMessageManager, e = managed([], Early); live(e, [word, bubble(later(R3[0].timestamp, 1), 'VS-U77 in between', 'm-77')]);
  ok(stamps(e) === '77:none', 'RED (the word not kept for it): that message belongs to no turn', stamps(e));
}

console.log('— ④ the merge: whose turn our copy bears, and which copy it is a twin of');
{
  const hist = [...recsOf(A1).slice(0, recsOf(A1).findIndex((r) => r.type === 'event_msg' && r.payload.turn_id === TURN[12])), ...recsOf(A3).slice(1)];
  const older = ringOf(A3, { userTurn: false }), merged = S.mergeCodexRecords(hist, older), mm = managed(merged);
  ok(page(mm.messages) === '11 (11) 15 (15) 16 (16)' && stamps(mm) === '11:11 15:15 16:16', 'our copy of a question stays and bears the turn the program\'s copy names', [page(mm.messages), stamps(mm)]);
  ok(byNum(mm, 15).webuiMsgId === 'm-15' && older.every((r) => !(r.payload.internal_chat_message_metadata_passthrough)), '…it is ours (its own id), and the ring\'s records are not written on');
  const Dropped = red(MERGE, 'if (!twin || !twin.turnId) return;', 'return;', 'turn-lost');
  ok(stamps(managed(Dropped.mergeCodexRecords(hist, older))) === '11:11 15:none 16:none', 'RED (the twin\'s turn let go): no question sent from the page can be gone back to after a restart', stamps(managed(Dropped.mergeCodexRecords(hist, older))));
  // sent from here while a turn ran that began in Codex's own terminal, then steered into it: our copy stands before that turn's begin
  const i16 = recsOf(A3).findIndex((r) => said(r) && numOf(said(r)) === '16'), s900 = JSON.parse(JSON.stringify(recsOf(A3)[i16])); s900.payload.content[0].text = 'VS-U900 and this too'; s900.payload.id = s900.payload.id.replace(/\d{3}$/, '900'); s900.timestamp = later(s900.timestamp, 4);
  const mixed = [...recsOf(A3).slice(0, i16 + 1), s900, ...recsOf(A3).slice(i16 + 1)], ours900 = [bubble(later(recsOf(A3).find((r) => r.type === 'event_msg' && r.payload.turn_id === TURN[16]).timestamp, -5), 'VS-U900 and this too', 'm-900')];
  const joined = (Store) => stamps(managed(Store.mergeCodexRecords(mixed, ours900)));
  ok(joined(S) === '15:15 900:joined 16:16', 'the program\'s own order says which message a turn began with, wherever our copy stands', joined(S));
  const Order = red(MERGE, 'began: first === undefined ? null : !first }', 'began: first === undefined ? null : true }', 'no-order');
  ok(joined(Order) === '15:15 900:16 16:joined', 'RED (that order not read): the steered message is taken for the one the turn began with', joined(Order));
  // the words taken back are typed again, in Codex's own terminal: the file holds them once, and no copy of ours was made of them
  const same = recsOf(A4).map((r) => { if (!said(r) || numOf(said(r)) !== '17') return r; const x = JSON.parse(JSON.stringify(r)); x.payload.content[0].text = said(R3.find((q) => said(q) && numOf(said(q)) === '16')).content[0].text; return x; });
  const files = [...hist.slice(0, hist.findIndex((r) => r.type === 'event_msg' && r.payload.turn_id === TURN[16])), ...same.slice(1)], ring = [...R3, ask, answered];
  const now = (Store) => page(managed(Store.mergeCodexRecords(files, ring)).messages);
  ok(now(S) === '11 (11) 15 (15) ~16~ ~(16)~ [back 2/1] 16 (17) 101 (101)', 'the same words sent again after a take-back are a message of their own', now(S));
  const Claims = red(MERGE, 'l.findIndex((c) => !turnId || !turnOfClaim(c))', 'l.findIndex(() => true)', 'claims-any');
  ok(now(Claims) === '11 (11) 15 (15) ~16~ ~(16)~ [back 2/1] (17) 101 (101)', 'RED (a claim whose turn is known held for any): the new question is taken for the copy of the one taken back, and is not drawn', now(Claims));
  // …and another conversation's message, sent to this one while it was idle: its turn is said by its own id, as a queued one's
  const words16 = said(same.find((r) => said(r) && said(r).role === 'user' && said(r).internal_chat_message_metadata_passthrough.turn_id === TURN[17])).content[0].text, at16 = R3.findIndex((r) => r.payload.type === 'user_turn' && r.payload.turn_id === TURN[16]);
  const idle = { timestamp: later(R3[at16].timestamp, 1), type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: words16 }], webui_peer: { name: 'alpha', body: null, kind: 'peer' }, webui_queue_id: 'peer-7-1', webui_after_commit: true } }, its = event(R3[at16].timestamp, 'user_turn', { msg_id: 'peer-7-1', turn_id: TURN[16], began: true });
  const ringP = [...R3.filter((r) => !/^m-16$/.test(r.payload.webui_msg_id || r.payload.msg_id || '')), ask, answered]; ringP.splice(ringP.findIndex((r) => r.payload.type === 'task_started' && r.payload.turn_id === TURN[16]) + 1, 0, its, idle);
  const nowP = (Store) => page(managed(Store.mergeCodexRecords(files, ringP)).messages);
  ok(nowP(S) === '11 (11) 15 (15) ~16~ ~(16)~ [back 2/0] 16 (17) 101 (101)', 'another conversation\'s message taken back: the same words typed again are drawn too', nowP(S));
  const Nameless = red(MERGE, 'const turnOfClaim = (c) => (said.get(c.id) || {}).turnId;', "const turnOfClaim = () => '';", 'nameless-claim');
  ok(nowP(Nameless) === '11 (11) 15 (15) ~16~ ~(16)~ [back 2/0] (17) 101 (101)', 'RED (the turn said for it not read): they are taken for its copy, and are not drawn', nowP(Nameless));
}

console.log('— ⑤ our own take-back, live');
{
  const before = () => { const mm = managed([]); live(mm, R3); return mm; };
  const mm = before(), ops = live(mm, [ask]);
  ok(ops.length === 0 && mm.rewindAskedOut() && mm.rewindAskedOut().id === 'vsr-1' && mm.rewindAskedOut().at === Date.parse(ASKED_AT) && !mm.rewindAnswered('vsr-1'), 'the ask is out: nothing is drawn, and it is known as out', [ops, mm.rewindAskedOut()]);
  const back = live(mm, [answered]), meta = back.find((o) => o.op === 'meta' && o.subtype === 'rewind-answer'), struck = back.find((o) => o.subtype === 'rewound');
  ok(page(mm.messages) === '15 (15) ~16~ ~(16)~ [back 2/1]', 'answered: the question and all that followed are struck, one notice says how many', page(mm.messages));
  ok(!!meta && meta.data.requestId === 'vsr-1' && meta.data.taken === 2 && meta.data.already === false && meta.data.answer.result.path === `/srv/${A4}` && mm.rewindAskedOut() === null && mm.rewindAnswered('vsr-1'), 'the answer goes to whoever pressed, and no ask is out any more', meta);
  ok(!!struck && struck.data.ids.length === 2 && struck.data.ids[0] === byNum(mm, 16).id && struck.data.requestId === 'vsr-1', 'every page is told which messages went, and by whose press', struck);
  live(mm, R4);
  ok(page(mm.messages) === '15 (15) ~16~ ~(16)~ [back 2/1] 17 (17) 101 (101)' && stamps(mm) === '15:15 16:16 17:17 101:101', 'what is sent afterwards stands below it', page(mm.messages));
  const again = live(mm, [event(later(R4.at(-1).timestamp, 9), 'rewind_answer', { request_id: 'vsr-1', before_turn_id: TURN[16], result: { path: null } })]);
  ok(page(mm.messages) === '15 (15) ~16~ ~(16)~ [back 2/1] 17 (17) 101 (101)' && again.find((o) => o.op === 'meta').data.already === true, 'the same take-back read twice strikes nothing more and says no second notice', page(mm.messages));
  for (const [what, reply] of [['the program\'s refusal', { error: { message: 'turn not found: x' } }], ['the wrapper\'s own', { refused: 'turn-running' }]]) {
    const r = before(); const got = live(r, [ask, event(DONE_AT, 'rewind_answer', { request_id: 'vsr-1', before_turn_id: TURN[16], ...reply })]);
    ok(page(r.messages) === '15 (15) 16 (16)' && got.length === 1 && got[0].subtype === 'rewind-answer' && JSON.stringify(got[0].data.answer) === JSON.stringify(reply) && got[0].data.taken === 0 && r.rewindAskedOut() === null, `${what}: nothing is struck, its words go to whoever pressed`, got);
  }
  // two clocks: the program's file names the next turn's begin a moment before our own word that the turns went
  const i17 = R4.findIndex((r) => r.payload.type === 'user_turn'), crossed = (MM = CodexMessageManager, by = { through_turn_id: TURN[16] }) => { const x = managed([], MM); live(x, [...R3, ask, ...R4.slice(0, i17 + 1), event(DONE_AT, 'rewind_answer', { ...answered.payload, ...by }), ...R4.slice(i17 + 1)]); return page(x.messages); };
  ok(crossed() === '15 (15) ~16~ ~(16)~ 17 [back 2/1] (17) 101 (101)', 'a turn begun after it stands, though its begin is read first', crossed());
  const Past = red(MANAGER, '{ before, through: event.through_turn_id, since: event.begun_since, at: event.since_at }', '{ before }', 'no-end').CodexMessageManager, moment = { since_at: Date.parse(ASKED_AT) };
  ok(crossed(Past) === '15 (15) ~16~ ~(16)~ ~17~ [back 3/2] (17) 101 (101)', 'RED (where it ends not read): the question that followed it is struck with it', crossed(Past));
  ok(crossed(CodexMessageManager, moment) === crossed() && crossed(Past, moment) === crossed(Past), '…also where the wrapper had read no begin by then and says the moment alone; RED (not read): struck', [crossed(CodexMessageManager, moment), crossed(Past, moment)]);
  const m = before(); live(m, [ask, bubble(later(ASKED_AT, 2), 'VS-U77 sent meanwhile', 'm-77'), answered]);
  ok(page(m.messages) === '15 (15) ~16~ ~(16)~ 77 [back 2/1]', 'a message sent between the ask and the answer is not struck', page(m.messages));
  const st = before(); live(st, [bubble(later(ASKED_AT, -9), 'VS-U78 steered', 'm-78'), event(later(ASKED_AT, -8), 'user_turn', { msg_id: 'm-78', turn_id: TURN[16], began: false }), ask, answered]);
  ok(page(st.messages) === '15 (15) ~16~ ~(16)~ ~78~ [back 3/1]', 'one steered into a turn that went goes with it, and is no place to go back to of its own', page(st.messages));
  const Own = red(MANAGER, 'this._inTurn.set(msg.id, turnId);', ';', 'no-turn').CodexMessageManager, w = managed([], Own); live(w, [...R3, bubble(later(ASKED_AT, -9), 'VS-U78 steered', 'm-78'), event(later(ASKED_AT, -8), 'user_turn', { msg_id: 'm-78', turn_id: TURN[16], began: false }), ask, answered]);
  ok(page(w.messages) === '15 (15) ~16~ ~(16)~ 78 [back 2/1]', 'RED (its turn not kept): it stands on as if Codex still knew it', page(w.messages));
}

console.log('— ⑥ a hub that starts again');
{
  const SESSIONS = path.join(HOME, '.codex', 'sessions'), DAY = path.join(SESSIONS, '2026', '12', '22');
  fs.mkdirSync(DAY, { recursive: true });
  for (const n of [A1, A2, A3, A4]) fs.writeFileSync(path.join(DAY, n), FIX[n].join('\n') + '\n');
  C._resetRolloutIndexForTests(); await C.refreshCodexRolloutIndex();
  const ring = [...R3, ask, answered, ...R4], text = ring.map((r) => JSON.stringify(r)).join('\n') + '\n';
  const records = async (Store = S, buffer = text) => new Store.CodexSessionMessages({ backend: 'codex', mode: 'chat', backendSessionId: ONE, cwd: '/srv/stand-in', buffer }, ONE, {}).rawAsync();
  const shown = managed([]); live(shown, ring);
  const restarted = managed(await records()), WANT = '11 (11) 15 (15) ~16~ ~(16)~ [back 2/1] 17 (17) 101 (101)';
  ok(page(restarted.messages) === WANT && WANT.endsWith(page(shown.messages)), 'the files no longer hold what was taken back, the ring does: it is struck there too, with the notice, as on the page before', [page(restarted.messages), page(shown.messages)]);
  ok(stamps(restarted) === '11:11 15:15 16:16 17:17 101:101' && restarted.rewindAskedOut() === null, 'each question bears its turn; no ask is out', stamps(restarted));
  const out = managed(await records(S, [...R3, ask].map((r) => JSON.stringify(r)).join('\n') + '\n'));
  ok(out.rewindAskedOut() && out.rewindAskedOut().id === 'vsr-1', 'a hub that starts between the ask and its answer knows one is out', out.rewindAskedOut());
  const ended = managed(await records(S, ''));
  ok(page(ended.messages) === '11 (11) 15 (15) 17 (17) 101 (101)', 'the conversation ended and read from its files alone: what was taken back is simply not there', page(ended.messages));
  // A MESSAGE THAT WAITED while the turns were taken back, and ran after it: its bubble stands above the answer of the turn that went, live and
  // after a restart, where the merge knows its turn before that turn begins
  const [b1, b2, ...rest4] = R4, at16 = R3.findIndex((r) => r.type === 'event_msg' && r.payload.type === 'user_turn' && r.payload.turn_id === TURN[16]), when = R3[at16].timestamp;
  const waited = [...R3.slice(0, at16 + 1), { ...b1, timestamp: later(when, 1) }, { ...b2, timestamp: later(when, 2) }, ...R3.slice(at16 + 1), event(DONE_AT, 'thread_reverted', { thread_id: ONE, after_turn_id: TURN[15] }), ...rest4];
  const LEFT = '15 (15) ~16~ 17 ~(16)~ [back 2/1] (17) 101 (101)', w1 = managed([]); live(w1, waited); const inText = waited.map((r) => JSON.stringify(r)).join('\n') + '\n', w2 = managed(await records(S, inText));
  ok(page(w1.messages) === LEFT && page(w2.messages) === `11 (11) ${LEFT}` && /17:17/.test(stamps(w2)), 'a message that waited is not struck and is drawn once, live and after a restart; it bears the turn it ran in', [page(w1.messages), page(w2.messages), stamps(w2)]);
  const Hasty = red(MANAGER, 'if (msg && ours && row && row.n === undefined && typeof began === \'boolean\') { row.awaits.push([msg.id, began]); return; }', '', 'hasty').CodexMessageManager, w3 = page(managed(await records(S, inText), Hasty).messages);
  ok(w3 === '11 (11) 15 (15) ~16~ ~17~ ~(16)~ [back 3/2] (17) 101 (101)', 'RED (its turn known before it begins): after a restart a message that ran is struck', w3);
  // …taken back in its turn, by a press: it is not of what went before it began
  const own17 = event(later(R4.at(-1).timestamp, 9), 'rewind_answer', { request_id: 'vsr-2', before_turn_id: TURN[17], result: { path: null } }), again17 = async (MM = CodexMessageManager) => page(managed(await records(S, inText + JSON.stringify(own17) + '\n'), MM).messages);
  const AGAIN = '11 (11) 15 (15) ~16~ ~17~ ~(16)~ [back 2/1] ~(17)~ ~101~ ~(101)~ [back 4/2]', w4 = await again17();
  ok(w4 === AGAIN, 'and after a restart it can be taken back itself', w4);
  const Marked = red(MANAGER, '{ row.n = ++this._turnN; row.gone = false; }', '{ row.n = ++this._turnN; }', 'marked').CodexMessageManager, w5 = await again17(Marked);
  ok(w5 === `11 (11) ${LEFT}`, 'RED (its turn left marked as gone): that take-back is held for one already made, and strikes nothing', w5);
  // THE RING KEEPS ITS NEWEST 800 KB: a long turn's begin, and the question before it, are gone from it, and after the take-back from the files
  const i16 = R3.findIndex((r) => r.type === 'event_msg' && r.payload.type === 'user_turn' && r.payload.turn_id === TURN[16]), a16 = R3.find((r) => said(r) && said(r).role === 'assistant' && said(r).turn_id === TURN[16]), rest = R3.slice(i16 + 1).filter((r) => r !== a16);
  const came = event(later(a16.timestamp, -2), 'agent_message_delta', { item_id: a16.payload.item_id, delta: said(a16).content[0].text }), tornBy = async (recs, MM = CodexMessageManager) => page(managed(await records(S, [...recs, ask, { ...answered, payload: { ...answered.payload, through_turn_id: TURN[16] } }, ...R4].map((r) => JSON.stringify(r)).join('\n') + '\n'), MM).messages);
  const TORN = '11 (11) 15 (15) ~(16)~ [back 1/0] 17 (17) 101 (101)', torn = [await tornBy([came, a16, ...rest]), await tornBy([a16]), await tornBy([came, ...rest])];
  ok(torn.every((x) => x === TORN), 'the begin of a turn taken back is in no record any more: its answer names it, or its end does, and is struck', torn);
  const Began = red(MANAGER, 'for (const id of this._drawnSince) this._inTurn.set(id, turnId);', '', 'before-named').CodexMessageManager, Unsaid = red(MANAGER, 'this._turnNamed(this._itemTurn = turnOfItem(item));', ';', 'unnamed').CodexMessageManager;
  const loose = [await tornBy([came, a16, ...rest], Began), await tornBy([a16], Unsaid)];
  ok(loose.every((x) => x === '11 (11) 15 (15) (16) [back ?] 17 (17) 101 (101)'), 'RED (what came in before its name was read, or the name itself, let go): after a restart that answer stands again', loose);
  const Deaf = red(MANAGER, "if (type === 'rewind_answer') return this._processThreadRewindAnswer(event, emit);", "if (type === 'rewind_answer') return;", 'deaf').CodexMessageManager, deaf = page(managed(await records(), Deaf).messages);
  ok(deaf === '11 (11) 15 (15) 16 (16) 17 (17) 101 (101)', 'RED (the record not read): after a restart what was taken back stands again, as if never taken', deaf);
}

console.log('— ⑦ a take-back somebody else made');
{
  const with3 = () => { const mm = managed([]); live(mm, R3); return mm; };
  const back = (fields) => { const mm = with3(), ops = live(mm, [event(DONE_AT, 'thread_reverted', { thread_id: ONE, ...fields })]); return { mm, ops }; };
  const one = back({ after_turn_id: TURN[15] }), all = back({ after_turn_id: null }), none = back({});
  ok(page(one.mm.messages) === '15 (15) ~16~ ~(16)~ [back 2/1]' && !one.ops.some((o) => o.subtype === 'rewind-answer') && one.ops.some((o) => o.subtype === 'rewound' && !('requestId' in o.data)), 'struck from the first turn after the last one that stands, one notice; it answers nobody\'s press, and says so', page(one.mm.messages));
  ok(page(all.mm.messages) === '~15~ ~(15)~ ~16~ ~(16)~ [back 4/2]', 'no turn stands: every card of a turn is struck', page(all.mm.messages));
  ok(page(none.mm.messages) === '15 (15) 16 (16) [back unread]', 'the program could not say which turns stand: nothing is struck, the notice says that it could not be read', page(none.mm.messages));
  const Whose = red(MANAGER, 'this._takeBack({ after, through', 'this._takeBack({ after: undefined, through', 'which').CodexMessageManager, w = managed([], Whose); live(w, [...R3, event(DONE_AT, 'thread_reverted', { thread_id: ONE, after_turn_id: TURN[15] })]);
  ok(page(w.messages) === '15 (15) 16 (16) [back ?]', 'RED (the last standing turn not read): what went still stands on the page', page(w.messages));
  const more = (recs) => { const mm = with3(); live(mm, recs); return page(mm.messages); }, end4 = R4.at(-1).timestamp, told = (ts, fields) => event(ts, 'thread_reverted', { thread_id: ONE, ...fields });
  const twice = more([told(DONE_AT, { after_turn_id: TURN[15] }), ...R4, told(later(end4, 9), { after_turn_id: TURN[15] })]);
  ok(twice === '15 (15) ~16~ ~(16)~ [back 2/1] ~17~ ~(17)~ ~101~ ~(101)~ [back 4/2]', 'taken back a second time to the same place: what came since goes, with a notice of its own', twice);
  const close = [told(DONE_AT, { after_turn_id: TURN[15], at: 1 }), told(later(DONE_AT, 3), { after_turn_id: TURN[15], at: 2 })], said2 = more(close);
  ok(said2 === '15 (15) ~16~ ~(16)~ [back 2/1]', 'two of them close together, read from one list: said once', said2);
  const Both = red(MANAGER, 'event.unsure === true || known)', 'event.unsure === true)', 'said-twice').CodexMessageManager, b2 = managed([], Both); live(b2, [...R3, ...close]);
  ok(page(b2.messages) === '15 (15) ~16~ ~(16)~ [back 2/1] [back ?]', 'RED (the turn that stood last not remembered): the second one says that it took what is not here', page(b2.messages));
  // a command of the person's: its bubble and «Compacting context…» stand before the begin of the turn that is its own
  const ts = later(R3.at(-1).timestamp, 20), cmd = [bubble(ts, 'VS-U77 as /compact', 'm-77'), event(ts, 'compact_started', { turn_id: null }), event(later(ts, 1), 'user_turn', { msg_id: 'm-77', turn_id: TURN[17], began: false }), event(later(ts, 1), 'task_started', { turn_id: TURN[17] }), event(later(ts, 2), 'context_compacted', { item_id: 'i-1', source: 'item' }), event(later(ts, 3), 'task_complete', { turn_id: TURN[17] })];
  const packed = (after, MM = CodexMessageManager) => { const x = managed([], MM); live(x, [...R3, ...cmd, told(later(ts, 9), { after_turn_id: after, through_turn_id: TURN[17] })]); return page(x.messages); };
  ok(packed(TURN[16]) === '15 (15) 16 (16) ~77~ [back 3/0]' && packed(TURN[15]) === '15 (15) ~16~ ~(16)~ ~77~ [back 5/1]', 'a compaction taken back: the command, its two lines, and nothing of the turn before', [packed(TURN[16]), packed(TURN[15])]);
  const Before = red(MANAGER, 'this._inTurn.delete(msg.id); this._compacting.push(msg.id);', ';', 'line-before').CodexMessageManager;
  ok(packed(TURN[16], Before) === '15 (15) 16 (16) ~77~ [back 2/0]', 'RED (that line held for the turn before it): it stands on', packed(TURN[16], Before));
  // the next turn's begin, read from the program's file, stands before our own word that the turn before it ended
  const ends = (MM = CodexMessageManager) => { const x = managed([], MM); live(x, [...R3, event(ts, 'task_started', { turn_id: TURN[17] }), event(later(ts, 1), 'turn_aborted', { turn_id: TURN[16] }), told(later(ts, 9), { after_turn_id: TURN[16], through_turn_id: TURN[17] })]); return page(x.messages); };
  const Loose = red(MANAGER, "this._turnNamed(this._itemTurn = String(event.turn_id || ''));", "this._turnNamed(String(event.turn_id || ''));", 'end-line').CodexMessageManager;
  ok(ends() === '15 (15) 16 (16) [back ?]' && ends(Loose) === '15 (15) 16 (16) [back 1/0]', 'the line that a turn was interrupted belongs to that turn; RED (to the one that runs): it goes with the next', [ends(), ends(Loose)]);
  const next = R4.findIndex((r) => r.type === 'event_msg' && r.payload.type === 'user_turn'), late = more([...R4.slice(0, next + 1), told(later(R4[next].timestamp, 1), { after_turn_id: TURN[15], begun_since: [TURN[17]] })]);
  ok(late === '15 (15) ~16~ ~(16)~ 17 [back 2/1]', 'a turn begun while the list was on its way stands, though its question is drawn above the notice', late);
  const after = [more([told(DONE_AT, { after_turn_id: TURN[16], unsure: true })]), more([told(DONE_AT, { unsure: true })]), more([told(DONE_AT, { after_turn_id: TURN[15], unsure: true })])];
  ok(after.join('|') === '15 (15) 16 (16)|15 (15) 16 (16)|15 (15) ~16~ ~(16)~ [back 2/1]', 'read after an ask of ours that failed: nothing went, or it could not be read, and nothing is said; something went, and it is struck', after);
  // an older program's file says a COUNT of turns; its note of a stop, and the surroundings it writes first, stand in a person's place and are no turn (B-2057)
  const OPS = 'src/rewind-ops.js', at = (s) => new Date(Date.UTC(2026, 10, 5, 9, 0, s)).toISOString(), line = (s, role, text) => ({ timestamp: at(s), type: 'response_item', payload: { type: 'message', role, content: [{ type: role === 'user' ? 'input_text' : 'output_text', text }] } });
  const older = [line(1, 'user', '<environment_context>\n  <cwd>/srv/stand-in</cwd>\n  <shell>bash</shell>\n</environment_context>'), event(at(2), 'task_started', { turn_id: 't-1' }), line(3, 'user', 'VS-U1 the first'), line(4, 'assistant', 'VS-A1'), event(at(5), 'task_complete', { turn_id: 't-1' }),
    event(at(6), 'task_started', { turn_id: 't-2' }), line(7, 'user', 'VS-U2 the second'), line(8, 'assistant', 'VS-A2'), line(9, 'user', '<turn_aborted>\nThe user interrupted the previous turn on purpose. Any running unified exec processes were terminated. If any tools/commands were aborted, they may have partially executed; verify current state before retrying.\n</turn_aborted>'), event(at(10), 'turn_aborted', { turn_id: 't-2' })];
  const counted = (n, MM = CodexMessageManager) => { const mm = managed([...older, event(at(20), 'thread_rolled_back', { num_turns: n })], MM), d = mm.messages.find((m) => m.noticeKind === 'rewound').content[0].rewindData; return `${page(mm.messages)}, notes ${mm.messages.filter((m) => m.originKind === 'program-note').map((m) => (m.rewound ? 'struck' : 'stands')).join()}, ${d.turnsFound} of ${d.numTurns}`; };
  const Counts = red(MANAGER, "require('./rewind-ops.js')", `require(${JSON.stringify(MUT.write(OPS, anchored(read(OPS), "m.role === 'user' && m.originKind !== 'program-note'", "m.role === 'user'", 'note-counted'), 'note-counted'))})`, 'note-counted').CodexMessageManager;
  ok(counted(1) === '1 (1) ~2~ ~(2)~ [back ?], notes stands,struck, 1 of 1' && counted(3) === '~1~ ~(1)~ ~2~ ~(2)~ [back ?], notes stands,struck, 2 of 3', 'an older file takes one turn back right after a stop: that turn goes with its note, the one before it stands; more than there are: the notes are not among the turns found', [counted(1), counted(3)]);
  ok(counted(1, Counts) === '1 (1) 2 (2) [back ?], notes stands,struck, 1 of 1' && counted(3, Counts) === '~1~ ~(1)~ ~2~ ~(2)~ [back ?], notes stands,struck, 3 of 3', 'RED (a note counted as a turn): the note alone goes and the turn it ended stands', [counted(1, Counts), counted(3, Counts)]);
}

console.log('— ⑧ the file it goes on in');
{
  const EVENTS = 'src/server/stdout/codex-events.js', DAY = path.join(HOME, '.codex', 'sessions', '2026', '12', '22'), next = path.join(DAY, A4);
  /** the hub's own reader of the wrapper is told the answer, the new file just written; → the conversation's file as the finder knows it then */
  const told = async (Events, session = {}) => {
    fs.rmSync(next, { force: true }); C._resetRolloutIndexForTests(); await C.refreshCodexRolloutIndex();
    fs.writeFileSync(next, FIX[A4].join('\n') + '\n');
    let say = null; const fed = [], none = () => undefined, engine = new Proxy({}, { get: () => none });
    Events.create({ engine, deliverRef: null, permissionRulesRef: null }).attach({ buffer: '', backend: 'codex', backendSessionId: ONE, ...session }, 's-1', { onData: (f) => { say = f; } },
      { feedLive: (_, r) => fed.push(r), broadcastToSession: none, broadcastActiveSessions: none, readSessionMeta: none, writeSessionMeta: none, updateSessionTodos: none });
    say(JSON.stringify(event(DONE_AT, 'rewind_answer', { request_id: 'vsr-1', before_turn_id: TURN[16], result: { path: next } })) + '\n');
    const got = C.codexRolloutLookup(ONE); return `${path.basename(got.fp || 'none') === A4 ? 'the new file' : path.basename(got.fp || 'none') === A3 ? 'the one before' : got.fp}, fed ${fed.length}`;
  };
  const here = await told(require(path.join(REPO, EVENTS))), far = await told(require(path.join(REPO, EVENTS)), { host: 'h-1' });
  const deaf = await told(red(EVENTS, 'noteCodexTakenBack([payload.result.path]);', ';', 'untold'));
  ok(here === 'the new file, fed 1', 'the answer names it: known at once, with no walk, and the record goes on to the page', here);
  ok(far === 'the one before, fed 1', 'a paired machine\'s path is never taken for a file of this one', far);
  ok(deaf === 'the one before, fed 1', 'RED (the answer\'s path let go): until the next walk the conversation is read from the file before', deaf);
}

console.log('— ⑨ the press: «Rewind to here»');
{
  const DOOR = 'src/server/rewind-requests.js', { requestRewind, rewindOffOf } = require(path.join(REPO, DOOR)), P = require(path.join(REPO, 'src/rewind-cut.js')).REWIND_REQUEST_PREFIX;
  const kind = (historyMode) => ({ timestamp: R3[0].timestamp, type: 'wrapper_meta', payload: { threadId: ONE, ...(historyMode === undefined ? {} : { historyMode }) } });
  /** a conversation as the hub holds it, its wrapper's input kept */
  const sitting = (recs, MM = CodexMessageManager) => { const mm = managed([], MM), wrote = []; live(mm, recs); return { mm, wrote, s: { mode: 'chat', backend: 'codex', pty: { write: (l) => wrote.push(l) }, _normalizer: mm, _isStreaming: false } }; };
  const press = (at, n, { seen = 16, door = requestRewind, over = {}, ...more } = {}) => door({ session: Object.assign(at.s, over), msgId: byNum(at.mm, n).id, lastSeenUuid: byNum(at.mm, seen).id, by: { kind: 'human' }, reqId: 'rw-u3b-1', ...more });
  const a = sitting([kind('paginated'), ...R3]), dry = press(a, 16, { dryRun: true });
  ok(dry.ok && dry.taken === 2 && dry.turns === 1 && dry.files === false && a.wrote.length === 0, 'asked first what would go: two messages, one turn, no file; nothing is written', dry);
  const out = press(a, 16, { expectTaken: 2 }), id = P + 'rw-u3b-1';
  ok(out.ok && out.requestId === id && a.wrote.length === 1 && a.wrote[0] === JSON.stringify({ type: 'rewind-thread', requestId: id, beforeTurnId: TURN[16] }) + '\n', 'the press: one frame to the wrapper, naming the turn the message began, under the page\'s own id', a.wrote);
  ok(press(a, 15).reason === 'pending' && a.wrote.length === 1, 'one at a time: a second press waits for the answer');
  live(a.mm, [event(ASKED_AT, 'rewind_out', { request_id: id, before_turn_id: TURN[16], at: Date.parse(ASKED_AT) }), event(DONE_AT, 'rewind_answer', { request_id: id, before_turn_id: TURN[16], result: { path: null } })]);
  const next = press(a, 15, { seen: 15, dryRun: true });
  ok(page(a.mm.messages) === '15 (15) ~16~ ~(16)~ [back 2/1]' && next.ok && next.taken === 2 && next.turns === 1, 'answered: the next press is free, and counts only what still stands', [page(a.mm.messages), next]);
  const b = sitting([kind('paginated'), ...R3]), refusals = [['a page that has not shown the newest message', { seen: 15 }, 'page-behind'], ['a running turn', { over: { _isStreaming: true } }, 'turn-running'], ['no process', { over: { _isStreaming: false, pty: null } }, 'stopped']];
  const got = refusals.map(([, o]) => press(b, 16, o).reason);
  b.s.pty = { write: (l) => b.wrote.push(l) }; b.mm._queue = [{ id: 'q', msgId: 'm-9' }]; got.push(press(b, 16).reason);
  ok(got.join() === [...refusals.map(([, , w]) => w), 'queued'].join() && b.wrote.length === 0, 'refused by name, nothing written: a page behind, a running turn, no process, a message that waits', got);
  const c = sitting([kind('paginated'), ...ringOf(A3, { userTurn: false }), event(later(R3.at(-1).timestamp, 5), 'user_turn', { msg_id: 'm-16', turn_id: TURN[16], began: false })]);
  ok(press(c, 16).reason === 'not-a-point' && press(c, 15).reason === 'no-target-id' && c.wrote.length === 0, 'a message that joined a running turn, and one whose turn is not known: no place to go back to', [press(c, 16), press(c, 15)]);
  // a turn a goal began goes too, though no message shows it
  const goalTurn = [event(later(R3.at(-1).timestamp, 50), 'task_started', { turn_id: TURN[17] }), event(later(R3.at(-1).timestamp, 60), 'task_complete', { turn_id: TURN[17] })];
  const turnsWith = (MM) => press(sitting([kind('paginated'), ...R3, ...goalTurn], MM), 16, { dryRun: true }).turns;
  const Blind = red(MANAGER, 'filter(([t, row]) => !row.gone && goes(t))', 'filter(([t, row]) => !row.gone && row.opened && goes(t))', 'goal-turn').CodexMessageManager;
  ok(turnsWith() === 2 && turnsWith(Blind) === 1, 'a turn no message began is counted in what the person is told (RED: counted by messages alone, one is left out)', [turnsWith(), turnsWith(Blind)]);
  // …the same where the reader is scrolled up as the goal goes on: the page names the card it had shown last. One that begins while the confirm stands may
  // have drawn nothing yet, so the press carries the turns beside the messages
  const upAbove = (door) => { const up = sitting([kind('paginated'), ...R3]), last = up.mm.messages.at(-1).id, high = (more) => press(up, 15, { seen: 15, shownTo: last, door, ...more }), was = high({ dryRun: true }); live(up.mm, goalTurn);
    const now = high({ dryRun: true }), late = high({ expectTaken: was.taken, expectTurns: was.turns }); return [`${was.taken}/${was.turns}`, `${now.taken}/${now.turns}`, late.reason || 'taken', up.wrote.length, high({ expectTaken: now.taken, expectTurns: now.turns }).reason || 'taken'].join(); };
  const above = upAbove(), aboveR = upAbove(red(DOOR, ' || (Number.isFinite(expectTurns) && expectTurns !== plan.turns)', '', 'turns-uncompared').requestRewind);
  ok(above === '4/2,4/3,changed-since,0,taken' && aboveR === '4/2,4/3,taken,1,pending', 'scrolled up, the confirm counts a goal\'s next turn too, and one that began while it stood is refused as changed; RED (the messages compared alone): it goes, with a turn nobody was told of', [above, aboveR]);
  // TWO PAGES PRESS AT ONCE, through the hub's own door for a page's frames, each under an id of its own; and one whose confirm said another number of turns
  const WS = 'src/ws-handler.js', twoPages = async (WSH) => {
    const at = sitting([kind('paginated'), ...R3]), on = {}, wss = { _heartbeatTimer: true, clients: new Set(), on: (ev, fn) => { on[ev] = fn; } }, none = () => { };
    WSH.registerWsHandler(wss, new Proxy({ activeSessions: new Map([['w-two', at.s]]), WS_OPEN: 1, BUFFERS_DIR: path.join(HOME, 'buffers'), SOCKETS_DIR: HOME, fs, path, os, telemetry: { record: none }, serverNotice: none, activeSessionsPayload: () => [], broadcastActiveSessions: none, broadcastToSession: none, refreshWebuiPids: none, readSessionMeta: () => null, writeSessionMeta: none, readLayouts: () => ({}), writeLayouts: none }, { has: () => true, get: (t, k) => t[k] }));
    const tab = (reqId, n, more = {}) => { const h = {}, got = [], sock = { readyState: 1, bufferedAmount: 0, send: (x) => got.push(JSON.parse(x)), on: (ev, fn) => { h[ev] = fn; }, ping: none, terminate: none, close: none }; wss.clients.add(sock); on.connection(sock); sock._personPage = true;   // as the handshake says of a person's page
      return { press: () => h.message(JSON.stringify({ type: 'rewind', sessionId: 'w-two', reqId, msgId: byNum(at.mm, n).id, lastSeenUuid: byNum(at.mm, 16).id, ...more })), said: () => got.filter((m) => m.type === 'rewind-result').map((m) => `${m.reqId} ${m.ok ? 'taken' : m.reason}`).join('+') }; };
    const all = [tab('rw-p0', 16, { expectTaken: 2, expectTurns: 5 }), tab('rw-p1', 16, { expectTaken: 2, expectTurns: 1 }), tab('rw-p2', 15)]; await Promise.all(all.map((x) => x.press())); return `${all.map((x) => x.said()).join()}: ${at.wrote.length}`;
  };
  // a conversation that was only just resumed: its window drew its first page by itself, and the hub has read no list of it. That is no change «meanwhile»: the page is told so, attaches and asks again (chat-view.js _rewindOnceLoaded)
  const justResumed = async (WSH, more) => { const at = sitting([kind('paginated'), ...R3]); Object.assign(at.s, more); const h = {}, got = [], on = {}, wss = { _heartbeatTimer: true, clients: new Set(), on: (ev, fn) => { on[ev] = fn; } }, none = () => { }; WSH.registerWsHandler(wss, new Proxy({ activeSessions: new Map([['w-new', at.s]]), WS_OPEN: 1, BUFFERS_DIR: path.join(HOME, 'buffers'), SOCKETS_DIR: HOME, fs, path, os, telemetry: { record: none }, serverNotice: none, activeSessionsPayload: () => [], broadcastActiveSessions: none, broadcastToSession: none, refreshWebuiPids: none, readSessionMeta: () => null, writeSessionMeta: none, readLayouts: () => ({}), writeLayouts: none }, { has: () => true, get: (t, k) => t[k] }));
    const sock = { readyState: 1, bufferedAmount: 0, send: (x) => got.push(JSON.parse(x)), on: (ev, fn) => { h[ev] = fn; }, ping: none, terminate: none, close: none }; wss.clients.add(sock); on.connection(sock); sock._personPage = true; await h.message(JSON.stringify({ type: 'rewind', sessionId: 'w-new', reqId: 'rw-n', msgId: 'w-new:u:an-older-one', lastSeenUuid: byNum(at.mm, 16).id, dryRun: true })); const r = got.find((m) => m.type === 'rewind-result') || {}; return [r.reason, r.cls, r.notLoaded === true].join(); };
  const w0 = await justResumed(require(path.join(REPO, WS)), {}), w1 = await justResumed(require(path.join(REPO, WS)), { _historyLoaded: true }); ok(w0 === 'rebuilding,busy,true' && w1 === 'target-not-found,moved,false', 'an older message of a conversation whose list the hub has not read yet: it is still loading, and the page is told that it may ask for it; where the list is there, the message is not in it', [w0, w1]);
  const two = await twoPages(require(path.join(REPO, WS))), twoR = await twoPages(red(WS, 'requestRewind({ session, msgId: data.msgId,', 'requestRewind({ session: { ...session }, msgId: data.msgId,', 'a-picture-of-it'));
  ok(two === 'rw-p0 changed-since,rw-p1 taken,rw-p2 pending: 1' && twoR === 'rw-p0 changed-since,rw-p1 taken,rw-p2 taken: 2', 'two pages press at once: one goes, the other is told that one is on its way; RED (each judged by a picture of its own): the wrapper is asked twice', [two, twoR]);
  // VibeSpace's own reminder began a turn after the answer (the person set it so): it goes with that answer, and is no turn the person would count
  const at17 = (n) => later(R3.at(-1).timestamp, n), NUDGE = '<vibespace-reminder>VibeSpace bookkeeping before you stop: say what you did</vibespace-reminder>';
  const own = [event(at17(50), 'task_started', { turn_id: TURN[17] }), event(at17(51), 'reminder_turn', { turn_id: TURN[17] })], over = event(at17(60), 'task_complete', { turn_id: TURN[17] });
  const into = [bubble(at17(52), 'VS-U88 one thing more', 'm-88'), event(at17(53), 'user_turn', { msg_id: 'm-88', turn_id: TURN[17], began: false })];
  const inFile = recsOf(A3).map((r) => { if (!said(r) || numOf(said(r)) !== '16') return r; const g = JSON.parse(JSON.stringify(r)); g.payload.content[0].text = NUDGE; return g; });   // a rebuild reads it from the program's file, as a message nobody sent
  const Counted = red(MANAGER, '.filter(counts).length };', '.length };', 'reminder-counted').CodexMessageManager, counts = (MM) => [sitting([kind('paginated'), ...R3, ...own, over], MM).mm.takenFrom(TURN[16]), sitting([kind('paginated'), ...R3, ...own, ...into, over], MM).mm.takenFrom(TURN[16]), managed(inFile, MM).takenFrom(TURN[15])].map((x) => x.turns).join();
  ok(counts() === '1,2,1' && counts(Counted) === '2,2,2', 'a turn VibeSpace\'s own reminder began counts with the answer it follows, live and read from the file; one the person put a message into counts (RED: every turn counted, the confirm says one more than the person sees)', [counts(), counts(Counted)]);
  const drawn = managed(inFile).messages.find((m) => m.role === 'user' && (m.content || []).some((c) => (c.text || '').includes(NUDGE)));
  ok(!!drawn && !isPersonPrompt(drawn) && drawn.startsTurn === false, '…and the reminder itself, drawn from the file, is no message of the person\'s: no place to go back to, not among the messages taken back', drawn);
  const lost = red(MANAGER, "if (type === 'reminder_turn') { if (event.turn_id) this._turnRow(String(event.turn_id)).reminder = true; return; }", "if (type === 'reminder_turn') return;", 'record-unread').CodexMessageManager;
  ok(counts(lost) === '2,2,1', 'RED (the wrapper\'s record of it not read): live, where it draws no card, it is counted', counts(lost));
  // what is said first is what goes: a card's own turn decides, so a message that is in no turn yet is not counted
  const d = sitting([kind('paginated'), ...R3, bubble(later(R3.at(-1).timestamp, 9), 'VS-U78 on its way', 'm-78')]), byPlace = red(DOOR, 'takenFrom: session._normalizer.takenFrom ? (turnId) => session._normalizer.takenFrom(turnId) : null, ', '', 'by-place').requestRewind;
  const says = [press(d, 16, { seen: 78, dryRun: true }).taken, press(d, 16, { seen: 78, dryRun: true, door: byPlace }).taken];
  ok(says.join() === '2,3', 'the number said before the press is the number of cards struck after it (RED: counted from the message on, one more is named than goes)', says);
  // can THIS conversation be taken back at all
  const off = (recs) => rewindOffOf(sitting(recs).s), older = sitting([kind('legacy'), ...R3]), unasked = red(DOOR, "  if (off !== null) return no(off || 'kind-unsaid');\n", '', 'off-unasked').requestRewind;
  ok(off([kind('paginated')]) === null && off([kind('legacy')]) === 'older-kind' && off([kind('unsaid')]) === null && off([kind()]) === 'older-program', 'not one of the older kind; a wrapper that never says the kind is one from before; a program that names none answers the press itself', [off([kind('legacy')]), off([kind('unsaid')]), off([kind()])]);
  ok(press(older, 16).reason === 'older-kind' && older.wrote.length === 0 && press(older, 16, { door: unasked }).ok === true, 'one of the older kind is refused before anything is written (RED: unasked, the frame goes out)', older.wrote);
  // the wrapper's output is a ring: its first record may have left it, and an older wrapper would take the ask and never answer
  const unread = sitting(R3), guess = red(DOOR, "if (off !== null) return no(off || 'kind-unsaid');", 'if (off) return no(off);', 'guessed').requestRewind;
  ok(rewindOffOf(unread.s) === undefined && press(unread, 16).reason === 'kind-unsaid' && unread.wrote.length === 0 && press(unread, 16, { door: guess }).ok === true, 'a conversation whose kind was not read: said so, nothing written (RED: taken for «it can», the frame goes out)', unread.wrote);
  const end = (word) => ({ ...R3.at(-1), payload: { ...R3.at(-1).payload, webui_history_mode: word } }), saidAtEnd = (word) => [...R3.slice(0, -1), end(word)];
  const byEnd = sitting(saidAtEnd('paginated')), rebuilt = managed(S.mergeCodexRecords(recsOf(A3), saidAtEnd('paginated')));
  ok(R3.at(-1).payload.type === 'task_complete' && rewindOffOf(byEnd.s) === null && press(byEnd, 16).ok === true && off(saidAtEnd('legacy')) === 'older-kind' && rebuilt.rewindOff() === null, 'each turn\'s end says it again, live and in a rebuild beside the program\'s own files', [rewindOffOf(byEnd.s), rebuilt.rewindOff()]);
  // the normalizer keeps its newest thousand turns; the cards of an older one still say theirs
  const many = sitting([kind('paginated'), ...R3]), ByMap = red(MANAGER, '[...new Set([...turns.map(([t]) => t), ...cards.map((m) => this._turnOf(m))])].filter(counts).length', 'turns.length', 'by-map-alone').CodexMessageManager, few = sitting([kind('paginated'), ...R3], ByMap);
  for (const x of [many, few]) x.mm._turns.delete(TURN[16]);
  ok(many.mm.takenFrom(TURN[15]).turns === 2 && few.mm.takenFrom(TURN[15]).turns === 1, 'a turn known from its cards alone is counted (RED: by the kept turns alone, one is left out)', [many.mm.takenFrom(TURN[15]), few.mm.takenFrom(TURN[15])]);
  const mm = managed([]), told = live(mm, [kind(), kind(), kind('paginated')]).filter((o) => o.subtype === 'rewind-off').map((o) => o.data.reason);
  ok(JSON.stringify(told) === '["older-program",null]', 'an open page is told when that changes, once each', told);
}

report();
