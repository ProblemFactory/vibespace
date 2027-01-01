// PERMISSION MODES IN PLAIN WORDS (lane L, 2026-09-25 — the naive-user study:
// the New Session dialog listed raw protocol values — "bypassPermissions",
// "dontAsk", "acceptEdits" — to people who had never seen the CLI). PURE;
// `t` is injected. The words themselves stand in ONE table for every door, the settings' options and the badge too
// (src/harness-settings-words.js PERMISSION_MODE_WORDS, 主开发 r19954). The VALUES stay the protocol strings the
// CLI takes (`--permission-mode <value>`); only the text a person reads
// changes, and it keeps the raw value as a hint after a middle dot, so the
// words a manual or an error message uses can still be matched.
import { PERMISSION_MODE_WORDS, MODE_NOTES } from '../harness-settings-words.js';

const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
/** The human words for one mode, or null when the mode is not one we know
 *  (a newer CLI's mode is shown by its raw value, never hidden). A record that names no program of the table is Claude's. */
export function permissionModeWords(backend, value, t) {
  const v = String(value == null ? '' : value), rows = PERMISSION_MODE_WORDS[own(PERMISSION_MODE_WORDS, String(backend)) ? backend : 'claude'];
  const words = own(rows, v) ? rows[v][0] : null;
  return words ? t(words) : null;
}

/** The option text: the words, then the raw value as a hint ("Ask every time · default");
 *  the empty value has no raw spelling; an unknown value is its raw spelling. */
export function permissionModeLabel(backend, value, t) {
  const v = String(value == null ? '' : value);
  const words = permissionModeWords(backend, v, t);
  if (!words) return v || t('Default');
  return v ? `${words} · ${v}` : words;
}

/** What is said of a mode beside its sentence, in the line a pointer brings; '' = nothing. By the program's own public page alone (MODE_NOTES) */
export function permissionModeNote(backend, value, t) {
  const rows = own(MODE_NOTES, String(backend)) ? MODE_NOTES[backend] : null, v = String(value == null ? '' : value);
  return rows && own(rows, v) ? t(rows[v]) : '';
}

/** A mode that lets the agent act with NO confirmation at all — the menu draws it in the warning colour. */
export function permissionModeDanger(backend, value) {
  const v = String(value == null ? '' : value);
  if (backend === 'antigravity' && v === 'always-proceed') return true;   // the CLI's own name for it, said at a start with no mode picked (B-2063 A)
  return backend === 'codex' ? v === 'yolo' : v === 'bypassPermissions';
}

/** Options for a select: [{value, label, title?}] in the given order. */
export function permissionModeOptions(backend, values, t) {
  return (values || []).map((value) => { const title = permissionModeNote(backend, value, t); return { value, label: permissionModeLabel(backend, value, t), ...(title ? { title } : {}) }; });
}
