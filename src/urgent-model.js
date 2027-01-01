'use strict';
// WHAT ITS SENDER CALLS URGENT (row B-8c64, the owner 2026-12-29; 主开发 r19430, r19431, r19432): the words. PURE (src/server/urgent-watch.js keeps and files; the gate is
// src/spend-authorizer.js, the road src/server/conversation-deliver.js goesUrgent).
//
// Whoever sends may say it: a job's announce, a schedule that was set so, an agent's message. It is right where something is lost if it is heard an hour later. The limits for turns
// nobody typed neither refuse nor count it. What holds it still: an account that cannot answer, the spend control, paid overage nobody allowed, nobody to say who pays, a limit of 0.
// Then a person sees it at once; else after a minute in which it did not go in.
const i18nKey = (s) => s;   // the marker the i18n check reads

/** more than so many in an hour from one conversation and its jobs: ONE item, with one press. A count to be seen, never one that holds */
const MANY_AN_HOUR = 30;
/** …and how long one may take to go in before a person is told that it did not */
const UNHEARD_MS = 60 * 1000;

/** why it did not go in, by the ladder's own code */
const WHY_WORDS = Object.freeze({
  'not-running': i18nKey('That conversation is not running.'),
  'in-terminal': i18nKey('An open terminal may be running that conversation, and nothing is sent into it: it waits until that terminal ends.'),
  'no-inbox': i18nKey('That conversation takes no message right now: it hears this with its next turn.'),
  'identity-cannot-serve': i18nKey('The account it runs on cannot answer a request right now: sign it in again from the Usage window.'),
  'spend-control-reached': i18nKey('The account it runs on has reached its spend control, so its requests are refused.'),
  'overage-in-use': i18nKey('The account it runs on is billing paid overage, and automatic turns are not allowed while real money is spent.'),
  'pool-waits': i18nKey('Its pool waits by its own setting rather than bill.'),
  'no-member': i18nKey('That conversation has no account.'),
  payer: i18nKey('VibeSpace cannot tell right now which account would pay.'),
  reading: i18nKey('Whether its account is billing paid overage cannot be told right now.'),
  settings: i18nKey('The settings could not be read, so the spending limits are not known.'),
  zero: i18nKey('The limit for turns nobody typed is set to 0, and nothing goes past that.'),
  unset: i18nKey('No limit is set for turns nobody typed: its row in the settings holds no number, and nothing goes until it does.'),
  full: i18nKey('The limit for turns nobody typed is used up: it waits for its place there.'),
  'on-hold': i18nKey('It is on hold in its team: nothing starts there by itself. It goes in when the hold ends, or as you write to it.'),   // piece 3 of spending
  'hold-unread': i18nKey('Who is on hold in a team cannot be read right now, so nothing starts by itself. It goes in as soon as that can be read, or as you write to it.'),
  'team-busy': i18nKey('As many of its team are at work as may be at the same time: it begins in its turn, as one of them is done, or as you write to it.'),
  'team-day': i18nKey('Its team has used what it may use a day: it begins with the next day, or as you write to it.'),
  'team-pay': i18nKey('It runs on an account billed by use, and may not begin there by itself now. The page of its team says why. It begins once that is over, or as you write to it.'),
  slow: i18nKey('Its program has not taken it yet; VibeSpace goes on trying.'),
  'behind-turn': i18nKey('Its program could only put it behind the turn that runs there: it is read when that turn ends.'),
  'machine-away': i18nKey('The machine it runs on cannot be reached right now: it goes in when that machine is back.'),
  dropped: i18nKey('Too much was waiting for that conversation, and this fell off the list unread. Nothing sends it again.'),
});
const whyKey = (why) => (['hour-cap', 'day-cap', 'instance-cap'].includes(why) ? 'full' : ['payer-unknown', 'picture-old', 'identity-unknown'].includes(why) ? 'payer' : why === 'not-reachable' ? 'no-inbox' : why === 'reading-unread' ? 'reading' : why === 'settings-unread' ? 'settings'
  : Object.hasOwn(WHY_WORDS, why || '') ? why : 'slow');
/** …known at once, that it cannot go in: a person sees it now. Any other wait has its minute (the turn before it on its account, a reading of who pays) */
const AT_ONCE = Object.freeze(['not-running', 'in-terminal', 'machine-away', 'dropped', 'no-inbox', 'not-reachable', 'identity-cannot-serve', 'spend-control-reached', 'overage-in-use', 'pool-waits', 'no-member', 'payer-unknown', 'identity-unknown', 'reading-unread', 'settings-unread', 'hour-cap', 'day-cap', 'instance-cap', 'zero', 'unset', 'on-hold', 'hold-unread', 'team-busy', 'team-day']);
const atOnce = (why) => AT_ONCE.includes(String(why || ''));

/** one line in English, as an item keeps it beside its key (a page draws the key in its own language and in its reader's zone) */
const english = (l) => l.key.replace(/\{(\w+)\}/g, (m, k) => { const v = l.params && l.params[k]; return v == null ? m : typeof v === 'object' ? new Date(v.at).toISOString().replace(/\.\d{3}Z$/, 'Z') : String(v); });

/** THE ITEM of one that was not heard. `it` = { name: who said it, job: is it a job, to: the conversation, words | null, since, n, why } → { text, detail } as { key, params } */
function unheardWords(it) {
  const p = { name: it.name || '?', conversation: it.to || '?' };
  return { text: { key: it.job ? i18nKey('Not heard yet: the job «{name}» has something urgent for «{conversation}»') : i18nKey('Not heard yet: «{name}» sent something urgent to «{conversation}»'), params: p },
    detail: [...(it.words ? [{ key: i18nKey('It says: {words}'), params: { words: it.words } }] : []), { key: WHY_WORDS[whyKey(it.why)] },
      { key: it.n > 1 ? i18nKey('{n} of them wait since {time}.') : i18nKey('It waits since {time}.'), params: { ...(it.n > 1 ? { n: it.n } : {}), time: { at: it.since } } }, ...(whyKey(it.why) === 'dropped' ? [] : [{ key: i18nKey('This closes by itself once it was heard.') }])] };
}
/** THE ITEM past thirty in an hour. `it` = { conversation, n, most: what it came from most | null, job } */
function manyWords(it) {
  return { text: { key: i18nKey('«{conversation}» and its jobs said «urgent» {n} times in an hour'), params: { conversation: it.conversation || '?', n: it.n } },
    detail: [...(it.most ? [{ key: it.job ? i18nKey('Most of it came from the job «{name}».') : i18nKey('Most of it went to «{name}».'), params: { name: it.most } }] : []), { key: i18nKey('Urgent notices start a turn at once and are not counted in the limits for turns nobody typed. If this is a mistake that runs on by itself, take the word away here: what they send goes on as ordinary notices.') }] };
}

/** WHAT THE SENDER OF AN ANNOUNCE IS TOLD, one line (an agent reads it, English). `r` = the ladder's answer for the job's own conversation | null: none in time */
function announceSaid(r, { urgent = false, off = null } = {}, now = Date.now()) {
  const G = require('./channel-groups.js');
  const first = off ? `announced, but not as urgent: the user took that word away ${off === 'all' ? 'from every notice (vibespace://settings/spend.urgentPasses)' : 'from this conversation and its jobs'} — ` : 'announced — ';
  if (r && r.off) return 'announced — nobody was told: the notices of this job are switched off (vibespace-job notify <id> on)';
  const plain = off ? `${first}it goes as an ordinary one` : null;   // whoever said the word hears that it was taken away, whatever became of the notice
  if (!r) return urgent && !off ? 'announced — whether it was heard is not known yet. If it is not heard within a minute, the user sees it' : plain;   // (no answer in time)
  if (r.ok && r.queued && urgent && !off) return `${first}NOT heard yet: its program could only put it behind the turn that runs there, and it is read when that turn ends. If that takes more than a minute, the user sees it`;
  if (r.ok) return `${first}${urgent && !off ? 'it went in at once' : 'its conversation has it'}`;
  // (the one sentence about who sees it holds only where it is shown at once: atOnce; any other wait has its minute)
  if (urgent && !off) return `${first}NOT heard yet: ${r.why && ['hour-cap', 'day-cap', 'instance-cap'].includes(r.why) ? G.capReason(r.why, null, now) : r.reason || 'it could not go in'}. ${r.seen === true ? 'The user sees it now, on every open page and in For you' : r.seen === false && atOnce(r.unheard || (r.notRunning ? 'not-running' : r.why)) ? 'It could not be shown to the user yet; that is tried again' : `${r.fell ? 'It waits for that conversation\'s next turn' : 'It is tried again by itself'}; if it is not heard within a minute, the user sees it`}`;
  if (r.why && ['hour-cap', 'day-cap', 'instance-cap'].includes(r.why)) return `${first}not heard yet: ${G.capReason(r.why, r.packet || null, now)}`;
  if (['on-hold', 'hold-unread', 'team-busy', 'team-day', 'team-pay'].includes(r.why)) return `${first}not heard yet: ${G.liftReason(r.why, r.retryAfter ? { at: r.retryAfter } : null, now)}`;
  return plain;
}
module.exports = { english, MANY_AN_HOUR, UNHEARD_MS, WHY_WORDS, whyKey, atOnce, unheardWords, manyWords, announceSaid };
