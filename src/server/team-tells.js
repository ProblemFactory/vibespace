'use strict';
/**
 * WHAT EACH MEMBER OF A TEAM IS TOLD OF ITS MATERIAL BY ITSELF, CHOSEN (row B-5418; the owner's word on teams, 主开发 r18278, lane bl-design). ORCH: which rows there are says src/task-groups.js materialOf, what a choice means PURE
 * src/team-material.js, the row is written by PURE src/team-record.js withTold. src/server/team-acts.js hands it the words of an agent (`set <member> --context …`), src/server/team-press.js the person's form.
 *   WHO MAY is asked by those two: the right `context` over that member, or the person. Whoever leads is told all of it, so nothing is chosen for it.
 *   THE LATER WORD STANDS, whoever said it: there is one choice a member. The person saves it over the one the page read (src/list-stamp.js).
 *   IT HOLDS FROM THE MEMBER'S NEXT TURN ON (src/agent-routes.js), and a member that does not run hears it at its next start.
 */
const TR = require('../team-record.js');
const MATERIAL = require('../team-material.js');
const STAMP = require('../list-stamp.js');
const { sameConversation } = require('../task-membership.js');
const TRAIL = require('./trail.js'), TT = require('../trail-team.js');   // the book of decisions: by which right it was chosen

const ACT = 'what a member is told by itself';
const no = (code, why, more = {}) => ({ ok: false, code, why, ...more });

/** @param {object} o  `where`, `memberOf`, `called`: as src/server/team-manage.js has them  ·  `belt`: a word of the person's or of another agent, as an agent may be told it */
function create({ where, memberOf, called, belt = (t) => String(t), now = () => Date.now(), log = () => { } }) {
  const rowsOf = (w) => w.tk.materialOf(w.T), choiceNow = (w, key) => TR.toldOf(w.tk.get(w.T).led, w.here, [key]), goneOn = (w, key) => (w.tk.ledOf(w.T).members.find((m) => sameConversation(m.key, key)) || {}).goneOn || null;
  /** the stamp of a choice, and of whose it is: a chat that was cleared goes on as another conversation, and has left its own choice behind */
  const went = (on) => (on ? [['went', on]] : []), stampOf = (choice, on) => STAMP.stampOf([...TR.toldFacts(choice), ...went(on)]);
  const write = (w, key, choice) => { const wrote = TRAIL.saying({ under: TT.usedFor(w.team, w.here, w.T, w.me, 'context', { on: key }) }, () => w.tk.writeLed(w.T, ACT, (led) => TR.withTold(led, key, choice, now()))); if (wrote) log(`${w.T}: ${w.me || 'the person'} chose what ${key} is told by itself (${!choice ? 'all' : choice.off ? 'nothing' : `${choice.only.length} rows`})`); return wrote; };

  /** some words → { ok, choice, rows } | a refusal; nothing is written */
  const meant = (w, text) => { const r = MATERIAL.choiceFrom(text, rowsOf(w)); return r.ok ? r : no(r.code, belt(r.why, 1500)); };
  /** …and what came of it, as an agent hears it: 'all' | 'none' | [the rows] */
  const choose = (w, key, { choice, rows }) => { write(w, key, choice); return !choice ? 'all' : choice.off ? 'none' : rows.map((r) => belt(r.path, 300)); };
  /** what is told to one, for `show` → nothing where it is all of it, else { told: 'none' | [the rows that stand] } */
  const shown = (w, key, rows) => { const c = choiceNow(w, key); return c ? { told: c.off ? 'none' : MATERIAL.saidOf(c, rows()).map((p) => belt(p, 300)) } : {}; };

  /** THE PERSON'S FORM: the rows to pick from, the choice that stands with its stamp, and how many of its rows the table has no more */
  function look({ member } = {}, caller) {
    const w = where(caller); if (!w.ok) return w; const m = memberOf(w, member); if (!m.ok) return m; return { ok: true, member: m.key, ...state(w, m.key) };
  }
  /** (the choice by the keys its rows have now; the stamp is of what is kept) */
  const state = (w, key) => { const choice = choiceNow(w, key), rows = rowsOf(w); return { rows, choice: MATERIAL.standing(choice, () => rows), stamp: stampOf(choice, goneOn(w, key)) }; };
  /** …saved: `choice` = null, { off: true } or { only: [keys] } */
  function save({ member, choice, base } = {}, caller) {
    const w = where(caller); if (!w.ok) return w; const m = memberOf(w, member); if (!m.ok) return m; if (w.team.lead && m.key === w.team.lead) return no('on_lead', 'that conversation leads the team and is told all of it: there is nothing to choose');
    const c = choice === null ? null : TR.toldRow(choice); if (choice !== null && (!choice || typeof choice !== 'object' || Object.keys(choice).length !== 1 || JSON.stringify(c) !== JSON.stringify(c.off ? { off: choice.off } : { only: choice.only }))) return no('bad_args', 'choice is null (all of it), { off: true } or { only: [rows] }');
    const had = choiceNow(w, m.key), on = goneOn(w, m.key), stands = stampOf(had, on), asks = c && c.only ? { only: MATERIAL.keysOf(c, rowsOf(w)) } : c, said = (more) => ({ ok: true, member: m.key, ...more, ...state(w, m.key) });   // (a row that went while the form was open drops out, as it does where it stands, and one that moved to another table is meant by its key of now)
    if (on && typeof base === 'string' && !base.split('\n').includes(JSON.stringify(['went', on]))) return no('went_on', 'its window was cleared meanwhile and goes on as another conversation of this team: nothing was saved, choose it for that one', { goneOn: on });
    if (stampOf(asks, on) === stands) return said({ already: true });   // (the second press of one, or its answer was lost)
    const v = STAMP.baseVerdict({ base, now: stands, gives: () => ['choice'] }); if (!v.ok) return no(v.code, STAMP.WORDS[v.code], state(w, m.key));
    write(w, m.key, asks); return said({});
  }
  return { meant, choose, shown, look, save };
}

module.exports = { create };
