'use strict';
// HARNESS SETTINGS — THE DECLARED TABLES (docs/design-harness-settings.zh.md
// §2, 2026-09-20). PURE: imports nothing, so the SAME file is bundled into the
// browser (settings-schema.js derives its Claude/Codex/OpenCode sections from
// it), required by the server (harnessSetting()/the config plan) and carried
// by the daemon bundle. CJS on purpose — the backend-caps.js pattern.
//
// THE WORDS LIVE APART (B-82b8, 主开发 r654): every word a PERSON reads about a built-in row — the table's category, a row's
// label, description and details, its options' labels and the apply note (`how`) — lives in src/harness-settings-words.js,
// keyed by the row's own name. THIS file keeps what a machine acts on (keys, types, defaults, options' values, the apply road),
// and the device agent's bundle never loads the words (test-architecture §107). The browser's settings-schema.js and the hub's
// conversation-ops.js read the table JOINED to its words (withWords) — the same shape this table had before; checkTable judges a
// built-in table here with `wordsApart`, and the words' own census (wordsCensus, test-harness-contract) names a row with no words
// or words with no row. A CONTRIBUTED harness's table still carries its words inline (it arrives whole on /api/home).
//
// ONE table per harness: `{ prefix, category, files, rows }`. A ROW is pure
// data (no functions — the table must survive a JSON round trip, because a
// contributed harness sends its table over /api/home). Its persisted settings
// path is `${prefix}.${key}` — EXACTLY today's spelling, so data/settings.json
// needs no migration and an older bundle's tab reads the same key.
//
// `apply` is a CLOSED tagged union (APPLY_KINDS):
//   {kind:'spawn', how, via?, live?, mode?}   (`how`: in the words module for a built-in row)
//       consumed by adapter.buildSessionArgs — through `opts.settings.<key>`
//       by default, or through the named top-level option field when `via` is
//       set (model/effort/permissionMode/extraArgs/outputStyle ride the resume
//       ladder in ws-create and arrive as explicit fields). `how` is DISPLAY
//       TEXT ONLY: whether the value becomes argv, env or inline --settings JSON
//       is the adapter's business (codex effort is env in chat and `-c` in a
//       terminal — declaring the transport would be a lie). `live` names the
//       adapter VERB the server calls on every running chat session of that
//       harness when the value changes (formatSetFallbackPolicy). `mode`
//       restricts the spawn to one session mode (tuiRenderer: terminal only).
//       test-harness-contract drives EVERY spawn row through the adapter and
//       fails a row nobody consumes.
//   {kind:'server', how}
//       read by VibeSpace at a decision point through harnessSetting(); no
//       applier.
//   {kind:'cli-config', file, path, off, onUninstall}
//       written INTO the harness's own config file (`file` = an id in
//       `files`; `path` = the key path — json: nested keys; toml: [section,key]
//       or [key]). A value that coerces to `off` means "leave the CLI's own
//       value alone" — not written, never deleted. `onUninstall:'keep'` = an
//       agent-tools uninstall never touches it (the retention a user asked for
//       is not "our entry").
//
// (B-82b8: the EXTRACTION MARKER `t` and every word it marked moved to src/harness-settings-words.js with them.)

const APPLY_KINDS = Object.freeze(['spawn', 'server', 'cli-config']);
const ROW_TYPES = Object.freeze(['boolean', 'number', 'string', 'text', 'enum']);
const FILE_FORMATS = Object.freeze(['json', 'toml']);
const SPAWN_MODES = Object.freeze(['chat', 'terminal']);
const ON_UNINSTALL = Object.freeze(['keep', 'strip']);
// `chip` (row B-8a5c): the row a chip of the chat's status bar has a door to — 'context' = the context chip's panel ends with
// this row's present value and opens Settings on it (settings-schema.js chipSettingOf). At most one row of a table a chip.
const ROW_CHIPS = Object.freeze(['context']);
const MAX_ROWS = 50;
const KEY_RE = /^[a-zA-Z][a-zA-Z0-9]*$/;
const PREFIX_RE = /^[a-z][a-z0-9-]*$/;
const TOML_BARE_RE = /^[A-Za-z0-9_-]+$/;

// THE KEY IS A LEGACY SPELLING, THE FEATURE IS NOT (owner ruling 2026-09-08):
// auto-resume is generic (every harness that can classify a limit and restart
// a turn), so its instance default is NOT a row of the claude table — it stays
// a hand-written row in settings-schema.js under the persisted key it has
// always had (renaming a persisted key is a migration, and every per-session
// override is recorded against this one). Its category is Spending since
// 2.369.202 (it starts billed turns); test-architecture 46c pins the KEY,
// never the category. The server reads it by
// THIS name so no server file spells a `claude.` literal (test-architecture's
// literal-id census).
const GENERIC_LEGACY_KEYS = Object.freeze({ autoResumeOnLimit: 'claude.autoResumeOnLimit' });

const HARNESS_SETTINGS = {
  claude: {
    prefix: 'claude',
    // The CLI config files VibeSpace may WRITE (display facts only here —
    // `rel` under $HOME + format; the descriptor's `configFiles.<id>` object
    // is DERIVED from this entry (harness-config.cliConfigFile) and adds the
    // resolver + createIfMissing, so the path is spelled ONCE).
    files: {
      settings: { rel: ['.claude', 'settings.json'], format: 'json' },
    },
    rows: [
    {
      key: "outputStyle",
      type: "enum", default: "",
      options: [
        { value: "" },
        { value: "Concise" },
        { value: "Explanatory" },
        { value: "Learning" },
        { value: "Proactive" },
      ],
      apply: { kind: 'spawn', via: 'outputStyle' },
    },
    {
      key: "defaultModel",
      type: "enum", default: "", combobox: true,
      options: [
        { value: "" },
        { value: "fable" },
        { value: "fable[1m]" },
        { value: "opus" },
        { value: "opus[1m]" },
        { value: "sonnet" },
        { value: "sonnet[1m]" },
        { value: "haiku" },
      ],
      apply: { kind: 'spawn', via: 'model' },
    },
    {
      key: "defaultPermissionMode",
      type: "enum", default: "",
      options: [
        { value: "" },
        { value: "auto" },
        { value: "bypassPermissions" },
        { value: "plan" },
        { value: "acceptEdits" },
      ],
      apply: { kind: 'spawn', via: 'permissionMode', builtIn: 'default', builtInAlso: 'manual' },   // `builtIn`: the word that NAMES the row's empty option at a start (a harness without one takes none); `builtInAlso`: its program's other word for it, only ever read
    },
    {
      key: "defaultEffort",
      type: "enum", default: "", combobox: true,
      options: [
        { value: "" },
        { value: "low" },
        { value: "medium" },
        { value: "high" },
        { value: "max" },
      ],
      apply: { kind: 'spawn', via: 'effort' },
    },
    {
      key: "defaultExtraArgs",
      type: "text", default: "",
      tier: 'advanced',
      apply: { kind: 'spawn', via: 'extraArgs' },
    },
    {
      key: "disableModelFallback",
      type: "boolean", default: false,
      apply: { kind: 'spawn', live: 'formatSetFallbackPolicy' },
    },
    // CLAUDE CODE'S OWN "WAIT FOR THE RESET, THEN CONTINUE" (owner ruling
    // 2026-09-22). The 2.1.280 binary declares `autoContinueAtUsageLimit` in
    // its settings schema ("When a claude.ai usage limit stops your session,
    // wait for the limit to reset and continue the task automatically. When
    // off, the limit dialog offers the wait as a choice instead.") and reads it
    // from policySettings > flagSettings > userSettings only (`$x`/`D7`, list
    // `["policySettings","flagSettings","userSettings"]`) — so the inline
    // `--settings` JSON IS a real layer for it, and a project/local settings
    // file is not. Absent everywhere ⇒ the CLI treats it as ON
    // (`SWt(e){return jmt()??e==="absent"}`) behind its `tengu_marble_heron`
    // flag — BUT it only ever arms in an INTERACTIVE launch (stdout a TTY):
    // chat sessions (piped stdout on every transport) never run it, so there
    // VibeSpace's auto-resume is the only producer and this row changes
    // nothing; terminal sessions (a real pty) did run it, and it was their
    // ONLY automatic continue. Default OFF = the owner's ruling: the CLI's
    // continue is a turn nobody typed that no spend ceiling bounds, so a
    // terminal session now stops at the wall and waits for the user. The
    // adapter spawns `--settings {"autoContinueAtUsageLimit":false}` on every
    // claude session (a missing settings bag is treated as off too). ON =
    // leave Claude Code's own setting alone (nothing passed).
    {
      key: "autoContinueAtUsageLimit",
      type: "boolean", default: false,
      apply: { kind: 'spawn' },
    },
    // VIBESPACE'S OWN AGENT TOOLS NEVER ASK PER COMMAND (lane L, 2026-09-25 —
    // the naive-user study: 7–15 "Permission: Bash" cards per browser task in
    // the default permission mode). ON = every claude spawn carries allow rules
    // for VibeSpace's own tools in its inline --settings (the CLI's flagSettings
    // layer: nothing is written to ~/.claude/settings.json). The table, the
    // measured rule spelling and the held verbs: src/agent-tool-rules.js.
    {
      key: "allowAgentTools",
      type: "boolean", default: true,
      apply: { kind: 'spawn' },
    },
    {
      key: "transcriptRetentionDays",
      type: "number", default: 36500, min: 0, max: 36500, step: 30,
      tier: 'advanced',
      apply: { kind: 'cli-config', file: 'settings', path: ['cleanupPeriodDays'], off: 0, onUninstall: 'keep' },
    },
    {
      key: "brief",
      type: "boolean", default: false,
      apply: { kind: 'spawn' },
    },
    {
      key: "systemPromptSnapshot",
      type: "enum", default: "",
      options: [
        { value: "" },
        { value: "on" },
        { value: "off" },
      ],
      tier: 'advanced',
      apply: { kind: 'spawn' },
    },
    {
      key: "excludeDynamicSystemPromptSections",
      type: "boolean", default: false,
      tier: 'advanced',
      apply: { kind: 'spawn' },
    },
    {
      key: "autocompact",
      type: "enum", default: "", combobox: true,
      options: [
        { value: "" },
        { value: "auto" },
        { value: "100k" },
        { value: "200k" },
        { value: "400k" },
        { value: "500k" },
        { value: "1m" },
      ],
      tier: 'advanced',
      chip: 'context',
      apply: { kind: 'spawn' },
    },
    {
      key: "tuiRenderer",
      type: "enum", default: "",
      options: [
        { value: "" },
        { value: "fullscreen" },
        { value: "classic" },
      ],
      tier: 'advanced',
      apply: { kind: 'spawn', mode: 'terminal' },
    },
    // THE ENTRY LABEL (主开发 r4483, the owner's word, 2026-11-25): the name a CHAT-mode Claude start's CLI reports on its
    // requests (CLAUDE_CODE_ENTRYPOINT — the CLI keeps a value already set). ONE stored string (a combobox, like defaultModel):
    // off (the default) = nothing passed, the CLI's own label; vibespace = ours; a TYPED name (Custom…) judged by the vendor's
    // naming rule (src/claude-entry-label.js nameVerdict) — a refused name passes NOTHING. NO «cli» option, and a typed cli is
    // refused (the CLI rewrites cli to sdk-cli on a non-interactive start). Chat only: a terminal start is the CLI's interactive
    // start, whose own label (cli) is the true one. A running conversation takes a change at its next start. `fact`: the
    // Settings window draws the verdict of the stored value under the row (src/lib/entry-label-words.js).
    {
      key: "entryLabel",
      type: "enum", default: "off", combobox: true,
      options: [
        { value: "off" },
        { value: "vibespace" },
      ],
      fact: 'entry-label',
      apply: { kind: 'spawn', mode: 'chat' },
    },
    // KEEP THE CLI'S RECORD OF WHAT A BASH COMMAND CHANGED (B-0a39, the owner's word of 2026-12-08, 主开发 r10314): off (the default)
    // = every claude start, chat and terminal, carries the CLI's own switch at 0 (src/adapters/claude-code.js BASH_EDIT_DIFF_VAR):
    // no copies of the project's uncommitted files are made in its temp folder. On = nothing is passed — the CLI's own default and a
    // person's own bashEditDiffEnabled stand. A running conversation keeps what it was started with.
    // ⇒ docs/kb-file-structure.md ### src/agent-env.js «What a Claude conversation is handed after the sanitize»
    {
      key: "keepBashEditDiff",
      type: "boolean", default: false,
      tier: 'advanced',
      apply: { kind: 'spawn' },
    },
    ],
  },
  codex: {
    prefix: 'codex',
    when: { harness: 'codex' }, // the whole section only where that CLI is installed (settings-view.js)
    files: {
      hooks: { rel: ['.codex', 'hooks.json'], format: 'json' },
      // ~/.codex/config.toml — WRITABLE since 2.369.123 (owner D4: build the
      // TOML writer now) through the comment-and-format-preserving minimal
      // setter in src/harness-config.js (set/replace one `key = value` under a
      // `[section]`, or the dotted `section.key = value` spelling when the file
      // already uses it; refuses by name inline tables, arrays of tables,
      // multi-line strings and anything its conservative tokenizer cannot read).
      config: { rel: ['.codex', 'config.toml'], format: 'toml' },
    },
    rows: [
    {
      key: "outputStyle",
      type: "enum", default: "",
      options: [
        { value: "" },
        { value: "none" },
        { value: "friendly" },
        { value: "pragmatic" },
      ],
      apply: { kind: 'spawn', via: 'outputStyle' },
    },
    {
      key: "limitResetCredit",
      type: "enum", default: "off",
      // THREE MODES (docs/design-reset-credits.zh.md §3, owner 2026-09-22):
      // automatic consumption is NEVER the default. `ask` files ONE For-you
      // decision per limit event when the verdict (src/reset-credit.js) says a
      // credit is worth it; `auto` consumes it through the spend ceiling. WHEN
      // is the pure verdict's call and the ladder forks by warmth (a warm
      // conversation tries the credit before a pool switch, a cold one after).
      // The claude table has NO such row: Claude Code offers only the
      // interactive /limit-reset, and this table cannot express a declared-but-
      // disabled row (a row here is a working control — the "only working
      // code" settings law).
      options: [
        { value: "off" },
        { value: "ask" },
        { value: "auto" },
      ],
      apply: { kind: 'server' },
    },
    {
      key: "defaultModel",
      type: "enum", default: "", combobox: true,
      options: [
        { value: "" },
        { value: "gpt-6-astra" },
      ],
      apply: { kind: 'spawn', via: 'model' },
    },
    {
      key: "defaultPermissionMode",
      type: "enum", default: "",
      options: [
        { value: "" },
        { value: "read-only" },
        { value: "safe-yolo" },
        { value: "yolo" },
      ],
      apply: { kind: 'spawn', via: 'permissionMode', builtIn: 'default' },
    },
    {
      key: "defaultEffort",
      type: "enum", default: "",
      options: [
        { value: "" },
        { value: "minimal" },
        { value: "low" },
        { value: "medium" },
        { value: "high" },
        { value: "xhigh" },
      ],
      apply: { kind: 'spawn', via: 'effort' },
    },
    {
      key: "contextWindow",
      type: "enum", default: "", combobox: true,
      options: [
        { value: "" },
        { value: "500k" },
        { value: "872k" },
      ],
      tier: 'advanced',
      fact: 'codex-window',
      chip: 'context',
      apply: { kind: 'spawn' },
    },
    {
      key: "defaultExtraArgs",
      type: "text", default: "",
      tier: 'advanced',
      apply: { kind: 'spawn', via: 'extraArgs' },
    },
    {
      // THE ONE MANAGED config.toml ROW (2.369.123) — the codex analogue of
      // claude.transcriptRetentionDays. EVIDENCE, codex-cli 0.154.0 (the
      // installed binary, `strings -n 6` over
      // vendor/x86_64-unknown-linux-musl/bin/codex): the resolved-config
      // template embeds
      //     [history]
      //     persistence = "save-all"
      // five times (each right after `project_root_markers = [".git"]`), the
      // config struct is named `HistoryPersistence`, and the runtime message
      // "(Session persistence is disabled; cannot …" is the `none` branch —
      // with persistence "none" codex writes NO rollout, and VibeSpace's
      // history for that machine is empty. Default 'save-all' = VibeSpace
      // ENFORCES that rollouts persist; '' = leave config.toml alone (off).
      key: 'historyPersistence',
      type: 'enum', default: 'save-all',
      options: [
        { value: '' },
        { value: 'save-all' },
        { value: 'none' },
      ],
      apply: { kind: 'cli-config', file: 'config', path: ['history', 'persistence'], off: '', onUninstall: 'keep' },
    },
    ],
  },
  opencode: {
    prefix: 'opencode',
    when: { harness: 'opencode' }, // the whole section only where that CLI is installed (settings-view.js)
    files: {},
    rows: [
    {
      key: "defaultModel",
      type: "enum", default: "", combobox: true,
      options: [
        { value: "" },
      ],
      apply: { kind: 'spawn', via: 'model' },
    },
    {
      key: "defaultPermissionMode",
      type: "enum", default: "",
      options: [
        { value: "" },
        { value: "build" },
        { value: "plan" },
      ],
      apply: { kind: 'spawn', via: 'permissionMode' },
    },
    {
      key: "defaultExtraArgs",
      type: "text", default: "",
      tier: 'advanced',
      apply: { kind: 'spawn', via: 'extraArgs' },
    },
    ],
  },
  // Antigravity CLI (`agy`, lane antigravity-harness). The flags are agy 1.4.3's own (--help, measured): --model takes
  // a slug (`agy models` lists them once signed in; an unknown one is refused, never swapped), --effort
  // low|medium|high|xhigh|max, --mode accept-edits|auto|plan, --dangerously-skip-permissions. A change on a running
  // chat restarts agy on the same conversation (its stream has no switch verb).
  antigravity: {
    prefix: 'antigravity',
    when: { harness: 'antigravity' }, // the whole section only where that CLI is installed (settings-view.js)
    files: {
      hooks: { rel: ['.gemini', 'config', 'hooks.json'], format: 'json' },   // its global hooks (antigravity.google/docs/hooks): our one entry, in front of its question tool (src/agy-ask.js)
    },
    rows: [
    {
      key: "defaultModel",
      type: "enum", default: "", combobox: true,
      options: [
        { value: "" },
        { value: "gemini-4-carbon-medium" },
        { value: "gemini-4-carbon-high" },
        { value: "gemini-4-carbon-low" },
        { value: "gemini-4-argon-high" },
        { value: "gemini-4-argon-medium" },
        { value: "gemini-3.8-flash-high" },
        { value: "gemini-3.8-flash-medium" },
      ],
      apply: { kind: 'spawn', via: 'model' },
    },
    {
      // Antigravity's own row for its automatic usage reads (lane usage-predict) — told above unsetValue, below the table
      key: "autoUsageReads",
      type: "enum", default: "on", storeDefault: true,
      unsetFollows: { setting: "accounts.onDemandQuotaRefresh", when: "off", value: "off" },
      options: [
        { value: "on" },
        { value: "off" },
      ],
      apply: { kind: 'server' },   // the note a person reads under the row: plain words, through the dictionary
    },
    {
      key: "defaultEffort",
      type: "enum", default: "",
      options: [
        { value: "" },
        { value: "low" },
        { value: "medium" },
        { value: "high" },
        { value: "xhigh" },
        { value: "max" },
      ],
      apply: { kind: 'spawn', via: 'effort' },
    },
    {
      key: "defaultPermissionMode",
      type: "enum", default: "",
      options: [
        { value: "" },
        { value: "accept-edits" },
        { value: "auto" },
        { value: "plan" },
        { value: "bypassPermissions" },
      ],
      apply: { kind: 'spawn', via: 'permissionMode' },
    },
    {
      key: "defaultExtraArgs",
      type: "text", default: "",
      tier: 'advanced',
      apply: { kind: 'spawn', via: 'extraArgs' },
    },
    ],
  },
};

const BUILTIN_PREFIXES = Object.freeze(Object.keys(HARNESS_SETTINGS));

/** The persisted settings path of a row — TODAY's spelling, byte for byte. */
function settingPath(prefix, key) { return `${prefix}.${key}`; }
/** The row of `table` whose key is `key`, or null. */
function rowOf(table, key) {
  if (!table || !Array.isArray(table.rows)) return null;
  return table.rows.find((r) => r && r.key === key) || null;
}
/** Every row of one apply kind. */
function rowsOfKind(table, kind) {
  if (!table || !Array.isArray(table.rows)) return [];
  return table.rows.filter((r) => r && r.apply && r.apply.kind === kind);
}

/** TYPED read of a raw stored value: the row's type decides, the row's default
 *  answers for anything unset/unreadable (the ONE home of every default — the
 *  36500 that used to live twice, in the schema and in server.js). Numbers are
 *  clamped to the row's min/max. An `enum` row's domain IS its options: a
 *  value outside them falls back to the row default (checkTable guarantees the
 *  default is listed) — EXCEPT a `combobox` row, whose options are suggestions
 *  and whose typed value is the point. Validated HERE, at the ONE typed read,
 *  because the old "validated where it becomes an argv token" was only true
 *  of argv: a cli-config row's value became a config-file value with no check
 *  at all, and codex 0.154.0 refuses to load a config.toml whose
 *  `history.persistence` is an unknown variant — POST /api/settings could
 *  write `bogus`, every receipt said ✓ applied, and the prelude fanned it out
 *  to every remote host (2026-09-21 verifier finding). `refusedValue` names
 *  what was dropped so the ORCH half can say so at boot. */
function coerce(row, raw) {
  if (!row) return undefined;
  switch (row.type) {
    case 'boolean':
      return raw === true ? true : raw === false ? false : !!row.default;
    case 'enum': {
      const dflt = String(row.default == null ? '' : row.default);
      if (raw === null || raw === undefined) return dflt;
      const s = String(raw);
      if (row.combobox || !Array.isArray(row.options)) return s;
      return row.options.some((o) => o && o.value === s) ? s : dflt;
    }
    case 'number': {
      if (raw === '' || raw === null || raw === undefined) return row.default;
      const n = Number(raw);
      if (!Number.isFinite(n)) return row.default;
      let v = n;
      if (typeof row.min === 'number' && v < row.min) v = row.min;
      if (typeof row.max === 'number' && v > row.max) v = row.max;
      return v;
    }
    default:
      return raw === null || raw === undefined ? String(row.default == null ? '' : row.default) : String(raw);
  }
}

// ANTIGRAVITY'S OWN ROW FOR ITS AUTOMATIC USAGE READS, antigravity.autoUsageReads (lane usage-predict, 2026-11-16 — the owner
// looked at the quota row and asked «fable是antigravity吗？»: these two reads hung on Claude's row). src/server/cli-usage-door.js
// asks it for the two automatic callers only (the wall read, the after-turn read); a person's Re-check asks no row. Migration
// 2026-11-agy-reads-follow-claude-off (src/server/migrations.js) keeps it off where the shared row was off.
// AN OFF THE PERSON CHOSE SURVIVES EVERY ROAD THAT CAN DROP A KEY (主开发's bounded check U2, 2026-11-16). Two roads drop the
// key after the migration wrote it: a tab open from before the restart saves its whole settings without it, and the import of
// a config exported before the split replaces the settings whole. So the rule holds at the READ (readRow): while the row holds
// NO value, it reads Off when Claude's usage refresh row is Off (`unsetFollows`) — the old law's answer — and the Settings
// window shows the same value by the same rule (src/lib/settings.js get). `storeDefault` tells a person's own choice from an
// absent key: the settings store keeps the row's value even when it equals the default, so a person who picks «Automatically»
// has a stored 'on', which no Claude row overrides. (These words sit here, not in the row: esbuild keeps a comment inside an
// object literal, and the device bundle carries this file — scripts/test-architecture.mjs §107 caps its size.)
// THE CONVERSATION WINDOW ASKED OF CODEX, codex.contextWindow (row B-e670; the owner's word of 2026-12-22, 主开发 r15151). Codex
// starts a conversation with each model's DEFAULT window; its own config key model_context_window asks for another one, and the
// program caps the number at the model's stated maximum (codex-rs model_info.rs with_config_overrides, tag rust-v0.177.3). The
// stored value is one string: '' (the default: NOTHING is passed), one of the two choices, or a typed number of tokens. This
// rule is the ONE reader of it: the Codex adapter puts the number in the start's arguments, the Settings window says the same
// verdict under the row (fact 'codex-window'). A typed value outside 100k … 1000k is refused, never bent: «872» (meant as
// 872k) would be asked for as eight hundred tokens. ⇒ docs/kb-file-structure.md ### src/harness-settings.js
const CODEX_WINDOW_K = Object.freeze({ min: 100, max: 1000 });   // thousands of tokens
/** the number of tokens a stored codex.contextWindow asks for («600k» or «600000»), else null: nothing is passed */
function codexWindowTokens(value) {
  const m = /^(\d{1,7})(k?)$/i.exec(String(value === null || value === undefined ? '' : value).trim());
  if (!m) return null;
  const n = Number(m[1]) * (m[2] ? 1000 : 1);
  return n >= CODEX_WINDOW_K.min * 1000 && n <= CODEX_WINDOW_K.max * 1000 ? n : null;
}

/** THE VALUE OF A ROW NOBODY SET (lane usage-predict, 主开发's U2): a row that declares `unsetFollows: { setting, when,
 *  value }` reads `value` while it holds no value of its own and `read(setting)` answers `when` (an unreadable followed
 *  setting reads `value` too — fail closed); otherwise undefined, and the row's default answers as before. */
function unsetValue(row, read) {
  const f = row && row.unsetFollows;
  if (!f || typeof read !== 'function') return undefined;
  let v; try { v = read(f.setting); } catch { return f.value; }
  return v === f.when ? f.value : undefined;
}
/** THE TYPED READ of one row of `table` through a raw settings reader `read(path)`: coerce over the stored value — and a row
 *  that holds no value and declares `unsetFollows` reads the followed answer first. The server's harnessSetting
 *  (src/server/harness-config-sync.js) and the usage door's own fallback read through here. */
function readRow(table, row, read) {
  const raw = read(settingPath(table.prefix, row.key));
  if (raw === null || raw === undefined) { const u = unsetValue(row, read); if (u !== undefined) return coerce(row, u); }
  return coerce(row, raw);
}

/** The stored value a CLOSED enum row REFUSED (as a string), or null when the
 *  value is listed, the row is a combobox / not an enum, or nothing is set. */
function refusedValue(row, raw) {
  if (!row || row.type !== 'enum' || row.combobox || !Array.isArray(row.options)) return null;
  if (raw === null || raw === undefined) return null;
  const s = String(raw);
  return row.options.some((o) => o && o.value === s) ? null : s;
}

/** Does a coerced value mean "leave the CLI alone" for a cli-config row? */
function isOff(row, value) {
  if (!row || !row.apply || row.apply.kind !== 'cli-config') return false;
  return value === row.apply.off;
}

const isPlainObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
function hasFunctionDeep(v, depth = 0) {
  if (typeof v === 'function') return true;
  if (depth > 6 || !v || typeof v !== 'object') return false;
  return Object.values(v).some((x) => hasFunctionDeep(x, depth + 1));
}
function checkRel(rel) {
  if (!Array.isArray(rel) || !rel.length) return 'rel must be a non-empty array of path segments';
  for (const seg of rel) {
    if (typeof seg !== 'string' || !seg) return 'rel has an empty segment';
    if (seg === '..' || seg === '.') return `rel segment ${JSON.stringify(seg)} is not allowed`;
    if (seg.includes('/') || seg.includes('\\') || seg.startsWith('~')) return `rel segment ${JSON.stringify(seg)} must be a bare name (no separators, no ~)`;
  }
  return null;
}

/** THE VALIDATOR (design §2 "校验"). Returns a list of problems — empty means
 *  the table is sound. `ctx` carries what a PURE module cannot see:
 *    settingsPrefix — the descriptor's prefix (must match table.prefix)
 *    configFiles    — the descriptor's file table (a cli-config row's `file`
 *                     must exist there, with the same rel, and be writable)
 *    adapterHas(v)  — does the harness's Adapter implement live verb `v`
 *    contributed    — {id} of a contributed (plugin) harness: the prefix must
 *                     be its own id and never a built-in one (§7)
 *  Every refusal names the row and the reason. */
function checkTable(table, ctx = {}) {
  const errs = [];
  if (!isPlainObject(table)) return ['settings table must be an object'];
  if (typeof table.prefix !== 'string' || !PREFIX_RE.test(table.prefix)) errs.push(`prefix must be a lowercase slug (got ${JSON.stringify(table.prefix)})`);
  // B-82b8: a BUILT-IN table's words live apart (src/harness-settings-words.js) — `wordsApart` judges its machine facts only;
  // the words' census judges the words (a contributed table carries its words and is judged whole)
  const words = !ctx.wordsApart;
  if (words && (typeof table.category !== 'string' || !table.category.trim())) errs.push('category must be a non-empty string');
  if (ctx.settingsPrefix !== undefined && table.prefix !== ctx.settingsPrefix) errs.push(`prefix ${JSON.stringify(table.prefix)} does not match the descriptor's settingsPrefix ${JSON.stringify(ctx.settingsPrefix)}`);
  if (ctx.contributed) {
    if (table.prefix !== ctx.contributed.id) errs.push(`a contributed harness may only own its own namespace: prefix must be ${JSON.stringify(ctx.contributed.id)} (got ${JSON.stringify(table.prefix)})`);
    if (BUILTIN_PREFIXES.includes(table.prefix)) errs.push(`prefix ${JSON.stringify(table.prefix)} is a built-in harness namespace`);
  }
  const files = table.files === undefined ? {} : table.files;
  if (!isPlainObject(files)) errs.push('files must be an object of {rel, format}');
  else {
    for (const [id, f] of Object.entries(files)) {
      if (!isPlainObject(f)) { errs.push(`files.${id} must be {rel, format}`); continue; }
      const r = checkRel(f.rel); if (r) errs.push(`files.${id}: ${r}`);
      if (!FILE_FORMATS.includes(f.format)) errs.push(`files.${id}: format must be one of ${FILE_FORMATS.join('|')} (got ${JSON.stringify(f.format)})`);
      if (ctx.configFiles !== undefined) {
        const d = ctx.configFiles && ctx.configFiles[id];
        if (!d) errs.push(`files.${id} is declared in the table but not in the descriptor's configFiles`);
        else if (d.rel !== f.rel) errs.push(`files.${id}: the descriptor's configFiles.${id}.rel is not the table's rel object (one spelling only)`);
      }
    }
  }
  if (!Array.isArray(table.rows)) { errs.push('rows must be an array'); return errs; }
  if (table.rows.length > MAX_ROWS) errs.push(`too many rows (${table.rows.length} > ${MAX_ROWS})`);
  const seen = new Set();
  const chips = new Set();
  table.rows.forEach((row, i) => {
    const at = `row[${i}]${row && row.key ? ' ' + row.key : ''}`;
    if (!isPlainObject(row)) { errs.push(`${at}: must be an object`); return; }
    if (typeof row.key !== 'string' || !KEY_RE.test(row.key)) errs.push(`${at}: key must match ${KEY_RE} (got ${JSON.stringify(row.key)})`);
    else if (seen.has(row.key)) errs.push(`${at}: duplicate key`);
    seen.add(row.key);
    if (hasFunctionDeep(row)) errs.push(`${at}: rows are pure data — a function cannot cross the wire`);
    if (!ROW_TYPES.includes(row.type)) errs.push(`${at}: type must be one of ${ROW_TYPES.join('|')} (got ${JSON.stringify(row.type)})`);
    if (words && (typeof row.label !== 'string' || !row.label)) errs.push(`${at}: label required`);
    if (words && typeof row.description !== 'string') errs.push(`${at}: description required (may be empty)`);
    if (row.scope !== undefined && row.scope !== 'instance') errs.push(`${at}: scope must be 'instance' (v1)`);
    switch (row.type) {
      case 'boolean': if (typeof row.default !== 'boolean') errs.push(`${at}: boolean default required`); break;
      case 'number':
        if (typeof row.default !== 'number' || !Number.isFinite(row.default)) errs.push(`${at}: finite number default required`);
        for (const k of ['min', 'max', 'step']) if (row[k] !== undefined && (typeof row[k] !== 'number' || !Number.isFinite(row[k]))) errs.push(`${at}: ${k} must be a finite number`);
        if (typeof row.min === 'number' && typeof row.max === 'number' && row.min > row.max) errs.push(`${at}: min > max`);
        break;
      case 'enum': {
        if (typeof row.default !== 'string') errs.push(`${at}: enum default must be a string`);
        if (!Array.isArray(row.options) || !row.options.length) errs.push(`${at}: enum needs a non-empty options list`);
        else {
          for (const o of row.options) if (!isPlainObject(o) || typeof o.value !== 'string' || (words && typeof o.label !== 'string')) { errs.push(words ? `${at}: every option is {value, label} (strings)` : `${at}: every option has a string value`); break; }
          if (typeof row.default === 'string' && row.options.every((o) => !o || o.value !== row.default)) errs.push(`${at}: default ${JSON.stringify(row.default)} is not among its options`);
        }
        break;
      }
      default: if (typeof row.default !== 'string') errs.push(`${at}: string default required`);
    }
    if (row.chip !== undefined) {
      if (!ROW_CHIPS.includes(row.chip)) errs.push(`${at}: chip must be one of ${ROW_CHIPS.join('|')} (got ${JSON.stringify(row.chip)})`);
      else if (chips.has(row.chip)) errs.push(`${at}: a second row for the chip ${JSON.stringify(row.chip)} — one row a table`);
      chips.add(row.chip);
    }
    // a row the store keeps at its default when a person picks it, and a row nobody set that follows another (U2 above)
    if (row.storeDefault !== undefined && typeof row.storeDefault !== 'boolean') errs.push(`${at}: storeDefault must be true or false`);
    if (row.unsetFollows !== undefined) {
      const u = row.unsetFollows;
      if (!isPlainObject(u) || typeof u.setting !== 'string' || !u.setting || typeof u.when !== 'string' || typeof u.value !== 'string') errs.push(`${at}: unsetFollows is {setting, when, value} (strings)`);
      else if (row.type === 'enum' && Array.isArray(row.options) && !row.options.some((o) => o && o.value === u.value)) errs.push(`${at}: unsetFollows.value ${JSON.stringify(u.value)} is not among its options`);
      if (row.storeDefault !== true) errs.push(`${at}: a row with unsetFollows needs storeDefault: true — else a person's own pick of the default is stored as no value, and follows`);
    }
    const a = row.apply;
    if (!isPlainObject(a) || !APPLY_KINDS.includes(a.kind)) { errs.push(`${at}: apply.kind must be one of ${APPLY_KINDS.join('|')}`); return; }
    if (a.kind === 'spawn') {
      if (words && (typeof a.how !== 'string' || !a.how)) errs.push(`${at}: apply.how (display text) required`);
      if (a.via !== undefined && (typeof a.via !== 'string' || !KEY_RE.test(a.via))) errs.push(`${at}: apply.via must name a buildSessionArgs option field`);
      if (a.builtIn !== undefined && (typeof a.builtIn !== 'string' || !a.builtIn || !Array.isArray(row.options) || !row.options.some((o) => o && o.value === '') || row.options.some((o) => o && o.value === a.builtIn))) errs.push(`${at}: apply.builtIn is the word for the row's empty option, and none of its other options`);
      if (a.builtInAlso !== undefined && (typeof a.builtInAlso !== 'string' || !a.builtInAlso || !a.builtIn || a.builtInAlso === a.builtIn || !Array.isArray(row.options) || row.options.some((o) => o && o.value === a.builtInAlso))) errs.push(`${at}: apply.builtInAlso is another word for apply.builtIn, and none of the row's options`);
      if (a.mode !== undefined && !SPAWN_MODES.includes(a.mode)) errs.push(`${at}: apply.mode must be ${SPAWN_MODES.join('|')}`);
      if (a.live !== undefined) {
        if (typeof a.live !== 'string' || !KEY_RE.test(a.live)) errs.push(`${at}: apply.live must name an adapter verb`);
        else if (typeof ctx.adapterHas === 'function' && !ctx.adapterHas(a.live)) errs.push(`${at}: live verb ${JSON.stringify(a.live)} is not implemented by the adapter`);
      }
    } else if (a.kind === 'server') {
      if (words && (typeof a.how !== 'string' || !a.how)) errs.push(`${at}: apply.how (who reads it) required`);
    } else {
      const f = isPlainObject(files) ? files[a.file] : null;
      if (typeof a.file !== 'string' || !f) errs.push(`${at}: apply.file ${JSON.stringify(a.file)} is not in the table's files`);
      else {
        if (ctx.configFiles !== undefined) {
          const d = ctx.configFiles && ctx.configFiles[a.file];
          if (!d) errs.push(`${at}: apply.file ${JSON.stringify(a.file)} is not in the descriptor's configFiles`);
          else if (d.writable === false) errs.push(`${at}: ${a.file} (${Array.isArray(d.rel) ? d.rel.join('/') : '?'}) is declared read-only — VibeSpace has no writer for it`);
        }
        if (!Array.isArray(a.path) || !a.path.length || a.path.some((p) => typeof p !== 'string' || !p)) errs.push(`${at}: apply.path must be a non-empty array of key names`);
        else if (f.format === 'toml') {
          if (a.path.length > 2) errs.push(`${at}: a toml path is [section, key] or [key] (got depth ${a.path.length})`);
          if (a.path.some((p) => !TOML_BARE_RE.test(p))) errs.push(`${at}: toml section/key names must be bare (${TOML_BARE_RE})`);
          if (!['string', 'enum', 'boolean', 'number'].includes(row.type)) errs.push(`${at}: the toml writer supports string/boolean/integer values only`);
        }
      }
      if (!('off' in a)) errs.push(`${at}: apply.off (the "leave the CLI alone" value) required`);
      else if (a.off !== null && !['string', 'number', 'boolean'].includes(typeof a.off)) errs.push(`${at}: apply.off must be a primitive`);
      if (!ON_UNINSTALL.includes(a.onUninstall)) errs.push(`${at}: apply.onUninstall must be ${ON_UNINSTALL.join('|')}`);
    }
  });
  return errs;
}
/** checkTable that THROWS (registration paths). */

/** THE CONFIG PLAN (design §6): self-contained, relative paths only, ONE
 *  object every machine applies with the ONE shared applier. Input = one spec
 *  per harness: `{ harness, table, files: { id: {createIfMissing (false|'dir-exists'), hooks?} },
 *  values: { key: raw } }` — the descriptor-side facts (createIfMissing, the
 *  hook events of the file that is ALSO the hook file) come pre-resolved so
 *  this stays pure. A row whose coerced value is its `off` value is NOT in
 *  the plan (not written, never deleted). Files with neither a managed key nor
 *  hooks are omitted. */
function buildConfigPlan(specs) {
  const files = [];
  for (const spec of Array.isArray(specs) ? specs : []) {
    const table = spec && spec.table;
    if (!table || !isPlainObject(table.files)) continue;
    const values = spec.values || {};
    for (const [id, f] of Object.entries(table.files)) {
      const facts = (spec.files && spec.files[id]) || {};
      const set = [];
      for (const row of rowsOfKind(table, 'cli-config')) {
        if (row.apply.file !== id) continue;
        const value = coerce(row, values[row.key]);
        if (isOff(row, value)) continue;
        set.push({ key: row.key, path: [...row.apply.path], value, onUninstall: row.apply.onUninstall });
      }
      const local = facts.hooks && Array.isArray(facts.hooks.local) ? facts.hooks.local.filter((e) => e && typeof e.event === 'string').map((e) => ({ event: e.event, matcher: String(e.matcher || ''), prefilter: e.prefilter ? String(e.prefilter) : null })) : [];   // B-1bdf unit 1: the hub's own hooks
      const hooks = facts.hooks && Array.isArray(facts.hooks.events) && facts.hooks.events.length ? { events: [...facts.hooks.events], ...(local.length ? { local } : {}) } : null;
      const named = facts.named && typeof facts.named === 'object' ? { name: String(facts.named.name || ''), event: String(facts.named.event || ''), script: String(facts.named.script || ''), groups: (facts.named.groups || []).map((g) => ({ ...g })) } : null;   // r19884: a file of named entries (src/harness-config.js registerNamedHook)
      if (!set.length && !hooks && !named) continue;
      // the create rule rides as its closed-set value (false | 'dir-exists' — harness-config.js CREATE_RULES; the legacy
      // `true` is the same rule): an older helper reads it truthy and applies the same rule, a newer one by name
      const createIfMissing = facts.createIfMissing === 'dir-exists' || facts.createIfMissing === true ? 'dir-exists' : false;
      const entry = { harness: spec.harness || table.prefix, id, rel: [...f.rel], format: f.format, createIfMissing, set };
      if (hooks) entry.hooks = hooks;
      if (named) entry.named = named;
      files.push(entry);
    }
  }
  return { v: 1, files };
}
/** Is this a plan this applier understands? (an unknown `v` is refused) */

module.exports = {
  HARNESS_SETTINGS, BUILTIN_PREFIXES, APPLY_KINDS, ROW_TYPES, FILE_FORMATS, SPAWN_MODES, ON_UNINSTALL, MAX_ROWS, GENERIC_LEGACY_KEYS,
  settingPath, rowOf, rowsOfKind, coerce, unsetValue, readRow, refusedValue, isOff, checkRel, checkTable, buildConfigPlan,
  CODEX_WINDOW_K, codexWindowTokens,
};
