'use strict';
// WHAT WAITS IN A TERMINAL'S PROGRAM (row B-1c52: the third mode, Chat (interactive)), PURE: the messages somebody sent into a running turn, read off
// the rows the program writes into its conversation's file. No screen is read for it, and nothing is concluded from a clock.
//   enqueue (with its words)   it waits, behind the others
//   dequeue                    the turn is over: the first one goes. Two that wait go in one request, with a row each
//   remove                     the running turn took it with its next step, beside a command's result: it gets no row of its own as a message
//   popAll (with its words)    the arrow up brought it back into the program's box
// The rows of «remove» and «dequeue» name no words: they are of the oldest. A row of the program's own (the end of a command in the background waits
// in the same line) is counted and not shown. Nothing waits while no turn is open: whoever shows this asks that first.
// WHAT WAITED IN A PROGRAM ENDS WITH IT, and its file still says that it waits: a run that goes on in the same file begins with none (`since` = when it began; a row says when
// it was written, by the clock of the same machine).
const NOTICE = '<task-notification>', MOST = 200;
const wordsOf = (c) => (typeof c === 'string' ? c : Array.isArray(c) && c.length && c.every((b) => b && b.type === 'text' && typeof b.text === 'string') ? c.map((b) => b.text).join('\n') : null);
const out = (list, at) => { if (at < 0) return false; list.splice(at, 1); return true; };

/** one row of the file → did the list change. `list` = [{ text, own }], the oldest first, changed in place */
function take(list, row, since = 0) {
  if (!row || row.type !== 'queue-operation' || Date.parse(row.timestamp) < since) return false; const text = wordsOf(row.content);
  if (row.operation === 'enqueue') { if (list.length >= MOST) list.shift(); list.push({ text: text || '', own: !text || text.trimStart().startsWith(NOTICE) }); return true; }
  if (row.operation === 'popAll') return text === null ? list.splice(0).length > 0 : out(list, list.findIndex((q) => q.text === text));
  if (row.operation === 'dequeue' || row.operation === 'remove') return out(list, text === null ? (list.length ? 0 : -1) : list.findIndex((q) => q.text === text));
  return false;
}
/** the list of all rows read so far */
const of = (rows, since = 0) => { const list = []; for (const r of rows) take(list, r, since); return list; };
/** …and what a person is shown of it */
const shown = (list) => list.filter((q) => !q.own).map((q) => q.text);

module.exports = { take, of, shown };
