'use strict';
/**
 * record-check.js — THE STANDING CHECK OF A CONVERSATION's RECORD (row B-333c) ⇒ kb-file-structure «THE RECORD OF A CONVERSATION».
 *
 * The hub makes the list that a window shows as the lines come in; the record is made from the same lines, later, by a thread of its own. Behind each making the newest turn that is over is laid side by side: each card as it stands in the hub's list, and as its row says it. A difference
 * is COUNTED and named by the kind of card and the field, never by a word of the conversation (src/server/conversation-record.js `odd`); nothing is made anew for it, for the same rules would give the same difference.
 *   · THE HUB'S OWN CARDS (a browser's, a report, the line of a cleared chat, the first line that names the model) are in no line of its, and stand in no record: they are passed over.
 *   · WHEN A PERSON'S MESSAGE WAS SAID is the hub's clock in the one and the wrapper's in the other.
 * PURE, but for the clock of its slices. Its other half, `tail`, is asked of the thread that answers (src/record-reader.js).
 */
const FORM = require('./record-form.js');
const { rowOf: homeOf } = require('./card-homes.js');

const MOST = 200, MORE = 400, SLICE_MS = 8;
const kindOf = (card) => homeOf(card, { ids: true }).kind;   // (what it is, not whether a line of a file can be named for it)
const OWN = new Set(['model-line']), hubs = (card, file) => { const h = homeOf(card, { ids: true }); return (h.home === 'kept' && !/^message\//.test(h.kind) && (file || h.kind !== 'artifact')) || OWN.has(h.kind); };   // (`file`: a record made of a program's own file has no card of what the agent made yet)
/** the newest turn that is over → its cards, the last MOST of them, without the hub's own */
function closedTurn(mm, { file = false } = {}) {
  const all = mm.messages, end = all.length - 1; if (end < 0) return [];
  const top = all[end].turnIndex; let i = end, T = top; if (mm._turnLive) { while (i >= 0 && all[i].turnIndex === top) i--; if (i < 0) return []; T = all[i].turnIndex; }
  const its = []; for (; i >= 0 && all[i].turnIndex === T && its.length < MOST; i--) if (!hubs(all[i], file)) its.push(all[i]); return its.reverse();
}
/** what a card's body says, a digest a field: `body` as a row keeps it */
/** …and what the output stream alone says of one: the send's own id, when its turn began, a question's state */
const LIVE = new Set(['webuiMsgId', 'turnStart', 'permission', 'ts']);
/** …and, inside a field, what the two spell or count otherwise: the request's id, what the answer has used so far, when a result was heard */
const quiet = (k, v) => (k === 'meta' && v && typeof v === 'object' ? { ...v, requestId: null, usage: null } : k === 'content' && Array.isArray(v) ? v.map((b) => (b && b.resultAt != null ? { ...b, resultAt: null } : b)) : v);
function partsOf(body, { file = false } = {}) { const out = {}; for (const [k, v] of Object.entries(body)) if (v != null && !(k === 'ts' && body.role === 'user') && !(file && LIVE.has(k))) out[k] = FORM.digest(FORM.plain(file ? quiet(k, v) : v)); return out; }
const fieldsApart = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => a[k] !== b[k]).sort();
/** the cards of the hub's list as their rows would be → [{ kind, parts }], in slices: a card may hold megabytes */
async function sideOf(cards, { all = false } = {}) {
  const out = []; let at = performance.now();
  for (const c of cards) { out.push({ kind: kindOf(c), parts: partsOf(FORM.keptOf(c, { all }).body, { file: !all }) }); if (performance.now() - at > SLICE_MS) { await new Promise((r) => setImmediate(r)); at = performance.now(); } }
  return out;
}
/** the same turn in the list and in the record → each difference by its kind: [{ what, how }], none: []. `rows`: the newest rows, the oldest first (`tail`) */
function differ(its, rows) {
  if (!its.length) return []; const begins = (r, whole) => r.kind === its[0].kind && (whole ? !fieldsApart(r.parts, its[0].parts).length : r.parts.content === its[0].parts.content); let i = rows.length - 1; while (i >= 0 && !begins(rows[i], true)) i--;
  if (i < 0) for (i = rows.length - 1; i >= 0 && !begins(rows[i], false);) i--;   // (by its words: what else it says is told below)
  if (i < 0) return [{ what: its[0].kind, how: 'missing' }];   // (where the turn begins: nothing behind it can be laid beside)
  const T = rows[i].turn, there = rows.slice(i).filter((r) => r.turn === T), out = [], same = (a, b) => a.kind === b.kind && !fieldsApart(a.parts, b.parts).length, next = (list, from, x) => { const n = list.findIndex((y, m) => m > from && same(y, x)); return n < 0 ? Infinity : n - from; };
  for (let k = 0, j = 0; k < its.length || j < there.length;) {
    const a = its[k], b = there[j]; if (a && b && same(a, b)) { k++; j++; continue; }
    const more = a ? next(there, j, a) : 0, less = b ? next(its, k, b) : 0;   // (each of them further on in the other: what stands before it there is one too many)
    if (b && more < Infinity && more <= less) { out.push({ what: b.kind, how: 'more' }); j++; } else if (a && less < Infinity) { out.push({ what: a.kind, how: 'missing' }); k++; } else if (a.kind === b.kind && a.parts.toolCallId === b.parts.toolCallId) { out.push({ what: a.kind, how: fieldsApart(a.parts, b.parts).join('+') }); k++; j++; } else { out.push({ what: a.kind, how: 'missing' }, { what: b.kind, how: 'more' }); k++; j++; }
  }
  return out;
}
module.exports = { MOST, MORE, kindOf, closedTurn, sideOf, partsOf, differ };
