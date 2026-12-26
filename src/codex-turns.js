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
/** …and the parts it leaves in a person's place, by the kind it names them with. ITS OWN CONTEXT («harness») IS NOT ENOUGH FOR A CARD, nor is a
 *  tool's: the first stands also on a person's own shell command (`shell.user_command`), on spoken words handed over and in place of a picture
 *  it could not read. A part of either whose kind is not named here stays the person's */
const NOTE_KINDS = new Map([['generic.turn_aborted', 'stopped'], ['environments.environment_context', 'context'], ['agents_md.instructions', 'context'], ['multi_agent.subagent_notification', 'context'], ['plugins.recommendations', 'context']]);
/** kinds that hold, or stand in place of, what a person said or showed, whatever source is named beside them (the program itself reads
 *  `user.` and the media it could not take so: contextual_user_message.rs, 0.177.3) */
const PERSONS_KIND = /^(?:user\.|shell\.user_command$|images\.|audio\.|realtime_conversation\.)/, LOST_MEDIA = /^(?:images|audio)\./;
/** a record that names neither (an older program's): the WHOLE text in the form the program writes. A stop: its closed sentences (0.100 says
 *  «were terminated», later ones «may still be running»). The surroundings: every line one indented element or one tag of it, plain lines in
 *  <subagents> alone. An AGENTS.md: its head, a folder's whole path in it, and its closing words once, at the end; between them the file's own text */
const NOTE_SHAPES = [
  [/^<turn_aborted>\n(?:The user interrupted the previous turn|The previous turn was interrupted) on purpose\. Any running unified exec processes (?:were terminated|may still be running in the background)\. If any tools\/commands were aborted, they may have partially executed(?:; verify current state before retrying)?\.\n<\/turn_aborted>$/, 'stopped'],
  [/^<environment_context>(?:\n {2,6}(?!<subagents>)(?:<([a-z_]+)(?: [a-z_]+="[^"\n]*")*>[^\n]*<\/\1>|<\/?[a-z_]+(?: [a-z_]+="[^"\n]*")*(?: ?\/)?>)|\n {2}<subagents>(?:\n {4}[^\n]*)*\n {2}<\/subagents>)+\n<\/environment_context>$/, 'context'],
  [/^# AGENTS\.md instructions(?: for (?:\/|[A-Za-z]:\\|\\\\)[^\n]*)?\n\n<INSTRUCTIONS>\n/, 'context', '\n</INSTRUCTIONS>'],
];
function noteByShape(text) {
  const s = typeof text === 'string' ? text.trim() : '';
  for (const [form, note, end] of NOTE_SHAPES) if (form.test(s) && (!end || s.indexOf(end) === s.length - end.length)) return note;
  return null;
}
/** the sources that say it alone, whatever the kind: a file's text (AGENTS.md, a skill, the settings) or a hook's; no person's words go there */
const saysIt = (from) => ['agents_md', 'skills', 'developer_instructions'].includes(from.type) || (from.type === 'harness' && from.hook === true);
function noteOfPart(part, kind, from) {
  const by = from && typeof from.type === 'string' && !['unknown', 'user_configured'].includes(from.type) ? from.type : '';   // `user_configured`: an older name the program reads as «unknown» itself
  if (by && !PROGRAMS_PARTS.has(by)) return null;                                           // a person's, or a name not known here
  const named = typeof kind === 'string' && kind !== 'unknown' ? kind : '';
  if (PERSONS_KIND.test(named)) return null;
  return NOTE_KINDS.get(named) || (by ? (saysIt(from) ? 'context' : null) : named ? null : noteByShape(part && part.text));
}
/** what VibeSpace writes on a record it sent itself: one of its marks, whatever it holds (src/codex-session-store.js `userRecordIsOurs`) */
const sentByUs = (item) => Object.keys(item).some((k) => /^(?:webui|client_?msg)/i.test(k) && item[k] !== undefined);
/** A NOTE THE PROGRAM LEFT IN A PERSON'S PLACE (row B-2057): 'stopped' (a turn was ended) | 'context' (what it told the model of this machine,
 *  the project, a skill) | null: a person's words, one VibeSpace sent, or nothing says whose. EVERY part of the record has to be such a note */
function programsNote(item) {
  const parts = item && item.role === 'user' && Array.isArray(item.content) && !sentByUs(item) ? item.content : [], md = metaOf(item) || {};
  const kinds = md.content_item_kinds, from = md.content_item_metadata, whole = (list) => !Array.isArray(list) || list.length === parts.length;
  if (!parts.length || !whole(kinds) || !whole(from)) return null;
  const notes = parts.map((p, i) => noteOfPart(p, Array.isArray(kinds) ? kinds[i] : '', Array.isArray(from) && from[i] ? from[i].provenance : null));
  return notes.every(Boolean) ? (notes.includes('stopped') ? 'stopped' : 'context') : null;
}
/** every word of a user record is the PROGRAM's (its surroundings, its «interrupted» note): it begins no turn and is no message to go back to.
 *  A picture of the person's that the program could not take bears the program's source: that message is the person's */
function programsOwn(item) {
  const md = metaOf(item), of = md && md.content_item_metadata, kinds = md && md.content_item_kinds;
  return (Array.isArray(of) && of.length > 0 && of.every((c, i) => c && c.provenance && PROGRAMS_PARTS.has(c.provenance.type) && !(Array.isArray(kinds) && LOST_MEDIA.test(kinds[i])))) || !!programsNote(item);
}
/** the words Codex begins a goal's next turn with: nobody's message, in a user's or a developer's record, whoever it says wrote them */
const GOAL_WORDS = 'Continue working toward the active thread goal';
const saysGoalOn = (item) => (Array.isArray(item && item.content) ? item.content : []).map((b) => (b && b.text) || '').join('').includes(GOAL_WORDS);
/** can a turn have begun with this record: a message, or a goal's words. The FIRST such record of a turn is what it began with */
function opensTurn(item) {
  if (!item || (item.role !== 'user' && item.role !== 'developer')) return false;
  return item.role === 'user' ? !programsOwn(item) || saysGoalOn(item) : saysGoalOn(item);
}

/** WHAT THE AGENT SAID IN A RECORD (r17797). Two writers tell one message: the program, in its own file, and the wrapper, in the stream it keeps.
 *  Their records never had the same fields, and the program's gains some with a version (`status` beside the message, `annotations` and
 *  `logprobs` in each block of it). So a message is known by what a reader gets of it, NAMED here, and nothing a record holds beside that makes
 *  a stranger of it. → { kind, text, phase }, or null: no message or thought of the agent's, or one without a word */
function saidOf(item) {
  const kind = item && item.type === 'reasoning' ? 'reasoning' : item && item.type === 'message' && item.role === 'assistant' ? 'message' : '';
  if (!kind) return null;
  const words = (parts, only) => (Array.isArray(parts) ? parts : []).map((p) => (p && (!only || p.type === only) && typeof p.text === 'string' ? p.text : '')).join('');
  const text = kind === 'message' ? words(item.content, 'output_text') : words(item.summary) || words(item.content);
  return text ? { kind, text, phase: kind === 'message' && typeof item.phase === 'string' ? item.phase : '' } : null;
}
/** the program marks a message of the agent's as not written to its end (row B-1970): `status`, in its own file alone. Seen so far: `completed`; the service's API names `in_progress` and `incomplete` beside it.
 *  `webui_cut_off`: the merge's word for it on the stream's copy, which stands for both (a mark of our own is not in the card's id) */
const cutOff = (item) => !!item && item.type === 'message' && item.role === 'assistant' && (item.status === 'incomplete' || item.webui_cut_off === true);
/** «compacted», said by a wrapper of before row B-18d9 as the program took the command: too early, and its item says it again when it is so */
const saidTooEarly = (event) => !!event && event.type === 'context_compacted' && event.source === 'rpc';
/** the lines both write of one thing that happened, which no id of theirs joins: a turn stopped, a compaction, a review begun and ended */
const TOLD_TWICE = new Set(['turn_aborted', 'context_compacted', 'entered_review_mode', 'exited_review_mode']);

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

module.exports = { turnOfItem, saidOf, cutOff, saidTooEarly, TOLD_TWICE, programsNote, programsOwn, opensTurn, beganAfter, takenBack };
