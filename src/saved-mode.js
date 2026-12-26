'use strict';
/**
 * PURE — WHICH PERMISSION MODE A CONVERSATION STARTS IN, BY WHAT IS SAVED WITH IT, AND THE «plan» THAT STANDS BESIDE THAT MODE (row B-4e07, 主开发 r17747, lane bl-fleet).
 *
 * «Plan» is no setting: it is a stretch of work that a person's yes ends. It used to be written over the saved mode, and somebody had to remember what stood there: whatever was picked, heard or put back in between could be lost, or come back wider. So it stands BESIDE
 * the mode, and a pick goes where picks go. In a conversation's own row of the list (`sessionConfigs`, src/stated-picks.js):
 *   permission, permissionByHand   the mode, and that it was picked by hand. Never touched by a plan
 *   plan  {at, hand?}              «plan» was pressed in its window, or that window was started in it, and it stands: every start is in the plan
 *   yes   {mode, at, since}        the last yes that ended such a plan in another mode, and since when that plan had stood. It goes with the next later word about the mode
 *
 * WHO READS: `savedMode` is THE ONE FUNCTION that says which mode a conversation starts in, on a page and in the hub, and `byHandOf` whether that one was picked by hand. Nobody reads the saved mode past it (test-plan-layer has the census).
 * WHO WRITES: the hub alone, in the one writer of the list (src/routes/persistence.js), by two rules (`modeAct`):
 *   1. A mode that somebody NAMES (a page, a press, a settings file) stands by its own time, whenever it is heard, and ends a plan that is older.
 *   2. A YES INTO ANOTHER MODE goes over what was picked before it, but never over a page's own «plan», and of a pick made since that plan began the stricter of the two stands. A pick from before the yes that is heard behind it is judged by the same sentence, and ends an older plan as any other.
 *      The list remembers for a week when a mode was picked. Of a plan that had stood for longer, and a mode of which it remembers no act, nobody knows which came first: the stricter one stands.
 * A plan allowed AS IT WAS takes `plan` away and touches nothing else. One that is left with nobody's yes stands. `permission: 'plan'` stays a VALUE, a page's or a settings file's own choice for every next start: no yes uses that one up.
 * A plan that the agent went into by itself, and a card that a person accepts, are words about that one RUN: they are in its window's note (src/server/conversation-ops.js), never here.
 * A page never writes the two fields: one that sends them, or sends a row back without them, changes neither. An older version of the hub ignores both, and starts in `permission`.
 */
const word = (v) => (typeof v === 'string' ? v.trim() : '');
const PLAN = 'plan';
/** what of a conversation's settings is about its mode: it goes along with a conversation as one, or not at all · …and what of it no page writes */
const MODE_FIELDS = Object.freeze(['permission', 'permissionByHand', 'plan', 'yes']);
const LAYER = Object.freeze(['plan', 'yes']);
/** how long the list remembers an act (src/user-state-ops.js MAX_ACT_AGE_MS; test-plan-layer holds the two as one) */
const REMEMBERED_MS = 7 * 24 * 3600 * 1000;

/** the mark beside `mode`, where `hand` names that very mode → {permissionByHand} | {} · …and the mode itself that a setting says was picked by hand, whatever stands beside it, '' = none */
const handMark = (mode, hand) => (word(mode) && word(hand) === word(mode) ? { permissionByHand: word(mode) } : {});
const markOf = (config) => handMark(config && config.permission, config && config.permissionByHand).permissionByHand || '';
/** the plan that stands there, or null · the last yes that ended one in another mode, or null */
const planOf = (config) => { const p = config && config.plan; return p && typeof p === 'object' && Number.isFinite(p.at) ? p : null; };
const yesOf = (config) => { const y = config && config.yes; return y && typeof y === 'object' && word(y.mode) && Number.isFinite(y.at) && Number.isFinite(y.since) ? y : null; };
/** THE MODE A CONVERSATION STARTS IN by what is saved with it: the plan while one stands, else the mode itself; '' = none, the instance decides · …and that one, where it was picked by hand, else '' */
const savedMode = (config) => (planOf(config) ? PLAN : word(config && config.permission));
/** …and the mode beside such a plan, for the ONE thing that asks it: what a start says is saved with its conversation as it begins (`savedPicks`, src/resume-continuity.js), which its restart compares with what is saved then */
const modeBeneath = (config) => word(config && config.permission);
const byHandOf = (config) => { const p = planOf(config); return p ? (p.hand === true ? PLAN : '') : markOf(config); };

/** a row with the two fields that the hub alone writes as `from` has them, whatever it brought of them itself · …and a row for a place that knows no such field (a settings file): its mode as a value */
const withLayer = (row, from) => { const { plan: _p, yes: _y, ...rest } = row || {}, had = from || {}; return { ...rest, ...(had.plan !== undefined ? { plan: had.plan } : {}), ...(had.yes !== undefined ? { yes: had.yes } : {}) }; };
function asValue(row) { const { permission: _m, permissionByHand: _h, plan: _p, yes: _y, ...rest } = row || {}, mode = savedMode(row); return { ...rest, ...(mode ? { permission: mode, ...handMark(mode, byHandOf(row)) } : {}) }; }
/** …of a whole list, as a settings file has it: the one that is written, and the one that is brought in */
const listAsValues = (state) => (state && state.sessionConfigs && typeof state.sessionConfigs === 'object' ? { ...state, sessionConfigs: Object.fromEntries(Object.entries(state.sessionConfigs).map(([k, c]) => [k, c && typeof c === 'object' ? asValue(c) : c])) } : state);

/** THE ACTS ON A MODE, each with its time in the list's clock:
 *    {names: mode ('' = «Default»), hand?, at}   somebody named one
 *    {plan: true, hand?, at}                     «plan» was pressed
 *    {yes: mode, at, since}                      a yes into another mode, of a plan that had stood `since` then
 *    {asWas: true, at, since}                    a plan that was allowed as it was
 *    {undo: fields, of, at}                      a mode that waited for the turn that ran, the last one pressed at `at`, and that its agent refused then (row B-b79a): nobody's word. What stood of the mode before stands again (`undo`: MODE_FIELDS as they were, `of`: how old that mode was), but for a word that was said since
 *  `unsure` (a yes): nobody knows since when that plan had stood, nor what the run was in before (its record is from before this rule). It ends a plan that stands here, and then the stricter of the two modes stands, whenever that one was picked.
 *  RULE 2, for a pick made at `t` beside a yes (0: no act is remembered; an empty place is then nobody's pick at all): does it stand over that one? `stricter(a, b)`: is `a` the stricter one ('' = none picked: what a start is in then); of two that nobody can compare neither is */
const sincePlan = (pick, t, yes) => (t > 0 ? t > yes.since : !!pick && (yes.since < 0 || yes.at - yes.since > REMEMBERED_MS));
const outlasts = (pick, t, yes, stricter) => pick === PLAN || (sincePlan(pick, t, yes) && stricter(pick, yes.mode) === true);
/** …a row whose mode is that one: picked by hand, or the very one that was, for the same mode set again by nobody's hand takes no mark away (src/stated-picks.js ⑪) */
const named = (row, mode, hand) => { const next = { ...row, permission: mode }; delete next.permissionByHand; if (!mode) delete next.permission; return Object.assign(next, handMark(mode, word(hand) || markOf(row))); };
/** ONE ACT ON ONE ROW. `at` = how old the mode that is named there is (0: older than any act) → {row, at}: the row and that time as they stand then. An act that is older than the mode somebody named since changes nothing, but for a plan that it ends */
function modeAct(row, at, act, stricter) {
  let next = { ...(row || {}) };
  const plan = planOf(next), yes = yesOf(next), ends = (t) => { if (plan && plan.at <= t) delete next.plan; };
  if (act.undo) {
    if (Math.max(at, yes ? yes.at : 0) > act.at) return { row: next, at };
    const since = plan && plan.at > act.at ? { plan: next.plan } : {};
    for (const f of MODE_FIELDS) { delete next[f]; if (act.undo[f] !== undefined) next[f] = act.undo[f]; }
    Object.assign(next, since);
    return { row: next, at: act.of };
  }
  if ('names' in act) {
    if (at > act.at) return { row: next, at };
    const mode = word(act.names);
    if (yes && act.at < yes.at) {   // (heard behind the yes: rule 2. The mark is as it would be in their order: that of the pick, where it named the very mode of the yes; where it named another one that did not stand, none)
      ends(act.at); const { permissionByHand: _was, ...bare } = next;
      return { row: mode === yes.mode || outlasts(mode, act.at, yes, stricter) ? named(next, mode, act.hand) : named(bare, yes.mode, ''), at: act.at };
    }
    next = named(next, mode, act.hand); delete next.yes; ends(act.at);
    return { row: next, at: act.at };
  }
  if (act.plan) {
    if (at > act.at || (plan && plan.at > act.at)) return { row: next, at };
    next.plan = { at: act.at, ...(act.hand || byHandOf(next) === PLAN ? { hand: true } : {}) };
    return { row: next, at };
  }
  if (act.unsure && !plan) return { row: next, at };   // (no plan of this list is ended by it: a «plan» that is a value stays)
  ends(act.unsure ? act.at : act.since);
  if (act.asWas || at > act.at || (yes && yes.at > act.at)) return { row: next, at };
  const y = { mode: word(act.yes), at: act.at, since: act.unsure ? -1 : act.since };
  if (!outlasts(word(next.permission), at, y, stricter)) next = named(next, y.mode, '');
  next.yes = y;
  return { row: next, at };
}
/** A ROW OF A HUB FROM BEFORE THIS RULE, where a «plan» was saved over the mode: that one beside it, as old as `at` (0: nobody remembers), with its mark, and no mode beneath: what had stood there was a memory of the run → the row, or null: there is no such plan. A yes ends it then, as it did there (src/server/migrations.js) */
function planBeside(row, at) {
  if (!row || typeof row !== 'object' || planOf(row) || word(row.permission) !== PLAN) return null;
  const { permission: _m, permissionByHand: _h, yes: _y, ...rest } = row;
  return { ...rest, plan: { at: at > 0 ? at : 1, ...(markOf(row) === PLAN ? { hand: true } : {}) } };
}
/** …the acts that a list still owes, with one more. A mode that is named takes all before it away; a plan the one before it; a yes the plan it ends and the yes before it; a plan allowed as it was the plan alone. Never more than four, and they leave a row as all of them would */
function withAct(acts, act) {
  const had = Array.isArray(acts) ? acts : [];
  if ('names' in act) return [act];
  if (act.plan) return [...had.filter((a) => !a.plan), { ...act, ...(had.some((a) => a.plan && a.hand) ? { hand: true } : {}) }];   // (…and is by hand where that one was)
  if (act.unsure || act.undo) return [...had, act].slice(-4);
  return [...had.filter((a) => (a.plan ? a.at > act.since : !!a.undo || (!!act.asWas && !a.asWas))), act];
}

module.exports = { PLAN, MODE_FIELDS, LAYER, REMEMBERED_MS, planBeside, handMark, markOf, planOf, yesOf, savedMode, modeBeneath, byHandOf, withLayer, asValue, listAsValues, modeAct, withAct };
