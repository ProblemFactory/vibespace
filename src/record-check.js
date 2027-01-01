'use strict';
/**
 * record-check.js — THE STANDING CHECK OF A CONVERSATION's RECORD (row B-333c) ⇒ kb-file-structure «THE RECORD OF A CONVERSATION».
 *
 * The hub makes the list that a window shows as the lines come in; the record is made from the same lines, later, by a thread of its own. Behind each making the newest turn that is over is laid side by side: each card as it stands in the hub's list, and as its row says it. A difference
 * is COUNTED and named by the kind of card and the field, never by a word of the conversation (src/server/conversation-record.js `odd`); nothing is made anew for it, for the same rules would give the same difference.
 *   · THE HUB'S OWN CARDS (a browser's, a report, the line of a cleared chat, the first line that names the model) are in no line of its, and stand in no record: they are passed over.
 *   · WHEN A PERSON'S MESSAGE WAS SAID is the hub's clock in the one and the wrapper's in the other.
 *   · A PROGRAM WITH A FILE OF ITS OWN tells its output stream otherwise than its file. What that file never holds is passed over on both sides, by the one table that says so (src/card-homes.js: a card that `stays`, the fields a row has `less` of), and so are the hooks, each told in a record of its own here and there, and
 *     what one press handed to a running turn, which the hub's list may show as it came (src/group-card.js). The times are two clocks of this machine's: near is the same (NEAR_MS).
 *   · A PROGRAM WHOSE FILE AND STREAM HAVE TWO WRITERS (`file: 'rollout'`, Codex): the program writes its own file, our wrapper what the program's server tells it, and the two say a call in other words. `bothSay` is the one place that knows what both say of a card.
 * PURE, but for the clock of its slices. Its other half, `tail`, is asked of the thread that answers (src/record-reader.js).
 */
const FORM = require('./record-form.js');
const { rowOf: homeOf } = require('./card-homes.js');
const { isInner } = require('./codex-code-mode.js');

const MOST = 200, MORE = 400, SLICE_MS = 8, NEAR_MS = 5 * 60000, FEW = 8;   // (FEW: so many cards of a turn are looked for, one after the other, until one is found)
const kindOf = (card) => homeOf(card, { ids: true }).kind;   // (what it is, not whether a line of a file can be named for it)
const OWN = new Set(['model-line']), HOOKS = new Set(['hook', 'hook/other', 'hook-summary']), byHelper = (card) => { const b = Array.isArray(card.content) ? card.content[0] : null; return !!(b && b.via && b.via.kind === 'subagent'); }, hubs = (card, file) => { const h = homeOf(card, { ids: true }); return (file && (h.home === 'stays' || HOOKS.has(h.kind) || !!card.handedBy)) || (h.home === 'kept' && !/^message\//.test(h.kind) && (file || h.kind !== 'artifact' || byHelper(card))) || OWN.has(h.kind); };   // (`file`: a record made of a program's own file has no card of what the agent made yet · byHelper: a file that a helper wrote is learned of that one's own transcript in the hub, each write of it, and in the record of the card that names it when the helper has ended)
/** …of a program that says itself where a turn begins (Codex: `turnStart`, on the message or the card that opened it). Its turns are not told by their number: what the person said has one of its own where it stood there first, and so has what was steered into a turn */
function byBegins(mm, file) {
  const all = mm.messages, from = (i) => { while (i > 0 && all[i].turnStart !== true) i--; return i; }, open = mm._turnRunning ? !mm._turnStartPending : mm._openerSeen;   // (is the turn that runs, or is about to, in the list yet: it may run for a while before its first card, and a message may stand there a while before it runs)
  for (let to = open ? from(all.length - 1) : all.length; to > 0;) { const at = from(to - 1), its = all.slice(Math.max(at, to - 4 * MOST), to).filter((m) => !hubs(m, file)).slice(-MOST); if (its.length) { its.before = at > 0 ? all.slice(Math.max(from(at - 1), at - 4 * MOST), at).filter((m) => !hubs(m, file) && ((m.role === 'user' && m.turnStart !== true) || m.collab)).slice(-MOST) : []; return its; } to = at; }   // (`before`: what was said into the turn in front of it, or by its helpers, may be this one's in the file, and could not be asked for then)
  return [];
}
/** the newest turn that is over → its cards, the last MOST of them, without the hub's own */
function closedTurn(mm, { file = false } = {}) {
  const all = mm.messages, end = all.length - 1; if (end < 0) return []; if (file === 'rollout') return byBegins(mm, file);
  const top = all[end].turnIndex; let i = end, T = top; if (mm._turnLive) { while (i >= 0 && all[i].turnIndex === top) i--; if (i < 0) return []; T = all[i].turnIndex; }
  const its = []; for (; i >= 0 && !its.length; T = i >= 0 ? all[i].turnIndex : T) for (; i >= 0 && all[i].turnIndex === T && its.length < MOST; i--) if (!hubs(all[i], file)) its.push(all[i]); return its.reverse();   // (a turn of the hub's own cards alone says nothing: the one before it is asked)
}
/** what the output stream alone says of a card, whatever its kind: the send's own id, when its turn began */
const LIVE = new Set(['webuiMsgId', 'turnStart']);
/** …and, inside a field, what the two spell or count otherwise: the request's id, what the answer has used so far, when a result was heard */
const quiet = (k, v) => (k === 'meta' && v && typeof v === 'object' ? { ...v, requestId: null, usage: null } : k === 'content' && Array.isArray(v) ? v.map((b) => (b && b.resultAt != null ? { ...b, resultAt: null } : b)) : v);
/** WHAT TWO WRITERS BOTH SAY OF A CARD (Codex) → the card, or several, or none:
 *  · a call is the model's in the file (`{cmd}`, and a head of the program's on its output) and the server's in the stream (the command as the shell has it): of it, its number, its name and how it ended; all of it where both are of one text, what a script did (src/codex-code-mode.js);
 *  · of a plan, of what is typed into a program and of a wait the server says nothing as of a call, a question it asks under a name of its own, and a script is a card of the file's alone, or what it printed is, where that came when its turn was over (`tool`: an end without its call);
 *  · a helper's rows stand together in one card as they came, and its number counts the cards of one reading: so each row for itself, without that number; and only those that both tell in every version: the words it ended with, that it is done, that it was stopped. How it was begun, what it was told, what it says on its way each tells in its own way, or not at all;
 *  · a message of the person's. What another conversation sent stands in the file with a head in front of it, what the program notes in the person's place is in the file alone, and a command of the wrapper's own (/compact) in the list alone; whose turn one is, that it was typed here and that it waited is the one's, and what an answer has used is another matter than what it says;
 *  · and nothing that was taken back, nor the line that says so, which the file may not have */
const NO_CALL = new Set(['update_plan', 'Terminal', 'wait', 'request_user_input', 'tool', 'User Input', 'Permissions', 'Permission', 'MCP']), ONE_SAYS = new Set(['typed', 'turnId', 'meta', 'backendMeta', 'queueState', 'midTurn', 'startsTurn']);
const SENT = new Set(['peer-message', 'program-note']), OURS = /^\/(?:compact|review|model|effort)(?:\s|$)/, ENDED = new Set(['completed', 'interrupted']);
function bothSay(card) {
  const { collab, content, ...rest } = card, first = (Array.isArray(content) && content[0]) || {}; if (card.rewound || card.noticeKind === 'rewound') return [];
  if (card.role === 'user') return SENT.has(card.originKind) || OURS.test(String(first.text || '').trim()) ? [] : [card];
  if (collab) return (collab.rows || []).filter((r) => (r.dir === 'in' && r.msgType === 'FINAL_ANSWER') || (r.dir === 'activity' && ENDED.has(r.kind))).map((r) => ({ role: card.role, helper: [r.dir, r.agentPath || '', r.kind || '', collab.report ? String(first.output || '') : ''] }));
  if (card.role !== 'tool') return [card]; if (isInner(card.toolCallId)) return [card];
  return NO_CALL.has(card.toolName) || /^MCP: /.test(card.toolName) || typeof first.input === 'string' ? [] : [rest];
}
/** …a card as it is laid beside the other: itself, but for those → [{ kind, parts, … }]. Of such a program also: `call`: its number · `open`: a command that runs still has no line in the file · `person`: a message · `aside`: it is asked for anywhere, and not at its place: what the person sent into a turn that ran stands in the list
 *  where it was typed and in the file where it was taken in, maybe as the beginning of the next turn (`steered`: in this one), and the last words of a helper where they came, and where the agent was handed them */
const entries = (card, file) => (file === 'rollout' ? bothSay(card) : [card]).map((x) => ({ kind: kindOf(card), parts: partsOf(x, { file }), ...(file === 'rollout' ? { ...(card.toolCallId && !card.collab ? { call: card.toolCallId } : {}), ...(card.status === 'pending' ? { open: true } : {}), ...(card.role === 'user' ? { person: true } : {}), ...(card.collab || (card.role === 'user' && card.turnStart !== true) ? { aside: true, steered: card.queueState === 'steered' } : {}) } : {}) }));
/** the newest rows of a record, [{ turn, body }], the oldest first, as they are laid beside (src/record-reader.js `tail`). `opens`: does a turn begin there; of a program that says so itself the word goes on to the first row behind it that is laid beside */
function rowsOf(rows, file) {
  const out = []; let due = false;
  for (const { turn, body } of rows) { due = due || (file === 'rollout' && body.turnStart === true); if (file ? hubs(body, file) : byHelper(body)) continue; for (const x of entries(body, file)) { out.push({ ...x, turn, ...(file === 'rollout' ? { opens: due, aside: !!x.aside && !(due && x.person) } : file ? { opens: body.role === 'user' } : {}) }); due = false; } }
  return out;
}
/** what a card's body says, a digest a field (`body` as a row keeps it); of a program with a file, its time as it is */
function partsOf(body, { file = false } = {}) { const out = {}, less = (file && homeOf(body, { ids: true }).less) || []; for (const [k, v] of Object.entries(body)) if (v != null && !(file ? LIVE.has(k) || less.includes(k) || (file === 'rollout' && ONE_SAYS.has(k)) : body.role === 'user' && (k === 'ts' || k === 'originNote'))) out[k] = file && k === 'ts' ? Number(v) : FORM.digest(FORM.plain(file ? quiet(k, v) : v)); return out; }
const isSame = (a, b) => a === b || (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= NEAR_MS), fieldsApart = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => !isSame(a[k], b[k])).sort();
/** the cards of the hub's list as their rows would be → [{ kind, parts }], in slices: a card may hold megabytes */
async function sideOf(cards, { all = false, file = !all } = {}) {
  const out = []; let at = performance.now();
  for (const c of [...(cards.before || []).map((x) => [x, true]), ...cards.map((x) => [x, false])]) { out.push(...entries(FORM.keptOf(c[0], { all }).body, file).map((x) => (c[1] ? { ...x, aside: 'before' } : x))); if (performance.now() - at > SLICE_MS) { await new Promise((r) => setImmediate(r)); at = performance.now(); } }
  return out;
}
/** the same turn in the list and in the record → each difference by its kind: [{ what, how }], none: []. `rows`: the newest rows, the oldest first (`tail`). `opens` false: a row that begins no turn, whatever its number: what a press handed over counts some, in the list as it is pressed and in the file as it is taken in, and stands on neither side here.
 *  `has(call)`: is a call of this number in the list, in whatever turn · `two`: told by two writers */
function differ(all, rows, { has = () => false, two = false } = {}) {
  const its = all.filter((x) => !x.aside), asides = all.filter((x) => x.aside), out = [], alike = (a, b) => a.kind === b.kind && a.parts.toolCallId === b.parts.toolCallId && !fieldsApart(a.parts, b.parts).length, same = (a, b) => alike(a, b), byWords = (a, b) => a.kind === b.kind && ['content', 'toolCallId'].every((k) => a.parts[k] === b.parts[k]) && !!(a.parts.content || a.parts.toolCallId);
  const gap = (a, b) => (typeof a.parts.ts === 'number' && typeof b.parts.ts === 'number' ? Math.abs(a.parts.ts - b.parts.ts) : 0), border = (n) => n > 0 && rows[n].turn !== rows[n - 1].turn && rows[n].opens !== false, endOf = (at) => rows.findIndex((_, n) => n > at && border(n));
  /** the row of this card: the same, or by its words (what else it says is told below); of several, the one that was said at its time, or the newest. By its words alone it has to be near in time too, for a short thought and «go on» stand in many a turn (`first`: the one card of a program with one writer that may be hours off, and is told as that) */
  const rowFor = (x, first) => { for (const is of [alike, byWords]) { let at = -1, far = Infinity; rows.forEach((r, n) => { if (!is(x, r)) return; const d = gap(x, r); if (d > NEAR_MS && !first && !x.parts.toolCallId) return; if (d <= far) { far = d; at = n; } }); if (at >= 0) return at; } return -1; };
  // WHERE THE TURN BEGINS. A message may wear the word of its beginning in the list and open none in the file (two sent in one second; one typed before the turn that runs had a card): then the card behind it says where, and the message is asked for as one that was typed into a turn
  const lost = []; let i = -1, k = 0;
  for (; k < Math.min(its.length, FEW); k++) {
    i = rowFor(its[k], k === 0 && !two); if (i < 0) { lost.push(its[k]); continue; }
    const next = its[k].person && its[k + 1] ? rowFor(its[k + 1], false) : -1; if (!its[k].person || !(rows[i].aside || (next >= 0 && (next < i || (endOf(i) >= 0 && endOf(i) <= next))))) break;
    asides.push({ ...its[k], steered: true }); i = -1;
  }
  const missing = (x) => { if (!x.open) out.push({ what: x.kind, how: 'missing' }); };
  if (i < 0) { const x = its.find((y) => !y.open && lost.includes(y)); if (x) missing(x); return out; }   // (where the turn begins: nothing behind it can be laid beside)
  lost.forEach(missing);
  const end = endOf(i), turn = rows.slice(i, end < 0 ? rows.length : end), there = turn.filter((r) => !r.aside), next = (list, from, x) => { const n = list.findIndex((y, m) => m > from && same(y, x)); return n < 0 ? Infinity : n - from; };
  const more = (b) => { if (!(b.call && has(b.call) && !its.some((x) => x.call === b.call))) out.push({ what: b.kind, how: 'more' }); };   // (a command that outlived its turn: its line, and its row, are in the one in which it ended)
  for (let j = 0; k < its.length || j < there.length;) {
    const a = its[k], b = there[j]; if (a && b && same(a, b)) { k++; j++; continue; }
    const there2 = a ? next(there, j, a) : 0, here2 = b ? next(its, k, b) : 0;   // (each of them further on in the other: what stands before it there is one too many)
    if (b && there2 < Infinity && there2 <= here2) { more(b); j++; } else if (a && here2 < Infinity) { missing(a); k++; } else if (a.kind === b.kind && a.parts.toolCallId === b.parts.toolCallId) { out.push({ what: a.kind, how: fieldsApart(a.parts, b.parts).join('+') }); k++; j++; } else { missing(a); more(b); k++; j++; }
  }
  // WHAT IS ASKED FOR ANYWHERE. One of this turn that is in no row yet may begin the next one, or come with it: that is known once something of it is written, and it is asked for again behind that one (`before`)
  const says = (a, b) => a.kind === b.kind && a.parts.content === b.parts.content && a.parts.helper === b.parts.helper;
  for (const x of asides) if ((x.aside === 'before' || x.steered || end >= 0) && !rows.some((r) => says(x, r))) missing(x);
  const mine = asides.filter((x) => x.person); for (const r of turn) if (r.aside && r.person) { const n = mine.findIndex((x) => says(x, r)); if (n < 0) more(r); else mine.splice(n, 1); }
  return out;
}
module.exports = { MOST, MORE, kindOf, hubs, closedTurn, sideOf, partsOf, rowsOf, differ };
