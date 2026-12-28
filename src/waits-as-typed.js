'use strict';
/**
 * PURE — A MESSAGE THAT WAITS RUNS AS IT WAS TYPED: THE ONE RULE OF THE CHAT WRAPPERS, AND A ROW FOR EACH PROGRAM (row B-b79a, 主开发 r16809 / r16817 / r17620, lane card-door-in-chat).
 *
 * THE LAW. What is sent while a turn runs waits, and runs under what stood as it was sent: the permission mode, the model, the effort (Codex: the style too). No message runs in a wider mode than stood
 * then. A narrower mode that is picked counts as early as its program takes it. Nothing that waits is lost in silence. (Claude has no row: its one program runs in what stands, whatever waits. Its wrapper's file says what waits all the same: `leftIn`.)
 *
 * WHERE THE PROGRAMS DIFFER IS A FACT OF THEIR ROW (`WAITS`), and no line of a queue asks which program it is:
 *   reaches   how a mode that is picked reaches the program: 'by-a-word' = a narrower one at once, and what waits keeps the mode it was sent in · 'as-it-starts' = a process takes its mode with its start and no
 *             word changes it, so a narrower one holds from the next process on, and for what waits already too
 *   apart     does the program keep a queue of its own? Then a message that waits with the wrapper stands behind the program's rows: it is not moved, not started by hand and not steered. Else the
 *             wrapper's queue is all there is, each row in it carries what it was sent under, and every door of the strip stays
 *   modeFrom  from when on a mode picked holds, for the page (src/lib/notice-words.js `modeFromWords`: a word it does not know has no line there). It is said by the process that RUNS (`caps.modeFrom` in its file, `mode_from` with each list): one of
 *             an older build lives on over an update and keeps no mode
 * HOW a program is told is each wrapper's own and nothing else is: a start of a turn names it all (data/bin/codex-chat-wrapper.js), a word goes right before the prompt (acp-wrapper.js), a process is started
 * for the message (agy-wrapper.js). WHICH OF TWO MODES IS THE NARROWER is judged here for the hub too, where one is picked behind a message that is still being written (src/server/press-road.js `narrows`): two judges
 * would let a pick go past a message that the wrapper then holds it back behind. A program's order of modes is its capability row's (`modeOrder`, src/backend-caps.js), read by src/mode-args.js `orderOf`; Codex's is its table (src/codex-permission-table.js).
 * A wrapper does not start without this file: with no rule it could only guess. It loads nothing but the record of what is given back, so Codex's starts without its table too (read-only, and the chat says so).
 */
const { droppedRecordFor } = require('./queue-putback.js');

const WAITS = Object.freeze({
  codex: Object.freeze({ reaches: 'by-a-word', apart: true, modeFrom: 'next-message' }),
  acp: Object.freeze({ reaches: 'by-a-word', apart: false, modeFrom: 'narrower-now' }),
  agy: Object.freeze({ reaches: 'as-it-starts', apart: false, modeFrom: 'next-turn' }),
});

/** the scale of one half of a mode: `of` = that half, `words` from the least leave to the most */
const halfOf = (of, words) => ({ place: (mode) => words.indexOf(of(mode)), last: words.length - 1 });

/** → noWider(a, b): DOES MODE `a` LET A TURN DO NO MORE THAN `b`? By its scales, the weightier first: the next one is asked where the two stand at one step. NOT KNOWN IS NO: a mode without a place counts as wider,
 *  but for this much, where that is said of it: the first step does no more than it (`least`), and it does no more than the last (`most`) */
function noWiderBy(scales, { least = () => false, most = () => false } = {}) {
  const places = (mode) => scales.map((s) => s.place(mode)), known = (p) => p.every((i) => i >= 0);
  return (a, b) => {
    if (a === b) return true;
    const A = places(a), B = places(b);
    if (!known(B)) return least(b) && A[0] === 0;
    if (!known(A)) return most(a) && B.every((i, k) => i === scales[k].last);
    const k = A.findIndex((i, n) => i !== B[n]);
    return k < 0 || A[k] < B[k];
  };
}
/** …for the modes that a program calls by a name, by its `modeOrder`. `whole`: are those all there are? Then none named ('' or null: the program's own setting, which nobody here reads) is one of them. A name that is
 *  not there is one nobody knows: a newer program's, or of the person's own config. `knows` = does it stand there? */
function byName(order, { whole = false } = {}) {
  const { orderOf } = require('./mode-args.js');   // here, not above: that file needs Codex's table, and Codex's wrapper starts without it
  const at = orderOf(order), none = (mode) => whole && !mode;
  const noWider = noWiderBy([{ place: (mode) => (at.has(mode) ? at.get(mode) : -1), last: Math.max(-1, ...at.values()) }], { least: none, most: none });
  return Object.assign((a, b) => noWider(a || '', b || ''), { knows: (mode) => at.has(mode) });
}
/** → is `a` KNOWN to let it do less than `b`? */
const narrowerBy = (noWider) => (a, b) => noWider(a, b) && !noWider(b, a);

/** the rule for the program of `row`, its modes judged by `noWider` */
function ruleOf(row, noWider) {
  const narrower = narrowerBy(noWider);
  return {
    ...row, noWider, narrower,
    /** the mode a message runs in: `typed` = what stood as it was sent, `now` = what is picked now */
    modeFor: (typed, now) => (row.reaches === 'as-it-starts' && narrower(now, typed) ? now : typed),
    /** WHAT ITS ROW SAYS IN THE LIST, on every page and to the hub. `waits`: its start has not gone out, so it never ran, whatever turn began since (src/server/queued-wakes.js `knownNotRun`). `mode`: the one it runs in,
     *  where that is a word of its own: always for a row that stands apart, else where it runs under another thing than stands now (`otherwise`). `narrowed`: that mode is not the one it was sent in, but a narrower one picked since */
    listed: ({ mode = '', begins = false, otherwise = false, narrowed = false } = {}) => ({ ...(row.apart ? { held: 'mode' } : otherwise ? { asSent: true, ...(narrowed ? { narrowed: true } : {}) } : {}), ...(mode && (row.apart || otherwise) ? { mode } : {}), waits: !begins, ...(row.apart ? { steerable: false } : {}) }),
  };
}

/** THE WRAPPER'S FILE SAYS AT ANY MOMENT WHOSE WORDS WAIT, whole, as the record it would write at its end (`left`): one that is ended from outside writes none, and the hub gives the words back from here (src/queue-putback.js
 *  `leftWaitingOf`). One id for both: read twice, they come back once. `rows`: the person's own that wait now, the oldest first · `goal`: is a goal paused for them?
 *  → ends(rows, goal): the record of the end; the file goes on saying it, for the hub may have been away as it was written */
function leftIn(meta, { pid = process.pid, rows, goal = () => false }) {
  let n = 0, said = null;
  const record = (own, paused = false) => ({ ...droppedRecordFor(own, { dropId: `${pid}-end-${n}`, turnId: null }), by: 'exit', ...(paused ? { goal: true } : {}) });
  Object.defineProperty(meta, 'left', { enumerable: true, get: () => { const own = rows(), paused = goal(); return own.length || paused ? record(own, paused) : said || undefined; } });
  return { ends(own, paused = false) { said = record(own, paused); const out = record(own); n++; return out; } };
}

module.exports = { WAITS, halfOf, noWiderBy, byName, narrowerBy, ruleOf, leftIn };
