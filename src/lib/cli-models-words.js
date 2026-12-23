// PURE — THE WORDS OF A MODEL MENU WHOSE CLI REPORTS ITS OWN MODELS (lane agy-models-report; the owner 2026-11-10: «Antigravity
// 支持的模型为什么是写死的呀？不应该从 Antigravity 自己汇报吗？»). The menu answer's `report` (src/routes/provider-models.js:
// { source: 'reported' | 'shipped', listedAt, lastError, listing, host }) → the ONE line under the menu, its door, the explicit
// row's label — in the device's words (`t`); a moment said by the client's relative-time helper (`ago` = user-todos-row's
// agoText). One spelling for the New Session model field and a chat's model menu — and ONE rule for both (opensFor,
// notInReport, rowsSig). No DOM.
import { sameModel, resolvePick } from '../model-providers.js'; // PURE: the same model in two spellings (a date, the [1m] mark); a name as a provider's own rows have it

/** Why a listing failed, in words. */
export function whyText(code, t) {
  if (code === 'signed-out') return t('signed out');
  if (code === 'timeout') return t('no answer in 20 s');
  if (code === 'not-installed') return t('not installed');
  if (code === 'spawn-failed') return t('it could not start');
  if (code === 'unreadable') return t('an answer VibeSpace could not read');
  return t('a failure VibeSpace does not know ({code})', { code: String(code || '?') }); // a code it does not know names itself
}

/** May a menu ask the CLI for its models? — a report of THIS machine's CLI; another machine's is not read (one rule, both
 *  surfaces: the New Session field and a chat's menu send nothing for another machine). A KEPT list (主开发 r15168) has nobody to ask:
 *  the build in use does not state its models, and no CLI is started for a menu — nor for one its program ANSWERED (`answered`, r15580: asked once by the hub). */
export const opensFor = (report) => !!(report && typeof report === 'object' && !report.host && report.source !== 'kept');

/** A model the person chose (a saved default, a pick, a conversation's model) that the report does not list — kept, and said. */
export const notInReport = (t, harness, model) => t('{model} — not in {harness}’s report', { model, harness });
/** May a menu say of a model that its list lacks it? — a list this machine's program reported, answered, or stated in an earlier build; and VibeSpace's
 *  list for a machine whose program is not asked (`asked: false`). Every other menu keeps its own rule. */
export const holdsChoice = (report) => !!(report && typeof report === 'object' && (report.host ? report.asked === false : ['reported', 'kept'].includes(report.source)));
/** A saved or running model NO ROW is → its words, or null (a row is it: nothing to add). 主开发 r15580: what a person chose never falls out of the menu.
 *  `always` = the New Session field, whose own rule (fieldChoice) holds a choice under every list of the harness's own: also with no report.
 *  A model some row means (`resolves`) or spells otherwise is shown as itself: nothing is missing from the list then; so is Claude Code's own word
 *  `default`, which its answer does hold (it has no row beside «Default» on purpose). */
export function heldChoice(report, models, model, { t, harness, always = false }) {
  const rows = Array.isArray(models) ? models : [];
  if (!model || !(always || holdsChoice(report)) || rows.some((m) => m && m.id === model)) return null;
  if (report?.source !== 'reported' && (model === 'default' || rows.some((m) => m && m.id && (sameModel(m.id, model) || sameModel(m.resolves || '', model))))) return model;
  return report?.source === 'reported' || report?.answered ? notInReport(t, harness, model) : t('{model} — not in this list', { model });
}
/** Whose list an answer draws: the harness's own, or one provider's (two providers may hold the very same rows). */
export const modelListOf = (ans) => (ans && ans.open ? 'harness' : `provider ${(ans && ans.provider && ans.provider.id) || ''}`);
/** THE MODEL THE NEW SESSION FIELD STANDS ON once a list was drawn → {value, add, keep}. `prev` = what stood in it, `touched` = a person picked that,
 *  `want` = the saved default, `ids` = the rows drawn, `same` = the rows before were of the same list (an account of another provider brings another
 *  one). NO LIST OF THE HARNESS'S OWN DROPS A PERSON'S CHOICE (round 2 law E; every open list since lane bl-ci's follow: a model saved by hand fell to
 *  «Default» without a word wherever the installed build states its list): a model that is no row is added (`add`; heldChoice words it, or it stands
 *  as itself) — but A MODEL OF ANOTHER PROVIDER'S LIST IS NO CHOICE FOR THIS ONE (r15580's reader: it would be sent to this login): `keep` false, and the
 *  field stands on the saved default, or on this list's own. A CLOSED LIST TOO (主开发 r15971): a provider that lists the saved default starts on it, as
 *  before this rule stood; its own default stands where it does not. */
export function fieldChoice({ report = null, ids = [], open = false, defaultId = '', prev = '', want = '', touched = false, same = true }) {
  const custom = prev === '__custom__' && open, model = (v) => (v && v !== '__custom__' && v !== '__refresh__' ? v : '');
  const keep = same || custom || (touched && !!prev && ids.includes(prev));   // what the other list put there by itself was nobody's pick
  const held = !open && !holdsChoice(report) ? '' : touched && keep ? model(prev) : (keep && model(prev)) || model(want);
  if (held) return { value: held, add: !ids.includes(held), keep };
  if (custom || (keep && ids.includes(prev))) return { value: prev, add: false, keep };
  return { value: want && ids.includes(want) ? want : open ? '' : (defaultId && ids.includes(defaultId) ? defaultId : ids[0]), add: false, keep: false };   // what stood there is gone: a pick of it is no pick of this one
}

/** A MODEL AS THIS LIST HAS IT: a provider may serve it under a name of its own (an alias, another spelling) — the row a start with that name would
 *  run (resolvePick); a name it does not know, and a list of the harness's own: as it is. */
export function rowNamed(ans, model) {
  if (!model || !ans || ans.open) return model;
  const r = resolvePick(ans.provider, model);
  return r.ok ? r.model : model;
}

/** WHAT A CLOSED LIST DID NOT TAKE (主开发 r16017) → the model that would have stood in the New Session field (`wanted`: a person's pick, else the saved
 *  default) and is no row of this account's provider, or ''. A list of the harness's own holds such a model itself (fieldChoice), so it has nothing to
 *  say; the word `default` names no model. */
export const asideModel = ({ open = false, ids = [], wanted = '' }) => (open || !wanted || wanted === 'default' || ids.includes(wanted) ? '' : wanted);
/** …and the line under the field that says so; `chosen` = what stands in its place, in the field's own words. */
export const asideLine = (t, model, chosen) => t('{model} is not in this account’s list — {chosen} is chosen', { model, chosen });

/** THE REPORT OF A SURFACE THAT HOLDS A HARNESS'S WHOLE LIST, not one menu's answer (⚙ default model, a conversation's own properties, a stopped
 *  conversation's menu) — by the same line as every menu (主开发 r15579 (3), (4)). `reports` = what that whole answer says of each harness whose program
 *  states its own list (server.js; none from an older hub): for this machine whose list stands in place of an unreadable one, for another
 *  machine (`host`) that its program was not asked → a report | null (the installed program's own list: no line). */
export function wholeReport(reports, backend, host = '') {
  const r = reports && typeof reports === 'object' && Object.prototype.hasOwnProperty.call(reports, backend) ? reports[backend] : null;
  if (!r || typeof r !== 'object') return null;
  return host ? { source: 'shipped', by: r.by, host: String(host), asked: false } : r.source === 'kept' ? r : null;
}

/** → { text, tone: 'dim' | 'warn', door: 'sign-in' | null } | null (a harness that reports nothing: no line). */
export function reportLine(report, { t, ago, harness, machine = '' }) {
  if (!report || typeof report !== 'object') return null;
  // 主开发 r15580: the build in use stated no list and its program was asked (`answered` = when) — above the dividing line stands what it answered (value-words.js menuGroups)
  if (report.source === 'kept' && report.answered) return { text: t('As reported by {harness} {when}', { harness: report.installed ? `${harness} ${report.installed}` : harness, when: ago(report.answered) }), tone: 'dim', door: null };
  // 主开发 r15168: the list of the build in use cannot be read — the newest list an earlier build stated stands, and says whose it is
  if (report.source === 'kept') return { text: report.listed ? t('As listed by {harness} {listed} — the model list of the installed {installed} cannot be read', { harness, listed: report.listed, installed: report.installed || '?' })
    : t('VibeSpace’s list — the model list of the installed {harness} {installed} cannot be read', { harness, installed: report.installed || '?' }), tone: 'dim', door: null };
  if (report.host && report.asked === false) return { text: t('On {machine}: VibeSpace’s list — that machine’s {harness} was not asked for its models', { machine: machine || report.host, harness }), tone: 'dim', door: null };
  if (report.host) return { text: t('On {machine}: VibeSpace’s list — that machine’s {harness} is not read yet', { machine: machine || report.host, harness }), tone: 'dim', door: null };
  if (report.listing) return { text: t('Asking {harness} for its models…', { harness }), tone: 'dim', door: null };
  const le = report.lastError;
  if (le) {
    const why = whyText(le.code, t);
    const text = report.source === 'reported' && report.listedAt
      ? t('{harness} could not list its models ({why}) — showing the last list it reported ({when})', { harness, why, when: ago(report.listedAt) })
      : t('{harness} could not list its models ({why}) — showing VibeSpace’s list', { harness, why });
    return { text, tone: 'warn', door: le.code === 'signed-out' ? 'sign-in' : null };
  }
  if (report.source === 'reported' && report.listedAt) return { text: t('As reported by {harness} {when}', { harness, when: ago(report.listedAt) }), tone: 'dim', door: null };
  return { text: t('VibeSpace’s list — {harness} has not reported yet', { harness }), tone: 'dim', door: null };
}

export const refreshLabel = (t, harness) => t('Refresh from {harness}', { harness });
export const signInLabel = (t, harness) => t('Sign in to {harness}', { harness });
/** A refusal of the opening / the explicit row, in the device's words — every code its own sentence, never the server's
 *  English (round 2 law F); a code this client does not know is named. */
export function refusalText(r, t, harness = 'the CLI') {
  const code = r && r.code;
  if (code === 'throttled') return t('Asked less than a minute ago — try again in {s} s', { s: Math.max(1, Math.ceil(((r && r.retryInMs) || 0) / 1000)) });
  if (code === 'daily-bound') {
    const ms = Math.max(0, (r && r.retryInMs) || 0), n = (r && r.asked) || 24;
    return ms < 3600 * 1000 ? t('Asked {n} times in 24 hours — the next ask is possible in {m} min', { n, m: Math.max(1, Math.ceil(ms / 60000)) })
      : t('Asked {n} times in 24 hours — the next ask is possible in {h} h', { n, h: Math.ceil(ms / 3600000) });
  }
  if (!r || !code) return t('{harness} did not answer', { harness }); // no answer at all: its own sentence, never an English placeholder
  if (code === 'human_only' || code === 'cross_site' || code === 'no-press' || code === 'press-not-for-this' || code === 'press-expired') return t('Only a person on this page can ask {harness} for its models', { harness });
  if (code === 'no-report') return t('This menu is not {harness}’s own list', { harness });
  if (code === 'unknown-account' || code === 'unknown') return t('That account is no longer here');
  if (code === 'other-machine') return t('That machine’s {harness} is not read yet', { harness });
  return t('{harness} could not be asked ({code})', { harness, code: String(code) });
}
/** A menu's rows as drawn — a redraw is skipped when the answer changed nothing (an open native menu is never rebuilt for nothing). A
 *  row's words say which program names it (value-words.js modelLabelWords), so that program is signed too (round 422). */
export const rowsSig = (ans) => JSON.stringify([!!(ans && ans.open), !!(ans && ans.empty), ((ans && ans.models) || []).map((m) => [m.id, m.label || '', ...(m.named ? [m.named.cli || '', ...(m.named.asked ? ['asked'] : [])] : []), ...(m.stated ? [m.stated, m.resolves || ''] : [])])]);
