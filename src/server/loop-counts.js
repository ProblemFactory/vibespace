'use strict';
/**
 * THE HOUR'S COUNTS (lane hub-loop-stalls, «loop-day-report» M5) — one process-wide tally the hot paths bump and the hourly
 * report takes: page-socket messages in / out (src/ws-handler.js), characters of conversation output handed to a parser
 * (src/server/stdout/index.js), conversation creates / resumes (src/ws-create.js), store writes handed to the writer thread
 * and the longest (src/store-writer.js). An increment is a property add — nothing here reads a clock, a file or a socket.
 * `take()` hands the hour's counts back and starts the next hour; `peek()` reads without resetting (the exit line).
 * `work()` = a piece of work the loop did, by its cause and by who asked, with its milliseconds (B-54e3, 主开发 r16155 B: a channel's thread
 * entries and indexes, src/server/channel-places.js). The words are the line's own lists; one that is not on its list counts as «other» —
 * never dropped in silence as inc() drops a name it does not know.
 * `read()` = a read of a channel conversation's files that held the loop (B-54e3, 主开发 r16194: src/channel-store.js), with its milliseconds;
 * `logSet` alone is made off the loop: its milliseconds are what the first message waited.
 */
const { THREAD_WORDS, LOG_READS } = require('../loop-day-report.js');
const NAMES = Object.freeze(['wsIn', 'wsOut', 'parsedChars', 'creates', 'resumes', 'writes', 'threadLate', ...LOG_READS.flatMap((r) => [`${r}Reads`, `${r}Ms`])]);
const WORKS = Object.freeze({ threadEntries: THREAD_WORDS.entry, threadIndexes: THREAD_WORDS.index });   // a work → its causes; who asks = THREAD_WORDS.by
const MAXES = Object.freeze(['writeMaxMs', 'threadWarmsMax', 'threadLineMax', 'threadSliceMaxMs', ...LOG_READS.map((r) => `${r}MaxMs`)]);
let c = fresh();
function fresh() { const o = {}; for (const n of NAMES) o[n] = 0; for (const n of MAXES) o[n] = null; for (const n of Object.keys(WORKS)) o[n] = { why: zeros(WORKS[n]), by: zeros(THREAD_WORDS.by), ms: 0, maxMs: null }; return o; }
function zeros(list) { const o = {}; for (const w of list) o[w] = 0; return o; }
function inc(name, n = 1) { if (Object.prototype.hasOwnProperty.call(c, name) && Number.isFinite(n)) c[name] += n; }
function max(name, v) { if (MAXES.includes(name) && Number.isFinite(v) && (c[name] === null || v > c[name])) c[name] = v; }
function work(name, { why, by, ms }) {
  if (!Object.prototype.hasOwnProperty.call(WORKS, name)) return;
  const g = c[name], word = (o, w) => (Object.prototype.hasOwnProperty.call(o, String(w)) ? String(w) : 'other');
  g.why[word(g.why, why)]++; g.by[word(g.by, by)]++;
  if (Number.isFinite(ms)) { g.ms += ms; if (g.maxMs === null || ms > g.maxMs) g.maxMs = ms; }
}
function read(name, ms) { if (!LOG_READS.includes(name)) return; inc(`${name}Reads`); inc(`${name}Ms`, ms); max(`${name}MaxMs`, ms); }
function peek() { return structuredClone(c); }
function take() { const out = c; c = fresh(); return out; }
module.exports = { NAMES, MAXES, inc, max, work, read, peek, take };
