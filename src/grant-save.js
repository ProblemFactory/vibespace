'use strict';
/**
 * A ROW OF THE GRANTS STORE SAVED OVER WHAT ITS PAGE READ (row B-708a) — PURE (page and hub). The law and its words: src/list-stamp.js. Here is what the law asks of a grant row of any door:
 *  · its STAMP: whom the row names, each with the door's own settings, and whom it leaves out. Not its times, not a name as shown, not an hour window (the window's own door alone writes one,
 *    and it ends by the clock); nor a place in a team (row B-5418: the one writer keeps those a save is silent on, so what comes and goes among them is under nobody's form);
 *  · what a save would GIVE: asked of the model's own verdict, never read off the lists. For each entry of the new row, the smallest asker it names (that conversation, a member of that
 *    group and of no other, a member of a group below it, a conversation nobody names) is judged under both rows; and where an exception goes, that asker is judged once more as one of
 *    those who were left out. A conversation the new row names by itself is judged as a member of every Task Group the standing row leaves out, too: whether it is one, a list cannot tell.
 * A door whose entries carry a setting that is more or less (the raw API: a tier, a number of calls) hands its own judge: (row) → (asker's facts) → numbers, each «more» the higher
 * (`ranked`: one rank an entry; `unlike`: settings that have no order, where any the standing row does not hold for that very one is more).
 * LIMITS. Taking a line away is not called giving, though a wider one can show through: another line of the same asker with a larger number of calls; and where the finest place with a line of
 * the same one decides (a channel's conversation, before its rule, before its account), a conversation's «draft» that goes over that one's «send» of the account, or its way of being told over the
 * account's. Of two raw API lines of one tier the FIRST one's number of calls counts: their order is of neither the stamp nor the judge.
 */
const GM = require('./grant-model.js');
const { stampOf, baseVerdict } = require('./list-stamp.js');
const NOT_READ = 'not-read';
const settingsOf = (door, e) => Object.keys(GM.ENTRY_FIELDS[door] || {}).filter((f) => f !== 'windows' && e[f] !== undefined).map((f) => [f, e[f]]);
/** An entry that is an hour window alone says nothing of who may do what */
const windowAlone = (door, e) => Array.isArray(e.windows) && !settingsOf(door, e).length;
/** `row`: as stored, or as a page is given it (GM.publicRow: one that cannot be read says only that); null: none stands → arrays, one a fact */
function rowFacts(row) {
  if (!row) return [];
  const n = GM.normRow(row); if (row.unknown === true || !n.ok) return [[NOT_READ]];
  const { door, to, except } = n.row;
  return [...to.filter((e) => !windowAlone(door, e) && !GM.ofTeam(e)).map((e) => ['to', GM.principalKey(e), ...(e.only === true ? ['only'] : []), ...settingsOf(door, e).map((s) => JSON.stringify(s))]), ...except.map((e) => ['except', GM.principalKey(e)])];
}
const rowStamp = (row) => stampOf(rowFacts(row));
const NOBODY = 'a-conversation-no-row-names', NO_GROUP = 'a-task-group-no-row-names';
/** The smallest askers one entry names, as the model's facts */
function askersOf(e) {
  if (e.kind === 'conversation') return [{ conversationKey: e.key }];
  if (e.kind === 'group') return [{ conversationKey: NOBODY, groupIds: [e.id] }, ...(e.only === true ? [] : [{ conversationKey: NOBODY, groupIds: [NO_GROUP], inheritedGroupIds: [e.id] }])];
  if (e.kind === 'peer') return [{ conversationKey: e.of === 'conversation' ? e.key : NOBODY, peer: e.peer }];
  return [{ conversationKey: NOBODY }];
}
/** …as one whom an exception that goes (`gone`) left out → null: none of them can be this asker. In every such group at once, and one such conversation for all: whichever of them it is, only
 *  the exception kept it out (a row that names it beside its exception is refused at the write), and one the new row names itself is asked as that entry */
function leftOutToo(a, e, gone) {
  const one = e.kind === 'peer' ? e.of !== 'conversation' && gone.find((x) => x.kind === 'peer' && x.peer === e.peer) : e.kind !== 'conversation' && gone.find((x) => x.kind === 'conversation');
  const left = e.kind === 'peer' ? [] : gone.filter((x) => x.kind === 'group').map((x) => x.id);
  return one || left.length ? { ...a, ...(one ? { conversationKey: one.key } : {}), ...(left.length ? { groupIds: [...(a.groupIds || []), ...left] } : {}) } : null;
}
/** The model's own verdict and nothing of the settings: let in, or not (a row prepared once, for all its askers) */
const admission = (row) => { const rows = row ? [GM.prepareRow(row)] : []; return (f) => [GM.admits(rows, f).ok ? 1 : 0]; };
/** Which entries of a row let an asker in, each asked alone, AS A CHANNEL'S DOORS READ IT (src/server/channels-grants.js exceptFor): an exception is of its Task Group and All agents entries;
 *  a conversation's own line counts beside it, whichever group is left out */
const letIn = (row) => {
  const ones = row ? row.to.map((e) => [e, GM.prepareRow({ ...row, to: [e], except: e.kind === 'group' || e.kind === 'everyone' ? row.except : [] })]) : [];
  return (f) => { const asker = GM.prepareFacts(f); return ones.filter(([, one]) => GM.admits([one], asker).ok).map(([e]) => e); };
};
const ranked = (rank) => (row) => { const by = letIn(row); return (f) => [Math.max(0, ...by(f).map(rank))]; };
/** `was`: the standing row, its entries written by the same writer as the new one's */
function unlike(was) {
  const line = (e) => JSON.stringify([GM.principalKey(e), settingsOf(was.door, e)]), held = new Set(was.to.map(line));
  return (row) => { const by = letIn(row); return (f) => { const es = by(f); return [es.length ? 1 : 0, es.some((e) => !held.has(line(e))) ? 1 : 0]; }; };
}
/** What `next` lets through that the row `was` (null: none) refuses → whom, by name; [] = nothing: such a save only takes away */
function rowGives(was, next, judge = admission) {
  const w = was ? GM.normRow(was) : null, n = next ? GM.normRow(next) : null;
  if (!n || !n.ok) return [];
  const stands = w && w.ok ? w.row : null, before = judge(stands), after = judge(n.row);
  const more = (facts) => { const b = before(facts); return after(facts).some((x, i) => x > (b[i] || 0)); };
  const keeps = new Set(n.row.except.map(GM.principalKey)), gone = stands ? stands.except.filter((x) => !keeps.has(GM.principalKey(x))) : [];
  const groups = stands ? stands.except.filter((x) => x.kind === 'group') : [];   // each Task Group the standing row leaves out, the ones that stay among them
  const out = [];
  for (const e of n.row.to) {
    const asked = askersOf(e), leftOut = [gone, ...(e.kind === 'conversation' ? [groups] : [])];
    if (asked.some(more)) out.push(GM.principalKey(e));
    else if (leftOut.some((x) => asked.map((a) => leftOutToo(a, e, x)).filter(Boolean).some(more))) out.push(`${GM.principalKey(e)} (whom it left out)`);
  }
  return out;
}
/** `base`: the stamp the page handed back (null: it says none) → { ok: true } | the refusal of src/list-stamp.js */
const saveVerdict = ({ base, was, next, judge }) => baseVerdict({ base, now: rowStamp(was), gives: () => rowGives(was, next, judge) });
module.exports = { rowFacts, rowStamp, rowGives, ranked, unlike, saveVerdict };
