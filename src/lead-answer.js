'use strict';
// WHOSE ANSWER IS IT (row B-5418). PURE, CJS. A program hands an answered question to its model as the user's («User has answered your questions»), and the talk of the team reads the answer from there, also long after, from the file alone. So an answer that a lead gave says at its head that it is the lead's:
// this is the one place that writes that head and the one that reads it (src/team-approval-words.js, src/talk-said.js, src/lib/chat-renderers.js).
const HEAD = 'Answered by your lead «', REST = '», not by the user, who has not seen this question: ';
/** `name`: already without the signs of the head · `text`: as the member may read it */
const asLead = (name, text) => `${HEAD}${name}${REST}${text}`;
/** → { name, text } | null: it is the person's */
function byLead(answer) { const s = typeof answer === 'string' ? answer : '', i = s.startsWith(HEAD) ? s.indexOf(REST) : -1; return i < 0 ? null : { name: s.slice(HEAD.length, i), text: s.slice(i + REST.length) }; }

// ── WHY A MEMBER'S REQUEST CAME TO THE PERSON, in their words (the reasons: src/team-approval.js WHYS); of those that say nothing new to them there is none. The page's card and the item in For you say it in one way
const i18nKey = (s) => s;
const WHY = Object.freeze([
  [['guarded_file', 'changes_files', 'not_listed', 'of_vibespace', 'many_questions'], i18nKey('A step of this kind is yours alone to decide.')], [['asked_always', 'ruled'], i18nKey('A rule or a check asks about this step every time, so it comes to you.')],
  [['member_plans'], i18nKey('It is in a plan, so it comes to you.')], [['held'], i18nKey('You put it on hold, so it comes to you.')], [['hidden', 'secret', 'too_long'], i18nKey('Its lead would not see all of this, so it comes to you.')], [['person_said_no'], i18nKey('You refused it something before, so this comes to you.')],
  [['lead_stopped', 'lead_at_limit', 'lead_in_terminal', 'not_told'], i18nKey('Its lead “{name}” cannot answer now, so it comes to you.')], [['lead_plans', 'lead_lacks_tool', 'lead_asks_too'], i18nKey('Its lead “{name}” would have to ask you for this too, so it comes to you.')],
  [['passed'], i18nKey('Its lead “{name}” leaves this to you.')], [['lead_ended', 'not_answered'], i18nKey('Its lead “{name}” did not answer, so it comes to you.')],
]);
/** `lies`: { with, why, name: its lead's } → { key, params } | null */
function whyOf(lies) { const row = lies && lies.with === 'person' ? WHY.find(([l]) => l.includes(lies.why)) : null; return row && (lies.name || !row[1].includes('{name}')) ? { key: row[1], params: row[1].includes('{name}') ? { name: lies.name } : {} } : null; }

module.exports = { asLead, byLead, whyOf };
