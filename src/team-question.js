'use strict';
// WHOM DOES A MEMBER'S QUESTION GO TO (row B-5418, the person's word of 2026-12-31: whoever leads says which member may put a question before them). PURE.
//
// Without the right `ask` (src/team-record.js ACTS) a question of a member goes to whoever leads its team, who answers it or passes it on. It stays the one record it always was (src/user-todos.js), and `lies` on it says with whom:
//   { team, with: 'lead' | 'person', lead: who led as it was put, since, told?: { at, urgent, mark }: the lead has it, and in which words, first?: when a lead first had it, whoever leads by now, why?: how it came to the person, passed?: { by, name, at, note } }
//   IT GOES ONE WAY: from the lead to the person, never back. A card that came and went as a lead stops and starts would be answered by nobody.
//   WHERE NOBODY CAN HEAR IT, IT IS THE PERSON'S: nobody leads, the lead does not run or stands at its limit, or it is urgent and the lead is in a terminal, where nothing starts a turn. In doubt too: a question is never kept from the person by something that is not known.
//   ONLY WHAT WORDS CAN ANSWER GOES TO A LEAD. An ask that carries an act (a grant, a change of a setting) is a button of the person's own, and so is every card of the program, the vault, a browser, a machine: those never come here.
const RIGHTS = require('./team-rights.js');
const { barred } = require('./team-approval-words.js');   // PURE: somebody else's words behind a bar, each line of them
const { clip } = require('./inbox-reply-text.js');   // PURE: the one cut mark
const ANSWER_MAX = 4000, NOTE_MAX = 1000;

/** why a question of a member lies with the person */
const WHYS = Object.freeze(['passed', 'nobody_leads', 'lead_stopped', 'lead_at_limit', 'lead_in_terminal', 'lead_rests', 'not_answered', 'not_told', 'left_team']);
/** so long may a lead rest with a question before it: past that the person has it too. No turn is started for it */
const REST_MS = 30 * 60 * 1000;
/** …and so long may a question lie with a lead at all, also with one that works on and on without a word to it. It counts from when a lead first had it, and another lead or other words begin it no more: a question that moved from hand to hand would else wait for good */
const ANSWER_MS = 2 * 60 * 60 * 1000;
const askedSince = (lies) => lies.first || (lies.told && lies.told.at) || lies.since;
const URGENT = Object.freeze(['high', 'urgent']);
const isUrgent = (urgency) => URGENT.includes(urgency);

const text = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
/** `lies` as it is kept, or null: a field that cannot be read keeps no question from the person */
function normalizeLies(x) {
  if (!x || typeof x !== 'object' || Array.isArray(x) || !text(x.team, 200) || !['lead', 'person'].includes(x.with)) return null;
  const p = x.passed && typeof x.passed === 'object' && text(x.passed.by, 200) ? { by: text(x.passed.by, 200), name: text(x.passed.name, 200), at: Number(x.passed.at) || 0, note: typeof x.passed.note === 'string' && x.passed.note.trim() ? clip(x.passed.note.trim(), NOTE_MAX) : null } : null;
  if (x.with === 'lead' && !text(x.lead, 200)) return null;
  const t = x.with === 'lead' && x.told && typeof x.told === 'object' && Number(x.told.at) > 0 ? { at: Number(x.told.at), urgent: x.told.urgent === true, mark: text(x.told.mark, 40) } : null;
  return { team: text(x.team, 200), with: x.with, lead: text(x.lead, 200), since: Number(x.since) || 0, ...(x.with === 'person' ? { why: WHYS.includes(x.why) ? x.why : 'not_told' } : {}), ...(t ? { told: t } : {}), ...(x.with === 'lead' && Number(x.first) > 0 ? { first: Number(x.first) } : {}), ...(p ? { passed: p } : {}) };
}
/** the answer of whoever leads as it is kept on the question. The member has it whole, as a message; a longer one is cut here, and says so */
const answerOf = ({ by, name = null, text: words, at }) => ({ by: String(by).slice(0, 200), name: text(name, 200), text: clip(String(words), ANSWER_MAX), at });
/** HOW A QUESTION ENDED THAT WENT WITH ITS MEMBER: whoever leads, or the person, put that one away, and nobody answered it. `resolvedBy` says this word, and the record who it was (`by`: a conversation, or BY_USER) and with whom; the hour is the item's own */
const WITH_MEMBER = 'with-member', BY_USER = 'user';
const closedWith = ({ by, name = null, member = null }) => ({ by: String(by).slice(0, 200), name: text(name, 200), member: text(member, 200) });
/** was it asked in words, so that words can answer it? An ask that carries an act is a card, and so is whatever else a program files: those are the person's alone */
const inWords = (item) => !!item && item.kind !== 'notice' && !item.action && !item.jobId && (item.via === 'ask' || !!item.lies);
/** does this item lie with a lead: then it is no item of the person's */
const withLead = (item) => !!item && !!item.lies && item.lies.with === 'lead';

/** can whoever leads hear a question now → null: yes | why not. `lead`: { runs, limited, terminal }, as the hub knows it */
function cannotHear(lead, urgent) {
  if (!lead || lead.runs !== true) return 'lead_stopped';
  if (lead.limited) return 'lead_at_limit';
  return urgent && lead.terminal ? 'lead_in_terminal' : null;
}
/**
 * THE VERDICT AS A QUESTION IS PUT. `team`, `here`: the record and the list of the team it is of, or null: of none; `asker`: its key; `lead`: what is known of whoever leads
 * → null: it is the person's, as ever | { with: 'lead', lead } | { with: 'person', lead, why } | { right: true, lead }: it is the person's by the right of the one who asks, and whoever leads hears of it
 */
function goesTo({ team = null, here = [], asker, urgency = null, lead = null, act = false } = {}) {
  if (!team || act) return null;
  const s = RIGHTS.standing(team, here), me = s.at(asker); if (!me || me === s.lead) return null;
  if (s.has(me, 'ask')) return { right: true, lead: s.lead };
  if (!s.lead) return { with: 'person', lead: null, why: 'nobody_leads' };
  const why = cannotHear(lead, isUrgent(urgency)); return why ? { with: 'person', lead: s.lead, why } : { with: 'lead', lead: s.lead };
}
/**
 * …AND AS IT WAITS: must the person have it now → null: it stays with the lead | { why } | { lead }: another one leads by now and is told of it.
 * `rests`: since when whoever leads has had no turn, or null: it works now
 */
function movesOn({ lies, team = null, away = false, here = [], asker, urgency = null, lead = null, rests = null, now = 0 } = {}) {
  if (!lies || lies.with !== 'lead') return null;
  const s = team && !away ? RIGHTS.standing(team, here) : null, me = s && s.at(asker); if (!me) return { why: 'left_team' };
  if (!s.lead || s.lead === me) return { why: 'nobody_leads' };
  const why = cannotHear(lead, isUrgent(urgency)); if (why) return { why };
  if (now - askedSince(lies) >= ANSWER_MS) return { why: 'not_answered' };
  if (s.at(lies.lead) !== s.lead) return { lead: s.lead };
  return rests !== null && now - Math.max(rests, lies.since) >= REST_MS ? { why: 'lead_rests' } : null;
}

const INDENT = (t) => String(t).split('\n').map((l) => `  ${l}`).join('\n');
/** what whoever leads reads, in lines (src/channel-groups.js `set`, where it is short enough to be handed whole). The words of the member stand behind a bar, as in a request for a permission, so none of them looks like a line of VibeSpace's */
function toLead(item) {
  const files = (item.artifacts || []).map((a) => a.path || a.url || a.page).filter(Boolean), notice = item.kind === 'notice', put = notice ? INDENT : barred;
  return [notice ? `For your information (${item.id}), from this member. It would have gone to the user; no answer is due:` : `A QUESTION FOR YOU (${item.id}). This member asked the user, and its questions come to you:`, put(item.text), ...(item.detail ? [...(notice ? [] : ['  More about it:']), put(item.detail)] : []),
    ...(item.options && item.options.length ? ['  It offers:', ...item.options.map((o) => put(`- ${o}`))] : []), ...(files.length ? ['  Files it names:', ...files.map((f) => put(f))] : []),
    ...(notice ? [] : ['Answer with one of these:', `  vibespace-team answer ${item.id} "..."`, `  vibespace-team pass ${item.id}`, '      only the user can say: it is put before them. A line of yours for them may follow, in quotes', 'Only these commands are an answer; a message to the member, or in this group, leaves the question open. Without one it goes to the user, after two hours at the latest.'])].join('\n');
}
/** WHAT STILL WAITS FOR WHOEVER LEADS, at the head of a turn that begins anyway: who asks, since when, and the first words. `items`: { id, name, text, at, urgent }, belted by whoever calls. Nothing waits: '' */
const LIST_MAX = 5, LIST_BYTES = 1500, LIST_HEAD = 'QUESTIONS OF YOUR MEMBERS THAT STILL WAIT FOR YOU. One that has no answer after two hours goes to the user.', LIST_HOW = 'Answer: vibespace-team answer <question> "..."   Only the user can: vibespace-team pass <question>   The whole words: vibespace-team show';
const bytes = (t) => Buffer.byteLength(t, 'utf-8');
function waited(ms) { const m = Math.max(0, Math.floor(ms / 60000)), h = Math.floor(m / 60); return [h ? `${h} h` : '', m % 60 || !h ? `${m % 60} min` : ''].filter(Boolean).join(' '); }
function stillWaits(items, now, { short = false } = {}) {
  if (!items.length) return ''; const of = [...items].sort((a, b) => Number(!!b.urgent) - Number(!!a.urgent) || a.at - b.at), tag = (t) => `<vibespace-team-questions>\n${t}\n</vibespace-team-questions>`;
  if (short) return tag(`${of.length === 1 ? 'A question of a member still waits' : `${of.length} questions of members still wait`} for you, for ${waited(now - Math.min(...of.map((i) => i.at)))}: vibespace-team show`);
  const lines = []; let room = LIST_BYTES - bytes(tag(`${LIST_HEAD}\nand 999 more\n${LIST_HOW}`));
  for (const i of of.slice(0, LIST_MAX)) { const l = `- ${i.id} from "${i.name}", waits ${waited(now - i.at)}${i.urgent ? ', URGENT' : ''}: ${i.text}`; if (bytes(l) + 1 > room) break; room -= bytes(l) + 1; lines.push(l); }
  const more = of.length - lines.length; return tag([LIST_HEAD, ...lines, ...(more ? [`and ${more} more`] : []), LIST_HOW].join('\n'));
}
/** …and of a question that went to the person by a right */
const byRight = (item) => [`For your information (${item.id}): I asked the user this, which I may here. You are told the answer too:`, INDENT(item.text)].join('\n');
/** …and once the person has answered one, or closed it: what whoever leads would else lead on without knowing. `by`: 'reply' (their words), 'user' (closed without any), 'agent' (the member took it back) */
function overFor(item, name, by) {
  const q = `the question ${item.id} of "${name}" («${String(item.text).slice(0, 200)}»)`, r = item.reply || {}, pics = Number(r.pictures) || 0;
  if (by === 'reply') return `The user answered ${q}, and the member has the answer:\n${INDENT(String(r.text || '').slice(0, 2000) || '(no words)')}${pics ? `\n  with ${pics} picture${pics === 1 ? '' : 's'}` : ''}`;
  return by === 'user' ? `The user closed ${q} without an answer.` : `The member took back ${q}: no answer is due any more.`;
}
/** what the member reads as it is answered */
const answered = (item, said) => `The answer of your lead to your question ${item.id} («${String(item.text).slice(0, 200)}»):\n${INDENT(said)}`;
const WHY_SAID = Object.freeze({ nobody_leads: 'nobody leads this team now', lead_stopped: 'your lead does not run now', lead_at_limit: 'your lead stands at its usage limit', lead_in_terminal: 'it is urgent, and your lead runs in a terminal, where VibeSpace starts no turn', lead_rests: 'your lead has rested for half an hour', not_answered: 'your lead has had it for two hours and did not answer', not_told: 'your lead could not be told', left_team: 'you are in that team no more', passed: 'your lead passed it on' });
/** what the member reads beside what it filed: with whom its question lies */
function filedWith(item, { woke = false } = {}) {
  const l = item && item.lies; if (!l) return null;
  if (l.with === 'person') return `your question went to the user, for ${WHY_SAID[l.why]}`;
  if (item.kind === 'notice') return 'your lead was told, at its next turn. The user does not see it: to tell the user something is a right in a team';
  return `your question went to your lead, who answers it or passes it on to the user${woke ? ', and was woken for it' : '. It is read there at its next turn; if you cannot go on without the answer, ask again with --urgency high, which wakes your lead'}. The answer comes to you as a message: do not ask the user for it in your chat`;
}
/** …and beside a waiting state of its board: with whom it waits, and which question says so */
function waitsWith(lies, item) {
  const q = item ? ` (${item.id})` : '';
  return lies.with === 'lead' ? `you wait for your lead, not for the user: what you wrote is before your lead as a question${q}${item && isUrgent(item.urgency) ? ', and it was woken for it' : '. It is read there at its next turn; --urgency high wakes your lead'}. The answer comes to you as a message` : `you wait for the user, for ${WHY_SAID[lies.why]}`;
}

module.exports = { BY_USER, ANSWER_MS, LIST_BYTES, askedSince, stillWaits, WITH_MEMBER, closedWith, inWords, waitsWith, answerOf, WHYS, REST_MS, isUrgent, normalizeLies, withLead, cannotHear, goesTo, movesOn, toLead, byRight, overFor, answered, filedWith, WHY_SAID };
