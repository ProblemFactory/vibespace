'use strict';
// WHAT A CONVERSATION IS TOLD OF ITS PLACE IN A TEAM (row B-5418, 主开发 r18278, lane bl-design). PURE.
//
// Three lines, by the two roads that hand an agent its context (src/agent-routes.js): at every start of its program, and at its next turn after its place became another one. The rest stands in the tool's
// manual (docs/agent/team-manual.md).
//   `mark` SAYS WHICH PLACE WAS TOLD: the team, lead or member, who leads, what the member is here for and which rights it has, whether it is told less of the team's material than the others, what the person allows whoever leads. Not what anybody is called: a new name of the lead's is no new
//          place, and `show` has it. '' = in no team.
//   THE TEXT NEVER SAYS MORE THAN HOLDS NOW: with nobody in the lead's place a member is told that nobody leads, and not whom it had.
// Names and the words about a member come from the person or from another agent; the caller hands them as an agent may be told them (src/server/team-acts.js `told`).
/** ANEW: the mark of a place that was told and is forgotten, where a program begins anew and hears nothing at its start. No place has this mark, nor has being in none: so what holds now is told once more, and that it was taken out as well. Whoever was never told of a team has none, and hears of none */
const { sigDigest, TOLD_ANEW: ANEW } = require('./seen-marks.js');

/** WHAT ONE MAY DO TO THE OTHERS, as it reads it: each a piece of a sentence that ends (src/team-rights.js DOES has the words of a refusal, which go on with whom) */
const MAY = Object.freeze({ open: 'open new members', end: 'stop, bring back and archive others', set: 'change the model, the effort and the mode of others', give: 'keep things from others, and take back what they were let use or do', words: 'rewrite the names of others and the lines about them', context: 'choose which of the team\'s material is told to others', counts: 'see how much the others write to each other' });

/** the limits in one line; of a long list as much as three lines may hold, and where the rest stands */
const ALLOWED_MAX = 700;
const inShort = (list) => { const all = list.join('; '); return all.length <= ALLOWED_MAX ? all : `${all.slice(0, ALLOWED_MAX).replace(/\s+\S*$/, '')} … (all of it: \`vibespace-team show\`)`; };
const block = (lines) => ['<vibespace-team>', ...lines.filter(Boolean), '</vibespace-team>'].join('\n');
const NONE = Object.freeze({ mark: '', text: block(['This conversation is in no team any more: the person took it out, or put the team away. `vibespace-team` does nothing from here.']) });

/**
 * @param {object} o
 * @param {string} o.id             the team's Task Group
 * @param {string} o.title
 * @param {boolean} o.leads         this conversation leads it
 * @param {{key: string, name: string}|null} [o.lead]  who does, for a member
 * @param {string|null} [o.line]    what this member is here for
 * @param {object|null} [o.material]   of the team's material it is told nothing by itself ({ off }), or the rows that were picked and that the table still has ({ only }); null: all of it (src/team-material.js standing)
 * @param {string[]} [o.allowed]    what the person allows, for whoever leads (src/team-opening.js limitsSaid)
 * @param {string[]} [o.may]        what a member may do in the team (src/team-rights.js rightsOf): the rights, not over whom, which `show` has; the right `report` is told with how to report
 * @param {Array<{id: string, title: string}>} [o.above]   for whoever leads: the groups the team stands in, where it speaks for the team (src/msg-acl.js levelFor)
 * @returns {{mark: string, text: string}}
 */
function told({ id, title, leads, lead = null, line = null, material = null, allowed = [], above = [], may = [] }) {
  const reports = may.includes('report'), acts = may.filter((a) => MAY[a]);
  const T = `the team "${title}" (${id})`, mark = sigDigest(JSON.stringify(leads ? [id, 'lead', allowed, ...(above.length ? [above.map((g) => g.id)] : [])] : [id, 'member', lead ? lead.key : null, line || null, ...(reports ? ['report'] : []), ...(acts.length ? [acts] : []), ...(material ? [{ told: material.off ? 'nothing' : material.only.length ? 'some' : 'no row' }] : [])]));
  if (leads) return { mark, text: block([
    `You lead ${T}. You open its members, say what each is for, stop them, bring them back and put them away: \`vibespace-team open "<name>" --for "<one line>" --say "<its first task>"\`; \`vibespace-team show\` says who is here and what each does. Before the first opening read the first part of \`vibespace-docs team\`.`,
    `The person talks to you first, in this chat, and you answer for the team here. What everybody in the team should read you say in its room: \`vibespace-team report team "…"\`; the person reads that room too.${above.length ? ` You speak for it outside as well: the conversations of ${above.map((g) => `"${g.title}"`).join(' and ')} reach you, and nobody else of the team.` : ''} Talk to a member with \`vibespace-msg send <its id> "…"\`; \`vibespace-team history\` reads back every room of the team, what the user and a member said alone among them. What you may not do without asking, no member may.`,
    `What the person allows: ${inShort(allowed)}. A refusal says what is open instead. Manual: \`vibespace-docs team\`.`]) };
  return { mark, text: block([
    lead ? `You are a member of ${T}, and "${lead.name}" (${lead.key}) leads it: that conversation gives you your work.` : `You are a member of ${T}. Nobody leads it now: the person says who does.`,
    [line ? `What you are here for: ${line}` : null, material ? `${material.off ? 'The team\'s material is not told to you automatically' : material.only.length ? 'Of the team\'s Context table only the rows that were picked for you are told to you automatically' : 'No row of the team\'s Context table is told to you automatically'}: \`vibespace-task --group ${id} show --full\` has all of it.` : null].filter(Boolean).join(line && /[.!?。！？]$/.test(line) ? ' ' : '. ') || null,
    `${lead ? `Report to your lead with \`vibespace-msg send ${lead.key.slice(lead.key.indexOf(':') + 1)} "…"\`. ` : ''}${reports ? 'You may speak to the user unasked: `vibespace-team report team "…"`, or `report user` to the user alone. ' : ''}${acts.length ? `You may do this here as well: ${acts.map((a) => MAY[a]).join('; ')}. ` : ''}Who else is here and what each is for${acts.length ? ', and to whom you may do it' : ''}: \`vibespace-team show\`. Manual: \`vibespace-docs team\`. A message of the user's to all of you ("@" and a word for everybody) is answered in one or two lines, and only if it asks something of you.`]) };
}

module.exports = { told, NONE, ANEW };
