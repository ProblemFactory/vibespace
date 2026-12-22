'use strict';
/**
 * PURE (imports nothing) — THE STATED PICKS LIVE WITH THE CONVERSATION (主开发 r15027 / r15029, lane lg-providers; the owner 2026-12-22:
 * «resume on the model I picked»).
 *
 * What a person (or an automation's open) STATED when a conversation was opened — its model, effort, permission mode and name — was
 * kept with the RUN (the session + its record) and ended with it: both resume roads (the page's resumeSession, the hub's
 * src/server/inbox-reopen.js) read the per-CONVERSATION settings of the user state, which only a page press wrote. A conversation
 * opened by the verb on a model, an effort and a name came back as «Session N», on no effort and the instance's permission.
 *
 * THE LAW
 *  ① ONE hub writer (src/server/conversation-ops.js settlePicks, at the session list's one notify point), once a conversation, the
 *    moment it has its OWN id: only STATED picks, only into EMPTY fields. A default is never saved (an untouched form row, an instance
 *    setting): not stated ⇒ not saved ⇒ not commanded.
 *  ② The model is saved AS PICKED: an alias stays the alias, its `[1m]` with it.
 *  ③ THE LAST HAND CHANGE WINS: a press before the id is what lands; after it the page's own save (the status bar, the gear) and, for a
 *    permission, the hub's at the CLI's confirmation (`permissionLanding`); a `/model` a person typed, once the CLI says it took it.
 *  ④ A fallback, a limit's step down, any switch by the hub or the CLI NEVER touches a saved pick: none of them passes here.
 *  ⑤ A knob the harness reads back from the conversation's OWN record (`store.lastTurnModel` / `lastTurnEffort`: codex, OpenCode's model)
 *    is not saved here: that record already follows a change made inside the conversation, a typed one included.
 *  ⑥ A TERMINAL conversation saves its name alone: a mode, a model or an effort changed inside it is not heard by the hub.
 *
 * session._picks (record: `picks`): {model?, effort?, permission?, name?} = owed · {saved: true} = landed, or a run that owes none
 * (a resume, a restart) · null = a record from before this rule (`olderPicks`, once).
 */
const word = (v) => (typeof v === 'string' ? v.trim() : '');
const SAVED = Object.freeze({ saved: true });

/** WHICH KNOBS THIS CREATE STATED (①) → {model, effort, permission: true | false}. `origins` = the create's own verdict of the model and the
 *  effort; `hint` = the sender's words (`spawnOriginHint`): `untouched` names the rows its form prefilled and nobody touched, `permission:
 *  'chosen'` a stated permission. A sender that names no untouched rows (a page from before this rule: its form said «chosen» for a prefill
 *  too) states a value only where it is not the instance's own default. */
function statedOf({ origins = {}, hint = {}, values = {}, defaults = {} } = {}) {
  const o = origins || {}, h = hint && typeof hint === 'object' ? hint : {}, left = Array.isArray(h.untouched) ? h.untouched : null;
  const one = (k) => o[k] === 'chosen' && (left ? !left.includes(k) : word(values[k]) !== word(defaults[k]));
  return { model: one('model'), effort: one('effort'), permission: h.permission === 'chosen' };
}

/** WHAT A CREATE OWES ITS CONVERSATION. `stated` = statedOf's answer; `reads` = the harness reads the knob back
 *  from the conversation itself (⑤). → the owed picks (`{}`: nothing stated yet — a press before the id still joins them); a start that
 *  CONTINUES a conversation owes none. */
function birthPicks({ continues = false, mode = 'chat', model = '', effort = '', permission = '', name = '', nameGiven = false, stated = {}, reads = {} } = {}) {
  if (continues) return { ...SAVED };
  const st = stated || {}, r = reads || {}, out = {};
  if (mode === 'chat') {
    if (st.model === true && word(model) && !r.model) out.model = word(model);
    if (st.effort === true && word(effort) && !r.effort) out.effort = word(effort);
    if (st.permission === true && word(permission)) out.permission = word(permission);
  }
  if (nameGiven && word(name)) out.name = word(name);
  return out;
}

const owes = (s) => !!(s && s._picks && typeof s._picks === 'object' && s._picks.saved !== true);

/** A HAND CHANGE BEFORE THE ID (③): it takes the birth pick's place among what is owed; «automatic» (empty) takes the pick away.
 *  → the owed picks as they stand now, or null (nothing is owed any more: the change is the conversation's own save). */
function handChange(s, change = {}, { reads = {} } = {}) {
  if (!owes(s)) return null;
  const next = { ...s._picks }, r = reads || {};
  for (const k of ['model', 'effort', 'permission', 'name']) {
    if (!(k in change) || r[k] || (k !== 'name' && s.mode !== 'chat')) continue;
    if (word(change[k])) next[k] = word(change[k]); else if (k !== 'name') delete next[k];
  }
  return next;
}

/** WHAT LANDS for a session that owes, its own id known. An effort the start (or a model change) dropped — the model takes none, or
 *  carries its own — is not one a resume should ask for again: the run's own word decides (`_effort`). */
function landingOf(s) {
  if (!owes(s)) return null;
  const p = s._picks, out = {};
  if (s.mode === 'chat') {
    if (word(p.model)) out.model = word(p.model);
    if (word(p.effort) && word(s._effort)) out.effort = word(p.effort);
    if (word(p.permission)) out.permission = word(p.permission);
  }
  return { config: out, name: word(p.name) };
}

/** A RECORD FROM BEFORE THIS RULE, still live (主开发 r15029 (C)): the model and the effort it was BORN with, never the name (a resume of
 *  that release handed the first message on as a given name) — only where the record proves the run is no resume (`born`), and only a
 *  value that is not the instance's own default: the form of that release said «chosen» for a row nobody touched. */
function olderPicks(s, { born = false, defaults = {}, reads = {} } = {}) {
  if (!s || !born || s.mode !== 'chat') return { ...SAVED };
  const d = defaults || {}, r = reads || {}, out = {};
  const model = s._modelOrigin === 'chosen' ? word(s._pickedModel) || word(s._spawnModel) : '';
  const effort = s._effortOrigin === 'chosen' ? word(s._effort) : '';
  if (model && model !== word(d.model) && !r.model) out.model = model;
  if (effort && effort !== word(d.effort) && !r.effort) out.effort = effort;
  return Object.keys(out).length ? out : { ...SAVED };
}

/** a per-conversation map's value: under the state key, or (older entries) the bare conversation id */
function ofKey(map, key) {
  if (!map || typeof map !== 'object') return null;
  if (Object.hasOwn(map, key)) return map[key];
  const id = String(key).slice(String(key).indexOf(':') + 1);
  return id && Object.hasOwn(map, id) ? map[id] : null;
}
/** THE WRITE, PURE: what of `config` and `name` goes into the state. A field that already holds a value stands, except those `over`
 *  names (a later hand change); `leaving` = the saved permission this one REPLACES, and no other (a plan the person approved: the CLI left
 *  «plan»). → the two maps' changed copies, or null (nothing to write). */
function picksInto(state, key, { config = {}, name = '', over = [], leaving = '' } = {}) {
  const st = state && typeof state === 'object' ? state : {}, out = {};
  const have = ofKey(st.sessionConfigs, key) || {}, add = {};
  for (const k of ['model', 'effort', 'permission']) {
    const v = word(config && config[k]);
    if (k === 'permission' && leaving) { if (v && have[k] === leaving && v !== leaving) add[k] = v; continue; }
    if (v && have[k] !== v && (!have[k] || over.includes(k))) add[k] = v;
  }
  if (Object.keys(add).length) out.sessionConfigs = { ...(st.sessionConfigs || {}), [key]: { ...have, ...add } };
  if (word(name) && !word(ofKey(st.customNames, key))) out.customNames = { ...(st.customNames || {}), [key]: word(name) };
  return Object.keys(out).length ? out : null;
}

/** `/model <one word>` as a person types it → the word, else '' */
function typedModelOf(text) { const m = /^\/model[ \t]+(\S+)$/.exec(String(text == null ? '' : text).trim()); return m ? m[1] : ''; }
/** the CLI's echo answers the word typed: it names it (its alias or its id) */
function echoNames(typed, echo) { const w = word(typed); return !!(w && echo && (echo.alias === w || echo.id === w)); }

/** SAID after a resume whose saved model the provider it runs on does not serve (src/ws-create.js pvModelHere): it started, and on what */
const NOT_SERVED = '{name}: {provider} does not serve {picked}, the model picked for this conversation — it started on {model}. The pick is kept.';

module.exports = { statedOf, birthPicks, handChange, landingOf, olderPicks, picksInto, owes, typedModelOf, echoNames, NOT_SERVED, SAVED };
