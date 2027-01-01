'use strict';
// WHAT A CONVERSATION IS TOLD OF ITS PLACE IN A TEAM (row B-5418, 主开发 r18278, lane bl-design). PURE.
//
// Three lines, four for whoever may speak to the person, by the two roads that hand an agent its context (src/agent-routes.js): at every start of its program, and at its next turn after its place became another one. The rest stands in the tool's
// manual (docs/agent/team-manual.md).
//   HOW TO SPEAK TO THE PERSON is told to whoever may do that unasked, the lead or a member with the right `report`, and it is told for as long as it holds (the owner, 2027-01-01: an agent has to be reminded of it all the time): whole with its place, so at every start and behind every compaction,
//   and in one short line with every turn that the person did not begin (`reminder`; src/server/prompt-begins.js says which those are). A program in a terminal draws its own text there, the mark (src/to-user.js) with it: it is told the command.
//   `mark` SAYS WHICH PLACE WAS TOLD: the team, lead or member, who leads, what the member is here for and which rights it has, whether it is told less of the team's material than the others, what the person allows whoever leads. Not what anybody is called: a new name of the lead's is no new
//          place, and `show` has it. '' = in no team.
//   THE TEXT NEVER SAYS MORE THAN HOLDS NOW: with nobody in the lead's place a member is told that nobody leads, and not whom it had.
// Names and the words about a member come from the person or from another agent; the caller hands them as an agent may be told them (src/server/team-acts.js `told`).
/** ANEW: the mark of a place that was told and is forgotten, where a program begins anew and hears nothing at its start. No place has this mark, nor has being in none: so what holds now is told once more, and that it was taken out as well. Whoever was never told of a team has none, and hears of none */
const { sigDigest, TOLD_ANEW: ANEW } = require('./seen-marks.js');
const { MARK } = require('./to-user.js');
const { introduction } = require('./team-introduction.js');   // PURE: what whoever leads a team, or a label, is told as it begins to (the person's page shows the same)

/** WHAT ONE MAY DO TO THE OTHERS, as it reads it: each a piece of a sentence that ends (src/team-rights.js DOES has the words of a refusal, which go on with whom) */
const MAY = Object.freeze({ open: 'open new members', end: 'stop, bring back and archive others', set: 'change the model, the effort and the mode of others', give: 'keep things from others, and take back what they were let use or do', words: 'rewrite the names of others and the lines about them', context: 'choose which of the team\'s material is told to others', counts: 'see how much the others write to each other' });

/** …the person reads a talk of which an agent sees nothing, so what reaches them, and how, is said in so many words */
const SPEAKS = Object.freeze({
  chat: `The user reads a talk, not your chat. It shows the last words of a turn they began, and what you mark. To tell them something in any other turn (a result, a reminder they asked for, bad news; or first what you are doing, when it takes long), begin your last message with the line \`${MARK}\`. What you need an answer to goes by \`vibespace-ask\`. In the middle of a turn, or from a script: \`vibespace-team report user "…"\`. Never for a step, nor for what goes between members.`,
  terminal: 'The user reads a talk, not your terminal. It shows the last words of a turn they began, and what you tell them. To tell them something in any other turn (a result, a reminder they asked for, bad news; or first what you are doing, when it takes long): `vibespace-team report user "…"`. What you need an answer to goes by `vibespace-ask`. Never for a step, nor for what goes between members.',
});
const REMINDS = Object.freeze({
  chat: `<vibespace-reminder>The user will not see this turn's last words unless they begin with the line \`${MARK}\`.</vibespace-reminder>`,
  terminal: '<vibespace-reminder>The user will not see this turn\'s last words: what is for them goes by `vibespace-team report user "…"`.</vibespace-reminder>',
});
/** …and of whoever marked words that were not shown, with the reason: once, with its next turn (src/server/marked-midway.js) */
const WHY_UNHEARD = Object.freeze({ right: 'you may not speak to them unasked. Tell your lead.', often: 'twelve such messages in ten minutes are the most. Say what came of it, not each step.', long: 'it was longer than a message may be. Write it into a file: `vibespace-team report user "…" --file <path>`.' });
const unheard = (why) => `<vibespace-reminder>The user did not see the last of what you marked for them with \`${MARK}\`: ${WHY_UNHEARD[why] || WHY_UNHEARD.right}</vibespace-reminder>`;
/** the one line of a turn that the person did not begin, for whoever may speak to them unasked */
const reminder = ({ terminal = false } = {}) => REMINDS[terminal ? 'terminal' : 'chat'];

/** WHICH WORK IS A MEMBER'S, AND WHICH A HELPER'S of the lead's own program (the owner, 2027-01-01): for whoever leads, the team or a label of it, in the same words whatever program it is; the manual's first part has the reason */
const HELPERS = 'Your program\'s own sub-agents and workflows are for light gathering only: what needs an exchange or real thought is a member\'s work.';

/** the limits in one line; of a long list as much as three lines may hold, and where the rest stands */
const ALLOWED_MAX = 600;
const inShort = (list) => { const all = list.join('; '); return all.length <= ALLOWED_MAX ? all : `${all.slice(0, ALLOWED_MAX).replace(/\s+\S*$/, '')} … (all of it: \`vibespace-team show\`)`; };
/** A PLACE THAT CHANGED while it was told another one says so: a right that was taken is not in the text, and nobody reads from what is not there that it is gone (主开发 r20096) */
const CHANGED = 'Your place in the team changed, and this is how it stands now. A right that you were told of before and that is not here was taken back.';
const changed = (text) => text.replace('<vibespace-team>\n', `<vibespace-team>\n${CHANGED}\n`);
const block = (lines) => ['<vibespace-team>', ...lines.filter(Boolean), '</vibespace-team>'].join('\n');
const NONE = Object.freeze({ mark: '', text: block(['This conversation is in no team any more: the person took it out, or put the team away. `vibespace-team` does nothing from here.']) });

/**
 * @param {object} o
 * @param {string} o.id             the team's Task Group
 * @param {string} o.title
 * @param {boolean} o.leads         this conversation leads it
 * @param {{key: string, name: string}|null} [o.lead]  who does, for a member: whoever gives it its work
 * @param {{top: string|null}|null} [o.opener]   `lead` leads neither the team nor a label: it brought this member into the team, and looks after it (主开发 r20096); `top`: who leads the team
 * @param {{name?: string, leads?: string, of?: string, top?: string}|null} [o.label]   the label it stands under, the one it leads, which one `lead` leads, and who leads the whole team where that is another one (src/team-labels.js)
 * @param {string|null} [o.line]    what this member is here for
 * @param {object|null} [o.material]   of the team's material it is told nothing by itself ({ off }), or the rows that were picked and that the table still has ({ only }); null: all of it (src/team-material.js standing)
 * @param {string[]} [o.allowed]    what the person allows, for whoever may open members (src/team-opening.js limitsSaid)
 * @param {string[]} [o.may]        what a member may do in the team (src/team-rights.js rightsOf): the rights, not over whom, which `show` has; the rights `report` and `ask` are told with how to use them, and without `ask` that its questions go to its lead
 * @param {Array<{id: string, title: string}>} [o.above]   for whoever leads: the groups the team stands in, where it speaks for the team (src/msg-acl.js levelFor)
 * @param {string} [o.own]   for whoever leads: the person's own words for this team (src/team-record.js `intro`), last in that page and called that
 * @param {boolean} [o.terminal]   its program runs in a terminal: it is told the command, not the mark
 * @returns {{mark: string, text: string, speaks: boolean, half?: {mark: string, text: string, page: string}}}   `speaks`: it may speak to the person unasked, and was told how · `half`: of whoever leads a team or a label, its place without the page of how leading works, with a mark of its own, and that page: where the team's material is told in the same text the page comes with the next one (src/agent-routes.js teamPlace), for together they are more than one text holds
 */
function told({ id, title, leads, lead = null, opener = null, label = null, line = null, material = null, allowed = [], above = [], may = [], own = '', terminal = false }) {
  const reports = may.includes('report'), speaks = leads || reports, way = terminal ? 'terminal' : 'chat', how = speaks ? SPEAKS[way] : null, asks = may.includes('ask'), acts = may.filter((a) => MAY[a]), opens = !leads && (!!(label && label.leads) || may.includes('open'));   // (WHOEVER MAY OPEN HEARS HOW TO LEAD WHOM IT OPENS, with a label or without one: 主开发 r20096)
  const T = `the team "${title}" (${id})`, mark = sigDigest(JSON.stringify(leads ? [id, 'lead', allowed, ...(above.length ? [above.map((g) => g.id)] : []), ...(own ? [{ own }] : []), way] : [id, 'member', lead ? lead.key : null, line || null, ...(label ? [{ label, ...(label.leads && own ? { own } : {}) }] : []), ...(reports ? ['report', way] : []), ...(asks ? ['ask'] : []), ...(acts.length ? [acts] : []), ...(opens ? [{ opens: allowed, ...(own && !(label && label.leads) ? { own } : {}) }] : []), ...(material ? [{ told: material.off ? 'nothing' : material.only.length ? 'some' : 'no row' }] : [])]));
  const halved = (lines, page) => ({ mark, speaks, text: block([...lines, '', page]), half: { mark: sigDigest(`${mark} without its page`), text: block(lines), page: block([page]) } });
  if (leads) return halved([
    `You lead ${T}. You open its members, say what each is for, stop them, bring them back and put them away: \`vibespace-team open "<name>" --for "<one line>" --say "<its first task>"\`; \`vibespace-team show\` says who is here and what each does. ${HELPERS} Before the first opening read the first part of \`vibespace-docs team\`.`,
    `The person talks to you first, in this chat, and you answer for the team here. What everybody in the team should read you say in its room: \`vibespace-team report team "…"\`; the person reads that room too.${above.length ? ` You speak for it outside as well: the conversations of ${above.map((g) => `"${g.title}"`).join(' and ')} reach you, and nobody else of the team.` : ''} Talk to a member with \`vibespace-msg send <its id> "…"\`; \`vibespace-team history\` reads back every room of the team, what the user and a member said alone among them. Its members ask you: \`vibespace-team answer\` a question, \`allow\` or \`deny\` a step that a member's program asks about, \`pass\` what only the user can say. What you may not do without asking, no member may.`,
    how,
    `What the person allows: ${inShort(allowed)}. A refusal says what is open instead. Manual: \`vibespace-docs team\`.`], introduction('lead', { own }));
  const lines = [
    lead && opener ? `You are a member of ${T}${opener.top ? `, which "${opener.top}" leads` : ', which nobody leads now'}. "${lead.name}" (${lead.key}) brought you into it: that conversation gives you your work, and you report to it.` : lead && label && label.top ? `You are a member of ${T}, which "${label.top}" leads. "${lead.name}" (${lead.key}) leads its label "${label.of}", and you stand in it${label.name && label.name !== label.of ? `, under "${label.name}"` : ''}: that conversation gives you your work.` : lead ? `You are a member of ${T}, and "${lead.name}" (${lead.key}) leads it: that conversation gives you your work.` : `You are a member of ${T}. Nobody leads it now: the person says who does.`,
    label && !label.leads && !label.top ? `You stand under its label "${label.name}".` : null,
    [line ? `What you are here for: ${line}` : null, material ? `${material.off ? 'The team\'s material is not told to you automatically' : material.only.length ? 'Of the team\'s Context table only the rows that were picked for you are told to you automatically' : 'No row of the team\'s Context table is told to you automatically'}: \`vibespace-task --group ${id} show --full\` has all of it.` : null].filter(Boolean).join(line && /[.!?。！？]$/.test(line) ? ' ' : '. ') || null,
    `${lead ? `Report to ${opener ? 'it' : 'your lead'} with \`vibespace-msg send ${lead.key.slice(lead.key.indexOf(':') + 1)} "…"\`. ` : ''}${reports ? 'You may speak to the user unasked, and to everybody here: `vibespace-team report team "…"`. ' : ''}${asks ? 'Your questions go to the user: `vibespace-ask`. ' : opener ? (opener.top ? `What you ask with \`vibespace-ask\` goes to "${opener.top}", who answers it or passes it on to the user. ` : '') : lead ? 'What you ask with `vibespace-ask` goes to your lead, who answers it or passes it on to the user. ' : ''}${acts.length ? `You may do this here as well: ${acts.map((a) => MAY[a]).join('; ')}. ` : ''}${opens ? `${HELPERS} ` : ''}Who else is here and what each is for${acts.length ? ', and to whom you may do it' : ''}: \`vibespace-team show\`. Manual: \`vibespace-docs team\`. A message of the user's to all of you ("@" and a word for everybody) is answered in one or two lines, and only if it asks something of you.`,
    opens && allowed.length ? `What the person allows in this team: ${inShort(allowed)}. A refusal says what is open instead.` : null,
    how];
  return !opens ? { mark, speaks, text: block(lines) } : halved(lines, label && label.leads ? introduction('label', { label: `"${label.leads}"`, own }) : introduction('opens', { own }));
}

module.exports = { told, changed, CHANGED, reminder, unheard, NONE, ANEW };
