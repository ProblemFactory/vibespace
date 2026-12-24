// THE SENTENCE WHERE A PERMISSION MODE IS PICKED (row B-4492, 主开发 r16920 / r16952): the start's extra arguments name one too, so the pick is not what the program starts in. Which arguments do that:
// src/mode-args.js, by the program's own row. Nothing is changed here: the page only says what they do. WHERE A PICK MADE BY HAND IS THE STRICTER ONE they give way to it (`givesWay`, the rule the hub's starts go by), and nothing is said.
import { splitExtraArgs, modeArgsIn, givesWay } from '../mode-args.js';   // the ONE split of a person's extra arguments, the create's own, and what they name
import { capsOf } from '../backend-caps.js';
import { permissionModeWords } from './permission-mode-labels.js';
import { BACKEND_META, settingsPrefixFor } from './agent-meta.js';
import { joinSentences } from './browser-exit-words.js';
import { t } from './i18n.js';

const rowOf = (backend) => capsOf(backend).modeArgs;
/** → what `args` name for a start of this program beside `picked` (src/mode-args.js modeArgsIn), or null: nothing, or that very mode. Two words that read the same are one mode (Claude's `manual` is its `default`);
 *  `hand` = the pick was made by hand, `pick` = what was picked by hand beside it (Codex: its sandbox, its approval), `fence` = false: Codex's sandbox does not work where it starts (its terminal then runs as under the widest mode, so nothing gives way), `own` = the instance's own arguments (what stands in `args` alone was typed for this conversation, and stays) · `mode` = '' also for a word that is none of the program's modes (its own refusal of it is not guessed here) */
function beside(args, backend, { terminal = false, picked = '', hand = false, own = args, pick = null, fence = true } = {}) {
  const row = rowOf(backend), words = splitExtraArgs(args), p = picked || (row || {}).none || '', x = modeArgsIn(row, words, { terminal, picked: p }); if (!x || x.same) return null;
  if (hand && givesWay({ row, order: capsOf(backend).modeOrder, words, own: splitExtraArgs(own), hand: picked || row.asks || '', terminal, pick, fence })) return null;
  const runs = x.mode ? permissionModeWords(backend, x.mode, t) || '' : '';
  return runs && p && runs === permissionModeWords(backend, p, t) ? null : { runs, args: x.args, picked: p };
}
const defaultsOf = (settings, backend) => settings?.get?.(`${settingsPrefixFor(backend)}.defaultExtraArgs`);

/** WHERE A PICK IS FOR A START WITH THE INSTANCE'S ARGUMENTS: the session's own parameters, Settings, a restart that asks for a mode. '' = nothing to say. Said of «a start with» them, not of every one: one that an automation
 *  key opened carries none, nor does its restart. Where nobody knows which of the two the program goes by, or nothing is picked beside them (Antigravity then goes on in the mode the conversation had), no mode is claimed */
export function defaultArgsSay(settings, backend, o = {}) {
  const x = beside(defaultsOf(settings, backend), backend, o); if (!x) return '';
  if (!x.runs) return x.picked ? t('Default extra args name a permission mode too ({args}): a start may not run in the one picked here.', { args: x.args }) : t('Default extra args name a permission mode ({args}).', { args: x.args });
  return x.picked ? t('A start with the default extra args runs in the permission mode “{mode}”, not in the one picked here.', { mode: x.runs }) : t('A start with the default extra args runs in the permission mode “{mode}”.', { mode: x.runs });
}
/** …and AT A RUNNING CHAT'S CHIP: a press moves the program that runs, and only a start with those arguments goes by them (never «the next start»: a restart of a run whose own start left them out, or that a key opened, goes without them), over a mode that is no stricter than theirs or that nobody picked by hand. (Antigravity's press IS
 *  such a start: its wrapper starts the program anew.) Said where the menu has such a mode at all, or where the one the next start goes by (`picked`: the one saved as picked by hand, `hand`, else the one in force) is one; beside a «never ask» every other one is the stricter, and
 *  holds once it is picked here */
export function chipArgsSay(settings, backend, { picked = '', hand = false } = {}) {
  const args = defaultsOf(settings, backend), x = beside(args, backend), falls = (o) => !!beside(args, backend, o);
  if (!x || !(falls({ picked, hand }) || (BACKEND_META[backend]?.permissionModes || []).some((mode) => falls({ picked: mode, hand: true })))) return '';
  return x.runs ? t('A start with the default extra args runs in the permission mode “{mode}”, unless a stricter one is picked here.', { mode: x.runs })
    : t('Default extra args name a permission mode too ({args}): the agent may go on in that one, unless a stricter one is picked here.', { args: x.args });
}
/** THE NEW SESSION FORM: its own field holds the arguments of this start (filled from the instance's, and a person may change it); a later start of the conversation takes the instance's again, so where those say another
 *  thing it is said behind (a terminal's pick is not saved with it, so nothing gives way to it later). Of the pick nothing is promised for later: a restart goes on in the mode the run was in. A ROW PUT ON «DEFAULT» BY HAND IS A PICK
 *  (r15159, 主开发 r17192): the arguments that name a mode give way to it, where the same row untouched starts in theirs. So this one says what it does, in place of the line that goes; that it ASKS FIRST only where that mode asks
 *  before it acts (主开发 r17225): Codex's own default changes the files of its folder and runs commands in its sandbox without a question, but with the approval `untrusted` picked beside the row */
export function formArgsSay(settings, { args = '', backend = 'claude', picked = '', hand = false, terminal = false, pick = null, fence = true } = {}) {
  const own = defaultsOf(settings, backend) || '', o = { terminal, picked, pick, fence }, now = beside(args, backend, { ...o, hand, own }), later = beside(own, backend, { ...o, hand: hand && !terminal }), row = rowOf(backend),
    out = hand && !picked && row ? givesWay({ row, order: capsOf(backend).modeOrder, words: splitExtraArgs(args), own: splitExtraArgs(own), hand: row.asks || '', terminal, pick, fence }) : null,
    first = now ? thisStart(now) : out ? putBack(out, !row.halves || (pick || {}).approval === 'untrusted') : '';
  if (!later || (now && (later.args === now.args || (later.runs && later.runs === now.runs)))) return first;
  const then = later.runs ? t('A later start, with the default extra args, runs in the permission mode “{mode}”.', { mode: later.runs })
    : later.picked ? t('Default extra args name a permission mode too ({args}): a later start may not run in the one picked here.', { args: later.args }) : defaultArgsSay(settings, backend, o);
  return first ? joinSentences(first, then) : then;
}
function putBack({ left: args }, asks) {
  return asks ? t('“Default” was picked here by hand: this start asks first, and the additional arguments that name a permission mode ({args}) are left out of it.', { args })
    : t('“Default” was picked here by hand: the additional arguments that name a permission mode ({args}) are left out of this start.', { args });
}
function thisStart(x) {
  if (!x.runs) return x.picked ? t('The additional arguments name a permission mode too ({args}): it may not start in the one picked here.', { args: x.args }) : t('The additional arguments name a permission mode ({args}).', { args: x.args });
  return x.picked ? t('With these additional arguments it starts in the permission mode “{mode}”, not in the one picked here.', { mode: x.runs }) : t('With these additional arguments it starts in the permission mode “{mode}”.', { mode: x.runs });
}

/** SETTINGS: the rows whose sentence this is, a program's default permission mode, and the default arguments beside it that it reads */
const settingRows = () => Object.keys(BACKEND_META).filter((b) => capsOf(b).modeArgs).map((b) => ({ backend: b, mode: `${settingsPrefixFor(b)}.defaultPermissionMode`, args: `${settingsPrefixFor(b)}.defaultExtraArgs` }));
export const modeArgsRows = () => settingRows().flatMap((r) => [r.mode, r.args]);
export function settingModeArgs(settings, key) {
  const row = settingRows().find((r) => r.mode === key);
  if (!row) return '';
  return defaultArgsSay(settings, row.backend, { terminal: true, picked: settings.get(key) || '' });
}
