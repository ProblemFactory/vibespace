'use strict';
// THE WORDS OF THE DECLARED HARNESS SETTINGS TABLES (B-82b8, 主开发 r654). Every word a PERSON reads about a built-in harness
// setting — its category, label, description, option labels and the apply note (`how`) — lives HERE, keyed by the row's own
// name; src/harness-settings.js keeps what a machine acts on (keys, types, defaults, options' values, the apply road). The
// device agent's bundle never loads this module (test-architecture §107 holds it out of the bundle's inputs): those words are
// shown only by the hub's Settings window. PURE, CJS — the harness-settings.js pattern: the browser's settings-schema.js and the
// hub's conversation-ops.js JOIN a table to its words (`withWords`) and read the joined table as the one table it always was.
// ONE TABLE OWNS EACH FACT: a row's words are found by `HARNESS_SETTINGS_WORDS[prefix].rows[key]`; a row with no words, or words
// with no row, is RED by name (`wordsCensus`, judged by scripts/test-harness-contract.mjs) — never a blank on the Settings screen.
// A CONTRIBUTED harness's table (it arrives on /api/home) carries its words inline, as before; `withWords(table)` of a table this
// module has no words for returns it as it is.
//
// `t` below is only the EXTRACTION MARKER (English-string-as-key): the client re-wraps every label/description/option label
// with the real t() when it derives the schema rows; a `how` in prose is a dictionary entry too (src/lib/cli-config-chips.js
// applyHead: t(how)), a flag, an env name or a file's name has none and stays literal.
const t = (s) => s;
/** …and of a sentence whose {params} are filled where it is read (src/lib/own-mode-row.js) */
const i18nKey = (s) => s;

// THE WORDS OF A PERMISSION MODE, ONE PLACE FOR EVERY DOOR (主开发 r19954). Two modes were both called «Never ask»: the one lets everything through, the other refuses what nobody allowed beforehand, and three people who had never seen
// the page took them for one another. program → the value its CLI takes → [the sentence a person reads where a mode is picked, the badge's short word]. Read by the chat's menu, the New Session form, the cards and the notices
// (src/lib/permission-mode-labels.js), by the badge (src/lib/agent-meta.js permissionModeFaces) and by the options of the settings below; a limit of an automation key reads those. A value with no sentence is no pick: a name that the
// program says of itself. Plain ESM cannot be required by the hub, so the table stands here and not beside its page.
// A MODE HAS ONE NAME (主开发 r19980, by the team page that the owner said yes to on 2027-01-01): the sentence answers «does it ask before it acts», and the badge's short word is a piece of that sentence, in each language. «A safety check
// decides» was understood by one reader of five: it does not ask, and what is risky is stopped.
// PLAN, SAID TRULY (row B-11ef, by the vendors' own pages, read 2026-12-28): Claude Code holds back the edits of its file tools until a person approves, but a command that runs meanwhile, let through by its own check, can change files;
// OpenCode's plan edits no project file, and its commands go by their own rules; Antigravity's is an instruction put before the message, and the rules of its tools stay as they are. None of them «changes nothing». Codex has no such mode
// here: «Read only» is a sandbox, which does
const EDITS = [t("Ask before a command, not before an edit"), 'Ask before a command'], AUTO = [t("Never ask, stop what is risky"), 'Stop what is risky'];
const ASK = [t("Ask every time"), 'Ask every time'], PLAN = [t("Plan only (a command can still change files)"), 'Plan only'];
const ALL = [t("Allow everything, never ask"), 'All allowed'];   // (the one badge that is no piece of its sentence word for word: «Allow all» on the bar was read as a press, so it says a state)
const BEFOREHAND = [t("Only what was allowed beforehand, never ask"), 'Allowed beforehand'];   // (never «refuses everything»: what was allowed beforehand runs as ever)
const PERMISSION_MODE_WORDS = {   // (a badge beside '': of a chat in which none is picked, till its program has said its mode. Codex is handed its `default` by name, and the others' badge of it is «Default»)
  claude: {
    '': [t("Claude Code’s own setting"), 'Own setting'], default: ASK, manual: ASK,   // 2.1.281's --help lists `manual`, which the CLI maps to `default`
    acceptEdits: EDITS, auto: AUTO, bypassPermissions: ALL, dontAsk: BEFOREHAND, plan: PLAN,
  },
  codex: {
    '': [t("Default — work in the folder, ask for more")], default: [t("Default — work in the folder, ask for more"), 'Default'],   // `default` = the program's own word for none picked (harness-settings `builtIn`)
    'read-only': [t("Read only — change nothing"), 'Read only'], 'safe-yolo': [t("Ask only after an error"), 'Only after an error'], yolo: ALL,
  },
  opencode: { '': [t("Default")], build: [t("Build — make changes"), 'Make changes'], plan: PLAN },
  antigravity: {   // agy 1.4.3: --mode accept-edits|auto|plan, bypass = --dangerously-skip-permissions
    // B-2063: the vendor's 1.5.7 made Auto the mode of a start with none SAVED in agy's own settings (a saved one wins), where Auto is available (scripts/fixtures/antigravity-changes-1.6.1.json `unpickedMode`). We still send no --mode for
    // this row (what none saved means is said by OWN_MODE below). `default` = the bar's word for none picked, none named yet
    '': [t("Antigravity’s own setting")], default: [t("Default: Antigravity’s own setting"), 'Default'],
    // its headless chat cannot wait for a yes: a command is left out, and the person is asked behind it; in its terminal it asks first. The sentence is true of both (主开发 r19992), «ask before a command» was not
    'accept-edits': [t("Edit files without asking; a command only with your yes"), 'Command only with your yes'], auto: AUTO, plan: PLAN, bypassPermissions: ALL,
    'request-review': [null, 'Request review'], 'always-proceed': [null, 'All allowed'],   // (the two names that its init says at a start with none picked, B-2063 A)
  },
};
// A PROGRAM'S OWN SETTING SAYS WHICH MODE IT IS NOW (主开发 r19992): «Default» was the first row of the list, and three readers of three asked what that is. The programs whose own setting can be read (`of`: it goes by the conversation's folder, or by
// the account it runs on), what the first row then says (src/lib/own-mode-row.js), and `handed`: an argument that hands the program a settings file of its own, which nobody reads here. `says` = a word of its settings that stands for another thing in
// the table above. `again` = a chat that is taken up again starts in it too, as a new one does (code.claude.com/docs/en/sessions «Permission mode on resume», read 2027-01-01; Antigravity goes on in the conversation's own).
// NONE PICKED THERE is no mode: since 2.1.283 a terminal of Claude Code starts in Auto where it may (code.claude.com/docs/en/permission-modes), Antigravity since 1.5.7 (its saved one: antigravity.google/docs/cli/settings, read 2027-01-01); a chat of Claude Code asks every time, and the hub says that one by its name
const OWN_MODE = {
  claude: { name: 'Claude Code', of: 'folder', handed: ['--settings'], again: true },
  antigravity: { name: 'Antigravity', of: 'account', handed: [], again: false, says: { default: ASK[0], 'always-proceed': ALL[0] } },
};
const OWN_MODE_WORDS = {
  now: i18nKey("{program}’s own setting (now: {mode})"), none: i18nKey("{program}’s own setting (none is picked there)"), unread: i18nKey("{program}’s own setting (which one it is now cannot be read)"),
  noneWhy: i18nKey("With none picked there, {program} starts in “{auto}” where that is available, and asks every time where it is not."), auto: AUTO[0],
};
// WHO JUDGES WHAT IS RISKY, for who rests on that mode alone (the line a pointer brings): only what the program's own public page says. Claude Code: «a classifier model reviews actions before they run and blocks the ones it judges risky»
// (code.claude.com/docs/en/permission-modes, read 2027-01-01). Antigravity's page (antigravity.google/docs/cli/settings, the same day) says what its Auto does and not who judges: nothing is said of it
const MODE_NOTES = { claude: { auto: t("Another model looks at what the agent is about to do, and stops what it judges risky.") } };
// HOW A RULE COMES TO STAND AMONG THE RULES (the panel «Permission rules»), for a program where a press on its card adds one to its files. Codex's «always» holds for its conversation and is written nowhere, and what OpenCode's comes to is not known here: nothing is said of them
const RULE_ADDED_BY = { claude: t("To add one: the next time the agent asks you, press “Always Allow”. The card says which rule that adds.") };
/** the badge's short word per mode of one program (agent-meta's row) */
const modeFacesOf = (id) => Object.fromEntries(Object.entries(PERMISSION_MODE_WORDS[id]).filter(([, w]) => w[1]).map(([mode, w]) => [mode, w[1]]));
/** the options of a program's own setting, by the same sentences */
const modeOptions = (id, modes) => Object.fromEntries(modes.map((m) => [m, PERMISSION_MODE_WORDS[id][m][0]]));

const HARNESS_SETTINGS_WORDS = {
  claude: {
    category: t('Claude'),
    rows: {
      outputStyle: {
        label: t("Default output style (Claude)"),
        description: t("The CLI output style new chat sessions start with. \"Concise\" makes Claude lead with results and skip preamble. Blank = the CLI's own default. A stream-json session cannot switch style mid-conversation, so a change takes effect on the next resume; the chat status bar sets it per session."),
        how: '--settings outputStyle',
        options: { [""]: t("CLI default"), ["Concise"]: "Concise", ["Explanatory"]: "Explanatory", ["Learning"]: "Learning", ["Proactive"]: "Proactive" },
      },
      defaultModel: {
        label: t("Default model"),
        description: t("Select an alias or choose \"Custom...\" to type a specific model ID (e.g. claude-opus-4-6-20250414). Applies to NEW sessions: a resumed conversation keeps the model the Claude CLI recorded for it (a transcript names the model that served a turn but never its 1M-context variant, so VibeSpace commands none) — set one for a specific conversation under Session parameters on its card."),
        placeholder: t("e.g. claude-opus-4-6-20250414"),
        how: '--model',
        options: { [""]: t("Default"), ["fable"]: "fable (latest, 200k)", ["fable[1m]"]: "fable[1m] (latest, 1M context)", ["opus"]: "opus (latest, 200k)", ["opus[1m]"]: "opus[1m] (latest, 1M context)", ["sonnet"]: "sonnet (latest)", ["sonnet[1m]"]: "sonnet[1m] (latest, 1M context)", ["haiku"]: "haiku (latest)" },
      },
      defaultPermissionMode: {
        label: t("Default permission mode"),
        description: t("Default Claude permission mode for new or resumed Claude sessions."),
        how: '--permission-mode',
        options: modeOptions('claude', ['', 'auto', 'bypassPermissions', 'plan', 'acceptEdits']),
      },
      defaultEffort: {
        label: t("Default effort level"),
        description: t("Select a level or choose \"Custom...\" to type any value (e.g. xhigh). Applies to NEW sessions: nothing Claude writes records the effort a turn ran at, so a resume commands none and the CLI’s own config decides — set one for a specific conversation under Session parameters on its card."),
        placeholder: t("a level, e.g. xhigh"),
        how: '--effort',
        options: { [""]: t("Auto (model default)"), ["low"]: t("Low"), ["medium"]: t("Medium"), ["high"]: t("High"), ["max"]: t("Max") },
      },
      defaultExtraArgs: {
        label: t("Default extra args"),
        description: t("Extra Claude CLI args appended when starting a Claude session."),
        how: t("added at the end of the command that starts the agent"),
      },
      disableModelFallback: {
        label: t("Disable model fallback"),
        description: t("When safeguards flag a message, pause the turn instead of automatically switching to another model (the CLI's \"Switch models when a message is flagged\" set to off). Applies to new sessions at start and to running chat sessions from their next turn; sessions started while enabled also cover their subagents. A stopped turn shows a notice — rephrase and resend to continue."),
        how: '--settings switchModelsOnFlag=false + CLAUDE_CODE_DISABLE_REFUSAL_FALLBACK',
      },
      autoContinueAtUsageLimit: {
        label: t("Let Claude Code continue by itself at a usage limit"),
        description: t("Claude Code's own wait-and-continue at a usage limit (its autoContinueAtUsageLimit setting). Chat sessions never run it — VibeSpace starts Claude Code non-interactively there, and VibeSpace's own auto-resume (with the unattended-spend ceiling and the account pool) is what continues them, when it is on. In terminal sessions it is the only automatic continue: off (the default) means a terminal session stops at the limit, the limit dialog offers the wait as a choice, and nothing continues it by itself; on leaves Claude Code's own setting alone (its default is on), so terminal sessions continue by themselves at the reset — outside the unattended-spend ceiling. Applies to newly started sessions."),
        how: t("new sessions start without Claude Code's own continue at a usage limit, unless this is on"),
      },
      allowAgentTools: {
        label: t("Let the agent use VibeSpace's own tools without asking"),
        description: t("On: the agent uses VibeSpace’s own tools (its browser, status, inbox and the like) without asking at each step; publishing a page and starting a background command still ask."),
        how: t("VibeSpace's own agent tools run without asking; publishing a page still asks in a mode that asks anyway"),
        details: [t("VibeSpace's own agent tools — its browser (vibespace-browser), status, task, inbox, messages, desktop windows, channels, manuals, and the list of its published pages — run without a permission card for every step, in every permission mode. Only these tools: any other command still asks, and so does the part of a command line that runs something else. Starting a background shell command (vibespace-job run) still asks, because it can run anything, and publishing a page (vibespace-page publish) asks every time, unless the session runs with full access (“Allow everything, never ask”), where it runs as it always did. The trade-off: anything the agent can read, it can type or upload into a web page without asking — except an upload from ~/.claude, ~/.ssh, ~/.vibespace, ~/.codex or VibeSpace's account stores, which the browser tool refuses. The browser tool also writes files (a screenshot, a PDF, a download) only under the project directory, /tmp or ~/Downloads — never over your keys, logins or config. Off = every step asks again. Applies to newly started and resumed sessions; nothing is written to your Claude settings file.")], // lane ui-plain-words settings-9: the whole rule, under «详情»
      },
      transcriptRetentionDays: {
        label: t("Keep Claude Code conversations for (days)"),
        description: t("Claude Code deletes conversation transcripts older than this at every start (its own default is 30 days). VibeSpace writes the value into ~/.claude/settings.json (cleanupPeriodDays) at start-up and whenever it changes, and onto remote hosts when their agent tools are installed. 0 = leave Claude Code's own setting alone."),
      },
      brief: {
        label: t("Let the agent send you messages and files (--brief)"),
        description: t("Starts new Claude sessions with the CLI's agent-to-user channel enabled: the agent gets the SendUserMessage and SendUserFile tools and VibeSpace renders each call as a highlighted \"message for you\" card (files are published to a private link in this instance). Off by default because it changes how the agent writes — with --brief, plain text outside the tool is hidden from the message view. Applies to newly started sessions."),
        how: '--brief',
      },
      systemPromptSnapshot: {
        label: t("System prompt snapshot (--system-prompt-snapshot)"),
        description: t("Passes the CLI's --system-prompt-snapshot flag to new Claude sessions: \"on\" records the system prompt once per conversation and reuses it verbatim on every request and resume, which keeps the prompt cache warm across resumes. Blank = leave the CLI's own default alone."),
        how: '--system-prompt-snapshot',
        options: { [""]: t("CLI default"), ["on"]: t("On — record once, reuse verbatim"), ["off"]: t("Off — never record") },
      },
      excludeDynamicSystemPromptSections: {
        label: t("Move per-machine prompt sections into the first message"),
        description: t("Passes --exclude-dynamic-system-prompt-sections: the cwd, environment info, memory paths and git status move out of the system prompt and into the first user message, so the cached prefix is identical across machines and users. Only applies with the default system prompt. Off by default — measure before turning it on."),
        how: '--exclude-dynamic-system-prompt-sections',
      },
      // row B-8a5c (the owner, 2026-12-22): what the program does by itself is the VENDOR's word of one version (docs + CHANGELOG 2.1.334),
      // so each number is said with «about» and «since»; no word says what a running conversation was started with
      autocompact: {
        label: t("Auto-compact window size"),
        description: t("How long a Claude Code conversation gets before it is compacted: a summary takes the place of what came before. A smaller size compacts sooner, and each request costs less. It counts at a conversation's next start or Restart."),
        details: [
          t("Since 2.1.334, Claude Code by itself uses about 400K tokens on most models with a 1M window, so a long conversation is compacted at about 367K. Auto asks for its own choice too, even when a size is saved in Claude Code."),
          t("With 1M, a conversation is compacted only when the 1M window is nearly full, and each request of a long conversation costs more."),
          t("CLI default passes no size: the one saved in Claude Code counts, or its own choice. A size picked here is used in place of the saved one, which stays as it is. Claude Code never goes over the model's own window."),
          t("Custom… takes a number of tokens from 100k to 1M, such as 300k or 300000. Any other text is not used."),
        ],
        placeholder: t("tokens, e.g. 600k"),
        how: '--autocompact',
        options: { [""]: t("CLI default"), ["auto"]: t("Auto"), ["100k"]: "100k", ["200k"]: "200k", ["400k"]: "400k", ["500k"]: "500k", ["1m"]: t("1M") },
      },
      tuiRenderer: {
        label: t("Terminal TUI renderer"),
        description: t("Renderer for terminal-mode Claude sessions. \"Fullscreen\" forces the flicker-free alternate-screen renderer with virtualized scrollback (CLAUDE_CODE_NO_FLICKER=1, same as /tui fullscreen); \"Classic\" forces the main-screen renderer; \"Auto\" follows the preference saved by the CLI (/tui). Applies to newly started sessions."),
        how: 'CLAUDE_CODE_NO_FLICKER / CLAUDE_CODE_DISABLE_ALTERNATE_SCREEN',
        options: { [""]: t("Auto (CLI preference)"), ["fullscreen"]: t("Fullscreen (flicker-free)"), ["classic"]: t("Classic (main screen)") },
      },
      // 主开发 r4483: what it changes, that the vendor has not said how it treats other names, that the choice and its risk are the
      // person's, no promise of saving, and when a running conversation takes it
      entryLabel: {
        label: t("Entry label of chat conversations (Claude)"),
        description: t("The name this instance's chat conversations report to Anthropic through the Claude CLI on each request, as the place they were started from — one choice for everyone who uses this instance. Off (the default) keeps the CLI's own label. Anthropic has not said how it treats other names: the choice, and any risk in it, are the instance owner's, and nothing is promised about cost or limits. A running conversation takes a change at its next start."),
        details: [
          t("\"vibespace\" reports VibeSpace's name; Custom… reports a name you type. Terminal conversations, and conversations on a third-party provider's account, always keep the CLI's own label."),
          t("A typed name is 1 to 32 characters of a–z, 0–9, _ and -, starting with a letter. Refused: cli (the CLI rewrites it on a chat start), names starting with sdk or remote, the CLI's own names (mcp, claude-vscode, claude-desktop and the others it uses) and local_projects. A refused name passes nothing — the CLI's own label stands, and the line under this setting says why."),
        ],
        placeholder: t("a name, e.g. my-team"),
        how: 'CLAUDE_CODE_ENTRYPOINT',
        options: { ["off"]: t("Off (the CLI's own label)"), ["vibespace"]: "vibespace" },
      },
      // B-0a39 (主开发 r10314): what the CLI records, that its copies pile up in the temp folder and are not removed, that a running
      // conversation keeps what it was started with — no figure the product cannot read
      keepBashEditDiff: {
        label: t("Keep Claude Code's record of what a Bash command changed"),
        description: t("Off (the default): VibeSpace's Claude conversations make no copies of your project's uncommitted files after Bash commands. On: Claude Code may keep such copies in its temp folder, where they pile up and are not removed."),
        details: [
          t("For a Bash command that changes files, Claude Code can record which files changed, each time keeping a copy of the project's uncommitted files in its temp folder. It uses that record to show what changed and hands the list of changed files to your own hooks."),
          t("With this off there is no such record: no change is shown after a Bash command, and your own hooks do not receive that list. A running conversation keeps what it was started with; a change applies from its next start."),
        ],
        how: 'CLAUDE_CODE_BASH_EDIT_DIFF=0',
      },
    },
  },
  codex: {
    category: t('Codex'),
    rows: {
      outputStyle: {
        label: t("Default response style (Codex)"),
        description: t("The personality new Codex chat sessions start with. Blank = leave it to your own ~/.codex/config.toml (this is the default; VibeSpace used to force \"pragmatic\" on every session). Unlike Claude, a running Codex session CAN be re-styled from the chat status bar — it applies from the next turn."),
        how: t("the personality a new Codex conversation starts with"),
        options: { [""]: t("agent default"), ["none"]: "none", ["friendly"]: "friendly", ["pragmatic"]: "pragmatic" },
      },
      limitResetCredit: {
        label: t("Use stored reset credits on a usage limit (Codex)"),
        description: t("ChatGPT plans can hold rate-limit reset credits. A consumed credit starts a NEW window at once: the limit is full again and the next reset moves one full window from now (Claude's web reset works differently — it refills in place and the weekly reset time does not move; Claude Code offers it only as the interactive /limit-reset). Because a re-opened window is worth most right at the limit, VibeSpace judges a credit worth using as soon as a limit is hit — except the last credit with less than a tenth of a window left. A conversation that is mid-turn or whose prompt cache is still warm tries the credit before switching accounts (a switch re-bills the whole context); a cold one switches first and uses a credit only when no pool member can take it. \"Off\" (the default) never spends one by itself; \"Ask\" files one decision in For you per limit; \"Auto\" spends it for you, within the unattended-spend ceiling."),
        how: t("when a Codex conversation reaches its usage limit"),
        options: { ["off"]: t("Off — never spend a reset credit automatically"), ["ask"]: t("Ask — offer it in For you when it is worth it"), ["auto"]: t("Auto — use one when it is worth it (advanced)") },
      },
      defaultModel: {
        label: t("Default model"),
        description: t("Select a known model or choose \"Custom...\" to type a specific model ID. Applies to NEW sessions: a resumed conversation keeps its own value (set one for a specific conversation under Session parameters on its card)."),
        placeholder: t("e.g. gpt-6-astra"),
        how: '--model',
        options: { [""]: t("Default"), ["gpt-6-astra"]: "gpt-6-astra" },
      },
      defaultPermissionMode: {
        label: t("Default permission mode"),
        description: t("Default Codex permission mode for new or resumed Codex sessions."),
        how: '--permission-mode',
        options: modeOptions('codex', ['', 'read-only', 'safe-yolo', 'yolo']),
      },
      defaultEffort: {
        label: t("Default effort level"),
        description: t("Default Codex reasoning effort for NEW Codex sessions. A resumed conversation keeps the effort its own last turn ran at; set one for a specific conversation under Session parameters on its card."),
        how: '--effort',
        options: { [""]: t("Auto (model default)"), ["minimal"]: t("Minimal"), ["low"]: t("Low"), ["medium"]: t("Medium"), ["high"]: t("High"), ["xhigh"]: t("XHigh") },
      },
      // B-e670 (主开发 r15151, r15169): which models OpenAI names for the large window (named, never «only»:
      // the number goes to every model), the cap, what a smaller number does, what a long conversation costs,
      // and when it applies — no word says that the vendor serves it to every plan (not established)
      contextWindow: {
        label: t("Context window size (Codex)"),
        description: t("OpenAI names the large window for GPT-6.3 Astra and GPT-6.2 Sol. The number is asked for on every model, and Codex caps it at each model's own maximum; a number under the default makes the window smaller. A long conversation costs more for each message. It takes effect at the next start or resume."),
        details: [
          t("The window is how much of a conversation Codex keeps in view. When it is full, Codex replaces what came before with a summary; a smaller window is full sooner."),
          t("Custom… takes a number of tokens from 100,000 to 1,000,000, such as 600k or 600000. Any other text is not used, and the line under this setting says so."),
          t("A window size in the extra arguments, here or on one conversation, is used in place of this one."),
          t("A conversation on a third-party provider's account is started without this number."),
        ],
        placeholder: t("tokens, e.g. 600k"),
        how: '-c model_context_window',
        options: { [""]: t("The program's own size"), ["500k"]: "500k", ["872k"]: "872k" },
      },
      defaultExtraArgs: {
        label: t("Default extra args"),
        description: t("Extra Codex CLI args appended when starting a Codex session."),
        how: t("added at the end of the command that starts the agent"),
      },
      historyPersistence: {
        label: t('Keep Codex conversations on disk'),
        description: t('Codex records each conversation as a rollout file under ~/.codex/sessions only while [history] persistence is "save-all" (its own default). VibeSpace writes this value into ~/.codex/config.toml (comments and formatting preserved) at start-up and whenever it changes, and onto remote hosts when their agent tools are installed or a session starts there. "None" means Codex writes nothing and this instance shows no history for those sessions.'),
        options: { ['']: t('CLI default (leave config.toml alone)'), ['save-all']: t('Save all — keep every conversation (rollout) on disk'), ['none']: t('None — write no rollouts (history is empty)') },
      },
    },
  },
  opencode: {
    category: t('OpenCode'),
    rows: {
      defaultModel: {
        label: t("Default model"),
        description: t("A model id the agent offers (provider/model, e.g. opencode/big-pickle) — the list fills from the agent once a session has started; empty keeps the agent default. Applies to NEW sessions: a resumed conversation keeps the model OpenCode’s own session record names (that needs the OpenCode background service; without it a chat takes this default, as the server log says, and a terminal is given no model)."),
        placeholder: t("e.g. opencode/big-pickle"),
        how: '--model',
        options: { [""]: t("Default") },
      },
      defaultPermissionMode: {
        label: t("Default permission mode"),
        description: t("Default OpenCode session mode for new sessions: build executes tools per its permission rules, plan proposes without editing the project’s files (a command can still change them)."),
        how: '--permission-mode',
        options: modeOptions('opencode', ['', 'build', 'plan']),
      },
      defaultExtraArgs: {
        label: t("Default extra args"),
        description: t("Extra OpenCode CLI args appended when starting an OpenCode session."),
        how: t("added at the end of the command that starts the agent"),
      },
    },
  },
  antigravity: {
    category: t('Antigravity CLI'),
    rows: {
      defaultModel: {
        label: t("Default model"),
        description: t("The model slug new Antigravity sessions start on (empty keeps Antigravity's own choice). “agy models” lists what your login may use; an unknown slug is refused by name."),
        placeholder: t("e.g. gemini-4-carbon-high"),
        how: '--model',
        options: { [""]: t("Default"), ["gemini-4-carbon-medium"]: "gemini-4-carbon-medium", ["gemini-4-carbon-high"]: "gemini-4-carbon-high", ["gemini-4-carbon-low"]: "gemini-4-carbon-low", ["gemini-4-argon-high"]: "gemini-4-argon-high", ["gemini-4-argon-medium"]: "gemini-4-argon-medium", ["gemini-3.8-flash-high"]: "gemini-3.8-flash-high", ["gemini-3.8-flash-medium"]: "gemini-3.8-flash-medium" },
      },
      autoUsageReads: {
        label: t("Antigravity usage reads"),
        description: t("Automatically: an account's usage is read once each time one of its conversations hits a usage wall, and after each turn of its conversations — at most once in five minutes per account, never during a turn, never for an idle account. Only when I press Refresh usage: nothing is read by itself. Either way, Refresh usage in the account's menu reads it: this row decides only the reads that happen by themselves."),
        how: t("when a conversation hits a usage wall, and after each turn"),
        options: { ["on"]: t("Automatically"), ["off"]: t("Only when I press Refresh usage") },
      },
      defaultEffort: {
        label: t("Default effort"),
        description: t("Reasoning effort for new Antigravity sessions (--effort)."),
        how: '--effort',
        options: { [""]: t("Default"), ["low"]: "low", ["medium"]: "medium", ["high"]: "high", ["xhigh"]: "xhigh", ["max"]: "max" },
      },
      defaultPermissionMode: {
        label: t("Default permission mode"),
        description: t("What a new Antigravity session does at a step it would ask you about. In a chat Antigravity cannot ask you: it skips that step and says so in the chat. With “Allow everything, never ask” it does every step."),
        details: [t("With no mode picked here, the one saved in Antigravity counts. With none saved there either, it starts in “Never ask, stop what is risky” where Antigravity offers that mode, and in “Ask every time” where it does not.")],
        how: '--mode · --dangerously-skip-permissions',
        options: modeOptions('antigravity', ['', 'accept-edits', 'auto', 'plan', 'bypassPermissions']),
      },
      defaultExtraArgs: {
        label: t("Default extra args"),
        description: t("Extra Antigravity CLI args appended when starting an Antigravity session."),
        how: t("added at the end of the command that starts the agent"),
      },
    },
  },};

const own = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
/** the table joined to its words: the SAME shape the table had before the split (category, label, description, option
 *  labels, apply.how) — a table this module has no words for (a contributed one) comes back as it is */
function withWords(table, words = table && HARNESS_SETTINGS_WORDS[table.prefix]) {
  if (!table || !words || !words.rows) return table;
  return {
    ...table,
    category: own(words, 'category') ? words.category : table.category,
    rows: (table.rows || []).map((r) => {
      const w = own(words.rows, r.key) ? words.rows[r.key] : null;
      if (!w) return r;
      const row = { ...r, ...(own(w, 'label') ? { label: w.label } : {}), ...(own(w, 'description') ? { description: w.description } : {}), ...(own(w, 'details') ? { details: w.details } : {}), ...(own(w, 'placeholder') ? { placeholder: w.placeholder } : {}) };   // placeholder (r4483): the typed field's hint is a person's word too
      if (Array.isArray(r.options)) row.options = r.options.map((o) => (o && own(w.options, o.value) ? { ...o, label: w.options[o.value] } : o));
      if (r.apply && own(w, 'how')) row.apply = { ...r.apply, how: w.how };
      return row;
    }),
  };
}
/** THE CENSUS (PURE): every built-in row has its words — a label, a description, a label for every option value, and the apply
 *  note every spawn / server row shows, a hint for every typed field — and every word has its row, each named. → ['<prefix>.<key>: why', …] ([] = whole) */
function wordsCensus(tables, words = HARNESS_SETTINGS_WORDS) {
  const out = [];
  for (const [id, tbl] of Object.entries(tables || {})) {
    const w = words[id];
    if (!w) { out.push(`${id}: no words for this table`); continue; }
    if (typeof w.category !== 'string' || !w.category) out.push(`${id}: no category`);
    if (own(tbl, 'category')) out.push(`${id}: «category» is still in the device's table`);
    const keys = new Set((tbl.rows || []).map((r) => r.key));
    for (const r of tbl.rows || []) {
      const at = `${tbl.prefix}.${r.key}`, rw = own(w.rows, r.key) ? w.rows[r.key] : null;
      if (!rw) { out.push(`${at}: a row with no words`); continue; }
      if (typeof rw.label !== 'string' || !rw.label) out.push(`${at}: no label`);
      if (typeof rw.description !== 'string') out.push(`${at}: no description`);
      if (own(rw, 'details') && !(Array.isArray(rw.details) && rw.details.every((d) => typeof d === 'string' && d))) out.push(`${at}: details are not a list of words`);
      if (own(rw, 'placeholder') && (typeof rw.placeholder !== 'string' || !rw.placeholder || !r.combobox)) out.push(`${at}: a placeholder is words for a typed field (a combobox row's)`);
      // …and a typed field ALWAYS has its hint (主开发 r15388: the size field showed a model's name, the window's one fallback for every row)
      if (r.combobox && !own(rw, 'placeholder')) out.push(`${at}: a typed field with no hint of its own (placeholder)`);
      // the device's table keeps NO word of a person's (one table owns each fact — a word left in it is red by name)
      for (const f of ['label', 'description', 'details', 'placeholder']) if (own(r, f)) out.push(`${at}: «${f}» is still in the device's table`);
      if (r.apply && own(r.apply, 'how')) out.push(`${at}: «apply.how» is still in the device's table`);
      if ((r.options || []).some((o) => o && own(o, 'label'))) out.push(`${at}: an option label is still in the device's table`);
      for (const o of Array.isArray(r.options) ? r.options : []) if (!own(rw.options, o.value) || typeof rw.options[o.value] !== 'string') out.push(`${at}: option ${JSON.stringify(o.value)} has no label`);
      for (const v of Object.keys(rw.options || {})) if (!(r.options || []).some((o) => o.value === v)) out.push(`${at}: words for option ${JSON.stringify(v)}, which the row does not have`);
      if (r.apply && (r.apply.kind === 'spawn' || r.apply.kind === 'server') && (typeof rw.how !== 'string' || !rw.how)) out.push(`${at}: no apply note (how)`);
    }
    for (const k of Object.keys(w.rows || {})) if (!keys.has(k)) out.push(`${tbl.prefix}.${k}: words with no row`);
  }
  for (const id of Object.keys(words || {})) if (!own(tables, id)) out.push(`${id}: words for a table that does not exist`);
  return out;
}

module.exports = { HARNESS_SETTINGS_WORDS, PERMISSION_MODE_WORDS, OWN_MODE, OWN_MODE_WORDS, MODE_NOTES, RULE_ADDED_BY, modeFacesOf, withWords, wordsCensus };
