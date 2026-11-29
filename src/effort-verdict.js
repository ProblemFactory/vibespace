'use strict';
// THE MODEL / EFFORT VERDICT (lane lg-providers, 主开发 r5749 unit one, 2026-11-28). The owner, in New Session with Antigravity: the
// model list (the CLI's own rows, «Gemini 4 Carbon (High)») stood beside a free «reasoning effort» choice; any effort but
// automatic started a conversation that ended at once with the CLI's own refusal (that model has no «max» effort; available low,
// medium, high), and its resume sent the same pair again — «many of these models fix their thinking level in the model's own
// name, yet we still let a person choose an effort». THE LAW: NO DOOR OFFERS OR SENDS A PAIR THE HARNESS WILL REFUSE. ONE pure
// verdict over (the harness's declared effort facts, the model, the effort), read by every door that sets a model or an effort:
// New Session, the status bar's chips, the conversation's parameters, the automation road, a start or a resume. PURE: imports
// nothing — the server and the client bundle read the same function.
//
// A MODEL's EFFORT, as the harness's OWN CLI states it — the harness row DECLARES how (never a vendor's name):
//   ui.modelEffort 'slug-suffix'   the CLI's own model slugs end in their thinking level, `<code>-<level>` with the level one of
//                                  the CLI's own --effort words (agy's `agy models` rows: «gemini-4-carbon-high» = «Gemini 4
//                                  Carbon (High)»). Such a model's effort is FIXED: no second control, no --effort sent. A model
//                                  whose slug names NO level (agy's own default, a typed slug) keeps the release's road (主开发
//                                  r5979 (a)): no capture shows the CLI refusing an effort there, so the harness's levels are offered
//                                  and the effort is sent as before.
//   a catalogue row's `efforts`    that model's own levels (codex's models cache)
//   otherwise                      the harness's levels (its declared list, or its CLI's --help parse)
// The verdict never refuses a start: a STORED pair the CLI would refuse is started at the model's own default effort, and the
// door says once what it changed (主开发 r5749 (5): starting beats refusing).
/** The effort a model's own slug FIXES, or null. `levels` = the CLI's own effort words. */
function modelEffortOf(ui, model, levels) {
  if (!ui || ui.modelEffort !== 'slug-suffix') return null;
  const id = String(model || '');
  const at = id.lastIndexOf('-');
  if (at <= 0) return null;
  const tail = id.slice(at + 1).toLowerCase();
  return (levels || []).map(String).includes(tail) ? tail : null;
}

/**
 * → { kind, fixed, offer, effort, changed, was, why }
 *   kind     'none'   the model takes no separate effort (the harness has no effort menu, or its CLI states none for it)
 *            'fixed'  the model's own slug carries its effort (`fixed`): shown as a fact, never a second control
 *            'choose' the person may choose among `offer` (and the harness's own `extras`, e.g. claude's ultracode)
 *   effort   what a door may SEND: '' = automatic (no --effort), else a value in `offer` / `extras`
 *   changed  the asked effort cannot be sent with this model — the door falls to `effort` and says so once
 *   was      the asked effort; why: 'fixed' | 'none' | 'not-offered' | null
 * `levels` = the harness's levels (an array; null = no effort menu; undefined = not known to this door: only the model's own
 * effort is judged, never «not offered»). `row` = the model's catalogue row, when the door holds one.
 */
function effortVerdict({ ui = null, levels, extras = [], model = '', row = null, effort = '' } = {}) {
  const was = effort == null ? '' : String(effort);
  const known = Array.isArray(levels);
  const words = known ? levels.map(String).filter(Boolean) : (Array.isArray(ui?.effortLevels) ? ui.effortLevels.map(String) : []);
  const out = (kind, fields) => ({ kind, fixed: null, offer: null, effort: '', changed: false, was, why: null, ...fields });
  if (levels === null || (ui && ui.effortLevels === null)) return out('none', { changed: !!was, why: was ? 'none' : null });
  const fixed = modelEffortOf(ui, model, words);
  if (fixed) return out('fixed', { fixed, changed: !!was && was !== fixed, why: was && was !== fixed ? 'fixed' : null });
  const own = row && Array.isArray(row.efforts) && row.efforts.length ? row.efforts.map(String).filter(Boolean) : null;
  const offer = own || (known ? words : null);
  const extraValues = (extras || []).map((x) => (x && typeof x === 'object' ? x.value : x)).filter(Boolean).map(String);
  if (!offer) return out('choose', { offer: null, effort: was });   // levels not known here: the model's own effort is all this door judges
  if (!was || offer.includes(was) || extraValues.includes(was)) return out('choose', { offer, effort: was });
  return out('choose', { offer, changed: true, why: 'not-offered' });
}

/** The sentence a door says ONCE when the verdict changed a pair (English; the i18n key is the sentence itself). */
const EFFORT_WORDS = Object.freeze({
  fixed: 'In {name}, {model} sets its own effort ({level}), so «{was}» was not sent: it runs at the model\'s own level.',
  none: 'In {name}, {model} takes no separate effort, so «{was}» was not sent: it runs at the model\'s own level.',
  'not-offered': 'In {name}, «{was}» is not one of {model}\'s efforts ({levels}), so it was not sent: the model\'s own default is used.',
});
/** { key, params, words } of a changed verdict, else null. `model` = the model's name as the person reads it, `name` = the
 *  conversation's (a notice is read across conversations: it says which). */
function effortSaid(v, { model = '', name = 'This conversation' } = {}) {
  if (!v || !v.changed || !EFFORT_WORDS[v.why]) return null;
  const params = { name: String(name || 'This conversation'), model: String(model || 'This model'), was: v.was, level: v.fixed || '', levels: (v.offer || []).join(', ') };
  return { key: EFFORT_WORDS[v.why], params, words: EFFORT_WORDS[v.why].replace(/\{(name|model|was|level|levels)\}/g, (m, k) => params[k]) };
}
/** A MODEL CHANGE judges the effort again (主开发 r5749 (3)): true = the effort a door holds must be set back to automatic before the
 *  new model is sent — one the model does not take, and any effort beside a model that FIXES its own (never a second --effort). */
const resetsOnModelChange = (v) => !!v && !!v.was && (v.kind !== 'choose' || v.changed);
/** A CLIENT DOOR's VIEW of the verdict (New Session's effort row, the parameters popover) — PURE, so both draw the same thing and a
 *  suite drives it: `options` = the door's rows [{value,label}] (the '' head first); the harness's --help parse ('cli-help') is the
 *  local CLI's, not a paired machine's, and a catalogue harness's page list is not the model's own (主开发 r5979 M1) — ONLY a
 *  DECLARED list, or the model's own HELD catalogue row, is judged «not offered».
 *  → { v, offered, value, fact: 'fixed'|'none'|null, note: why|null } */
function effortDoorView({ ui = null, options = [], model = '', row = null, effort = '' } = {}) {
  const declared = Array.isArray(ui?.effortLevels);   // r5979 M1: a page's list judges nothing; the held row is judged inside the verdict
  const levels = ui && ui.effortLevels === null ? null : declared ? options.map((o) => o && o.value).filter(Boolean).map(String) : undefined;
  const v = effortVerdict({ ui, levels, model, row, effort });
  const offered = options.filter((o) => o && (!o.value || (v.kind === 'choose' && (!v.offer || v.offer.includes(String(o.value))))));
  return { v, offered, value: v.changed || v.kind !== 'choose' ? '' : String(effort || ''), fact: v.kind === 'choose' ? null : v.kind, note: v.changed ? v.why : null };
}

/** A door that REFUSES the pair by name (a pick inside a running conversation, an automation request): its words and its facts.
 *  → { code: 'effort_not_for_model', message, i18n, kind, fixed, levels } | null (the pair is lawful). */
const REFUSAL_WORDS = Object.freeze({
  fixed: 'Effort not changed: {model} sets its own effort ({level}). Pick another model for another level.',
  none: 'Effort not changed: {model} takes no separate effort.',
  'not-offered': 'Effort not changed: «{was}» is not one of {model}\'s efforts ({levels}).',
});
function effortRefusal(v, { model = '' } = {}) {
  if (!v || !v.changed || !REFUSAL_WORDS[v.why]) return null;
  const params = { model: String(model || 'This model'), was: v.was, level: v.fixed || '', levels: (v.offer || []).join(', ') };
  const key = REFUSAL_WORDS[v.why];
  return { code: 'effort_not_for_model', message: key.replace(/\{(model|was|level|levels)\}/g, (m, k) => params[k]), i18n: { key, params }, kind: v.kind, fixed: v.fixed, levels: v.offer || [] };
}
/** The levels a SERVER door judges with: the harness's DECLARED list (null = no effort menu; undefined = its CLI's --help parse or a
 *  model catalogue, which the menus hold — the server door then judges only the model's own effort). */
const declaredLevelsOf = (ui) => (Array.isArray(ui?.effortLevels) ? ui.effortLevels : ui && ui.effortLevels === null ? null : undefined);

module.exports = { modelEffortOf, effortVerdict, EFFORT_WORDS, effortSaid, resetsOnModelChange, effortDoorView, REFUSAL_WORDS, effortRefusal, declaredLevelsOf };
