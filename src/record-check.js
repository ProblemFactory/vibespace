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
 * PURE, but for the clock of its slices. Its other half, `tail`, is asked of the thread that answers (src/record-reader.js).
 */
const FORM = require('./record-form.js');
const { rowOf: homeOf } = require('./card-homes.js');

const MOST = 200, MORE = 400, SLICE_MS = 8, NEAR_MS = 5 * 60000;
const kindOf = (card) => homeOf(card, { ids: true }).kind;   // (what it is, not whether a line of a file can be named for it)
const OWN = new Set(['model-line']), HOOKS = new Set(['hook', 'hook/other', 'hook-summary']), hubs = (card, file) => { const h = homeOf(card, { ids: true }); return (file && (h.home === 'stays' || HOOKS.has(h.kind) || !!card.handedBy)) || (h.home === 'kept' && !/^message\//.test(h.kind) && (file || h.kind !== 'artifact')) || OWN.has(h.kind); };   // (`file`: a record made of a program's own file has no card of what the agent made yet)
/** the newest turn that is over → its cards, the last MOST of them, without the hub's own */
function closedTurn(mm, { file = false } = {}) {
  const all = mm.messages, end = all.length - 1; if (end < 0) return [];
  const top = all[end].turnIndex; let i = end, T = top; if (mm._turnLive) { while (i >= 0 && all[i].turnIndex === top) i--; if (i < 0) return []; T = all[i].turnIndex; }
  const its = []; for (; i >= 0 && !its.length; T = i >= 0 ? all[i].turnIndex : T) for (; i >= 0 && all[i].turnIndex === T && its.length < MOST; i--) if (!hubs(all[i], file)) its.push(all[i]); return its.reverse();   // (a turn of the hub's own cards alone says nothing: the one before it is asked)
}
/** what the output stream alone says of a card, whatever its kind: the send's own id, when its turn began */
const LIVE = new Set(['webuiMsgId', 'turnStart']);
/** …and, inside a field, what the two spell or count otherwise: the request's id, what the answer has used so far, when a result was heard */
const quiet = (k, v) => (k === 'meta' && v && typeof v === 'object' ? { ...v, requestId: null, usage: null } : k === 'content' && Array.isArray(v) ? v.map((b) => (b && b.resultAt != null ? { ...b, resultAt: null } : b)) : v);
/** what a card's body says, a digest a field (`body` as a row keeps it); of a program with a file, its time as it is */
function partsOf(body, { file = false } = {}) { const out = {}, less = (file && homeOf(body, { ids: true }).less) || []; for (const [k, v] of Object.entries(body)) if (v != null && !(file ? LIVE.has(k) || less.includes(k) : k === 'ts' && body.role === 'user')) out[k] = file && k === 'ts' ? Number(v) : FORM.digest(FORM.plain(file ? quiet(k, v) : v)); return out; }
const isSame = (a, b) => a === b || (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= NEAR_MS), fieldsApart = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => !isSame(a[k], b[k])).sort();
/** the cards of the hub's list as their rows would be → [{ kind, parts }], in slices: a card may hold megabytes */
async function sideOf(cards, { all = false } = {}) {
  const out = []; let at = performance.now();
  for (const c of cards) { out.push({ kind: kindOf(c), parts: partsOf(FORM.keptOf(c, { all }).body, { file: !all }) }); if (performance.now() - at > SLICE_MS) { await new Promise((r) => setImmediate(r)); at = performance.now(); } }
  return out;
}
/** the same turn in the list and in the record → each difference by its kind: [{ what, how }], none: []. `rows`: the newest rows, the oldest first (`tail`). `opens` false: a row that begins no turn, whatever its number: what a press handed over counts some, in the list as it is pressed and in the file as it is taken in, and stands on neither side here */
function differ(its, rows) {
  if (!its.length) return []; const begins = (r, whole) => r.kind === its[0].kind && (whole ? !fieldsApart(r.parts, its[0].parts).length : r.parts.content === its[0].parts.content); let i = rows.length - 1; while (i >= 0 && !begins(rows[i], true)) i--;
  if (i < 0) for (i = rows.length - 1; i >= 0 && !begins(rows[i], false);) i--;   // (by its words: what else it says is told below)
  if (i < 0) return [{ what: its[0].kind, how: 'missing' }];   // (where the turn begins: nothing behind it can be laid beside)
  const end = rows.findIndex((r, n) => n > i && r.turn !== rows[n - 1].turn && r.opens !== false), there = rows.slice(i, end < 0 ? rows.length : end), out = [], same = (a, b) => a.kind === b.kind && !fieldsApart(a.parts, b.parts).length, next = (list, from, x) => { const n = list.findIndex((y, m) => m > from && same(y, x)); return n < 0 ? Infinity : n - from; };
  for (let k = 0, j = 0; k < its.length || j < there.length;) {
    const a = its[k], b = there[j]; if (a && b && same(a, b)) { k++; j++; continue; }
    const more = a ? next(there, j, a) : 0, less = b ? next(its, k, b) : 0;   // (each of them further on in the other: what stands before it there is one too many)
    if (b && more < Infinity && more <= less) { out.push({ what: b.kind, how: 'more' }); j++; } else if (a && less < Infinity) { out.push({ what: a.kind, how: 'missing' }); k++; } else if (a.kind === b.kind && a.parts.toolCallId === b.parts.toolCallId) { out.push({ what: a.kind, how: fieldsApart(a.parts, b.parts).join('+') }); k++; j++; } else { out.push({ what: a.kind, how: 'missing' }, { what: b.kind, how: 'more' }); k++; j++; }
  }
  return out;
}
module.exports = { MOST, MORE, kindOf, hubs, closedTurn, sideOf, partsOf, differ };
