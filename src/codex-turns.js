'use strict';
// PURE: A CODEX CONVERSATION's TURNS, AS A TAKE-BACK READS THEM (row B-437e unit 3a). Codex goes back by TURN, whole; a page holds CARDS. The
// questions between the two are answered here once, for the normalizer (src/codex-message-manager.js) and the merge (src/codex-session-
// store.js): which turn a record names, whether it holds the words its turn began with, and which turns a take-back took.
// Imports nothing, touches no I/O; the device agent bundles it with the normalizer.

const metaOf = (item) => (item && item.internal_chat_message_metadata_passthrough) || null;
/** the turn a record names: Codex's own metadata, or the context the wrapper records an item with ('' = none: a copy of ours written before
 *  it, an older program). A sub-agent's message names none of this conversation's: what it bears is the SUB-AGENT's */
function turnOfItem(item) {
  if (!item || item.type === 'agent_message') return '';
  const md = metaOf(item), t = (md && md.turn_id) || item.turn_id;
  return typeof t === 'string' ? t : '';
}
/** who supplied a part of a record, by the program's own word (0.177.3: ContentItemProvenance), where that is not a person: its own context, what
 *  an AGENTS.md says (mostly in ONE record with its surroundings), a skill's text, a tool's, the settings' instructions. Left out:
 *  `user`, `unknown`, and any name not known here */
const PROGRAMS_PARTS = new Set(['harness', 'agents_md', 'skills', 'tool', 'developer_instructions']);
/** every word of a user record is the PROGRAM's (its surroundings, its «interrupted» note): it begins no turn and is no message to go back to */
function programsOwn(item) {
  const md = metaOf(item), of = md && md.content_item_metadata;
  return Array.isArray(of) && of.length > 0 && of.every((c) => c && c.provenance && PROGRAMS_PARTS.has(c.provenance.type));
}
/** the words Codex begins a goal's next turn with: nobody's message, in a user's or a developer's record, whoever it says wrote them */
const GOAL_WORDS = 'Continue working toward the active thread goal';
const saysGoalOn = (item) => (Array.isArray(item && item.content) ? item.content : []).map((b) => (b && b.text) || '').join('').includes(GOAL_WORDS);
/** can a turn have begun with this record: a message, or a goal's words. The FIRST such record of a turn is what it began with */
function opensTurn(item) {
  if (!item || (item.role !== 'user' && item.role !== 'developer')) return false;
  return item.role === 'user' ? !programsOwn(item) || saysGoalOn(item) : saysGoalOn(item);
}

const V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-/i;
/** did turn `a` begin after turn `b`? By the order their begins were read in (`placeOf`: a turn → its number, undefined = not read);
 *  else by the ids: a v7 id's first 48 bits are its time (measured at 0.177.3). Not known: no */
function beganAfter(a, b, placeOf) {
  const i = placeOf(a), j = placeOf(b);
  if (i !== undefined && j !== undefined) return i > j;
  return V7.test(a) && V7.test(b) && a.toLowerCase() > b.toLowerCase();
}
/** when a turn began, by its own v7 id (ms); NaN: the id does not say */
const beganAt = (turn) => (V7.test(turn) ? parseInt(turn.slice(0, 8) + turn.slice(9, 13), 16) : NaN);
/** WHICH TURNS A TAKE-BACK TOOK → a question of one turn. `before`: the turn our own ask named, it and every later one. Else `after`: the
 *  last turn that stands, as the program's own list says once somebody else took some back (null: none does). Either way none that began after
 *  it: `through` = the last turn begun by then, or `since` = the ones begun since and `at` = the moment. The files' clock and the wrapper's are two, so a turn begun
 *  right after a take-back may be read before it. A card that belongs to no turn ('') is in none that went */
function takenBack({ before = '', after, through = '', since = [], at = 0 }, placeOf) {
  const later = new Set(Array.isArray(since) ? since : []), stands = (turn) => !turn || later.has(turn) || (at > 0 && beganAt(turn) >= at) || (!!through && beganAfter(turn, through, placeOf));
  if (before) return (turn) => !stands(turn) && (turn === before || beganAfter(turn, before, placeOf));
  return (turn) => !stands(turn) && (after === null || (typeof after === 'string' && beganAfter(turn, after, placeOf)));
}

module.exports = { turnOfItem, programsOwn, opensTurn, beganAfter, takenBack };
