// PERMISSION MODES IN PLAIN WORDS (lane L, 2026-09-25 — the naive-user study:
// the New Session dialog listed raw protocol values — "bypassPermissions",
// "dontAsk", "acceptEdits" — to people who had never seen the CLI). PURE:
// imports nothing; `t` is injected (the literal t() calls below, with their English strings, are what
// scripts/i18n-extract.mjs reads). The VALUES stay the protocol strings the
// CLI takes (`--permission-mode <value>`); only the text a person reads
// changes, and it keeps the raw value as a hint after a middle dot, so the
// words a manual or an error message uses can still be matched.

/** PLAN, SAID TRULY (row B-11ef, by the vendors' own pages, read 2026-12-28): Claude Code holds back the edits of its file tools until a person approves, but a command that runs meanwhile, let through by its
 *  own check, can change files; OpenCode's plan edits no project file, and its commands go by their own rules; Antigravity's is an instruction put before the message, and the rules of its tools stay as they are.
 *  None of them «changes nothing». Codex has no such mode here: «Read only» is a sandbox, which does */
/** The human words for one mode, or null when the mode is not one we know
 *  (a newer CLI's mode is shown by its raw value, never hidden). */
export function permissionModeWords(backend, value, t) {
  const v = String(value == null ? '' : value);
  if (backend === 'codex') {
    switch (v) {
      case '': case 'default': return t('Default — work in the folder, ask for more');   // `default` = the program's own word for none picked (harness-settings `builtIn`)
      case 'read-only': return t('Read only — change nothing');
      case 'safe-yolo': return t('Work freely, ask only when something fails');
      case 'yolo': return t('Never ask (full access)');
      default: return null;
    }
  }
  if (backend === 'opencode') {
    switch (v) {
      case '': return t('Default');
      case 'build': return t('Build — make changes');
      case 'plan': return t('Plan only — proposes before it edits; a command can still change files');
      default: return null;
    }
  }
  if (backend === 'antigravity') { // agy 1.4.3: --mode accept-edits|auto|plan, bypass = --dangerously-skip-permissions
    switch (v) {
      // B-2063: the vendor's 1.5.7 made Auto the mode of a start with none SAVED in agy's own settings (a saved one wins), where Auto
      // is available (scripts/fixtures/antigravity-changes-1.6.1.json `unpickedMode`). We still send no --mode for this row
      case '': case 'default': return t('Default (your saved Antigravity mode, else Auto where available)');   // `default` = the bar's word for none picked, none named yet
      case 'accept-edits': return t('Edit files freely, ask before commands');
      case 'auto': return t('Auto — a safety check decides');
      case 'plan': return t('Plan only — proposes before it edits; a command can still change files');
      case 'bypassPermissions': return t('Never ask (full access)');
      default: return null;
    }
  }
  switch (v) { // claude
    case '': return t('Default (Claude Code’s own setting)');
    case 'default': case 'manual': return t('Ask before acting'); // 2.1.281's --help lists `manual`, which the CLI maps to `default`
    case 'acceptEdits': return t('Edit files freely, ask before commands');
    case 'auto': return t('Auto — a safety check decides');
    case 'bypassPermissions': return t('Never ask (full access)');
    case 'dontAsk': return t('Never ask — refuse what is not pre-approved');
    case 'plan': return t('Plan only — proposes before it edits; a command can still change files');
    default: return null;
  }
}

/** The option text: the words, then the raw value as a hint ("Ask before acting · default");
 *  the empty value has no raw spelling; an unknown value is its raw spelling. */
export function permissionModeLabel(backend, value, t) {
  const v = String(value == null ? '' : value);
  const words = permissionModeWords(backend, v, t);
  if (!words) return v || t('Default');
  return v ? `${words} · ${v}` : words;
}


/** A mode that lets the agent act with NO confirmation at all — the menu draws it in the warning colour. */
export function permissionModeDanger(backend, value) {
  const v = String(value == null ? '' : value);
  if (backend === 'antigravity' && v === 'always-proceed') return true;   // the CLI's own name for it, said at a start with no mode picked (B-2063 A)
  return backend === 'codex' ? v === 'yolo' : v === 'bypassPermissions';
}

/** Options for a select: [{value, label}] in the given order. */
export function permissionModeOptions(backend, values, t) {
  return (values || []).map((value) => ({ value, label: permissionModeLabel(backend, value, t) }));
}
