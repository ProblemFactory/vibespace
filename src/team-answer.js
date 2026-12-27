'use strict';
/**
 * ONE OF A TEAM ASKED THE PERSON FOR A RIGHT: WHOM THE ANSWER GIVES IT TO (row B-5418; the owner's page on teams, section 6, lane bl-design). PURE: the pages draw their buttons by it, the hub's doors write by it.
 *
 *   THE LEAD ASKS FOR ITS TEAM. «Allow» gives the right to the lead's place ({ kind: 'post', team }): whoever leads the team has it, may let its members use it, and nobody is asked again. «Only the lead» gives it to the
 *     same place, and there it stays (`keeps`).
 *   A MEMBER ASKS FOR ITSELF. «Allow» gives it by the member's name, and the member may share it like all that it has; «Only this one» is that without the sharing.
 *   ONLY AN ANSWER THAT LASTS HAS THE THIRD BUTTON (LASTING): it is one entry of the grants, and that is what a team shares. Once, for one hour, for eight hours: that is one conversation's, for that time, and nobody hands it on.
 *   THE PAGE SAYS WHICH PLACE IT DREW (`wordOf`), and nothing is given where the one who asked stands somewhere else by then (`place_moved`): what a person allows is what the card said. A page that says none (a card
 *     drawn by an older one, a door outside For you) is answered by the place of now: it is one ask, and it is answered in one way.
 */
/** `i18nKey` = the extractor's marker for a declared human-visible string */
const i18nKey = (s) => s;

/** the asks whose answer may last: which answer that is, and whether this card has it at all */
const LASTING = Object.freeze({
  'channel-access-request': { answer: 'approve', words: { key: i18nKey('Allow') } },
  'vault-grant-ask': { answer: 'standing', has: (a) => a.standing === true || a.standing === 'true' },
  'vault-run-ask': { answer: 'always', has: (a) => a.always !== false && !a.late, words: (a) => (a.command ? null : { key: i18nKey('Always (these hosts)') }) },
  'automation-ask': { answer: 'always', words: { key: i18nKey('Always') } },
  'browser-grant': { answer: 'grant', words: (a) => ({ key: i18nKey('Allow {label}'), params: { label: String(a.label || a.profileId || '') } }) },
  'secret-request': { answer: 'store', has: (a) => a.kind === 'login' && !a.update },
});
const rowOf = (item) => { const a = item && item.action; return a && !item.clearedAt && Object.hasOwn(LASTING, a.type) && (!LASTING[a.type].has || LASTING[a.type].has(a)) ? LASTING[a.type] : null; };
/** whose ask an item is: the conversation it is about, else the one it is filed under */
const askerOf = (item) => (item && (item.about || item.sessionKey)) || null;
/** the answer of an item that lasts, or null: it has none */
const lastingOf = (item) => (rowOf(item) || {}).answer || null;

/** a place as the page says it back: the team, and whether it is its lead */
const wordOf = (place) => (place && place.team ? `${place.team}:${place.lead ? 'lead' : 'member'}` : null);
/** where the one who asks stands, as the hub put it on the item (`team`), where an answer of this item lasts; null: in no team, or nothing here lasts */
const placeOf = (item) => { const p = item && item.team; return p && typeof p === 'object' && p.team && rowOf(item) ? { team: String(p.team), title: String(p.title || ''), lead: p.lead === true } : null; };

/** WHAT THE CARD SAYS FOR IT → null, or { place, line, allow: the lasting answer's own word where it names somebody else today, alone: the third button's, hint: what that one leaves out }, each { key, params } */
function wordsOf(item) {
  const place = placeOf(item), row = rowOf(item); if (!place) return null;
  const several = row.answer === 'always', words = typeof row.words === 'function' ? row.words(item.action) : row.words;
  return { place, allow: words || null,
    line: { key: place.lead ? i18nKey('Once you allow it, the lead can give it to its members and does not ask you again.') : i18nKey('Once you allow it, it can let the others of its team use it too.') },
    alone: { key: place.lead ? (several ? i18nKey('Always, only the lead') : i18nKey('Only the lead')) : several ? i18nKey('Always, only this one') : i18nKey('Only this one') },
    hint: { key: place.lead ? i18nKey('Whoever leads the team may use it, and cannot give it to a member.') : i18nKey('This member may use it, and cannot let the others of its team use it.') } };
}
/**
 * LINES THAT A CARD BRINGS, WHICH SAY «THIS CONVERSATION» OF THE ONE WHO GETS THE RIGHT → what they say where a team's member asks. The hub files a card before anybody knows who leads the team when it is answered, so the page puts them right as it
 * draws them. Each key stands word for word in the file that files it (scripts/test-team-answer.mjs reads both); a line that is not here says nothing of who gets it.
 */
const LINES = Object.freeze({
  'Approve (this session, this conversation) lets {agent} see this ONE conversation — nothing else; the group defaults are untouched. Deny tells the agent no. Both presses are on this item; its line opens the conversation.':
    i18nKey('Allow opens this ONE conversation and nothing else; the group defaults are untouched. Deny tells the agent no. This item’s line opens the conversation.'),
  'Allow once lets this call go ahead. Always grants the key to this conversation (the Vault window lists it; take it back there). Deny refuses it and asks no more for 10 minutes. No answer in 60 s: refused. The key\'s value is never shown to the conversation.':
    i18nKey('Allow once lets this call go ahead. Always grants the key until you take it back (the Vault window lists it). Deny refuses it and asks no more for 10 minutes. No answer in 60 s: refused. The key\'s value is never shown to the conversation.'),
  'Always grants it to this conversation only — to let every conversation here use it without asking, grant the key to All agents on its row in the Vault window.':
    i18nKey('To let every conversation here use it without asking, grant the key to All agents on its row in the Vault window.'),
  '«Always» (with the second password) also turns on «Usable by agent runs» for this entry — it opens it for THIS conversation; any grants you paused stay paused.':
    i18nKey('«Always» (with the second password) also turns on «Usable by agent runs» for this entry; any grants you paused stay paused.'),
  'Allow also turns on «Usable by agent runs» for this entry — it opens it for THIS conversation; any grants you paused stay paused.':
    i18nKey('Allow also turns on «Usable by agent runs» for this entry; any grants you paused stay paused.'),
  'This conversation holds {scope} until {when} — this replaces that grant: {scope} is then held {end}.': i18nKey('There is a grant of {scope} until {when} — this replaces it: {scope} is then held {end}.'),
  'This conversation holds {scope} with no end — this replaces that grant: {scope} is then held {end}.': i18nKey('There is a grant of {scope} with no end — this replaces it: {scope} is then held {end}.'),
  'This conversation\'s grant for {scope} ended {when} — it stays ended; this grants {scope} anew, {end}.': i18nKey('The grant of {scope} ended {when} — it stays ended; this grants {scope} anew, {end}.'),
});
/** the page's `t` for one item: those lines as a team's card says them; every other line, and every item that is no team's, as it was */
const tFor = (item, t) => (placeOf(item) ? (key, params) => t(Object.hasOwn(LINES, key) ? LINES[key] : key, params) : t);
/** what a press says beside `answer`: where that is the one that lasts, the place that its card drew, and whether it was the third button */
const saidWith = (item, answer, alone = false) => { const place = answer === lastingOf(item) ? placeOf(item) : null; return place ? { place: wordOf(place), ...(alone ? { alone: true } : {}) } : {}; };
/** …and, once it is given, who has it → { key, params } | null: nobody of a team asked, or the answer is not one that lasts */
function doneOf(item, answer, alone = false) {
  const place = answer === lastingOf(item) ? placeOf(item) : null; if (!place) return null;
  const key = place.lead ? (alone ? i18nKey('Allowed for whoever leads “{team}”, and for nobody else of that team') : i18nKey('Allowed for whoever leads “{team}”, who can give it to its members'))
    : alone ? i18nKey('Allowed for this member of “{team}”, and for nobody else of that team') : i18nKey('Allowed for this member of “{team}”, which can let the others use it');
  return { key, params: { team: place.title || place.team } };
}

const WHY = Object.freeze({
  place_moved: 'who leads its team, or whether it is in one, changed after this card was drawn: nothing was given, look at it again',
  place_unread: 'the Task Groups cannot be read right now, so nobody can say who leads its team: nothing was given, answer again in a moment',
});
/** …and what the page says of it */
const SAYS = Object.freeze({
  place_moved: i18nKey('Nothing was given: who leads that team, or who is in it, has changed. The card says how it is now, so answer again.'),
  place_unread: i18nKey('Nothing was given: VibeSpace cannot read right now who leads that team. Answer again in a moment.'),
});
const no = (code) => ({ ok: false, code, error: WHY[code] });
/**
 * WHOM AN ANSWER GIVES THE RIGHT TO → { ok: true, to: the entry's «who», for: the conversation that asked } | { ok: false, code, error }. An exception that leaves the asker out is lifted by the same press, so `for` names it also where its place gets the right.
 * @param {object} o
 * @param {string} o.key         the conversation that asked
 * @param {string|null} [o.name]
 * @param {{ team: string, lead: boolean }|null|undefined} o.now   where it stands now: null, in no team; undefined, nobody can say
 * @param {string} [o.place]     what the page drew (`wordOf`)
 * @param {boolean} [o.alone]    the third button
 */
function given({ key, name = null, now, place, alone = false }) {
  if (place !== undefined && place !== null) { if (now === undefined) return no('place_unread'); if (wordOf(now) !== place) return no('place_moved'); }
  const who = now && now.lead ? { kind: 'post', team: now.team } : { kind: 'conversation', key: String(key), ...(name ? { name: String(name) } : {}) };
  return { ok: true, to: { ...who, ...(now && alone ? { keeps: true } : {}) }, for: String(key) };
}
/** …of a page's body: only what it may say of it */
const saidIn = (body) => { const b = body && typeof body === 'object' ? body : {}; return { ...(typeof b.place === 'string' && b.place.length <= 200 ? { place: b.place } : {}), alone: b.alone === true }; };

module.exports = { LASTING, askerOf, lastingOf, wordOf, placeOf, wordsOf, LINES, tFor, saidWith, doneOf, given, saidIn, WHY, SAYS };
