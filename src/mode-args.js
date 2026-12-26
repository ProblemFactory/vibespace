'use strict';
/**
 * PURE — WHICH OF A START'S EXTRA ARGUMENTS NAME A PERMISSION MODE, AND WHEN THEY GIVE WAY (row B-4492, 主开发 r16920 / r16952 / r16957, lane bl-accounts).
 *
 * The instance's «Default extra args» go onto every start of a program, behind what VibeSpace itself names there. One of them may name a permission mode too, and then the mode a person picked (Session
 * Properties, the chat's chip, the New Session form, the default in Settings) is not the one the program starts in. What each program's arguments of that kind are is written once, in its
 * capability row `modeArgs` (src/backend-caps.js); this file reads a start's words by it: `modeArgsIn` for the sentence where a mode is picked (src/lib/mode-args-said.js), `givesWay` for that
 * sentence too and for the start (src/server/hand-mode.js, src/server/fork-start.js; Antigravity's wrapper at a press in its running chat).
 *
 *  modeArgs = {
 *    skip: [words]        a word of its own, with no value: the program asks nothing
 *    skipIs: mode | {word: mode}   …and the mode that is; a word without one here names a mode VibeSpace has no word for
 *    flags: [words]       a word with a value, its next word or behind `=` (a letter's right behind it too): the mode, or a half of one
 *    halves: {flag: 'sandbox' | 'approval'}   …which half (Codex: src/codex-permission-table.js); absent = the value is the mode itself
 *    wins: bool           true = known to stand over the mode VibeSpace names, the skip word first, else the LAST flag (the reading Claude's adapter has: src/harnesses/claude-transport.js claudeSpawnMode).
 *                         false = they are there, and which of the two the program goes by is not known: nothing is claimed but that
 *    none: mode           the mode VibeSpace names where none is picked (Codex: its `default`); absent = it names none there, and no mode is claimed for such a start
 *    asks: mode           the mode a row put on «Default» by hand starts in, and is saved as (the descriptor's `spawn.strictestPermission`); absent = none
 *    valued: bool         true = its other flags that take a value are known too (Claude Code: src/harnesses/claude-transport.js VALUE_FLAGS), so a bare `--` that is the value of one is no separator.
 *                         absent = known of `flags` alone: any other bare `--` ends what is read here
 *    terminal: bool       only a terminal's start takes them (Codex: a chat's program is handed its mode with every turn, and nothing on its line stands over that)
 *  } · null = no argument of this program names a mode
 *
 * THE LAW OF `givesWay` (the owner's word, r16952): A STRICTER MODE A PERSON PICKED BY HAND WINS OVER THE INSTANCE'S ARGUMENTS WHEN THAT CONVERSATION STARTS.
 *  ① BY HAND ALONE: `hand` is a pick that says so of itself (src/stated-picks.js `permissionByHand`). A default, a key's or an agent's mode, or a record from before the mark is none.
 *  ② ONLY STRICTER: by the program's one order (its row `modeOrder`), and for Codex by each half. Equal, wider, or a word that no order holds: the start goes as ever.
 *  ③ THE INSTANCE'S LIST ALONE gives way. An argument that a person typed for this conversation (one that stands in the start and not in the instance's list, `own`) is a person's hand too, of the same rank: as ever.
 *  ④ FOR THAT START ALONE, and of the arguments only those that name a mode: the setting is not written, every other word stays where it stood.
 */

const { codexPermissionOf, codexModeOf, CODEX_APPROVALS, CODEX_POLICY_TYPES } = require('./codex-permission-table.js');
const { flagsEnd } = require('./harnesses/claude-transport.js');   // PURE, asks for nothing: where a line's flags end
const word = (v) => (typeof v === 'string' ? v.trim() : '');

/** THE ORDER OF A PROGRAM'S MODES, read from its row's line: «plan < default = manual < auto» → Map word → its place, narrow to wide; a row that is no such line gives an empty one: then nothing is ordered */
function orderOf(row) {
  const out = new Map();
  word(row).split('<').forEach((step, i) => { for (const w of step.split('=')) if (word(w)) out.set(word(w), i); });
  return out;
}

/** a start's words → { found: the ones that name a mode, as they were typed · rest: all the others · skips · values: [[flag, value]] } (a skip word counts wherever it stands, as the adapter reads it) */
function readArgs(row, words) {
  const out = { found: [], rest: [], skips: [], values: [] }, end = flagsEnd(words, row.valued === true ? undefined : new Set(row.flags)); let i = 0;   // from `end` on every word is text for the program (row B-4b24)
  for (; i < end; i++) {
    const w = String(words[i]), short = /^-[a-z]./i.test(w) && row.flags.includes(w.slice(0, 2)), at = short ? (w[2] === '=' ? 2 : 1) : w.indexOf('='), name = short ? w.slice(0, 2) : at > 0 ? w.slice(0, at) : w;
    if (row.skip.includes(w)) out.found.push(w);
    else if (!row.flags.includes(name) || (at <= 0 && i + 1 >= end)) out.rest.push(words[i]);
    else if (at > 0) { out.values.push([name, w.slice(at + 1)]); out.found.push(w); } else { out.values.push([name, String(words[++i])]); out.found.push(`${w} ${words[i]}`); }
  }
  out.skips.push(...words.slice(0, i).map(String).filter((w) => row.skip.includes(w))); out.rest.push(...words.slice(i));
  return out;
}
const skipMode = (row, w) => (typeof row.skipIs === 'string' ? row.skipIs : (row.skipIs && row.skipIs[w]) || '');

/** THE ONE SPLIT of a person's extra arguments (B-3972 (ii-c), 主开发 r11890 M2 — moved verbatim from src/ws-create.js, which the
 *  start's failure card now shares): an array as it is; else the text split shell-style, a quoted segment staying ONE argument (a plain
 *  split broke e.g. --append-system-prompt "two words"), its quotes taken off. Here since row B-4492: the page splits them by it too, and its bundle can hold no file that reaches a program or a disk;
 *  src/spawn/line.js hands it on to the start's own files */
function splitExtraArgs(v) {
  return Array.isArray(v) ? v.map(String)
    : v
      ? (String(v).trim().match(/"[^"]*"|'[^']*'|\S+/g) || []).map((t) => t.replace(/^(["'])(.*)\1$/, '$2'))
      : [];
}

/** → { mode, args, same }, or null: nothing among them names a mode. `mode` = the one the program starts in, '' where that is not known · `args` = the words themselves, as they were typed · `same` = they name
 *  `picked` and nothing beside it (Codex: each half that is named is that mode's own): whichever of the two the program goes by, it starts in the picked one */
function modeArgsIn(row, words, { terminal = false, picked = '' } = {}) {
  if (!row || !Array.isArray(words) || (row.terminal === true && !terminal)) return null;
  const { found, skips, values } = readArgs(row, words);
  const mode = row.wins === true ? (skips.length ? skipMode(row, skips[0]) : values.length ? values[values.length - 1][1] : '') : '';
  return found.length && (mode || row.wins !== true) ? { mode, args: found.join(' '), same: !!picked && (row.wins === true ? mode === picked : allName(row, skips, values, picked)) } : null;
}
function allName(row, skips, values, picked) {
  if (!row.halves) return skips.every((w) => skipMode(row, w) === picked) && values.every(([, v]) => v === picked);
  if (codexModeOf(picked) !== picked) return false;   // (a mode the table has no row for would be read as its default)
  const own = codexPermissionOf(picked);
  return skips.every((w) => { const m = skipMode(row, w), p = m ? codexPermissionOf(m) : null; return !!p && p.sandbox === own.sandbox && p.approval === own.approval; }) && values.every(([f, v]) => own[row.halves[f]] === v);
}

/** ② is `hand` stricter than what these words lay? Every place compared must be known; none may be stricter than the pick, and one must be wider. Of several `--mode` words nobody knows which one stands: each is compared */
function isStricter(row, read, hand, order, pick, fence) {
  const by = (pairs) => pairs.length > 0 && pairs.every(([a, b]) => a >= 0 && b >= 0 && a <= b) && pairs.some(([a, b]) => a < b);
  if (row.halves) {
    // (no sandbox there: a terminal runs as under the widest mode whatever is named, codexHandedOver `as`, so no pick is stricter, but for the approval that asks before every command and change: codexFenceSays)
    const bare = fence === false; if (codexModeOf(hand) !== hand || (bare && !(pick && pick.approval === 'untrusted'))) return false;
    const own = codexPermissionOf(hand), mine = { sandbox: bare ? 'danger-full-access' : (pick && pick.sandbox) || own.sandbox, approval: (pick && pick.approval) || own.approval }, laid = read.values.map(([f, v]) => [row.halves[f], v]);
    for (const w of read.skips) { const m = skipMode(row, w), p = m ? codexPermissionOf(m) : { sandbox: '', approval: '' }; laid.push(['sandbox', p.sandbox], ['approval', p.approval]); }
    // («never» in a sandbox that writes nothing asks for no way out of it: there it is the strictest of the approvals, elsewhere the widest)
    const box = (v) => Object.keys(CODEX_POLICY_TYPES).indexOf(v), asks = (v, sandbox) => (v === 'never' && sandbox === 'read-only' ? 0 : CODEX_APPROVALS.indexOf(v) < 0 ? -1 : 1 + CODEX_APPROVALS.indexOf(v)), boxes = laid.filter(([half]) => half === 'sandbox').map(([, v]) => v);
    return by(laid.flatMap(([half, v]) => (half === 'sandbox' ? [[box(mine.sandbox), box(v)]] : (boxes.length ? boxes : [mine.sandbox]).map((b) => [asks(mine.approval, mine.sandbox), asks(v, b)]))));
  }
  const at = orderOf(order), place = (m) => (at.has(m) ? at.get(m) : -1), modes = [...read.skips.map((w) => skipMode(row, w)), ...read.values.map(([, v]) => v)];
  return by((row.wins === true ? [read.skips.length ? modes[0] : modes[modes.length - 1]] : modes).map((m) => [place(hand), place(m)]));
}

/** THE LAW ABOVE → null: the arguments stand · { words: the start's arguments without the ones that name a mode, left: those, as they were typed }
 *  @param {object|null} o.row    the program's `modeArgs`
 *  @param {string} o.order       its `modeOrder`
 *  @param {string[]} o.words     the start's arguments, split
 *  @param {string[]|null} o.own  the instance's own list, split; null = not known here: then nobody can say whose they are, and they stand
 *  @param {string} o.hand        the mode picked by hand, which is the one this start names; '' = none
 *  @param {{sandbox?: string, approval?: string}|null} o.pick   Codex: a sandbox or an approval picked by hand, which lies over that mode's own half
 *  @param {boolean} o.fence      false = Codex's sandbox does not work on the machine this start runs on */
function givesWay({ row = null, order = '', words = [], own = null, hand = '', terminal = false, pick = null, fence = true } = {}) {
  const mode = word(hand);
  if (!mode || !row || !Array.isArray(words) || !Array.isArray(own) || (row.terminal === true && !terminal)) return null;
  const read = readArgs(row, words), theirs = new Set(readArgs(row, own).found);
  if (!read.found.length || read.found.some((w) => !theirs.has(w)) || !isStricter(row, read, mode, order, pick, fence)) return null;
  return { words: read.rest, left: read.found.join(' ') };
}

/** of two modes a start may name, the stricter one by the program's order; `mode` where nobody can order them (a key's resume beside a hand's pick: src/server/inbox-reopen.js). A start that names none is in the
 *  program's own default, which has no place in the order: the strictest mode of all is no wider than that one, whatever it is; of another nobody knows */
function stricterOf(order, mode, hand) {
  const at = orderOf(order), a = word(mode), b = word(hand);
  return at.has(b) && (a ? at.has(a) && at.get(b) < at.get(a) : at.get(b) === 0) ? b : a;
}

module.exports = { orderOf, splitExtraArgs, modeArgsIn, givesWay, stricterOf };
