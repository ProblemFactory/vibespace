'use strict';
/**
 * THE MAP STRIP BESIDE A CHAT, AS ROWS (主开发 r19473). The strip (src/lib/chat-minimap.js) shows the turns of a whole conversation. Drawn as
 * one element a turn it grew with the conversation, and every key pressed beside a long one paid for all of them. Here the turns become a
 * short list of rows, bounded by the strip's height and never by the number of turns; the page paints them as seven paths of ONE drawing.
 *
 * WHAT A ROW SAYS: `kind`: 'own' = the person's message, one full colour; 'other' = turns nobody typed, a pale ground, `level` 1 to 4,
 * stronger where more of them stand close together (it counts messages, not time or work: a long night on one message is empty); 'compact' =
 * the conversation was compacted there; 'unknown' = lines nobody could read (never absent, never a person's mark). `y`, `h` in layout px,
 * inside the strip. `n` = how many it stands for; `of` = which (places in `turns`, or in `unknown`).
 *
 * WHOSE A TURN IS is judged by its builder (src/assistant-note.js turnPreviewOf: `other`), never here. A ROW THAT NAMES ITS ROLE AND IS NOT THE
 * PERSON'S SIDE IS NO MARK (an index map holds the first card of every turn, whoever wrote it); a row that names none is a user turn (the
 * whole file's map holds nothing else).
 *
 * PURE: imports nothing (CommonJS; the bundle and the suites share it).
 */
const LINE = 2;             // px: the turns are counted in lines of this height
const LEVELS = 4;           // steps of the ground
const GROUND_FROM = 3;      // a line with this many turns is a full one where no line holds more
const COMPACT = Object.freeze({ h: 3, apart: 6 });   // px: compactions nearer than this to the first of their mark are one mark with it
const UNKNOWN_H = 4;
const REACH = 5;            // px: a hand this near to a message of the person's means it
/** the paths of the drawing, in the order they are painted */
const STRIP_PATHS = Object.freeze(['ground1', 'ground2', 'ground3', 'ground4', 'unknown', 'compact', 'own']);

/** what a turn is on the strip, or null: no mark */
function kindOf(turn) {
  if (!turn || (turn.role && turn.role !== 'user')) return null;
  return turn.isCompact ? 'compact' : turn.other ? 'other' : 'own';
}

/** where a turn (or a run of lines not read: its time) stands on the axis, 0..1; null: nowhere (no mark, or no number to place it by) */
function placeOf(turn, { mode, first, last, total }) {
  if (kindOf(turn) === null) return null;
  const p = mode === 'time' ? (Number(turn.ts) - first) / Math.max(1, last - first) : Number(turn.startIdx) / Math.max(1, total);
  return Number.isFinite(p) ? Math.max(0, Math.min(1, p)) : null;
}

/** @param state {{ mode: 'time'|'index', turns: object[], first?: number, last?: number, total?: number, height: number, unknown?: {ts:number,n:number}[] }}
 *  → { rows, at }: `at[i]` = the place of turns[i] (placeOf). A strip of no height has no rows */
function stripRows(state) {
  const turns = Array.isArray(state.turns) ? state.turns : [], height = Math.floor(Number(state.height) || 0), lines = Math.floor(height / LINE);
  const at = turns.map((turn) => placeOf(turn, state)), rows = [];
  if (lines < 1) return { rows, at };
  const lineOf = (p) => Math.min(lines - 1, Math.floor(p * height / LINE));   // the newest turn stands at the axis's very end: its line is the last one, inside the strip
  const crowd = new Uint32Array(lines), own = new Map(), pressed = [], holes = [];
  for (let i = 0; i < turns.length; i++) {
    if (at[i] === null) continue;
    const kind = kindOf(turns[i]), line = lineOf(at[i]);
    if (kind === 'other') crowd[line]++;
    else if (kind === 'compact') pressed.push(i);
    else if (own.has(line)) own.get(line).push(i);
    else own.set(line, [i]);
  }
  // THE GROUND. Its strongest step is what a crowded line of THIS conversation holds (the 95th of a hundred), so that one crowd cannot flatten all the rest
  const full = crowd.filter((n) => n > 0).sort(), most = Math.max(GROUND_FROM, full.length ? full[Math.ceil(full.length * 0.95) - 1] : 0);
  // …left out under a stretch nobody could read (level 0: counted, not painted): on a strong ground its dashes would read as somebody's messages
  const bare = new Set();
  (Array.isArray(state.unknown) ? state.unknown : []).forEach((run, k) => {
    const p = placeOf({ ts: run.ts }, { ...state, mode: 'time' });
    if (p === null) return;
    const y = Math.max(0, Math.min(height - UNKNOWN_H, lineOf(p) * LINE));
    holes.push({ kind: 'unknown', y, h: Math.min(UNKNOWN_H, height), n: run.n, of: [k] });
    for (let l = Math.floor(y / LINE); l * LINE < y + UNKNOWN_H; l++) bare.add(l);
  });
  for (let l = 0; l < lines; l++) if (crowd[l]) rows.push({ kind: 'other', y: l * LINE, h: LINE, n: crowd[l], level: bare.has(l) ? 0 : Math.min(LEVELS, Math.ceil(LEVELS * Math.sqrt(crowd[l] / most))) });
  rows.push(...holes.sort((a, b) => a.y - b.y));
  // COMPACTIONS stand to the left of the band; a mark is `h` px, the next one begins `apart` px below it or more: many of them are never a wall
  let mark = null;
  for (const i of pressed.sort((a, b) => at[a] - at[b])) {
    const y = Math.max(0, Math.min(height - COMPACT.h, Math.floor(at[i] * height)));
    if (mark && y - mark.y < COMPACT.apart) { mark.n++; mark.of.push(i); } else rows.push(mark = { kind: 'compact', y, h: Math.min(COMPACT.h, height), n: 1, of: [i] });
  }
  for (const l of [...own.keys()].sort((a, b) => a - b)) rows.push({ kind: 'own', y: l * LINE, h: LINE, n: own.get(l).length, of: own.get(l) });
  return { rows, at };
}

/** the rows as path texts, one a name of STRIP_PATHS ('' = nothing there). x: the band is 0..1, the compactions reach 1.5 bands to its left (the
 *  drawing is that wide: VIEW_X). Rows of one path that touch are one piece, so no seam shows between them */
const VIEW_X = Object.freeze({ from: -1.5, width: 2.5 });
function stripPaths(rows) {
  const parts = Object.fromEntries(STRIP_PATHS.map((k) => [k, []]));
  for (const row of rows) {
    const list = parts[row.kind === 'other' ? 'ground' + row.level : row.kind], before = list && list[list.length - 1];
    if (!list) continue;   // level 0
    if (before && before.y + before.h >= row.y) before.h = Math.max(before.h, row.y + row.h - before.y); else list.push({ y: row.y, h: row.h });
  }
  const box = (x, w) => ({ y, h }) => ['M', x, ' ', y, 'h', w, 'v', h, 'h-', w, 'z'].join(''), dashes = [0, 0.4, 0.8].map((x) => box(x, 0.2));
  const drawn = { unknown: (p) => dashes.map((d) => d(p)).join(''), compact: box(VIEW_X.from, -VIEW_X.from) };
  return Object.fromEntries(STRIP_PATHS.map((k) => [k, parts[k].map(drawn[k] || box(0, 1)).join('')]));
}

/** the row of `kind` that turn (or run) `i` stands in, or null */
const rowOf = (rows, kind, i) => rows.find((r) => r.kind === kind && r.of && r.of.includes(i)) || null;

/** the turns in the order they stand on the strip, places in `turns`: { all, own }. A file's order is not that of its times (a stretch written again) */
function stripOrder(turns, at) {
  const all = [];
  let sorted = true;
  for (let i = 0; i < turns.length; i++) if (at[i] !== null) { if (all.length && at[all[all.length - 1]] > at[i]) sorted = false; all.push(i); }
  if (!sorted) all.sort((a, b) => at[a] - at[b] || a - b);
  return { all, own: all.filter((i) => kindOf(turns[i]) === 'own') };
}

/** WHICH TURN A HAND AT `y` px MEANS on the whole file's map → its place in `turns`, or −1. The person's nearest message within REACH, by its exact
 *  place; none there: the last turn at or before the hand (the first one, above them all). The strip's end and below it: the last turn, whoever's.
 *  A strip drawn by the list never asks this: there a press goes to the card under the hand, or the middle of a long answer could not be reached */
function stripPick({ order, at, y, height }) {
  const { all, own } = order;
  if (!all.length) return -1;
  if (y >= height) return all[all.length - 1];
  /** how many of `list` stand at or before the hand */
  const upTo = (list) => { let lo = 0, hi = list.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (at[list[mid]] * height <= y) lo = mid + 1; else hi = mid; } return lo; };
  const k = upTo(own), above = k ? y - at[own[k - 1]] * height : Infinity, below = k < own.length ? at[own[k]] * height - y : Infinity;
  if (Math.min(above, below) <= REACH) return above <= below ? own[k - 1] : own[k];
  return all[Math.max(0, upTo(all) - 1)];
}

module.exports = { LINE, REACH, LEVELS, STRIP_PATHS, VIEW_X, kindOf, placeOf, stripRows, stripPaths, rowOf, stripOrder, stripPick };
